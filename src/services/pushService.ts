import { supabase } from "@/integrations/supabase/client";
import { getNotificationSettings } from "./notificationService";

const PUSH_ENDPOINT_STORAGE_KEY = "biblia_native_push_endpoint";
const FOCUS_MODE_STORAGE_KEY = "bible_focus_mode";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function getCurrentFocusUntil(): number {
  try {
    const raw = localStorage.getItem(FOCUS_MODE_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    if (parsed?.active && parsed?.expiresAt && Number(parsed.expiresAt) > Date.now()) {
      return Number(parsed.expiresAt);
    }
  } catch {
    // ignora
  }
  return 0;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers["Authorization"] = `Bearer ${session.access_token}`;
    }
  } catch {
    // continua anônimo
  }
  return headers;
}

export function isNativePushSupported(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

async function ensureServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    const isInIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();
    if (isInIframe) return null;

    let reg = await navigator.serviceWorker.getRegistration("/");
    if (!reg) {
      reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    }
    const readyReg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<ServiceWorkerRegistration>((resolve) => setTimeout(() => resolve(reg!), 5000)),
    ]);
    return readyReg || reg;
  } catch (err) {
    console.warn("[WebPush] Service Worker indisponível:", err);
    return null;
  }
}

async function fetchVapidPublicKey(): Promise<string | null> {
  try {
    const res = await fetch("/api/push/vapid-public-key", { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.ok && typeof data.publicKey === "string" && data.publicKey.trim()) {
      return data.publicKey.trim();
    }
  } catch (err) {
    console.warn("[WebPush] Erro ao obter chave pública VAPID:", err);
  }
  return null;
}

/**
 * Inscreve o dispositivo no Web Push nativo (VAPID) e salva no Supabase (1 linha compacta por dispositivo).
 */
export async function subscribeNativePush(options: {
  requestPermission?: boolean;
} = {}): Promise<{ ok: boolean; subscription?: PushSubscriptionJSON; reason?: string }> {
  if (!isNativePushSupported()) {
    return { ok: false, reason: "unsupported" };
  }

  let permission = Notification.permission;
  if (permission === "default" && options.requestPermission) {
    permission = await Notification.requestPermission();
  }
  if (permission !== "granted") {
    return { ok: false, reason: permission === "denied" ? "denied" : "not_granted" };
  }

  const registration = await ensureServiceWorkerRegistration();
  if (!registration || !registration.pushManager) {
    return { ok: false, reason: "sw_unavailable" };
  }

  const publicKey = await fetchVapidPublicKey();
  if (!publicKey) {
    return { ok: false, reason: "vapid_unavailable" };
  }

  const applicationServerKey = urlBase64ToUint8Array(publicKey);
  let subscription = await registration.pushManager.getSubscription();

  // Se existir inscrição antiga de outra chave (ex: OneSignal antigo), renova com a chave VAPID atual
  if (subscription) {
    try {
      const existingKey = subscription.options?.applicationServerKey;
      if (existingKey) {
        const existingBytes = new Uint8Array(existingKey);
        const keyMismatch =
          existingBytes.length !== applicationServerKey.length ||
          existingBytes.some((b, idx) => b !== applicationServerKey[idx]);
        if (keyMismatch) {
          await subscription.unsubscribe().catch(() => {});
          subscription = null;
        }
      }
    } catch {
      // mantém inscrição atual se o navegador não expor applicationServerKey
    }
  }

  if (!subscription) {
    try {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as BufferSource,
      });
    } catch (err) {
      // Se falhar por conflito de chave anterior no navegador, tenta limpar e reinscrever 1 vez
      const stale = await registration.pushManager.getSubscription().catch(() => null);
      if (stale) {
        await stale.unsubscribe().catch(() => {});
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey as BufferSource,
        });
      } else {
        throw err;
      }
    }
  }

  const subJson = subscription.toJSON();
  if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
    return { ok: false, reason: "invalid_subscription" };
  }

  const localSettings = getNotificationSettings();
  const lang = localStorage.getItem("app-language") === "en" ? "en" : "pt";
  const headers = await getAuthHeaders();

  const sendSubscribeRequest = async (sub: PushSubscriptionJSON) => {
    return fetch("/api/push/subscribe", {
      method: "POST",
      headers,
      body: JSON.stringify({
        subscription: {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.keys?.p256dh,
            auth: sub.keys?.auth,
          },
        },
        preferences: {
          morningVerse: localSettings.morningVerse,
          eveningVerse: localSettings.eveningVerse,
          inactivityAlert: localSettings.inactivityAlert,
          language: lang,
          focusUntil: getCurrentFocusUntil(),
        },
      }),
    });
  };

  let activeSubJson = subJson;
  let res = await sendSubscribeRequest(activeSubJson);

  // Se o navegador ainda tinha a inscrição de outra conta no mesmo aparelho (HTTP 403),
  // gera uma nova inscrição limpa exclusiva para a conta atual
  if (res.status === 403) {
    try {
      await subscription.unsubscribe().catch(() => {});
      const freshSub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as BufferSource,
      });
      const freshJson = freshSub.toJSON();
      if (freshJson.endpoint && freshJson.keys?.p256dh && freshJson.keys?.auth) {
        activeSubJson = freshJson;
        res = await sendSubscribeRequest(activeSubJson);
      }
    } catch {
      // mantém falha original
    }
  }

  if (!res.ok) {
    return { ok: false, reason: "server_error" };
  }

  try {
    if (activeSubJson.endpoint) {
      localStorage.setItem(PUSH_ENDPOINT_STORAGE_KEY, activeSubJson.endpoint);
    }
  } catch {
    // ignora
  }

  return { ok: true, subscription: activeSubJson };
}

