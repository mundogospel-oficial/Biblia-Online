import crypto from "crypto";
import * as webpushMod from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

const webpush = ((webpushMod as any).default || webpushMod) as typeof webpushMod;

export interface PushSubscriptionInput {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface PushPreferences {
  morningVerse: boolean;
  eveningVerse: boolean;
  inactivityAlert: boolean;
  language?: "pt" | "en";
  focusUntil?: number;
}

export interface StoredPushSubscription {
  endpointHash: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userId: string | null;
  morningVerse: boolean;
  eveningVerse: boolean;
  inactivityAlert: boolean;
  language: "pt" | "en";
  focusUntil: number;
  lastSeenAt: string;
  lastSentSlot: string | null;
  updatedAt: string;
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  tag?: string;
  url?: string;
  icon?: string;
  badge?: string;
  isManualTest?: boolean;
  slot?: "morning" | "evening" | "inactivity" | "test";
}

export interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
  subject: string;
  source: "env" | "supabase" | "memory";
}

const DAILY_VERSES_PT = [
  { text: "O SENHOR é o meu pastor; nada me faltará.", reference: "Salmos 23:1" },
  { text: "Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.", reference: "João 3:16" },
  { text: "Tudo posso naquele que me fortalece.", reference: "Filipenses 4:13" },
  { text: "Se Deus é por nós, quem será contra nós?", reference: "Romanos 8:31" },
  { text: "Lancem sobre ele todas as suas ansiedades, porque ele cuida de vocês.", reference: "1 Pedro 5:7" },
  { text: "Busquem em primeiro lugar o Reino de Deus e a sua justiça, e todas estas coisas lhes serão acrescentadas.", reference: "Mateus 6:33" },
  { text: "Seja forte e corajoso! Não tenha medo, nem desanime, pois o SENHOR, seu Deus, estará com você por onde quer que você andar.", reference: "Josué 1:9" },
  { text: "Confie no SENHOR de todo o seu coração, e não se apoie em seu próprio entendimento.", reference: "Provérbios 3:5" },
  { text: "Mil poderão cair ao seu lado, e dez mil à sua direita, mas você não será atingido.", reference: "Salmos 91:7" },
  { text: "E sabemos que todas as coisas cooperam para o bem daqueles que amam a Deus, daqueles que são chamados segundo o seu propósito.", reference: "Romanos 8:28" },
  { text: "Não fiquem ansiosos por coisa alguma; antes, as suas petições sejam conhecidas diante de Deus em toda oração e súplica, com ação de graças.", reference: "Filipenses 4:6" },
  { text: "E a paz de Deus, que excede todo o entendimento, guardará os seus corações e as suas mentes em Cristo Jesus.", reference: "Filipenses 4:7" },
  { text: "O SENHOR é a minha luz e a minha salvação; de quem terei medo? O SENHOR é a fortaleza da minha vida; de quem terei temor?", reference: "Salmos 27:1" },
  { text: "Porque sou eu que conheço os planos que tenho para vocês, diz o SENHOR, planos de paz e não de mal, para lhes dar um futuro e uma esperança.", reference: "Jeremias 29:11" },
  { text: "Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho.", reference: "Salmos 119:105" },
  { text: "Disse-lhe Jesus: Eu sou o caminho, e a verdade, e a vida; ninguém vem ao Pai, senão por mim.", reference: "João 14:6" },
  { text: "Fiz o meu clamor ao SENHOR, e ele me respondeu; livrou-me de todos os meus temores.", reference: "Salmos 34:4" },
  { text: "Mas os que esperam no SENHOR renovarão as suas forças; subirão com asas como águias; correrão e não se cansarão.", reference: "Isaías 40:31" },
  { text: "Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.", reference: "Mateus 11:28" },
  { text: "O SENHOR está perto dos que têm o coração quebrantado, e salva os de espírito abatido.", reference: "Salmos 34:18" },
  { text: "Alegrem-se na esperança, sejam pacientes na tribulação, perseverem na oração.", reference: "Romanos 12:12" },
  { text: "Deixo-vos a paz, a minha paz vos dou; não vo-la dou como o mundo a dá. Não se turbe o vosso coração, nem se atemorize.", reference: "João 14:27" },
  { text: "Deleite-se no SENHOR, e ele lhe concederá os desejos do seu coração.", reference: "Salmos 37:4" },
  { text: "Aquele que habita no esconderijo do Altíssimo, à sombra do Onipotente descansará.", reference: "Salmos 91:1" },
  { text: "Em paz me deitarei e dormirei, porque só tu, SENHOR, me fazes habitar em segurança.", reference: "Salmos 4:8" },
  { text: "Elevo os meus olhos para os montes; de onde me virá o socorro? O meu socorro vem do SENHOR, que fez o céu e a terra.", reference: "Salmos 121:1-2" },
];

