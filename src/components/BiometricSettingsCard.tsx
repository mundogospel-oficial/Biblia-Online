import React, { useState, useEffect } from "react";
import { BiometricFaceIcon } from "./BiometricFaceIcon";
import {
  isPWAMode,
  isUserBiometricEnrolled,
  registerBiometricCredential,
  removeBiometricCredential,
  setAppBiometricLockEnabled,
  setAppSessionUnlocked,
} from "@/services/biometricAuthService";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";

interface BiometricSettingsCardProps {
  userId: string;
  userEmail: string;
  userName?: string;
  onStatusChange?: (enabled: boolean) => void;
}

export const BiometricSettingsCard: React.FC<BiometricSettingsCardProps> = ({
  userId,
  userEmail,
  userName,
  onStatusChange,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [inPWA, setInPWA] = useState(() => (typeof window !== "undefined" ? isPWAMode() : false));
  const [isEnabled, setIsEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const checkPwa = () => setInPWA(isPWAMode());
    checkPwa();

    const mq = window.matchMedia("(display-mode: standalone)");
    mq.addEventListener?.("change", checkPwa);

    const enrolled = isUserBiometricEnrolled(userId);
    setIsEnabled(enrolled);
    onStatusChange?.(enrolled);

    return () => {
      mq.removeEventListener?.("change", checkPwa);
    };
  }, [userId, onStatusChange]);

  // Aparece exclusivamente no aplicativo instalado (PWA)
  if (!inPWA) return null;

  const handleToggle = async () => {
    if (loading) return;

    if (isEnabled) {
      setLoading(true);
      try {
        await removeBiometricCredential(userId);
        setIsEnabled(false);
        onStatusChange?.(false);
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const result = await registerBiometricCredential({
        userId,
        email: userEmail,
        name: userName || userEmail.split("@")[0],
      });

      if (result.success) {
        setIsEnabled(true);
        setAppBiometricLockEnabled(true);
        setAppSessionUnlocked(true);
        onStatusChange?.(true);
      } else {
        toast({
          title: language === "en" ? "Biometrics unavailable" : "Biometria indisponível",
          description: result.error || (language === "en" ? "Try again." : "Tente novamente."),
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: language === "en" ? "Error" : "Erro",
        description: err?.message || (language === "en" ? "Try again." : "Tente novamente."),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        background:
          "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
      }}
      className="liquid-glass-card rounded-2xl border border-white/10 backdrop-blur-2xl shadow-xl overflow-hidden"
    >
      <div className="p-5">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2 font-serif">
          <BiometricFaceIcon className="h-4 w-4 text-sky-400" />
          {t("biometrics_title")}
        </h3>
        <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
          {language === "en"
            ? "Use your device's native biometrics to open the app."
            : "Use a Biometria nativa do seu dispositivo para abrir o app."}
        </p>
      </div>

      <div className="bg-white/5 px-5 py-2.5 border-t border-white/5 flex items-center justify-end">
        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          aria-label={t("biometrics_title")}
          onClick={handleToggle}
          disabled={loading}
          className={`relative h-5 w-9 rounded-full transition-all duration-300 ease-in-out cursor-pointer ${
            isEnabled
              ? "bg-sky-500 shadow-[0_0_12px_-3px_rgba(56,189,248,0.4)]"
              : "bg-white/10 border border-white/10"
          } flex items-center px-1 shrink-0 active:scale-95 disabled:opacity-50`}
        >
          <div
            className={`h-3 w-3 rounded-full bg-white shadow-sm transition-all duration-300 ease-out ${
              isEnabled ? "translate-x-4" : "translate-x-0"
            }`}
          />
        </button>
      </div>
    </div>
  );
};