/**
 * Remove a inscrição push do navegador e apaga a linha correspondente no Supabase.
 */
export async function unsubscribeNativePush(): Promise<void> {
  let endpointToRemove: string | null = null;
  try {
    endpointToRemove = localStorage.getItem(PUSH_ENDPOINT_STORAGE_KEY);
  } catch {
    // ignora
  }

  try {
    const registration = await ensureServiceWorkerRegistration();
    const existing = await registration?.pushManager?.getSubscription();
    if (existing) {
      endpointToRemove = existing.endpoint || endpointToRemove;
      await existing.unsubscribe().catch(() => {});
    }
  } catch {
    // ignora
  }

  if (endpointToRemove) {
    try {
      const headers = await getAuthHeaders();
      await fetch("/api/push/unsubscribe", {
        method: "POST",
        headers,
        body: JSON.stringify({ endpoint: endpointToRemove }),
      });
    } catch {
      // ignora erro de rede ao remover
    }
  }

  try {
    localStorage.removeItem(PUSH_ENDPOINT_STORAGE_KEY);
  } catch {
    // ignora
  }
}

/**
 * Sincroniza preferências (Modo Foco, idioma, última visita) com o registro push no Supabase.
 */
export async function syncPushPreferences(updates: {
  morningVerse?: boolean;
  eveningVerse?: boolean;
  inactivityAlert?: boolean;
  language?: "pt" | "en";
  focusUntil?: number;
  touchLastSeen?: boolean;
}): Promise<void> {
  if (typeof window === "undefined") return;
  let endpoint: string | null = null;
  try {
    endpoint = localStorage.getItem(PUSH_ENDPOINT_STORAGE_KEY);
  } catch {
    return;
  }
  if (!endpoint) return;

  try {
    const headers = await getAuthHeaders();
    await fetch("/api/push/preferences", {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        endpoint,
        ...updates,
      }),
    });
  } catch {
    // sincronização best-effort
  }
}

/**
 * Dispara um teste real de Web Push nativo pelo servidor (passa por Google FCM / Apple APNs -> Service Worker).
 */
export async function sendNativePushTest(language: "pt" | "en" = "pt"): Promise<{
  ok: boolean;
  reason?: string;
}> {
  const subResult = await subscribeNativePush({ requestPermission: true });
  if (!subResult.ok || !subResult.subscription?.endpoint || !subResult.subscription.keys) {
    return { ok: false, reason: subResult.reason || "subscribe_failed" };
  }

  const headers = await getAuthHeaders();
  const res = await fetch("/api/push/test", {
    method: "POST",
    headers,
    body: JSON.stringify({
      subscription: {
        endpoint: subResult.subscription.endpoint,
        keys: {
          p256dh: subResult.subscription.keys.p256dh,
          auth: subResult.subscription.keys.auth,
        },
      },
      language,
    }),
  });

  if (!res.ok) {
    return { ok: false, reason: "push_delivery_failed" };
  }
  return { ok: true };
}

/**
 * Sincroniza a inscrição push nativa com a conta logada (mantém assinatura compatível com AuthContext e AccountPage).
 */
export async function setupPushNotifications(_userId?: string): Promise<void> {
  try {
    if (!isNativePushSupported()) return;
    const isEnabled =
      localStorage.getItem("bible-notifications-enabled") === "true" ||
      getNotificationSettings().enabled;

    if (Notification.permission === "granted" && isEnabled) {
      await subscribeNativePush({ requestPermission: false });
    } else {
      await syncPushPreferences({ touchLastSeen: true });
    }
  } catch (err) {
    console.warn("[WebPush] Aviso ao sincronizar notificações:", err);
  }
}
