import React from "react";
import { Sparkles } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface UserRoleBadgeProps {
  role?: string | null;
  className?: string;
}

export const UserRoleBadge: React.FC<UserRoleBadgeProps> = ({
  role = "padrao",
  className = "",
}) => {
  const { language, t } = useLanguage();
  const isEn = language === "en";

  const cleanRole = (role || "padrao").trim().toLowerCase();
  const isBeta = cleanRole === "beta" || cleanRole === "admin";
  const isNormal = cleanRole === "padrao" || cleanRole === "normal" || cleanRole === "user";

  if (!isBeta && !isNormal) {
    return null;
  }

  const betaLabel = (t("role_beta") || (isEn ? "Beta Account" : "Conta Beta")).toUpperCase();
  const normalLabel = (t("role_standard") || (isEn ? "Normal Account" : "Conta Normal")).toUpperCase();

  if (isBeta) {
    return (
      <div className={`inline-flex items-center select-none ${className}`}>
        <div
          id="user-role-badge-beta"
          className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1 rounded-full bg-gradient-to-r from-[#031d33] via-[#02101b] to-[#042846] border border-[#0ea5e9] shadow-[0_0_12px_rgba(14,165,233,0.25)] backdrop-blur-md transition-all hover:border-[#38bdf8] hover:shadow-[0_0_16px_rgba(14,165,233,0.35)]"
        >
          {/* Ícone de brilho em azul celeste vibrante */}
          <Sparkles className="h-3.5 w-3.5 text-[#38bdf8] shrink-0" />

          {/* Texto com tradução */}
          <span className="text-[11px] sm:text-xs font-bold tracking-[0.18em] uppercase text-[#bae6fd] font-mono leading-none">
            {betaLabel}
          </span>
        </div>
      </div>
    );
  }

  // Selo Azul para Conta Normal
  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      <div
        id="user-role-badge-normal"
        className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1 rounded-full bg-gradient-to-r from-[#081b2e] via-[#040e18] to-[#0b243b] border border-[#3b82f6] shadow-[0_0_12px_rgba(59,130,246,0.25)] backdrop-blur-md transition-all hover:border-[#60a5fa] hover:shadow-[0_0_16px_rgba(59,130,246,0.35)]"
      >
        {/* Ícone de brilho em azul real vibrante */}
        <Sparkles className="h-3.5 w-3.5 text-[#60a5fa] shrink-0" />

        {/* Texto com tradução */}
        <span className="text-[11px] sm:text-xs font-bold tracking-[0.18em] uppercase text-[#dbeafe] font-mono leading-none">
          {normalLabel}
        </span>
      </div>
    </div>
  );
};

export default UserRoleBadge;
