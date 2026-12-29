// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as webpushMod from "npm:web-push@3.6.7";

const webpush = (webpushMod as any).default || webpushMod;

const ALLOWED_ORIGIN = Deno.env.get("APP_ORIGIN")?.trim() || "https://biblia-online-app.vercel.app";

const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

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

const DAILY_VERSES = [
  { text: "O SENHOR é o meu pastor; nada me faltará.", reference: "Salmos 23:1" },
  { text: "Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.", reference: "João 3:16" },
  { text: "Tudo posso naquele que me fortalece.", reference: "Filipenses 4:13" },
  { text: "Se Deus é por nós, quem será contra nós?", reference: "Romanos 8:31" },
  { text: "Lancem sobre ele todas as suas ansiedades, porque ele cuida de vocês.", reference: "1 Pedro 5:7" },
  { text: "Busquem em primeiro lugar o Reino de Deus e a sua justiça, e todas estas coisas lhes serão acrescentadas.", reference: "Mateus 6:33" },
  { text: "Não fui eu que lhe ordenei? Seja forte e corajoso! Não tenha medo, nem desanime, pois o SENHOR, seu Deus, estará com você por onde quer que você andar.", reference: "Josué 1:9" },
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
  { text: "Mas os que esperam no SENHOR renovarão as suas forças; subirão com asas como águias; correrão e não se cansarão; caminharão e não se fatigarão.", reference: "Isaías 40:31" },
  { text: "Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.", reference: "Mateus 11:28" },
  { text: "O SENHOR está perto dos que têm o coração quebrantado, e salva os de espírito abatido.", reference: "Salmos 34:18" },
  { text: "Alegrem-se na esperança, sejam pacientes na tribulação, perseverem na oração.", reference: "Romanos 12:12" },
  { text: "Deixo-vos a paz, a minha paz vos dou; não vo-la dou como o mundo a dá. Não se turbe o vosso coração, nem se atemorize.", reference: "João 14:27" },
  { text: "Deleite-se no SENHOR, e ele lhe concederá os desejos do seu coração.", reference: "Salmos 37:4" },
  { text: "Aquele que habita no esconderijo do Altíssimo, à sombra do Onipotente descansará.", reference: "Salmos 91:1" },
  { text: "Em paz me deitarei e dormirei, porque só tu, SENHOR, me fazes habitar em segurança.", reference: "Salmos 4:8" },
  { text: "Elevo os meus olhos para os montes; de onde me virá o socorro? O meu socorro vem do SENHOR, que fez o céu e a terra.", reference: "Salmos 121:1-2" },
];

const VAPID_SETTINGS_KEY = "webpush_vapid_keys_v1";
const FALLBACK_SUB_PREFIX = "push_sub_";
const STALE_SUBSCRIPTION_DAYS = 90;

function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const bufA = enc.encode(a);
  const bufB = enc.encode(b);
  if (bufA.length !== bufB.length) return false;
  let diff = 0;
  for (let i = 0; i < bufA.length; i++) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
}

