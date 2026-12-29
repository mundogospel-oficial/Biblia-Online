import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import {
  CRYPTO_KEY_LIFETIME_MS,
  getCryptoKeyEpoch,
} from "@/lib/security/cryptoService";

const DEVICE_ENTROPY_STORAGE_KEY = "app_device_entropy_v2";
const LEGACY_DEVICE_ENTROPY_STORAGE_KEY = "app_device_entropy_v1";

interface StoredDeviceEntropy {
  seed: string;
  epoch: number;
  createdAt: number;
  expiresAt: number;
}

/**
 * Gera ou recupera semente criptográfica única do dispositivo para assinar papéis
 * com tempo de vida de 1 ano e rotação automática a cada ciclo anual.
 */
function getDynamicSalt(nowMs: number = Date.now()): { salt: string; epoch: number } {
  const currentEpoch = getCryptoKeyEpoch(nowMs);
  let deviceSeed = "";
  try {
    localStorage.removeItem(LEGACY_DEVICE_ENTROPY_STORAGE_KEY);
    const raw = localStorage.getItem(DEVICE_ENTROPY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredDeviceEntropy>;
      if (
        parsed &&
        typeof parsed.seed === "string" &&
        parsed.seed.length >= 48 &&
        parsed.epoch === currentEpoch &&
        typeof parsed.expiresAt === "number" &&
        nowMs < parsed.expiresAt
      ) {
        deviceSeed = parsed.seed;
      }
    }

    if (!deviceSeed && typeof crypto !== "undefined" && crypto.getRandomValues) {
      const arr = new Uint8Array(32);
      crypto.getRandomValues(arr);
      deviceSeed = Array.from(arr)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      const record: StoredDeviceEntropy = {
        seed: deviceSeed,
        epoch: currentEpoch,
        createdAt: nowMs,
        expiresAt: nowMs + CRYPTO_KEY_LIFETIME_MS,
      };
      localStorage.setItem(DEVICE_ENTROPY_STORAGE_KEY, JSON.stringify(record));
    }
  } catch {}
  const host = typeof window !== "undefined" ? window.location.host : "localhost";
  return {
    salt: `bible_tamper_v2_${currentEpoch}_${host}_${deviceSeed || "ephemeral_fallback"}`,
    epoch: currentEpoch,
  };
}

/**
 * Calcula um HMAC-SHA256 no navegador usando a Web Crypto API com chave
 * rotacionada automaticamente de 1 em 1 ano.
 */
async function computeHash(
  data: string,
  nowMs: number = Date.now()
): Promise<{ sig: string; epoch: number }> {
  const { salt: dynamicSalt, epoch } = getDynamicSalt(nowMs);
  try {
    const enc = new TextEncoder();
    const keyData = enc.encode(dynamicSalt);
    const msgData = enc.encode(data);

    const key = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const signature = await crypto.subtle.sign("HMAC", key, msgData);
    const hashArray = Array.from(new Uint8Array(signature));
    return {
      sig: hashArray.map((b) => b.toString(16).padStart(2, "0")).join(""),
      epoch,
    };
  } catch {
    // Fail closed: sem Web Crypto API, não confia em cache local
    return { sig: "", epoch };
  }
}

/**
 * Salva o papel do usuário com assinatura criptográfica anti-violação e validade de 1 ano.
 */
export async function saveVerifiedRole(
  userId: string,
  role: string,
  nowMs: number = Date.now()
): Promise<void> {
  if (!userId) return;
  const cleanRole = String(role || "padrao").trim().toLowerCase();
  const epoch = getCryptoKeyEpoch(nowMs);
  const expiresAt = nowMs + CRYPTO_KEY_LIFETIME_MS;
  const { sig: signature } = await computeHash(
    `${userId}:${cleanRole}:${epoch}:${nowMs}:${expiresAt}`,
    nowMs
  );
  if (!signature) return;

  const payload = {
    role: cleanRole,
    sig: signature,
    epoch,
    ts: nowMs,
    expiresAt,
  };

  try {
    localStorage.setItem(`secure_role_payload_${userId}`, JSON.stringify(payload));
  } catch {}
}

