import { useState, useRef, useEffect, useCallback, Fragment } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import VerseCard, { themes, type CardFormat } from "@/components/VerseCard";
import { motion, AnimatePresence } from "framer-motion";
import {
  Download, Palette, RectangleVertical, Square, RectangleHorizontal,
  Image, Type, Search, Loader2, Sparkles, Wand2, Eye, Share2, ImageOff, WifiOff,
  Sliders, RefreshCw, Check, BookOpen, Quote, Layers, SlidersHorizontal, SlidersVertical,
  Maximize2, AlignmentLeft, AlignmentCenter, AlignmentRight, AlertCircle, Pipette
} from "lucide-react";
import { HexColorPicker } from "react-colorful";
import html2canvas from "html2canvas-pro";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { downloadBibleImage, shareBibleImage } from "@/lib/downloadUtils";
import { generateCreateModeImage } from "@/services/createModeImageService";
import { APP_WHITE_LOGO_DATA_URL } from "@/assets/appLogoWhite";
import { GENERIC_AI_ERROR_MESSAGE } from "@/lib/errorUtils";
import { LiquidGlassImageGenMatrix } from "@/components/LiquidGlassImageGenMatrix";
import VoiceInputButton from "@/components/VoiceInputButton";
import { bibleBooks, fetchChapter } from "@/lib/bibleData";

const exportFormats = [
  { key: "png", label: "PNG", mime: "image/png" },
  { key: "jpg", label: "JPG", mime: "image/jpeg" },
  { key: "webp", label: "WEBP", mime: "image/webp" },
] as const;

const presetColors = [
  "#0b1320", "#0f172a", "#1e293b", "#0f2942", "#1e1b4b",
  "#022c22", "#311313", "#1f2937", "#111827", "#000000",
  "#ffffff", "#38bdf8", "#0284c7", "#f59e0b", "#10b981",
];

export type QualityKey = "sd" | "hd" | "4k";

const getFontOptions = (isEn: boolean) => [
  { key: "serif", label: "Playfair (Serif)", family: "'Playfair Display', serif", className: "font-serif italic" },
  { key: "cursive", label: isEn ? "Cursive" : "Cursiva", family: "'Dancing Script', cursive", className: "font-cursive" },
  { key: "cinzel", label: isEn ? "Cinzel (Roman)" : "Cinzel (Romana)", family: "'Cinzel', serif", className: "font-cinzel" },
  { key: "cormorant", label: isEn ? "Garamond Serif" : "Elegante Garamond", family: "'Cormorant Garamond', serif", className: "font-cormorant italic" },
  { key: "caveat", label: isEn ? "Handwritten" : "Manuscrita", family: "'Caveat', cursive", className: "font-caveat" },
  { key: "lora", label: isEn ? "Lora (Classic)" : "Lora (Clássica)", family: "'Lora', serif", className: "font-lora" },
  { key: "sans", label: isEn ? "Inter (Modern)" : "Inter (Moderna)", family: "'Inter', sans-serif", className: "font-sans" },
  { key: "montserrat", label: "Montserrat", family: "'Montserrat', sans-serif", className: "font-montserrat" },
  { key: "mono", label: isEn ? "Monospace" : "Monespaçada", family: "'Space Mono', monospace", className: "font-mono" },
];

const getImageStyles = (isEn: boolean) => [
  { 
    label: isEn ? "Serene sunset" : "Pôr do sol sereno", 
    prompt: isEn ? "Calm sunset on the horizon with golden rays and soft light" : "Pôr do sol calmo no horizonte com raios dourados e luz suave" 
  },
  { 
    label: isEn ? "Starry night sky" : "Céu estrelado", 
    prompt: isEn ? "Clean starry night sky with subtle clouds and celestial light" : "Céu noturno estrelado e limpo com nuvens sutis e luz celestial" 
  },
  { 
    label: isEn ? "Dawn mountains" : "Montanhas ao amanhecer", 
    prompt: isEn ? "Majestic misty mountains at dawn with morning golden glow" : "Montanhas majestosas cobertas de névoa ao amanhecer" 
  },
  { 
    label: isEn ? "Blooming garden" : "Jardim florido", 
    prompt: isEn ? "Peaceful garden with wild flowers and gentle morning light" : "Jardim pacífico com flores silvestres e luz da manhã" 
  },
  { 
    label: isEn ? "Blue ocean" : "Oceano azul", 
    prompt: isEn ? "Calm blue ocean on a sunny day with gentle peaceful waves" : "Oceano calmo em dia ensolarado com ondas suaves" 
  },
  { 
    label: isEn ? "Sunlit forest" : "Floresta ensolarada", 
    prompt: isEn ? "Lush forest with sunbeams streaming through the ancient trees" : "Floresta exuberante com raios de sol atravessando as árvores" 
  },
];

const getVerseCategorySuggestions = (isEn: boolean) => isEn ? [
  { topic: "Love and Faith", ref: "1 Corinthians 13:13" },
  { topic: "Peace", ref: "Philippians 4:7" },
  { topic: "Strength", ref: "Isaiah 40:31" },
  { topic: "Protection", ref: "Psalm 91:1" },
  { topic: "Hope", ref: "Jeremiah 29:11" },
  { topic: "Salvation", ref: "John 3:16" },
] : [
  { topic: "Amor e Fé", ref: "1 Coríntios 13:13" },
  { topic: "Paz", ref: "Filipenses 4:7" },
  { topic: "Força", ref: "Isaías 40:31" },
  { topic: "Proteção", ref: "Salmos 91:1" },
  { topic: "Esperança", ref: "Jeremias 29:11" },
  { topic: "Salvação", ref: "João 3:16" },
];

const DEFAULT_PRESET_COLORS = [
  "#0f172a", "#1e293b", "#1e3a5f", "#2d1b69", "#1a1a2e",
  "#0d2137", "#1b4332", "#3c1642", "#0c1821", "#2c003e",
  "#800020", "#1a1a1a", "#003366", "#004d40", "#4a0e4e",
];

