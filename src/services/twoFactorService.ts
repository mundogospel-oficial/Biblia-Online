import QRCode from "qrcode";
import { supabase } from "@/integrations/supabase/client";

// Implementação RFC 6238 / RFC 4226 TOTP compatível universal com Google Authenticator
// sem depender de módulos Node.js no bundle do navegador do Vite.

const BASE32_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/**
 * Decodifica uma chave Base32 (padrão Google Authenticator) em Uint8Array
 */
function base32ToUint8Array(base32: string): Uint8Array {
  const clean = base32.replace(/=+$/, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < clean.length; i++) {
    const val = BASE32_CHARS.indexOf(clean.charAt(i));
    if (val === -1) continue;
    value = (value << 5) | val;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return new Uint8Array(bytes);
}

/**
 * Gera um segredo Base32 aleatório (160 bits / 32 chars)
 */
export function generateTotpSecret(): string {
  const buffer = new Uint8Array(20);
  const cryptoObj = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== "function") {
    throw new Error("Ambiente sem gerador criptográfico seguro para criar chave 2FA.");
  }
  cryptoObj.getRandomValues(buffer);

  let secret = "";
  let bits = 0;
  let value = 0;

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      secret += BASE32_CHARS[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    secret += BASE32_CHARS[(value << (5 - bits)) & 31];
  }

  return secret;
}

/**
 * Gera o código TOTP de 6 dígitos para um determinado timestamp usando Web Crypto HMAC-SHA1
 */
export async function generateTotpCode(secret: string, timestamp: number = Date.now(), stepSeconds = 30): Promise<string> {
  const counter = Math.floor(timestamp / 1000 / stepSeconds);
  const counterBuffer = new ArrayBuffer(8);
  const counterView = new DataView(counterBuffer);
  // Big-endian 64-bit integer
  counterView.setUint32(0, Math.floor(counter / 0x100000000));
  counterView.setUint32(4, counter & 0xffffffff);

  const keyBytes = base32ToUint8Array(secret);
  const cryptoSubtle = globalThis.crypto?.subtle || (typeof window !== "undefined" ? window.crypto?.subtle : undefined);
  if (!cryptoSubtle) {
    throw new Error("Ambiente sem Web Crypto Subtle disponível para TOTP.");
  }
  const cryptoKey = await cryptoSubtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: { name: "SHA-1" } },
    false,
    ["sign"]
  );

  const signature = await cryptoSubtle.sign("HMAC", cryptoKey, counterBuffer);
  const hmacResult = new Uint8Array(signature);

  // Dynamic truncation (RFC 4226)
  const offset = hmacResult[hmacResult.length - 1] & 0x0f;
  const binary =
    ((hmacResult[offset] & 0x7f) << 24) |
    ((hmacResult[offset + 1] & 0xff) << 16) |
    ((hmacResult[offset + 2] & 0xff) << 8) |
    (hmacResult[offset + 3] & 0xff);

  const otp = binary % 1000000;
  return otp.toString().padStart(6, "0");
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Valida o token TOTP com janela de tolerância de ±1 passo (30s antes e depois)
 */
export async function verifyTotpCode(token: string, secret: string): Promise<boolean> {
  if (!token || !secret) return false;
  const cleanToken = token.replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(cleanToken)) return false;

  const now = Date.now();
  const steps = [-1, 0, 1]; // Tolerância de 30s para relógios dessincronizados

  for (const stepOffset of steps) {
    try {
      const generated = await generateTotpCode(secret, now + stepOffset * 30 * 1000);
      if (timingSafeEqualString(generated, cleanToken)) {
        return true;
      }
    } catch (err) {
      console.error("[TOTP Verify] Erro ao calcular HMAC:", err);
    }
  }

  return false;
}

export interface TwoFactorSetupData {
  secret: string;
  otpauthUrl: string;
  qrCodeDataUrl: string;
  backupCodes: string[];
}

export interface TwoFactorStatus {
  enabled: boolean;
  hasSecret: boolean;
}

/**
 * Gera um segredo TOTP, URL otpauth, QR Code e códigos de backup para o usuário
 */
export async function generateTwoFactorSetup(userEmail: string, appName = "Biblia Online"): Promise<TwoFactorSetupData> {
  const secret = generateTotpSecret();
  const cleanEmail = encodeURIComponent(userEmail.trim().toLowerCase());
  const cleanApp = encodeURIComponent(appName);
  
  const otpauthUrl = `otpauth://totp/${cleanApp}:${cleanEmail}?secret=${secret}&issuer=${cleanApp}&algorithm=SHA1&digits=6&period=30`;
  
  const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 260,
    color: {
      dark: '#0f172a',
      light: '#ffffff'
    }
  });

  // Gera 6 códigos de backup alfanuméricos criptograficamente seguros (ex: ABCD-1234)
  const backupAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const backupCodes: string[] = [];
  for (let i = 0; i < 6; i++) {
    const rnd = new Uint8Array(8);
    window.crypto.getRandomValues(rnd);
    let part1 = "";
    let part2 = "";
    for (let j = 0; j < 4; j++) {
      part1 += backupAlphabet[rnd[j] % backupAlphabet.length];
      part2 += backupAlphabet[rnd[j + 4] % backupAlphabet.length];
    }
    backupCodes.push(`${part1}-${part2}`);
  }

  return {
    secret,
    otpauthUrl,
    qrCodeDataUrl,
    backupCodes,
  };
}

