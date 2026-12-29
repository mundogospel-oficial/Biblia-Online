import crypto from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isAllowedCorsOrigin } from "./serverSecurityUtils.js";

export interface StoredPasskeyRecord {
  credentialId: string; // base64url
  userId: string;
  email: string;
  name: string;
  publicKeySpki: string; // base64url DER SPKI
  algorithm: number; // -7 (ES256) or -257 (RS256)
  signCount: number;
  deviceLabel: string;
  loginEnabled?: boolean;
  createdAt: string;
  lastUsedAt?: string;
}

interface ChallengeEntry {
  challenge: string; // base64url
  type: "register" | "login";
  rpId: string;
  expectedOrigin: string;
  userId?: string;
  expiresAt: number;
}

const CHALLENGE_TTL_MS = 2 * 60 * 1000; // 2 minutos
const MAX_PASSKEYS_PER_USER = 5;

const challengeStore = new Map<string, ChallengeEntry>();
const memoryPasskeyByCred = new Map<string, StoredPasskeyRecord>();
const memoryCredIdsByUser = new Map<string, string[]>();

// Limpeza periódica de desafios expirados para evitar vazamento de memória
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of challengeStore.entries()) {
    if (entry.expiresAt <= now) {
      challengeStore.delete(key);
    }
  }
}, 60 * 1000);
if (typeof cleanupInterval.unref === "function") {
  cleanupInterval.unref();
}

export function toBase64Url(buf: Buffer | Uint8Array): string {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function fromBase64Url(str: string): Buffer {
  if (typeof str !== "string" || !str.trim()) {
    throw new Error("Invalid base64url string");
  }
  let base64 = str.trim().replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4 !== 0) {
    base64 += "=";
  }
  return Buffer.from(base64, "base64");
}

function getCredStorageKey(credentialId: string): string {
  const digest = crypto.createHash("sha256").update(credentialId).digest("hex").slice(0, 40);
  return `passkey_cred_${digest}`;
}

function getUserIndexStorageKey(userId: string): string {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);
  return `passkey_user_${safeId}`;
}

/**
 * Resolve o RP ID e a Origin esperada de forma segura a partir dos cabeçalhos confiáveis da requisição.
 */
export function resolveWebAuthnContext(headers: Record<string, string | string[] | undefined>): {
  rpId: string;
  expectedOrigin: string;
} {
  const rawOrigin = Array.isArray(headers.origin) ? headers.origin[0] : headers.origin;
  const rawForwardedHost = Array.isArray(headers["x-forwarded-host"])
    ? headers["x-forwarded-host"][0]
    : headers["x-forwarded-host"];
  const rawHost = Array.isArray(headers.host) ? headers.host[0] : headers.host;
  const rawProto = Array.isArray(headers["x-forwarded-proto"])
    ? headers["x-forwarded-proto"][0]
    : headers["x-forwarded-proto"];

  const hostCandidate = (rawForwardedHost || rawHost || "localhost:3000").split(",")[0].trim().toLowerCase();
  const hostWithoutPort = hostCandidate.replace(/:\d+$/, "");
  const isLocalHost =
    hostWithoutPort === "localhost" ||
    hostWithoutPort === "127.0.0.1" ||
    hostWithoutPort === "[::1]";

  const proto = rawProto
    ? rawProto.split(",")[0].trim().toLowerCase()
    : isLocalHost
      ? "http"
      : "https";

  let expectedOrigin = `${proto}://${hostCandidate}`;
  let rpId = hostWithoutPort || "localhost";

  if (rawOrigin) {
    try {
      const parsedOrigin = new URL(rawOrigin);
      const originHost = parsedOrigin.host.toLowerCase();
      const originHostname = parsedOrigin.hostname.toLowerCase();
      const originIsLocal =
        originHostname === "localhost" ||
        originHostname === "127.0.0.1" ||
        originHostname === "[::1]";

      // Aceita o header Origin quando coincide com o Host OU pertence à allowlist estrita do app (Vercel / Cloud Run / localhost)
      if (
        (parsedOrigin.protocol === "https:" || (originIsLocal && parsedOrigin.protocol === "http:")) &&
        (originHost === hostCandidate ||
          originHostname === hostWithoutPort ||
          isAllowedCorsOrigin(rawOrigin, hostCandidate))
      ) {
        expectedOrigin = parsedOrigin.origin;
        rpId = originHostname;
      }
    } catch {
      // mantém fallback derivado do Host
    }
  }

  // Valida formato seguro do rpId
  if (!/^[a-z0-9.-]+$/.test(rpId)) {
    rpId = "localhost";
  }

  return { rpId, expectedOrigin };
}