// Allowlist estrita de servidores oficiais de Web Push (bloqueia SSRF contra hosts internos/arbitrários)
const ALLOWED_PUSH_HOST_EXACT = new Set([
  "fcm.googleapis.com",
  "android.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "web.push.apple.com",
]);

const ALLOWED_PUSH_HOST_SUFFIXES = [
  ".push.services.mozilla.com",
  ".push.apple.com",
  ".notify.windows.com",
  ".push.samsungosp.com",
  ".push.opera.com",
  ".webpush.yandex.net",
];

const VAPID_SETTINGS_KEY = "webpush_vapid_keys_v1";
const FALLBACK_SUB_PREFIX = "push_sub_";
const STALE_SUBSCRIPTION_DAYS = 90;

let cachedVapid: VapidKeyPair | null = null;
let tableUnavailableUntil = 0;
const memorySubscriptions = new Map<string, StoredPushSubscription>();

export function hashEndpoint(endpoint: string): string {
  return crypto.createHash("sha256").update(endpoint.trim()).digest("hex");
}

function isAllowedPushHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    return false;
  }
  // Bloqueia endereços IP literais (IPv4 e IPv6)
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    return false;
  }
  if (ALLOWED_PUSH_HOST_EXACT.has(host)) {
    return true;
  }
  return ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix) && host.length > suffix.length);
}

const BASE64URL_REGEX = /^[A-Za-z0-9\-_]+=*$/;

const MAX_FOCUS_UNTIL_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export function clampFocusUntil(value: unknown, nowMs = Date.now()): number {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  return Math.min(Math.floor(numeric), nowMs + MAX_FOCUS_UNTIL_WINDOW_MS);
}

export function validatePushEndpointUrl(input: unknown): {
  valid: boolean;
  endpoint?: string;
  error?: string;
} {
  const endpoint = typeof input === "string" ? input.trim() : "";
  if (!endpoint || endpoint.length > 2048) {
    return { valid: false, error: "Endpoint push inválido." };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(endpoint);
  } catch {
    return { valid: false, error: "URL do endpoint push malformada." };
  }

  if (parsedUrl.protocol !== "https:") {
    return { valid: false, error: "Endpoint push deve usar HTTPS." };
  }

  if (!isAllowedPushHost(parsedUrl.hostname)) {
    return { valid: false, error: "Provedor de Web Push não reconhecido." };
  }

  return { valid: true, endpoint };
}

export function validatePushSubscription(input: unknown): {
  valid: boolean;
  subscription?: PushSubscriptionInput;
  error?: string;
} {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Inscrição push ausente." };
  }
  const raw = input as Record<string, unknown>;
  const endpointCheck = validatePushEndpointUrl(raw.endpoint);
  if (!endpointCheck.valid || !endpointCheck.endpoint) {
    return { valid: false, error: endpointCheck.error };
  }
  const endpoint = endpointCheck.endpoint;

  const keys = raw.keys as Record<string, unknown> | undefined;
  const p256dh = typeof keys?.p256dh === "string" ? keys.p256dh.trim() : "";
  const auth = typeof keys?.auth === "string" ? keys.auth.trim() : "";

  if (
    !p256dh ||
    p256dh.length < 40 ||
    p256dh.length > 200 ||
    !BASE64URL_REGEX.test(p256dh) ||
    !auth ||
    auth.length < 12 ||
    auth.length > 100 ||
    !BASE64URL_REGEX.test(auth)
  ) {
    return { valid: false, error: "Chaves criptográficas da inscrição push inválidas." };
  }

  return {
    valid: true,
    subscription: {
      endpoint,
      keys: { p256dh, auth },
    },
  };
}

