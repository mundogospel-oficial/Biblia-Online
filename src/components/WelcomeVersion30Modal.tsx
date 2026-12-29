import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { syncKeyToSupabase } from "@/services/userSyncService";
import { isFocusModeActive } from "@/services/focusModeService";

const V30_SEEN_KEY_PREFIX = "biblia_welcome_v30_seen_";
const V30_SEEN_SUPABASE_REF = "WELCOME_V30_SEEN";

const getAccountV30SeenKey = (userId: string) => `${V30_SEEN_KEY_PREFIX}${userId}`;

const V30_STYLES = `
  .v30-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(0, 0, 0, 0.8);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    overflow: hidden;
    overscroll-behavior: none;
    animation: v30FadeIn 0.2s ease-out both;
    font-family: "Inter", system-ui, -apple-system, sans-serif;
    box-sizing: border-box;
  }

  .v30-overlay *, .v30-overlay *::before, .v30-overlay *::after {
    box-sizing: border-box;
  }

  .v30-card {
    position: relative;
    width: 100%;
    max-width: 576px;
    max-height: 90dvh;
    overflow-y: auto;
    overscroll-behavior: contain;
    border-radius: 24px;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.01) 100%);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(56, 189, 248, 0.25);
    box-shadow: 0 24px 70px rgba(0, 0, 0, 0.75);
    color: #ffffff;
    animation: v30ModalIn 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .v30-glow-top {
    position: absolute;
    top: -96px;
    left: -64px;
    width: 256px;
    height: 256px;
    background: rgba(56, 189, 248, 0.15);
    border-radius: 9999px;
    filter: blur(90px);
    pointer-events: none;
  }

  .v30-glow-bottom {
    position: absolute;
    bottom: -96px;
    right: -64px;
    width: 256px;
    height: 256px;
    background: rgba(2, 132, 199, 0.15);
    border-radius: 9999px;
    filter: blur(90px);
    pointer-events: none;
  }

  .v30-banner-wrap {
    width: 100%;
    overflow: hidden;
    background: #060d18;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }

  .v30-banner-img {
    width: 100%;
    height: auto;
    aspect-ratio: 1600 / 893;
    object-fit: cover;
    display: block;
  }

  .v30-body {
    position: relative;
    z-index: 10;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .v30-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #38bdf8;
  }

  .v30-title {
    margin: 0;
    font-family: "Playfair Display", Georgia, serif;
    font-size: 24px;
    font-weight: 400;
    line-height: 1.25;
    letter-spacing: -0.02em;
    color: #ffffff;
  }

  .v30-desc {
    margin: 0;
    font-size: 14px;
    font-weight: 300;
    line-height: 1.625;
    color: rgba(224, 242, 254, 0.8);
  }

  .v30-actions {
    padding-top: 8px;
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
  }

  .v30-btn-secondary {
    width: 100%;
    padding: 12px 24px;
    border-radius: 9999px;
    font-size: 14px;
    font-weight: 600;
    background: rgba(255, 255, 255, 0.05);
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.15);
    text-decoration: none;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .v30-btn-secondary:hover {
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(56, 189, 248, 0.4);
  }

  .v30-btn-primary {
    width: 100%;
    padding: 12px 32px;
    border-radius: 9999px;
    font-size: 14px;
    font-weight: 600;
    background: linear-gradient(to bottom, #7dd3fc, #38bdf8);
    color: #051224;
    border: 1px solid #bae6fd;
    box-shadow: 0 4px 20px rgba(56, 189, 248, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.6);
    text-align: center;
    cursor: pointer;
    transition: filter 0.2s ease;
  }

  .v30-btn-primary:hover {
    filter: brightness(1.05);
  }

  @media (min-width: 640px) {
    .v30-body { padding: 32px; }
    .v30-title { font-size: 30px; }
    .v30-desc { font-size: 16px; }
    .v30-actions { flex-direction: row; }
    .v30-btn-primary { width: auto; }
  }

  @keyframes v30FadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes v30ModalIn {
    from { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.96); }
    to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
  }
`;

