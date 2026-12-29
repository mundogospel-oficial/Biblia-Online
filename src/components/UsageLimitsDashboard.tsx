import React from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  RotateCw,
  Zap,
  Bot,
  Image as ImageIcon,
  Paperclip,
  Palette,
  Info,
  Activity
} from "lucide-react";

export interface UsageStatsData {
  simple: number;
  complex: number;
  image: number;
  create_image?: number;
  imageOldestAt?: string | null;
  createImageOldestAt?: string | null;
  complexOldestAt?: string | null;
  simpleOldestAt?: string | null;
}

export interface UsageLimitsProps {
  usageStats: UsageStatsData;
  dailyFilesUsage: {
    used: number;
    max: number;
    remaining: number;
    isLimitReached: boolean;
    nextRechargeText: string | null;
  };
  onBackToChat: () => void;
  onSelectMode: (modeKey: "simples" | "complexo" | "image" | "create") => void;
  onRefresh: () => Promise<void>;
  isRefreshing: boolean;
  formatUnlockTime: (iso?: string | null, isEn?: boolean) => string;
  isEn?: boolean;
}

interface ModeConfig {
  id: "simple" | "complex" | "image" | "create" | "files";
  name: string;
  icon: React.ElementType;
  used: number;
  max: number;
  remaining: number;
  nextUnlock: string | null;
  description: string;
  actionLabel: string;
  targetModeKey: "simples" | "complexo" | "image" | "create" | null;
}

