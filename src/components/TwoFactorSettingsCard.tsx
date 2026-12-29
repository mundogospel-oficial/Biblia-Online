import React, { useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, ShieldCheck, ShieldAlert, Copy, Check, X, AlertCircle, KeyRound } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  generateTwoFactorSetup,
  enableTwoFactorForUser,
  disableTwoFactorForUser,
  TwoFactorSetupData,
} from "@/services/twoFactorService";

interface TwoFactorSettingsCardProps {
  userId: string;
  userEmail: string;
  is2FAEnabled: boolean;
  onStatusChange: (enabled: boolean) => void;
}

export const TwoFactorSettingsCard: React.FC<TwoFactorSettingsCardProps> = ({
  userId,
  userEmail,
  is2FAEnabled,
  onStatusChange,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showDisableModal, setShowDisableModal] = useState(false);
  const [setupData, setSetupData] = useState<TwoFactorSetupData | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [step, setStep] = useState<"qr" | "backup" | "verify">("qr");

  // Inicia o processo de configuração do Google Authenticator
  const handleStartSetup = async () => {
    setLoading(true);
    try {
      const data = await generateTwoFactorSetup(userEmail);
      setSetupData(data);
      setVerificationCode("");
      setStep("qr");
      setShowSetupModal(true);
    } catch (err: any) {
      console.error("Erro ao gerar QR Code:", err);
      toast({
        title: language === "en" ? "Error generating QR Code" : "Erro ao gerar QR Code",
        description: language === "en" ? "Could not start 2FA setup at this time." : "Não foi possível iniciar a configuração do 2FA no momento.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Copia a chave manual (secret)
  const handleCopySecret = () => {
    if (!setupData) return;
    navigator.clipboard.writeText(setupData.secret);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2500);
  };

  // Copia os códigos de backup
  const handleCopyBackupCodes = () => {
    if (!setupData) return;
    const header = language === "en" ? "RECOVERY BACKUP CODES - BIBLIA ONLINE (2FA):" : "CÓDIGOS DE RECUPERAÇÃO - BÍBLIA ONLINE (2FA):";
    const footer = language === "en" ? "Keep these codes in a safe place. Each code can only be used once." : "Guarde estes códigos em local seguro. Cada código só pode ser usado 1 vez.";
    const text = `${header}\n\n${setupData.backupCodes.join("\n")}\n\n${footer}`;
    navigator.clipboard.writeText(text);
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2500);
  };

  // Confirma o primeiro código e ativa o 2FA
  const handleConfirmVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupData || !verificationCode.trim()) return;

    setLoading(true);
    const result = await enableTwoFactorForUser(
      userId,
      setupData.secret,
      setupData.backupCodes,
      verificationCode.trim()
    );

    setLoading(false);

    if (!result.success) {
      toast({
        title: language === "en" ? "Verification Failed" : "Falha na verificação",
        description: result.error || (language === "en" ? "The code entered does not match Google Authenticator." : "O código digitado não confere com o Google Authenticator."),
        variant: "destructive",
      });
      return;
    }

    onStatusChange(true);
    setShowSetupModal(false);
    setSetupData(null);
    setVerificationCode("");
  };

  // Desativa o 2FA exigindo confirmação com código atual do autenticador ou código de recuperação
  const handleConfirmDisable = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanCode = disableCode.trim();
    if (!cleanCode) {
      toast({
        title: language === "en" ? "Code Required" : "Código obrigatório",
        description: language === "en"
          ? "Enter your current 6-digit authenticator code or a recovery code to disable 2FA."
          : "Informe o código atual de 6 dígitos do autenticador ou um código de recuperação para desativar o 2FA.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    const result = await disableTwoFactorForUser(userId, cleanCode);
    setLoading(false);

    if (!result.success) {
      toast({
        title: language === "en" ? "Error Disabling" : "Erro ao desativar",
        description: result.error || (language === "en" ? "Could not disable 2-step verification." : "Não foi possível desativar a verificação em 2 etapas."),
        variant: "destructive",
      });
      return;
    }

    onStatusChange(false);
    setDisableCode("");
    setShowDisableModal(false);
  };

  return (
    <>
      <div 
        style={{
          background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
        }}
        className="liquid-glass-card rounded-2xl border border-white/10 backdrop-blur-2xl shadow-xl overflow-hidden"
      >
        <div className="p-5">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2 font-serif">
            <KeyRound className="h-4 w-4 text-sky-400" />
            {t("two_factor_title")}
          </h3>
          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            {language === "en" 
              ? "Add an extra layer of security to your account using Google Authenticator." 
              : "Adicione uma camada extra de segurança à sua conta usando o Google Authenticator."}
          </p>
        </div>

        <div className="bg-white/5 px-5 py-2.5 border-t border-white/5 flex items-center justify-end">

          <button
            type="button"
            onClick={() => {
              if (is2FAEnabled) {
                setDisableCode("");
                setShowDisableModal(true);
              } else {
                handleStartSetup();
              }
            }}
            disabled={loading}
            className={`relative h-5 w-9 rounded-full transition-all duration-300 ease-in-out cursor-pointer ${
              is2FAEnabled ? "bg-sky-500 shadow-[0_0_12px_-3px_rgba(56,189,248,0.4)]" : "bg-white/10 border border-white/10"
            } flex items-center px-1 shrink-0 active:scale-95 disabled:opacity-50`}
          >
            <div
              className={`h-3 w-3 rounded-full bg-white shadow-sm transition-all duration-300 ease-in-out ${
                is2FAEnabled ? "translate-x-4" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {showSetupModal && setupData && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-md overflow-hidden select-none"
                onClick={() => setShowSetupModal(false)}
              >
                <motion.div
                  initial={{ scale: 0.92, opacity: 0, y: 15 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.92, opacity: 0, y: 15 }}
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  className="relative w-full max-w-md max-h-[85vh] sm:max-h-[90vh] overflow-y-auto overflow-x-hidden no-scrollbar scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden rounded-2xl sm:rounded-[2rem] border border-white/10 bg-background/95 p-4 sm:p-6 shadow-2xl backdrop-blur-xl my-auto"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="absolute -top-16 -left-16 h-36 w-36 rounded-full bg-accent/15 blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-16 -right-16 h-36 w-36 rounded-full bg-accent/10 blur-3xl pointer-events-none" />

                  <button
                    type="button"
                    onClick={() => setShowSetupModal(false)}
                    className="absolute right-3 top-3 sm:right-4 sm:top-4 z-10 rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                    title={t("cancel")}
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="relative text-center mb-4 sm:mb-5">
                    <div className="mx-auto mb-2.5 sm:mb-3 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-accent/15 border border-accent/30 text-accent shadow-lg shadow-accent/10">
                      <ShieldCheck className="h-6 w-6 sm:h-7 sm:w-7 text-accent" />
                    </div>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-foreground">
                      {t("two_factor_setup_title")}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                      {language === "en" ? "Protect your account with Two-Factor Verification (TOTP)" : "Proteja sua conta com a Verificação em Duas Etapas (TOTP)"}
                    </p>
                  </div>

                  <div className="relative flex items-center justify-between mb-4 sm:mb-5 px-1 sm:px-4 text-[11px] sm:text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setStep("qr")}
                      className={`flex items-center gap-1 sm:gap-1.5 transition-colors ${
                        step === "qr" ? "text-accent font-bold" : "text-muted-foreground"
                      }`}
                    >
                      <span className="flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-secondary/80 border border-white/5 text-[10px] sm:text-[11px]">1</span>
                      QR Code
                    </button>
                    <div className="h-px w-3 sm:w-8 bg-white/10" />
                    <button
                      type="button"
                      onClick={() => setStep("backup")}
                      className={`flex items-center gap-1 sm:gap-1.5 transition-colors ${
                        step === "backup" ? "text-accent font-bold" : "text-muted-foreground"
                      }`}
                    >
                      <span className="flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-secondary/80 border border-white/5 text-[10px] sm:text-[11px]">2</span>
                      {language === "en" ? "Backup" : "Recuperação"}
                    </button>
                    <div className="h-px w-3 sm:w-8 bg-white/10" />
                    <button
                      type="button"
                      onClick={() => setStep("verify")}
                      className={`flex items-center gap-1 sm:gap-1.5 transition-colors ${
                        step === "verify" ? "text-accent font-bold" : "text-muted-foreground"
                      }`}
                    >
                      <span className="flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-secondary/80 border border-white/5 text-[10px] sm:text-[11px]">3</span>
                      {language === "en" ? "Confirm" : "Confirmar"}
                    </button>
                  </div>

                  {step === "qr" && (
                    <div className="relative space-y-3.5 sm:space-y-4 text-center animate-fadeIn">
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {t("two_factor_step_1_desc")}
                      </p>

                      <div className="mx-auto inline-block p-2.5 sm:p-3.5 rounded-2xl bg-white shadow-xl">
                        <img
                          src={setupData.qrCodeDataUrl}
                          alt="QR Code Google Authenticator"
                          className="h-36 w-36 sm:h-44 sm:w-44 rounded-lg object-contain mx-auto"
                        />
                      </div>

                      <div className="rounded-2xl bg-secondary/30 border border-white/10 p-3 sm:p-3.5 text-left">
                        <p className="text-[11px] text-muted-foreground mb-1">
                          {t("two_factor_cant_scan")}
                        </p>
                        <div className="flex items-center justify-between gap-2">
                          <code className="text-[11px] sm:text-xs font-mono font-bold text-accent break-all select-all">
                            {setupData.secret}
                          </code>
                          <button
                            type="button"
                            onClick={handleCopySecret}
                            className="flex shrink-0 items-center gap-1 rounded-xl bg-secondary/80 border border-white/10 px-2.5 py-1.5 text-xs text-foreground hover:bg-secondary transition-all"
                          >
                            {copiedKey ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                            <span className="text-[10px]">{copiedKey ? (language === "en" ? "Copied" : "Copiado") : t("two_factor_copy_key")}</span>
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setStep("backup")}
                        className="w-full rounded-xl bg-accent py-3 sm:py-3.5 text-xs font-bold text-accent-foreground shadow-lg shadow-accent/20 hover:shadow-accent/35 transition-all liquid-btn"
                      >
                        {language === "en" ? "Next: Backup Codes →" : "Próximo: Códigos de Recuperação →"}
                      </button>
                    </div>
                  )}

                  {step === "backup" && (
                    <div className="relative space-y-3.5 sm:space-y-4 animate-fadeIn">
                      <div className="rounded-2xl bg-accent/10 border border-accent/20 p-3 sm:p-3.5 text-xs text-foreground flex items-start gap-2.5">
                        <AlertCircle className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          {t("two_factor_step_2_desc")}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 p-3 sm:p-3.5 rounded-2xl bg-secondary/30 border border-white/10 font-mono text-center">
                        {setupData.backupCodes.map((code, idx) => (
                          <div key={idx} className="rounded-xl bg-background/80 py-1.5 sm:py-2 px-2 text-[11px] sm:text-xs font-bold text-foreground border border-white/5">
                            {code}
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={handleCopyBackupCodes}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary/50 hover:bg-secondary/80 border border-white/10 py-2.5 sm:py-3 text-xs font-semibold text-foreground transition-all"
                      >
                        {copiedCodes ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                        {copiedCodes
                          ? (language === "en" ? "Codes Copied Successfully!" : "Códigos Copiados com Sucesso!")
                          : t("two_factor_copy_codes")}
                      </button>

                      <div className="flex gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setStep("qr")}
                          className="w-1/3 rounded-xl bg-secondary/50 hover:bg-secondary/80 border border-white/10 py-2.5 sm:py-3 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all"
                        >
                          ← {language === "en" ? "Back" : "Voltar"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setStep("verify")}
                          className="w-2/3 rounded-xl bg-accent py-2.5 sm:py-3 text-xs font-bold text-accent-foreground shadow-lg shadow-accent/20 hover:shadow-accent/35 transition-all liquid-btn"
                        >
                          {language === "en" ? "Next: Confirm →" : "Próximo: Confirmar →"}
                        </button>
                      </div>
                    </div>
                  )}

                  {step === "verify" && (
                    <form onSubmit={handleConfirmVerification} className="relative space-y-3.5 sm:space-y-4 animate-fadeIn">
                      <p className="text-xs text-muted-foreground leading-relaxed text-center">
                        {t("two_factor_step_3_desc")}
                      </p>

                      <div className="space-y-1">
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={6}
                          autoFocus
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          placeholder="000000"
                          className="w-full text-center text-xl sm:text-2xl font-mono tracking-[0.4em] font-bold rounded-xl border border-white/10 bg-secondary/40 py-3 sm:py-3.5 text-foreground placeholder:text-muted-foreground/30 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all"
                        />
                        <p className="text-[10px] text-muted-foreground text-center">
                          {language === "en" ? "The code expires and changes every 30 seconds" : "O código expira e muda a cada 30 segundos"}
                        </p>
                      </div>

                      <div className="flex gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => setStep("backup")}
                          className="w-1/3 rounded-xl bg-secondary/50 hover:bg-secondary/80 border border-white/10 py-3 sm:py-3.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all"
                        >
                          ← {language === "en" ? "Back" : "Voltar"}
                        </button>
                        <button
                          type="submit"
                          disabled={loading || verificationCode.length !== 6}
                          className="w-2/3 rounded-xl bg-accent py-3 sm:py-3.5 text-xs font-bold text-accent-foreground shadow-lg shadow-accent/20 hover:shadow-accent/35 transition-all liquid-btn disabled:opacity-50"
                        >
                          {loading ? (language === "en" ? "Verifying..." : "Verificando...") : t("two_factor_verify_btn")}
                        </button>
                      </div>
                    </form>
                  )}
                </motion.div>
              </motion.div>
            )}

            {showDisableModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-md overflow-hidden select-none"
                onClick={() => setShowDisableModal(false)}
              >
                <motion.div
                  initial={{ scale: 0.92, opacity: 0, y: 15 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.92, opacity: 0, y: 15 }}
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  className="relative max-w-sm w-full max-h-[90vh] overflow-y-auto overflow-x-hidden no-scrollbar scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden rounded-2xl sm:rounded-[2rem] border border-white/10 bg-background/95 p-5 sm:p-7 shadow-2xl backdrop-blur-xl my-auto"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="absolute -top-16 -left-16 h-36 w-36 rounded-full bg-accent/15 blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-16 -right-16 h-36 w-36 rounded-full bg-destructive/15 blur-3xl pointer-events-none" />

                  <button
                    type="button"
                    onClick={() => setShowDisableModal(false)}
                    className="absolute top-4 right-4 z-10 rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                    title={t("cancel")}
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="relative flex flex-col items-center text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/15 border border-destructive/30 text-destructive shadow-lg shadow-destructive/10">
                      <ShieldAlert className="h-7 w-7 text-destructive" />
                    </div>

                    <h3 className="font-serif text-xl font-bold text-foreground mb-2">
                      {t("two_factor_disable_title")}
                    </h3>

                    <p className="mb-4 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {t("two_factor_disable_desc")}
                    </p>

                    <form onSubmit={handleConfirmDisable} className="w-full space-y-4">
                      <div className="space-y-1.5 text-left">
                        <label className="text-[11px] font-semibold text-muted-foreground block text-center">
                          {language === "en"
                            ? "Confirm with 6-digit authenticator or backup code"
                            : "Confirme com o código do autenticador ou de recuperação"}
                        </label>
                        <input
                          type="text"
                          autoFocus
                          maxLength={12}
                          value={disableCode}
                          onChange={(e) => setDisableCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 12))}
                          placeholder="000000"
                          className="w-full text-center text-lg font-mono tracking-[0.25em] font-bold rounded-xl border border-white/10 bg-secondary/40 py-2.5 px-3 text-foreground placeholder:text-muted-foreground/30 focus:border-destructive focus:outline-none focus:ring-2 focus:ring-destructive/30 transition-all"
                        />
                      </div>

                      <div className="flex w-full flex-col gap-2.5">
                        <button
                          type="submit"
                          disabled={loading || disableCode.trim().length < 6}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground py-3.5 text-sm font-bold transition-all shadow-lg shadow-destructive/25 active:scale-[0.98] disabled:opacity-50 liquid-btn"
                        >
                          <span>{loading ? (language === "en" ? "Disabling..." : "Desativando...") : t("two_factor_disable_confirm")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDisableCode("");
                            setShowDisableModal(false);
                          }}
                          disabled={loading}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary/50 hover:bg-secondary/80 active:scale-[0.98] text-foreground py-3.5 text-sm font-semibold transition-all border border-white/10 backdrop-blur-md"
                        >
                          {t("cancel")}
                        </button>
                      </div>
                    </form>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};

export default TwoFactorSettingsCard;