function isAllowedPushEndpoint(endpoint: string): boolean {
  try {
    const parsed = new URL(endpoint);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
    if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return false;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) return false;
    if (ALLOWED_PUSH_HOST_EXACT.has(host)) return true;
    return ALLOWED_PUSH_HOST_SUFFIXES.some((s) => host.endsWith(s) && host.length > s.length);
  } catch {
    return false;
  }
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // 1. Autenticação estrita e fail-closed do Cron Job
    const authHeader = req.headers.get("Authorization") || "";
    const configuredSecrets = [
      Deno.env.get("CRON_SECRET")?.trim(),
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim(),
    ].filter((s): s is string => Boolean(s));

    if (configuredSecrets.length === 0) {
      return new Response(
        JSON.stringify({ error: "Serviço não configurado para autenticação segura de Cron." }),
        { status: 503, headers: corsHeaders }
      );
    }

    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    const isAuthorized = Boolean(token) && configuredSecrets.some((secret) => timingSafeEqualStr(token, secret));
    if (!isAuthorized) {
      return new Response(
        JSON.stringify({ error: "Acesso não autorizado. Token CRON_SECRET inválido." }),
        { status: 401, headers: corsHeaders }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim() || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() || "";
    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não configurados." }),
        { status: 500, headers: corsHeaders }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 2. Resolve chaves VAPID (prioridade: Secrets do Supabase -> fallback ai_settings)
    let vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY")?.trim() || "";
    let vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY")?.trim() || "";
    const vapidSubject = Deno.env.get("VAPID_SUBJECT")?.trim() || "mailto:contato@bibliaonline.app";

    if (!vapidPublic || !vapidPrivate) {
      const { data: vapidRow } = await adminClient
        .from("ai_settings")
        .select("config_value")
        .eq("config_key", VAPID_SETTINGS_KEY)
        .maybeSingle();

      if (vapidRow?.config_value) {
        try {
          const parsed = typeof vapidRow.config_value === "string" ? JSON.parse(vapidRow.config_value) : vapidRow.config_value;
          vapidPublic = String(parsed?.publicKey || "").trim();
          vapidPrivate = String(parsed?.privateKey || "").trim();
        } catch {
          // ignora
        }
      }
    }

    if (!vapidPublic || !vapidPrivate) {
      return new Response(
        JSON.stringify({
          error: "VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY não configurados nos Secrets do Supabase.",
        }),
        { status: 500, headers: corsHeaders }
      );
    }

    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

    // 3. Define turno (morning / evening / inactivity)
    let slot: "morning" | "evening" | "inactivity" = "morning";
    let customText = "";
    let customRef = "";

    if (req.method === "POST") {
      try {
        const body = await req.json();
        if (body?.slot === "evening" || body?.isEvening === true) slot = "evening";
        else if (body?.slot === "inactivity") slot = "inactivity";
        else if (body?.slot === "morning") slot = "morning";
        if (typeof body?.text === "string") customText = body.text.trim().slice(0, 500);
        if (typeof body?.reference === "string") customRef = body.reference.trim().slice(0, 100);
      } catch {
        // usa horário automático
      }
    } else {
      const url = new URL(req.url);
      const qSlot = url.searchParams.get("slot");
      if (qSlot === "evening" || qSlot === "inactivity" || qSlot === "morning") {
        slot = qSlot;
      } else {
        const utcHours = new Date().getUTCHours();
        slot = utcHours >= 20 || utcHours < 2 ? "evening" : "morning";
      }
    }

    const now = new Date();
    const nowMs = now.getTime();
    const brtDate = new Date(nowMs - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const slotKey = `${brtDate}:${slot}`;
    const isEvening = slot === "evening";

    if (!customText || !customRef) {
      const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 0));
      const dayOfYear = Math.floor((nowMs - startOfYear.getTime()) / (1000 * 60 * 60 * 24));
      const selected = DAILY_VERSES[(dayOfYear * 2 + (isEvening ? 1 : 0)) % DAILY_VERSES.length];
      customText = selected.text;
      customRef = selected.reference;
    }

    // 4. Carrega inscrições da tabela `push_subscriptions` (ou fallback `ai_settings`)
    let usingDedicatedTable = true;
    let subscriptions: any[] = [];

    const { data: tableRows, error: tableErr } = await adminClient
      .from("push_subscriptions")
      .select("*")
      .limit(5000);

    if (!tableErr && Array.isArray(tableRows)) {
      subscriptions = tableRows;
    } else {
      usingDedicatedTable = false;
      const { data: fallbackRows } = await adminClient
        .from("ai_settings")
        .select("config_key, config_value")
        .like("config_key", `${FALLBACK_SUB_PREFIX}%`)
        .limit(5000);

      if (Array.isArray(fallbackRows)) {
        for (const row of fallbackRows) {
          try {
            const parsed = typeof row.config_value === "string" ? JSON.parse(row.config_value) : row.config_value;
            if (parsed?.endpoint && parsed?.p256dh && parsed?.auth) {
              subscriptions.push({ ...parsed, _settingsKey: row.config_key });
            }
          } catch {
            // ignora
          }
        }
      }
    }

    const staleCutoffMs = nowMs - STALE_SUBSCRIPTION_DAYS * 24 * 60 * 60 * 1000;
    const inactivityCutoffMs = nowMs - 24 * 60 * 60 * 1000;

    let sent = 0;
    let skipped = 0;
    let removedExpired = 0;
    let failed = 0;

    const removeRow = async (row: any) => {
      if (usingDedicatedTable) {
        await adminClient.from("push_subscriptions").delete().eq("endpoint_hash", row.endpoint_hash);
      } else if (row._settingsKey) {
        await adminClient.from("ai_settings").delete().eq("config_key", row._settingsKey);
      }
    };

    const markSentSlot = async (row: any) => {
      if (usingDedicatedTable) {
        await adminClient
          .from("push_subscriptions")
          .update({ last_sent_slot: slotKey, updated_at: new Date().toISOString() })
          .eq("endpoint_hash", row.endpoint_hash);
      } else if (row._settingsKey) {
        const updated = { ...row, lastSentSlot: slotKey, updatedAt: new Date().toISOString() };
        delete updated._settingsKey;
        await adminClient
          .from("ai_settings")
          .upsert({ config_key: row._settingsKey, config_value: JSON.stringify(updated) }, { onConflict: "config_key" });
      }
    };

    const BATCH_SIZE = 15;
    for (let i = 0; i < subscriptions.length; i += BATCH_SIZE) {
      const batch = subscriptions.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map(async (row) => {
          const endpoint = String(row.endpoint || "");
          if (!isAllowedPushEndpoint(endpoint)) {
            await removeRow(row);
            removedExpired += 1;
            return;
          }

          const lastSeenStr = row.last_seen_at || row.lastSeenAt || row.updated_at || row.updatedAt;
          const lastSeenMs = Date.parse(lastSeenStr || "") || nowMs;

          // Auto-limpeza de dispositivos abandonados há mais de 90 dias
          if (lastSeenMs < staleCutoffMs) {
            await removeRow(row);
            removedExpired += 1;
            return;
          }

          const focusUntil = Number(row.focus_until ?? row.focusUntil ?? 0);
          if (focusUntil > nowMs) {
            skipped += 1;
            return;
          }

          const lastSentSlot = row.last_sent_slot ?? row.lastSentSlot ?? null;
          if (lastSentSlot === slotKey) {
            skipped += 1;
            return;
          }

          const morningEnabled = row.morning_verse !== false && row.morningVerse !== false;
          const eveningEnabled = row.evening_verse !== false && row.eveningVerse !== false;
          const inactivityEnabled = row.inactivity_alert !== false && row.inactivityAlert !== false;

          if (slot === "morning" && !morningEnabled) {
            skipped += 1;
            return;
          }
          if (slot === "evening" && !eveningEnabled) {
            skipped += 1;
            return;
          }
          if (slot === "inactivity" && (!inactivityEnabled || lastSeenMs > inactivityCutoffMs)) {
            skipped += 1;
            return;
          }

          const isEn = row.language === "en";
          const title =
            slot === "inactivity"
              ? isEn
                ? "Did you forget to read the Bible?"
                : "Esqueceu de ler a Bíblia?"
              : isEvening
                ? isEn
                  ? `Evening Verse - ${customRef}`
                  : `Versículo da Noite - ${customRef}`
                : isEn
                  ? `Verse of the Day - ${customRef}`
                  : `Versículo do Dia - ${customRef}`;

          const body =
            slot === "inactivity"
              ? isEn
                ? "Take a moment today to read a verse and meditate on the Word of God."
                : "Que tal ler um versículo e meditar na Palavra de Deus hoje?"
              : customText;

          const wirePayload = JSON.stringify({
            title,
            body,
            tag: `biblia-${slot}-${brtDate}`,
            url: "/",
            icon: "/icons/logo2.png",
            badge: "/apple-touch-icon.png",
            slot,
          });

          try {
            await webpush.sendNotification(
              {
                endpoint,
                keys: {
                  p256dh: String(row.p256dh),
                  auth: String(row.auth),
                },
              },
              wirePayload,
              { TTL: 60 * 60 * 12, urgency: "normal" }
            );
            sent += 1;
            await markSentSlot(row);
          } catch (err: any) {
            const statusCode = Number(err?.statusCode || 0);
            if (statusCode === 404 || statusCode === 410) {
              await removeRow(row);
              removedExpired += 1;
            } else {
              failed += 1;
            }
          }
        })
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        slot,
        verse: slot === "inactivity" ? null : { reference: customRef, text: customText },
        stats: {
          total: subscriptions.length,
          sent,
          skipped,
          removedExpired,
          failed,
        },
      }),
      { status: 200, headers: corsHeaders }
    );
  } catch (err: any) {
    console.error("[WebPush Edge Function Error]:", err?.message || err);
    return new Response(
      JSON.stringify({ error: "Erro ao processar notificações push nativas." }),
      { status: 500, headers: corsHeaders }
    );
  }
});