const MAX_CHALLENGE_STORE_SIZE = 5000;

export function createWebAuthnChallenge(params: {
  type: "register" | "login";
  rpId: string;
  expectedOrigin: string;
  userId?: string;
}): { challengeId: string; challenge: string } {
  const now = Date.now();
  if (challengeStore.size >= MAX_CHALLENGE_STORE_SIZE) {
    for (const [k, v] of challengeStore.entries()) {
      if (v.expiresAt <= now) {
        challengeStore.delete(k);
      }
    }
    // Se ainda estiver cheio após purgar expirados, remove o mais antigo (FIFO)
    while (challengeStore.size >= MAX_CHALLENGE_STORE_SIZE) {
      const oldestKey = challengeStore.keys().next().value;
      if (!oldestKey) break;
      challengeStore.delete(oldestKey);
    }
  }

  const challengeId = toBase64Url(crypto.randomBytes(24));
  const challenge = toBase64Url(crypto.randomBytes(32));

  challengeStore.set(challengeId, {
    challenge,
    type: params.type,
    rpId: params.rpId,
    expectedOrigin: params.expectedOrigin,
    userId: params.userId,
    expiresAt: now + CHALLENGE_TTL_MS,
  });

  return { challengeId, challenge };
}

export function consumeWebAuthnChallenge(
  challengeId: string,
  expectedType: "register" | "login",
  expectedUserId?: string
): ChallengeEntry | null {
  if (!challengeId || typeof challengeId !== "string") return null;
  const entry = challengeStore.get(challengeId);
  // Consome imediatamente (uso único) para impedir ataques de replay
  challengeStore.delete(challengeId);

  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) return null;
  if (entry.type !== expectedType) return null;
  if (expectedType === "register" && expectedUserId && entry.userId !== expectedUserId) {
    return null;
  }
  return entry;
}

// ============================================================================
// Decodificador CBOR mínimo (RFC 8949) para attestationObject e chaves COSE
// ============================================================================
interface CborDecodeResult {
  value: any;
  offset: number;
}

const MAX_CBOR_DEPTH = 16;
const MAX_CBOR_ITEMS = 64;
const MAX_CBOR_BUFFER_BYTES = 16384;

function readCborLength(buf: Buffer, offset: number, additionalInfo: number): { length: number; nextOffset: number } {
  if (additionalInfo < 24) {
    return { length: additionalInfo, nextOffset: offset };
  }
  if (additionalInfo === 24) {
    if (offset + 1 > buf.length) throw new Error("CBOR truncated 1-byte length");
    return { length: buf.readUInt8(offset), nextOffset: offset + 1 };
  }
  if (additionalInfo === 25) {
    if (offset + 2 > buf.length) throw new Error("CBOR truncated 2-byte length");
    return { length: buf.readUInt16BE(offset), nextOffset: offset + 2 };
  }
  if (additionalInfo === 26) {
    if (offset + 4 > buf.length) throw new Error("CBOR truncated 4-byte length");
    return { length: buf.readUInt32BE(offset), nextOffset: offset + 4 };
  }
  throw new Error(`Unsupported CBOR length encoding: ${additionalInfo}`);
}

