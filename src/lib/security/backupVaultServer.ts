import crypto from "crypto";
import zlib from "zlib";
import { safeJsonParse } from "./serverSecurityUtils.js";

/**
 * 8-byte opaque non-UTF8 binary signature so the exported file cannot be opened
 * or interpreted as JSON, UTF-8 text, or Base64 outside the app.
 */
export const VAULT_BINARY_MAGIC = Buffer.from([
  0x89, 0xb7, 0x4e, 0xd2, 0x1f, 0x9a, 0x63, 0x06,
]);

/**
 * 1-year cryptographic key lifetime and automatic annual rotation period (365 days).
 */
export const VAULT_KEY_LIFETIME_MS = 365 * 24 * 60 * 60 * 1000;

const VAULT_BINARY_VERSION_V4 = 0x04;
const VAULT_BINARY_VERSION_V5 = 0x05;
const EPOCH_BYTES = 4;
const FILE_SALT_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;
const TIMESTAMP_BYTES = 8;
const SEAL_BYTES = 64; // HMAC-SHA512 tamper-proof guarantee seal
const CLOCK_SKEW_TOLERANCE_MS = 5 * 60 * 1000; // 5 minutes

const HEADER_BYTES_V4 =
  VAULT_BINARY_MAGIC.length +
  1 +
  FILE_SALT_BYTES +
  IV_BYTES +
  TAG_BYTES +
  TIMESTAMP_BYTES; // 77 bytes

const HEADER_BYTES_V5 =
  VAULT_BINARY_MAGIC.length +
  1 +
  EPOCH_BYTES +
  FILE_SALT_BYTES +
  IV_BYTES +
  TAG_BYTES +
  TIMESTAMP_BYTES +
  TIMESTAMP_BYTES; // 89 bytes

const MAX_PLAINTEXT_BYTES = 30 * 1024 * 1024; // 30 MB
const MAX_DECOMPRESSED_BYTES = 40 * 1024 * 1024; // 40 MB decompression-bomb cap
const MAX_BINARY_VAULT_BYTES = 50 * 1024 * 1024; // 50 MB total binary cap

export interface UnsealVaultResult {
  valid: boolean;
  data?: Record<string, unknown>;
  error?: string;
  expired?: boolean;
  keyEpoch?: number;
  expiresAtMs?: number;
}

/**
 * Computes the deterministic 1-year key rotation epoch.
 * Automatically advances every 365 days across all server/serverless instances.
 */
export function getVaultKeyEpoch(nowMs: number = Date.now()): number {
  return Math.max(0, Math.floor(nowMs / VAULT_KEY_LIFETIME_MS));
}

// Ephemeral in-memory CSPRNG fallback used only when no server secret env var is set.
// Rotates automatically after 1 year (VAULT_KEY_LIFETIME_MS).
let ephemeralServerSeedState: { seed: Buffer; createdAtMs: number } = {
  seed: crypto.randomBytes(64),
  createdAtMs: Date.now(),
};

function getEphemeralServerSeed(nowMs: number): Buffer {
  if (nowMs - ephemeralServerSeedState.createdAtMs >= VAULT_KEY_LIFETIME_MS) {
    ephemeralServerSeedState.seed.fill(0);
    ephemeralServerSeedState = {
      seed: crypto.randomBytes(64),
      createdAtMs: nowMs,
    };
  }
  return Buffer.from(ephemeralServerSeedState.seed);
}

function wipeBuffers(buffers: Array<Buffer | null | undefined>): void {
  for (const buf of buffers) {
    if (buf && Buffer.isBuffer(buf)) {
      buf.fill(0);
    }
  }
}

/**
 * Resolves the server-only master key material strictly in server memory.
 * Never hardcoded, never written to disk, never exposed to any client or API.
 */
