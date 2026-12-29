import { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { CookieConsent } from "./components/CookieConsent";
import { WelcomeVersion30Modal } from "./components/WelcomeVersion30Modal";
import { TermsUpdateV30Modal } from "./components/TermsUpdateV30Modal";
import { AdBlockDetector } from "./components/AdBlockDetector";
import { BiometricAppLockOverlay } from "./components/BiometricAppLockOverlay";
import { PwnedPasswordGuard } from "./components/PwnedPasswordGuard";
import { setupPushNotifications, syncPushPreferences } from "@/services/pushService";
import Index from "./pages/Index";
import Reader from "./pages/Reader";
import CreatePage from "./pages/CreatePage";
import SearchPage from "./pages/SearchPage";
import FavoritesPage from "./pages/FavoritesPage";
import AIPage from "./pages/AIPage";
import DevotionalPage from "./pages/DevotionalPage";
import AccountPage from "./pages/AccountPage";
import NotFound from "./pages/NotFound";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import { useSentinel } from "./hooks/useSentinel";
import { checkInactivity, updateLastVisit, checkScheduledNotifications, registerPeriodicBackgroundSync } from "@/services/notificationService";
import { initFocusModeEffects, isFocusModeActive } from "@/services/focusModeService";
import { autoDownloadOfflineBible } from "@/lib/bibleData";

const queryClient = new QueryClient();

const isSupabaseMisconfigured = () => {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  return !envUrl || !envUrl.startsWith('http') || !envKey || envKey.includes('YOUR_SUPABASE');
};

const ConfigErrorScreen = () => (
  <div className="min-h-screen bg-background flex items-center justify-center p-4">
    <div className="max-w-md w-full bg-card border border-destructive/20 rounded-xl p-6 shadow-xl text-center space-y-4">
      <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
        <span className="text-2xl">⚠️</span>
      </div>
      <h2 className="text-xl font-bold text-foreground">Configuração do Supabase Inválida</h2>
      <div className="text-sm text-left text-muted-foreground space-y-4">
        <p>Parece que as chaves do Supabase não estão configuradas corretamente.</p>
        <p>Atualmente, o URL do Supabase salvo nos segredos (ícone de cadeado / Settings) no AI Studio parece ser um "hash" interno e não a URL real.</p>
        <div className="bg-secondary p-4 rounded-lg">
          <p className="font-semibold text-foreground mb-2">Como corrigir:</p>
          <ol className="list-decimal pl-4 space-y-2">
            <li>Abra o menu de Segredos (ícone de cadeado / <i>Settings</i>) no AI Studio.</li>
            <li>Edite o segredo <strong>VITE_SUPABASE_URL</strong> colando a URL <b>REAL</b> do seu banco (ex: <i>https://xyz.supabase.co</i>).</li>
            <li>Certifique-se de que o segredo <strong>VITE_SUPABASE_PUBLISHABLE_KEY</strong> (ou ANON_KEY) também possui a chave pública real.</li>
            <li>Depois de alterar os segredos, atualize a página.</li>
          </ol>
        </div>
      </div>
    </div>
  </div>
);

const App = () => {
  const { SentinelOverlay, isBlocked } = useSentinel(); // Global security monitoring

  useEffect(() => {
    document.title = "Biblia Online";
    // Dispara o download e armazenamento offline automático de todo o app e Bíblia em segundo plano
    autoDownloadOfflineBible();
    // Inicialização do tema salvo (Claro / Escuro atual)
    const savedTheme = localStorage.getItem("app_theme");
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (savedTheme === "light") {
      document.documentElement.classList.add("theme-light");
      document.documentElement.classList.remove("dark");
      document.documentElement.style.backgroundColor = "#cbd5e1";
      document.documentElement.style.colorScheme = "light";
      themeMeta?.setAttribute("content", "#cbd5e1");
    } else {
      document.documentElement.classList.remove("theme-light");
      document.documentElement.classList.add("dark");
      document.documentElement.style.backgroundColor = "#0b121f";
      document.documentElement.style.colorScheme = "dark";
      themeMeta?.setAttribute("content", "#0b121f");
    }
  }, []);

  useEffect(() => {
    // Sincroniza inscrição Web Push nativa (se já permitida) e atualiza último acesso no Supabase
    void setupPushNotifications();
    void syncPushPreferences({ touchLastSeen: true });
  }, []);
  
  useEffect(() => {
    // Aplica efeitos do Modo Foco imediatamente (DOM, Service Worker e Web Push no Supabase)
    initFocusModeEffects();

    // Check inactivity before updating the last visit timestamp
    checkInactivity();
    updateLastVisit();

    // Check scheduled notifications immediately and set up an interval
    checkScheduledNotifications();
    registerPeriodicBackgroundSync().catch(() => {});

    const interval = setInterval(() => {
      checkScheduledNotifications();
    }, 30000); // check every 30 seconds

    // Proactively request notification permissions if supported (pausado durante o Modo Foco)
    let permissionTimer: ReturnType<typeof setTimeout> | null = null;
    if ("Notification" in window && Notification.permission === "default") {
      // Delay it slightly to not overwhelm the user on first load
      permissionTimer = setTimeout(async () => {
        if (isFocusModeActive()) return;
        try {
          const permission = await Notification.requestPermission();
          if (permission === "granted") {
            console.log("Notification permission granted");
            registerPeriodicBackgroundSync().catch(() => {});
          }
        } catch (e) {
          console.warn("Error requesting notification permission:", e);
        }
      }, 8000); // 8 seconds delay
    }

    return () => {
      clearInterval(interval);
      if (permissionTimer) clearTimeout(permissionTimer);
    };
  }, []);

  if (isSupabaseMisconfigured()) {
    return <ConfigErrorScreen />;
  }

  if (isBlocked) {
    return <SentinelOverlay />;
  }

  return (
    <LanguageProvider>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <SentinelOverlay />
            <BiometricAppLockOverlay />
            <AdBlockDetector />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/livro/:abbrev/:chapter" element={<Reader />} />
                <Route path="/criar" element={<CreatePage />} />
                <Route path="/buscar" element={<SearchPage />} />
                <Route path="/favoritos" element={<FavoritesPage />} />
                <Route path="/reacoes" element={<Navigate to="/favoritos" replace />} />
                <Route path="/reacao" element={<Navigate to="/favoritos" replace />} />
                <Route path="/ia" element={<AIPage />} />
                <Route path="/devocionais" element={<DevotionalPage />} />
                <Route path="/devocional" element={<Navigate to="/devocionais" replace />} />
                <Route path="/conta" element={<AccountPage />} />
                <Route path="/atualizar-senha" element={<ResetPasswordPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </QueryClientProvider>
        <CookieConsent />
        <WelcomeVersion30Modal />
        <TermsUpdateV30Modal />
        <PwnedPasswordGuard />
      </AuthProvider>
    </LanguageProvider>
  );
};

export default App;