export function decodeCborValue(buf: Buffer, offset: number, depth = 0): CborDecodeResult {
  if (buf.length > MAX_CBOR_BUFFER_BYTES) {
    throw new Error("CBOR payload exceeds maximum allowed size");
  }
  if (depth > MAX_CBOR_DEPTH) {
    throw new Error("CBOR nesting depth limit exceeded");
  }
  if (offset >= buf.length) {
    throw new Error("Unexpected end of CBOR buffer");
  }
  const initialByte = buf[offset++];
  const majorType = initialByte >> 5;
  const additionalInfo = initialByte & 0x1f;

  switch (majorType) {
    case 0: {
      // Unsigned integer
      const { length, nextOffset } = readCborLength(buf, offset, additionalInfo);
      return { value: length, offset: nextOffset };
    }
    case 1: {
      // Negative integer
      const { length, nextOffset } = readCborLength(buf, offset, additionalInfo);
      return { value: -1 - length, offset: nextOffset };
    }
    case 2: {
      // Byte string
      const { length, nextOffset } = readCborLength(buf, offset, additionalInfo);
      if (length > MAX_CBOR_BUFFER_BYTES || nextOffset + length > buf.length) {
        throw new Error("CBOR byte string exceeds buffer bounds");
      }
      const slice = buf.subarray(nextOffset, nextOffset + length);
      return { value: Buffer.from(slice), offset: nextOffset + length };
    }
    case 3: {
      // Text string
      const { length, nextOffset } = readCborLength(buf, offset, additionalInfo);
      if (length > MAX_CBOR_BUFFER_BYTES || nextOffset + length > buf.length) {
        throw new Error("CBOR text string exceeds buffer bounds");
      }
      const text = buf.subarray(nextOffset, nextOffset + length).toString("utf8");
      return { value: text, offset: nextOffset + length };
    }
    case 4: {
      // Array
      const { length, nextOffset } = readCborLength(buf, offset, additionalInfo);
      if (length > MAX_CBOR_ITEMS) {
        throw new Error("CBOR array item limit exceeded");
      }
      let cursor = nextOffset;
      const arr: any[] = [];
      for (let i = 0; i < length; i++) {
        const item = decodeCborValue(buf, cursor, depth + 1);
        arr.push(item.value);
        cursor = item.offset;
      }
      return { value: arr, offset: cursor };
    }
    case 5: {
      // Map
      const { length, nextOffset } = readCborLength(buf, offset, additionalInfo);
      if (length > MAX_CBOR_ITEMS) {
        throw new Error("CBOR map entry limit exceeded");
      }
      let cursor = nextOffset;
      const map = new Map<any, any>();
      for (let i = 0; i < length; i++) {
        const k = decodeCborValue(buf, cursor, depth + 1);
        const v = decodeCborValue(buf, k.offset, depth + 1);
        map.set(k.value, v.value);
        cursor = v.offset;
      }
      return { value: map, offset: cursor };
    }
    case 7: {
      if (additionalInfo === 20) return { value: false, offset };
      if (additionalInfo === 21) return { value: true, offset };
      if (additionalInfo === 22) return { value: null, offset };
      if (additionalInfo === 23) return { value: undefined, offset };
      throw new Error(`Unsupported CBOR simple value: ${additionalInfo}`);
    }
    default:
      throw new Error(`Unsupported CBOR major type: ${majorType}`);
  }
}

/**
 * Converte uma chave pública COSE (EC2 P-256 ou RSA) em DER SPKI usando Node.js crypto JWK nativo.
 */
