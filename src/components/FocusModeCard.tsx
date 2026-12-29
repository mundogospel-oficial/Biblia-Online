import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Clock, RotateCcw } from "lucide-react";
import { useFocusMode, formatRemainingTime } from "@/services/focusModeService";
import { useLanguage } from "@/contexts/LanguageContext";

interface FocusModeCardProps {
  compact?: boolean;
}

export const FocusModeCard: React.FC<FocusModeCardProps> = () => {
  const { t } = useLanguage();
  const {
    active,
    remainingSeconds,
    durationSeconds,
    toggleFocus,
    renewFocus,
  } = useFocusMode();

  const handleToggle = async () => {
    await toggleFocus();
  };

  const handleRenew = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await renewFocus();
  };

  const percent = Math.min(100, Math.max(0, (remainingSeconds / (durationSeconds || 3600)) * 100));

  return (
    <div 
      style={{
        background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
      }}
      className="focus-mode-card liquid-glass-card rounded-2xl border border-white/10 backdrop-blur-2xl shadow-xl overflow-hidden"
    >
      <div className="p-5">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2 font-serif">
          <Sparkles className="h-4 w-4 text-sky-400" />
          {t("focus_title") || "Foco"}
        </h3>
        <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
          {active
            ? (t("focus_desc_active") || "Ativado — avisos, pop-ups e notificações da Bíblia Online silenciados para focar na Palavra")
            : (t("focus_desc_inactive") || "Silencia avisos desnecessários, pop-ups e notificações da Bíblia Online (timer de 1h)")}
        </p>
      </div>

      <div className="bg-white/5 px-5 py-3 border-t border-white/5 flex flex-col gap-3">
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={handleToggle}
            className={`relative h-5 w-9 rounded-full transition-all duration-300 ease-in-out cursor-pointer ${
              active ? "bg-sky-500 shadow-[0_0_12px_-3px_rgba(56,189,248,0.4)]" : "bg-white/10 border border-white/10"
            } flex items-center px-1 shrink-0 active:scale-95`}
            title={active ? "Desativar Foco" : "Ativar Foco"}
            aria-label={active ? "Desativar Foco" : "Ativar Foco"}
          >
            <div
              className={`h-3 w-3 rounded-full bg-white shadow-sm transition-all duration-300 ease-in-out ${
                active ? "translate-x-4" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        <AnimatePresence>
          {active && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden space-y-3 pt-1"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground flex items-center gap-1.5 font-bold uppercase tracking-tight">
                    <Clock className="h-3.5 w-3.5 text-sky-400" />
                    TEMPO RESTANTE
                  </span>
                  <span className="font-mono font-bold text-sky-400">
                    {formatRemainingTime(remainingSeconds)}
                  </span>
                </div>

                <div className="h-1 w-full rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.5)] transition-all duration-500"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleRenew}
                  className="w-full rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/20 py-2 px-3 text-xs font-bold text-sky-400 transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t("focus_renew") || "Renovar 1h"}</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
