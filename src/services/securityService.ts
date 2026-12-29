import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";

export interface SecurityBanRecord {
  fingerprint: string;
  ipAddress?: string | null;
  userId?: string | null;
  userEmail?: string | null;
  reason: string;
  errorCode: string;
  score: number;
  url?: string;
  timestamp?: string;
}

const LOCAL_BAN_KEY = "sentinel_ip_blocked_v1";
const COOKIE_BAN_KEY = "sentinel_ip_blocked_cookie";

const generateSecureHex = (bytesLen = 4): string => {
  try {
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      const buf = new Uint8Array(bytesLen);
      crypto.getRandomValues(buf);
      return Array.from(buf).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
  } catch {}
  return Date.now().toString(16);
};

// Helper em Cookie para dificultar que a pessoa limpe apenas o localStorage
const setBanCookie = (val: string) => {
  try {
    if (typeof document !== "undefined") {
      const isHttps = typeof window !== "undefined" && window.location.protocol === "https:";
      const secureAttr = isHttps ? "; Secure" : "";
      document.cookie = `${COOKIE_BAN_KEY}=${encodeURIComponent(val)}; max-age=315360000; path=/; SameSite=Strict${secureAttr}`;
    }
  } catch (e) {
    console.warn("Could not set ban cookie:", e);
  }
};

const getBanCookie = (): string | null => {
  try {
    if (typeof document === "undefined") return null;
    const match = document.cookie.match(new RegExp("(^| )" + COOKIE_BAN_KEY + "=([^;]+)"));
    return match ? decodeURIComponent(match[2]) : null;
  } catch {
    return null;
  }
};

const removeBanCookie = () => {
  try {
    if (typeof document !== "undefined") {
      const isHttps = typeof window !== "undefined" && window.location.protocol === "https:";
      const secureAttr = isHttps ? "; Secure" : "";
      document.cookie = `${COOKIE_BAN_KEY}=; max-age=0; path=/; SameSite=Strict${secureAttr}`;
    }
  } catch (e) {
    console.warn("Could not remove ban cookie:", e);
  }
};

export const saveLocalBan = (banInfo: SecurityBanRecord) => {
  try {
    const fullRecord = {
      ...banInfo,
      bannedAt: banInfo.timestamp || new Date().toISOString()
    };
    const jsonStr = JSON.stringify(fullRecord);
    localStorage.setItem(LOCAL_BAN_KEY, jsonStr);
    setBanCookie(jsonStr);

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("sentinel-block-change", { detail: { isBlocked: true, record: fullRecord } }));
    }
  } catch (e) {
    console.warn("Could not save local ban state:", e);
  }
};

export const getLocalBan = (): SecurityBanRecord | null => {
  try {
    let raw = localStorage.getItem(LOCAL_BAN_KEY);
    if (!raw) {
      raw = getBanCookie();
    }
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const clearLocalBan = () => {
  try {
    localStorage.removeItem(LOCAL_BAN_KEY);
    removeBanCookie();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("sentinel-block-change", { detail: { isBlocked: false, record: null } }));
    }
  } catch (e) {
    console.warn("Could not clear local ban state:", e);
  }
};

export const deleteBanRecordAndUnban = async (_userEmail?: string, _fingerprint?: string) => {
  try {
    // Somente permite limpar o próprio registro de banimento do usuário autenticado (nunca por e-mail/IP arbitrário)
    let sessionUserId: string | undefined;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      sessionUserId = sessionData?.session?.user?.id;
    } catch {}

    if (sessionUserId) {
      try {
        await supabase.from("security_bans" as any).update({ status: "unbanned" }).eq("user_id", sessionUserId);
      } catch {}
      try {
        await supabase.from("security_bans" as any).delete().eq("user_id", sessionUserId);
      } catch {}
    }

    // Limpa estado local do ban e notifica a aplicação em tempo real
    clearLocalBan();
  } catch (err) {
    console.error("Erro ao limpar registro de banimento do usuário:", err);
    clearLocalBan();
  }
};

// Proteção leve de atalhos F12 / Context Menu para não destruir o DOM da Tela Azul
let antiF12Active = false;