function coseKeyMapToSpki(coseMap: Map<any, any>): { spkiDer: Buffer; algorithm: number } {
  const kty = coseMap.get(1);
  const alg = coseMap.get(3);

  // EC2 (P-256 / ES256)
  if (kty === 2 && alg === -7) {
    const crv = coseMap.get(-1);
    const x: Buffer = coseMap.get(-2);
    const y: Buffer = coseMap.get(-3);
    if (crv !== 1 || !Buffer.isBuffer(x) || !Buffer.isBuffer(y)) {
      throw new Error("Invalid COSE EC2 P-256 public key");
    }
    const keyObj = crypto.createPublicKey({
      key: {
        kty: "EC",
        crv: "P-256",
        x: toBase64Url(x),
        y: toBase64Url(y),
      },
      format: "jwk",
    });
    const spkiDer = keyObj.export({ type: "spki", format: "der" }) as Buffer;
    return { spkiDer, algorithm: -7 };
  }

  // RSA (RS256)
  if (kty === 3 && alg === -257) {
    const n: Buffer = coseMap.get(-1);
    const e: Buffer = coseMap.get(-2);
    if (!Buffer.isBuffer(n) || !Buffer.isBuffer(e)) {
      throw new Error("Invalid COSE RSA public key");
    }
    const keyObj = crypto.createPublicKey({
      key: {
        kty: "RSA",
        n: toBase64Url(n),
        e: toBase64Url(e),
      },
      format: "jwk",
    });
    const spkiDer = keyObj.export({ type: "spki", format: "der" }) as Buffer;
    return { spkiDer, algorithm: -257 };
  }

  throw new Error(`Unsupported Passkey algorithm: kty=${String(kty)}, alg=${String(alg)}`);
}

export interface ParsedAuthenticatorData {
  rpIdHash: Buffer;
  flags: number;
  userPresent: boolean;
  userVerified: boolean;
  hasAttestedCredentialData: boolean;
  signCount: number;
  credentialId?: Buffer;
  cosePublicKeySpki?: Buffer;
  algorithm?: number;
}

export function parseAuthenticatorData(authData: Buffer): ParsedAuthenticatorData {
  if (authData.length < 37) {
    throw new Error("Authenticator data too short");
  }
  const rpIdHash = authData.subarray(0, 32);
  const flags = authData[32];
  const userPresent = (flags & 0x01) !== 0;
  const userVerified = (flags & 0x04) !== 0;
  const hasAttestedCredentialData = (flags & 0x40) !== 0;
  const signCount = authData.readUInt32BE(33);

  const result: ParsedAuthenticatorData = {
    rpIdHash,
    flags,
    userPresent,
    userVerified,
    hasAttestedCredentialData,
    signCount,
  };

  if (hasAttestedCredentialData) {
    // 16 bytes AAGUID + 2 bytes credIdLen
    if (authData.length < 55) {
      throw new Error("Attested credential data truncated");
    }
    const credIdLen = authData.readUInt16BE(53);
    const credIdStart = 55;
    const credIdEnd = credIdStart + credIdLen;
    if (authData.length < credIdEnd + 1) {
      throw new Error("Credential ID exceeds authenticator data length");
    }
    result.credentialId = Buffer.from(authData.subarray(credIdStart, credIdEnd));

    const coseDecoded = decodeCborValue(authData, credIdEnd);
    if (coseDecoded.value instanceof Map) {
      const { spkiDer, algorithm } = coseKeyMapToSpki(coseDecoded.value);
      result.cosePublicKeySpki = spkiDer;
      result.algorithm = algorithm;
    }
  }

  return result;
}

function verifyClientDataJson(
  clientDataJSONB64: string,
  expectedType: "webauthn.create" | "webauthn.get",
  expectedChallenge: string,
  expectedOrigin: string
): Buffer {
  const clientDataBuf = fromBase64Url(clientDataJSONB64);
  let parsed: any;
  try {
    parsed = JSON.parse(clientDataBuf.toString("utf8"));
  } catch {
    throw new Error("Malformed clientDataJSON");
  }

  if (parsed.type !== expectedType) {
    throw new Error(`Invalid clientDataJSON type: expected ${expectedType}`);
  }
  if (typeof parsed.challenge !== "string" || parsed.challenge !== expectedChallenge) {
    throw new Error("Challenge mismatch");
  }
  if (typeof parsed.origin !== "string" || parsed.origin.toLowerCase() !== expectedOrigin.toLowerCase()) {
    throw new Error(`Origin mismatch: got ${String(parsed.origin)}, expected ${expectedOrigin}`);
  }
  if (parsed.crossOrigin === true) {
    throw new Error("Cross-origin WebAuthn requests are not allowed");
  }

  return clientDataBuf;
}

