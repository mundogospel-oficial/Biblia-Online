import React, { useState, useEffect, useCallback } from "react";
import { Fingerprint } from "lucide-react";
import { BiometricFaceIcon } from "./BiometricFaceIcon";
import {
  isPasskeySupported,
  getDeviceBiometricInfo,
  isUserPasskeyEnrolled,
  registerPasskeyCredential,
  removePasskeyCredential,
  fetchServerPasskeyStatus,
} from "@/services/biometricAuthService";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";

interface LoginBiometricSettingsCardProps {
  userId: string;
  userEmail: string;
  userName?: string;
}

export const LoginBiometricSettingsCard: React.FC<LoginBiometricSettingsCardProps> = ({
  userId,
  userEmail,
  userName,
}) => {
  const { language } = useLanguage();
  const { toast } = useToast();
  const [isEnabled, setIsEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const supported = isPasskeySupported();
  const deviceInfo = getDeviceBiometricInfo(language);

  const syncStatus = useCallback(async () => {
    const localEnabled = isUserPasskeyEnrolled(userId);
    const serverStatus = await fetchServerPasskeyStatus();
    if (serverStatus.hasPasskey) {
      setIsEnabled(localEnabled && serverStatus.loginEnabled);
    } else {
      setIsEnabled(localEnabled);
    }
  }, [userId]);

  useEffect(() => {
    void syncStatus();
  }, [syncStatus]);

  const handleToggle = async () => {
    if (loading) return;

    if (!supported) {
      toast({
        title: language === "en" ? "Biometric login unavailable" : "Login com biometria indisponível",
        description:
          language === "en"
            ? "This browser or device does not support WebAuthn biometrics."
            : "Este navegador ou dispositivo não oferece suporte à biometria.",
        variant: "destructive",
      });
      return;
    }

    if (isEnabled) {
      setLoading(true);
      try {
        await removePasskeyCredential(userId);
        setIsEnabled(false);
        toast({
          title: language === "en" ? "Biometric login disabled" : "Login com biometria desativado",
          description:
            language === "en"
              ? "Biometric login was removed from this device."
              : "A biometria de login foi removida deste dispositivo.",
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const result = await registerPasskeyCredential({
        userId,
        email: userEmail,
        name: userName || userEmail.split("@")[0],
      });

      if (result.success) {
        setIsEnabled(true);
        toast({
          title: language === "en" ? "Biometric login enabled" : "Login com biometria ativado",
          description:
            language === "en"
              ? "You can now use 'Continue with Biometrics' on the login screen."
              : "Agora você pode usar 'Continuar com Biometria' na tela de login.",
        });
      } else {
        toast({
          title: language === "en" ? "Could not enable" : "Não foi possível ativar",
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
          {deviceInfo.type === "fingerprint" ? (
            <Fingerprint className="h-4 w-4 text-sky-400" />
          ) : (
            <BiometricFaceIcon className="h-4 w-4 text-sky-400" />
          )}
          {language === "en" ? "Biometric Login" : "Login com Biometria"}
        </h3>
        <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
          {language === "en"
            ? "Use your device's biometrics to sign in to your account from the login screen."
            : "Use a biometria do seu dispositivo para entrar na sua conta na tela de login."}
        </p>
      </div>

      <div className="bg-white/5 px-5 py-2.5 border-t border-white/5 flex items-center justify-end">
        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          aria-label={language === "en" ? "Biometric Login" : "Login com Biometria"}
          onClick={handleToggle}
          disabled={loading || !supported}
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