function getServerVaultBaseRootKey(nowMs: number): Buffer {
  const serverSecrets = [
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.GEMINI_API_KEY,
    process.env.GROQ_API_KEY,
    process.env.OPENROUTER_API_KEY,
  ].filter((v): v is string => typeof v === "string" && v.trim().length > 0);

  if (serverSecrets.length > 0) {
    return crypto
      .createHash("sha512")
      .update(serverSecrets.join("\x1f"), "utf8")
      .digest();
  }

  return getEphemeralServerSeed(nowMs);
}

/**
 * Derives independent per-file AES-256-GCM encryption and HMAC-SHA512 seal keys via HKDF-SHA512.
 * In v5, an intermediate annual root key is derived per 1-year rotation epoch so that all
 * cryptographic keys rotate automatically every 365 days.
 */
function deriveFileKeys(
  fileSalt: Buffer,
  version: number,
  keyEpoch: number,
  nowMs: number
): {
  encKey: Buffer;
  sealKey: Buffer;
  wipe: () => void;
} {
  const baseRootKey = getServerVaultBaseRootKey(nowMs);
  let annualRootKey: Buffer | null = null;
  try {
    if (version === VAULT_BINARY_VERSION_V5) {
      annualRootKey = Buffer.from(
        crypto.hkdfSync(
          "sha512",
          baseRootKey,
          Buffer.from(`biblia-online-vault-epoch-salt:${keyEpoch}`, "utf8"),
          Buffer.from(`biblia-online-backup-v5-annual-root:${keyEpoch}`, "utf8"),
          64
        )
      );

      const encKey = Buffer.from(
        crypto.hkdfSync(
          "sha512",
          annualRootKey,
          fileSalt,
          Buffer.from(`biblia-online-backup-v5-aes256gcm:epoch-${keyEpoch}`, "utf8"),
          32
        )
      );
      const sealKey = Buffer.from(
        crypto.hkdfSync(
          "sha512",
          annualRootKey,
          fileSalt,
          Buffer.from(`biblia-online-backup-v5-hmac-sha512-seal:epoch-${keyEpoch}`, "utf8"),
          64
        )
      );
      return {
        encKey,
        sealKey,
        wipe: () => wipeBuffers([encKey, sealKey]),
      };
    }

    // Legacy v4 key derivation (accepted only within its 1-year validity window)
    const encKey = Buffer.from(
      crypto.hkdfSync(
        "sha512",
        baseRootKey,
        fileSalt,
        Buffer.from("biblia-online-backup-v4-aes256gcm", "utf8"),
        32
      )
    );
    const sealKey = Buffer.from(
      crypto.hkdfSync(
        "sha512",
        baseRootKey,
        fileSalt,
        Buffer.from("biblia-online-backup-v4-hmac-sha512-seal", "utf8"),
        64
      )
    );
    return {
      encKey,
      sealKey,
      wipe: () => wipeBuffers([encKey, sealKey]),
    };
  } finally {
    wipeBuffers([baseRootKey, annualRootKey]);
  }
}

function frameWithRandomPadding(jsonBytes: Buffer): Buffer {
  const prefixLen = 64 + crypto.randomInt(0, 129); // 64..192 bytes
  const suffixLen = 64 + crypto.randomInt(0, 129); // 64..192 bytes
  const prefix = crypto.randomBytes(prefixLen);
  const suffix = crypto.randomBytes(suffixLen);

  const frame = Buffer.allocUnsafe(
    2 + prefixLen + 4 + jsonBytes.length + 2 + suffixLen
  );
  let offset = 0;
  frame.writeUInt16BE(prefixLen, offset);
  offset += 2;
  prefix.copy(frame, offset);
  offset += prefixLen;
  frame.writeUInt32BE(jsonBytes.length, offset);
  offset += 4;
  jsonBytes.copy(frame, offset);
  offset += jsonBytes.length;
  frame.writeUInt16BE(suffixLen, offset);
  offset += 2;
  suffix.copy(frame, offset);

  prefix.fill(0);
  suffix.fill(0);
  return frame;
}