function verifyRpIdHash(rpIdHash: Buffer, rpId: string): void {
  const expectedHash = crypto.createHash("sha256").update(rpId).digest();
  if (rpIdHash.length !== expectedHash.length || !crypto.timingSafeEqual(rpIdHash, expectedHash)) {
    throw new Error("RP ID hash mismatch");
  }
}

export function verifyPasskeyRegistration(params: {
  challengeEntry: ChallengeEntry;
  credentialId: string;
  clientDataJSON: string;
  attestationObject?: string;
  authenticatorData?: string;
  publicKeySpki?: string;
  algorithm?: number;
}): {
  credentialId: string;
  publicKeySpki: string;
  algorithm: number;
  signCount: number;
} {
  verifyClientDataJson(
    params.clientDataJSON,
    "webauthn.create",
    params.challengeEntry.challenge,
    params.challengeEntry.expectedOrigin
  );

  let authDataBuf: Buffer | null = null;
  if (params.attestationObject) {
    const attBuf = fromBase64Url(params.attestationObject);
    const decoded = decodeCborValue(attBuf, 0);
    if (decoded.value instanceof Map) {
      const extracted = decoded.value.get("authData");
      if (Buffer.isBuffer(extracted)) {
        authDataBuf = extracted;
      }
    }
  }
  if (!authDataBuf && params.authenticatorData) {
    authDataBuf = fromBase64Url(params.authenticatorData);
  }
  if (!authDataBuf) {
    throw new Error("Missing authenticatorData in registration payload");
  }

  const parsedAuth = parseAuthenticatorData(authDataBuf);
  verifyRpIdHash(parsedAuth.rpIdHash, params.challengeEntry.rpId);

  if (!parsedAuth.userPresent) {
    throw new Error("User presence flag (UP) not set");
  }
  if (!parsedAuth.userVerified) {
    throw new Error("User verification flag (UV) not set — local biometric/PIN verification is required");
  }

  // Verifica consistência do credentialId extraído do authenticatorData
  if (parsedAuth.credentialId) {
    const extractedCredId = toBase64Url(parsedAuth.credentialId);
    if (extractedCredId !== params.credentialId) {
      throw new Error("Credential ID mismatch with authenticatorData");
    }
  }

  // Determina a chave pública SPKI (prioriza a extraída do attestationObject CBOR autenticado; fallback para getPublicKey())
  let finalSpkiBuf: Buffer;
  let finalAlg: number;

  if (parsedAuth.cosePublicKeySpki && parsedAuth.algorithm) {
    finalSpkiBuf = parsedAuth.cosePublicKeySpki;
    finalAlg = parsedAuth.algorithm;
  } else if (params.publicKeySpki) {
    finalSpkiBuf = fromBase64Url(params.publicKeySpki);
    finalAlg = params.algorithm === -257 ? -257 : -7;
  } else {
    throw new Error("Could not extract Passkey public key");
  }

  // Valida que o SPKI é uma chave pública criptográfica válida no Node.js crypto
  const pubKeyObj = crypto.createPublicKey({ key: finalSpkiBuf, format: "der", type: "spki" });
  if (pubKeyObj.asymmetricKeyType !== "ec" && pubKeyObj.asymmetricKeyType !== "rsa") {
    throw new Error(`Unsupported asymmetric key type: ${pubKeyObj.asymmetricKeyType}`);
  }

  return {
    credentialId: params.credentialId,
    publicKeySpki: toBase64Url(finalSpkiBuf),
    algorithm: finalAlg,
    signCount: parsedAuth.signCount,
  };
}