function resolveVapidSubject(): string {
  const raw = (process.env.VAPID_SUBJECT || "").trim();
  if (raw && (raw.startsWith("mailto:") || raw.startsWith("https://"))) {
    return raw;
  }
  return "mailto:contato@bibliaonline.app";
}

function isMissingTableError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}

/**
 * Obtém o par de chaves VAPID (prioridade: variáveis de ambiente -> Supabase ai_settings -> memória local).
 * A chave privada nunca é enviada ao cliente nem exibida em logs.
 */
export async function getOrCreateVapidKeys(adminClient: SupabaseClient | null): Promise<VapidKeyPair> {
  const envPublic = (process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || "").trim();
  const envPrivate = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subject = resolveVapidSubject();

  if (envPublic && envPrivate) {
    cachedVapid = { publicKey: envPublic, privateKey: envPrivate, subject, source: "env" };
    return cachedVapid;
  }

  if (cachedVapid) {
    return cachedVapid;
  }

  // Fallback persistente em ai_settings (permite funcionamento imediato antes de configurar VAPID nos Secrets)
  if (adminClient) {
    try {
      const { data } = await adminClient
        .from("ai_settings")
        .select("config_value")
        .eq("config_key", VAPID_SETTINGS_KEY)
        .maybeSingle();

      if (data?.config_value) {
        const parsed = typeof data.config_value === "string" ? JSON.parse(data.config_value) : data.config_value;
        if (parsed?.publicKey && parsed?.privateKey) {
          cachedVapid = {
            publicKey: String(parsed.publicKey).trim(),
            privateKey: String(parsed.privateKey).trim(),
            subject,
            source: "supabase",
          };
          return cachedVapid;
        }
      }

      const generated = webpush.generateVAPIDKeys();
      const pair: VapidKeyPair = {
        publicKey: generated.publicKey,
        privateKey: generated.privateKey,
        subject,
        source: "supabase",
      };

      await adminClient.from("ai_settings").upsert(
        {
          config_key: VAPID_SETTINGS_KEY,
          config_value: JSON.stringify({
            publicKey: pair.publicKey,
            privateKey: pair.privateKey,
          }),
        },
        { onConflict: "config_key" }
      );

      cachedVapid = pair;
      return pair;
    } catch {
      // Continua para fallback em memória
    }
  }

  const generated = webpush.generateVAPIDKeys();
  cachedVapid = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    subject,
    source: "memory",
  };
  return cachedVapid;
}