/**
 * Obtém o papel salvo apenas se a assinatura criptográfica for 100% válida e
 * estiver dentro do ciclo anual (tempo de vida máximo de 1 ano).
 */
export async function getVerifiedRoleFromCache(
  userId: string,
  nowMs: number = Date.now()
): Promise<string> {
  if (!userId) return "padrao";

  try {
    const raw = localStorage.getItem(`secure_role_payload_${userId}`);
    if (!raw) return "padrao";

    const payload = JSON.parse(raw);
    const currentEpoch = getCryptoKeyEpoch(nowMs);
    if (
      !payload ||
      !payload.role ||
      !payload.sig ||
      typeof payload.ts !== "number" ||
      typeof payload.expiresAt !== "number" ||
      payload.epoch !== currentEpoch ||
      nowMs >= payload.expiresAt ||
      nowMs - payload.ts >= CRYPTO_KEY_LIFETIME_MS
    ) {
      // Expirado (> 1 ano), rotacionado ou formato antigo/inválido: purga e exige nova validação
      localStorage.removeItem(`secure_role_payload_${userId}`);
      return "padrao";
    }

    const { sig: expectedSig } = await computeHash(
      `${userId}:${payload.role}:${payload.epoch}:${payload.ts}:${payload.expiresAt}`,
      nowMs
    );
    if (!expectedSig || payload.sig !== expectedSig) {
      console.warn("[Segurança] Tentativa de adulteração de privilégios detectada via DevTools!");
      localStorage.removeItem(`secure_role_payload_${userId}`);
      localStorage.removeItem(`user_role_${userId}`);
      return "padrao";
    }

    return payload.role;
  } catch {
    return "padrao";
  }
}

/**
 * Validação AUTORITATIVA no servidor (Supabase):
 * Esta função consulta DIRETAMENTE o banco de dados Supabase para confirmar se o usuário atual
 * realmente possui permissão de beta ou admin.
 * Não depende de nada no cliente ou no localStorage, impedindo qualquer fraude via DevTools.
 */
export async function verifyBetaPermissionWithServer(): Promise<{ isAllowed: boolean; role: string; authoritative: boolean }> {
  if (!isSupabaseConfigured) {
    return { isAllowed: false, role: "padrao", authoritative: false };
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    if (!user) {
      return { isAllowed: false, role: "padrao", authoritative: true };
    }

    if (session?.access_token) {
      try {
        const resp = await fetch("/api/auth/role", {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${session.access_token}`
          }
        });
        if (resp.ok) {
          const roleData = await resp.json();
          const rawServerRole = String(roleData?.role || "padrao").trim();
          const serverRole = rawServerRole === "admin" ? "admin" : rawServerRole === "beta" ? "beta" : "padrao";
          const isAllowed = serverRole === "admin" || serverRole === "beta";
          await saveVerifiedRole(user.id, serverRole);
          return { isAllowed, role: serverRole, authoritative: true };
        }
      } catch {}
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      return { isAllowed: false, role: "padrao", authoritative: false };
    }

    if (!data) {
      await saveVerifiedRole(user.id, "padrao");
      return { isAllowed: false, role: "padrao", authoritative: true };
    }

    // Aceita ESTRITAMENTE minúsculo ('admin' ou 'beta'). NUNCA aceita 'ADMIN' ou variações maiúsculas.
    const rawRole = String((data as any).role || "padrao").trim();
    
    // Preserva 'admin' e 'beta' sem rebaixar 'admin' para 'beta'
    const serverRole = rawRole === "admin" ? "admin" : rawRole === "beta" ? "beta" : "padrao";
    const isAllowed = serverRole === "admin" || serverRole === "beta";

    // Atualiza o cache seguro com a resposta autêntica do servidor
    await saveVerifiedRole(user.id, serverRole);

    return { isAllowed, role: serverRole, authoritative: true };
  } catch (err) {
    console.warn("Falha na checagem autoritativa de privilégios:", err);
    return { isAllowed: false, role: "padrao", authoritative: false };
  }
}
