import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  BookOpen, 
  CheckCircle2, 
  Circle, 
  Flame, 
  Sparkles, 
  Calendar, 
  Clock, 
  Check, 
  Zap, 
  Lock, 
  ShieldCheck, 
  X, 
  PowerOff, 
  Heart, 
  Eye, 
  FileText, 
  Send, 
  StickyNote, 
  Copy, 
  LockKeyhole, 
  Info,
  Search
} from "lucide-react";
import { PlanDay, ReadingPlan, getLocalizedReadingPlans } from "@/lib/readingPlansData";
import { 
  getLocalPlanProgress, 
  loadPlanProgressWithSync, 
  toggleDayCompletion, 
  setActivePlan, 
  UserPlanProgress,
  getFavoritePlanIds,
  toggleFavoritePlan,
  isPlanFavorited,
  getPlanReflections,
  getPlanReflection,
  savePlanReflection,
  PlanReflection
} from "@/services/readingPlanService";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import VoiceInputButton from "@/components/VoiceInputButton";

export const ReadingPlansSection = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const isEn = language === "en";

  const readingPlans = useMemo(() => getLocalizedReadingPlans(language), [language]);

  const [progress, setProgress] = useState<UserPlanProgress>(() => {
    return user ? getLocalPlanProgress() : {
      activePlanId: null,
      activePlanStartDate: null,
      completedDaysByPlan: {},
      streakDays: 0,
      lastCompletedDate: null
    };
  });
  const [selectedPlanId, setSelectedPlanId] = useState<string>("paz-7-dias");
  const [selectedCategory, setSelectedCategory] = useState<string>("Todas");
  const [planSearchQuery, setPlanSearchQuery] = useState<string>("");

  // Favorites state
  const [favoritedPlanIds, setFavoritedPlanIds] = useState<string[]>(() => {
    return user ? getFavoritePlanIds() : [];
  });

  // Reflections state
  const [reflectionsMap, setReflectionsMap] = useState<Record<string, PlanReflection>>(() => {
    return user ? getPlanReflections() : {};
  });

  // Modal states
  const [showActivationModal, setShowActivationModal] = useState<boolean>(false);
  const [completingDay, setCompletingDay] = useState<PlanDay | null>(null);
  const [reflectionInput, setReflectionInput] = useState<string>("");
  const [viewingSavedLesson, setViewingSavedLesson] = useState<{
    day: PlanDay;
    plan: ReadingPlan;
    reflection?: PlanReflection | null;
  } | null>(null);
  const [copiedReflection, setCopiedReflection] = useState(false);

  const { toast } = useToast();

  useEffect(() => {
    const init = async () => {
      if (!user) {
        setProgress({
          activePlanId: null,
          activePlanStartDate: null,
          completedDaysByPlan: {},
          streakDays: 0,
          lastCompletedDate: null,
        });
        setFavoritedPlanIds([]);
        setReflectionsMap({});
        return;
      }

      const synced = await loadPlanProgressWithSync();
      setProgress(synced);
      setFavoritedPlanIds(getFavoritePlanIds());
      setReflectionsMap(getPlanReflections());
      if (synced.activePlanId) {
        setSelectedPlanId(synced.activePlanId);
      }
    };
    init();
  }, [user]);

  const activePlan = user ? (readingPlans.find((p) => p.id === progress.activePlanId) || null) : null;
  const currentPlanViewed = readingPlans.find((p) => p.id === selectedPlanId) || readingPlans[0];

  const isCurrentPlanActive = user && activePlan?.id === currentPlanViewed.id;
  const completedDays = user ? (progress.completedDaysByPlan[currentPlanViewed.id] || []) : [];
  const percentComplete = Math.round((completedDays.length / currentPlanViewed.durationDays) * 100);

  const categories = ["Todas", "Geral", "Antigo Testamento", "Novo Testamento", "Sabedoria", "Temático", "Iniciantes"];

  const getCategoryLabel = (cat: string) => {
    if (!isEn) return cat;
    switch (cat) {
      case "Todas": return "All";
      case "Geral": return "General";
      case "Antigo Testamento": return "Old Testament";
      case "Novo Testamento": return "New Testament";
      case "Sabedoria": return "Wisdom";
      case "Temático": return "Thematic";
      case "Iniciantes": return "Beginners";
      default: return cat;
    }
  };

  const filteredPlans = readingPlans.filter((p) => {
    const matchesCategory = selectedCategory === "Todas" || p.category === selectedCategory;
    const clean = planSearchQuery.toLowerCase().trim();
    const matchesSearch = !clean || 
      p.title.toLowerCase().includes(clean) || 
      p.subtitle.toLowerCase().includes(clean) || 
      p.description.toLowerCase().includes(clean) ||
      p.category.toLowerCase().includes(clean);
    return matchesCategory && matchesSearch;
  });

  const handleToggleFavorite = (planId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    toggleFavoritePlan(planId);
    setFavoritedPlanIds(getFavoritePlanIds());
  };

  // Handle clicking on a day check button or item
  const handleDayClick = async (day: PlanDay) => {
    if (!user) {
      toast({
        title: isEn ? "Login Required" : "Login Necessário",
        description: isEn ? "Please log in to activate reading plans and track your progress." : "Você precisa fazer login para ativar planos de leitura e acompanhar seu progresso.",
        variant: "destructive",
      });
      return;
    }

    const isAlreadyDone = completedDays.includes(day.dayNumber);

    if (isAlreadyDone) {
      // If already done, user can toggle completion off directly or open saved view
      executeToggleDay(day.dayNumber);
      return;
    }

    if (!isCurrentPlanActive) {
      if (progress.activePlanId) {
        toast({
          title: isEn ? "You already have an active plan!" : "Você já tem um plano ativado!",
          description: isEn 
            ? `You need to deactivate the plan "${activePlan?.title || 'current'}" before starting lessons on this plan.`
            : `Você precisa desativar o plano "${activePlan?.title || 'atual'}" antes de ativar ou realizar lições deste plano.`,
          variant: "destructive",
        });
        return;
      }
      // Automatically activate plan when user clicks on an uncompleted day to mark it
      const updated = await setActivePlan(currentPlanViewed.id);
      setProgress(updated);
      setSelectedPlanId(currentPlanViewed.id);
    }

    // Opening completion reflection modal
    const existingRef = getPlanReflection(currentPlanViewed.id, day.dayNumber);
    setReflectionInput(existingRef?.reflectionText || "");
    setCompletingDay(day);
  };

  const handleSaveReflectionAndComplete = async () => {
    if (!completingDay) return;

    const dayNumber = completingDay.dayNumber;
    const readingsSummary = completingDay.readings
      .map((r) => `${r.bookName} ${r.chapter}${r.verseRange ? `:${r.verseRange}` : ""}`)
      .join(", ");

    const nowFormatted = new Date().toLocaleString(isEn ? "en-US" : "pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    const newReflection: PlanReflection = {
      planId: currentPlanViewed.id,
      dayNumber,
      planTitle: currentPlanViewed.title,
      dayTitle: completingDay.title,
      devotionText: completingDay.devotionText,
      readingsSummary,
      reflectionText: reflectionInput.trim(),
      savedAt: nowFormatted
    };

    savePlanReflection(newReflection);
    setReflectionsMap(getPlanReflections());

    const updated = await toggleDayCompletion(currentPlanViewed.id, dayNumber);
    setProgress(updated);

    setCompletingDay(null);
    setReflectionInput("");
  };

  const executeToggleDay = async (dayNumber: number) => {
    const updated = await toggleDayCompletion(currentPlanViewed.id, dayNumber);
    setProgress(updated);
  };

  const handleOpenSavedLessonModal = (day: PlanDay) => {
    const savedRef = getPlanReflection(currentPlanViewed.id, day.dayNumber);
    setViewingSavedLesson({
      day,
      plan: currentPlanViewed,
      reflection: savedRef
    });
  };

  const handleSelectPlan = async (planId: string) => {
    if (!user) {
      toast({
        title: isEn ? "Login Required" : "Login Necessário",
        description: isEn ? "Please log in to activate reading plans and track your progress." : "Você precisa fazer login para ativar planos de leitura e acompanhar seu progresso.",
        variant: "destructive",
      });
      return;
    }

    if (progress.activePlanId && progress.activePlanId !== planId) {
      const currentActive = readingPlans.find((p) => p.id === progress.activePlanId);
      toast({
        title: isEn ? "You already have an active plan!" : "Você já tem um plano ativado!",
        description: isEn 
          ? `To activate "${readingPlans.find(p => p.id === planId)?.title || 'new'}", you must first deactivate "${currentActive?.title || 'current'}".`
          : `Para ativar o plano "${readingPlans.find(p => p.id === planId)?.title || 'novo'}", você precisa primeiro desativar o plano "${currentActive?.title || 'atual'}".`,
        variant: "destructive",
      });
      return;
    }

    const updated = await setActivePlan(planId);
    setProgress(updated);
    setSelectedPlanId(planId);
    setShowActivationModal(false);
  };

  const handleDeactivatePlan = async () => {
    const updated = await setActivePlan(null);
    setProgress(updated);
  };

  const getBadgeStyle = (_badge?: string) => {
    return "bg-sky-500/15 text-sky-400 border-sky-500/30 font-semibold";
  };

  const getCategoryFilterColor = (_cat: string, isSelected: boolean) => {
    if (!isSelected) return "bg-secondary/60 text-muted-foreground hover:bg-secondary/90 hover:text-foreground font-semibold border border-transparent";
    return "bg-sky-500 text-white font-semibold border border-sky-500 shadow-xs";
  };

  return (
    <div className="space-y-8">
      {/* Master Active Plan Banner */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
        }}
        className="liquid-glass-card rounded-3xl p-5 sm:p-7 border border-white/10 shadow-xl relative overflow-hidden space-y-5"
      >
        <div className="space-y-3">
          {!isCurrentPlanActive && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                <Clock className="h-3.5 w-3.5 text-sky-400/80" /> {currentPlanViewed.durationDays} {isEn ? "Days" : "Dias"}
              </span>
            </div>
          )}

          {/* Title and Heart Icon Aligned Inline */}
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-foreground leading-tight">
              {currentPlanViewed.title}
            </h2>
            <button
              onClick={(e) => handleToggleFavorite(currentPlanViewed.id, e)}
              className={`p-2.5 rounded-full transition-all cursor-pointer shrink-0 mt-0.5 z-10 ${
                favoritedPlanIds.includes(currentPlanViewed.id)
                  ? "text-accent bg-accent/15 hover:bg-accent/25 shadow-sm"
                  : "text-muted-foreground hover:text-accent hover:bg-secondary/80"
              }`}
              title={favoritedPlanIds.includes(currentPlanViewed.id) ? (isEn ? "Remove from Favorites" : "Remover dos Favoritos") : (isEn ? "Favorite this Plan" : "Favoritar este Plano")}
            >
              <Heart className={`h-5 w-5 sm:h-6 sm:w-6 ${favoritedPlanIds.includes(currentPlanViewed.id) ? "fill-accent text-accent" : ""}`} />
            </button>
          </div>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl">
            {currentPlanViewed.subtitle || currentPlanViewed.description}
          </p>
        </div>

        {/* Progress Info & Bar with Integrated % */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs sm:text-sm font-semibold">
            <span className="uppercase tracking-wider font-bold text-muted-foreground">{isEn ? "Total Progress" : "Progresso Total"}</span>
            <span className="font-sans font-extrabold text-accent text-sm sm:text-base tabular-nums">
              {completedDays.length} / {currentPlanViewed.durationDays} <span className="text-xs font-medium text-muted-foreground">{currentPlanViewed.durationDays === 1 ? (isEn ? "day" : "dia") : (isEn ? "days" : "dias")}</span>
            </span>
          </div>

          {/* Progress Bar with Percentage Text inside */}
          <div className="relative h-8 sm:h-9 w-full rounded-full bg-slate-950/75 border border-sky-500/25 p-1 overflow-hidden shadow-[inset_0_2px_6px_rgba(0,0,0,0.7),0_0_12px_rgba(14,165,233,0.1)] flex items-center select-none">
            {percentComplete > 0 && (
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percentComplete}%` }}
                className="h-full rounded-full bg-gradient-to-r from-sky-500 via-blue-500 to-cyan-400 transition-all duration-500 relative overflow-hidden shadow-[0_0_16px_rgba(14,165,233,0.65)]"
              >
                {/* Top Glass Highlight */}
                <div className="absolute inset-x-0 top-0 h-[40%] bg-gradient-to-b from-white/35 to-transparent rounded-t-full pointer-events-none" />
              </motion.div>
            )}

            {/* Centered Text formatted cleanly for the bar */}
            <div className="absolute inset-0 flex items-center justify-center px-3 pointer-events-none z-10 leading-none">
              <span
                className={`inline-flex items-baseline gap-1 text-xs sm:text-[13px] tracking-normal ${
                  percentComplete >= 45
                    ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]"
                    : "text-slate-300/90"
                }`}
              >
                <span className={`font-bold tabular-nums ${percentComplete >= 45 ? "text-white" : "text-sky-400"}`}>
                  {percentComplete}%
                </span>
                <span className="font-medium">
                  {isEn ? "completed" : "concluído"}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Deactivate/Activate Button Moved to Bottom Row */}
        <div className="flex items-center justify-end pt-3 border-t border-white/10">
          {isCurrentPlanActive ? (
            <button
              onClick={handleDeactivatePlan}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/[0.08] hover:bg-rose-500/[0.16] hover:border-rose-400/45 px-4 py-2 text-xs sm:text-[13px] font-semibold text-rose-300 hover:text-rose-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_2px_8px_rgba(0,0,0,0.2)] backdrop-blur-md transition-all shrink-0 active:scale-95 cursor-pointer"
              title={isEn ? "Deactivate this plan" : "Desativar este plano"}
            >
              <PowerOff className="h-3.5 w-3.5 opacity-90" />
              <span>{isEn ? "Deactivate Plan" : "Desativar Plano"}</span>
            </button>
          ) : (
            <button
              onClick={() => handleSelectPlan(currentPlanViewed.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs sm:text-sm font-bold text-accent-foreground shadow-md transition-all hover:scale-105 active:scale-95 shrink-0 cursor-pointer"
            >
              <Zap className="h-4 w-4" /> {isEn ? "Start This Plan" : "Ativar Este Plano"}
            </button>
          )}
        </div>
      </div>

      {/* Plan Details e Day-by-Day List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-1">
          <h3 className="font-serif text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
            <Calendar className="h-4.5 w-4.5 text-accent" />
            {isEn ? "Daily Lessons and Readings" : "Lições Diárias e Leituras"}
          </h3>
          <span className="text-xs text-muted-foreground font-medium">
            {completedDays.length} {isEn ? "of" : "de"} {currentPlanViewed.durationDays} {isEn ? "completed" : "concluídos"}
          </span>
        </div>

        {/* Days List */}
        <div className="grid gap-3.5">
          {currentPlanViewed.days.map((day) => {
            const isDone = completedDays.includes(day.dayNumber);
            const savedRef = reflectionsMap[`${currentPlanViewed.id}_${day.dayNumber}`];

            return (
              <div
                key={day.dayNumber}
                style={{
                  background: isDone
                    ? "linear-gradient(135deg, rgba(11, 28, 44, 0.88) 0%, rgba(13, 38, 56, 0.72) 50%, rgba(11, 25, 44, 0.9) 100%)"
                    : "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
                }}
                className={`liquid-glass-card rounded-2xl p-4 sm:px-5 sm:py-4 border transition-all duration-200 ${
                  isDone
                    ? "border-emerald-500/25"
                    : !isCurrentPlanActive
                    ? "border-white/5 opacity-80"
                    : "border-white/10 hover:border-accent/50 shadow-sm"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-5">
                  {/* Left info */}
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      onClick={() => handleDayClick(day)}
                      disabled={!isCurrentPlanActive}
                      className={`mt-0.5 shrink-0 rounded-full p-0.5 transition-transform cursor-pointer ${
                        isDone
                          ? "text-emerald-400 active:scale-90"
                          : !isCurrentPlanActive
                          ? "text-muted-foreground/30 opacity-40 cursor-not-allowed"
                          : "text-muted-foreground hover:text-accent active:scale-90"
                      }`}
                      title={
                        isDone
                          ? (isEn ? "Click to uncheck or view saved lesson" : "Clique para desmarcar ou ver lição salva")
                          : !isCurrentPlanActive
                          ? (isEn ? "Activate this plan to unlock marking lessons" : "Ative este plano para liberar a marcação da lição")
                          : (isEn ? "Complete and record lesson reflection" : "Concluir e responder reflexão da lição")
                      }
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-5.5 w-5.5 fill-emerald-500/15 text-emerald-400" />
                      ) : !isCurrentPlanActive ? (
                        <div className="relative flex items-center justify-center">
                          <Circle className="h-5.5 w-5.5 text-muted-foreground/30" />
                          <Lock className="h-2.5 w-2.5 absolute text-muted-foreground/50" />
                        </div>
                      ) : (
                        <Circle className="h-5.5 w-5.5" />
                      )}
                    </button>

                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                            isDone
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-sky-500/10 text-sky-400"
                          }`}
                        >
                          {isEn ? "Day" : "Dia"} {day.dayNumber}
                        </span>
                        <h4 className={`text-sm font-semibold leading-snug ${isDone ? "text-foreground/85" : "text-foreground"}`}>
                          {day.title}
                        </h4>
                      </div>

                      {day.devotionText && (
                        <p className={`text-xs leading-relaxed ${isDone ? "text-muted-foreground/75 line-clamp-1" : "text-muted-foreground line-clamp-2"}`}>
                          {day.devotionText}
                        </p>
                      )}

                      {/* Passage readings with direct Reader link */}
                      <div className="pt-0.5 flex flex-wrap gap-1.5 items-center">
                        {day.readings.map((r, idx) => (
                          <Link
                            key={idx}
                            to={`/livro/${r.bookAbbrev}/${r.chapter}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.05] hover:bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-foreground/90 hover:text-sky-300 border border-white/10 hover:border-sky-400/35 transition-colors"
                          >
                            <BookOpen className="h-3 w-3 text-sky-400" />
                            {r.bookName} {r.chapter}
                            {r.verseRange ? `:${r.verseRange}` : ""}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {/* Botão para ver a tela/lição salva sem editar */}
                    {(isDone || savedRef) && (
                      <button
                        onClick={() => handleOpenSavedLessonModal(day)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] hover:bg-sky-500/15 hover:border-sky-400/40 text-sky-300 px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer"
                        title={isEn ? "View saved lesson with reflection" : "Ver lição salva com reflexão em modo leitura"}
                      >
                        <Eye className="h-3.5 w-3.5" /> {isEn ? "View Saved Lesson" : "Ver Lição Salva"}
                      </button>
                    )}

                    {!isDone && (
                      <button
                        onClick={() => handleDayClick(day)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                          !isCurrentPlanActive
                            ? "bg-sky-500/15 text-sky-300 border border-sky-400/30 hover:bg-sky-500/25"
                            : "bg-accent text-accent-foreground hover:opacity-90 shadow-sm"
                        }`}
                      >
                        {!isCurrentPlanActive ? (
                          <>
                            <Sparkles className="h-3.5 w-3.5" /> {isEn ? "Start and Record" : "Ativar e Responder"}
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" /> {isEn ? "Record and Mark Read" : "Responder e Marcar Lido"}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Catalog of Plans Section */}
      <div className="pt-6 border-t border-border space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-xl font-bold text-foreground">
              {isEn ? "Reading Plans Catalog" : "Catálogo de Planos de Leitura"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {isEn 
                ? "Choose the ideal plan for your season, favorite it, and activate to follow along"
                : "Escolha o plano ideal para o seu momento, favorite e ative para acompanhar"}
            </p>
          </div>

          {/* Catalog Search Input with Voice Microphone */}
          <div className="relative w-full md:w-72">
            <input
              type="text"
              maxLength={100}
              placeholder={isEn ? "Search plans..." : "Buscar planos..."}
              value={planSearchQuery}
              onChange={(e) => setPlanSearchQuery(e.target.value.slice(0, 100))}
              style={{
                background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
              }}
              className={`w-full rounded-full liquid-glass-card border border-white/10 py-2 ${planSearchQuery ? "pl-3.5" : "pl-9"} pr-16 text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent transition-all duration-200 shadow-md`}
            />
            {!planSearchQuery && (
              <Search className="absolute left-3 top-1/2 z-10 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            )}
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 z-10">
              <VoiceInputButton
                onTranscript={(transcript) => {
                  const newQuery = planSearchQuery ? `${planSearchQuery.trim()} ${transcript}` : transcript;
                  setPlanSearchQuery(newQuery);
                }}
                size="xs"
                title={isEn ? "Search with voice" : "Pesquisar por voz"}
              />
              {planSearchQuery && (
                <button
                  type="button"
                  onClick={() => setPlanSearchQuery("")}
                  className="p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  title={isEn ? "Clear" : "Limpar"}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto themed-scrollbar visible-scrollbar pb-2.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setSelectedCategory(cat);
              }}
              className={`rounded-full px-3 py-1 text-xs whitespace-nowrap transition-all duration-150 cursor-pointer shrink-0 ${getCategoryFilterColor(cat, selectedCategory === cat)}`}
            >
              {getCategoryLabel(cat)}
            </button>
          ))}
        </div>

        {/* Plan Cards Grid with minimum height to prevent scroll jumps */}
        <div className="grid gap-3 sm:grid-cols-2 min-h-[260px] sm:min-h-[460px] content-start">
          {filteredPlans.map((plan) => {
            const isCurrentActive = activePlan?.id === plan.id;
            const isViewed = currentPlanViewed.id === plan.id;
            const planCompleted = progress.completedDaysByPlan[plan.id] || [];
            const isFav = favoritedPlanIds.includes(plan.id);

            return (
              <div
                key={plan.id}
                onClick={() => setSelectedPlanId(plan.id)}
                className={`group relative book-grid-card rounded-2xl p-3.5 sm:p-5 border cursor-pointer transition-all duration-200 flex flex-col justify-between shadow-sm hover:shadow-lg ${
                  isViewed
                    ? "!border-accent ring-2 ring-accent/30"
                    : "border-white/10 hover:border-accent/40"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold border ${getBadgeStyle(plan.badge)}`}>
                      {plan.badge}
                    </span>
                    
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground flex items-center gap-1 font-mono">
                        <Clock className="h-3 w-3" /> {plan.durationDays} {isEn ? "Days" : "Dias"}
                      </span>
                      <button
                        onClick={(e) => handleToggleFavorite(plan.id, e)}
                        className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                          isFav
                            ? "text-accent bg-accent/10"
                            : "text-muted-foreground hover:text-accent hover:bg-secondary"
                        }`}
                        title={isFav ? (isEn ? "Remove from Favorites" : "Remover dos Favoritos") : (isEn ? "Favorite Plan" : "Favoritar Plano")}
                      >
                        <Heart className={`h-4 w-4 ${isFav ? "fill-accent text-accent" : ""}`} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-serif text-base font-bold text-foreground group-hover:text-accent transition-colors">
                      {plan.title}
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                      {plan.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-2.5 border-t border-border/40 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground font-medium">
                      {planCompleted.length} / {plan.durationDays} {isEn ? "days completed" : "dias lidos"}
                    </span>
                    <span className="text-xs font-extrabold text-accent">
                      {Math.round((planCompleted.length / plan.durationDays) * 100)}%
                    </span>
                  </div>
                  <div className="relative h-1.5 w-full rounded-full bg-black/40 border border-white/5 overflow-hidden p-[1px]">
                    <div 
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-accent transition-all duration-300"
                      style={{ 
                        width: `${Math.round((planCompleted.length / plan.durationDays) * 100)}%`,
                        opacity: planCompleted.length > 0 ? 1 : 0
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    {isCurrentActive ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeactivatePlan();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/[0.08] hover:bg-rose-500/[0.16] text-rose-300 hover:text-rose-200 border border-rose-400/25 hover:border-rose-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all cursor-pointer"
                      >
                        <PowerOff className="h-3 w-3 opacity-90" /> {isEn ? "Deactivate" : "Desativar"}
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectPlan(plan.id);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-accent/15 text-accent hover:bg-accent/25 border border-accent/20 transition-all cursor-pointer"
                      >
                        {isEn ? "Start Plan" : "Ativar Plano"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {filteredPlans.length === 0 && (
            <div
              style={{
                background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
              }}
              className="col-span-full py-12 text-center space-y-2 liquid-glass-card rounded-2xl border border-white/10 p-6"
            >
              <Search className="h-8 w-8 text-muted-foreground/50 mx-auto" />
              <p className="text-sm font-medium text-foreground">
                {isEn ? "No reading plans found" : "Nenhum plano de leitura encontrado"}
              </p>
              <p className="text-xs text-muted-foreground">
                {isEn ? "Try adjusting your search terms or category filter." : "Tente ajustar os termos da busca ou mudar a categoria."}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: COMPLETION E REFLECTION SCREEN */}
      <AnimatePresence>
        {completingDay && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              style={{
                background: "linear-gradient(135deg, rgba(11, 25, 44, 0.94) 0%, rgba(15, 34, 60, 0.86) 50%, rgba(11, 25, 44, 0.96) 100%)",
              }}
              className="liquid-glass-card rounded-3xl p-5 sm:p-7 border border-white/10 hover:!border-white/15 hover:!shadow-2xl shadow-2xl max-w-lg w-full space-y-5 my-8"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/20 text-sky-400">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 font-mono">
                      {isEn ? "Complete Lesson - Day" : "Concluir Lição - Dia"} {completingDay.dayNumber}
                    </span>
                    <h3 className="font-serif text-lg font-bold text-foreground">
                      {completingDay.title}
                    </h3>
                  </div>
                </div>
                <button
                  onClick={() => setCompletingDay(null)}
                  className="rounded-full p-2 text-muted-foreground hover:bg-white/[0.08] hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Versículos / Passagens */}
              <div className="space-y-2 rounded-2xl bg-white/[0.04] p-3.5 border border-white/10">
                <p className="text-[11px] font-bold text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" /> {isEn ? "Scripture Passages for Today:" : "Passagens da Lição de Hoje:"}
                </p>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {completingDay.readings.map((r, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/[0.06] px-2.5 py-1 text-xs font-semibold text-foreground border border-white/10 shadow-xs"
                    >
                      {r.bookName} {r.chapter}{r.verseRange ? `:${r.verseRange}` : ""}
                    </span>
                  ))}
                </div>
              </div>

              {/* Conteúdo / Devocional da Lição */}
              {completingDay.devotionText && (
                <div className="space-y-1.5 rounded-2xl bg-white/[0.04] p-3.5 border border-white/10 text-xs text-muted-foreground leading-relaxed">
                  <p className="font-bold text-foreground text-xs flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-sky-400" /> {isEn ? "Lesson of the Day:" : "Lição do Dia:"}
                  </p>
                  <p className="text-foreground/90">{completingDay.devotionText}</p>
                </div>
              )}

              {/* Caixa de Texto para Responder o que Entendeu */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <StickyNote className="h-4 w-4 text-sky-400" />
                  {isEn ? "What did you learn from this lesson?" : "O que você entendeu desta lição?"}
                </label>
                <div className="relative">
                  <textarea
                    maxLength={1500}
                    value={reflectionInput}
                    onChange={(e) => setReflectionInput(e.target.value.slice(0, 1500))}
                    placeholder={isEn ? "Write what you understood, learned, or felt when reading this passage of God's Word..." : "Escreva aqui o que você entendeu, aprendeu ou sentiu ao ler este capítulo e lição da Palavra de Deus..."}
                    rows={4}
                    className="w-full rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.05] p-3.5 pr-11 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-sky-400/60 focus:bg-white/[0.06] leading-relaxed resize-none custom-scrollbar transition-all"
                  />
                  <div className="absolute right-2.5 top-2.5">
                    <VoiceInputButton
                      onTranscript={(transcript) => {
                        setReflectionInput((prev) => {
                          const next = prev ? `${prev.trim()} ${transcript}` : transcript;
                          return next.slice(0, 1500);
                        });
                      }}
                      size="sm"
                      title={isEn ? "Dictate reflection with voice" : "Ditar reflexão por voz"}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  onClick={() => setCompletingDay(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-white/[0.06] hover:text-foreground transition-colors cursor-pointer"
                >
                  {t("cancel")}
                </button>
                <button
                  onClick={handleSaveReflectionAndComplete}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-bold shadow-md hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
                >
                  <Send className="h-4 w-4" /> {isEn ? "Complete and Save Lesson" : "Concluir e Salvar Lição"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: TELA DE LIÇÃO SALVA (SOMENTE LEITURA - SEM EDITAR) */}
      <AnimatePresence>
        {viewingSavedLesson && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              style={{
                background: "linear-gradient(135deg, rgba(11, 25, 44, 0.94) 0%, rgba(15, 34, 60, 0.86) 50%, rgba(11, 25, 44, 0.96) 100%)",
              }}
              className="liquid-glass-card rounded-3xl p-5 sm:p-7 border border-white/10 hover:!border-white/15 hover:!shadow-2xl shadow-2xl max-w-lg w-full space-y-5 my-8"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <div>
                  <h3 className="font-serif text-lg font-bold text-foreground">
                    {isEn ? "Day" : "Dia"} {viewingSavedLesson.day.dayNumber} — {viewingSavedLesson.day.title}
                  </h3>
                  {viewingSavedLesson.reflection?.savedAt && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {viewingSavedLesson.reflection.savedAt}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setViewingSavedLesson(null)}
                  className="rounded-full p-2 text-muted-foreground hover:bg-white/[0.08] hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Versículos / Passagens */}
              <div className="space-y-2 rounded-2xl bg-white/[0.04] p-3.5 border border-white/10">
                <p className="text-[11px] font-bold text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" /> {isEn ? "Lesson Scripture Readings:" : "Passagens da Lição:"}
                </p>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {viewingSavedLesson.day.readings.map((r, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/[0.06] px-2.5 py-1 text-xs font-semibold text-foreground border border-white/10"
                    >
                      {r.bookName} {r.chapter}{r.verseRange ? `:${r.verseRange}` : ""}
                    </span>
                  ))}
                </div>
              </div>

              {/* Devocional */}
              {viewingSavedLesson.day.devotionText && (
                <div className="space-y-1.5 rounded-2xl bg-white/[0.04] p-3.5 border border-white/10 text-xs text-muted-foreground leading-relaxed">
                  <p className="font-bold text-foreground text-xs flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-sky-400" /> {isEn ? "Lesson Content:" : "Conteúdo da Lição:"}
                  </p>
                  <p className="text-foreground/90">{viewingSavedLesson.day.devotionText}</p>
                </div>
              )}

              {/* Reflexão Registrada em Modo Leitura */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <StickyNote className="h-4 w-4 text-sky-400" />
                    {isEn ? "What You Learned (Saved Reflection)" : "O Que Você Entendeu (Reflexão Salva)"}
                  </label>
                </div>

                <div className="rounded-2xl border border-sky-400/25 bg-sky-500/[0.06] p-4 space-y-2 relative">
                  {viewingSavedLesson.reflection?.reflectionText ? (
                    <p className="font-serif text-xs leading-relaxed text-foreground whitespace-pre-wrap italic">
                      "{viewingSavedLesson.reflection.reflectionText}"
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">
                      {isEn ? "No written note was logged when completing this lesson." : "Nenhuma anotação de texto foi escrita no momento da conclusão desta lição."}
                    </p>
                  )}
                </div>
              </div>

              {viewingSavedLesson.reflection?.reflectionText && (
                <div className="flex items-center justify-start pt-3 border-t border-white/10">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(viewingSavedLesson.reflection?.reflectionText || "");
                      setCopiedReflection(true);
                      setTimeout(() => setCopiedReflection(false), 2000);
                    }}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      copiedReflection ? "text-emerald-400" : "text-sky-400 hover:underline"
                    }`}
                  >
                    {copiedReflection ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> {isEn ? "Copied!" : "Copiada!"}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> {isEn ? "Copy My Reflection" : "Copiar Minha Reflexão"}
                      </>
                    )}
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: ACTIVATION REQUIRED PROMPT */}
      <AnimatePresence>
        {showActivationModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              style={{
                background: "linear-gradient(135deg, rgba(11, 25, 44, 0.94) 0%, rgba(15, 34, 60, 0.86) 50%, rgba(11, 25, 44, 0.96) 100%)",
              }}
              className="liquid-glass-card rounded-3xl p-6 border border-white/10 hover:!border-white/15 hover:!shadow-2xl shadow-2xl max-w-md w-full space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2 text-amber-400 font-bold font-serif text-base">
                  <Lock className="h-5 w-5" /> {isEn ? "Activation Required" : "Ativação Necessária"}
                </div>
                <button
                  onClick={() => setShowActivationModal(false)}
                  className="rounded-full p-1.5 text-muted-foreground hover:bg-white/[0.08] hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-2 text-xs sm:text-sm text-muted-foreground">
                <p>
                  {isEn 
                    ? `To check reading boxes and save your progress in "${currentPlanViewed.title}", please activate it first.`
                    : `Para marcar caixas de leitura e salvar seu progresso no plano "${currentPlanViewed.title}", você precisa ativá-lo primeiro.`}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowActivationModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-white/[0.06] hover:text-foreground transition-colors cursor-pointer"
                >
                  {t("cancel")}
                </button>
                <button
                  onClick={() => handleSelectPlan(currentPlanViewed.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-bold shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  <Zap className="h-4 w-4" /> {isEn ? "Activate Plan Now" : "Ativar Plano Agora"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