function mapDbRowToRecord(row: any): StoredPushSubscription {
  return {
    endpointHash: String(row.endpoint_hash),
    endpoint: String(row.endpoint),
    p256dh: String(row.p256dh),
    auth: String(row.auth),
    userId: row.user_id ? String(row.user_id) : null,
    morningVerse: row.morning_verse !== false,
    eveningVerse: row.evening_verse !== false,
    inactivityAlert: row.inactivity_alert !== false,
    language: row.language === "en" ? "en" : "pt",
    focusUntil: Number(row.focus_until || 0),
    lastSeenAt: String(row.last_seen_at || row.updated_at || new Date().toISOString()),
    lastSentSlot: row.last_sent_slot ? String(row.last_sent_slot) : null,
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

async function getExistingPushSubscriptionOwner(
  adminClient: SupabaseClient | null,
  endpointHash: string
): Promise<string | null> {
  const mem = memorySubscriptions.get(endpointHash);
  if (mem?.userId) return mem.userId;
  if (!adminClient) return null;

  if (Date.now() >= tableUnavailableUntil) {
    const { data, error } = await adminClient
      .from("push_subscriptions")
      .select("user_id")
      .eq("endpoint_hash", endpointHash)
      .maybeSingle();
    if (!error && data) {
      return data.user_id ? String(data.user_id) : null;
    }
    if (isMissingTableError(error)) {
      tableUnavailableUntil = Date.now() + 60_000;
    }
  }

  try {
    const key = `${FALLBACK_SUB_PREFIX}${endpointHash.slice(0, 40)}`;
    const { data } = await adminClient
      .from("ai_settings")
      .select("config_value")
      .eq("config_key", key)
      .maybeSingle();
    if (data?.config_value) {
      const parsed = typeof data.config_value === "string" ? JSON.parse(data.config_value) : data.config_value;
      return parsed?.userId ? String(parsed.userId) : null;
    }
  } catch {
    // ignora
  }
  return null;
}

export async function upsertPushSubscription(
  adminClient: SupabaseClient | null,
  subscription: PushSubscriptionInput,
  options: {
    userId?: string | null;
    preferences?: Partial<PushPreferences>;
  } = {}
): Promise<StoredPushSubscription> {
  const endpointHash = hashEndpoint(subscription.endpoint);
  const nowIso = new Date().toISOString();
  const existingMem = memorySubscriptions.get(endpointHash);

  // Evita que outro usuário autenticado sobrescreva o vínculo de um endpoint já pertencente a outra conta
  const existingOwner = await getExistingPushSubscriptionOwner(adminClient, endpointHash);
  if (existingOwner && options.userId && existingOwner !== options.userId) {
    throw new Error("PUSH_OWNERSHIP_CONFLICT");
  }

  const record: StoredPushSubscription = {
    endpointHash,
    endpoint: subscription.endpoint,
    p256dh: subscription.keys.p256dh,
    auth: subscription.keys.auth,
    userId: options.userId !== undefined ? (options.userId ?? existingOwner ?? null) : (existingMem?.userId ?? existingOwner ?? null),
    morningVerse: options.preferences?.morningVerse ?? existingMem?.morningVerse ?? true,
    eveningVerse: options.preferences?.eveningVerse ?? existingMem?.eveningVerse ?? true,
    inactivityAlert: options.preferences?.inactivityAlert ?? existingMem?.inactivityAlert ?? true,
    language: options.preferences?.language === "en" ? "en" : (existingMem?.language ?? "pt"),
    focusUntil: clampFocusUntil(options.preferences?.focusUntil ?? existingMem?.focusUntil ?? 0),
    lastSeenAt: nowIso,
    lastSentSlot: existingMem?.lastSentSlot ?? null,
    updatedAt: nowIso,
  };

  memorySubscriptions.set(endpointHash, record);

  if (!adminClient) {
    return record;
  }

  // 1. Tenta salvar na tabela dedicada `push_subscriptions` (1 linha compacta por dispositivo)
  if (Date.now() >= tableUnavailableUntil) {
    const { error } = await adminClient.from("push_subscriptions").upsert(
      {
        endpoint_hash: record.endpointHash,
        endpoint: record.endpoint,
        p256dh: record.p256dh,
        auth: record.auth,
        user_id: record.userId,
        morning_verse: record.morningVerse,
        evening_verse: record.eveningVerse,
        inactivity_alert: record.inactivityAlert,
        language: record.language,
        focus_until: record.focusUntil,
        last_seen_at: record.lastSeenAt,
        updated_at: record.updatedAt,
      },
      { onConflict: "endpoint_hash" }
    );

    if (!error) {
      return record;
    }

    if (isMissingTableError(error)) {
      tableUnavailableUntil = Date.now() + 60_000;
    }
  }

  // 2. Fallback automático em ai_settings caso a migração SQL ainda não tenha sido executada
  try {
    await adminClient.from("ai_settings").upsert(
      {
        config_key: `${FALLBACK_SUB_PREFIX}${endpointHash.slice(0, 40)}`,
        config_value: JSON.stringify(record),
      },
      { onConflict: "config_key" }
    );
  } catch {
    // Mantém em memória
  }

  return record;
}

export async function updatePushSubscriptionPreferences(
  adminClient: SupabaseClient | null,
  endpoint: string,
  updates: Partial<PushPreferences> & {
    userId?: string | null;
    callerUserId?: string | null;
    touchLastSeen?: boolean;
    lastSentSlot?: string;
  }
): Promise<boolean> {
  const endpointHash = hashEndpoint(endpoint);
  const nowIso = new Date().toISOString();

  // Verifica propriedade antes de permitir alterações de preferências ou vínculo de conta
  const existingOwner = await getExistingPushSubscriptionOwner(adminClient, endpointHash);
  if (existingOwner) {
    if (updates.callerUserId && existingOwner !== updates.callerUserId) {
      throw new Error("PUSH_OWNERSHIP_CONFLICT");
    }
    if (updates.userId && existingOwner !== updates.userId) {
      throw new Error("PUSH_OWNERSHIP_CONFLICT");
    }
  }

  const clampedFocus = updates.focusUntil !== undefined ? clampFocusUntil(updates.focusUntil) : undefined;

  const existingMem = memorySubscriptions.get(endpointHash);
  if (existingMem) {
    if (updates.morningVerse !== undefined) existingMem.morningVerse = Boolean(updates.morningVerse);
    if (updates.eveningVerse !== undefined) existingMem.eveningVerse = Boolean(updates.eveningVerse);
    if (updates.inactivityAlert !== undefined) existingMem.inactivityAlert = Boolean(updates.inactivityAlert);
    if (updates.language !== undefined) existingMem.language = updates.language === "en" ? "en" : "pt";
    if (clampedFocus !== undefined) existingMem.focusUntil = clampedFocus;
    if (updates.userId !== undefined && !existingOwner) existingMem.userId = updates.userId;
    if (updates.touchLastSeen) existingMem.lastSeenAt = nowIso;
    if (updates.lastSentSlot !== undefined) existingMem.lastSentSlot = updates.lastSentSlot;
    existingMem.updatedAt = nowIso;
    memorySubscriptions.set(endpointHash, existingMem);
  }

  if (!adminClient) return Boolean(existingMem);

  if (Date.now() >= tableUnavailableUntil) {
    const patch: Record<string, any> = { updated_at: nowIso };
    if (updates.morningVerse !== undefined) patch.morning_verse = Boolean(updates.morningVerse);
    if (updates.eveningVerse !== undefined) patch.evening_verse = Boolean(updates.eveningVerse);
    if (updates.inactivityAlert !== undefined) patch.inactivity_alert = Boolean(updates.inactivityAlert);
    if (updates.language !== undefined) patch.language = updates.language === "en" ? "en" : "pt";
    if (clampedFocus !== undefined) patch.focus_until = clampedFocus;
    if (updates.userId !== undefined && !existingOwner) patch.user_id = updates.userId;
    if (updates.touchLastSeen) patch.last_seen_at = nowIso;
    if (updates.lastSentSlot !== undefined) patch.last_sent_slot = updates.lastSentSlot;

    const { error } = await adminClient
      .from("push_subscriptions")
      .update(patch)
      .eq("endpoint_hash", endpointHash);

    if (!error) return true;
    if (isMissingTableError(error)) {
      tableUnavailableUntil = Date.now() + 60_000;
    }
  }

  // Fallback ai_settings
  try {
    const key = `${FALLBACK_SUB_PREFIX}${endpointHash.slice(0, 40)}`;
    const { data } = await adminClient
      .from("ai_settings")
      .select("config_value")
      .eq("config_key", key)
      .maybeSingle();
    if (!data?.config_value) return false;
    const parsed = typeof data.config_value === "string" ? JSON.parse(data.config_value) : data.config_value;
    const merged: StoredPushSubscription = {
      ...parsed,
      morningVerse: updates.morningVerse !== undefined ? Boolean(updates.morningVerse) : parsed.morningVerse,
      eveningVerse: updates.eveningVerse !== undefined ? Boolean(updates.eveningVerse) : parsed.eveningVerse,
      inactivityAlert: updates.inactivityAlert !== undefined ? Boolean(updates.inactivityAlert) : parsed.inactivityAlert,
      language: updates.language !== undefined ? (updates.language === "en" ? "en" : "pt") : parsed.language,
      focusUntil: clampedFocus !== undefined ? clampedFocus : parsed.focusUntil,
      userId: updates.userId !== undefined && !existingOwner ? updates.userId : parsed.userId,
      lastSeenAt: updates.touchLastSeen ? nowIso : parsed.lastSeenAt,
      lastSentSlot: updates.lastSentSlot !== undefined ? updates.lastSentSlot : parsed.lastSentSlot,
      updatedAt: nowIso,
    };
    memorySubscriptions.set(endpointHash, merged);
    await adminClient
      .from("ai_settings")
      .upsert({ config_key: key, config_value: JSON.stringify(merged) }, { onConflict: "config_key" });
    return true;
  } catch {
    return false;
  }
}

export async function deletePushSubscription(
  adminClient: SupabaseClient | null,
  endpoint: string,
  callerUserId?: string | null
): Promise<boolean> {
  const endpointHash = hashEndpoint(endpoint);
  const existingOwner = await getExistingPushSubscriptionOwner(adminClient, endpointHash);
  if (existingOwner && callerUserId && existingOwner !== callerUserId) {
    throw new Error("PUSH_OWNERSHIP_CONFLICT");
  }

  memorySubscriptions.delete(endpointHash);

  if (!adminClient) return true;

  if (Date.now() >= tableUnavailableUntil) {
    const { error } = await adminClient
      .from("push_subscriptions")
      .delete()
      .eq("endpoint_hash", endpointHash);
    if (!error) return true;
    if (isMissingTableError(error)) {
      tableUnavailableUntil = Date.now() + 60_000;
    }
  }

  try {
    await adminClient
      .from("ai_settings")
      .delete()
      .eq("config_key", `${FALLBACK_SUB_PREFIX}${endpointHash.slice(0, 40)}`);
  } catch {
    // ignora
  }
  return true;
}

export async function listPushSubscriptions(
  adminClient: SupabaseClient | null
): Promise<StoredPushSubscription[]> {
  if (!adminClient) {
    return Array.from(memorySubscriptions.values());
  }

  if (Date.now() >= tableUnavailableUntil) {
    const { data, error } = await adminClient
      .from("push_subscriptions")
      .select("*")
      .limit(5000);

    if (!error && Array.isArray(data)) {
      return data.map(mapDbRowToRecord);
    }

    if (isMissingTableError(error)) {
      tableUnavailableUntil = Date.now() + 60_000;
    }
  }

  try {
    const { data, error } = await adminClient
      .from("ai_settings")
      .select("config_key, config_value")
      .like("config_key", `${FALLBACK_SUB_PREFIX}%`)
      .limit(5000);

    if (!error && Array.isArray(data)) {
      const results: StoredPushSubscription[] = [];
      for (const row of data) {
        try {
          const parsed = typeof row.config_value === "string" ? JSON.parse(row.config_value) : row.config_value;
          if (parsed?.endpoint && parsed?.p256dh && parsed?.auth) {
            results.push(parsed as StoredPushSubscription);
          }
        } catch {
          // ignora linha malformada
        }
      }
      return results;
    }
  } catch {
    // fallback para memória
  }

  return Array.from(memorySubscriptions.values());
}

export async function sendWebPushNotification(
  adminClient: SupabaseClient | null,
  subscription: PushSubscriptionInput,
  payload: PushNotificationPayload
): Promise<{ sent: boolean; gone?: boolean; statusCode?: number; error?: string }> {
  const validated = validatePushSubscription(subscription);
  if (!validated.valid || !validated.subscription) {
    return { sent: false, error: validated.error || "Inscrição inválida." };
  }

  const vapid = await getOrCreateVapidKeys(adminClient);
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

  const wirePayload = JSON.stringify({
    title: payload.title.slice(0, 140),
    body: payload.body.slice(0, 500),
    tag: payload.tag || `biblia-push-${Date.now()}`,
    url: payload.url || "/",
    icon: payload.icon || "/icons/logo2.png",
    badge: payload.badge || "/apple-touch-icon.png",
    isManualTest: Boolean(payload.isManualTest),
    slot: payload.slot || "morning",
  });

  try {
    await webpush.sendNotification(validated.subscription, wirePayload, {
      TTL: 60 * 60 * 12, // 12 horas
      urgency: "normal",
    });
    return { sent: true, statusCode: 201 };
  } catch (err: any) {
    const statusCode = Number(err?.statusCode || 0);
    // 404 ou 410 = inscrição expirada ou app desinstalado -> remove automaticamente do Supabase
    if (statusCode === 404 || statusCode === 410) {
      await deletePushSubscription(adminClient, validated.subscription.endpoint);
      return { sent: false, gone: true, statusCode, error: "Inscrição expirada e removida." };
    }
    return {
      sent: false,
      statusCode,
      error: err?.body ? String(err.body).slice(0, 200) : String(err?.message || "Falha no envio Web Push"),
    };
  }
}

export function pickDailyVerse(isEvening: boolean, now: Date = new Date()): { text: string; reference: string } {
  const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 0));
  const diff = now.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  const index = (dayOfYear * 2 + (isEvening ? 1 : 0)) % DAILY_VERSES_PT.length;
  return DAILY_VERSES_PT[index];
}