export const WelcomeVersion30Modal = () => {
  const { user, loading } = useAuth();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;

    const checkAccountSeen = async () => {
      if (loading || !user?.sub || isFocusModeActive()) {
        if (active) setVisible(false);
        return;
      }

      if (typeof navigator !== "undefined") {
        const ua = navigator.userAgent || "";
        if (/googlebot|bingbot|applebot|chrome-lighthouse|pagespeed/i.test(ua)) {
          if (active) setVisible(false);
          return;
        }
      }

      if (typeof window !== "undefined") {
        try {
          if (sessionStorage.getItem("auth_pending_verification") === "true") {
            if (active) setVisible(false);
            return;
          }
          if (localStorage.getItem(getAccountV30SeenKey(user.sub)) === "true") {
            if (active) setVisible(false);
            return;
          }
        } catch {
          // Ignora indisponibilidade de storage
        }
      }

      if (!isSupabaseConfigured) {
        if (active) setVisible(true);
        return;
      }

      try {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (!active) return;

        if (authError || !authData?.user || authData.user.id !== user.sub) {
          setVisible(false);
          return;
        }

        if (authData.user.user_metadata?.welcome_v30_seen === true) {
          try {
            localStorage.setItem(getAccountV30SeenKey(user.sub), "true");
          } catch {}
          setVisible(false);
          return;
        }

        const { data: existing, error: notesError } = await supabase
          .from("user_notes")
          .select("note_text")
          .eq("user_id", authData.user.id)
          .eq("verse_reference", V30_SEEN_SUPABASE_REF)
          .maybeSingle();

        if (!active) return;

        if (!notesError && existing?.note_text === "true") {
          try {
            localStorage.setItem(getAccountV30SeenKey(user.sub), "true");
          } catch {}
          setVisible(false);
          return;
        }

        setVisible(true);
      } catch {
        if (active) setVisible(true);
      }
    };

    checkAccountSeen();

    const handleFocusChange = () => {
      if (isFocusModeActive()) {
        setVisible(false);
      }
    };
    window.addEventListener("bible-focus-mode-change", handleFocusChange);

    return () => {
      active = false;
      window.removeEventListener("bible-focus-mode-change", handleFocusChange);
    };
  }, [user?.sub, loading]);

  const handleDismiss = async () => {
    setVisible(false);
    if (!user?.sub) return;

    const userId = user.sub;
    try {
      localStorage.setItem(getAccountV30SeenKey(userId), "true");
    } catch {}

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("biblia-v30-dismissed", { detail: { userId } }));
    }

    try {
      await Promise.allSettled([
        syncKeyToSupabase(V30_SEEN_SUPABASE_REF, "true"),
        isSupabaseConfigured
          ? supabase.auth.updateUser({
              data: {
                welcome_v30_seen: true,
              },
            })
          : Promise.resolve(),
      ]);
    } catch {}
  };

  if (!visible) return null;

  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600&family=Playfair+Display:wght@400;600&display=swap"
      />
      <style>{V30_STYLES}</style>

      <div
        id="biblia-v30-modal"
        className="v30-overlay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="v30-modal-title"
      >
        <div className="v30-card">
          <div className="v30-glow-top"></div>
          <div className="v30-glow-bottom"></div>

          <div className="v30-banner-wrap">
            <img
              src="/assets/banner-versao-3.0.jxl"
              alt="Banner oficial da Nova Versão 3.0 da Bíblia Online"
              width={1600}
              height={893}
              className="v30-banner-img"
            />
          </div>

          <div className="v30-body">
            <div className="v30-badge">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
                <path d="M20 3v4" />
                <path d="M22 5h-4" />
                <path d="M4 17v2" />
                <path d="M5 18H3" />
              </svg>
              <span>Boas-vindas • Nova Versão 3.0</span>
            </div>

            <h2 id="v30-modal-title" className="v30-title">
              A Nova Versão 3.0 já está disponível!
            </h2>

            <p className="v30-desc">
              Interface reconstruída e efeitos de vidro líquido melhorados, segurança mais robusta, novo mecanismo de busca com nova interface e precisão de busca melhor, além da IA bíblica de cara nova com várias funções novas.
            </p>

            <div className="v30-actions">
              <button
                type="button"
                id="biblia-v30-dismiss"
                onClick={handleDismiss}
                className="v30-btn-primary"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
