import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useParams, Link, useNavigate } from "react-router-dom";
import { fetchChapter, getBookByAbbrev, bibleBooks, translations, type VerseData } from "@/lib/bibleData";
import { addFavorite, removeFavorite, isFavorite } from "@/lib/favorites";
import {
  getHighlight, setHighlight, removeHighlight, highlightColors,
  getNote, setNote, removeNote, type HighlightColor,
} from "@/lib/annotations";
import Header from "@/components/Header";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft, ChevronRight, Sparkles, Loader2, Heart,
  Highlighter, StickyNote, X, Trash2, Languages, BookOpen, WifiOff, Download, Share2, RotateCw, Presentation,
  Volume2, VolumeX, Play, Pause, SkipForward, SkipBack, Type, Minus, Plus, AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { PulpitMode } from "@/components/PulpitMode";
import { BetaGate } from "@/components/BetaGate";
import { useLanguage } from "@/contexts/LanguageContext";
import { isPWAMode } from "@/services/biometricAuthService";
import { useIsMobile } from "@/hooks/use-mobile";
import { BiblicalAIOrbitalLoader } from "@/components/BiblicalAIOrbitalLoader";
import { translateVersesAI, checkAndIncrementQuota } from "@/services/translationService";
import { askDictionaryAI } from "@/services/aiService";
import { checkAndIncrementUsage } from "@/services/usageService";
import { shareBibleText } from "@/lib/downloadUtils";
import { GENERIC_AI_ERROR_MESSAGE } from "@/lib/errorUtils";
import VoiceInputButton from "@/components/VoiceInputButton";
import { useAppSettings } from "@/services/appSettingsService";
import {
  getReaderFontSizeStorageKey,
  loadKeyFromSupabase,
  syncKeyToSupabase
} from "@/services/userSyncService";

type ReaderFontSize = "sm" | "md" | "lg" | "xl" | "2xl";
const READER_FONT_ORDER: ReaderFontSize[] = ["sm", "md", "lg", "xl", "2xl"];
const isValidFontSize = (v: string | null): v is ReaderFontSize =>
  v === "sm" || v === "md" || v === "lg" || v === "xl" || v === "2xl";