export async function dispatchScheduledWebPush(
  adminClient: SupabaseClient | null,
  options: {
    slot: "morning" | "evening" | "inactivity";
    customText?: string;
    customReference?: string;
  }
): Promise<{
  slot: string;
  total: number;
  sent: number;
  skipped: number;
  removedExpired: number;
  failed: number;
}> {
  const now = new Date();
  const nowMs = now.getTime();
  // Data no fuso de Brasília (UTC-3) para evitar duplicidade no mesmo dia
  const brtDate = new Date(nowMs - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const slotKey = `${brtDate}:${options.slot}`;

  const subscriptions = await listPushSubscriptions(adminClient);
  const staleCutoffMs = nowMs - STALE_SUBSCRIPTION_DAYS * 24 * 60 * 60 * 1000;
  const inactivityCutoffMs = nowMs - 24 * 60 * 60 * 1000;

  let sent = 0;
  let skipped = 0;
  let removedExpired = 0;
  let failed = 0;

  const isEvening = options.slot === "evening";
  const selectedVerse =
    options.customText && options.customReference
      ? { text: options.customText, reference: options.customReference }
      : pickDailyVerse(isEvening, now);

  // Processa em lotes de 15 para alta vazão sem estourar memória/timeout
  const BATCH_SIZE = 15;
  for (let i = 0; i < subscriptions.length; i += BATCH_SIZE) {
    const batch = subscriptions.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (sub) => {
        const lastSeenMs = Date.parse(sub.lastSeenAt || sub.updatedAt || "") || nowMs;

        // Auto-limpeza de dispositivos abandonados há mais de 90 dias
        if (lastSeenMs < staleCutoffMs) {
          await deletePushSubscription(adminClient, sub.endpoint);
          removedExpired += 1;
          return;
        }

        // Respeita Modo Foco ativo no servidor
        if (sub.focusUntil && sub.focusUntil > nowMs) {
          skipped += 1;
          return;
        }

        // Evita disparo duplicado no mesmo dia/turno
        if (sub.lastSentSlot === slotKey) {
          skipped += 1;
          return;
        }

        if (options.slot === "morning" && !sub.morningVerse) {
          skipped += 1;
          return;
        }
        if (options.slot === "evening" && !sub.eveningVerse) {
          skipped += 1;
          return;
        }
        if (options.slot === "inactivity") {
          if (!sub.inactivityAlert || lastSeenMs > inactivityCutoffMs) {
            skipped += 1;
            return;
          }
        }

        const isEn = sub.language === "en";
        let title: string;
        let body: string;

        if (options.slot === "inactivity") {
          title = isEn ? "Did you forget to read the Bible?" : "Esqueceu de ler a Bíblia?";
          body = isEn
            ? "Take a moment today to read a verse and meditate on the Word of God."
            : "Que tal ler um versículo e meditar na Palavra de Deus hoje?";
        } else {
          title = isEvening
            ? isEn
              ? `Evening Verse - ${selectedVerse.reference}`
              : `Versículo da Noite - ${selectedVerse.reference}`
            : isEn
              ? `Verse of the Day - ${selectedVerse.reference}`
              : `Versículo do Dia - ${selectedVerse.reference}`;
          body = selectedVerse.text;
        }

        const res = await sendWebPushNotification(
          adminClient,
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          {
            title,
            body,
            tag: `biblia-${options.slot}-${brtDate}`,
            url: "/",
            slot: options.slot,
          }
        );

        if (res.sent) {
          sent += 1;
          await updatePushSubscriptionPreferences(adminClient, sub.endpoint, {
            lastSentSlot: slotKey,
          });
        } else if (res.gone) {
          removedExpired += 1;
        } else {
          failed += 1;
        }
      })
    );
  }

  return {
    slot: options.slot,
    total: subscriptions.length,
    sent,
    skipped,
    removedExpired,
    failed,
  };
}
