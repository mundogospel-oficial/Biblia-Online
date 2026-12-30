import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Download, X } from "lucide-react";
import { usePWAInstall } from "@/hooks/usePWAInstall";
import { useLanguage } from "@/contexts/LanguageContext";

interface PWAInstallButtonProps {
  variant?: "header" | "menu";
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = "header",
  onAction,
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const { language } = useLanguage();
  const [showGuide, setShowGuide] = useState(false);

  // Mantém o fluxo do iOS intacto e oculta quando já estiver instalado como PWA
  if (isInstalled || isIOS) return null;

  // No cabeçalho principal do desktop, só exibe quando o navegador confirmar instalação direta (1 clique)
  if (variant === "header" && !isInstallable) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onAction?.();
      }
      return;
    }
    setShowGuide(true);
  };

  const label = language === "en" ? "Install App" : "Instalar App";
  const shortLabel = language === "en" ? "Install" : "Instalar";

  return (
    <>
      {variant === "header" ? (
        <button
          type="button"
          onClick={handleClick}
          className="relative flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-500/15 hover:bg-sky-500/25 px-2.5 py-1 text-[11.5px] md:text-[13px] font-semibold text-sky-300 hover:text-sky-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          title={label}
        >
          <Download className="h-3.5 w-3.5 md:h-[15px] md:w-[15px] shrink-0" />
          <span className="hidden md:inline">{label}</span>
          <span className="inline md:hidden">{shortLabel}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-sky-300 hover:bg-sky-500/15 hover:text-sky-200 transition-all cursor-pointer"
        >
          <Download className="h-4 w-4 text-sky-400 shrink-0" />
          <span>{label}</span>
        </button>
      )}

      {showGuide &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="relative w-full max-w-sm rounded-3xl border border-white/10 bg-[#0b192c] p-6 shadow-2xl text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="absolute top-4 right-4 rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors cursor-pointer"
                aria-label={language === "en" ? "Close" : "Fechar"}
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <img
                  src="/pwa-icon-192.png"
                  alt="Biblia Online"
                  className="h-10 w-10 object-contain shrink-0"
                />
                <div>
                  <h3 className="font-serif text-base font-bold text-foreground">
                    {language === "en" ? "Install Biblia Online" : "Instalar Biblia Online"}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {isAndroid ? "Android (Chrome / Edge)" : "PC (Chrome / Edge)"}
                  </p>
                </div>
              </div>

              {isAndroid ? (
                <ol className="space-y-2 text-xs text-muted-foreground list-decimal pl-4 leading-relaxed">
                  <li>
                    {language === "en"
                      ? "Tap the 3-dot menu (⋮) in the top-right corner of Chrome."
                      : "Toque no menu de 3 pontos (⋮) no canto superior direito do Chrome."}
                  </li>
                  <li>
                    {language === "en"
                      ? 'Select "Add to Home screen" or "Install app".'
                      : 'Selecione "Adicionar à tela inicial" ou "Instalar aplicativo".'}
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2 text-xs text-muted-foreground list-decimal pl-4 leading-relaxed">
                  <li>
                    {language === "en"
                      ? "Click the install icon in the right side of the address bar."
                      : "Clique no ícone de instalar no canto direito da barra de endereços."}
                  </li>
                  <li>
                    {language === "en"
                      ? 'Or open the browser menu (⋮) → "Cast, save, and share" → "Install Biblia Online".'
                      : 'Ou abra o menu do navegador (⋮) → "Transmitir, salvar e compartilhar" → "Instalar Biblia Online".'}
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowGuide(false);
                  onAction?.();
                }}
                className="mt-5 w-full rounded-xl bg-accent py-2.5 text-xs font-bold text-accent-foreground hover:brightness-110 transition-all cursor-pointer"
              >
                {language === "en" ? "Got it" : "Entendi"}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