export const UsageLimitsDashboard: React.FC<UsageLimitsProps> = ({
  usageStats,
  dailyFilesUsage,
  onBackToChat,
  onSelectMode,
  onRefresh,
  isRefreshing,
  formatUnlockTime,
  isEn = false,
}) => {
  const LIMIT_SIMPLE = 7;
  const LIMIT_COMPLEX = 7;
  const LIMIT_IMAGE = 3;
  const LIMIT_CREATE = 3;

  // Cor única elegante para todos os modos
  const UNIFIED_COLOR = "#0ea5e9";

  const modes: ModeConfig[] = [
    {
      id: "simple",
      name: isEn ? "Simple AI" : "IA Simples",
      icon: Zap,
      used: usageStats.simple || 0,
      max: LIMIT_SIMPLE,
      remaining: Math.max(0, LIMIT_SIMPLE - (usageStats.simple || 0)),
      nextUnlock: usageStats.simple >= LIMIT_SIMPLE ? formatUnlockTime(usageStats.simpleOldestAt, isEn) : null,
      description: isEn
        ? "Fast answers for Bible questions, quick verse lookup and practical insights."
        : "Perguntas diretas sobre versículos, dúvidas bíblicas rápidas e explicações práticas e concisas.",
      actionLabel: isEn ? "Use Simple AI" : "Ativar IA Simples",
      targetModeKey: "simples",
    },
    {
      id: "complex",
      name: isEn ? "Complex AI" : "IA Complexa",
      icon: Bot,
      used: usageStats.complex || 0,
      max: LIMIT_COMPLEX,
      remaining: Math.max(0, LIMIT_COMPLEX - (usageStats.complex || 0)),
      nextUnlock: usageStats.complex >= LIMIT_COMPLEX ? formatUnlockTime(usageStats.complexOldestAt, isEn) : null,
      description: isEn
        ? "Advanced theological reasoning, biblical exegesis, Hebrew and Greek analysis and structured studies."
        : "Exegese detalhada, línguas bíblicas em hebraico e grego, teologia sistemática e estudos estruturados.",
      actionLabel: isEn ? "Use Complex AI" : "Ativar IA Complexa",
      targetModeKey: "complexo",
    },
    {
      id: "image",
      name: isEn ? "Image Generation" : "Geração de Imagens",
      icon: ImageIcon,
      used: usageStats.image || 0,
      max: LIMIT_IMAGE,
      remaining: Math.max(0, LIMIT_IMAGE - (usageStats.image || 0)),
      nextUnlock: usageStats.image >= LIMIT_IMAGE ? formatUnlockTime(usageStats.imageOldestAt, isEn) : null,
      description: isEn
        ? "Creation of realistic biblical scenes, sacred paintings and spiritual illustrations in chat."
        : "Criação de passagens bíblicas, pinturas sacras e ilustrações devocionais em alta definição.",
      actionLabel: isEn ? "Generate Image in Chat" : "Gerar Imagem no Chat",
      targetModeKey: "image",
    },
    {
      id: "create",
      name: isEn ? "Creation Mode" : "Modo Criar",
      icon: Palette,
      used: usageStats.create_image || 0,
      max: LIMIT_CREATE,
      remaining: Math.max(0, LIMIT_CREATE - (usageStats.create_image || 0)),
      nextUnlock: (usageStats.create_image || 0) >= LIMIT_CREATE ? formatUnlockTime(usageStats.createImageOldestAt, isEn) : null,
      description: isEn
        ? "Complete art creation studio with custom aspect ratios, biblical styles and upscale."
        : "Estúdio criativo completo de imagens bíblicas com seleção de proporções, estilos artísticos e alta fidelidade.",
      actionLabel: isEn ? "Open Creation Mode" : "Abrir Modo Criar",
      targetModeKey: "create",
    },
    {
      id: "files",
      name: isEn ? "Attachments and Documents" : "Anexos e Arquivos",
      icon: Paperclip,
      used: dailyFilesUsage.used,
      max: dailyFilesUsage.max,
      remaining: dailyFilesUsage.remaining,
      nextUnlock: dailyFilesUsage.isLimitReached ? (dailyFilesUsage.nextRechargeText || "em até 12h") : null,
      description: isEn
        ? "Attach photos of Bible pages, manuscripts, church bulletins or PDFs for direct AI reading."
        : "Envio de fotos de páginas da Bíblia, manuscritos, sermões e documentos para análise e leitura direta pela IA.",
      actionLabel: isEn ? "Return to Chat" : "Voltar ao Chat",
      targetModeKey: null,
    },
  ];

  const totalUsed = modes.reduce((acc, m) => acc + m.used, 0);
  const totalMax = modes.reduce((acc, m) => acc + m.max, 0);
  const overallPercentage = Math.round(((totalMax - totalUsed) / totalMax) * 100);

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full max-w-3xl mx-auto py-2 sm:py-4 select-none animate-in fade-in duration-150">
      {/* Barra de Navegação Superior */}
      <div className="flex shrink-0 items-center justify-between py-2 border-b border-border/40 mb-3">
        <button
          type="button"
          onClick={onBackToChat}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isEn ? "Back to chat" : "Voltar ao chat"}</span>
        </button>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="h-8 w-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer disabled:opacity-60"
          title={isEn ? "Refresh quotas" : "Atualizar cotas"}
          aria-label={isEn ? "Refresh quotas" : "Atualizar cotas"}
        >
          <RotateCw className={`h-4 w-4 ${isRefreshing ? "animate-spin text-sky-400" : ""}`} />
        </button>
      </div>

      {/* Conteúdo com rolagem suave */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-6 pb-28 sm:pb-12 pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {/* Cabeçalho do Dashboard com ícone pequeno sem fundo antes do título */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center gap-3">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              style={{ width: "30px", height: "30px", minWidth: "30px", minHeight: "30px" }}
              className="w-7 h-7 sm:w-[30px] sm:h-[30px] text-foreground shrink-0"
            >
              <circle
                cx="12"
                cy="12"
                r="9.5"
                strokeDasharray="23.8 6"
                transform="rotate(-20 12 12)"
              />
            </svg>
            <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-foreground leading-tight">
              {isEn ? "Usage Limits" : "Limites de Uso"}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {isEn
              ? "Track your usage and availability graphs for each AI mode in real time."
              : "Acompanhe os gráficos de consumo e a disponibilidade de cota de cada modo da inteligência artificial."}
          </p>
        </div>

        {/* Card de Visão Geral com Gráficos de Barra Comparativos */}
        <div className="rounded-2xl sm:rounded-3xl bg-[#0f172a]/80 sm:bg-[#0f172a]/70 border border-white/10 p-4 sm:p-6 space-y-4 shadow-[0_8px_32px_rgba(0,0,0,0.5),0_0_24px_rgba(14,116,224,0.12)] backdrop-blur-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4.5 w-4.5 text-muted-foreground" />
              <h2 className="text-sm sm:text-base font-semibold text-foreground">
                {isEn ? "Overall Capacity by Mode" : "Capacidade Geral por Modo"}
              </h2>
            </div>
            <div className="text-xs text-muted-foreground font-medium">
              <span className="text-foreground font-bold">{overallPercentage}%</span> {isEn ? "total quota free" : "de cota livre no ciclo"}
            </div>
          </div>

          {/* Gráfico Comparativo de Barras em Cor Única */}
          <div className="space-y-3 pt-1">
            {modes.map((mode) => {
              const usedPct = Math.min(100, Math.round((mode.used / mode.max) * 100));
              const isFull = mode.used >= mode.max;
              const Icon = mode.icon;

              return (
                <div key={`bar-${mode.id}`} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: UNIFIED_COLOR }}
                      />
                      <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="font-medium text-foreground truncate">{mode.name}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-muted-foreground">
                        <strong className="text-foreground">{mode.remaining}</strong> de {mode.max} {isEn ? "left" : "restantes"}
                      </span>
                    </div>
                  </div>

                  {/* Barra de Progresso em Cor Única */}
                  <div className="w-full h-2 rounded-full bg-secondary/80 overflow-hidden relative">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${usedPct}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="h-full rounded-full"
                      style={{
                        backgroundColor: UNIFIED_COLOR,
                        opacity: isFull ? 0.9 : 0.8,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card Didático: Como funcionam as cotas de 12 horas */}
        <div className="rounded-2xl sm:rounded-3xl bg-[#0f172a]/80 sm:bg-[#0f172a]/70 border border-white/10 p-4 sm:p-5 space-y-3 shadow-[0_8px_32px_rgba(0,0,0,0.5),0_0_24px_rgba(14,116,224,0.12)] backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <Info className="h-4.5 w-4.5 text-sky-400 shrink-0" />
            <h3 className="text-xs sm:text-sm font-semibold text-foreground">
              {isEn ? "How the rolling 12-hour quota works" : "Como funciona o ciclo rolante de 12 horas"}
            </h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {isEn
              ? "Unlike fixed midnight resets, each question or generated image tracks its own individual 12-hour timer. As soon as 12 hours elapse from a specific interaction, that slot is instantly restored to your balance, ensuring constant availability throughout the day."
              : "Diferente de sistemas tradicionais que resetam apenas à meia-noite, cada pergunta ou arte gerada possui seu próprio temporizador individual de 12 horas. Assim que completam 12 horas desde o envio daquela interação, a cota correspondente é imediatamente liberada de volta para o seu saldo."}
          </p>
        </div>
      </div>
    </div>
  );
};
