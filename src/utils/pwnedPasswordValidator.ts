import { encryptPayload, decryptPayload } from "@/lib/security/cryptoService";

/**
 * Utilitário de segurança para verificação de senhas vazadas usando HaveIBeenPwned (k-Anonymity)
 * e Web Crypto API nativa do navegador (crypto.subtle).
 *
 * A senha original NUNCA é enviada nem armazenada em texto puro:
 * 1. Gera o hash SHA-1 localmente no navegador.
 * 2. Envia APENAS os 5 primeiros caracteres do hash (prefixo k-Anonymity) para consulta com Add-Padding.
 * 3. Compara os 35 caracteres restantes (sufixo) exclusivamente na memória local.
 * 4. Opcionalmente guarda um vigia criptografado (AES-256-GCM com rotação anual) contendo apenas
 *    o prefixo + sufixo SHA-1 para revalidar sessões já autenticadas sem nunca armazenar a senha.
 */

export const PW_WATCH_STORAGE_PREFIX = "biblia_pw_watch_";
const PW_WATCH_RECHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 horas

export interface PasswordHashParts {
  prefix: string;
  suffix: string;
}

export interface PwnedCheckResult {
  isPwned: boolean;
  count: number;
  prefix?: string;
  checkedOnline?: boolean;
  error?: string;
}

interface EncryptedPasswordWatchPayload {
  prefix: string;
  suffix: string;
  checkedAt: number;
  leakCount: number;
}

/**
 * Calcula o hash SHA-1 de uma string usando a Web Crypto API nativa do navegador (crypto.subtle).
 * Retorna a string do hash em letras maiúsculas (40 caracteres hexadecimais).
 */
export async function sha1Hex(text: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

/**
 * Divide a senha em prefixo (5 chars enviados para k-Anonymity) e sufixo (35 chars locais).
 */
export async function computePasswordHashParts(password: string): Promise<PasswordHashParts> {
  const fullHash = await sha1Hex(password);
  return {
    prefix: fullHash.substring(0, 5),
    suffix: fullHash.substring(5),
  };
}

/**
 * Analisa a resposta textual da API HIBP (formato SUFIXO:CONTAGEM) ignorando linhas de padding (:0).
 */
export function parsePwnedRangeResponse(responseText: string, suffix: string): number {
  const targetSuffix = suffix.trim().toUpperCase();
  if (!responseText || targetSuffix.length !== 35) return 0;

  const lines = responseText.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;

    const lineSuffix = line.substring(0, colonIdx).trim().toUpperCase();
    if (lineSuffix !== targetSuffix) continue;

    const countStr = line.substring(colonIdx + 1).trim();
    const count = parseInt(countStr, 10);
    if (!isNaN(count) && count > 0) {
      return count;
    }
    return 0;
  }

  return 0;
}

/**
 * Consulta a API de vazamentos usando apenas os 5 primeiros caracteres do hash SHA-1 (k-Anonymity).
 */
export async function checkPwnedByHashParts(prefix: string, suffix: string): Promise<PwnedCheckResult> {
  const cleanPrefix = prefix.trim().toUpperCase();
  const cleanSuffix = suffix.trim().toUpperCase();

  if (!/^[0-9A-F]{5}$/.test(cleanPrefix) || !/^[0-9A-F]{35}$/.test(cleanSuffix)) {
    return { isPwned: false, count: 0, checkedOnline: false };
  }

  try {
    let responseText: string | null = null;

    // Estratégia 1: Proxy local do servidor (/api/pwned-check/PREFIX com Add-Padding)
    try {
      const controller1 = new AbortController();
      const timeout1 = setTimeout(() => controller1.abort(), 5000);
      const proxyRes = await fetch(`/api/pwned-check/${cleanPrefix}`, {
        method: "GET",
        signal: controller1.signal,
      });
      clearTimeout(timeout1);
      if (proxyRes.ok) {
        responseText = await proxyRes.text();
      }
    } catch (e) {
      console.warn("[PwnedCheck] Proxy local falhou, tentando requisição direta HIBP...", e);
    }

    // Estratégia 2: Fallback direto na API pública HIBP com Add-Padding
    if (!responseText) {
      try {
        const controller2 = new AbortController();
        const timeout2 = setTimeout(() => controller2.abort(), 5000);
        const directRes = await fetch(`https://api.pwnedpasswords.com/range/${cleanPrefix}`, {
          method: "GET",
          signal: controller2.signal,
          headers: {
            "Add-Padding": "true",
          },
        });
        clearTimeout(timeout2);
        if (directRes.ok) {
          responseText = await directRes.text();
        }
      } catch (e) {
        console.warn("[PwnedCheck] Requisição direta HIBP também falhou.", e);
      }
    }

    if (!responseText) {
      return { isPwned: false, count: 0, prefix: cleanPrefix, checkedOnline: false };
    }

    const count = parsePwnedRangeResponse(responseText, cleanSuffix);
    if (count > 0) {
      const formattedCount = count.toLocaleString("pt-BR");
      return {
        isPwned: true,
        count,
        prefix: cleanPrefix,
        checkedOnline: true,
        error: `Esta senha já apareceu em ${formattedCount} vazamentos de dados na internet. Por segurança, escolha outra senha mais forte.`,
      };
    }

    return { isPwned: false, count: 0, prefix: cleanPrefix, checkedOnline: true };
  } catch (err) {
    console.warn("[PwnedCheck] Erro inesperado ao consultar vazamentos:", err);
    return { isPwned: false, count: 0, prefix: cleanPrefix, checkedOnline: false };
  }
}