function unframeRandomPadding(frame: Buffer): Buffer | null {
  if (frame.length < 8) return null;
  let offset = 0;
  const prefixLen = frame.readUInt16BE(offset);
  offset += 2;
  if (offset + prefixLen + 4 > frame.length) return null;
  offset += prefixLen;

  const jsonLen = frame.readUInt32BE(offset);
  offset += 4;
  if (
    jsonLen === 0 ||
    jsonLen > MAX_PLAINTEXT_BYTES ||
    offset + jsonLen + 2 > frame.length
  ) {
    return null;
  }
  const jsonBytes = Buffer.from(frame.subarray(offset, offset + jsonLen));
  offset += jsonLen;

  const suffixLen = frame.readUInt16BE(offset);
  offset += 2;
  if (offset + suffixLen !== frame.length) {
    jsonBytes.fill(0);
    return null;
  }
  return jsonBytes;
}

/**
 * Encrypts IA Bíblica backup data into a compact, 100% opaque raw binary file
 * using AES-256-GCM (with automatic 1-year HKDF-SHA512 rotating keys) + HMAC-SHA512
 * tamper-proof seal and a strict 1-year validity lifetime.
 * Contains zero JSON, zero Base64, and zero readable text.
 */
export function sealAiBackupBinary(
  payload: unknown,
  nowMs: number = Date.now()
): Buffer {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Dados de exportação inválidos.");
  }

  const record = payload as Record<string, unknown>;
  if (record.app !== "IA Bíblica") {
    throw new Error("Origem de dados não autorizada para exportação.");
  }

  const plainBytes = Buffer.from(JSON.stringify(record), "utf8");
  if (plainBytes.byteLength > MAX_PLAINTEXT_BYTES) {
    plainBytes.fill(0);
    throw new Error(
      "Os dados excedem o tamanho máximo suportado para exportação."
    );
  }

  const keyEpoch = getVaultKeyEpoch(nowMs);
  const expiresAtMs = nowMs + VAULT_KEY_LIFETIME_MS;

  const epochBuf = Buffer.allocUnsafe(EPOCH_BYTES);
  epochBuf.writeUInt32BE(keyEpoch, 0);

  const fileSalt = crypto.randomBytes(FILE_SALT_BYTES);
  const iv = crypto.randomBytes(IV_BYTES);

  const sealedAtMsBuf = Buffer.allocUnsafe(TIMESTAMP_BYTES);
  sealedAtMsBuf.writeBigUInt64BE(BigInt(Math.floor(nowMs)), 0);

  const expiresAtMsBuf = Buffer.allocUnsafe(TIMESTAMP_BYTES);
  expiresAtMsBuf.writeBigUInt64BE(BigInt(Math.floor(expiresAtMs)), 0);

  const keys = deriveFileKeys(fileSalt, VAULT_BINARY_VERSION_V5, keyEpoch, nowMs);
  let framed: Buffer | null = null;
  let compressed: Buffer | null = null;

  try {
    framed = frameWithRandomPadding(plainBytes);
    compressed = zlib.brotliCompressSync(framed, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 },
    });

    const aad = Buffer.concat([
      VAULT_BINARY_MAGIC,
      Buffer.from([VAULT_BINARY_VERSION_V5]),
      epochBuf,
      fileSalt,
      sealedAtMsBuf,
      expiresAtMsBuf,
    ]);

    const cipher = crypto.createCipheriv("aes-256-gcm", keys.encKey, iv, {
      authTagLength: TAG_BYTES,
    });
    cipher.setAAD(aad);
    const ciphertext = Buffer.concat([
      cipher.update(compressed),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    const bodyWithoutSeal = Buffer.concat([
      VAULT_BINARY_MAGIC,
      Buffer.from([VAULT_BINARY_VERSION_V5]),
      epochBuf,
      fileSalt,
      iv,
      authTag,
      sealedAtMsBuf,
      expiresAtMsBuf,
      ciphertext,
    ]);

    const tamperProofSeal = crypto
      .createHmac("sha512", keys.sealKey)
      .update(bodyWithoutSeal)
      .digest();

    return Buffer.concat([bodyWithoutSeal, tamperProofSeal]);
  } finally {
    keys.wipe();
    wipeBuffers([plainBytes, framed, compressed]);
  }
}