export function verifyPasskeyAssertion(params: {
  challengeEntry: ChallengeEntry;
  storedRecord: StoredPasskeyRecord;
  clientDataJSON: string;
  authenticatorData: string;
  signature: string;
}): { newSignCount: number } {
  const clientDataBuf = verifyClientDataJson(
    params.clientDataJSON,
    "webauthn.get",
    params.challengeEntry.challenge,
    params.challengeEntry.expectedOrigin
  );

  const authDataBuf = fromBase64Url(params.authenticatorData);
  const parsedAuth = parseAuthenticatorData(authDataBuf);
  verifyRpIdHash(parsedAuth.rpIdHash, params.challengeEntry.rpId);

  if (!parsedAuth.userPresent) {
    throw new Error("User presence flag (UP) not set");
  }
  if (!parsedAuth.userVerified) {
    throw new Error("User verification flag (UV) not set — biometric/PIN verification required");
  }

  // Proteção anti-clonagem: se o autenticador usa contador monotônico, exige incremento
  if (parsedAuth.signCount > 0 && params.storedRecord.signCount > 0) {
    if (parsedAuth.signCount <= params.storedRecord.signCount) {
      throw new Error("Sign count did not increment — potential cloned authenticator");
    }
  }

  const clientDataHash = crypto.createHash("sha256").update(clientDataBuf).digest();
  const signedPayload = Buffer.concat([authDataBuf, clientDataHash]);
  const signatureBuf = fromBase64Url(params.signature);

  const spkiBuf = fromBase64Url(params.storedRecord.publicKeySpki);
  const publicKeyObj = crypto.createPublicKey({ key: spkiBuf, format: "der", type: "spki" });

  const isValid = crypto.verify("sha256", signedPayload, publicKeyObj, signatureBuf);
  if (!isValid) {
    throw new Error("Invalid WebAuthn cryptographic signature");
  }

  return {
    newSignCount: Math.max(parsedAuth.signCount, params.storedRecord.signCount),
  };
}

// ============================================================================
// Persistência de Chaves Públicas Passkey no Supabase (ai_settings) + cache RAM
// ============================================================================

async function upsertSetting(adminClient: SupabaseClient, key: string, value: string): Promise<void> {
  const { error } = await adminClient
    .from("ai_settings")
    .upsert({ config_key: key, config_value: value }, { onConflict: "config_key" });

  if (error) {
    // Fallback para ambientes onde onConflict não corresponde a unique constraint nomeada
    const { data: existing } = await adminClient
      .from("ai_settings")
      .select("config_key")
      .eq("config_key", key)
      .maybeSingle();

    if (existing) {
      const { error: updErr } = await adminClient
        .from("ai_settings")
        .update({ config_value: value })
        .eq("config_key", key);
      if (updErr) throw updErr;
    } else {
      const { error: insErr } = await adminClient
        .from("ai_settings")
        .insert({ config_key: key, config_value: value });
      if (insErr) throw insErr;
    }
  }
}

export async function savePasskeyRecord(
  adminClient: SupabaseClient | null,
  record: StoredPasskeyRecord
): Promise<void> {
  // Impede que um usuário sobrescreva ou sequestre o credentialId já vinculado a outra conta
  const existingRecord = await getPasskeyByCredentialId(adminClient, record.credentialId);
  if (existingRecord && existingRecord.userId !== record.userId) {
    throw new Error("PASSKEY_CREDENTIAL_CONFLICT");
  }

  memoryPasskeyByCred.set(record.credentialId, record);

  const existingIds = await getUserPasskeyCredentialIds(adminClient, record.userId);
  const nextIds = [record.credentialId, ...existingIds.filter((id) => id !== record.credentialId)].slice(
    0,
    MAX_PASSKEYS_PER_USER
  );
  memoryCredIdsByUser.set(record.userId, nextIds);

  if (adminClient) {
    await upsertSetting(adminClient, getCredStorageKey(record.credentialId), JSON.stringify(record));
    await upsertSetting(adminClient, getUserIndexStorageKey(record.userId), JSON.stringify(nextIds));
  }
}

