-- Tabela ultra-compacta para inscrições de Web Push nativo (VAPID)
-- 1 linha por dispositivo (~500 bytes). 1.000 dispositivos = ~0,5 MB (0,1% do plano gratuito de 500 MB).
-- Inscrições expiradas (HTTP 404/410) e dispositivos inativos há mais de 90 dias são removidos automaticamente.

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  endpoint_hash TEXT PRIMARY KEY,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  morning_verse BOOLEAN NOT NULL DEFAULT TRUE,
  evening_verse BOOLEAN NOT NULL DEFAULT TRUE,
  inactivity_alert BOOLEAN NOT NULL DEFAULT TRUE,
  language TEXT NOT NULL DEFAULT 'pt',
  focus_until BIGINT NOT NULL DEFAULT 0,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_sent_slot TEXT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_id
  ON public.push_subscriptions (user_id);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_last_seen_at
  ON public.push_subscriptions (last_seen_at);

-- Segurança: RLS habilitada; acesso apenas via service_role (servidor / Edge Function)
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Remove políticas permissivas antigas caso existam
DROP POLICY IF EXISTS "service_role_all_push_subscriptions" ON public.push_subscriptions;

CREATE POLICY "service_role_all_push_subscriptions"
  ON public.push_subscriptions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- OPCIONAL: Agendamento automático no Supabase (pg_cron + pg_net)
-- Dispara os versículos e lembretes mesmo com o app 100% fechado!
-- Substitua <SUA_PROJECT_REF> e <SEU_CRON_SECRET> antes de executar no SQL Editor:
-- ============================================================================
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- CREATE EXTENSION IF NOT EXISTS pg_net;
--
-- -- Versículo da Manhã (08:00 Horário de Brasília = 11:00 UTC)
-- SELECT cron.schedule(
--   'biblia-push-morning',
--   '0 11 * * *',
--   $$
--   SELECT net.http_post(
--     url := 'https://<SUA_PROJECT_REF>.supabase.co/functions/v1/daily-verse-push',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'Authorization', 'Bearer <SEU_CRON_SECRET>'
--     ),
--     body := '{"slot":"morning"}'::jsonb
--   );
--   $$
-- );
--
-- -- Versículo da Noite (20:00 Horário de Brasília = 23:00 UTC)
-- SELECT cron.schedule(
--   'biblia-push-evening',
--   '0 23 * * *',
--   $$
--   SELECT net.http_post(
--     url := 'https://<SUA_PROJECT_REF>.supabase.co/functions/v1/daily-verse-push',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'Authorization', 'Bearer <SEU_CRON_SECRET>'
--     ),
--     body := '{"slot":"evening"}'::jsonb
--   );
--   $$
-- );
--
-- -- Lembrete de inatividade (14:00 Horário de Brasília = 17:00 UTC)
-- SELECT cron.schedule(
--   'biblia-push-inactivity',
--   '0 17 * * *',
--   $$
--   SELECT net.http_post(
--     url := 'https://<SUA_PROJECT_REF>.supabase.co/functions/v1/daily-verse-push',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'Authorization', 'Bearer <SEU_CRON_SECRET>'
--     ),
--     body := '{"slot":"inactivity"}'::jsonb
--   );
--   $$
-- );