/**
 * Verifies the HMAC-SHA512 tamper-proof guarantee seal, enforces the 1-year key lifetime
 * and annual key rotation window, and decrypts the AES-256-GCM opaque binary backup.
 */
export function unsealAiBackupBinary(
  rawBinary: unknown,
  nowMs: number = Date.now()
): UnsealVaultResult {
  if (!Buffer.isBuffer(rawBinary)) {
    return {
      valid: false,
      error:
        "Arquivo inválido. Envie apenas arquivos criptografados exportados pela IA Bíblica.",
    };
  }

  const minTotalBytes = HEADER_BYTES_V4 + 1 + SEAL_BYTES;
  if (
    rawBinary.length < minTotalBytes ||
    rawBinary.length > MAX_BINARY_VAULT_BYTES
  ) {
    return {
      valid: false,
      error: "Este arquivo não é um backup criptografado válido da IA Bíblica.",
    };
  }

  const magic = rawBinary.subarray(0, VAULT_BINARY_MAGIC.length);
  const version = rawBinary[VAULT_BINARY_MAGIC.length];
  const isV5 = version === VAULT_BINARY_VERSION_V5;
  const isV4 = version === VAULT_BINARY_VERSION_V4;

  if (!crypto.timingSafeEqual(magic, VAULT_BINARY_MAGIC) || (!isV5 && !isV4)) {
    return {
      valid: false,
      error: "Este arquivo não é um backup criptografado válido da IA Bíblica.",
    };
  }

  const requiredMinBytes = (isV5 ? HEADER_BYTES_V5 : HEADER_BYTES_V4) + 1 + SEAL_BYTES;
  if (rawBinary.length < requiredMinBytes) {
    return {
      valid: false,
      error: "Este arquivo não é um backup criptografado válido da IA Bíblica.",
    };
  }

  let offset = VAULT_BINARY_MAGIC.length + 1;
  let epochBuf: Buffer | null = null;
  let keyEpoch = 0;

  if (isV5) {
    epochBuf = rawBinary.subarray(offset, offset + EPOCH_BYTES);
    keyEpoch = epochBuf.readUInt32BE(0);
    offset += EPOCH_BYTES;
  }

  const fileSalt = rawBinary.subarray(offset, offset + FILE_SALT_BYTES);
  offset += FILE_SALT_BYTES;
  const iv = rawBinary.subarray(offset, offset + IV_BYTES);
  offset += IV_BYTES;
  const authTag = rawBinary.subarray(offset, offset + TAG_BYTES);
  offset += TAG_BYTES;
  const sealedAtMsBuf = rawBinary.subarray(offset, offset + TIMESTAMP_BYTES);
  offset += TIMESTAMP_BYTES;

  let expiresAtMsBuf: Buffer | null = null;
  if (isV5) {
    expiresAtMsBuf = rawBinary.subarray(offset, offset + TIMESTAMP_BYTES);
    offset += TIMESTAMP_BYTES;
  }

  const sealedAtMs = Number(sealedAtMsBuf.readBigUInt64BE(0));
  const expiresAtMs = isV5 && expiresAtMsBuf
    ? Number(expiresAtMsBuf.readBigUInt64BE(0))
    : sealedAtMs + VAULT_KEY_LIFETIME_MS;

  if (!Number.isFinite(sealedAtMs) || !Number.isFinite(expiresAtMs)) {
    return {
      valid: false,
      error: "Arquivo criptografado corrompido.",
    };
  }

  const keys = deriveFileKeys(fileSalt, version, keyEpoch, nowMs);
  let decrypted: Buffer | null = null;
  let decompressed: Buffer | null = null;
  let jsonBytes: Buffer | null = null;

  try {
    const bodyWithoutSeal = rawBinary.subarray(0, rawBinary.length - SEAL_BYTES);
    const providedSeal = rawBinary.subarray(rawBinary.length - SEAL_BYTES);

    const expectedSeal = crypto
      .createHmac("sha512", keys.sealKey)
      .update(bodyWithoutSeal)
      .digest();

    if (
      providedSeal.length !== expectedSeal.length ||
      !crypto.timingSafeEqual(providedSeal, expectedSeal)
    ) {
      return {
        valid: false,
        error:
          "Selo de garantia inválido: este arquivo foi adulterado ou não é original da IA Bíblica.",
      };
    }

    // Validate integrity of embedded timestamps and enforce strict 1-year key lifetime
    if (isV5) {
      const expectedEpoch = getVaultKeyEpoch(sealedAtMs);
      const expectedExpiresAtMs = sealedAtMs + VAULT_KEY_LIFETIME_MS;
      if (keyEpoch !== expectedEpoch || expiresAtMs !== expectedExpiresAtMs) {
        return {
          valid: false,
          error:
            "Selo de garantia inválido: os metadados de validade do arquivo foram adulterados.",
        };
      }
    }

    if (sealedAtMs > nowMs + CLOCK_SKEW_TOLERANCE_MS) {
      return {
        valid: false,
        error:
          "Data de criptografia inválida. Verifique o relógio do dispositivo e tente novamente.",
      };
    }

    const currentEpoch = getVaultKeyEpoch(nowMs);
    const isExpiredByTime =
      nowMs > expiresAtMs || nowMs - sealedAtMs > VAULT_KEY_LIFETIME_MS;
    const isRetiredEpoch = isV5 && currentEpoch - keyEpoch > 1;

    if (isExpiredByTime || isRetiredEpoch) {
      return {
        valid: false,
        expired: true,
        keyEpoch: isV5 ? keyEpoch : undefined,
        expiresAtMs,
        error:
          "Este arquivo criptografado expirou (tempo de vida de 1 ano) e a chave foi rotacionada automaticamente. Exporte uma nova cópia pela IA Bíblica.",
      };
    }

    const ciphertext = bodyWithoutSeal.subarray(offset);
    const aad = isV5 && epochBuf && expiresAtMsBuf
      ? Buffer.concat([
          VAULT_BINARY_MAGIC,
          Buffer.from([VAULT_BINARY_VERSION_V5]),
          epochBuf,
          fileSalt,
          sealedAtMsBuf,
          expiresAtMsBuf,
        ])
      : Buffer.concat([
          VAULT_BINARY_MAGIC,
          Buffer.from([VAULT_BINARY_VERSION_V4]),
          fileSalt,
          sealedAtMsBuf,
        ]);

    const decipher = crypto.createDecipheriv("aes-256-gcm", keys.encKey, iv, {
      authTagLength: TAG_BYTES,
    });
    decipher.setAAD(aad);
    decipher.setAuthTag(authTag);
    decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

    decompressed = zlib.brotliDecompressSync(decrypted, {
      maxOutputLength: MAX_DECOMPRESSED_BYTES,
    });

    jsonBytes = unframeRandomPadding(decompressed);
    if (!jsonBytes) {
      return {
        valid: false,
        error: "Arquivo criptografado corrompido.",
      };
    }

    const parsed = safeJsonParse<Record<string, unknown>>(
      jsonBytes.toString("utf8")
    );

    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed) ||
      parsed.app !== "IA Bíblica"
    ) {
      return {
        valid: false,
        error: "Os dados descriptografados não pertencem à IA Bíblica.",
      };
    }

    return {
      valid: true,
      data: parsed,
      keyEpoch: isV5 ? keyEpoch : undefined,
      expiresAtMs,
    };
  } catch {
    return {
      valid: false,
      error:
        "Não foi possível abrir o arquivo: ele está corrompido ou foi adulterado.",
    };
  } finally {
    keys.wipe();
    wipeBuffers([decrypted, decompressed, jsonBytes]);
  }
}
