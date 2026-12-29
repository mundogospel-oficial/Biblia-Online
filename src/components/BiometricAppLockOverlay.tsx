import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  AlertCircle, 
  KeyRound, 
  LogOut
} from "lucide-react";
import { BiometricFaceIcon } from "./BiometricFaceIcon";
import { FaceIdLottieAnimation } from "./FaceIdLottieAnimation";
import { 
  isPWAMode, 
  isAppBiometricLockEnabled, 
  isAppSessionUnlocked, 
  setAppSessionUnlocked, 
  authenticateWithBiometric,
  getEnrolledBiometricUsers
} from "@/services/biometricAuthService";
import { forceSignOut, useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";

export const BiometricAppLockOverlay: React.FC = () => {
  const { user, isLoggedIn } = useAuth();
  const loggedIn = Boolean(user || isLoggedIn);
  const { t, language } = useLanguage();
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return isPWAMode() && loggedIn && isAppBiometricLockEnabled() && !isAppSessionUnlocked();
  });
  const [authenticating, setAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [, setEnrolledUser] = useState<{ email: string; name: string } | null>(null);
  const authenticatingRef = useRef(false);
  const autoTriggeredRef = useRef(false);
  const { toast } = useToast();

  const checkLockState = useCallback(() => {
    if (!isPWAMode() || !loggedIn) {
      setIsLocked(false);
      autoTriggeredRef.current = false;
      return;
    }

    const lockEnabled = isAppBiometricLockEnabled();
    const sessionUnlocked = isAppSessionUnlocked();

    if (lockEnabled && !sessionUnlocked) {
      setIsLocked(true);
      const users = getEnrolledBiometricUsers();
      if (users.length > 0) {
        setEnrolledUser({
          email: users[users.length - 1].email,
          name: users[users.length - 1].name,
        });
      }
    } else {
      setIsLocked(false);
      autoTriggeredRef.current = false;
    }
  }, [loggedIn]);

  // Executa autenticação biométrica / Face ID / Touch ID / PIN
  const handleUnlock = useCallback(async (isAuto = false) => {
    if (authenticatingRef.current) return;
    authenticatingRef.current = true;
    setAuthenticating(true);
    setAuthError(null);

    try {
      const res = await authenticateWithBiometric(user?.sub);

      if (res.success) {
        setIsSuccess(true);
        setAppSessionUnlocked(true);
        
        setTimeout(() => {
          setIsLocked(false);
          setIsSuccess(false);
          setAuthenticating(false);
          authenticatingRef.current = false;
          autoTriggeredRef.current = false;
        }, 1100);
      } else {
        setAuthenticating(false);
        authenticatingRef.current = false;
        if (!isAuto) {
          setAuthError(res.error || (language === "en" ? "Biometric authentication not completed." : "Autenticação biométrica não concluída."));
        }
      }
    } catch (err: any) {
      setAuthenticating(false);
      authenticatingRef.current = false;
      if (!isAuto) {
        setAuthError(err?.message || (language === "en" ? "Error authenticating on device." : "Erro ao autenticar no dispositivo."));
      }
    }
  }, [language, user?.sub]);

  // Inicialização e disparo automático na abertura do PWA (somente se houver conta logada)
  useEffect(() => {
    checkLockState();

    if (isPWAMode() && loggedIn && isAppBiometricLockEnabled() && !isAppSessionUnlocked()) {
      setIsLocked(true);
      if (!autoTriggeredRef.current) {
        // Dispara o prompt biométrico nativo automaticamente
        const timer = setTimeout(() => {
          if (autoTriggeredRef.current) return;
          autoTriggeredRef.current = true;
          void handleUnlock(true);
        }, 350);

        return () => clearTimeout(timer);
      }
    }
  }, [checkLockState, handleUnlock, loggedIn]);

  // Bloqueia rolagem da página enquanto a tela de biometria está ativa
  useEffect(() => {
    if (typeof document === "undefined" || !isLocked) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isLocked]);

  // Re-bloqueia quando o aplicativo volta do segundo plano após inatividade (inclui bfcache no iOS)
  useEffect(() => {
    let backgroundTime = 0;

    const triggerRelock = () => {
      setAppSessionUnlocked(false);
      setIsLocked(true);
      autoTriggeredRef.current = true;
      void handleUnlock(true);
    };

    const handleVisibilityChange = () => {
      if (!isPWAMode() || !loggedIn || !isAppBiometricLockEnabled()) return;

      if (document.hidden) {
        backgroundTime = Date.now();
      } else {
        // Se ficou em segundo plano por mais de 30 segundos, exige biometria novamente
        const timeInBackground = Date.now() - backgroundTime;
        if (backgroundTime > 0 && timeInBackground > 30000) {
          backgroundTime = 0;
          triggerRelock();
        }
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      if (!isPWAMode() || !loggedIn || !isAppBiometricLockEnabled()) return;
      if (!isAppSessionUnlocked()) {
        triggerRelock();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [handleUnlock, loggedIn]);

  // Opção para trocar de conta / desbloquear manualmente
  const handleSwitchAccount = async () => {
    setAppSessionUnlocked(true);
    setIsLocked(false);
    authenticatingRef.current = false;
    autoTriggeredRef.current = false;
    await forceSignOut();
    toast({
      title: language === "en" ? "Session ended" : "Sessão encerrada",
      description: language === "en" ? "You can sign in with another account or password." : "Você pode entrar com outra conta ou senha.",
    });
  };

  if (!isLocked) return null;
  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-[999999] flex flex-col items-center justify-between bg-background/95 p-6 backdrop-blur-2xl select-none"
      >
        {/* Efeitos visuais de fundo */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-64 rounded-full bg-accent/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 h-64 w-64 rounded-full bg-accent/10 blur-3xl pointer-events-none" />

        {/* Topo: Identidade do App */}
        <div className="pt-8 text-center">
          <div className="flex items-center justify-center gap-2">
            <img 
              src="/icons/logo2.png" 
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.tried) {
                  target.dataset.tried = "1";
                  target.src = "/logo2.png";
                } else if (target.dataset.tried === "1") {
                  target.dataset.tried = "2";
                  target.src = "/icons/logo3.png";
                }
              }}
              alt="Biblia Online" 
              draggable={false}
              className="h-8 w-8 rounded-xl object-contain shadow-md shrink-0 select-none" 
            />
            <span className="font-serif font-bold text-lg text-foreground tracking-tight">
              Biblia Online
            </span>
          </div>
        </div>

        {/* Centro: Card de Desbloqueio */}
        <motion.div
          initial={{ scale: 0.95, y: 10 }}
          animate={{ scale: 1, y: 0 }}
          className="w-full max-w-xs flex flex-col items-center text-center space-y-5"
        >
          {/* Ícone Pulsante de Biometria com Animação Face ID */}
          <button
            type="button"
            onClick={() => handleUnlock(false)}
            disabled={authenticating}
            className={`relative group flex h-28 w-28 items-center justify-center rounded-[2rem] border transition-all duration-300 shadow-2xl overflow-hidden ${
              isSuccess
                ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-400 scale-105"
                : authenticating
                ? "bg-accent/20 border-accent/60 text-accent"
                : "bg-secondary/40 border-white/10 text-accent hover:bg-secondary/70 hover:scale-105 active:scale-95"
            }`}
          >
            <div className="absolute inset-0 rounded-[2rem] bg-accent/10 blur-xl group-hover:bg-accent/20 transition-all pointer-events-none" />
            
            <FaceIdLottieAnimation
              className="w-20 h-20 pointer-events-none"
              isSuccess={isSuccess}
              authenticating={authenticating}
              loop={authenticating}
            />
          </button>

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-foreground font-serif">
              {isSuccess
                ? (language === "en" ? "Unlocked!" : "Desbloqueado!")
                : authenticating
                ? (language === "en" ? "Reading Biometrics..." : "Aguardando Leitura...")
                : t("biometrics_lock_title")}
            </h2>
          </div>

          {authError && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-xs text-left max-w-xs animate-shake">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="leading-snug">{authError}</span>
            </div>
          )}

          {/* Botão Principal de Desbloqueio */}
          <button
            type="button"
            onClick={() => handleUnlock(false)}
            disabled={authenticating}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-3 px-4 text-xs font-bold text-accent-foreground shadow-lg shadow-accent/20 hover:shadow-accent/35 active:scale-[0.98] transition-all liquid-btn disabled:opacity-50"
          >
            <BiometricFaceIcon className="h-4 w-4 shrink-0" />
            <span>
              {authenticating
                ? (language === "en" ? "Authenticating..." : "Lendo Biometria...")
                : t("biometrics_lock_unlock_btn")}
            </span>
          </button>
        </motion.div>

        {/* Rodapé: Alternativas */}
        <div className="pb-6 text-center space-y-3">
          <div className="flex items-center justify-center gap-4 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <BiometricFaceIcon className="h-3.5 w-3.5 text-accent/80" />
              <span>{t("biometrics_title")}</span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-accent/80" /> {language === "en" ? "PIN / Passcode" : "Código / PIN"}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSwitchAccount}
            className="text-xs text-muted-foreground hover:text-foreground hover:underline transition-colors flex items-center justify-center gap-1.5 mx-auto"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t("biometrics_lock_switch_account")}</span>
          </button>
        </div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
};

export default BiometricAppLockOverlay;
