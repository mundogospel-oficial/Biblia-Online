/**
 * End-to-End Cryptography Engine for local & synced AI chat messages (AES-256-GCM).
 * Uses native Web Crypto API (SubtleCrypto) with non-extractable keys and
 * automatic 1-year key rotation (365-day cryptoperiod).
 * Note: Backup export/import encryption is handled strictly server-side inside
 * the binary vault — no vault or master keys ever exist in the frontend.
 */

export const CRYPTO_KEY_LIFETIME_MS = 365 * 24 * 60 * 60 * 1000; // 1 year (365 days)

const LEGACY_ENCRYPTION_PREFIX = "enc:v1:";
const CURRENT_ENCRYPTION_PREFIX = "enc:v2:";
const EPHEMERAL_GUEST_KEY_STORAGE = "__biblia_local_ephemeral_k_v2";
const LEGACY_EPHEMERAL_GUEST_KEY_STORAGE = "__biblia_local_ephemeral_k";

/**
 * Computes the active 1-year cryptographic rotation epoch.
 * Increments automatically every 365 days.
 */
export function getCryptoKeyEpoch(nowMs: number = Date.now()): number {
  return Math.max(0, Math.floor(nowMs / CRYPTO_KEY_LIFETIME_MS));
}

export function isEncryptedPayload(text: unknown): text is string {
  return (
    typeof text === "string" &&
    (text.startsWith(CURRENT_ENCRYPTION_PREFIX) ||
      text.startsWith(LEGACY_ENCRYPTION_PREFIX))
  );
}

/**
 * Inspects an encrypted payload header to determine whether its 1-year key
 * lifetime has elapsed or belongs to a previous rotation epoch (or legacy v1).
 */
export function needsKeyRotation(
  encryptedText: unknown,
  nowMs: number = Date.now()
): boolean {
  if (typeof encryptedText !== "string") return false;
  if (encryptedText.startsWith(LEGACY_ENCRYPTION_PREFIX)) return true;
  if (!encryptedText.startsWith(CURRENT_ENCRYPTION_PREFIX)) return false;

  const body = encryptedText.substring(CURRENT_ENCRYPTION_PREFIX.length);
  const parts = body.split(":");
  if (parts.length !== 5) return true;

  const epoch = Number(parts[0]);
  const issuedAtMs = Number(parts[1]);
  if (!Number.isInteger(epoch) || !Number.isFinite(issuedAtMs)) return true;

  const currentEpoch = getCryptoKeyEpoch(nowMs);
  if (epoch !== currentEpoch) return true;
  if (nowMs - issuedAtMs >= CRYPTO_KEY_LIFETIME_MS) return true;

  return false;
}

function generateRandomHex(byteLength = 32): string {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Generates or retrieves a per-session CSPRNG 256-bit key for unauthenticated guest sessions,
 * automatically rotating it after 1 year (or when the annual epoch advances).
 */
function getEphemeralGuestSecret(nowMs: number = Date.now()): string {
  const currentEpoch = getCryptoKeyEpoch(nowMs);
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem(LEGACY_EPHEMERAL_GUEST_KEY_STORAGE);
      const raw = sessionStorage.getItem(EPHEMERAL_GUEST_KEY_STORAGE);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          secret?: string;
          epoch?: number;
          createdAt?: number;
          expiresAt?: number;
        };
        if (
          parsed &&
          typeof parsed.secret === "string" &&
          parsed.secret.length >= 64 &&
          parsed.epoch === currentEpoch &&
          typeof parsed.expiresAt === "number" &&
          nowMs < parsed.expiresAt
        ) {
          return parsed.secret;
        }
      }
      const nextSecret = generateRandomHex(32);
      sessionStorage.setItem(
        EPHEMERAL_GUEST_KEY_STORAGE,
        JSON.stringify({
          secret: nextSecret,
          epoch: currentEpoch,
          createdAt: nowMs,
          expiresAt: nowMs + CRYPTO_KEY_LIFETIME_MS,
        })
      );
      return nextSecret;
    }
  } catch {
    // Fallback to in-memory random bytes when storage is unavailable
  }
  return generateRandomHex(32);
}

/**
 * Derives a non-extractable 256-bit AES-GCM key using PBKDF2-SHA256 (100,000 iterations).
 * For v2 payloads, the key material is domain-separated by the 1-year rotation epoch
 * so that the derived encryption key automatically changes every 1 year.
 */
async function deriveKey(
  secret: string,
  salt: Uint8Array,
  epoch?: number
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const scopedMaterial =
    typeof epoch === "number"
      ? `${secret}::biblia-annual-key-v2:${epoch}`
      : secret;
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(scopedMaterial),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function bufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Encrypts a text string with AES-256-GCM under the active 1-year key epoch (`enc:v2:`).
 * If given an already-encrypted payload from a previous/expired epoch (or legacy `enc:v1:`),
 * automatically decrypts and re-encrypts it with the new annual key.
 */
export async function encryptPayload(
  text: string,
  userSecret?: string,
  nowMs: number = Date.now()
): Promise<string> {
  if (!text || typeof text !== "string") {
    return text;
  }

  let plaintext = text;
  if (isEncryptedPayload(text)) {
    if (!needsKeyRotation(text, nowMs)) {
      return text;
    }
    const decrypted = await decryptPayload(text, userSecret);
    if (!decrypted || isEncryptedPayload(decrypted)) {
      return text;
    }
    plaintext = decrypted;
  }

  try {
    const epoch = getCryptoKeyEpoch(nowMs);
    const issuedAtMs = Math.floor(nowMs);
    const activeSecret =
      userSecret && userSecret.length > 0
        ? userSecret
        : getEphemeralGuestSecret(nowMs);
    const enc = new TextEncoder();
    const data = enc.encode(plaintext);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const additionalData = enc.encode(`enc:v2:${epoch}:${issuedAtMs}`);

    const key = await deriveKey(activeSecret, salt, epoch);
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData },
      key,
      data
    );

    const saltB64 = bufferToBase64(salt.buffer);
    const ivB64 = bufferToBase64(iv.buffer);
    const cipherB64 = bufferToBase64(encrypted);

    return `${CURRENT_ENCRYPTION_PREFIX}${epoch}:${issuedAtMs}:${saltB64}:${ivB64}:${cipherB64}`;
  } catch (err) {
    console.warn("[CryptoService] Fallback de segurança para payload:", err);
    return plaintext;
  }
}

