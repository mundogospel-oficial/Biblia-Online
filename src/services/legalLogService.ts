import { supabase } from "@/integrations/supabase/client";

export type ClientLegalEventType =
  | "login"
  | "signup"
  | "logout"
  | "password_change"
  | "terms_accept";

interface LegalLogOptions {
  accessToken?: string;
  metadata?: Record<string, string | number | boolean>;
  keepalive?: boolean;
}

const getSessionTokenFingerprint = (token: string): string => {
  // Uses only the tail of the JWT signature segment as an opaque in-memory dedupe key
  return token.slice(-16);
};

/**
 * Registra eventos de acesso/segurança no backend para cumprimento do
 * Marco Civil da Internet (Art. 15 - guarda mínima de 6 meses) e LGPD (Art. 16).
 * Operação fail-safe: nunca interrompe o fluxo do usuário em caso de indisponibilidade.
 */
export async function logLegalAccessEvent(
  eventType: ClientLegalEventType,
  options?: LegalLogOptions
): Promise<void> {
  try {
    let token = options?.accessToken;
    if (!token) {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token;
    }
    if (!token) return;

    // Evita duplicar logs de login no mesmo ciclo de sessão/token (ex: recarregamento da página)
    if (eventType === "login" && typeof window !== "undefined") {
      try {
        const dedupeKey = `legal_log_login_${getSessionTokenFingerprint(token)}`;
        if (sessionStorage.getItem(dedupeKey) === "1") {
          return;
        }
        sessionStorage.setItem(dedupeKey, "1");
      } catch {
        // Ignora indisponibilidade de sessionStorage
      }
    }

    await fetch("/api/legal/access-log", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        eventType,
        metadata: options?.metadata || {},
      }),
      keepalive: Boolean(options?.keepalive),
    });
  } catch {
    // Registro legal é best-effort no cliente para não bloquear UX
  }
}