/**
 * Ativa o 2FA para o usuário no banco de dados (tabela profiles) após confirmação do primeiro código
 */
export async function enableTwoFactorForUser(
  _userId: string,
  secret: string,
  backupCodes: string[],
  verificationToken: string
): Promise<{ success: boolean; error?: string }> {
  const isValid = await verifyTotpCode(verificationToken, secret);
  if (!isValid) {
    return { success: false, error: "Código do autenticador inválido ou expirado. Tente novamente." };
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    if (!token) {
      return { success: false, error: "Sessão expirada. Faça login novamente para ativar o 2FA." };
    }

    const resp = await fetch("/api/auth/2fa/enable", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ secret, backupCodes, verificationToken })
    });
    const resData = await resp.json().catch(() => null);
    if (resp.ok && resData?.success) {
      return { success: true };
    }

    return {
      success: false,
      error: resData?.error && resData.error !== "SERVICE_ROLE_UNAVAILABLE"
        ? resData.error
        : "Não foi possível salvar a verificação em duas etapas no servidor seguro."
    };
  } catch (err: any) {
    console.error("[2FA] Erro inesperado ao ativar 2FA:", err);
    return { success: false, error: "Falha de conexão ao ativar a verificação em duas etapas." };
  }
}

/**
 * Desativa o 2FA para o usuário via rota autenticada no servidor, exigindo confirmação do código atual
 */
export async function disableTwoFactorForUser(
  _userId: string,
  verificationCode: string
): Promise<{ success: boolean; error?: string }> {
  const cleanCode = String(verificationCode || "").trim();
  if (!cleanCode) {
    return { success: false, error: "Informe o código atual do autenticador ou um código de recuperação." };
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    if (!token) {
      return { success: false, error: "Sessão expirada. Faça login novamente." };
    }

    const resp = await fetch("/api/auth/2fa/disable", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ code: cleanCode })
    });
    const resData = await resp.json().catch(() => null);
    if (resp.ok && resData?.success) {
      return { success: true };
    }

    return {
      success: false,
      error: resData?.error && resData.error !== "SERVICE_ROLE_UNAVAILABLE"
        ? resData.error
        : "Não foi possível desativar o 2FA no momento."
    };
  } catch (err: any) {
    console.error("[2FA] Erro ao desativar 2FA:", err);
    return { success: false, error: "Falha de conexão ao desativar o 2FA." };
  }
}

/**
 * Verifica estritamente no servidor se o usuário exige desafio 2FA no login (fail-closed)
 */
export async function checkTwoFactorRequiredStrict(
  userId: string
): Promise<{ required: boolean; error?: string }> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      try {
        const resp = await fetch("/api/auth/2fa/status", {
          headers: { "Authorization": `Bearer ${session.access_token}` }
        });
        if (resp.ok) {
          const statusData = await resp.json();
          if (typeof statusData?.enabled === "boolean") {
            return { required: statusData.enabled };
          }
        }
      } catch {}
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("two_factor_enabled")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      return {
        required: true,
        error: "Não foi possível confirmar o status de verificação em duas etapas. Tente novamente."
      };
    }

    return { required: Boolean((data as any)?.two_factor_enabled) };
  } catch {
    return {
      required: true,
      error: "Falha de conexão ao verificar a proteção 2FA da sua conta."
    };
  }
}

/**
 * Consulta o status de 2FA do usuário via servidor autenticado (com fallback seguro)
 */
export async function getTwoFactorStatus(userId: string): Promise<TwoFactorStatus> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      try {
        const resp = await fetch("/api/auth/2fa/status", {
          headers: { "Authorization": `Bearer ${session.access_token}` }
        });
        if (resp.ok) {
          const statusData = await resp.json();
          if (typeof statusData.enabled === "boolean") {
            return { enabled: statusData.enabled, hasSecret: Boolean(statusData.hasSecret) };
          }
        }
      } catch {}
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("two_factor_enabled")
      .eq("id", userId)
      .maybeSingle();

    if (error || !data) {
      return { enabled: false, hasSecret: false };
    }

    const enabled = Boolean((data as any).two_factor_enabled);
    return {
      enabled,
      hasSecret: enabled,
    };
  } catch (err) {
    console.error("[2FA] Erro ao verificar status:", err);
    return { enabled: false, hasSecret: false };
  }
}

/**
 * Valida o 2FA no momento do login contra o servidor seguro (backend)
 * Nunca expõe chaves TOTP ou códigos de backup no navegador do usuário
 */
export async function validateLoginTwoFactor(
  userId: string,
  codeOrBackup: string
): Promise<{ success: boolean; error?: string }> {
  const cleanInput = codeOrBackup.trim().toUpperCase();

  try {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch("/api/auth/2fa/verify", {
      method: "POST",
      headers,
      body: JSON.stringify({ userId, code: cleanInput }),
    });

    if (response.ok) {
      const result = await response.json();
      if (result.valid) {
        return { success: true };
      }
      return { success: false, error: result.error || "Código de autenticação incorreto." };
    }

    const errData = await response.json().catch(() => null);
    return { success: false, error: errData?.error || "Código de autenticação ou de recuperação incorreto." };
  } catch (err: any) {
    console.error("[2FA] Erro na validação de login via servidor:", err);
    return { success: false, error: "Falha de conexão ao validar 2FA com o servidor." };
  }
}