/**
 * Decrypts an AES-256-GCM payload (`enc:v2:` with annual epoch + AAD, or legacy `enc:v1:`).
 * Never exposes raw ciphertext if decryption fails.
 */
export async function decryptPayload(
  encryptedText: string,
  userSecret?: string
): Promise<string> {
  if (!encryptedText || typeof encryptedText !== "string") {
    return "";
  }

  if (!isEncryptedPayload(encryptedText)) {
    return encryptedText;
  }

  const secretsToTry: string[] = [];
  if (userSecret && userSecret.length > 0) {
    secretsToTry.push(userSecret);
  }
  if (!userSecret || (typeof sessionStorage !== "undefined" && sessionStorage.getItem(EPHEMERAL_GUEST_KEY_STORAGE))) {
    secretsToTry.push(getEphemeralGuestSecret());
  }
  const uniqueSecrets = Array.from(new Set(secretsToTry));
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  if (encryptedText.startsWith(CURRENT_ENCRYPTION_PREFIX)) {
    const body = encryptedText.substring(CURRENT_ENCRYPTION_PREFIX.length);
    const parts = body.split(":");
    if (parts.length !== 5) return "";

    const [epochStr, issuedAtStr, saltB64, ivB64, cipherB64] = parts;
    const epoch = Number(epochStr);
    const issuedAtMs = Number(issuedAtStr);
    if (!Number.isInteger(epoch) || epoch < 0 || !Number.isFinite(issuedAtMs)) {
      return "";
    }

    const additionalData = enc.encode(`enc:v2:${epoch}:${issuedAtMs}`);

    for (const secret of uniqueSecrets) {
      try {
        const salt = new Uint8Array(base64ToBuffer(saltB64));
        const iv = new Uint8Array(base64ToBuffer(ivB64));
        const cipher = base64ToBuffer(cipherB64);

        const key = await deriveKey(secret, salt, epoch);
        const decrypted = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv, additionalData },
          key,
          cipher
        );

        const result = dec.decode(decrypted);
        if (result && !isEncryptedPayload(result)) {
          return result;
        }
      } catch {
        // Try next candidate secret
      }
    }

    return "";
  }

  // Legacy v1 compatibility for seamless migration into annual v2 rotation
  for (const secret of uniqueSecrets) {
    try {
      const body = encryptedText.substring(LEGACY_ENCRYPTION_PREFIX.length);
      const parts = body.split(":");
      if (parts.length !== 3) continue;

      const [saltB64, ivB64, cipherB64] = parts;
      const salt = new Uint8Array(base64ToBuffer(saltB64));
      const iv = new Uint8Array(base64ToBuffer(ivB64));
      const cipher = base64ToBuffer(cipherB64);

      const key = await deriveKey(secret, salt);
      const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv },
        key,
        cipher
      );

      const result = dec.decode(decrypted);
      if (result && !isEncryptedPayload(result)) {
        return result;
      }
    } catch {
      // Try next candidate secret
    }
  }

  // Never expose raw enc:v1:/enc:v2: ciphertext in UI
  return "";
}

/**
 * Checks whether any message in a conversation uses an expired (> 1 year) or legacy key.
 */
export function conversationNeedsKeyRotation<T extends { content: string }>(
  messages: T[],
  nowMs: number = Date.now()
): boolean {
  if (!Array.isArray(messages)) return false;
  return messages.some((msg) => Boolean(msg?.content) && needsKeyRotation(msg.content, nowMs));
}

/**
 * Encrypts (or rotates expired keys for) an entire conversation message list.
 */
export async function encryptConversationMessages<T extends { content: string }>(
  messages: T[],
  userSecret?: string,
  nowMs: number = Date.now()
): Promise<T[]> {
  if (!Array.isArray(messages)) return messages;
  return Promise.all(
    messages.map(async (msg) => {
      if (!msg.content) return msg;
      const encContent = await encryptPayload(msg.content, userSecret, nowMs);
      return { ...msg, content: encContent };
    })
  );
}

/**
 * Decrypts conversation messages.
 */
export async function decryptConversationMessages<T extends { content: string }>(
  messages: T[],
  userSecret?: string
): Promise<T[]> {
  if (!Array.isArray(messages)) return messages;
  return Promise.all(
    messages.map(async (msg) => {
      if (!msg.content) return msg;
      const decContent = await decryptPayload(msg.content, userSecret);
      return { ...msg, content: decContent };
    })
  );
}

export async function computeSha256(text: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