const Reader = () => {
  const { abbrev, chapter } = useParams<{ abbrev: string; chapter: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user: authUser } = useAuth();
  const { t, language } = useLanguage();
  const tRef = useRef(t);
  tRef.current = t;

  const book = getBookByAbbrev(abbrev || "");
  const chapterNum = parseInt(chapter || "1");

  const [verses, setVerses] = useState<VerseData[]>([]);
  const [bilingualVerses, setBilingualVerses] = useState<VerseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [bilingualLoading, setBilingualLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedVerses, setSelectedVerses] = useState<Set<number>>(new Set());
  const [favSet, setFavSet] = useState<Set<number>>(new Set());
  const [translation, setTranslation] = useState(() => (language === "en" ? "kjv" : "almeida"));

  // Sincroniza a versão da Bíblia padrão somente quando o usuário troca o idioma geral do aplicativo
  const prevLanguageRef = useRef(language);
  useEffect(() => {
    if (prevLanguageRef.current !== language) {
      prevLanguageRef.current = language;
      if (language === "en") {
        setTranslation("kjv");
      } else if (language === "pt") {
        setTranslation("almeida");
      }
    }
  }, [language]);
  const [bilingual, setBilingual] = useState(false);
  
  // Controle de paginação suave/on-demand para carregar capítulos por demanda
  const [visibleLimit, setVisibleLimit] = useState(25);
  const loaderRef = useRef<HTMLDivElement | null>(null);

  // Modo Púlpito (Apresentação Sagrada e Projeção)
  const { presentationModeEnabled } = useAppSettings();
  const isPWA = isPWAMode();
  const isMobile = useIsMobile();
  const hidePresentation = isPWA || isMobile || !presentationModeEnabled;
  const [showPulpitMode, setShowPulpitMode] = useState(false);
  const [pulpitStartVerse, setPulpitStartVerse] = useState<number>(1);

  // Tamanho da Fonte (Acessibilidade salva por conta)
  const fontOrder = READER_FONT_ORDER;

  const [fontSize, setFontSize] = useState<ReaderFontSize>(() => {
    const accountKey = getReaderFontSizeStorageKey(authUser?.sub);
    const saved = localStorage.getItem(accountKey);
    if (isValidFontSize(saved)) return saved;
    if (!authUser?.sub) {
      const legacy = localStorage.getItem("biblia_reader_font_size");
      if (isValidFontSize(legacy)) return legacy;
    }
    return "md";
  });

  useEffect(() => {
    let active = true;
    const accountKey = getReaderFontSizeStorageKey(authUser?.sub);

    const readFromLocal = () => {
      const saved = localStorage.getItem(accountKey);
      if (isValidFontSize(saved)) {
        if (active) setFontSize(saved);
      } else if (!authUser?.sub) {
        const legacy = localStorage.getItem("biblia_reader_font_size");
        if (active) setFontSize(isValidFontSize(legacy) ? legacy : "md");
      } else {
        if (active) setFontSize("md");
      }
    };

    readFromLocal();

    if (authUser?.sub) {
      loadKeyFromSupabase("BIBLE_READER_FONT_SIZE", accountKey)
        .then(() => {
          if (active) readFromLocal();
        })
        .catch(() => {});
    }

    const handleSynced = () => readFromLocal();
    window.addEventListener("biblia-reader-font-synced", handleSynced);
    return () => {
      active = false;
      window.removeEventListener("biblia-reader-font-synced", handleSynced);
    };
  }, [authUser?.sub]);

  const changeFontSize = (delta: number) => {
    const currentIndex = fontOrder.indexOf(fontSize);
    const newIndex = Math.max(0, Math.min(fontOrder.length - 1, currentIndex + delta));
    const newSize = fontOrder[newIndex];
    setFontSize(newSize);
    const accountKey = getReaderFontSizeStorageKey(authUser?.sub);
    localStorage.setItem(accountKey, newSize);
    if (!authUser?.sub) {
      localStorage.setItem("biblia_reader_font_size", newSize);
    } else {
      syncKeyToSupabase("BIBLE_READER_FONT_SIZE", newSize).catch(() => {});
    }
  };

  // Leitura Falada (Text-to-Speech / Áudio)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isAudioPaused, setIsAudioPaused] = useState(false);
  const [audioVerseNum, setAudioVerseNum] = useState<number | null>(null);
  const [audioRate, setAudioRate] = useState<number>(1.0);

  const getNextChapterLocation = useCallback((currentAbbrev?: string, currentChapNum?: number) => {
    if (!currentAbbrev || !currentChapNum) return null;
    const currentBook = bibleBooks.find(b => b.abbrev.toLowerCase() === currentAbbrev.toLowerCase());
    if (!currentBook) return null;

    if (currentChapNum < currentBook.chapters) {
      return { abbrev: currentBook.abbrev, chapter: currentChapNum + 1 };
    }

    const currentBookIdx = bibleBooks.findIndex(b => b.abbrev.toLowerCase() === currentAbbrev.toLowerCase());
    if (currentBookIdx !== -1 && currentBookIdx < bibleBooks.length - 1) {
      const nextBook = bibleBooks[currentBookIdx + 1];
      return { abbrev: nextBook.abbrev, chapter: 1 };
    }

    return null;
  }, []);

  const stopAudioReading = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
    setIsAudioPaused(false);
    setAudioVerseNum(null);
  }, []);

  const speakVerse = useCallback((verseIdx: number, allVerses: VerseData[], langCode: string, rate: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast({ title: t("audio_reader_unsupported"), variant: "destructive" });
      return;
    }

    if (verseIdx >= allVerses.length) {
      const nextLoc = getNextChapterLocation(abbrev, chapterNum);
      if (nextLoc) {
        navigate(`/livro/${nextLoc.abbrev}/${nextLoc.chapter}`);
      } else {
        stopAudioReading();
      }
      return;
    }

    window.speechSynthesis.cancel();

    const targetVerse = allVerses[verseIdx];
    setAudioVerseNum(targetVerse.verse);

    // Auto-scroll target verse into view
    const el = document.getElementById(`verse-item-${targetVerse.verse}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    const textToSpeak = `${targetVerse.verse}. ${targetVerse.text.trim()}`;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = langCode;
    utterance.rate = rate;

    utterance.onend = () => {
      speakVerse(verseIdx + 1, allVerses, langCode, rate);
    };

    utterance.onerror = (e) => {
      if (e.error !== "canceled" && e.error !== "interrupted") {
        console.warn("Speech error:", e);
        stopAudioReading();
      }
    };

    window.speechSynthesis.speak(utterance);
  }, [stopAudioReading, getNextChapterLocation, abbrev, chapterNum, navigate, toast, t]);

  const lastSpokenChapterRef = useRef<string>("");

  const startAudioReading = (startVerseNumber?: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast({ title: t("audio_reader_unsupported"), variant: "destructive" });
      return;
    }

    if (isPlayingAudio && !isAudioPaused) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsAudioPaused(true);
      return;
    }

    if (isPlayingAudio && isAudioPaused) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      const langCode = (translation === "kjv" || translation === "web" || translation === "bbe") ? "en-US" : "pt-BR";
      const currentIdx = audioVerseNum ? Math.max(0, verses.findIndex(v => v.verse === audioVerseNum)) : 0;
      setIsAudioPaused(false);
      speakVerse(currentIdx, verses, langCode, audioRate);
      return;
    }

    const langCode = (translation === "kjv" || translation === "web" || translation === "bbe") ? "en-US" : "pt-BR";
    const startIdx = startVerseNumber
      ? Math.max(0, verses.findIndex(v => v.verse === startVerseNumber))
      : 0;

    lastSpokenChapterRef.current = `${abbrev}:${chapterNum}`;
    setIsPlayingAudio(true);
    setIsAudioPaused(false);
    speakVerse(startIdx, verses, langCode, audioRate);
  };

  const handleSkipAudio = (direction: "prev" | "next") => {
    if (!isPlayingAudio || audioVerseNum === null) return;
    const currentIdx = verses.findIndex(v => v.verse === audioVerseNum);
    if (currentIdx === -1) return;

    const newIdx = direction === "next" ? currentIdx + 1 : Math.max(0, currentIdx - 1);
    if (newIdx < verses.length) {
      const langCode = (translation === "kjv" || translation === "web" || translation === "bbe") ? "en-US" : "pt-BR";
      setIsAudioPaused(false);
      speakVerse(newIdx, verses, langCode, audioRate);
    } else {
      const nextLoc = getNextChapterLocation(abbrev, chapterNum);
      if (nextLoc) {
        navigate(`/livro/${nextLoc.abbrev}/${nextLoc.chapter}`);
      } else {
        stopAudioReading();
      }
    }
  };

  const handleChangeAudioRate = (newRate: number) => {
    setAudioRate(newRate);
    if (isPlayingAudio && audioVerseNum !== null) {
      const currentIdx = verses.findIndex(v => v.verse === audioVerseNum);
      const langCode = (translation === "kjv" || translation === "web" || translation === "bbe") ? "en-US" : "pt-BR";
      setIsAudioPaused(false);
      speakVerse(currentIdx !== -1 ? currentIdx : 0, verses, langCode, newRate);
    }
  };

  // Auto-continuação da leitura em áudio quando o capítulo avança
  useEffect(() => {
    const chapterKey = `${abbrev}:${chapterNum}`;
    if (isPlayingAudio && !isAudioPaused && !loading && verses.length > 0 && lastSpokenChapterRef.current !== chapterKey) {
      lastSpokenChapterRef.current = chapterKey;
      const langCode = (translation === "kjv" || translation === "web" || translation === "bbe") ? "en-US" : "pt-BR";
      const timer = setTimeout(() => {
        speakVerse(0, verses, langCode, audioRate);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [abbrev, chapterNum, loading, verses, isPlayingAudio, isAudioPaused, translation, audioRate, speakVerse]);

  const [activeVerse, setActiveVerse] = useState<number | null>(null);
  const [noteText, setNoteText] = useState("");
  const [showNoteInput, setShowNoteInput] = useState<number | null>(null);
  const [highlightsMap, setHighlightsMap] = useState<Record<number, HighlightColor>>({});
  const [notesMap, setNotesMap] = useState<Record<number, string>>({});
  const [dictVerse, setDictVerse] = useState<number | null>(null);
  const [dictContent, setDictContent] = useState("");
  const [dictLoading, setDictLoading] = useState(false);
  const [dictError, setDictError] = useState(false);
  const [dictMode, setDictMode] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [retryCount, setRetryCount] = useState(0);
  const chapterStripRef = useRef<HTMLDivElement | null>(null);

  const scrollStrip = (direction: 'left' | 'right') => {
    if (chapterStripRef.current) {
      const scrollAmount = direction === 'left' ? -220 : 220;
      chapterStripRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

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

  useEffect(() => {
    if (chapterStripRef.current) {
      const activeEl = chapterStripRef.current.querySelector<HTMLElement>('[data-active="true"]');
      if (activeEl) {
        const strip = chapterStripRef.current;
        const targetLeft = activeEl.offsetLeft - strip.offsetWidth / 2 + activeEl.offsetWidth / 2;
        strip.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    }
  }, [chapterNum, abbrev]);

  const loadHighlightsAndNotes = useCallback(() => {
    if (!abbrev) return;
    const hMap: Record<number, HighlightColor> = {};
    const nMap: Record<number, string> = {};
    for (let i = 1; i <= 200; i++) {
      const id = `${abbrev}:${chapterNum}:${i}`;
      const h = getHighlight(id);
      if (h) hMap[i] = h.color;
      const n = getNote(id);
      if (n) nMap[i] = n.text;
    }
    setHighlightsMap(hMap);
    setNotesMap(nMap);
  }, [abbrev, chapterNum]);

  useEffect(() => {
    if (!abbrev || !chapter) return;
    setLoading(true);
    setError("");
    setSelectedVerses(new Set());
    setActiveVerse(null);
    setShowNoteInput(null);
    setDictVerse(null);
    setDictError(false);
    setBilingualVerses([]);
    setVisibleLimit(25); // Reseta a paginação suave ao mudar de capítulo ou livro

    fetchChapter(abbrev, parseInt(chapter), translation)
      .then((primary) => {
        setVerses(primary.verses);
      })
      .catch((err: any) => {
        setVerses([]);
        if (err.message && err.message.includes('OFFLINE_DATA_MISSING')) {
          setError("OFFLINE_MODE");
        } else {
          setError("Erro ao carregar o capítulo. Tente novamente.");
        }
      })
      .finally(() => setLoading(false));

    loadHighlightsAndNotes();
  }, [abbrev, chapter, translation, isOnline, loadHighlightsAndNotes, retryCount]);

  // Observador de interseção para carregar mais versículos de forma incremental (evita micro-lags em dispositivos móveis)
  useEffect(() => {
    const currentLoader = loaderRef.current;
    if (!currentLoader || visibleLimit >= verses.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleLimit((prev) => Math.min(prev + 25, verses.length));
        }
      },
      { threshold: 0.1, rootMargin: "150px" }
    );

    observer.observe(currentLoader);
    return () => {
      observer.unobserve(currentLoader);
    };
  }, [visibleLimit, verses.length]);

  useEffect(() => {
    if (!bilingual || !verses.length) {
      setBilingualVerses([]);
      return;
    }

    if (!isOnline) {
      setBilingualVerses([]);
      setBilingualLoading(false);
      return;
    }

    let isCancelled = false;
    setBilingualLoading(true);

    const translateVerses = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (isCancelled) return;

        if (!session) {
          toast({ title: "Faça login para usar o modo bilíngue" });
          setBilingual(false);
          setBilingualLoading(false);
          return;
        }

        // Verificar e Incrementar Cota
        const quotaResult = await checkAndIncrementQuota(session.user.id);
        if (isCancelled) return;

        if (!quotaResult.success) {
          setBilingualLoading(false);
          setBilingual(false);
          toast({
            title: tRef.current("bilingual_limit_title"),
            description: tRef.current("bilingual_limit_desc"),
            variant: "destructive",
            important: true,
          });
          return;
        }

        // Determinar o idioma de destino com base na versão atual
        const selectedTranslation = translations.find(t => t.id === translation);
        const currentLang = selectedTranslation?.language || 'pt';
        const targetLang = currentLang === 'pt' ? 'en' : 'pt';

        const allVerses = verses.map((v) => ({ verse: v.verse, text: v.text.trim() }));
        const BATCH_SIZE = 7;
        const batches = [];
        for (let i = 0; i < allVerses.length; i += BATCH_SIZE) {
          batches.push(allVerses.slice(i, i + BATCH_SIZE));
        }

        let accumulated: VerseData[] = [];

        // Processa lotes de forma sequencial para respeitar os limites do plano gratuito do Groq
        for (const batch of batches) {
          if (isCancelled) break;
          try {
            const results = await translateVersesAI(batch, targetLang as 'en' | 'pt');
            if (isCancelled) break;

            if (Array.isArray(results) && results.length > 0) {
              const formatted: VerseData[] = results.map((t: any) => ({
                book_name: verses[0]?.book_name || "",
                chapter: parseInt(chapter || "1"),
                verse: t.verse,
                text: t.text,
              }));

              accumulated = [...accumulated, ...formatted];

              // Atualiza a interface em tempo real à medida que cada mini-lote de 5 versículos é traduzido
              setBilingualVerses((prev) => {
                const map = new Map(prev.map((v) => [v.verse, v]));
                formatted.forEach((v) => map.set(v.verse, v));
                return Array.from(map.values()).sort((a, b) => a.verse - b.verse);
              });
            }
          } catch {
            // Tentativa rápida de recuperação com pequeno intervalo para o lote de forma silenciosa
            if (!isCancelled) {
              try {
                await new Promise(resolve => setTimeout(resolve, 400));
                const retryResults = await translateVersesAI(batch, targetLang as 'en' | 'pt');
                if (!isCancelled && Array.isArray(retryResults) && retryResults.length > 0) {
                  const formatted: VerseData[] = retryResults.map((t: any) => ({
                    book_name: verses[0]?.book_name || "",
                    chapter: parseInt(chapter || "1"),
                    verse: t.verse,
                    text: t.text,
                  }));

                  accumulated = [...accumulated, ...formatted];

                  setBilingualVerses((prev) => {
                    const map = new Map(prev.map((v) => [v.verse, v]));
                    formatted.forEach((v) => map.set(v.verse, v));
                    return Array.from(map.values()).sort((a, b) => a.verse - b.verse);
                  });
                }
              } catch {
                // Silencioso
              }
            }
          }
        }

        if (!isCancelled && accumulated.length === 0) {
          throw new Error("Não foi possível traduzir os versículos. Tente novamente.");
        }
      } catch (e: any) {
        if (!isCancelled) {
          toast({ title: GENERIC_AI_ERROR_MESSAGE, variant: "destructive" });
          setBilingual(false);
        }
      } finally {
        if (!isCancelled) {
          setBilingualLoading(false);
        }
      }
    };

    translateVerses();

    return () => {
      isCancelled = true;
    };
  }, [bilingual, verses, abbrev, chapter, translation, toast, isOnline]);

  const toggleVerse = (verseNum: number) => {
    setSelectedVerses((prev) => {
      const next = new Set(prev);
      if (next.has(verseNum)) next.delete(verseNum);
      else next.add(verseNum);
      return next;
    });
  };

  const handleHighlight = (verseNum: number, color: HighlightColor) => {
    const id = `${abbrev}:${chapterNum}:${verseNum}`;
    const verseText = verses.find(v => v.verse === verseNum)?.text.trim() || "";
    const bookDisplayName = language === "en" ? (book?.nameEn || book?.name) : book?.name;
    const reference = `${bookDisplayName} ${chapterNum}:${verseNum}`;

    if (highlightsMap[verseNum] === color) {
      removeHighlight(id);
      removeFavorite(id, "markings");
      setHighlightsMap((p) => { const n = { ...p }; delete n[verseNum]; return n; });
    } else {
      setHighlight(id, color);
      addFavorite({ id, text: verseText, reference }, "markings");
      setHighlightsMap((p) => ({ ...p, [verseNum]: color }));
    }
    setActiveVerse(null);
  };

  const handleSaveNote = (verseNum: number) => {
    const id = `${abbrev}:${chapterNum}:${verseNum}`;
    const verseText = verses.find(v => v.verse === verseNum)?.text.trim() || "";
    const bookDisplayName = language === "en" ? (book?.nameEn || book?.name) : book?.name;
    const reference = `${bookDisplayName} ${chapterNum}:${verseNum}`;

    setNote(id, noteText);
    if (noteText.trim()) {
      addFavorite({ id, text: verseText, reference }, "notes");
    } else {
      removeFavorite(id, "notes");
    }

    setNotesMap((p) => noteText.trim() ? { ...p, [verseNum]: noteText.trim() } : (() => { const n = { ...p }; delete n[verseNum]; return n; })());
    setShowNoteInput(null);
    setNoteText("");
  };

  const handleDeleteNote = (verseNum: number) => {
    const id = `${abbrev}:${chapterNum}:${verseNum}`;
    removeNote(id);
    removeFavorite(id, "notes");
    setNotesMap((p) => {
      const n = { ...p };
      delete n[verseNum];
      return n;
    });
    if (showNoteInput === verseNum) {
      setShowNoteInput(null);
      setNoteText("");
    }
  };

  const handleCreatePage = () => {
    if (!book || selectedVerses.size === 0) return;
    const sorted = Array.from(selectedVerses).sort((a, b) => a - b);
    const selectedTexts = sorted.map((v) => verses.find((vd) => vd.verse === v)?.text.trim() || "");
    const bookDisplayName = language === "en" ? (book.nameEn || book.name) : book.name;
    const ref = `${bookDisplayName} ${chapterNum}:${sorted.join(",")}`;
    navigate(`/criar?ref=${encodeURIComponent(ref)}&text=${encodeURIComponent(selectedTexts.join(" "))}`);
  };

  const handleShare = async () => {
    if (!book || selectedVerses.size === 0) return;
    const sorted = Array.from(selectedVerses).sort((a, b) => a - b);
    const selectedTexts = sorted.map((v) => verses.find((vd) => vd.verse === v)?.text.trim() || "");
    const bookDisplayName = language === "en" ? (book.nameEn || book.name) : book.name;
    const ref = `${bookDisplayName} ${chapterNum}:${sorted.join(",")}`;
    
    const shareText = `${selectedTexts.join("\n")}\n- ${ref}`;
    await shareBibleText(shareText, `Versículo Bíblico - ${ref}`);
  };

  const handleDictionary = async (verseNum: number) => {
    if (dictVerse === verseNum) {
      setDictVerse(null);
      return;
    }
    const v = verses.find(vd => vd.verse === verseNum);
    if (!v || !book) return;

    setDictVerse(verseNum);

    if (!isOnline) {
      setDictLoading(false);
      setDictContent("Você precisa de internet para usar o Dicionário com IA.");
      return;
    }

    setDictLoading(true);
    setDictError(false);
    setDictContent("");

    try {
      const hasQuota = await checkAndIncrementUsage('dictionary', authUser?.id);
      if (!hasQuota) {
        setDictLoading(false);
        setDictVerse(null);
        toast({
          title: t("dict_limit_title"),
          description: t("dict_limit_desc"),
          variant: "destructive",
          important: true,
        });
        return;
      }

      const reference = `${book.name} ${chapterNum}:${verseNum}`;
      const content = await askDictionaryAI(v.text.trim(), reference);
      setDictContent(content);
    } catch {
      setDictError(true);
      setDictContent("");
      toast({ title: GENERIC_AI_ERROR_MESSAGE, variant: "destructive" });
    } finally {
      setDictLoading(false);
    }
  };

  const highlightBgClass = (color: HighlightColor) => {
    const map: Record<HighlightColor, string> = {
      yellow: 'bg-[hsl(50,100%,70%,0.16)] ring-1 ring-[hsl(50,100%,70%,0.28)]',
      blue: 'bg-[hsl(210,80%,70%,0.16)] ring-1 ring-[hsl(210,80%,70%,0.28)]',
      green: 'bg-[hsl(140,60%,65%,0.16)] ring-1 ring-[hsl(140,60%,65%,0.28)]',
      pink: 'bg-[hsl(330,80%,70%,0.16)] ring-1 ring-[hsl(330,80%,70%,0.28)]',
    };
    return map[color];
  };

  const parseInlineBold = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, j) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={j} className="font-bold text-foreground">
          {part.slice(2, -2)}
        </strong>
      ) : (
        part
      )
    );
  };

  const renderDictContent = (content: string) => {
    const lines = content.split("\n");
    return lines.map((line, i) => {
      if (line.startsWith("**") && line.endsWith("**")) {
        return <p key={i} className="text-xs font-bold text-foreground mt-1.5">{line.slice(2, -2)}</p>;
      }
      if (line.startsWith("- ") || line.startsWith("* ") || line.startsWith("• ")) {
        const text = line.startsWith("• ") ? line.slice(2) : line.slice(2);
        return (
          <p key={i} className="text-xs pl-2 border-l-2 border-accent/30 py-0.5 leading-relaxed">
            {parseInlineBold(text)}
          </p>
        );
      }
      
      const numMatch = line.match(/^(\d+\.\s)(.*)/);
      if (numMatch) {
        const prefix = numMatch[1];
        const rest = numMatch[2];
        return (
          <p key={i} className="text-xs pl-2 leading-relaxed">
            <span className="font-medium text-muted-foreground">{prefix}</span>
            {parseInlineBold(rest)}
          </p>
        );
      }

      if (line.trim() === "") return <div key={i} className="h-1" />;
      
      return (
        <p key={i} className="text-xs leading-relaxed">
          {parseInlineBold(line)}
        </p>
      );
    });
  };

  if (!book) {
    return (
      <div className="min-h-screen bg-background pb-20 md:pb-0">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <p className="text-muted-foreground">Livro não encontrado.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <div 
        className="liquid-glass-reader-header sticky top-[calc(44px+env(safe-area-inset-top,0px))] md:top-[calc(50px+env(safe-area-inset-top,0px))] z-40 select-none"
      >
        <div className="container mx-auto px-3 sm:px-4 py-1.5 sm:py-2.5 space-y-1.5 sm:space-y-2">
          {/* Row 1: Header title */}
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-1 text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ChevronLeft className="h-4 w-4" />
              {t("books")}
            </Link>
            <h2 className="font-serif text-base sm:text-lg font-semibold text-foreground truncate px-2">
              {language === "en" ? (book.nameEn || book.name) : book.name} {chapterNum}
            </h2>
            <div className="w-14 sm:w-16" />
          </div>

          {/* Row 2: Controls (Translation, Presentation, Bilingual, Dictionary) */}
          <div className="flex items-center gap-1.5 overflow-x-auto themed-scrollbar visible-scrollbar pb-1.5 md:flex-wrap md:overflow-visible md:gap-2 md:pb-0">
            <select
              value={translation}
              onChange={(e) => setTranslation(e.target.value)}
              className="h-[30px] max-w-[144px] sm:max-w-none truncate shrink-0 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-2 sm:px-2.5 text-xs font-medium text-foreground hover:border-sky-400/40 focus:outline-none focus:ring-1 focus:ring-sky-500 transition-all cursor-pointer shadow-xs"
            >
              {translations.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#0b192c] text-foreground">
                  {t.name} ({t.language.toUpperCase()})
                </option>
              ))}
            </select>
            {!hidePresentation && (
              <button
                onClick={() => {
                  const firstSelected = selectedVerses.size > 0 ? Math.min(...Array.from(selectedVerses)) : (activeVerse || 1);
                  setPulpitStartVerse(firstSelected);
                  setShowPulpitMode(true);
                }}
                className="hidden md:flex h-[30px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs font-medium text-foreground hover:bg-white/10 hover:text-sky-400 hover:border-sky-400/40 transition-all duration-200 active:scale-95 cursor-pointer shadow-xs"
                title={t("present_desc")}
              >
                <Presentation className="h-3.5 w-3.5 text-sky-400" />
                <span>{t("present")}</span>
              </button>
            )}
            <button
              onClick={() => {
                if (!authUser) { toast({ title: t("bilingual_login_needed") }); return; }
                setBilingual((prev) => !prev);
              }}
              className={`h-[30px] shrink-0 whitespace-nowrap flex items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-all duration-200 active:scale-95 cursor-pointer shadow-xs ${
                bilingual
                  ? "bg-primary text-primary-foreground font-semibold border-primary shadow-[0_0_12px_hsl(var(--primary)/0.4)]"
                  : "border-white/10 bg-white/5 text-foreground hover:bg-white/10 hover:text-sky-400 hover:border-sky-400/40"
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{t("bilingual")}</span>
            </button>
            <button
              onClick={() => {
                if (!authUser) { toast({ title: t("dictionary_login_needed") }); return; }
                if (dictMode) {
                  setDictMode(false);
                  setDictVerse(null);
                  setDictContent("");
                } else {
                  setDictMode(true);
                }
              }}
              className={`h-[30px] shrink-0 whitespace-nowrap flex items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-all duration-200 active:scale-95 cursor-pointer shadow-xs ${
                dictMode
                  ? "bg-primary text-primary-foreground font-semibold border-primary shadow-[0_0_12px_hsl(var(--primary)/0.4)]"
                  : "border-white/10 bg-white/5 text-foreground hover:bg-white/10 hover:text-sky-400 hover:border-sky-400/40"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{t("dictionary")}</span>
            </button>

            {/* Leitura Falada / TTS */}
            <button
              onClick={() => startAudioReading(selectedVerses.size > 0 ? Math.min(...Array.from(selectedVerses)) : 1)}
              className={`h-[30px] shrink-0 whitespace-nowrap flex items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-all duration-200 active:scale-95 cursor-pointer shadow-xs ${
                isPlayingAudio
                  ? "bg-primary text-primary-foreground font-semibold border-primary shadow-[0_0_12px_hsl(var(--primary)/0.4)]"
                  : "border-white/10 bg-white/5 text-foreground hover:bg-white/10 hover:text-sky-400 hover:border-sky-400/40"
              }`}
              title={t("audio_reader_btn")}
            >
              <Volume2 className={`h-3.5 w-3.5 ${isPlayingAudio ? "text-primary-foreground" : "text-sky-400"}`} />
              <span>{t("audio_reader_btn")}</span>
            </button>

            {/* Tamanho da Fonte (Aumentar / Diminuir Direto sem Menu) */}
            <div className="h-[30px] shrink-0 flex items-center rounded-lg border border-white/10 bg-white/5 px-1 py-0.5 shadow-xs">
              <button
                onClick={() => changeFontSize(-1)}
                disabled={fontSize === "sm"}
                className="rounded px-1.5 py-0.5 text-xs font-bold text-foreground/80 hover:bg-white/10 hover:text-sky-400 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
                title="Diminuir fonte (A-)"
              >
                <span className="text-[11px] font-serif font-bold">A-</span>
              </button>
              <div
                className="flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-bold text-foreground select-none"
                title="Tamanho da fonte atual"
              >
                <Type className="h-3 w-3 text-sky-400" />
                <span>{fontSize === "sm" ? "14px" : fontSize === "md" ? "16px" : fontSize === "lg" ? "18px" : fontSize === "xl" ? "22px" : "26px"}</span>
              </div>
              <button
                onClick={() => changeFontSize(1)}
                disabled={fontSize === "2xl"}
                className="rounded px-1.5 py-0.5 text-xs font-bold text-foreground/80 hover:bg-white/10 hover:text-sky-400 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
                title="Aumentar fonte (A+)"
              >
                <span className="text-[11px] font-serif font-bold">A+</span>
              </button>
            </div>
          </div>

          {/* Row 3: Chapters Strip (Fixed inside Sticky Top Bar) */}
          <div className="relative flex items-center gap-1.5 pt-0.5">
            <button
              onClick={() => scrollStrip('left')}
              className="flex h-7 w-6 sm:h-8 sm:w-7 shrink-0 items-center justify-center rounded-lg bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground border border-white/10 hover:border-sky-400/40 transition-all active:scale-95 cursor-pointer"
              title="Rolar para a esquerda"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <div
              ref={chapterStripRef}
              className="flex flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-hide scroll-smooth py-0.5 px-0.5"
            >
              {Array.from({ length: book.chapters }, (_, i) => i + 1).map((c) => {
                const isActive = c === chapterNum;
                return (
                  <Link
                    key={c}
                    to={`/livro/${abbrev}/${c}`}
                    data-active={isActive ? "true" : "false"}
                    className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg text-[11px] sm:text-xs font-semibold transition-all duration-150 ${
                      isActive
                        ? "bg-primary text-primary-foreground font-bold shadow-md shadow-primary/30 scale-105 border border-primary ring-1 ring-sky-400/50"
                        : "bg-white/5 text-foreground/90 hover:bg-white/10 hover:text-foreground border border-white/10 hover:border-sky-400/40"
                    }`}
                  >
                    {c}
                  </Link>
                );
              })}
            </div>

            <button
              onClick={() => scrollStrip('right')}
              className="flex h-7 w-6 sm:h-8 sm:w-7 shrink-0 items-center justify-center rounded-lg bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground border border-white/10 hover:border-sky-400/40 transition-all active:scale-95 cursor-pointer"
              title="Rolar para a direita"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-2xl lg:max-w-4xl foldable-book-container iphone-duo-container px-4 pt-6 pb-32 safe-area-inset-padding">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-accent" />
          </div>
        ) : error ? (
          <div className="py-20 text-center">
            <div className="space-y-4">
              <div className="flex justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
                  <WifiOff className="h-8 w-8 text-accent" />
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="font-serif text-lg font-bold text-foreground">
                  {error === "OFFLINE_MODE"
                    ? (language === "en" ? "No internet connection" : "Sem conexão com a internet")
                    : (language === "en" ? "Unable to load this version" : "Não foi possível carregar esta versão")}
                </h3>
                <p className="mx-auto max-w-xs text-xs text-muted-foreground">
                  {translation !== "blivre" && translation !== "almeida"
                    ? (language === "en"
                        ? "This translation requires an online connection and does not fall back to another version."
                        : "Esta tradução depende de conexão e não é substituída por outra versão. Você pode tentar novamente ou alternar para uma versão local (ARC 1911 ou Bíblia Livre).")
                    : (language === "en"
                        ? "Check your connection or try reloading the local Bible file."
                        : "Verifique e tente recarregar o arquivo local desta versão.")}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  onClick={() => setRetryCount(c => c + 1)}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <RotateCw className="h-4 w-4" />
                  {language === "en" ? "Try Again" : "Tentar Novamente"}
                </button>
                {translation !== "almeida" && (
                  <button
                    onClick={() => setTranslation("almeida")}
                    className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Read Almeida 1911 (Local)" : "Ler na Almeida ARC 1911 (Local)"}
                  </button>
                )}
                {translation !== "blivre" && (
                  <button
                    onClick={() => setTranslation("blivre")}
                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    {language === "en" ? "Read Bíblia Livre (Local)" : "Ler na Bíblia Livre (Local)"}
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="space-y-3.5 foldable-book-columns iphone-duo-reader-columns"
          >
            {/* Bilingual Streaming Progress Banner */}
            {bilingual && bilingualLoading && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="liquid-glass-card mx-auto w-full max-w-2xl mb-5 p-4 rounded-2xl border border-white/10 space-y-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <BiblicalAIOrbitalLoader size="sm" />
                  <span className="text-xs sm:text-sm font-medium tracking-tight text-zinc-100 truncate">
                    {language === "en"
                      ? "Translating verses with Biblical AI..."
                      : "Traduzindo versículos com a IA Bíblica..."}
                  </span>
                </div>
                <div className="relative h-2 w-full bg-white/[0.08] border border-white/10 rounded-full overflow-hidden">
                  {bilingualVerses.length === 0 ? (
                    <motion.div
                      animate={{ x: ["-60%", "220%"] }}
                      transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
                      className="h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-sky-400 to-cyan-300 shadow-[0_0_10px_rgba(56,189,248,0.6)]"
                    />
                  ) : (
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, Math.round((bilingualVerses.length / (verses.length || 1)) * 100))}%` }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                      className="relative h-full bg-gradient-to-r from-sky-500 via-sky-400 to-cyan-300 rounded-full shadow-[0_0_10px_rgba(56,189,248,0.6)] overflow-hidden"
                    >
                      <motion.div
                        animate={{ x: ["-100%", "250%"] }}
                        transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
                        className="absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent"
                      />
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}

            {bilingual && !isOnline && (
              <div className="mb-4 rounded-xl border border-red-500/20 bg-red-950/10 p-4 text-center flex flex-col items-center justify-center">
                <WifiOff className="h-6 w-6 text-red-500 animate-pulse mb-2" />
                <h4 className="text-sm font-bold text-foreground mb-1">Você precisa de internet para usar Tradução com IA</h4>
                <p className="text-xs text-muted-foreground max-w-sm">
                  O modo Bilíngue requer internet para traduzir dinamicamente os versículos via Inteligência Artificial.
                </p>
              </div>
            )}
            {verses.slice(0, visibleLimit).map((v) => {
              const verseId = `${abbrev}:${chapterNum}:${v.verse}`;
              const hl = highlightsMap[v.verse];
              const note = notesMap[v.verse];
              const bilingualVerse = bilingualVerses.find((ev) => ev.verse === v.verse);
              const isSpoken = isPlayingAudio && audioVerseNum === v.verse;

              const fontSizeClass = fontSize === "sm" 
                ? "text-sm leading-relaxed" 
                : fontSize === "lg" 
                ? "text-lg leading-relaxed" 
                : fontSize === "xl" 
                ? "text-xl leading-loose" 
                : fontSize === "2xl" 
                ? "text-2xl leading-loose" 
                : "text-base leading-relaxed";

              return (
                <div key={v.verse} id={`verse-item-${v.verse}`} className="group scroll-mt-28 foldable-verse-item iphone-duo-verse-item mb-2" style={{ touchAction: 'pan-y' }}>
                  <div className="flex items-start gap-1">
                    <button
                      onClick={() => {
                        if (dictMode) {
                          handleDictionary(v.verse);
                        } else {
                          toggleVerse(v.verse);
                        }
                      }}
                      style={{ touchAction: 'manipulation' }}
                      className={`flex-1 rounded-lg px-3 py-2 text-left transition-all duration-200 ${
                        isSpoken
                          ? "bg-accent/25 ring-2 ring-accent shadow-md shadow-accent/20 scale-[1.01]"
                          : selectedVerses.has(v.verse)
                          ? "bg-primary/20 ring-1 ring-primary/40 shadow-xs"
                          : dictVerse === v.verse
                          ? "bg-sky-500/15 ring-1 ring-sky-500/30"
                          : hl
                          ? highlightBgClass(hl)
                          : "hover:bg-white/[0.04]"
                      }`}
                    >
                      <span className="mr-2 inline-flex items-center gap-1 font-sans text-xs font-bold text-sky-400">
                        {isSpoken && <Volume2 className="h-3.5 w-3.5 text-primary animate-pulse" />}
                        {v.verse}
                        {(isFavorite(verseId) || favSet.has(v.verse)) && (
                          <Heart className="md:hidden h-2.5 w-2.5 text-accent fill-current" />
                        )}
                      </span>
                      <span className={`font-serif ${fontSizeClass} text-foreground transition-all duration-150`}>
                        {v.text.trim()}
                      </span>
                      {bilingual && (
                        bilingualVerse ? (
                          <motion.p 
                            initial={{ opacity: 0, y: 3 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            className="mt-1 font-sans text-sm italic leading-relaxed text-muted-foreground"
                          >
                            {bilingualVerse.text.trim()}
                          </motion.p>
                        ) : bilingualLoading ? (
                          <div className="mt-2 flex items-center gap-2 select-none">
                            <span className="h-2.5 w-44 max-w-[60%] rounded-full bg-sky-400/15 animate-pulse" />
                            <span className="text-[11px] font-normal text-muted-foreground/70 animate-pulse">
                              {language === "en" ? "Translating..." : "Traduzindo..."}
                            </span>
                          </div>
                        ) : null
                      )}
                    </button>

                    <div className="hidden md:flex mt-2 shrink-0 flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (isFavorite(verseId)) {
                            removeFavorite(verseId);
                            setFavSet((p) => { const n = new Set(p); n.delete(v.verse); return n; });
                          } else {
                            addFavorite({ id: verseId, text: v.text.trim(), reference: `${book.name} ${chapterNum}:${v.verse}` });
                            setFavSet((p) => new Set(p).add(v.verse));
                          }
                        }}
                        title={language === "en" ? "Favorite verse" : "Favoritar versículo"}
                        aria-label={language === "en" ? "Favorite verse" : "Favoritar versículo"}
                        className="bg-transparent hover:bg-transparent p-1.5 text-muted-foreground transition-all hover:text-accent active:scale-90 cursor-pointer"
                      >
                        <Heart className={`h-3.5 w-3.5 ${isFavorite(verseId) || favSet.has(v.verse) ? "text-accent" : ""}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveVerse(activeVerse === v.verse ? null : v.verse)}
                        title={language === "en" ? "Highlight verse" : "Destacar versículo"}
                        aria-label={language === "en" ? "Highlight verse" : "Destacar versículo"}
                        className="bg-transparent hover:bg-transparent p-1.5 text-muted-foreground transition-all hover:text-accent active:scale-90 cursor-pointer"
                      >
                        <Highlighter className={`h-3.5 w-3.5 ${hl || activeVerse === v.verse ? "text-accent" : ""}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (showNoteInput === v.verse) {
                            setShowNoteInput(null);
                          } else {
                            setShowNoteInput(v.verse);
                            setNoteText(note || "");
                          }
                        }}
                        title={language === "en" ? "Verse note" : "Anotação do versículo"}
                        aria-label={language === "en" ? "Verse note" : "Anotação do versículo"}
                        className="bg-transparent hover:bg-transparent p-1.5 text-muted-foreground transition-all hover:text-accent active:scale-90 cursor-pointer"
                      >
                        <StickyNote className={`h-3.5 w-3.5 ${note || showNoteInput === v.verse ? "text-accent" : ""}`} />
                      </button>
                    </div>
                  </div>

                  {(selectedVerses.has(v.verse) || activeVerse === v.verse || showNoteInput === v.verse) && (
                    <div className="md:hidden flex items-center gap-1.5 mt-1 pl-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (isFavorite(verseId)) {
                            removeFavorite(verseId);
                            setFavSet((p) => { const n = new Set(p); n.delete(v.verse); return n; });
                          } else {
                            addFavorite({ id: verseId, text: v.text.trim(), reference: `${book.name} ${chapterNum}:${v.verse}` });
                            setFavSet((p) => new Set(p).add(v.verse));
                          }
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          isFavorite(verseId) || favSet.has(v.verse)
                            ? "border-accent/40 bg-accent/15 text-accent"
                            : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Heart className="h-3 w-3" />
                        <span>{language === "en" ? "Favorite" : "Favoritar"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveVerse(activeVerse === v.verse ? null : v.verse)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          hl || activeVerse === v.verse
                            ? "border-accent/40 bg-accent/15 text-accent"
                            : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Highlighter className="h-3 w-3" />
                        <span>{language === "en" ? "Highlight" : "Destacar"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (showNoteInput === v.verse) {
                            setShowNoteInput(null);
                          } else {
                            setShowNoteInput(v.verse);
                            setNoteText(note || "");
                          }
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          note || showNoteInput === v.verse
                            ? "border-accent/40 bg-accent/15 text-accent"
                            : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <StickyNote className="h-3 w-3" />
                        <span>{language === "en" ? "Note" : "Nota"}</span>
                      </button>
                    </div>
                  )}

                  <AnimatePresence>
                    {activeVerse === v.verse && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-3 flex items-center gap-2 py-2"
                      >
                        {highlightColors.map((c) => (
                          <button
                            key={c.key}
                            type="button"
                            onClick={() => handleHighlight(v.verse, c.key)}
                            className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer ${
                              hl === c.key ? "border-foreground scale-110" : "border-transparent"
                            }`}
                            style={{ backgroundColor: `hsl(${c.hsl})` }}
                            title={c.label}
                            aria-label={c.label}
                          />
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence>
                    {showNoteInput === v.verse && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="sm:mr-8 py-2"
                      >
                        <div className="relative">
                          <textarea
                            maxLength={1000}
                            value={noteText}
                            onChange={(e) => setNoteText(e.target.value.slice(0, 1000))}
                            placeholder={t("note_placeholder")}
                            rows={2}
                            className="w-full rounded-lg border border-border bg-secondary pl-3 pr-9 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none custom-scrollbar"
                          />
                          <div className="absolute right-2 top-2">
                            <VoiceInputButton
                              onTranscript={(transcript) => {
                                setNoteText((prev) => {
                                  const next = prev ? `${prev.trim()} ${transcript}` : transcript;
                                  return next.slice(0, 1000);
                                });
                              }}
                              size="xs"
                              title="Ditar anotação do versículo"
                            />
                          </div>
                        </div>
                        <div className="mt-1 flex gap-2">
                          <button
                            onClick={() => handleSaveNote(v.verse)}
                            className="rounded-lg bg-primary px-3 py-1 text-xs font-medium text-primary-foreground"
                          >
                            {t("save")}
                          </button>
                          <button
                            onClick={() => setShowNoteInput(null)}
                            className="rounded-lg px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
                          >
                            {t("cancel")}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence>
                    {dictMode && dictVerse === v.verse && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, scale: 0.98 }}
                        animate={{ opacity: 1, height: "auto", scale: 1 }}
                        exit={{ opacity: 0, height: 0, scale: 0.98 }}
                        transition={{ type: "spring", stiffness: 380, damping: 26 }}
                        className="py-2.5 px-2 sm:px-4 overflow-hidden"
                      >
                        <div className="liquid-glass-card mx-auto w-full max-w-2xl lg:max-w-3xl rounded-2xl p-4 sm:p-5 border border-white/10">
                          <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-white/10">
                            <div className="flex items-center gap-1.5">
                              <BookOpen className="h-3.5 w-3.5 text-sky-400" />
                              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">{t("dict_title")}</span>
                            </div>
                            <span className="text-[10px] text-muted-foreground/70 italic">
                              {t("dict_subtitle")}
                            </span>
                          </div>
                          {!isOnline ? (
                            <div className="flex flex-col items-center gap-1.5 text-center py-3">
                              <WifiOff className="h-6 w-6 text-red-500 animate-pulse" />
                              <span className="text-xs font-bold text-foreground">{t("dict_offline_title")}</span>
                              <span className="text-[10px] text-muted-foreground">{t("dict_offline_desc")}</span>
                            </div>
                          ) : dictLoading ? (
                            <div className="space-y-3 py-1.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <BiblicalAIOrbitalLoader size="sm" />
                                <span className="text-xs sm:text-sm font-normal tracking-tight text-zinc-200 truncate">
                                  {t("dict_analyzing")}
                                </span>
                              </div>
                              <div className="space-y-2 pt-0.5">
                                <div className="h-2.5 w-3/4 rounded-full bg-sky-500/25 animate-pulse" />
                                <div className="h-2.5 w-full rounded-full bg-sky-500/15 animate-pulse [animation-delay:150ms]" />
                                <div className="h-2.5 w-5/6 rounded-full bg-sky-500/10 animate-pulse [animation-delay:300ms]" />
                              </div>
                            </div>
                          ) : dictError ? (
                            <motion.div
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.2 }}
                              className="flex items-center gap-3 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3.5 text-rose-200"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/15 text-rose-400">
                                <AlertCircle className="h-4 w-4" />
                              </div>
                              <span className="text-sm font-medium leading-snug text-rose-100">
                                {language === "en" ? "Error, please try again later." : GENERIC_AI_ERROR_MESSAGE}
                              </span>
                            </motion.div>
                          ) : (
                            <motion.div 
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.2 }}
                              className="space-y-1"
                            >
                              {renderDictContent(dictContent)}
                            </motion.div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {note && showNoteInput !== v.verse && !bilingual && !(dictMode && dictVerse === v.verse) && (
                    <div className="sm:mr-8 mt-1.5 mb-1.5 flex items-start justify-between gap-2 rounded-xl border border-border/60 bg-secondary/45 hover:bg-secondary/65 transition-colors px-3 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowNoteInput(v.verse);
                          setNoteText(note);
                        }}
                        className="flex items-start gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        title={language === "en" ? "Edit note" : "Editar anotação"}
                      >
                        <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent/80" />
                        <p className="text-xs sm:text-[13px] text-foreground/90 leading-relaxed break-words">
                          {note}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNote(v.verse);
                        }}
                        className="shrink-0 bg-transparent hover:bg-transparent border-0 p-0.5 text-muted-foreground/65 hover:text-destructive transition-colors cursor-pointer"
                        title={language === "en" ? "Delete note" : "Excluir anotação"}
                        aria-label={language === "en" ? "Delete note" : "Excluir anotação"}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {visibleLimit < verses.length && (
              <div
                ref={loaderRef}
                onClick={() => setVisibleLimit((prev) => Math.min(prev + 25, verses.length))}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-5 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <Loader2 className="h-4 w-4 animate-spin text-accent" />
                <span>{t("loading_more_verses")}</span>
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* FLOATING AUDIO PLAYER DOCK */}
      <AnimatePresence>
        {isPlayingAudio && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className="fixed bottom-6 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none"
          >
            <div className="pointer-events-auto inline-flex items-center gap-1.5 sm:gap-2.5 rounded-full bg-card/95 backdrop-blur-xl border border-accent/40 px-3 sm:px-4 py-2 shadow-2xl shadow-accent/20 max-w-fit mx-auto">
              {/* Speaker Indicator */}
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent">
                {isAudioPaused ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 animate-pulse" />}
              </div>

              {/* Prev */}
              <button
                onClick={() => handleSkipAudio("prev")}
                className="rounded-full p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                title="Versículo anterior"
              >
                <SkipBack className="h-4 w-4" />
              </button>

              {/* Play/Pause */}
              <button
                onClick={() => startAudioReading(audioVerseNum || 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-md transition-transform hover:scale-105 active:scale-95"
                title={isAudioPaused ? "Continuar" : "Pausar"}
              >
                {isAudioPaused ? <Play className="h-4 w-4 fill-current ml-0.5" /> : <Pause className="h-4 w-4 fill-current" />}
              </button>

              {/* Next */}
              <button
                onClick={() => handleSkipAudio("next")}
                className="rounded-full p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                title="Próximo versículo"
              >
                <SkipForward className="h-4 w-4" />
              </button>

              {/* Speed toggle */}
              <button
                onClick={() => {
                  const nextRate = audioRate === 0.8 ? 1.0 : audioRate === 1.0 ? 1.25 : audioRate === 1.25 ? 1.5 : 0.8;
                  handleChangeAudioRate(nextRate);
                }}
                className="inline-flex items-center justify-center rounded-full bg-secondary/80 px-2 py-1 text-[11px] font-mono font-bold text-secondary-foreground hover:bg-secondary transition-colors"
                title="Ajustar velocidade da narração"
              >
                {audioRate}x
              </button>

              {/* Close */}
              <button
                onClick={stopAudioReading}
                className="rounded-full p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                title="Fechar player"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {selectedVerses.size > 0 && !isPlayingAudio && (
        <div className="fixed bottom-20 md:bottom-6 left-0 right-0 z-50 flex justify-center pointer-events-none px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="pointer-events-auto flex items-center justify-center gap-2 max-w-full p-1.5 liquid-glass-card border border-white/15 rounded-full shadow-2xl"
          >
            <button
              onClick={handleCreatePage}
              className="flex items-center gap-2 rounded-full bg-accent px-4 sm:px-5 py-2.5 font-sans text-xs sm:text-sm font-semibold text-accent-foreground shadow-md transition-transform hover:scale-105 active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              {t("create_image")} ({selectedVerses.size})
            </button>

            <button
              onClick={handleShare}
              className="flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 px-4 sm:px-5 py-2.5 font-sans text-xs sm:text-sm font-semibold text-foreground shadow-md transition-transform hover:scale-105 active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <Share2 className="h-4 w-4 text-sky-400 shrink-0" />
              {t("share_text")}
            </button>
          </motion.div>
        </div>
      )}

      {verses.length > 0 && selectedVerses.size === 0 && !isPlayingAudio && (
        <div className="fixed bottom-20 md:bottom-6 left-0 right-0 z-40 flex justify-between px-4 max-w-5xl mx-auto pointer-events-none">
          {chapterNum > 1 ? (
            <Link
              to={`/livro/${abbrev}/${chapterNum - 1}`}
              className="group pointer-events-auto flex items-center gap-2 rounded-full liquid-glass-card border border-white/20 hover:border-primary/60 px-4 py-2 text-xs sm:text-sm font-semibold text-foreground shadow-xl shadow-black/40 transition-all duration-200 hover:scale-105 active:scale-95 hover:shadow-[0_0_20px_rgba(56,189,248,0.3)]"
            >
              <ChevronLeft className="h-4 w-4 text-primary transition-transform duration-200 group-hover:-translate-x-0.5" />
              <span>{t("chapter_short")} {chapterNum - 1}</span>
            </Link>
          ) : <div />}
          {chapterNum < book.chapters ? (
            <Link
              to={`/livro/${abbrev}/${chapterNum + 1}`}
              className="group pointer-events-auto ml-auto flex items-center gap-2 rounded-full liquid-glass-card border border-white/20 hover:border-primary/60 px-4 py-2 text-xs sm:text-sm font-semibold text-foreground shadow-xl shadow-black/40 transition-all duration-200 hover:scale-105 active:scale-95 hover:shadow-[0_0_20px_rgba(56,189,248,0.3)]"
            >
              <span>{t("chapter_short")} {chapterNum + 1}</span>
              <ChevronRight className="h-4 w-4 text-primary transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          ) : <div />}
        </div>
      )}

      {/* MODO PÚLPITO — APRESENTAÇÃO SAGRADA E TELÃO (DISPONÍVEL PARA TODAS AS CONTAS) */}
      {!hidePresentation && (
        <PulpitMode
          isOpen={showPulpitMode}
          onClose={() => setShowPulpitMode(false)}
          initialBookAbbrev={abbrev || "gn"}
          initialChapter={chapterNum}
          initialVerseNumber={pulpitStartVerse}
          translation={translation}
          onTranslationChange={(newTr) => setTranslation(newTr)}
          onNavigateChapter={(newAbbrev, newChapter) => {
            navigate(`/livro/${newAbbrev}/${newChapter}`, { replace: true });
          }}
        />
      )}
    </div>
  );
};

export default Reader;