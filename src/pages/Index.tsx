import { useState, useEffect, useLayoutEffect, useRef, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { bibleBooks, fetchChapter, getBookByAbbrev } from "@/lib/bibleData";
import { getDailyVerseReference, type DailyVerseEntry } from "@/lib/dailyVerse";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/Header";
import TermsModal from "@/components/TermsModal";
import SecurityCaptchaModal from "@/components/SecurityCaptchaModal";
import {
  ChevronRight,
  ChevronLeft,
  Sun,
  Instagram,
  Loader2,
  BookOpen,
  Sparkles,
  Image as ImageIcon,
  CalendarHeart,
  Search,
  X,
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const TOTAL_SLIDES = 4;

const normalizeForSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const Index = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"old" | "new">("old");
  const [dailyVerse, setDailyVerse] = useState<DailyVerseEntry | null>(null);
  const [verseLoading, setVerseLoading] = useState(true);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [isBookSearchOpen, setIsBookSearchOpen] = useState(false);
  const [bookSearchQuery, setBookSearchQuery] = useState("");
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const testamentPillRef = useRef<HTMLDivElement>(null);
  const desktopSearchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchButtonRef = useRef<HTMLButtonElement>(null);

  // Alterna o painel de destaques automaticamente a cada 6,5s (pausa ao passar o mouse)
  useEffect(() => {
    if (isCarouselPaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % TOTAL_SLIDES);
    }, 6500);
    return () => clearInterval(timer);
  }, [isCarouselPaused]);

  useEffect(() => {
    setVerseLoading(true);
    const reference = getDailyVerseReference();
    const isEn = language === "en";
    const selectedTranslation = isEn ? "kjv" : "blivre";
    const book = getBookByAbbrev(reference.abbrev);
    const formattedRef = isEn
      ? reference.referenceEn || `${book?.nameEn || reference.reference} ${reference.chapter}:${reference.verse}`
      : reference.reference;

    fetchChapter(reference.abbrev, reference.chapter, selectedTranslation)
      .then((chap) => {
        const verseText = chap.verses.find((v) => v.verse === reference.verse)?.text || "";
        if (verseText) {
          setDailyVerse({
            ...reference,
            reference: formattedRef,
            text: verseText,
          });
        } else {
          setDailyVerse(reference);
        }
      })
      .catch(() => {
        setDailyVerse(reference);
      })
      .finally(() => {
        setVerseLoading(false);
      });
  }, [language]);

  useLayoutEffect(() => {
    if (!isBookSearchOpen) return;
    const isDesktop = window.matchMedia("(min-width: 640px)").matches;
    const targetInput = isDesktop ? desktopSearchInputRef.current : mobileSearchInputRef.current;
    if (targetInput) {
      targetInput.focus({ preventScroll: true });
    }
  }, [isBookSearchOpen]);

  useEffect(() => {
    if (!isBookSearchOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setBookSearchQuery("");
        setIsBookSearchOpen(false);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      const inTestamentPill = testamentPillRef.current?.contains(target);
      const inDesktop = desktopSearchContainerRef.current?.contains(target);
      const inMobile = mobileSearchContainerRef.current?.contains(target);
      const inMobileBtn = mobileSearchButtonRef.current?.contains(target);
      if (!inTestamentPill && !inDesktop && !inMobile && !inMobileBtn && !bookSearchQuery.trim()) {
        setIsBookSearchOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isBookSearchOpen, bookSearchQuery]);

  const displayedBooks = useMemo(() => {
    const query = normalizeForSearch(bookSearchQuery);
    return bibleBooks.filter((book) => {
      if (book.testament !== activeTab) return false;
      if (!query) return true;
      const ptName = normalizeForSearch(book.name);
      const enName = normalizeForSearch(book.nameEn || "");
      const abbrev = normalizeForSearch(book.abbrev);
      return ptName.includes(query) || enName.includes(query) || abbrev.includes(query);
    });
  }, [activeTab, bookSearchQuery]);

  const slideBadges = [
    { icon: Sun, label: t("verse_of_the_day"), mobileLabel: t("verse_of_the_day") },
    {
      icon: BookOpen,
      label: t("thousands_verses"),
      mobileLabel: language === "en" ? "Holy Bible" : "Bíblia Sagrada",
    },
    {
      icon: Sparkles,
      label: t("ai_dictionary_title"),
      mobileLabel: language === "en" ? "Dictionary & AI" : "Dicionário e IA",
    },
    { icon: CalendarHeart, label: t("devotionals_plans_badge"), mobileLabel: t("devotionals_plans_badge") },
  ];

  const CurrentSlideIcon = slideBadges[activeSlide].icon;

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0 relative select-none overflow-x-clip">
      <Header />

      {/* Efeito de iluminação sutil de fundo idêntico ao das outras abas (sem filter: blur pesado para GPU mobile) */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[850px] overflow-hidden select-none z-0">
        <div
          className="absolute left-1/2 top-[320px] -translate-x-1/2 -translate-y-1/2 w-[130vw] max-w-[1050px] h-[620px] rounded-full opacity-65 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 68% 52% at 50% 50%, rgba(14, 116, 224, 0.28) 0%, rgba(2, 132, 199, 0.14) 38%, rgba(2, 132, 199, 0.04) 60%, transparent 76%)",
          }}
        />
      </div>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/5 px-4 py-5 sm:py-12 flex items-center justify-center z-10">
        <div className="container relative z-10 mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            style={{
              background:
                "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
            }}
            className="liquid-glass-card rounded-[24px] sm:rounded-[2rem] px-5 py-7 sm:px-14 sm:py-14 mx-auto w-full max-w-[720px] text-center border border-white/10 sm:backdrop-blur-xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)]"
          >
            <img
              src="/icons/logo2.png"
              alt="Logo Biblia Online"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              className="mx-auto mb-4 h-14 w-14 object-contain transition-opacity duration-300 pointer-events-none select-none no-copy-logo"
            />
            <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl lg:text-5xl">
              Biblia Online
            </h1>
            <p className="mx-auto mt-3.5 max-w-md font-serif text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t("hero_subtitle")}
            </p>
            <p className="mx-auto mt-2 text-xs font-semibold text-accent">
              {t("created_by")}
            </p>
            <button
              type="button"
              onClick={() => setIsSecurityModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-accent-foreground transition-transform hover:scale-105 active:scale-95 liquid-btn cursor-pointer"
            >
              <Instagram className="h-4 w-4" />
              {t("subscribe")}
            </button>
          </motion.div>
        </div>
      </section>

      {/* Dynamic Rotating Highlights Panel */}
      <section className="container mx-auto px-4 py-3.5 sm:py-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          onMouseEnter={() => setIsCarouselPaused(true)}
          onMouseLeave={() => setIsCarouselPaused(false)}
          onFocus={() => setIsCarouselPaused(true)}
          onBlur={() => setIsCarouselPaused(false)}
          style={{
            background:
              "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
          }}
          className="liquid-glass-card highlights-panel-card relative overflow-hidden rounded-[22px] sm:rounded-[2rem] p-4 sm:p-7 border border-white/10 sm:backdrop-blur-xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] w-full max-w-5xl mx-auto"
        >
          {/* Linha de reflexo sutil no topo */}
          <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

          {/* Header Controls Bar */}
          <div className="mb-3.5 sm:mb-5 flex items-center justify-between gap-2 sm:gap-3 border-b border-white/5 pb-3 sm:pb-3.5">
            {/* Slide Badge Pill */}
            <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-white/5 px-2.5 sm:px-3 py-1 border border-white/10 min-w-0 max-w-full">
              <CurrentSlideIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-accent shrink-0" />
              <span className="font-sans text-[10px] sm:text-[11px] font-bold uppercase tracking-normal sm:tracking-wider text-accent whitespace-nowrap truncate">
                <span className="sm:hidden">{slideBadges[activeSlide].mobileLabel}</span>
                <span className="hidden sm:inline">{slideBadges[activeSlide].label}</span>
              </span>
            </div>

            {/* Navigation Indicators & Buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="flex items-center gap-1 sm:gap-1.5 mr-0.5 sm:mr-1">
                {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer touch-manipulation ${
                      activeSlide === idx
                        ? "w-4 sm:w-5 bg-accent shadow-xs shadow-accent/50"
                        : "w-1.5 bg-white/20 [@media(hover:hover)]:hover:bg-white/40"
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5 sm:gap-1">
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev === 0 ? TOTAL_SLIDES - 1 : prev - 1))}
                  aria-label="Slide anterior"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.04] border border-white/10 text-muted-foreground [@media(hover:hover)]:hover:bg-white/10 [@media(hover:hover)]:hover:text-foreground active:bg-white/15 active:text-foreground transition-all duration-150 active:scale-95 cursor-pointer touch-manipulation"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % TOTAL_SLIDES)}
                  aria-label="Próximo slide"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.04] border border-white/10 text-muted-foreground [@media(hover:hover)]:hover:bg-white/10 [@media(hover:hover)]:hover:text-foreground active:bg-white/15 active:text-foreground transition-all duration-150 active:scale-95 cursor-pointer touch-manipulation"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Slide Content with AnimatePresence */}
          <div className="min-h-[164px] sm:min-h-[136px] md:min-h-[96px] flex flex-col justify-center">
            <AnimatePresence mode="wait">
              {activeSlide === 0 && (
                <motion.div
                  key="slide-0"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                >
                  {verseLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground py-3">
                      <Loader2 className="h-4 w-4 animate-spin text-accent" />
                      <span className="text-xs">
                        {language === "en" ? "Loading verse of the day..." : "Carregando versículo do dia..."}
                      </span>
                    </div>
                  ) : !dailyVerse ? (
                    <div className="py-3 text-xs text-muted-foreground">
                      {language === "en"
                        ? "Internet connection required to load daily verse."
                        : "Conecte-se à internet para carregar o versículo do dia."}
                    </div>
                  ) : (
                    <div className="space-y-3.5 sm:space-y-4">
                      <blockquote className="font-serif text-[15px] italic leading-relaxed text-foreground sm:text-lg">
                        "{dailyVerse.text}"
                      </blockquote>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5 sm:pt-1">
                        <p className="text-xs font-semibold text-accent tracking-wide">
                          — {dailyVerse.reference}
                        </p>
                        <div className="grid grid-cols-2 gap-2 w-full sm:flex sm:w-auto sm:flex-wrap sm:items-center shrink-0">
                          <Link
                            to={`/livro/${dailyVerse.abbrev}/${dailyVerse.chapter}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/[0.06] [@media(hover:hover)]:hover:bg-white/[0.12] border border-white/12 [@media(hover:hover)]:hover:border-sky-400/45 active:bg-white/[0.14] min-h-[40px] sm:min-h-0 px-3 sm:px-4 py-2 text-xs font-semibold text-foreground/95 [@media(hover:hover)]:hover:text-white transition-all duration-200 active:scale-[0.98] whitespace-nowrap touch-manipulation"
                          >
                            <BookOpen className="h-3.5 w-3.5 shrink-0 text-accent" />
                            <span className="truncate">{t("read_chapter")}</span>
                          </Link>
                          <Link
                            to={`/criar?ref=${encodeURIComponent(dailyVerse.reference)}&text=${encodeURIComponent(dailyVerse.text || "")}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/[0.06] [@media(hover:hover)]:hover:bg-white/[0.12] border border-white/12 [@media(hover:hover)]:hover:border-sky-400/45 active:bg-white/[0.14] min-h-[40px] sm:min-h-0 px-3 sm:px-4 py-2 text-xs font-semibold text-foreground/95 [@media(hover:hover)]:hover:text-white transition-all duration-200 active:scale-[0.98] whitespace-nowrap touch-manipulation"
                          >
                            <ImageIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
                            <span className="truncate">{t("create_page_verse")}</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {activeSlide === 1 && (
                <motion.div
                  key="slide-1"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 md:gap-8"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif text-[17px] sm:text-xl font-bold text-foreground leading-snug">
                      {t("thousands_verses_sub")}
                    </h3>
                    <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
                      {t("thousands_verses_desc")}
                    </p>
                  </div>
                  <div className="w-full md:w-auto shrink-0">
                    <Link
                      to="/livro/gn/1"
                      className="flex md:inline-flex w-full md:w-auto items-center justify-center gap-2 rounded-full bg-white/[0.06] [@media(hover:hover)]:hover:bg-white/[0.12] border border-white/12 [@media(hover:hover)]:hover:border-sky-400/45 active:bg-white/[0.14] min-h-[42px] md:min-h-0 px-4 py-2.5 md:py-2 text-xs font-semibold text-foreground/95 [@media(hover:hover)]:hover:text-white transition-all duration-200 active:scale-[0.98] whitespace-nowrap touch-manipulation"
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0 text-accent" />
                      <span className="truncate">{t("start_reading_genesis")}</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  </div>
                </motion.div>
              )}

              {activeSlide === 2 && (
                <motion.div
                  key="slide-2"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 md:gap-8"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif text-[17px] sm:text-xl font-bold text-foreground leading-snug">
                      {t("ai_dictionary_sub")}
                    </h3>
                    <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
                      {t("ai_dictionary_desc")}
                    </p>
                  </div>
                  <div className="w-full md:w-auto shrink-0">
                    <Link
                      to="/ia"
                      className="flex md:inline-flex w-full md:w-auto items-center justify-center gap-2 rounded-full bg-white/[0.06] [@media(hover:hover)]:hover:bg-white/[0.12] border border-white/12 [@media(hover:hover)]:hover:border-sky-400/45 active:bg-white/[0.14] min-h-[42px] md:min-h-0 px-4 py-2.5 md:py-2 text-xs font-semibold text-foreground/95 [@media(hover:hover)]:hover:text-white transition-all duration-200 active:scale-[0.98] whitespace-nowrap touch-manipulation"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" />
                      <span className="truncate">{t("access_ai")}</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  </div>
                </motion.div>
              )}

              {activeSlide === 3 && (
                <motion.div
                  key="slide-3"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 md:gap-8"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif text-[17px] sm:text-xl font-bold text-foreground leading-snug">
                      {t("devotionals_plans_sub")}
                    </h3>
                    <p className="mt-1.5 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
                      {t("devotionals_plans_desc")}
                    </p>
                  </div>
                  <div className="w-full md:w-auto shrink-0">
                    <Link
                      to="/devocional"
                      className="flex md:inline-flex w-full md:w-auto items-center justify-center gap-2 rounded-full bg-white/[0.06] [@media(hover:hover)]:hover:bg-white/[0.12] border border-white/12 [@media(hover:hover)]:hover:border-sky-400/45 active:bg-white/[0.14] min-h-[42px] md:min-h-0 px-4 py-2.5 md:py-2 text-xs font-semibold text-foreground/95 [@media(hover:hover)]:hover:text-white transition-all duration-200 active:scale-[0.98] whitespace-nowrap touch-manipulation"
                    >
                      <CalendarHeart className="h-3.5 w-3.5 shrink-0 text-accent" />
                      <span className="truncate">{t("explore_devotionals_cta")}</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </section>

      {/* Book List with Ambient Glow Light */}
      <section className="container mx-auto iphone-duo-container safe-area-inset-padding px-4 py-4 sm:py-6 relative z-10">
        {/* Efeito de iluminação sutil de fundo sem filter: blur(60px) para evitar atraso de composição no celular */}
        <div
          className={`pointer-events-none absolute inset-0 select-none -z-10 transition-opacity duration-300 ${
            bookSearchQuery.trim() ? "opacity-0" : "opacity-100"
          }`}
        >
          <div
            className="absolute left-1/2 top-[260px] -translate-x-1/2 -translate-y-1/2 w-[130vw] max-w-[1100px] h-[720px] rounded-full opacity-65 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 68% 52% at 50% 50%, rgba(14, 116, 224, 0.28) 0%, rgba(2, 132, 199, 0.14) 38%, rgba(2, 132, 199, 0.04) 60%, transparent 76%)",
            }}
          />
          {displayedBooks.length > 28 && (
            <div
              className="absolute left-1/2 top-[820px] -translate-x-1/2 -translate-y-1/2 w-[130vw] max-w-[1100px] h-[720px] rounded-full opacity-55 pointer-events-none"
              style={{
                background:
                  "radial-gradient(ellipse 68% 52% at 50% 50%, rgba(14, 116, 224, 0.24) 0%, rgba(2, 132, 199, 0.12) 38%, rgba(2, 132, 199, 0.03) 60%, transparent 76%)",
              }}
            />
          )}
        </div>

        <div className="mb-4 sm:mb-6 flex flex-col items-center relative z-10">
          <div className="inline-flex max-w-full flex-col items-stretch sm:w-auto sm:items-center">
            <div className="relative flex w-full items-center justify-center gap-2 sm:w-auto sm:inline-flex sm:gap-0">
            {/* Centered Testament Pill — exact height match with search button */}
            <div
              ref={testamentPillRef}
              style={{
                background:
                  "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
              }}
              className="inline-grid grid-cols-2 h-[42px] sm:h-[46px] min-w-0 items-center gap-1 sm:gap-1.5 p-1 sm:p-1.5 rounded-full liquid-glass-pill border border-white/10 backdrop-blur-md shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] select-none"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab("old")}
                className={`relative flex h-full w-full items-center justify-center whitespace-nowrap rounded-full px-3 max-[360px]:px-2.5 sm:px-5 text-[11px] min-[390px]:text-xs sm:text-sm font-semibold transition-colors duration-200 z-10 cursor-pointer ${
                  activeTab === "old"
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                }`}
              >
                {activeTab === "old" && (
                  <motion.div
                    layoutId="activeTestamentTab"
                    className="absolute inset-0 bg-primary rounded-full -z-10 shadow-md shadow-primary/25 border border-primary/40 [box-shadow:inset_0_1px_1px_0_rgba(255,255,255,0.3),0_4px_12px_rgba(30,136,229,0.3)]"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                {t("old_testament")}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab("new")}
                className={`relative flex h-full w-full items-center justify-center whitespace-nowrap rounded-full px-3 max-[360px]:px-2.5 sm:px-5 text-[11px] min-[390px]:text-xs sm:text-sm font-semibold transition-colors duration-200 z-10 cursor-pointer ${
                  activeTab === "new"
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                }`}
              >
                {activeTab === "new" && (
                  <motion.div
                    layoutId="activeTestamentTab"
                    className="absolute inset-0 bg-primary rounded-full -z-10 shadow-md shadow-primary/25 border border-primary/40 [box-shadow:inset_0_1px_1px_0_rgba(255,255,255,0.3),0_4px_12px_rgba(30,136,229,0.3)]"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                {t("new_testament")}
              </motion.button>
            </div>

            {/* Desktop/Tablet: Anchored to the right of the centered pill, expands strictly rightward */}
            <motion.div
              ref={desktopSearchContainerRef}
              initial={false}
              animate={{ width: isBookSearchOpen ? 184 : 46 }}
              transition={{ type: "spring", stiffness: 360, damping: 30 }}
              style={{
                background:
                  "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
              }}
              className={`hidden sm:flex sm:absolute sm:left-full sm:top-1/2 sm:-translate-y-1/2 sm:ml-2.5 h-[46px] items-center overflow-hidden rounded-full liquid-glass-pill border backdrop-blur-md shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] transition-colors duration-200 ${
                isBookSearchOpen
                  ? "border-sky-400/45"
                  : "border-white/10 hover:border-sky-400/45"
              }`}
            >
              {!isBookSearchOpen ? (
                <button
                  type="button"
                  onClick={() => setIsBookSearchOpen(true)}
                  aria-label={t("book_search_title")}
                  title={t("book_search_title")}
                  className="flex h-full w-full items-center justify-center text-muted-foreground hover:text-sky-400 transition-colors cursor-pointer"
                >
                  <Search className="h-[18px] w-[18px]" />
                </button>
              ) : (
                <div className="flex w-full items-center gap-2 pl-3.5 pr-2">
                  <Search className="h-4 w-4 shrink-0 text-accent" />
                  <input
                    ref={desktopSearchInputRef}
                    type="text"
                    maxLength={1000}
                    value={bookSearchQuery}
                    onChange={(e) => setBookSearchQuery(e.target.value.slice(0, 1000))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && displayedBooks.length > 0) {
                        navigate(`/livro/${displayedBooks[0].abbrev}/1`);
                      }
                    }}
                    placeholder={t("search_book_placeholder")}
                    autoComplete="off"
                    spellCheck={false}
                    className="min-w-0 flex-1 select-text bg-transparent text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setBookSearchQuery("");
                      setIsBookSearchOpen(false);
                    }}
                    aria-label={t("cancel")}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-foreground transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </motion.div>

            {/* Mobile: In-flow circular search toggle matching exact 42px pill height */}
            <button
              ref={mobileSearchButtonRef}
              type="button"
              onClick={() => {
                if (isBookSearchOpen) {
                  setBookSearchQuery("");
                  setIsBookSearchOpen(false);
                } else {
                  setIsBookSearchOpen(true);
                }
              }}
              aria-label={isBookSearchOpen ? t("cancel") : t("book_search_title")}
              aria-expanded={isBookSearchOpen}
              title={t("book_search_title")}
              style={{
                background:
                  "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
              }}
              className={`flex sm:hidden shrink-0 h-[42px] w-[42px] items-center justify-center rounded-full liquid-glass-pill border backdrop-blur-md transition-all duration-200 active:scale-95 cursor-pointer ${
                isBookSearchOpen
                  ? "border-sky-400/60 text-sky-400 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.45),0_0_16px_-3px_rgba(56,189,248,0.35),inset_0_1px_1.5px_0_rgba(255,255,255,0.22)]"
                  : "border-white/10 text-muted-foreground hover:border-sky-400/45 hover:text-sky-400 shadow-[0_4px_16px_-2px_rgba(0,0,0,0.4),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)]"
              }`}
            >
              <Search className="h-[17px] w-[17px]" />
            </button>
          </div>

          {/* Mobile expanded search bar below row — matches exact width from selector start to button end */}
          <AnimatePresence initial={false}>
            {isBookSearchOpen && (
              <motion.div
                key="mobile-book-search"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="sm:hidden mt-2 w-full"
              >
                <div
                  ref={mobileSearchContainerRef}
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(11, 25, 44, 0.9) 0%, rgba(15, 34, 60, 0.78) 50%, rgba(11, 25, 44, 0.94) 100%)",
                  }}
                  className="relative flex h-[42px] w-full items-center gap-2.5 rounded-full liquid-glass-pill border border-sky-400/45 focus-within:border-sky-400/75 pl-3.5 pr-1.5 backdrop-blur-md shadow-[0_4px_20px_-2px_rgba(0,0,0,0.45),0_0_18px_-4px_rgba(56,189,248,0.18),inset_0_1px_1.5px_0_rgba(255,255,255,0.22)] focus-within:shadow-[0_6px_22px_-2px_rgba(0,0,0,0.5),0_0_22px_-3px_rgba(56,189,248,0.3),inset_0_1px_1.5px_0_rgba(255,255,255,0.28)] transition-all duration-200"
                >
                  <div className="pointer-events-none absolute inset-x-5 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                  <Search className="h-4 w-4 shrink-0 text-sky-400" />
                  <input
                    ref={mobileSearchInputRef}
                    type="search"
                    inputMode="search"
                    enterKeyHint="search"
                    maxLength={1000}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={bookSearchQuery}
                    onChange={(e) => setBookSearchQuery(e.target.value.slice(0, 1000))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        if (displayedBooks.length === 1) {
                          navigate(`/livro/${displayedBooks[0].abbrev}/1`);
                        } else {
                          e.currentTarget.blur();
                        }
                      }
                    }}
                    placeholder={t("search_book_placeholder")}
                    className="min-w-0 flex-1 select-text bg-transparent text-[16px] leading-normal text-foreground placeholder:text-slate-400/75 focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                  />
                  {bookSearchQuery.trim() && (
                    <span className="shrink-0 text-[11px] font-semibold tabular-nums text-sky-400/85 px-1">
                      {displayedBooks.length}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (bookSearchQuery) {
                        setBookSearchQuery("");
                        mobileSearchInputRef.current?.focus({ preventScroll: true });
                      } else {
                        setIsBookSearchOpen(false);
                      }
                    }}
                    aria-label={t("cancel")}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-foreground active:scale-90 transition-all cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          </div>
        </div>

        <div className={isBookSearchOpen ? "min-h-[240px] relative z-10" : "relative z-10"}>
        {displayedBooks.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            {t("no_book_found")}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {displayedBooks.map((book) => {
              const displayName = language === "en" ? book.nameEn || book.name : book.name;
              return (
                <Link
                  key={book.abbrev}
                  to={`/livro/${book.abbrev}/1`}
                  className="book-grid-card book-index-card group relative flex min-h-[58px] sm:min-h-[64px] items-center justify-between gap-2.5 overflow-hidden rounded-2xl px-3.5 py-3 sm:px-4 sm:py-3.5 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-sky-400/70"
                >
                  <span
                    aria-hidden="true"
                    className="book-index-rim pointer-events-none absolute inset-x-3.5 top-0 h-px transition-opacity duration-200"
                  />
                  <span
                    aria-hidden="true"
                    className="book-index-sheen pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                  />
                  <div className="relative z-10 min-w-0 flex-1">
                    <p className="book-index-title truncate text-[14px] sm:text-[15px] font-semibold tracking-[-0.01em] text-foreground transition-colors duration-200">
                      {displayName}
                    </p>
                    <p className="mt-0.5 text-[11px] sm:text-xs font-medium text-muted-foreground/90 tabular-nums">
                      {book.chapters} {t("chapters_count")}
                    </p>
                  </div>
                  <span className="book-index-chevron relative z-10 flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-200">
                    <ChevronRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-12 border-t border-border/30 text-center">
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs text-muted-foreground font-medium">
            {t("all_rights_reserved")}
          </p>
          <button
            type="button"
            onClick={() => setIsTermsOpen(true)}
            className="text-[11px] text-accent hover:text-accent/80 transition-all font-bold hover:underline underline-offset-4 cursor-pointer"
          >
            {t("terms_privacy")}
          </button>
        </div>
      </footer>

      <TermsModal isOpen={isTermsOpen} onClose={() => setIsTermsOpen(false)} />
      <SecurityCaptchaModal isOpen={isSecurityModalOpen} onClose={() => setIsSecurityModalOpen(false)} />
    </div>
  );
};

export default Index;