export const enableAntiF12Protection = () => {
  if (typeof window === "undefined" || antiF12Active) return;
  antiF12Active = true;

  // Bloqueia atalhos de inspeção
  window.addEventListener("keydown", (e) => {
    if (
      e.key === "F12" ||
      (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j" || e.key === "C" || e.key === "c")) ||
      (e.ctrlKey && (e.key === "U" || e.key === "u" || e.key === "S" || e.key === "s"))
    ) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
  }, true);

  // Bloqueia botão direito
  window.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    e.stopPropagation();
    return false;
  }, true);
};

// Detecção de injeção pesada (SQLi, XSS, scripts maliciosos)
export const checkSecurityInput = (input: string): { isSafe: boolean; reason?: string } => {
  if (!input || typeof input !== "string") return { isSafe: true };

  const lower = input.toLowerCase();
  const injectionPatterns = [
    /<script/i,
    /javascript:/i,
    /onload\s*=/i,
    /onerror\s*=/i,
    /eval\s*\(/i,
    /document\.cookie/i,
    /union\s+select/i,
    /drop\s+table/i,
    /insert\s+into/i,
    /delete\s+from/i,
    /--\s*$/i,
    /or\s+1\s*=\s*1/i,
    /'\s*or\s*'/i,
  ];

  for (const pattern of injectionPatterns) {
    if (pattern.test(lower)) {
      enableAntiF12Protection();
      const reason = "Injeção de código ou payload malicioso detectado pelo Sentinel";
      const banRecord: SecurityBanRecord = {
        fingerprint: "INJECTION_BLOCKED_0x" + generateSecureHex(4),
        reason,
        errorCode: "BAN_SENTINEL_INJECTION_0x800999",
        score: 100,
        timestamp: new Date().toISOString()
      };
      reportBanToSupabase(banRecord);
      return { isSafe: false, reason };
    }
  }

  return { isSafe: true };
};

// Controle progressivo de tentativas (Login e IA)
const rateLimitTrackers: Record<string, number[]> = {
  login: [],
  ai_prompt: []
};

const rateLimitWarnings: Record<string, number> = {
  login: 0,
  ai_prompt: 0
};

export const recordRateLimitAttempt = (category: "login" | "ai_prompt"): {
  allowed: boolean;
  isWarning: boolean;
  isBlocked: boolean;
  message?: string;
} => {
  const now = Date.now();
  const windowMs = 60000; // janela de 1 minuto

  // Limpa registros mais antigos que 1 minuto
  rateLimitTrackers[category] = (rateLimitTrackers[category] || []).filter((t) => now - t < windowMs);
  rateLimitTrackers[category].push(now);

  const count = rateLimitTrackers[category].length;

  const limits = {
    login: { warnThreshold: 4, blockThreshold: 8 },
    ai_prompt: { warnThreshold: 6, blockThreshold: 12 }
  };

  const limit = limits[category];

  // 2ª ocorrência / Limite grave -> Bloqueio total com Tela Azul do Sentinel
  if (count >= limit.blockThreshold) {
    enableAntiF12Protection();
    const reason = category === "login"
      ? "Bloqueio Sentinel: Excesso recorrente de tentativas de login (Tentativa de Força Bruta)"
      : "Bloqueio Sentinel: Excesso de solicitações para IA (Rate Limit Severo Violado)";

    const banRecord: SecurityBanRecord = {
      fingerprint: "RATELIMIT_BLOCKED_0x" + generateSecureHex(4),
      reason,
      errorCode: "BAN_SENTINEL_RATELIMIT_0x800429",
      score: 100,
      timestamp: new Date().toISOString()
    };
    reportBanToSupabase(banRecord);
    return {
      allowed: false,
      isWarning: false,
      isBlocked: true,
      message: "Acesso temporariamente suspenso por muitas tentativas incorretas. Tente novamente mais tarde."
    };
  }

  // 1ª ocorrência -> Aviso de limite
  if (count >= limit.warnThreshold) {
    rateLimitWarnings[category] = (rateLimitWarnings[category] || 0) + 1;
    return {
      allowed: false,
      isWarning: true,
      isBlocked: false,
      message: category === "login"
        ? "Muitas tentativas de login em um curto intervalo. Aguarde 1 minuto."
        : "Muitas requisições enviadas. Aguarde alguns instantes antes de tentar novamente."
    };
  }

  return { allowed: true, isWarning: false, isBlocked: false };
};


export const checkIsBannedInSupabase = async (fingerprintHash?: string): Promise<{ isBanned: boolean; record?: SecurityBanRecord }> => {
  if (!isSupabaseConfigured) {
    return { isBanned: false };
  }

  const localBan = getLocalBan();
  const effectiveFp = fingerprintHash || localBan?.fingerprint;

  try {
    let currentUserId: string | null = null;
    let currentUserEmail: string | null = null;

    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session?.user) {
        currentUserId = data.session.user.id;
        currentUserEmail = data.session.user.email || null;
      }
    } catch {
      // Ignora erro se não autenticado
    }

    // Consulta no Supabase na tabela security_bans estritamente por DISPOSITIVO (fingerprint) ou conta de usuário
    // (Inativada busca por IP para não bloquear subredes/bairros com IPv4 dinâmico ou NAT compartilhado)
    const sanitizePostgrestValue = (val: string) =>
      val
        .replace(/[,()"'\\\s]/g, "")
        .split("")
        .filter((ch) => {
          const code = ch.charCodeAt(0);
          return code >= 32 && code !== 127;
        })
        .join("")
        .trim();
    const queries: string[] = [];
    if (effectiveFp && effectiveFp !== "HASH_PROTECTED" && effectiveFp !== "unknown_fingerprint") {
      const safeFp = sanitizePostgrestValue(effectiveFp);
      if (safeFp) queries.push(`ip_hash.eq.${safeFp}`);
    }
    if (currentUserId) {
      const safeUid = sanitizePostgrestValue(currentUserId);
      if (safeUid) queries.push(`user_id.eq.${safeUid}`);
    }
    if (currentUserEmail) {
      const safeEmail = sanitizePostgrestValue(currentUserEmail);
      if (safeEmail) queries.push(`user_email.eq.${safeEmail}`);
    }

    if (queries.length === 0) {
      // Se não há parâmetros de busca válidos, não bloqueia
      clearLocalBan();
      return { isBanned: false };
    }

    const { data: banRows, error } = await supabase
      .from("security_bans" as any)
      .select("*")
      .or(queries.join(","))
      .limit(1);

    if (error) {
      console.warn("Consulta Supabase security_bans:", error.message);
      // Se houver erro de conexão ou tabela ausente, libera por padrão para não bloquear usuários legítimos
      clearLocalBan();
      return { isBanned: false };
    }

    const banData: any = Array.isArray(banRows) ? banRows[0] : banRows;

    // Se encontrou registro no Supabase
    if (banData && (banData.status === "banned" || !banData.status)) {
      const record: SecurityBanRecord = {
        fingerprint: banData.ip_hash || effectiveFp || "HASH_PROTECTED",
        userId: banData.user_id || currentUserId,
        userEmail: banData.user_email || currentUserEmail,
        reason: banData.reason || "Seu dispositivo ou conta foi bloqueada na tabela de segurança por motivos de violação.",
        errorCode: banData.error_code ? banData.error_code.replace(/^ERR_/, "BAN_") : "BAN_SENTINEL_SECURITY_0x800403",
        score: banData.score || 100,
        url: banData.url || "",
        timestamp: banData.banned_at || new Date().toISOString(),
      };

      saveLocalBan(record);
      return { isBanned: true, record };
    }

    // Se a consulta no Supabase NÃO retornou banimento ativo:
    // Limpa qualquer trava local para destravar o computador!
    clearLocalBan();
    return { isBanned: false };
  } catch (err: any) {
    const msg = String(err?.message || err);
    if (msg.includes("Failed to fetch") || msg.includes("NetworkError") || msg.includes("network")) {
      console.warn("Supabase indisponível no momento para verificar banimento:", msg);
    } else {
      console.error("Erro ao verificar status de banimento no Supabase:", err);
    }
    clearLocalBan();
    return { isBanned: false };
  }
};

let cachedIpPromise: Promise<string | null> | null = null;
let lastIpFetchTime = 0;
let cachedIpValue: string | null = null;
let rateLimitBlockedUntil = 0; // Backoff timestamp when 429/708 is encountered

export const fetchClientPublicIp = async (): Promise<string | null> => {
  const now = Date.now();

  // Se estiver em período de Backoff devido a Rate Limit (429 / WAF Challenge)
  if (now < rateLimitBlockedUntil) {
    return cachedIpValue;
  }

  // Cache por 10 minutos (600,000ms)
  if (cachedIpValue && (now - lastIpFetchTime < 600000)) {
    return cachedIpValue;
  }

  // Se já houver uma requisição em andamento, reutiliza a Promise para evitar duplicidade de chamadas
  if (cachedIpPromise) {
    return cachedIpPromise;
  }

  cachedIpPromise = (async () => {
    const headers = {
      "Accept": "application/json",
      "Content-Type": "application/json"
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const res = await fetch("https://api.ipify.org?format=json", {
        headers,
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.status === 429 || res.status === 708) {
        // Ativa backoff de 60 segundos se receber 429 ou desafio de WAF
        rateLimitBlockedUntil = Date.now() + 60000;
        return cachedIpValue;
      }

      if (res.ok) {
        const data = await res.json();
        if (data && data.ip) {
          cachedIpValue = data.ip;
          lastIpFetchTime = Date.now();
          return data.ip;
        }
      }
    } catch {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        const res = await fetch("https://ipapi.co/json/", {
          headers,
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (res.status === 429 || res.status === 708) {
          rateLimitBlockedUntil = Date.now() + 60000;
          return cachedIpValue;
        }

        if (res.ok) {
          const data = await res.json();
          if (data && data.ip) {
            cachedIpValue = data.ip;
            lastIpFetchTime = Date.now();
            return data.ip;
          }
        }
      } catch {
        // Ignora falhas de consulta sem travar o aplicativo
      }
    } finally {
      cachedIpPromise = null;
    }
    return cachedIpValue;
  })();

  return cachedIpPromise;
};

export const reportBanToSupabase = async (record: SecurityBanRecord) => {
  try {
    saveLocalBan(record);

    if (!isSupabaseConfigured) {
      return;
    }

    // Tenta capturar o IP público real do cliente
    const publicIp = await fetchClientPublicIp();
    if (publicIp) {
      record.ipAddress = publicIp;
      saveLocalBan(record);
    }

    // Get current auth user if available
    let currentUserId = record.userId;
    let currentUserEmail = record.userEmail;

    if (!currentUserId || !currentUserEmail) {
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.user) {
          currentUserId = currentUserId || data.session.user.id;
          currentUserEmail = currentUserEmail || data.session.user.email;
        }
      } catch (err) {
        console.warn("Could not retrieve session user for security log:", err);
      }
    }

    const payload = {
      ip_hash: record.fingerprint || "unknown_fingerprint",
      ip_address: publicIp || record.ipAddress || "N/A",
      client_ip: publicIp || record.ipAddress || "N/A",
      user_id: currentUserId || null,
      user_email: currentUserEmail || null,
      reason: record.reason || "Violacao de seguranca detectada pelo Sentinel",
      error_code: record.errorCode ? record.errorCode.replace(/^ERR_/, "BAN_") : "BAN_SENTINEL_SECURITY_0x800403",
      score: record.score || 100,
      url: record.url || (typeof window !== "undefined" ? window.location.href : ""),
      status: "banned",
      banned_at: record.timestamp || new Date().toISOString(),
    };

    // Tenta gravar na tabela security_bans via upsert e fallback para insert
    let { error: banErr } = await supabase.from("security_bans" as any).upsert(payload as any, { onConflict: "ip_hash" });

    if (banErr) {
      console.warn("Aviso ao tentar UPSERT no Supabase (security_bans):", banErr.message);
      // Fallback 1: Tenta INSERT simples caso a coluna ip_hash não tenha restrição UNIQUE
      const { error: insertErr } = await supabase.from("security_bans" as any).insert(payload as any);
      if (!insertErr) {
        banErr = null;
      } else {
        console.warn("Aviso ao tentar INSERT no Supabase (security_bans):", insertErr.message);
      }
    }

    if (banErr) {
      // Fallback 2: Tenta gravar como log alternativo na tabela security_logs
      try {
        await supabase.from("security_logs" as any).insert({
          event: "IP_BLOCKED",
          details: payload,
          created_at: new Date().toISOString(),
        } as any);
      } catch (e) {
        console.warn("Erro ao salvar security_logs:", e);
      }
    }

    // Se o usuário estiver logado, marca também no perfil
    if (currentUserId) {
      try {
        await supabase.from("profiles").upsert({
          id: currentUserId,
          updated_at: new Date().toISOString(),
        });
      } catch {}
    }
  } catch (err: any) {
    const msg = String(err?.message || err);
    if (msg.includes("Failed to fetch") || msg.includes("NetworkError") || msg.includes("network")) {
      console.warn("Falha de rede ao reportar banimento ao Supabase:", msg);
    } else {
      console.error("Erro ao reportar banimento ao Supabase:", err);
    }
  }
};
