import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  ChevronFirst,
  ChevronLast,
  ChevronDown,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Sliders,
  Type,
  Palette,
  Keyboard,
  RotateCcw,
  BookOpen,
  Copy,
  Check,
  Sparkles,
  Presentation,
  MoreHorizontal,
  Search
} from "lucide-react";
import {
  bibleBooks,
  fetchChapter,
  getBookByAbbrev,
  translations,
  type VerseData,
  type BibleBook
} from "@/lib/bibleData";
import { useFeatureGate } from "@/hooks/useFeatureGate";
import { useLanguage } from "@/contexts/LanguageContext";

export interface PulpitModeProps {
  isOpen: boolean;
  onClose: () => void;
  initialBookAbbrev: string;
  initialChapter: number;
  initialVerseNumber?: number;
  translation?: string;
  onTranslationChange?: (newTranslation: string) => void;
  onNavigateChapter?: (abbrev: string, chapter: number) => void;
}

type ThemeMode = "app_blue" | "black" | "midnight" | "gold";

interface ThemeStyles {
  bg: string;
  cardBg: string;
  text: string;
  accent: string;
  subtext: string;
  border: string;
  buttonBg: string;
  buttonHover: string;
}

const THEMES: Record<ThemeMode, ThemeStyles> = {
  app_blue: {
    bg: "bg-background bg-[radial-gradient(ellipse_at_top,_hsl(var(--primary)/0.16),transparent_70%)]",
    cardBg: "glass-card border-border/50",
    text: "text-foreground",
    accent: "text-primary",
    subtext: "text-muted-foreground",
    border: "border-border/50",
    buttonBg: "bg-secondary/60 hover:bg-secondary/90 text-muted-foreground hover:text-foreground border border-border/50 hover:border-primary/40",
    buttonHover: "hover:bg-secondary hover:border-primary/40 hover:text-foreground",
  },
  black: {
    bg: "bg-[#030303]",
    cardBg: "bg-[#0f0f12]/90 backdrop-blur-2xl border-white/10",
    text: "text-[#f8fafc]",
    accent: "text-sky-400",
    subtext: "text-[#94a3b8]",
    border: "border-white/10",
    buttonBg: "bg-white/10 hover:bg-white/15 text-white/80 hover:text-white border border-white/10 hover:border-white/25",
    buttonHover: "hover:bg-white/15 hover:border-white/25",
  },
  midnight: {
    bg: "bg-[#03130e] bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.22),transparent_72%)]",
    cardBg: "bg-[#051d16]/90 backdrop-blur-2xl border-emerald-500/25",
    text: "text-[#ecfdf5]",
    accent: "text-emerald-400",
    subtext: "text-emerald-200/70",
    border: "border-emerald-500/25",
    buttonBg: "bg-emerald-950/55 hover:bg-emerald-900/60 text-emerald-100 hover:text-white border border-emerald-500/25 hover:border-emerald-400/45",
    buttonHover: "hover:bg-emerald-900/60 hover:border-emerald-400/45",
  },
  gold: {
    bg: "bg-[#120d05] bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.2),transparent_72%)]",
    cardBg: "bg-[#1c1408]/90 backdrop-blur-2xl border-amber-500/25",
    text: "text-[#fefce8]",
    accent: "text-amber-400",
    subtext: "text-amber-200/70",
    border: "border-amber-500/25",
    buttonBg: "bg-amber-950/55 hover:bg-amber-900/60 text-amber-100 hover:text-white border border-amber-500/25 hover:border-amber-400/45",
    buttonHover: "hover:bg-amber-900/60 hover:border-amber-400/45",
  },
};