const getGradientPresets = (isEn: boolean) => [
  { name: "Aurora", style: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #2d1b69 100%)" },
  { name: isEn ? "Sunset" : "Pôr do Sol", style: "linear-gradient(135deg, #2d120d 0%, #4a1c12 50%, #1a0f2e 100%)" },
  { name: isEn ? "Emerald" : "Esmeralda", style: "linear-gradient(135deg, #051c14 0%, #0d382c 50%, #081a24 100%)" },
  { name: isEn ? "Royal" : "Real", style: "linear-gradient(135deg, #120b2e 0%, #29104d 50%, #120a1f 100%)" },
  { name: isEn ? "Deep Ocean" : "Oceano Profundo", style: "linear-gradient(135deg, #031329 0%, #082d4f 50%, #020b18 100%)" },
  { name: isEn ? "Golden Night" : "Dourado Noturno", style: "linear-gradient(135deg, #1c1508 0%, #382a0d 50%, #0f0d07 100%)" },
];

type ActiveTab = "verse" | "background" | "typography" | "export";

function hexToRgb(hex: string) {
  let c = hex.replace("#", "");
  if (c.length === 3) {
    c = c.split("").map((x) => x + x).join("");
  }
  const num = parseInt(c, 16);
  if (isNaN(num)) return { r: 0, g: 0, b: 0 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number) {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

interface LiquidGlassColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  presetColors?: string[];
  label?: string;
}

function LiquidGlassColorPicker({
  color,
  onChange,
  presetColors = DEFAULT_PRESET_COLORS,
  label = "Cor de Fundo Sólida"
}: LiquidGlassColorPickerProps) {
  const { t, language } = useLanguage();
  const isEn = language === "en";
  const rgb = hexToRgb(color);

  const handleRgbChange = (channel: "r" | "g" | "b", val: number) => {
    const newRgb = { ...rgb, [channel]: Math.max(0, Math.min(255, val)) };
    onChange(rgbToHex(newRgb.r, newRgb.g, newRgb.b));
  };

  const handleEyeDropper = async () => {
    if ("EyeDropper" in window) {
      try {
        // @ts-ignore
        const eyeDropper = new window.EyeDropper();
        const result = await eyeDropper.open();
        if (result?.sRGBHex) {
          onChange(result.sRGBHex);
        }
      } catch (e) {
        // user canceled
      }
    }
  };

  return (
    <div 
      style={{
        background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
      }}
      className="liquid-glass-card rounded-3xl p-5 border border-white/10 backdrop-blur-2xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] space-y-3.5 relative overflow-hidden"
    >
      {/* Specular glass reflection bar */}
      <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-sky-400/15 via-blue-400/5 to-transparent pointer-events-none rounded-t-2xl" />

      {/* Header */}
      <div className="flex items-center justify-between relative z-10">
        <span className="text-xs font-bold text-foreground flex items-center gap-1.5 tracking-tight">
          <Sparkles className="h-3.5 w-3.5 text-accent animate-pulse" />
          {label}
        </span>

        <div className="flex items-center gap-2">
          {"EyeDropper" in window && (
            <button
              type="button"
              onClick={handleEyeDropper}
              title={t("create_pipette")}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary/80 border border-border/60 text-foreground text-[11px] font-semibold hover:bg-secondary transition-all shadow-inner active:scale-95 cursor-pointer"
            >
              <Pipette className="h-3.5 w-3.5 text-sky-400" />
              <span>{t("create_pipette")}</span>
            </button>
          )}

          {/* Color preview badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary/80 border border-border/60 shadow-inner">
            <div
              className="h-3.5 w-3.5 rounded-full border border-white/50 shadow-sm"
              style={{ backgroundColor: color }}
            />
            <span className="text-xs font-mono font-bold text-foreground uppercase">{color}</span>
          </div>
        </div>
      </div>

      {/* Full-Width Canvas Picker Square */}
      <div className="liquid-color-picker relative rounded-xl p-1 bg-secondary/30 border border-border/60 shadow-inner">
        <HexColorPicker color={color} onChange={onChange} />
      </div>

      {/* RGB + HEX Inputs */}
      <div className="grid grid-cols-4 gap-2 pt-0.5 relative z-10">
        <div className="flex flex-col items-center p-2 rounded-2xl bg-[#0d1b2a]/80 border border-white/10 shadow-inner backdrop-blur-md focus-within:ring-2 focus-within:ring-sky-400/40 focus-within:border-sky-400/50 transition-all">
          <span className="text-[9px] font-mono font-bold text-sky-400 uppercase tracking-wider mb-0.5">HEX</span>
          <input
            type="text"
            maxLength={7}
            value={color}
            onChange={(e) => {
              let val = e.target.value;
              if (val.length > 0 && !val.startsWith("#")) {
                val = "#" + val.replace(/#/g, "");
              }
              if (val.length <= 7) onChange(val);
            }}
            className="w-full text-center bg-transparent border-0 outline-none text-xs sm:text-sm font-mono font-bold text-foreground p-0 uppercase"
          />
        </div>

        <div className="flex flex-col items-center p-2 rounded-2xl bg-[#0d1b2a]/80 border border-white/10 shadow-inner backdrop-blur-md focus-within:ring-2 focus-within:ring-sky-400/40 focus-within:border-sky-400/50 transition-all">
          <span className="text-[9px] font-mono font-bold text-red-400 uppercase tracking-wider mb-0.5">R</span>
          <input
            type="number"
            min={0}
            max={255}
            value={rgb.r}
            onChange={(e) => handleRgbChange("r", Number(e.target.value))}
            className="w-full text-center bg-transparent border-0 outline-none text-xs sm:text-sm font-mono font-bold text-foreground p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
        </div>

        <div className="flex flex-col items-center p-2 rounded-2xl bg-[#0d1b2a]/80 border border-white/10 shadow-inner backdrop-blur-md focus-within:ring-2 focus-within:ring-sky-400/40 focus-within:border-sky-400/50 transition-all">
          <span className="text-[9px] font-mono font-bold text-emerald-400 uppercase tracking-wider mb-0.5">G</span>
          <input
            type="number"
            min={0}
            max={255}
            value={rgb.g}
            onChange={(e) => handleRgbChange("g", Number(e.target.value))}
            className="w-full text-center bg-transparent border-0 outline-none text-xs sm:text-sm font-mono font-bold text-foreground p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
        </div>

        <div className="flex flex-col items-center p-2 rounded-2xl bg-[#0d1b2a]/80 border border-white/10 shadow-inner backdrop-blur-md focus-within:ring-2 focus-within:ring-sky-400/40 focus-within:border-sky-400/50 transition-all">
          <span className="text-[9px] font-mono font-bold text-sky-400 uppercase tracking-wider mb-0.5">B</span>
          <input
            type="number"
            min={0}
            max={255}
            value={rgb.b}
            onChange={(e) => handleRgbChange("b", Number(e.target.value))}
            className="w-full text-center bg-transparent border-0 outline-none text-xs sm:text-sm font-mono font-bold text-foreground p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
        </div>
      </div>

      {/* Preset Swatches */}
      {presetColors && presetColors.length > 0 && (
        <div className="pt-2 border-t border-border/60 space-y-1.5 relative z-10">
          <span className="text-[10px] font-semibold text-muted-foreground block">{t("create_color_palette")}</span>
          <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5">
            {presetColors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange(c)}
                className={`h-7 rounded-lg border transition-all relative flex items-center justify-center ${
                  color.toLowerCase() === c.toLowerCase()
                    ? "border-sky-400 ring-2 ring-sky-400/60 scale-105 shadow-[0_0_12px_rgba(56,189,248,0.6)] z-10"
                    : "border-border/60 hover:border-sky-400/50 hover:scale-100"
                }`}
                style={{ backgroundColor: c }}
              >
                {color.toLowerCase() === c.toLowerCase() && (
                  <Check className={`h-3 w-3 ${c.toLowerCase() === "#ffffff" ? "text-black" : "text-white"} drop-shadow-md`} />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface SimpleTextColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  label?: string;
}

const TEXT_PRESET_COLORS = [
  "#ffffff", // Branco Puro
  "#fef3c7", // Marfim / Creme Dourado
  "#f59e0b", // Dourado Nobre
  "#38bdf8", // Azul Celestial
  "#f472b6", // Rosa Rosé
  "#34d399", // Verde Esmeralda
  "#cbd5e1", // Prata Prateado
  "#000000", // Preto Obsidiana
];

function SimpleTextColorPicker({
  color,
  onChange,
  label = "Cor do Texto (Sobre a Foto)"
}: SimpleTextColorPickerProps) {
  return (
    <div className="space-y-2.5 pt-1">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          {label}
        </span>
      </div>

      {/* 8 Clean Swatches Grid */}
      <div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {TEXT_PRESET_COLORS.map((c) => {
            const isSelected = color.toLowerCase() === c.toLowerCase();
            const isDark = c.toLowerCase() === "#000000" || c.toLowerCase() === "#1e293b";
            return (
              <button
                key={c}
                type="button"
                onClick={() => onChange(c)}
                className={`h-11 rounded-2xl border transition-all relative flex items-center justify-center cursor-pointer ${
                  isSelected
                    ? "border-sky-400 ring-2 ring-sky-400/60 scale-105 shadow-[0_0_12px_rgba(56,189,248,0.6)] z-10"
                    : "border-white/20 hover:border-sky-400/50 hover:scale-[1.02]"
                }`}
                style={{ backgroundColor: c }}
              >
                {isSelected && (
                  <Check className={`h-4 w-4 ${isDark ? "text-white" : "text-slate-900"} drop-shadow-md font-bold`} />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const getAIProcesses = (isEn: boolean) => isEn ? [
  { text: "Interpreting scripture passage and theme...", targetProgress: 25 },
  { text: "Designing 8K photorealistic composition...", targetProgress: 50 },
  { text: "Balancing heavenly lighting and rays...", targetProgress: 75 },
  { text: "Refining colors, textures and details...", targetProgress: 90 },
  { text: "Finalizing artwork in high resolution...", targetProgress: 98 },
] : [
  { text: "Interpretando a passagem e tema bíblico...", targetProgress: 25 },
  { text: "Projetando composição fotorrealista em 8K...", targetProgress: 50 },
  { text: "Ajustando feixes de luz e iluminação...", targetProgress: 75 },
  { text: "Refinando detalhes, cores e texturas...", targetProgress: 90 },
  { text: "Finalizando a obra de arte...", targetProgress: 98 },
];

const AIImagePreviewLoadingOverlay = () => {
  const { language, t } = useLanguage();
  const isEn = language === "en";
  const processes = getAIProcesses(isEn);
  const [stepIndex, setStepIndex] = useState(0);
  const [progress, setProgress] = useState(15);

  useEffect(() => {
    const stepInterval = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % processes.length);
    }, 2800);

    return () => clearInterval(stepInterval);
  }, [processes.length]);

  useEffect(() => {
    const target = processes[stepIndex].targetProgress;
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev < target) return Math.min(target, prev + 1);
        if (prev > target && stepIndex === 0) return 15;
        return prev;
      });
    }, 40);

    return () => clearInterval(progressInterval);
  }, [stepIndex, processes]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 text-center overflow-hidden bg-black/80 backdrop-blur-md rounded-2xl"
    >
      <div className="relative z-10 flex flex-col items-center max-w-xs sm:max-w-sm w-full space-y-4">
        
        {/* Ícone de Gerando */}
        <div className="relative flex items-center justify-center my-1">
          {/* Anel giratório externo */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
            className="absolute -inset-3 rounded-full border-2 border-dashed border-sky-400/60"
          />
          
          {/* Brilho de fundo suave */}
          <div className="absolute inset-0 rounded-full bg-sky-500/20 blur-md animate-pulse" />

          {/* Container do ícone */}
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-black/60 border border-white/20 shadow-xl text-sky-400">
            <Wand2 className="h-7 w-7 animate-pulse text-sky-400 drop-shadow-[0_0_12px_rgba(56,189,248,0.9)]" />
          </div>
        </div>

        {/* Título de Geração */}
        <div className="flex items-center justify-center gap-2">
          <span className="font-semibold text-sm sm:text-base text-white tracking-tight">
            {t("create_generating_title")}
          </span>
          <Sparkles className="h-4 w-4 text-sky-400 animate-spin" style={{ animationDuration: '3s' }} />
        </div>

        {/* Barra de Carregamento */}
        <div className="w-full space-y-1.5 px-2">
          <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden p-0.5 border border-white/15 relative">
            <motion.div
              className="h-full bg-gradient-to-r from-sky-500 via-blue-500 to-cyan-400 rounded-full shadow-[0_0_12px_rgba(56,189,248,0.8)]"
              style={{ width: `${progress}%` }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </div>
          <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
            <span>{t("create_generating_processing")}</span>
            <span className="font-bold text-sky-300">{progress}%</span>
          </div>
        </div>

        {/* Processos Escritos em Baixo */}
        <div className="h-8 relative overflow-hidden w-full flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.span
              key={stepIndex}
              initial={{ opacity: 0, y: 6, filter: "blur(2px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -6, filter: "blur(2px)" }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="text-xs text-slate-300 font-medium text-center truncate block px-2 tracking-wide"
            >
              {processes[stepIndex].text}
            </motion.span>
          </AnimatePresence>
        </div>

      </div>
    </motion.div>
  );
};

const CreatePage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialRef = searchParams.get("ref") || "";
  const initialText = searchParams.get("text") || "";
  const { toast } = useToast();
  const { user: authUser } = useAuth();
  const { t, language } = useLanguage();
  const isEn = language === "en";

  const formats: { key: CardFormat; label: string; dim: string; resolution: string; ratio: string; icon: React.ReactNode }[] = [
    { key: "square", label: t("create_format_square"), dim: "1024 × 1024 (1:1)", resolution: "1024 × 1024", ratio: "1:1", icon: <Square className="h-4 w-4" /> },
    { key: "story", label: t("create_format_story"), dim: "768 × 1024 (3:4)", resolution: "768 × 1024", ratio: "3:4", icon: <RectangleVertical className="h-4 w-4" /> },
    { key: "landscape", label: t("create_format_landscape"), dim: "1024 × 768 (4:3)", resolution: "1024 × 768", ratio: "4:3", icon: <RectangleHorizontal className="h-4 w-4" /> },
  ];

  const qualityOptions = [
    { key: "sd" as const, label: t("create_quality_sd"), desc: t("create_quality_sd_desc"), scale: 1.5, badge: "720p SD" },
    { key: "hd" as const, label: t("create_quality_hd"), desc: t("create_quality_hd_desc"), scale: 3, badge: "1080p Full HD" },
    { key: "4k" as const, label: t("create_quality_4k"), desc: t("create_quality_4k_desc"), scale: 5, badge: "4K Ultra HD" },
  ] as const;

  const fontOptions = getFontOptions(isEn);
  const imageStyles = getImageStyles(isEn);
  const verseCategorySuggestions = getVerseCategorySuggestions(isEn);
  const gradientPresets = getGradientPresets(isEn);

  const [activeTab, setActiveTab] = useState<ActiveTab>("verse");
  const [verseText, setVerseText] = useState(initialText || "");
  const [reference, setReference] = useState(initialRef || "");

  const [activeTheme, setActiveTheme] = useState(0);
  const [activeFormat, setActiveFormat] = useState<CardFormat>("square");
  const [exportFormat, setExportFormat] = useState<(typeof exportFormats)[number]>(exportFormats[0]);
  const [exportQuality, setExportQuality] = useState<QualityKey>("hd");
  const [activeFont, setActiveFont] = useState("serif");
  const [fontSize, setFontSize] = useState(24);
  const [textColor, setTextColor] = useState("#ffffff");
  const [overlayOpacity, setOverlayOpacity] = useState(50); // % opacity for image dark overlay

  const [bgType, setBgType] = useState<"theme" | "custom_color" | "gradient" | "ai">("custom_color");
  const [customColor, setCustomColor] = useState("#111827");
  const [selectedGradient, setSelectedGradient] = useState(gradientPresets[0].style);

  const cardContainerRef = useRef<HTMLDivElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);

  const [aiImageUrl, setAiImageUrl] = useState("");
  const [aiImageLoading, setAiImageLoading] = useState(false);
  const [aiImageError, setAiImageError] = useState(false);
  const [selectedStyleIndex, setSelectedStyleIndex] = useState(0);
  const [customAiPrompt, setCustomAiPrompt] = useState("");
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleSearchVerse = async (q?: string) => {
    const query = q || searchQuery;
    if (!query.trim()) return;
    setSearchLoading(true);
    try {
      let foundText = "";
      let foundRef = "";

      // Busca direta exclusivamente na Bíblia Livre local (sem fallback externo)
      const match = query.trim().match(/^([1-3]?\s?[A-Za-zÀ-ÿ]+)\s+(\d+)(?::(\d+)(?:-(\d+))?)?/);
      if (match) {
        const bookInput = match[1].trim().toLowerCase();
        const chapterNum = parseInt(match[2], 10);
        const verseNum = match[3] ? parseInt(match[3], 10) : null;
        const verseEnd = match[4] ? parseInt(match[4], 10) : null;

        const book = bibleBooks.find(b => 
          b.name.toLowerCase() === bookInput || 
          (b.nameEn && b.nameEn.toLowerCase() === bookInput) ||
          b.abbrev.toLowerCase() === bookInput ||
          b.name.toLowerCase().startsWith(bookInput) ||
          (b.nameEn && b.nameEn.toLowerCase().startsWith(bookInput))
        );

        if (book) {
          const chapData = await fetchChapter(book.abbrev, chapterNum, 'blivre');
          if (verseNum && verseEnd && verseEnd >= verseNum) {
            const range = chapData.verses.filter(item => item.verse >= verseNum && item.verse <= verseEnd);
            if (range.length) {
              foundText = range.map(item => item.text).join(' ');
              foundRef = `${book.name} ${chapterNum}:${verseNum}-${verseEnd}`;
            }
          } else if (verseNum) {
            const v = chapData.verses.find(item => item.verse === verseNum);
            if (v) {
              foundText = v.text;
              foundRef = `${book.name} ${chapterNum}:${verseNum}`;
            }
          } else if (chapData.text) {
            foundText = chapData.text;
            foundRef = `${book.name} ${chapterNum}`;
          }
        }
      }

      if (foundText) {
        setVerseText(foundText);
        setReference(foundRef || query);
      } else {
        toast({ title: "Versículo não encontrado", description: "Verifique o nome do livro e capítulo (ex: João 3:16)", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao buscar versículo", description: "Verifique sua conexão ou tente buscar por referência como 'João 3:16'", variant: "destructive" });
    } finally {
      setSearchLoading(false);
    }
  };

  // Daily AI image usage limit
  const [createImageCount, setCreateImageCount] = useState(0);
  const CREATE_IMAGE_LIMIT = 3;

  const checkCreateUsage = useCallback(async (): Promise<number> => {
    try {
      let targetUserId = authUser?.sub;
      if (!targetUserId) {
        const { data: { session } } = await supabase.auth.getSession();
        targetUserId = session?.user?.id;
      }
      if (!targetUserId) {
        const { data: { user } } = await supabase.auth.getUser();
        targetUserId = user?.id;
      }
      if (!targetUserId) return 0;

      const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();

      const { count, error } = await supabase
        .from('user_ai_usage')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', targetUserId)
        .eq('tipo_uso', 'create_image')
        .gte('created_at', twelveHoursAgo);

      if (!error && count !== null) {
        setCreateImageCount(count);
        return count;
      }
      return 0;
    } catch (err) {
      console.error("Erro ao verificar cota no Criar:", err);
      return 0;
    }
  }, [authUser]);

  useEffect(() => {
    checkCreateUsage();
  }, [checkCreateUsage]);

  const createImageLimitReached = createImageCount >= CREATE_IMAGE_LIMIT;

  const handleGenerateAIImage = async () => {
    if (!verseText) { toast({ title: "Adicione um versículo primeiro", variant: "destructive" }); return; }
    if (!authUser) { toast({ title: "Faça login para gerar imagens com IA" }); return; }
    
    // Atualiza cota antes da validação obtendo a cota real direto da consulta
    const freshCount = await checkCreateUsage();

    if (freshCount >= CREATE_IMAGE_LIMIT) { 
      toast({ 
        title: "Limite diário atingido", 
        description: `Você atingiu o limite de ${CREATE_IMAGE_LIMIT} imagens por dia no Modo Criar. Sua cota recarrega em 12 horas.`, 
        variant: "destructive" 
      }); 
      return; 
    }
    
    setAiImageLoading(true);
    setAiImageError(false);
    setBgType("ai");

    try {
      const selectedStyle = imageStyles[selectedStyleIndex];
      const styleName = selectedStyle?.label || "Cinematográfico";
      const styleDetails = selectedStyle?.prompt || "fotografia cinematográfica épica";
      const refInfo = reference ? ` (${reference})` : '';

      let fullPrompt = "";
      if (customAiPrompt.trim()) {
        fullPrompt = `[Estilo: ${styleName}] Paisagem bíblica sagrada inspirada no versículo: "${verseText}"${refInfo}. Detalhes do cenário: ${customAiPrompt.trim()}. REGRA OBRIGATÓRIA DO MODO CRIAR: Proibido humanos, pessoas ou estátuas (incluindo estátuas gregas, romanas ou esculturas de pedra/mármore). Apenas paisagem natural sagrada deserta.`;
      } else {
        fullPrompt = `[Estilo: ${styleName}] Paisagem bíblica sagrada inspirada no versículo: "${verseText}"${refInfo}. Cenário natural bíblico com iluminação celestial e beleza divina. REGRA OBRIGATÓRIA DO MODO CRIAR: Proibido humanos, pessoas ou estátuas (incluindo estátuas gregas, romanas ou esculturas de pedra/mármore). Apenas paisagem natural sagrada deserta.`;
      }

      const imageUrl = await generateCreateModeImage(fullPrompt, {
        aspectRatio: activeFormat,
        returnRawUrl: true,
        isComplex: true
      });

      if (imageUrl) {
        setAiImageUrl(imageUrl);
        await checkCreateUsage();
        return;
      }
      
      throw new Error("O modelo não retornou uma imagem. Tente novamente.");
    } catch (e: any) {
      if (e?.isBlocked) {
        toast({
          title: "Conteúdo Bloqueado",
          description: "A descrição fornecida contém termos fora das diretrizes visuais.",
          variant: "destructive"
        });
      } else {
        toast({ title: GENERIC_AI_ERROR_MESSAGE, variant: "destructive" });
      }
    } finally {
      await checkCreateUsage();
      setAiImageLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!cardContainerRef.current) return;
    const activeQualityObj = qualityOptions.find(q => q.key === exportQuality) || qualityOptions[1];

    try {
      const el = cardContainerRef.current;

      const canvas = await html2canvas(el, {
        scale: activeQualityObj.scale,
        useCORS: true,
        allowTaint: false,
        backgroundColor: null,
        logging: false,
        imageTimeout: 15000,
        scrollX: 0,
        scrollY: 0,
        onclone: (_clonedDoc, clonedEl) => {
          // Garante que a arte salva venha com bordas quadradas padrão (sem cantos arredondados ou cortados)
          clonedEl.style.borderRadius = "0px";
          clonedEl.style.border = "none";
          clonedEl.style.boxShadow = "none";
          clonedEl.classList.remove("rounded-2xl", "rounded-xl", "rounded-lg", "rounded-3xl", "border");

          const allElements = clonedEl.querySelectorAll("*");
          allElements.forEach((node) => {
            const htmlNode = node as HTMLElement;
            if (htmlNode.style) {
              if (
                htmlNode.classList?.contains("rounded-2xl") ||
                htmlNode.classList?.contains("rounded-xl") ||
                htmlNode.classList?.contains("rounded-lg") ||
                htmlNode.classList?.contains("rounded-3xl")
              ) {
                htmlNode.style.borderRadius = "0px";
              }
              if (htmlNode.classList?.contains("shadow-2xl") || htmlNode.classList?.contains("shadow-verse") || htmlNode.classList?.contains("shadow-lg")) {
                htmlNode.style.boxShadow = "none";
              }
              if (htmlNode.classList?.contains("border") || htmlNode.classList?.contains("border-border/40")) {
                htmlNode.style.border = "none";
              }
            }
          });
        }
      });

      const dataUrl = canvas.toDataURL(exportFormat.mime, 0.98);
      await downloadBibleImage(dataUrl, "Biblia-Online-Arte");
    } catch (err) {
      console.error("Erro ao gerar imagem:", err);
      toast({ title: "Erro ao baixar imagem", description: "Ocorreu um problema ao processar os elementos visuais.", variant: "destructive" });
    }
  };

  const handleShareImage = async () => {
    if (!cardContainerRef.current) return;
    const activeQualityObj = qualityOptions.find(q => q.key === exportQuality) || qualityOptions[1];

    try {
      const el = cardContainerRef.current;

      const canvas = await html2canvas(el, {
        scale: activeQualityObj.scale, 
        useCORS: true, 
        allowTaint: false, 
        backgroundColor: null, 
        logging: false,
        imageTimeout: 15000,
        scrollX: 0,
        scrollY: 0,
        onclone: (_clonedDoc, clonedEl) => {
          // Garante que a arte compartilhada venha com bordas quadradas padrão (sem cantos arredondados ou cortados)
          clonedEl.style.borderRadius = "0px";
          clonedEl.style.border = "none";
          clonedEl.style.boxShadow = "none";
          clonedEl.classList.remove("rounded-2xl", "rounded-xl", "rounded-lg", "rounded-3xl", "border");

          const allElements = clonedEl.querySelectorAll("*");
          allElements.forEach((node) => {
            const htmlNode = node as HTMLElement;
            if (htmlNode.style) {
              if (
                htmlNode.classList?.contains("rounded-2xl") ||
                htmlNode.classList?.contains("rounded-xl") ||
                htmlNode.classList?.contains("rounded-lg") ||
                htmlNode.classList?.contains("rounded-3xl")
              ) {
                htmlNode.style.borderRadius = "0px";
              }
              if (htmlNode.classList?.contains("shadow-2xl") || htmlNode.classList?.contains("shadow-verse") || htmlNode.classList?.contains("shadow-lg")) {
                htmlNode.style.boxShadow = "none";
              }
              if (htmlNode.classList?.contains("border") || htmlNode.classList?.contains("border-border/40")) {
                htmlNode.style.border = "none";
              }
            }
          });
        }
      });

      const dataUrl = canvas.toDataURL("image/png", 0.98);
      await shareBibleImage(dataUrl, "Biblia-Online-Arte");
    } catch (err) {
      console.error("Share error:", err);
      toast({ title: "Erro ao processar imagem", description: "Houve um problema ao preparar a imagem.", variant: "destructive" });
    }
  };

  const currentTheme = themes[activeTheme];
  const selectedFont = fontOptions.find(f => f.key === activeFont);

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-8 relative select-none">
      <Header />

      {/* Efeito de iluminação sutil de fundo idêntico ao da tela de Conta e IA */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0">
        <div 
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[130vw] max-w-[1000px] h-[580px] rounded-full opacity-60 pointer-events-none"
          style={{
            background: "radial-gradient(ellipse 68% 52% at 50% 50%, rgba(14, 116, 224, 0.28) 0%, rgba(2, 132, 199, 0.14) 38%, rgba(2, 132, 199, 0.04) 60%, transparent 76%)",
          }}
        />
      </div>

      {/* Main Container */}
      <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-5 max-w-6xl space-y-4 sm:space-y-6 relative z-10">
        
        {/* Header Banner */}
        <div 
          style={{
            background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
          }}
          className="liquid-glass-card rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-white/10 backdrop-blur-2xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4"
        >
          <div>
            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-accent text-xs font-semibold mb-2">
              <Sparkles className="h-3.5 w-3.5 text-accent shrink-0" />
              <span>{t("create_studio_badge")}</span>
            </div>
            <h1 className="font-serif text-lg sm:text-2xl font-bold text-foreground">{t("create_title")}</h1>
            <p className="hidden sm:block text-sm text-muted-foreground mt-0.5">
              {t("create_subtitle")}
            </p>
          </div>
        </div>

        {/* Main Grid Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">

          {/* Left Column: Control Panel */}
          <div className="lg:col-span-5 space-y-3.5 sm:space-y-4">
            
            {/* Tab Navigation Pill Track */}
            <div 
              style={{
                background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
              }}
              className="grid grid-cols-4 gap-1 sm:gap-1.5 p-1.5 rounded-2xl liquid-glass-card border border-white/10 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),inset_0_1px_1.5px_0_rgba(255,255,255,0.2)] sm:backdrop-blur-2xl relative select-none"
            >
              {[
                { id: "verse", label: t("create_tab_verse"), icon: Quote },
                { id: "background", label: t("create_tab_bg"), icon: Palette },
                { id: "typography", label: t("create_tab_text"), icon: Type },
                { id: "export", label: t("create_tab_format"), icon: Image },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setActiveTab(tab.id as ActiveTab)}
                    className={`relative min-w-0 flex flex-col items-center justify-center py-2.5 px-1 rounded-xl text-[10px] sm:text-[11px] font-semibold transition-colors duration-150 select-none cursor-pointer z-10 ${
                      isActive
                        ? "text-primary-foreground font-bold"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeCreateTabMainPill"
                        className="absolute inset-0 rounded-xl bg-primary -z-10 shadow-md shadow-primary/25 border border-primary/40 [box-shadow:inset_0_1px_1px_0_rgba(255,255,255,0.3),0_4px_12px_rgba(30,136,229,0.3)]"
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                    <Icon className="h-4 w-4 mb-0.5 shrink-0" />
                    <span className="w-full truncate text-center px-0.5">{tab.label}</span>
                  </motion.button>
                );
              })}
            </div>

            {/* Fixed Height Tab Content Panel Area */}
            <div className="lg:min-h-[460px] space-y-3.5 sm:space-y-4">
            {/* Tab 1: Verse Content e Search */}
            {activeTab === "verse" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3.5 sm:space-y-4">
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
                  }}
                  className="liquid-glass-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-white/10 backdrop-blur-2xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Search className="h-3.5 w-3.5 text-accent" />
                      {t("create_search_passage")}
                    </label>
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        value={searchQuery}
                        maxLength={15}
                        onChange={(e) => setSearchQuery(e.target.value.slice(0, 15))}
                        placeholder={!isOnline ? t("create_search_placeholder_offline") : (isEn ? "Ex: Philippians 4:13" : "Ex: Filipenses 4:13")}
                        onKeyDown={(e) => e.key === "Enter" && isOnline && handleSearchVerse()}
                        disabled={!isOnline}
                        className="w-full rounded-2xl border border-white/10 bg-[#0d1b2a]/80 pl-4 pr-10 py-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-sky-400/40 focus:border-sky-400/50 shadow-inner transition-all disabled:opacity-50"
                      />
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
                        <VoiceInputButton
                          onTranscript={(transcript) => {
                            const trimmed = transcript.slice(0, 15);
                            setSearchQuery(trimmed);
                            if (isOnline) handleSearchVerse(trimmed);
                          }}
                          disabled={!isOnline}
                          size="xs"
                          title={isEn ? "Speak Bible passage" : "Falar passagem bíblica"}
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => { if (isOnline) handleSearchVerse(); }}
                      disabled={searchLoading || !isOnline}
                      className="rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-sky-500/20 active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center shrink-0 cursor-pointer border border-sky-400/30"
                    >
                      {searchLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("create_search_btn")}
                    </button>
                  </div>

                  <div>
                    <span className="text-[10px] font-medium text-muted-foreground/80 block mb-1.5 px-0.5">{t("create_quick_suggestions")}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {verseCategorySuggestions.map((item) => (
                        <button
                          key={item.ref}
                          type="button"
                          onClick={() => { setSearchQuery(item.ref); handleSearchVerse(item.ref); }}
                          className="rounded-full bg-[#0d1b2a]/60 hover:bg-sky-500/20 hover:text-sky-300 border border-white/10 px-3 py-1 text-[11px] font-medium text-muted-foreground/90 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                        >
                          {item.topic} ({item.ref})
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Direct Text Customization Area */}
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
                  }}
                  className="liquid-glass-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-white/10 backdrop-blur-2xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] space-y-3.5"
                >
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Quote className="h-3.5 w-3.5 text-accent" />
                    {t("create_edit_manual")}
                  </span>

                  <div>
                    <div className="flex justify-between items-center mb-1 px-0.5">
                      <label className="text-[10px] text-muted-foreground/80 font-medium">{t("create_verse_text_label")}</label>
                    </div>
                    <div className="relative">
                      <textarea
                        rows={4}
                        maxLength={1000}
                        value={verseText}
                        onChange={(e) => setVerseText(e.target.value.slice(0, 1000))}
                        placeholder={t("create_text_placeholder")}
                        className="w-full rounded-2xl border border-white/10 bg-[#0d1b2a]/80 p-3.5 pr-9 text-xs sm:text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-sky-400/40 focus:border-sky-400/50 resize-none shadow-inner custom-scrollbar transition-all"
                      />
                      <div className="absolute right-2.5 top-3">
                        <VoiceInputButton
                          onTranscript={(transcript) => {
                            setVerseText((prev) => {
                              const next = prev ? `${prev.trim()} ${transcript}` : transcript;
                              return next.slice(0, 1000);
                            });
                          }}
                          size="xs"
                          title={isEn ? "Dictate verse text" : "Ditar texto do versículo"}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-muted-foreground/80 font-medium block mb-1 px-0.5">{t("create_ref_label")}</label>
                    <input
                      type="text"
                      maxLength={100}
                      value={reference}
                      onChange={(e) => setReference(e.target.value.slice(0, 100))}
                      placeholder={isEn ? "Ex: Psalm 23:1" : "Ex: Salmos 23:1"}
                      className="w-full rounded-2xl border border-white/10 bg-[#0d1b2a]/80 px-3.5 py-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-sky-400/40 focus:border-sky-400/50 shadow-inner transition-all"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Tab 2: Backgrounds e Themes */}
            {activeTab === "background" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                
                {/* Background Mode Selector */}
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
                  }}
                  className="flex items-center overflow-x-auto scroll-smooth themed-scrollbar visible-scrollbar gap-1.5 p-1.5 rounded-2xl liquid-glass-card border border-white/10 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),inset_0_1px_1.5px_0_rgba(255,255,255,0.2)] backdrop-blur-2xl relative select-none"
                >
                  {[
                    { id: "theme", label: t("create_bg_themes"), icon: Layers },
                    { id: "gradient", label: t("create_bg_gradient"), icon: Palette },
                    { id: "custom_color", label: t("create_bg_solid"), icon: SlidersHorizontal },
                    { id: "ai", label: t("create_bg_ai"), icon: Wand2 },
                  ].map((mode) => {
                    const Icon = mode.icon;
                    const isActive = bgType === mode.id;
                    return (
                      <motion.button
                        key={mode.id}
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setBgType(mode.id as any)}
                        className={`relative flex-1 min-w-[80px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition-colors duration-150 shrink-0 z-10 ${
                          isActive
                            ? "text-white font-bold shadow-sm"
                            : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                        }`}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="activeSubTabBgPill"
                            className="absolute inset-0 rounded-xl bg-white/10 border border-white/20 shadow-sm -z-10"
                            transition={{ type: "spring", stiffness: 400, damping: 30 }}
                          />
                        )}
                        <Icon className={`h-3.5 w-3.5 ${isActive ? "text-sky-400" : "text-muted-foreground"}`} />
                        <span>{mode.label}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Sub-panel 1: Preset Themes */}
                {bgType === "theme" && (
                  <div 
                    style={{
                      background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
                    }}
                    className="liquid-glass-card rounded-3xl p-5 border border-white/10 backdrop-blur-2xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)]"
                  >
                    <span className="text-xs font-semibold text-foreground block mb-3.5">{t("create_preset_themes")}</span>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                      {themes.map((themeItem, idx) => {
                        const isSelected = idx === activeTheme;
                        return (
                          <button
                            key={themeItem.name}
                            type="button"
                            onClick={() => setActiveTheme(idx)}
                            className={`group relative flex flex-col items-center gap-2 p-2.5 rounded-2xl border transition-all duration-200 cursor-pointer select-none ${
                              isSelected
                                ? "border-sky-400 bg-sky-500/15 text-white shadow-[0_6px_20px_rgba(56,189,248,0.18)] ring-1 ring-sky-400/40"
                                : "border-white/10 bg-white/[0.03] text-muted-foreground hover:bg-white/[0.07] hover:border-white/20 hover:text-foreground"
                            }`}
                          >
                            {/* Mini Card Preview */}
                            <div
                              className={`relative w-full h-11 rounded-xl ${themeItem.bg} ${themeItem.text} border border-white/15 overflow-hidden flex flex-col items-center justify-center gap-1 px-2 shadow-inner transition-transform duration-200 group-hover:scale-[1.03]`}
                            >
                              <div className={`h-1 w-6 rounded-full ${themeItem.accent} opacity-90`} />
                              <div className="h-[3px] w-9 rounded-full bg-current opacity-55" />
                              <div className="h-[3px] w-6 rounded-full bg-current opacity-30" />
                            </div>

                            <span className={`text-[11px] truncate w-full text-center tracking-tight ${
                              isSelected ? "font-semibold text-sky-200" : "font-medium"
                            }`}>
                              {themeItem.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Sub-panel 2: Gradient Presets */}
                {bgType === "gradient" && (
                  <div 
                    style={{
                      background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
                    }}
                    className="liquid-glass-card rounded-3xl p-5 border border-white/10 backdrop-blur-2xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] space-y-3"
                  >
                    <span className="text-xs font-semibold text-foreground block mb-3.5">{t("create_elegant_gradients")}</span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {gradientPresets.map((g) => {
                        const isSelected = selectedGradient === g.style;
                        return (
                          <button
                            key={g.name}
                            type="button"
                            onClick={() => setSelectedGradient(g.style)}
                            className={`group relative flex flex-col items-center gap-2 p-2.5 rounded-2xl border transition-all duration-200 cursor-pointer select-none ${
                              isSelected
                                ? "border-sky-400 bg-sky-500/15 text-white shadow-[0_6px_20px_rgba(56,189,248,0.18)] ring-1 ring-sky-400/40"
                                : "border-white/10 bg-white/[0.03] text-muted-foreground hover:bg-white/[0.07] hover:border-white/20 hover:text-foreground"
                            }`}
                          >
                            {/* Mini Gradient Card Preview */}
                            <div
                              style={{ background: g.style }}
                              className="relative w-full h-12 rounded-xl border border-white/15 overflow-hidden flex flex-col items-center justify-center gap-1 px-2 shadow-inner transition-transform duration-200 group-hover:scale-[1.03]"
                            >
                              <div className="h-[3px] w-10 rounded-full bg-white/80" />
                              <div className="h-[3px] w-7 rounded-full bg-white/45" />
                              <div className="h-0.5 w-4 rounded-full bg-sky-300/75 mt-0.5" />
                            </div>

                            <span className={`text-[11px] truncate w-full text-center tracking-tight ${
                              isSelected ? "font-semibold text-sky-200" : "font-medium"
                            }`}>
                              {g.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Sub-panel 3: Custom Color */}
                {bgType === "custom_color" && (
                  <LiquidGlassColorPicker
                    color={customColor}
                    onChange={setCustomColor}
                    presetColors={presetColors}
                    label={t("create_solid_picker_label")}
                  />
                )}

                {/* Sub-panel 4: AI Image Background */}
                {bgType === "ai" && (
                  <div 
                    style={{
                      background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
                    }}
                    className="liquid-glass-card rounded-3xl p-5 border border-white/10 backdrop-blur-2xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Wand2 className="h-3.5 w-3.5 text-accent" />
                        {t("create_ai_bg_title")}
                      </span>
                    </div>

                    {!isOnline ? (
                      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-center space-y-2">
                        <WifiOff className="h-5 w-5 text-amber-500 mx-auto" />
                        <p className="text-xs font-medium text-foreground">{t("create_connection_needed")}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {t("create_connection_needed_desc")}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        {/* Prompt Input Box (Pill Style with Mic) */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-foreground/90 block px-1">
                            {t("create_ai_describe_scene")}
                          </label>
                          <div className="relative flex items-center w-full">
                            <input
                              maxLength={300}
                              value={customAiPrompt}
                              onChange={(e) => setCustomAiPrompt(e.target.value.slice(0, 300))}
                              placeholder={t("create_ai_prompt_placeholder")}
                              className="w-full rounded-full border border-sky-500/30 bg-[#0d1b2a]/90 pl-4 pr-10 py-3 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-sky-400/50 shadow-inner transition-all"
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                              <VoiceInputButton
                                onTranscript={(transcript) => {
                                  setCustomAiPrompt((prev) => {
                                    const next = prev ? `${prev.trim()} ${transcript}` : transcript;
                                    return next.slice(0, 300);
                                  });
                                }}
                                size="xs"
                                title={isEn ? "Dictate biblical scene for AI" : "Ditar cenário bíblico para IA"}
                              />
                            </div>
                          </div>
                          <p className="text-[10px] text-muted-foreground/80 mt-1 px-1">
                            {t("create_ai_disclaimer")}
                          </p>
                        </div>

                        {/* 4 Recomendações em Formato de Pílulas */}
                        <div className="space-y-2">
                          <span className="text-[11px] font-semibold text-muted-foreground block px-1">
                            {isEn ? "Recommended prompts:" : "Recomendações:"}
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {(isEn ? [
                              "Mountains of Jerusalem at sunset",
                              "Mount of Olives in peace",
                              "Jordan River and serene waters",
                              "Sacred sky with golden light"
                            ] : [
                              "Montanhas de Jerusalém ao pôr do sol",
                              "Monte das Oliveiras em paz",
                              "Rio Jordão e águas serenas",
                              "Céu sagrado com luz dourada"
                            ]).map((suggestion) => (
                              <button
                                key={suggestion}
                                type="button"
                                onClick={() => setCustomAiPrompt(suggestion)}
                                className={`px-3 py-2 rounded-full border text-center text-xs transition-all ${
                                  customAiPrompt === suggestion
                                    ? "bg-sky-500/25 border-sky-400 text-sky-200 font-semibold shadow-sm shadow-sky-500/10"
                                    : "bg-[#0d1b2a]/70 border-white/10 text-muted-foreground hover:bg-[#14263d] hover:text-foreground hover:border-white/20"
                                }`}
                              >
                                <span className="truncate block">{suggestion}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Animated Limit Banner (IA Bíblica Glassmorphic Style) */}
                        <AnimatePresence>
                          {createImageLimitReached && (
                            <motion.div 
                              initial={{ opacity: 0, y: -8, scale: 0.96 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -8, scale: 0.96 }}
                              transition={{ type: "spring", stiffness: 400, damping: 25 }}
                              className="rounded-2xl p-4 bg-rose-950/40 border border-rose-500/30 backdrop-blur-2xl shadow-xl space-y-2 overflow-hidden"
                            >
                              <div className="flex items-start gap-3">
                                <motion.div 
                                  animate={{ scale: [1, 1.1, 1] }}
                                  transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 shadow-inner mt-0.5"
                                >
                                  <AlertCircle className="h-5 w-5" />
                                </motion.div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <p className="text-xs font-bold text-rose-200 tracking-tight">
                                      {t("create_daily_limit_title")}
                                    </p>
                                  </div>
                                  <p className="text-[11px] text-rose-200/80 leading-relaxed mt-1">
                                    {t("create_daily_limit_desc")}
                                  </p>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <button
                          onClick={handleGenerateAIImage}
                          disabled={aiImageLoading || createImageLimitReached}
                          className={`w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 text-xs sm:text-sm font-bold transition-all shadow-lg cursor-pointer ${
                            createImageLimitReached
                              ? "bg-rose-950/40 text-rose-300 border border-rose-500/30 cursor-not-allowed opacity-80"
                              : "bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white border border-sky-400/40 shadow-sky-500/25 active:scale-[0.98] disabled:opacity-50"
                          }`}
                        >
                          {aiImageLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : createImageLimitReached ? (
                            <AlertCircle className="h-4 w-4 text-rose-400 animate-pulse" />
                          ) : (
                            <Sparkles className="h-4 w-4" />
                          )}
                          <span>
                            {createImageLimitReached
                              ? t("create_btn_limit_reached")
                              : aiImageLoading
                              ? t("create_btn_generating")
                              : t("create_btn_generate_ai")}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* Tab 3: Typography Settings */}
            {activeTab === "typography" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                
                {/* Font selection */}
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
                  }}
                  className="liquid-glass-card rounded-3xl p-5 border border-white/10 backdrop-blur-2xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] space-y-3"
                >
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Type className="h-3.5 w-3.5 text-accent" />
                    {t("create_font_family")}
                  </span>

                  <div className="grid grid-cols-3 gap-1.5">
                    {fontOptions.map((f) => (
                      <button
                        key={f.key}
                        onClick={() => setActiveFont(f.key)}
                        className={`p-2.5 rounded-2xl border text-center text-xs transition-all ${f.className} ${
                          activeFont === f.key
                            ? "border-sky-400 bg-sky-500/20 text-sky-200 font-bold shadow-md shadow-sky-500/15 ring-1 ring-sky-400/50"
                            : "border-white/10 bg-[#0d1b2a]/80 shadow-inner text-muted-foreground/90 hover:bg-[#13253a] hover:text-foreground"
                        }`}
                        style={{ fontFamily: f.family }}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font Size e Color slider */}
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
                  }}
                  className="liquid-glass-card rounded-3xl p-5 border border-white/10 backdrop-blur-2xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-foreground">{t("create_font_size")}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setFontSize(Math.max(14, fontSize - 2))}
                        className="h-8 w-8 rounded-xl bg-[#0d1b2a]/80 border border-white/10 shadow-inner flex items-center justify-center text-xs font-bold text-foreground hover:bg-[#13253a] cursor-pointer transition-all"
                      >
                        -
                      </button>
                      <input
                        type="range"
                        min="14"
                        max="60"
                        step="1"
                        value={fontSize}
                        onChange={(e) => setFontSize(parseInt(e.target.value))}
                        className="flex-1 accent-sky-400 bg-sky-950/80 border border-sky-400/40 h-2.5 rounded-full appearance-none cursor-pointer shadow-inner hover:border-sky-400/60 transition-all"
                      />
                      <button
                        onClick={() => setFontSize(Math.min(60, fontSize + 2))}
                        className="h-8 w-8 rounded-xl bg-[#0d1b2a]/80 border border-white/10 shadow-inner flex items-center justify-center text-xs font-bold text-foreground hover:bg-[#13253a] cursor-pointer transition-all"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/40">
                    <SimpleTextColorPicker
                      color={textColor}
                      onChange={setTextColor}
                      label={t("create_text_color")}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Tab 4: Aspect Ratio, Qualidade e Formato reunidos em uma única div */}
            {activeTab === "export" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
                  }}
                  className="liquid-glass-card rounded-3xl p-5 border border-white/10 backdrop-blur-2xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] space-y-4"
                >
                  {/* Canvas Aspect Ratio */}
                  <div className="space-y-3">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Maximize2 className="h-3.5 w-3.5 text-accent" />
                      {t("create_aspect_ratio")}
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {formats.map((f) => {
                        const isActive = activeFormat === f.key;
                        return (
                          <button
                            key={f.key}
                            type="button"
                            onClick={() => setActiveFormat(f.key)}
                            className={`relative flex flex-col items-center justify-center p-3 rounded-2xl border transition-all gap-1.5 cursor-pointer active:scale-95 ${
                              isActive
                                ? "border-sky-400 bg-sky-500/20 text-sky-200 font-bold shadow-md shadow-sky-500/15 ring-1 ring-sky-400/50"
                                : "border-white/10 bg-[#0d1b2a]/80 shadow-inner text-muted-foreground/90 hover:bg-[#13253a] hover:text-foreground"
                            }`}
                          >
                            {f.icon}
                            <span className="text-xs font-bold">{f.label}</span>
                            <span className="text-[9px] text-muted-foreground/80 font-mono">{f.dim}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-border/40" />

                  {/* Qualidade e Resolução */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-accent" />
                        {t("create_quality_resolution")}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {qualityOptions.map((q) => {
                        const isActive = exportQuality === q.key;
                        return (
                          <button
                            key={q.key}
                            type="button"
                            onClick={() => setExportQuality(q.key)}
                            className={`relative flex flex-col items-center justify-center p-2.5 rounded-2xl border text-center transition-all gap-1 cursor-pointer active:scale-95 ${
                              isActive
                                ? "border-sky-400 bg-sky-500/20 text-sky-200 font-bold shadow-md shadow-sky-500/15 ring-1 ring-sky-400/50"
                                : "border-white/10 bg-[#0d1b2a]/80 shadow-inner text-muted-foreground/90 hover:bg-[#13253a] hover:text-foreground"
                            }`}
                          >
                            <span className="text-xs font-bold">{q.label}</span>
                            <span className="text-[9px] opacity-75 leading-tight">{q.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-border/40" />

                  {/* Download File Format */}
                  <div className="space-y-3">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Image className="h-3.5 w-3.5 text-accent" />
                      {t("create_file_format")}
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {exportFormats.map((f) => {
                        const isActive = exportFormat.key === f.key;
                        return (
                          <button
                            key={f.key}
                            type="button"
                            onClick={() => setExportFormat(f)}
                            className={`relative py-2.5 px-3 rounded-2xl border text-center text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                              isActive
                                ? "border-sky-400 bg-sky-500/20 text-sky-200 font-bold shadow-md shadow-sky-500/15 ring-1 ring-sky-400/50"
                                : "border-white/10 bg-[#0d1b2a]/80 shadow-inner text-muted-foreground/90 hover:bg-[#13253a] hover:text-foreground"
                            }`}
                          >
                            {f.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
            </div>

          </div>

          {/* Right Column: Live Interactive Canvas Preview */}
          <div className="lg:col-span-7 space-y-3">
            
            {/* Top Toolbar */}
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-foreground whitespace-nowrap">
                <Eye className="h-4 w-4 text-accent shrink-0" />
                <span>{t("create_preview_title")}</span>
              </div>
              {(() => {
                const currentFormatObj = formats.find(f => f.key === activeFormat) || formats[0];
                const cycleNextFormat = () => {
                  const idx = formats.findIndex(f => f.key === activeFormat);
                  const next = formats[(idx + 1) % formats.length];
                  setActiveFormat(next.key);
                };
                return (
                  <button
                    type="button"
                    onClick={cycleNextFormat}
                    title={isEn ? "Switch canvas aspect ratio" : "Alternar proporção do card"}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <span className="text-accent [&>svg]:h-3.5 [&>svg]:w-3.5 shrink-0">{currentFormatObj.icon}</span>
                    <span className="text-[11px] sm:text-xs font-medium text-foreground/90 tabular-nums tracking-tight">
                      {currentFormatObj.resolution}
                    </span>
                    <span className="h-3 w-px bg-white/15 shrink-0" />
                    <span className="text-[11px] font-semibold text-accent tabular-nums">
                      {currentFormatObj.ratio}
                    </span>
                  </button>
                );
              })()}
            </div>

            {/* Canvas Outer Frame Top-Anchored */}
            <div className="flex flex-col items-center justify-start w-full relative py-1 min-h-[240px] sm:min-h-[440px]">
              <motion.div 
                key={bgType}
                initial={{ opacity: 0.9 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                ref={cardContainerRef}  
                style={{ transformOrigin: "top center" }}
                className={`w-full origin-top transition-all duration-300 ease-out rounded-2xl overflow-hidden shadow-2xl border border-border/40 ${
                  activeFormat === "story" 
                    ? "max-w-xs sm:max-w-sm mx-auto" 
                    : activeFormat === "square" 
                    ? "max-w-md mx-auto" 
                    : "max-w-xl mx-auto"
                }`}
              >
                
                {/* Condition A: AI Image Background */}
                {bgType === "ai" && (aiImageUrl || aiImageLoading) ? (
                  <div
                    className={`relative overflow-hidden rounded-2xl shadow-2xl flex flex-col items-center justify-center p-6 sm:p-12 w-full transition-all duration-300 ease-out ${
                      activeFormat === "square" ? "aspect-square" : activeFormat === "story" ? "aspect-[3/4]" : "aspect-[4/3]"
                    }`}
                    style={{
                      background: "linear-gradient(135deg, #090d16 0%, #171d2b 100%)"
                    }}
                  >
                    {aiImageLoading && (
                      <div className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl overflow-hidden">
                        <LiquidGlassImageGenMatrix roundedClassName="!rounded-2xl" />
                      </div>
                    )}

                    {aiImageUrl && !aiImageLoading && (
                      <Fragment>
                        <motion.img
                          key={`${aiImageUrl}-${exportQuality}`}
                          src={aiImageUrl}
                          alt="Background com IA"
                          className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-300"
                          style={{
                            filter: exportQuality === "4k" 
                              ? "contrast(1.06) brightness(1.02) saturate(1.05)" 
                              : exportQuality === "hd" 
                              ? "contrast(1.03) brightness(1.01) saturate(1.02)" 
                              : "none",
                            imageRendering: exportQuality === "4k" ? "crisp-edges" : "auto"
                          }}
                          referrerPolicy="no-referrer"
                          onError={() => setAiImageError(true)}
                          onLoad={() => setAiImageError(false)}
                          initial={{ opacity: 0, scale: 1.04 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.6 }}
                        />
                        {/* Adjustable Dark Overlay */}
                        <div
                          className="absolute inset-0 bg-black transition-opacity"
                          style={{ opacity: overlayOpacity / 100 }}
                        />
                      </Fragment>
                    )}

                    <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-md text-center pb-6 sm:pb-8">
                      {!verseText ? (
                        <div className="flex flex-col items-center justify-center py-6 text-center">
                          <Sparkles className="h-8 w-8 opacity-40 mb-3 animate-pulse" style={{ color: textColor }} />
                          <p className="text-sm font-sans font-medium opacity-60 tracking-normal" style={{ color: textColor }}>
                            {t("create_start_searching_verse")}
                          </p>
                        </div>
                      ) : (
                        <>
                          <div className="mb-4 flex justify-center">
                            <div className="h-px w-12 bg-white/40" />
                          </div>
                          <blockquote 
                            className={`leading-relaxed ${selectedFont?.className || "font-serif"}`}
                            style={{ fontSize: `${fontSize}px`, color: textColor, fontFamily: selectedFont?.family }}
                          >
                            "{verseText}"
                          </blockquote>
                          {reference && (
                            <>
                              <div className="mt-4 flex justify-center">
                                <div className="h-px w-12 bg-white/40" />
                              </div>
                              <p
                                className="mt-3 text-xs font-sans font-semibold tracking-widest uppercase opacity-90"
                                style={{ color: textColor }}
                              >
                                {reference}
                              </p>
                            </>
                          )}
                        </>
                      )}
                    </div>

                    {/* Marca d'água permanente no canto direito - ícone do app em branco com transparência */}
                    <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 pointer-events-none select-none">
                      <img 
                        src={APP_WHITE_LOGO_DATA_URL} 
                        alt="Bíblia Online" 
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        className="h-5 sm:h-7 w-auto object-contain opacity-40 drop-shadow-sm pointer-events-none select-none no-copy-logo"
                      />
                    </div>
                  </div>
                ) : bgType === "gradient" ? (
                  /* Condition B: Custom Gradient Background */
                  <div
                    className={`relative overflow-hidden rounded-2xl shadow-2xl flex flex-col items-center justify-center p-6 sm:p-12 text-white w-full transition-all duration-300 ease-out ${
                      activeFormat === "square" ? "aspect-square" : activeFormat === "story" ? "aspect-[3/4]" : "aspect-[4/3]"
                    }`}
                    style={{ background: selectedGradient }}
                  >
                    <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-md text-center pb-6 sm:pb-8">
                      {!verseText ? (
                        <div className="flex flex-col items-center justify-center py-6 text-center">
                          <Sparkles className="h-8 w-8 opacity-40 mb-3 animate-pulse text-white" />
                          <p className="text-sm font-sans font-medium opacity-60 tracking-normal text-white">
                            {t("create_start_searching_verse")}
                          </p>
                        </div>
                      ) : (
                        <>
                          <div className="mb-4 flex justify-center"><div className="h-px w-12 bg-white/30" /></div>
                          <blockquote 
                            className={`leading-relaxed ${selectedFont?.className || "font-serif"}`}
                            style={{ fontSize: `${fontSize}px`, fontFamily: selectedFont?.family, color: textColor }}
                          >
                            "{verseText}"
                          </blockquote>
                          {reference && (
                            <>
                              <div className="mt-4 flex justify-center"><div className="h-px w-12 bg-white/30" /></div>
                              <p 
                                className="mt-3 text-xs font-sans font-semibold tracking-widest uppercase opacity-90"
                                style={{ color: textColor }}
                              >
                                {reference}
                              </p>
                            </>
                          )}
                        </>
                      )}
                    </div>

                    {/* Marca d'água permanente no canto direito - ícone do app em branco com transparência */}
                    <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 pointer-events-none select-none">
                      <img 
                        src={APP_WHITE_LOGO_DATA_URL} 
                        alt="Bíblia Online" 
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        className="h-5 sm:h-7 w-auto object-contain opacity-40 drop-shadow-sm pointer-events-none select-none no-copy-logo"
                      />
                    </div>
                  </div>
                ) : (
                  /* Condition C: Preset Theme or Custom Solid Color */
                  <div className="w-full rounded-2xl overflow-hidden" style={bgType === "custom_color" ? { backgroundColor: customColor } : undefined}>
                    <VerseCard 
                      text={verseText} 
                      reference={reference} 
                      theme={bgType === "custom_color" ? { name: isEn ? "Custom" : "Personalizado", bg: "", text: "text-white", accent: "bg-white/20" } : currentTheme} 
                      format={activeFormat} 
                      animate={false} 
                      fontSize={fontSize}
                      fontFamily={selectedFont?.family}
                      fontClass={selectedFont?.className}
                      customBgColor={bgType === "custom_color" ? customColor : undefined}
                    />
                  </div>
                )}

              </motion.div>

              {/* Status Message below canvas */}
              {bgType === "ai" && aiImageError && !aiImageLoading && (
                <div className="w-full p-3 text-xs">
                  <div className="flex items-center gap-2 text-destructive bg-destructive/10 border border-destructive/20 rounded-xl p-3">
                    <ImageOff className="h-4 w-4 shrink-0 text-destructive" />
                    <div className="flex flex-col">
                      <span className="font-semibold text-destructive">{t("create_load_fail")}</span>
                      <span className="text-[10px] text-muted-foreground">{t("create_load_fail_desc")}</span>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Action Buttons directly under the canvas */}
            <div className="pt-2 flex items-center gap-3 w-full">
              <button
                onClick={handleDownload}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs sm:text-sm font-bold transition-all shadow-lg shadow-sky-500/20 active:scale-[0.98] cursor-pointer border border-sky-400/30"
              >
                <Download className="h-4 w-4" />
                <span>{t("create_download_art")}</span>
              </button>
              <button
                onClick={handleShareImage}
                className="flex items-center justify-center p-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white transition-all border border-white/15 active:scale-95 cursor-pointer shadow-md"
                title={t("create_share")}
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};

export default CreatePage;