/**
 * Consulta a API gratuita HaveIBeenPwned usando o modelo de k-Anonymity.
 * Envia apenas os 5 primeiros caracteres do hash SHA-1 da senha para a API.
 * A senha original NUNCA é transmitida nem sai do navegador do usuário.
 */
export async function checkPwnedPassword(password: string): Promise<PwnedCheckResult> {
  if (!password) {
    return { isPwned: false, count: 0, checkedOnline: false };
  }

  try {
    const { prefix, suffix } = await computePasswordHashParts(password);
    return await checkPwnedByHashParts(prefix, suffix);
  } catch (err) {
    console.warn("[PwnedCheck] Erro ao calcular hash da senha:", err);
    return { isPwned: false, count: 0, checkedOnline: false };
  }
}

/**
 * Salva um vigia criptografado (AES-256-GCM com rotação anual) contendo apenas os fragmentos
 * SHA-1 da senha para monitorar sessões autenticadas sem jamais armazenar a senha em texto puro.
 */
export async function saveEncryptedPasswordWatch(
  password: string,
  userId: string,
  leakCount: number = 0
): Promise<void> {
  if (!password || !userId || typeof localStorage === "undefined") return;
  try {
    const { prefix, suffix } = await computePasswordHashParts(password);
    const payload: EncryptedPasswordWatchPayload = {
      prefix,
      suffix,
      checkedAt: Date.now(),
      leakCount: Math.max(0, Math.floor(leakCount)),
    };
    const encrypted = await encryptPayload(JSON.stringify(payload), userId);
    localStorage.setItem(`${PW_WATCH_STORAGE_PREFIX}${userId}`, encrypted);
  } catch (err) {
    console.warn("[PwnedCheck] Não foi possível salvar o vigia criptografado:", err);
  }
}

/**
 * Revalida o vigia criptografado de uma sessão já autenticada enviando apenas o prefixo de 5 chars.
 * Se a senha aparecer em novos vazamentos, retorna isPwned=true para forçar a troca obrigatória.
 */
export async function checkStoredEncryptedPasswordLeak(
  userId: string,
  force: boolean = false
): Promise<PwnedCheckResult & { hasWatch: boolean }> {
  if (!userId || typeof localStorage === "undefined") {
    return { isPwned: false, count: 0, hasWatch: false, checkedOnline: false };
  }

  const key = `${PW_WATCH_STORAGE_PREFIX}${userId}`;
  const raw = localStorage.getItem(key);
  if (!raw) {
    return { isPwned: false, count: 0, hasWatch: false, checkedOnline: false };
  }

  try {
    const decryptedText = await decryptPayload(raw, userId);
    if (!decryptedText) {
      localStorage.removeItem(key);
      return { isPwned: false, count: 0, hasWatch: false, checkedOnline: false };
    }
    const parsed = JSON.parse(decryptedText) as EncryptedPasswordWatchPayload;
    if (!parsed || !parsed.prefix || !parsed.suffix) {
      localStorage.removeItem(key);
      return { isPwned: false, count: 0, hasWatch: false, checkedOnline: false };
    }

    const now = Date.now();
    // Se já havia um vazamento pendente marcado, força verificação imediata
    if (!force && parsed.leakCount === 0 && now - parsed.checkedAt < PW_WATCH_RECHECK_INTERVAL_MS) {
      return {
        isPwned: false,
        count: 0,
        prefix: parsed.prefix,
        hasWatch: true,
        checkedOnline: false,
      };
    }

    const result = await checkPwnedByHashParts(parsed.prefix, parsed.suffix);
    if (result.checkedOnline) {
      const updated: EncryptedPasswordWatchPayload = {
        prefix: parsed.prefix,
        suffix: parsed.suffix,
        checkedAt: now,
        leakCount: result.isPwned ? result.count : 0,
      };
      const reEncrypted = await encryptPayload(JSON.stringify(updated), userId);
      localStorage.setItem(key, reEncrypted);
    }

    return {
      ...result,
      hasWatch: true,
    };
  } catch {
    localStorage.removeItem(key);
    return { isPwned: false, count: 0, hasWatch: false, checkedOnline: false };
  }
}

/**
 * Remove o vigia criptografado da senha (chamado no logout).
 */
export function clearEncryptedPasswordWatch(userId?: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    if (userId) {
      localStorage.removeItem(`${PW_WATCH_STORAGE_PREFIX}${userId}`);
      return;
    }
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PW_WATCH_STORAGE_PREFIX)) {
        keys.push(k);
      }
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignora
  }
}