export const PulpitMode = ({
  isOpen,
  onClose,
  initialBookAbbrev,
  initialChapter,
  initialVerseNumber = 1,
  translation = "almeida",
  onTranslationChange,
  onNavigateChapter,
}: PulpitModeProps) => {
  const { canAccess } = useFeatureGate();
  const { t, language } = useLanguage();
  const [currentBookAbbrev, setCurrentBookAbbrev] = useState(initialBookAbbrev);
  const [currentChapter, setCurrentChapter] = useState(initialChapter);
  const [currentTranslation, setCurrentTranslation] = useState(translation || (language === "en" ? "kjv" : "almeida"));
  const [showTranslationMenu, setShowTranslationMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [bookSearchFilter, setBookSearchFilter] = useState("");
  const [bookTestamentFilter, setBookTestamentFilter] = useState<"all" | "old" | "new">("all");

  const [verses, setVerses] = useState<VerseData[]>([]);
  const [currentVerseIndex, setCurrentVerseIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // Controles de apresentação
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoPlayInterval, setAutoPlayInterval] = useState(8); // segundos
  const [progress, setProgress] = useState(0);
  const [fontSize, setFontSize] = useState(26); // pixels
  const [isSerif, setIsSerif] = useState(true);
  const [theme, setTheme] = useState<ThemeMode>("app_blue");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showBookSelector, setShowBookSelector] = useState(false);
  const [copied, setCopied] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const translationButtonRef = useRef<HTMLButtonElement | null>(null);
  const [menuPos, setMenuPos] = useState({ top: 66, left: 16 });
  const hideTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoPlayTimerRef = useRef<NodeJS.Timeout | null>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Calcula e posiciona o menu de versões mais à direita, alinhado com o botão
  const updateMenuPosition = useCallback(() => {
    if (!translationButtonRef.current) return;
    const rect = translationButtonRef.current.getBoundingClientRect();
    const menuWidth = Math.min(240, window.innerWidth - 32);
    // Posiciona mais à direita: inicia no botão e estende para a direita com margem segura
    let targetLeft = rect.left;
    if (targetLeft + menuWidth > window.innerWidth - 16) {
      targetLeft = window.innerWidth - menuWidth - 16;
    }
    if (targetLeft < 16) {
      targetLeft = 16;
    }
    setMenuPos({
      top: Math.round(rect.bottom + 8),
      left: Math.round(targetLeft),
    });
  }, []);

  const handleToggleTranslationMenu = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!showTranslationMenu) {
      updateMenuPosition();
      setShowTranslationMenu(true);
    } else {
      setShowTranslationMenu(false);
    }
  }, [showTranslationMenu, updateMenuPosition]);

  // Recalcula posição no resize se o menu estiver aberto
  useEffect(() => {
    if (!showTranslationMenu) return;
    window.addEventListener("resize", updateMenuPosition);
    return () => window.removeEventListener("resize", updateMenuPosition);
  }, [showTranslationMenu, updateMenuPosition]);

  const moreButtonRef = useRef<HTMLButtonElement | null>(null);
  const [moreMenuPos, setMoreMenuPos] = useState({ bottom: 74, left: 16 });

  // Calcula e posiciona o menu de mais opções exatamente ACIMA do botão "..."
  const updateMoreMenuPosition = useCallback(() => {
    const menuWidth = Math.min(320, window.innerWidth - 32);
    let targetLeft = Math.round(window.innerWidth / 2 - menuWidth / 2);
    let targetBottom = 74;

    if (moreButtonRef.current) {
      const rect = moreButtonRef.current.getBoundingClientRect();
      // Alinha a borda direita do menu com o botão "...", mantendo dentro da tela com folga
      targetLeft = Math.round(rect.right - menuWidth + 24);
      // Calcula a distância da base da tela até o topo do botão "..."
      // Posiciona o menu exatamente 8px acima do botão
      const distFromBottomToButtonTop = window.innerHeight - rect.top;
      targetBottom = Math.max(64, Math.round(distFromBottomToButtonTop + 8));
    }
    if (targetLeft < 16) {
      targetLeft = 16;
    }
    if (targetLeft + menuWidth > window.innerWidth - 16) {
      targetLeft = window.innerWidth - menuWidth - 16;
    }
    setMoreMenuPos({
      bottom: targetBottom,
      left: targetLeft,
    });
  }, []);

  const handleToggleMoreMenu = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!showMoreMenu) {
      updateMoreMenuPosition();
      setShowMoreMenu(true);
    } else {
      setShowMoreMenu(false);
    }
  }, [showMoreMenu, updateMoreMenuPosition]);

  // Recalcula posição de mais opções no resize se estiver aberto
  useEffect(() => {
    if (!showMoreMenu) return;
    window.addEventListener("resize", updateMoreMenuPosition);
    return () => window.removeEventListener("resize", updateMoreMenuPosition);
  }, [showMoreMenu, updateMoreMenuPosition]);

  // Pré-calcula posições dos menus no mount e quando os controles estiverem visíveis
  useEffect(() => {
    if (isOpen && controlsVisible) {
      updateMenuPosition();
      updateMoreMenuPosition();
    }
  }, [isOpen, controlsVisible, updateMenuPosition, updateMoreMenuPosition]);

  const isInitialLoadRef = useRef(true);
  const currentVerseNumberRef = useRef(initialVerseNumber || 1);

  const book: BibleBook | undefined = getBookByAbbrev(currentBookAbbrev);
  const isEnglish = currentTranslation === "kjv" || currentTranslation === "web" || currentTranslation === "bbe" || language === "en";
  const displayBookName = isEnglish ? (book?.nameEn || book?.name) : (book?.name || book?.nameEn);

  // Sincroniza estado quando reabre
  useEffect(() => {
    if (isOpen) {
      setCurrentBookAbbrev(initialBookAbbrev);
      setCurrentChapter(initialChapter);
      isInitialLoadRef.current = true;
      currentVerseNumberRef.current = initialVerseNumber || 1;
    }
  }, [isOpen, initialBookAbbrev, initialChapter, initialVerseNumber]);

  useEffect(() => {
    if (translation) {
      setCurrentTranslation(translation);
    }
  }, [translation]);

  // Registra o número do versículo atual para preservar a posição ao trocar de versão
  useEffect(() => {
    if (verses[currentVerseIndex]?.verse) {
      currentVerseNumberRef.current = verses[currentVerseIndex].verse;
    }
  }, [currentVerseIndex, verses]);

  // Centraliza o ponto do versículo atual suavemente
  useEffect(() => {
    const activeDot = document.getElementById(`pulpit-dot-${currentVerseIndex}`);
    if (activeDot) {
      activeDot.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [currentVerseIndex]);

  // Carrega versículos do capítulo
  useEffect(() => {
    if (!isOpen) return;

    let isSubscribed = true;
    setLoading(true);

    fetchChapter(currentBookAbbrev, currentChapter, currentTranslation)
      .then((data) => {
        if (!isSubscribed) return;
        setVerses(data.verses);
        setLoading(false);

        // Se for o primeiro carregamento ao abrir o modal
        if (isInitialLoadRef.current) {
          isInitialLoadRef.current = false;
          if (initialVerseNumber && currentChapter === initialChapter && currentBookAbbrev === initialBookAbbrev) {
            const targetIndex = data.verses.findIndex((v) => v.verse === initialVerseNumber);
            setCurrentVerseIndex(targetIndex >= 0 ? targetIndex : 0);
            return;
          }
        }

        // Mantém a posição do versículo atual exibido na tela mesmo ao trocar de versão
        const targetIndex = data.verses.findIndex((v) => v.verse === currentVerseNumberRef.current);
        setCurrentVerseIndex(targetIndex >= 0 ? targetIndex : 0);
      })
      .catch((err) => {
        if (!isSubscribed) return;
        console.error("[PulpitMode] Erro ao carregar capítulo:", err);
        setLoading(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [isOpen, currentBookAbbrev, currentChapter, currentTranslation, initialChapter, initialVerseNumber, initialBookAbbrev]);

  // Avança para o próximo versículo com suporte a avanço de capítulos no livro
  const handleNextVerse = useCallback(() => {
    setProgress(0);
    if (currentVerseIndex < verses.length - 1) {
      setCurrentVerseIndex((prev) => prev + 1);
    } else {
      // Se chegou no último versículo do capítulo atual, avança para o próximo capítulo se houver
      if (book && currentChapter < book.chapters) {
        const nextChapter = currentChapter + 1;
        setCurrentChapter(nextChapter);
        onNavigateChapter?.(currentBookAbbrev, nextChapter);
      } else {
        // Se era o último versículo do último capítulo do livro, pausa
        setIsPlaying(false);
      }
    }
  }, [currentVerseIndex, verses.length, book, currentChapter, currentBookAbbrev, onNavigateChapter]);

  // Retorna para o versículo anterior com suporte a recuo de capítulos
  const handlePrevVerse = useCallback(() => {
    setProgress(0);
    if (currentVerseIndex > 0) {
      setCurrentVerseIndex((prev) => prev - 1);
    } else {
      // Se está no primeiro versículo e pode recuar para o capítulo anterior
      if (currentChapter > 1) {
        const prevChapter = currentChapter - 1;
        setCurrentChapter(prevChapter);
        onNavigateChapter?.(currentBookAbbrev, prevChapter);
      }
    }
  }, [currentVerseIndex, currentChapter, currentBookAbbrev, onNavigateChapter]);

  // Pular 5 versículos para frente
  const handleJumpForward = useCallback(() => {
    setProgress(0);
    if (currentVerseIndex + 5 < verses.length) {
      setCurrentVerseIndex((prev) => prev + 5);
    } else {
      handleNextVerse();
    }
  }, [currentVerseIndex, verses.length, handleNextVerse]);

  // Pular 5 versículos para trás
  const handleJumpBackward = useCallback(() => {
    setProgress(0);
    if (currentVerseIndex - 5 >= 0) {
      setCurrentVerseIndex((prev) => prev - 5);
    } else {
      setCurrentVerseIndex(0);
    }
  }, [currentVerseIndex]);

  // Alternar Play / Pause
  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
    setProgress(0);
  }, []);

  // Alternar Tela Cheia nativa
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      if (containerRef.current?.requestFullscreen) {
        containerRef.current.requestFullscreen().catch(() => {});
      } else if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }, []);

  // Monitora evento de fullscreen
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const handleNextVerseRef = useRef(handleNextVerse);
  useEffect(() => {
    handleNextVerseRef.current = handleNextVerse;
  }, [handleNextVerse]);

  // Gerenciamento de Autoplay e Barra de Progresso Fluida
  useEffect(() => {
    if (!isOpen || !isPlaying || loading || verses.length === 0) {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      setProgress(0);
      return;
    }

    const stepMs = 50;
    const totalSteps = (autoPlayInterval * 1000) / stepMs;
    const stepIncrement = 100 / totalSteps;

    progressIntervalRef.current = setInterval(() => {
      setProgress((prev) => {
        const next = prev + stepIncrement;
        if (next >= 100) {
          handleNextVerseRef.current();
          return 0;
        }
        return next;
      });
    }, stepMs);

    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
  }, [isOpen, isPlaying, loading, verses.length, autoPlayInterval]);

  // Travar rolagem da página ao abrir o modo púlpito (eliminando barras de rolagem da janela)
  useEffect(() => {
    if (!isOpen) return;
    const originalBodyOverflow = document.body.style.overflow;
    const originalDocOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalDocOverflow;
    };
  }, [isOpen]);

  // Auto-ocultação dos controles por inatividade do mouse
  const resetHideTimer = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);

    hideTimerRef.current = setTimeout(() => {
      // Se não estiver em modal de ajuda ou seletores abertos, oculta os controles
      if (!showShortcutsModal && !showBookSelector && !showTranslationMenu && !showMoreMenu) {
        setControlsVisible(false);
      }
    }, 3500);
  }, [showShortcutsModal, showBookSelector, showTranslationMenu, showMoreMenu]);

  // Listener para teclado (Atalhos do Usuário)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Se o usuário estiver interagindo com um input ou select, não interceptar
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }

      // Ao navegar pelo teclado, NÃO forçar a aparição dos controles para não poluir o telão
      if (controlsVisible && hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = setTimeout(() => {
          if (!showShortcutsModal && !showBookSelector) {
            setControlsVisible(false);
          }
        }, 3500);
      }

      switch (e.key) {
        case "ArrowRight":
        case "PageDown":
        case "Enter":
          e.preventDefault();
          handleNextVerse();
          break;

        case "ArrowLeft":
        case "PageUp":
          e.preventDefault();
          handlePrevVerse();
          break;

        case " ": // Barra de espaço
          e.preventDefault();
          togglePlay();
          break;

        case "p":
        case "P":
          e.preventDefault();
          togglePlay();
          break;

        case "f":
        case "F":
          e.preventDefault();
          toggleFullscreen();
          break;

        case "+":
        case "=":
          e.preventDefault();
          setFontSize((prev) => Math.min(prev + 4, 68));
          break;

        case "-":
        case "_":
          e.preventDefault();
          setFontSize((prev) => Math.max(prev - 4, 22));
          break;

        case "t":
        case "T": {
          e.preventDefault();
          const themeOrder: ThemeMode[] = ["app_blue", "black", "midnight", "gold"];
          const nextIndex = (themeOrder.indexOf(theme) + 1) % themeOrder.length;
          setTheme(themeOrder[nextIndex]);
          break;
        }

        case "s":
        case "S":
          e.preventDefault();
          setIsSerif((prev) => !prev);
          break;

        case "h":
        case "H":
        case "?":
          e.preventDefault();
          setShowShortcutsModal((prev) => !prev);
          break;

        case "Escape":
          e.preventDefault();
          if (showShortcutsModal) {
            setShowShortcutsModal(false);
          } else if (showBookSelector) {
            setShowBookSelector(false);
          } else if (showTranslationMenu) {
            setShowTranslationMenu(false);
          } else if (showMoreMenu) {
            setShowMoreMenu(false);
          } else if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          } else {
            onClose();
          }
          break;

        case "Home":
          e.preventDefault();
          setCurrentVerseIndex(0);
          setProgress(0);
          break;

        case "End":
          e.preventDefault();
          setCurrentVerseIndex(Math.max(0, verses.length - 1));
          setProgress(0);
          break;

        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    isOpen,
    controlsVisible,
    handleNextVerse,
    handlePrevVerse,
    togglePlay,
    toggleFullscreen,
    theme,
    showShortcutsModal,
    showBookSelector,
    showTranslationMenu,
    showMoreMenu,
    verses.length,
    onClose,
  ]);

  // Copiar versículo atual
  const currentVerse = verses[currentVerseIndex];
  const handleCopyCurrentVerse = () => {
    if (!currentVerse || !book) return;
    const textToCopy = `"${currentVerse.text.trim()}" — ${book.name} ${currentChapter}:${currentVerse.verse}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  const currentTheme = THEMES[theme];

  return (
    <div
      ref={containerRef}
      onMouseMove={resetHideTimer}
      onTouchStart={resetHideTimer}
      className={`fixed inset-0 z-50 flex flex-col justify-between overflow-hidden select-none transition-colors duration-500 ${currentTheme.bg} ${currentTheme.text}`}
      style={{ touchAction: "manipulation" }}
    >
      {/* ── CABEÇALHO SUPERIOR (LIQUID GLASS) ── */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: controlsVisible ? 1 : 0, y: controlsVisible ? 0 : -20 }}
        transition={{ duration: 0.3 }}
        className={`relative z-40 grid grid-cols-[1fr_auto_1fr] items-center px-3 sm:px-6 h-[58px] sm:h-[62px] w-full liquid-glass-card !rounded-none border-b border-white/10 safe-area-top shadow-lg select-none gap-2 ${
          controlsVisible ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {/* Lado Esquerdo: Identificação e Seletor Rápido de Livro no Estilo Liquid Glass */}
        <div className="flex items-center justify-start gap-1.5 sm:gap-2 shrink-0 min-w-0 whitespace-nowrap">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold shadow-sm select-none shrink-0 whitespace-nowrap">
            <Presentation className="h-3.5 w-3.5 text-primary-foreground" />
            <span>{t("present")}</span>
          </div>
          <button
            onClick={() => setShowBookSelector((prev) => !prev)}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium liquid-glass-pill text-foreground hover:text-primary transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer shadow-xs shrink-0 whitespace-nowrap"
            title={t("present_change_book_chapter")}
          >
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-foreground whitespace-nowrap">{displayBookName} {currentChapter}</span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200" />
          </button>
        </div>

        {/* Centro: Indicador Discreto do Versículo e Seletor Clicável de Versão no Centro Exato */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 text-xs shrink-0 whitespace-nowrap pointer-events-auto">
          <span className="font-semibold text-primary shrink-0 whitespace-nowrap text-xs">
            {t("present_verse_of")} {currentVerse ? currentVerse.verse : "-"} {t("present_of")} {verses.length}
          </span>
          <span className="text-muted-foreground/40 hidden xs:inline">•</span>

          {/* Botão Clicável para mudar de versão (Liquid Glass Pill) */}
          <button
            ref={translationButtonRef}
            onClick={handleToggleTranslationMenu}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full liquid-glass-pill text-[11px] font-semibold text-foreground hover:text-primary transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer shadow-xs shrink-0 whitespace-nowrap"
            title="Clique para mudar a versão da Bíblia"
          >
            <span className="uppercase tracking-wider">{currentTranslation}</span>
            <ChevronDown className={`h-3 w-3 text-muted-foreground transition-transform duration-200 inline-block transform origin-center ${showTranslationMenu ? "rotate-180 text-primary" : ""}`} />
          </button>
        </div>

        {/* Lado Direito: Ações Rápidas no Estilo Liquid Glass (Pills / Círculos) */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 min-w-0 whitespace-nowrap">
          {/* Botão Copiar */}
          <button
            onClick={handleCopyCurrentVerse}
            className="flex h-8 w-8 items-center justify-center rounded-full liquid-glass-pill text-muted-foreground hover:text-foreground transition-all duration-200 hover:scale-110 active:scale-95 shadow-xs cursor-pointer"
            title="Copiar versículo"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          </button>

          {/* Atalhos de Teclado */}
          <button
            onClick={() => setShowShortcutsModal(true)}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full liquid-glass-pill text-muted-foreground hover:text-foreground transition-all duration-200 hover:scale-110 active:scale-95 shadow-xs cursor-pointer"
            title="Comandos do Teclado"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>

          {/* Alternador de Tela Cheia */}
          <button
            onClick={toggleFullscreen}
            className="flex h-8 w-8 items-center justify-center rounded-full liquid-glass-pill text-muted-foreground hover:text-foreground transition-all duration-200 hover:scale-110 active:scale-95 shadow-xs cursor-pointer"
            title={isFullscreen ? t("present_exit_fullscreen") : t("present_fullscreen")}
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>

          {/* Botão Fechar Apresentação */}
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full liquid-glass-pill hover:bg-destructive/20 hover:border-destructive/60 text-muted-foreground hover:text-destructive transition-all duration-200 hover:scale-110 active:scale-95 ml-1 cursor-pointer shadow-xs"
            title={t("present_exit_esc")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </motion.header>

      {/* ── DROPDOWN FLUTUANTE DE VERSÕES (TOTALMENTE SEPARADO DO CABEÇALHO PARA NÃO DESLOCAR A BARRA) ── */}
      <AnimatePresence>
        {showTranslationMenu && (
          <div className="fixed inset-0 z-50 pointer-events-auto">
            {/* Backdrop transparente sem nenhum desfoque para fechar ao clicar fora */}
            <div
              className="fixed inset-0 z-40 bg-transparent cursor-default"
              onClick={() => setShowTranslationMenu(false)}
            />

            {/* Menu Dropdown posicionado no local exato sem animação lateral */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.12, ease: "easeOut" }}
              style={{
                position: "fixed",
                top: `${menuPos.top}px`,
                left: `${menuPos.left}px`,
              }}
              className="!fixed z-50 w-[230px] sm:w-[240px] max-w-[calc(100vw-32px)] rounded-2xl liquid-glass-card border border-white/20 p-3 shadow-2xl space-y-2.5 text-foreground bg-slate-900/98"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2 px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  {language === "en" ? "Bible Version" : "Versão da Bíblia"}
                </span>
                <button
                  onClick={() => setShowTranslationMenu(false)}
                  className="rounded-full p-1 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="max-h-[300px] overflow-y-auto custom-scrollbar space-y-1 pr-0.5">
                {translations.map((t) => {
                  const isSelected = t.id === currentTranslation;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setCurrentTranslation(t.id);
                        onTranslationChange?.(t.id);
                        setShowTranslationMenu(false);
                      }}
                      className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all duration-150 cursor-pointer ${
                        isSelected
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-foreground/90 hover:bg-white/10 hover:text-foreground"
                      }`}
                    >
                      <div className="flex flex-col min-w-0 flex-1 pr-2">
                        <span className="uppercase font-bold text-xs tracking-wide">
                          {t.id}
                        </span>
                        <span
                          className={`text-[11px] leading-snug font-normal line-clamp-2 mt-0.5 ${
                            isSelected ? "text-primary-foreground/80" : "text-zinc-400"
                          }`}
                        >
                          {t.name}
                        </span>
                      </div>
                      {isSelected && <Check className="h-4 w-4 shrink-0 text-current" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── ÁREA CENTRAL DE EXIBIÇÃO DO VERSÍCULO (LIMPA E MAJESTOSA) ── */}
      <main className="relative flex-1 flex items-center justify-center px-6 sm:px-20 md:px-28 py-8 overflow-y-auto no-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="h-10 w-10 rounded-full border-3 border-primary/20 border-t-primary animate-spin" />
            <p className={`text-sm font-medium ${currentTheme.subtext}`}>Carregando Palavra Sagrada...</p>
          </div>
        ) : !currentVerse ? (
          <div className="text-center space-y-2">
            <p className="text-lg font-medium">Nenhum versículo encontrado.</p>
            <button
              onClick={() => setCurrentVerseIndex(0)}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm"
            >
              Recarregar
            </button>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentBookAbbrev}-${currentChapter}-${currentVerse.verse}`}
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -8 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="max-w-5xl w-full text-center space-y-4 sm:space-y-6 my-auto"
            >
              {/* Texto do versículo em destaque limpo e bem proporcionado */}
              <div className="relative px-4 sm:px-8">
                <p
                  className={`leading-[1.6] tracking-normal font-normal transition-all ${
                    isSerif ? "font-serif" : "font-sans"
                  } text-white/95 drop-shadow-sm`}
                  style={{
                    fontSize: `${fontSize}px`,
                    textWrap: "balance" as any,
                  }}
                >
                  "{currentVerse.text.trim()}"
                </p>
              </div>

              {/* Referência Bíblica Limpa */}
              <div className="space-y-1 pt-1">
                <h2 className="font-serif text-xl sm:text-2xl font-bold tracking-wide text-sky-400">
                  {displayBookName} {currentChapter}:{currentVerse.verse}
                </h2>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* ── DROPDOWN FLUTUANTE DE MAIS OPÇÕES (TOTALMENTE SEPARADO DO DOCK PARA NÃO MOVER A BARRA DE BAIXO) ── */}
      <AnimatePresence>
        {showMoreMenu && (
          <div className="fixed inset-0 z-50 pointer-events-auto">
            {/* Backdrop transparente sem nenhum desfoque para fechar ao clicar fora */}
            <div
              className="fixed inset-0 z-40 bg-transparent cursor-default"
              onClick={() => setShowMoreMenu(false)}
            />

            {/* Menu Popover fixo posicionado exatamente acima do botão "..." */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.12, ease: "easeOut" }}
              style={{
                position: "fixed",
                bottom: `${moreMenuPos.bottom}px`,
                left: `${moreMenuPos.left}px`,
                maxHeight: "min(390px, calc(100dvh - 110px))",
              }}
              className="!fixed z-50 w-[290px] sm:w-[320px] max-w-[calc(100vw-32px)] rounded-3xl liquid-glass-card border border-white/20 shadow-2xl flex flex-col text-foreground bg-slate-900/98 overflow-hidden"
            >
              {/* Header Fixo: nunca rola e os itens nunca passam por trás nem por cima dele */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08] bg-slate-900/95 shrink-0 select-none">
                <div className="flex items-center gap-2">
                  <Sliders className="h-3.5 w-3.5 text-primary" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    {t("present_options")}
                  </span>
                </div>
                <button
                  onClick={() => setShowMoreMenu(false)}
                  className="rounded-full p-1 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors cursor-pointer"
                  title="Fechar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Corpo Rolável Exclusivo para as Opções */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/35 pr-2">
                {/* 1. Ajuste de Tamanho de Fonte (sem selo) */}
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">
                    {language === "en" ? "Font Size" : "Tamanho da Fonte"}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setFontSize((prev) => Math.max(prev - 2, 18))}
                      className="py-1.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-primary/40 text-muted-foreground hover:text-foreground text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 shadow-xs"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                      <span>{language === "en" ? "Smaller (A-)" : "Menor (A-)"}</span>
                    </button>
                    <button
                      onClick={() => setFontSize((prev) => Math.min(prev + 2, 52))}
                      className="py-1.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-primary/40 text-muted-foreground hover:text-foreground text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 shadow-xs"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                      <span>{language === "en" ? "Larger (A+)" : "Maior (A+)"}</span>
                    </button>
                  </div>
                </div>

                {/* 2. Estilo da Tipografia (Serifa vs Sans) */}
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">
                    {language === "en" ? "Typography" : "Estilo da Tipografia"}
                  </span>
                  <div className="p-1 rounded-xl bg-black/40 border border-white/10 grid grid-cols-2 gap-1">
                    <button
                      onClick={() => setIsSerif(true)}
                      className={`py-1.5 px-3 rounded-lg text-xs font-serif transition-all cursor-pointer ${
                        isSerif
                          ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {language === "en" ? "Serif" : "Com Serifa"}
                    </button>
                    <button
                      onClick={() => setIsSerif(false)}
                      className={`py-1.5 px-3 rounded-lg text-xs font-sans transition-all cursor-pointer ${
                        !isSerif
                          ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {language === "en" ? "Sans-Serif" : "Sem Serifa"}
                    </button>
                  </div>
                </div>

                {/* 3. Temas de Cor / Cor de Fundo */}
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">
                    {language === "en" ? "Background Theme" : "Tema Visual"}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          mode: "app_blue" as ThemeMode,
                          label: t("present_theme_app"),
                          swatchBg: "bg-gradient-to-br from-[#0f2240] via-[#0b192c] to-[#081221] border-sky-400/40",
                          swatchAccent: "text-sky-400",
                          swatchText: "text-slate-100",
                        },
                        {
                          mode: "black" as ThemeMode,
                          label: t("present_theme_dark"),
                          swatchBg: "bg-gradient-to-br from-[#121216] via-[#050507] to-black border-white/25",
                          swatchAccent: "text-zinc-400",
                          swatchText: "text-white",
                        },
                        {
                          mode: "midnight" as ThemeMode,
                          label: t("present_theme_emerald"),
                          swatchBg: "bg-gradient-to-br from-[#073629] via-[#042119] to-[#02120d] border-emerald-400/45",
                          swatchAccent: "text-emerald-400",
                          swatchText: "text-emerald-50",
                        },
                        {
                          mode: "gold" as ThemeMode,
                          label: t("present_theme_gold"),
                          swatchBg: "bg-gradient-to-br from-[#352409] via-[#1c1306] to-[#0f0a03] border-amber-400/45",
                          swatchAccent: "text-amber-400",
                          swatchText: "text-amber-50",
                        },
                      ]
                    ).map(({ mode, label, swatchBg, swatchAccent, swatchText }) => {
                      const isSelected = theme === mode;
                      return (
                        <button
                          key={mode}
                          onClick={() => setTheme(mode)}
                          className={`flex flex-col items-stretch gap-1.5 p-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? "bg-primary/20 border-primary text-foreground font-semibold shadow-xs ring-1 ring-primary/40"
                              : "bg-white/[0.04] border-white/10 text-muted-foreground hover:bg-white/[0.08] hover:text-foreground"
                          }`}
                        >
                          <div
                            className={`h-7 w-full rounded-lg border flex items-center justify-between px-2 shadow-inner ${swatchBg}`}
                          >
                            <span className={`text-[11px] font-serif font-semibold ${swatchText}`}>Aa</span>
                            <span className={`h-1.5 w-5 rounded-full bg-current opacity-85 ${swatchAccent}`} />
                          </div>
                          <div className="flex items-center justify-between gap-1 px-0.5">
                            <span className="text-[11px] font-medium leading-tight">{label}</span>
                            {isSelected && <Check className="h-3 w-3 shrink-0 text-primary" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Velocidade de Reprodução Automática (sem selo) */}
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">
                    {language === "en" ? "Slide Duration" : "Tempo por Slide"}
                  </span>
                  <div className="p-1 rounded-xl bg-black/40 border border-white/10 grid grid-cols-4 gap-1">
                    {[5, 8, 12, 15].map((sec) => (
                      <button
                        key={sec}
                        onClick={() => {
                          setAutoPlayInterval(sec);
                          setProgress(0);
                        }}
                        className={`py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                          autoPlayInterval === sec
                            ? "bg-primary text-primary-foreground font-bold shadow-xs"
                            : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                {/* 5. Navegação Rápida +/- 5 versículos */}
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">
                    {language === "en" ? "Fast Skip" : "Avanço Rápido"}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={handleJumpBackward}
                      disabled={currentVerseIndex === 0}
                      className="py-1.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-primary/40 text-muted-foreground hover:text-foreground text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-30 cursor-pointer transition-all active:scale-95 shadow-xs"
                    >
                      <ChevronFirst className="h-3.5 w-3.5" />
                      <span>{language === "en" ? "-5 Verses" : "-5 Versículos"}</span>
                    </button>
                    <button
                      onClick={handleJumpForward}
                      className="py-1.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-primary/40 text-muted-foreground hover:text-foreground text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 shadow-xs"
                    >
                      <span>{language === "en" ? "+5 Verses" : "+5 Versículos"}</span>
                      <ChevronLast className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="pb-1" />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── BARRA DE CONTROLES INFERIOR (ESTILO MENU HOME: GLASS-CARD E PILLS) ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: controlsVisible ? 1 : 0, y: controlsVisible ? 0 : 20 }}
        transition={{ duration: 0.3 }}
        className="relative z-40 pb-4 px-4 flex flex-col items-center pointer-events-none"
      >
        <div className="pointer-events-auto relative flex flex-col items-center w-auto max-w-[94vw]">
          {/* Dock principal com botões */}
          <div
            className="flex flex-col items-center gap-1.5 px-4 sm:px-10 py-2 sm:py-2.5 rounded-full liquid-glass-card border border-white/15 shadow-2xl w-auto min-w-[260px] sm:min-w-[500px] md:min-w-[620px] max-w-[94vw] transition-all duration-300"
          >
            {/* Linha de Slides (Dots) dos Versículos no Estilo Liquid Glass */}
            <div className="flex items-center justify-center gap-1.5 px-2 py-0.5 w-full max-w-[85vw] sm:max-w-xl md:max-w-2xl overflow-x-auto no-scrollbar scroll-smooth">
              {verses.map((v, idx) => {
                const isActive = idx === currentVerseIndex;
                return (
                  <button
                    key={v.verse}
                    id={`pulpit-dot-${idx}`}
                    onClick={() => {
                      setCurrentVerseIndex(idx);
                      setProgress(0);
                    }}
                    className={`transition-all duration-200 rounded-full flex-shrink-0 cursor-pointer ${
                      isActive
                        ? "w-6 h-1.5 bg-primary shadow-[0_0_10px_hsl(var(--primary)/0.8)] scale-105"
                        : "w-1.5 h-1.5 bg-muted-foreground/30 hover:bg-primary/70 hover:scale-150"
                    }`}
                    title={`Ir para Versículo ${v.verse}`}
                  />
                );
              })}
            </div>

            {/* Controles Circulares Centrais e Botão de 3 Pontinhos no Estilo Liquid Glass */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Botão Anterior */}
              <button
                onClick={handlePrevVerse}
                disabled={currentVerseIndex === 0 && currentChapter === 1}
                className="h-8.5 w-8.5 sm:h-9 sm:w-9 flex items-center justify-center rounded-full liquid-glass-pill text-muted-foreground hover:text-foreground transition-all duration-200 hover:scale-110 active:scale-90 shadow-xs disabled:opacity-20 disabled:pointer-events-none cursor-pointer"
                title="Versículo Anterior (←)"
              >
                <ChevronLeft className="h-4 w-4 stroke-[2.2]" />
              </button>

              {/* Botão Central Play / Pause Circular em Destaque no Estilo Liquid Glass */}
              <button
                onClick={togglePlay}
                className={`h-9.5 w-9.5 sm:h-10 sm:w-10 flex items-center justify-center rounded-full transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer ${
                  isPlaying
                    ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.6)] ring-2 ring-primary/40"
                    : "bg-primary/20 hover:bg-primary/30 border border-primary/50 text-primary-foreground hover:text-white shadow-xs hover:shadow-[0_0_16px_hsl(var(--primary)/0.4)]"
                }`}
                title={isPlaying ? "Pausar reprodução (Espaço)" : "Reproduzir automaticamente (Espaço)"}
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current translate-x-0.5" />
                )}
              </button>

              {/* Botão Próximo */}
              <button
                onClick={handleNextVerse}
                className="h-8.5 w-8.5 sm:h-9 sm:w-9 flex items-center justify-center rounded-full liquid-glass-pill text-muted-foreground hover:text-foreground transition-all duration-200 hover:scale-110 active:scale-90 shadow-xs cursor-pointer"
                title="Próximo Versículo (→)"
              >
                <ChevronRight className="h-4 w-4 stroke-[2.2]" />
              </button>

              {/* Botão de 3 Pontinhos para Outras Opções */}
              <button
                ref={moreButtonRef}
                onClick={handleToggleMoreMenu}
                className={`h-8 w-8 sm:h-8.5 sm:w-8.5 flex items-center justify-center rounded-full transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer ${
                  showMoreMenu
                    ? "bg-primary text-primary-foreground border border-primary shadow-[0_0_14px_hsl(var(--primary)/0.5)]"
                    : "liquid-glass-pill text-muted-foreground hover:text-foreground shadow-xs"
                }`}
                title="Mais Opções de Apresentação"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Barra de Progresso Visível preenchendo até o final (sem textos adicionais) */}
            <div
              className="w-full max-w-[260px] sm:max-w-[340px] md:max-w-[420px] flex items-center px-1 pt-1 pb-0.5 cursor-pointer group/time"
              title={isPlaying ? `Reproduzindo (${autoPlayInterval}s)` : "Clique para reproduzir (Espaço)"}
              onClick={togglePlay}
            >
              <div className="relative w-full h-1.5 sm:h-2 bg-gradient-to-r from-[#091528] to-[#0c1e38] border border-white/10 rounded-full overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-600 via-sky-500 to-primary shadow-[0_0_10px_hsl(var(--primary)/0.8)] transition-[width] duration-75 ease-linear"
                  style={{
                    width: `${Math.min(100, Math.max(0, isPlaying ? progress : 0))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── MODAL DE ATALHOS DE TECLADO (DESIGN LIMPO E MINIMALISTA) ── */}
      <AnimatePresence>
        {showShortcutsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-3xl liquid-glass-card border border-white/20 text-foreground p-5 sm:p-6 shadow-2xl space-y-4 bg-slate-900/98"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/20 text-primary">
                    <Keyboard className="h-4 w-4" />
                  </div>
                  <h3 className="font-serif font-bold text-base tracking-wide text-foreground">
                    {language === "en" ? "Keyboard Shortcuts" : "Comandos pelo Teclado"}
                  </h3>
                </div>
                <button
                  onClick={() => setShowShortcutsModal(false)}
                  className="rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all duration-150 hover:scale-105 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  { label: language === "en" ? "Next verse" : "Próximo versículo", key: language === "en" ? "→ or Enter" : "→ ou Enter" },
                  { label: language === "en" ? "Previous verse" : "Versículo anterior", key: language === "en" ? "← or Backspace" : "← ou Backspace" },
                  { label: "Play / Pause", key: language === "en" ? "Space / P" : "Espaço / P" },
                  { label: language === "en" ? "Fullscreen" : "Tela Cheia", key: "F" },
                  { label: language === "en" ? "Larger font" : "Aumentar letra", key: "+ / =" },
                  { label: language === "en" ? "Smaller font" : "Diminuir letra", key: "- / _" },
                  { label: language === "en" ? "Toggle theme" : "Alternar tema", key: "T" },
                  { label: language === "en" ? "Serif / Sans" : "Fonte Serifa/Sans", key: "S" },
                  { label: language === "en" ? "First verse" : "Primeiro versículo", key: "Home" },
                  { label: language === "en" ? "Exit presentation" : "Sair da apresentação", key: "Esc" },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.07] transition-colors"
                  >
                    <span className="text-zinc-300 font-medium text-[11px] truncate pr-2">{s.label}</span>
                    <kbd className="px-2 py-0.5 rounded-lg bg-black/40 border border-white/10 font-mono text-[11px] font-semibold text-sky-400 shadow-xs shrink-0 whitespace-nowrap">
                      {s.key}
                    </kbd>
                  </div>
                ))}
              </div>

              <div className="pt-1">
                <button
                  onClick={() => setShowShortcutsModal(false)}
                  className="w-full py-2.5 rounded-full border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-foreground font-medium text-xs transition-all duration-150 hover:scale-[1.01] active:scale-98 cursor-pointer shadow-xs"
                >
                  {language === "en" ? "Close" : "Fechar"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL SELETOR RÁPIDO DE LIVRO E CAPÍTULO (DESIGN LIMPO 2 COLUNAS) ── */}
      <AnimatePresence>
        {showBookSelector && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-3xl liquid-glass-card border border-white/20 bg-slate-900/98 text-foreground shadow-2xl overflow-hidden"
            >
              {/* Header Fixo */}
              <div className="flex items-center justify-between border-b border-white/10 px-5 sm:px-6 py-3.5 flex-shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/20 text-primary">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <h3 className="font-serif font-bold text-base tracking-wide text-foreground">
                    {t("present_select_book_chapter")}
                  </h3>
                </div>
                <button
                  onClick={() => setShowBookSelector(false)}
                  className="rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all duration-150 hover:scale-105 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Corpo 2 Colunas Limpo: Livros à esquerda, Capítulos à direita */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 p-4 sm:p-5 flex-1 min-h-0 overflow-hidden">
                {/* Coluna 1: Livros com busca e filtros */}
                <div className="sm:col-span-6 flex flex-col min-h-0 space-y-2.5">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      value={bookSearchFilter}
                      onChange={(e) => setBookSearchFilter(e.target.value)}
                      placeholder={language === "en" ? "Search book..." : "Pesquisar livro..."}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] pl-9 pr-8 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                    />
                    {bookSearchFilter && (
                      <button
                        onClick={() => setBookSearchFilter("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 p-0.5 rounded-xl bg-black/30 border border-white/10">
                    {(["all", "old", "new"] as const).map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setBookTestamentFilter(filter)}
                        className={`flex-1 py-1 rounded-lg text-[11px] font-medium transition-all duration-150 cursor-pointer ${
                          bookTestamentFilter === filter
                            ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {filter === "all" ? (language === "en" ? "All (66)" : "Todos (66)") : filter === "old" ? (language === "en" ? "Old (39)" : "Antigo (39)") : (language === "en" ? "New (27)" : "Novo (27)")}
                      </button>
                    ))}
                  </div>

                  {/* Lista de Livros com rolagem suave e dedicada */}
                  <div className="flex-1 min-h-48 sm:min-h-0 overflow-y-auto custom-scrollbar pr-1 space-y-1">
                    {bibleBooks
                      .filter((b) => {
                        if (bookTestamentFilter !== "all" && b.testament !== bookTestamentFilter) return false;
                        if (!bookSearchFilter.trim()) return true;
                        const query = bookSearchFilter.toLowerCase();
                        return (
                          b.name.toLowerCase().includes(query) ||
                          (b.nameEn && b.nameEn.toLowerCase().includes(query)) ||
                          b.abbrev.toLowerCase().includes(query)
                        );
                      })
                      .map((b) => {
                        const isSelected = b.abbrev === currentBookAbbrev;
                        const bookDisplayName = language === "en" ? (b.nameEn || b.name) : b.name;
                        return (
                          <button
                            key={b.abbrev}
                            onClick={() => {
                              setCurrentBookAbbrev(b.abbrev);
                              setCurrentChapter(1);
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all duration-150 cursor-pointer ${
                              isSelected
                                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                                : "bg-white/[0.03] hover:bg-white/[0.08] text-foreground/90 border border-white/[0.04]"
                            }`}
                          >
                            <span className="font-medium truncate">{bookDisplayName}</span>
                            <span className={`text-[10px] shrink-0 ml-2 ${isSelected ? "text-primary-foreground/80 font-medium" : "text-muted-foreground"}`}>
                              {b.chapters} {language === "en" ? "ch." : "cap."}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Coluna 2: Capítulos do Livro Selecionado */}
                <div className="sm:col-span-6 flex flex-col min-h-0 space-y-2 sm:border-l sm:border-white/10 sm:pl-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-white/10">
                  <div className="flex items-center justify-between pb-1">
                    <span className="text-xs font-semibold text-primary truncate">
                      {language === "en" ? (book?.nameEn || book?.name) : book?.name}
                    </span>
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      {book?.chapters} {book?.chapters === 1 ? (language === "en" ? "chapter" : "capítulo") : (language === "en" ? "chapters" : "capítulos")}
                    </span>
                  </div>

                  <div className="flex-1 min-h-36 sm:min-h-0 overflow-y-auto custom-scrollbar pr-1">
                    <div className="grid grid-cols-5 gap-1.5">
                      {Array.from({ length: book?.chapters || 1 }, (_, i) => i + 1).map((c) => (
                        <button
                          key={c}
                          onClick={() => {
                            setCurrentChapter(c);
                            onNavigateChapter?.(currentBookAbbrev, c);
                            setShowBookSelector(false);
                          }}
                          className={`h-9 sm:h-10 rounded-xl text-xs font-bold transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center ${
                            c === currentChapter
                              ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                              : "bg-white/[0.04] hover:bg-white/[0.1] text-foreground border border-white/[0.06]"
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};