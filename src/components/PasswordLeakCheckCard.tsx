import React, { useState } from "react";
import { ShieldCheck, Eye, EyeOff, Loader2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { checkPwnedPassword, saveEncryptedPasswordWatch } from "@/utils/pwnedPasswordValidator";
import { MandatoryPwnedPasswordModal } from "./MandatoryPwnedPasswordModal";
import { forceSignOut } from "@/contexts/AuthContext";

interface PasswordLeakCheckCardProps {
  userId: string;
  userEmail: string;
}

export const PasswordLeakCheckCard: React.FC<PasswordLeakCheckCardProps> = ({
  userId,
  userEmail,
}) => {
  const { language } = useLanguage();
  const isEn = language === "en";

  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<
    | { type: "idle" }
    | { type: "safe" }
    | { type: "offline" }
    | { type: "leaked"; count: number }
    | { type: "updated" }
  >({ type: "idle" });
  const [showMandatoryModal, setShowMandatoryModal] = useState(false);
  const [leakedPasswordSnapshot, setLeakedPasswordSnapshot] = useState("");

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput) return;

    setChecking(true);
    try {
      const result = await checkPwnedPassword(passwordInput);
      if (!result.checkedOnline) {
        setStatus({ type: "offline" });
        return;
      }

      if (result.isPwned) {
        await saveEncryptedPasswordWatch(passwordInput, userId, result.count);
        setLeakedPasswordSnapshot(passwordInput);
        setStatus({ type: "leaked", count: result.count });
        setShowMandatoryModal(true);
      } else {
        await saveEncryptedPasswordWatch(passwordInput, userId, 0);
        setStatus({ type: "safe" });
        setPasswordInput("");
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      <div
        style={{
          background:
            "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
        }}
        className="liquid-glass-card rounded-2xl p-5 border border-white/10 backdrop-blur-2xl shadow-xl space-y-3"
      >
        <div>
          <h3 className="text-sm font-bold text-foreground">
            {isEn ? "Leaked Password Check" : "Verificação de Senha Vazada"}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isEn
              ? "Check if your current password appears in known data breaches."
              : "Verifique se sua senha atual aparece em vazamentos conhecidos."}
          </p>
        </div>

        <form onSubmit={handleVerify} className="flex items-center gap-2 max-w-md">
          <div className="relative flex-1">
            <input
              type={showPassword ? "text" : "password"}
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              autoComplete="current-password"
              placeholder={isEn ? "Current password" : "Digite sua senha atual"}
              className="w-full rounded-xl border border-white/15 bg-black/30 pl-3.5 pr-9 py-2 text-sm font-medium text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={checking || !passwordInput}
            className="rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-md transition-all active:scale-95 cursor-pointer shrink-0 disabled:opacity-50 flex items-center gap-1.5"
          >
            {checking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{checking ? (isEn ? "Checking..." : "Verificando...") : (isEn ? "Check" : "Verificar")}</span>
          </button>
        </form>

        {status.type === "safe" && (
          <p className="flex items-center gap-1.5 text-xs text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>
              {isEn
                ? "Password safe, not found in known breaches."
                : "Senha segura, não encontrada em vazamentos conhecidos."}
            </span>
          </p>
        )}

        {status.type === "updated" && (
          <p className="flex items-center gap-1.5 text-xs text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>
              {isEn
                ? "Password updated successfully."
                : "Senha atualizada com sucesso."}
            </span>
          </p>
        )}

        {status.type === "offline" && (
          <p className="text-xs text-amber-400">
            {isEn
              ? "Unable to check right now. Try again when online."
              : "Não foi possível verificar agora. Tente novamente online."}
          </p>
        )}
      </div>

      <MandatoryPwnedPasswordModal
        isOpen={showMandatoryModal}
        pwnedCount={status.type === "leaked" ? status.count : 1}
        userEmail={userEmail}
        userId={userId}
        currentPassword={leakedPasswordSnapshot}
        onSuccess={() => {
          setShowMandatoryModal(false);
          setPasswordInput("");
          setLeakedPasswordSnapshot("");
          setStatus({ type: "updated" });
        }}
        onSignOut={async () => {
          setShowMandatoryModal(false);
          await forceSignOut();
        }}
      />
    </>
  );
};

export default PasswordLeakCheckCard;