export async function getPasskeyByCredentialId(
  adminClient: SupabaseClient | null,
  credentialId: string
): Promise<StoredPasskeyRecord | null> {
  if (!credentialId || typeof credentialId !== "string") return null;

  if (adminClient) {
    try {
      const { data, error } = await adminClient
        .from("ai_settings")
        .select("config_value")
        .eq("config_key", getCredStorageKey(credentialId))
        .maybeSingle();

      if (!error && data?.config_value) {
        const parsed = JSON.parse(data.config_value) as StoredPasskeyRecord;
        if (parsed && parsed.credentialId === credentialId && parsed.publicKeySpki) {
          memoryPasskeyByCred.set(credentialId, parsed);
          return parsed;
        }
      }
    } catch {
      // fallback para cache RAM
    }
  }

  return memoryPasskeyByCred.get(credentialId) || null;
}

export async function getUserPasskeyCredentialIds(
  adminClient: SupabaseClient | null,
  userId: string
): Promise<string[]> {
  if (!userId) return [];

  if (adminClient) {
    try {
      const { data, error } = await adminClient
        .from("ai_settings")
        .select("config_value")
        .eq("config_key", getUserIndexStorageKey(userId))
        .maybeSingle();

      if (!error && data?.config_value) {
        const parsed = JSON.parse(data.config_value);
        if (Array.isArray(parsed)) {
          const validIds = parsed.filter((id): id is string => typeof id === "string" && id.length > 0);
          memoryCredIdsByUser.set(userId, validIds);
          return validIds;
        }
      }
    } catch {
      // fallback para cache RAM
    }
  }

  return memoryCredIdsByUser.get(userId) || [];
}

export async function getUserPasskeys(
  adminClient: SupabaseClient | null,
  userId: string
): Promise<StoredPasskeyRecord[]> {
  const ids = await getUserPasskeyCredentialIds(adminClient, userId);
  if (ids.length === 0) return [];
  const results = await Promise.all(ids.map((id) => getPasskeyByCredentialId(adminClient, id)));
  return results.filter((r): r is StoredPasskeyRecord => r !== null && r.userId === userId);
}

export async function setUserPasskeyLoginEnabled(
  adminClient: SupabaseClient | null,
  userId: string,
  enabled: boolean
): Promise<number> {
  const passkeys = await getUserPasskeys(adminClient, userId);
  for (const record of passkeys) {
    await savePasskeyRecord(adminClient, {
      ...record,
      loginEnabled: enabled,
    });
  }
  return passkeys.length;
}

export async function deleteUserPasskeys(
  adminClient: SupabaseClient | null,
  userId: string,
  targetCredentialId?: string
): Promise<number> {
  const existingIds = await getUserPasskeyCredentialIds(adminClient, userId);
  const idsToDelete = targetCredentialId
    ? existingIds.filter((id) => id === targetCredentialId)
    : existingIds;

  const remainingIds = existingIds.filter((id) => !idsToDelete.includes(id));
  memoryCredIdsByUser.set(userId, remainingIds);

  for (const id of idsToDelete) {
    memoryPasskeyByCred.delete(id);
  }

  if (adminClient) {
    for (const id of idsToDelete) {
      await adminClient.from("ai_settings").delete().eq("config_key", getCredStorageKey(id));
    }
    if (remainingIds.length === 0) {
      await adminClient.from("ai_settings").delete().eq("config_key", getUserIndexStorageKey(userId));
    } else {
      await upsertSetting(adminClient, getUserIndexStorageKey(userId), JSON.stringify(remainingIds));
    }
  }

  return idsToDelete.length;
}
