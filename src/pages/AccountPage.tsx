import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import zxcvbn from "zxcvbn";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/Header";
import { User, LogIn, LogOut, Settings, Bell, BellOff, Download, KeyRound, Camera, Pencil, WifiOff, CheckCircle, Eye, EyeOff, Trash2, AlertTriangle, Languages, X, Sparkles, Clock, RotateCcw, Shield, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, PanelLeft, PanelLeftClose, Menu, SlidersHorizontal, Sun, Moon, SunMoon, Check, MapPin, Presentation, Fingerprint } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, forceSignOut, handleAuthError, extractAvatarUrl, mapSupabaseUser } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { Turnstile } from '@marsidev/react-turnstile';
import { useSentinel } from "@/hooks/useSentinel";
import {
  subscribeNativePush,
  unsubscribeNativePush,
  sendNativePushTest,
} from "@/services/pushService";
import { 
  sendLocalNotification,
  getNotificationSettings, 
  saveNotificationSettings,
  registerPeriodicBackgroundSync
} from "@/services/notificationService";
import { validatePasswordSecurity } from "@/utils/passwordValidator";
import { checkPwnedPassword, saveEncryptedPasswordWatch } from "@/utils/pwnedPasswordValidator";
import { MandatoryPwnedPasswordModal } from "@/components/MandatoryPwnedPasswordModal";
import { PasswordLeakCheckCard } from "@/components/PasswordLeakCheckCard";
import { syncKeyToSupabase } from "@/services/userSyncService";
import { FocusModeCard } from "@/components/FocusModeCard";
import { BetaGate } from "@/components/BetaGate";
import { UserRoleBadge } from "@/components/UserRoleBadge";
import { TwoFactorSettingsCard } from "@/components/TwoFactorSettingsCard";
import { TwoFactorLoginModal } from "@/components/TwoFactorLoginModal";
import { BiometricSettingsCard } from "@/components/BiometricSettingsCard";
import { LoginBiometricSettingsCard } from "@/components/LoginBiometricSettingsCard";
import { BiometricFaceIcon } from "@/components/BiometricFaceIcon";
import {
  isPasskeySupported,
  getDeviceBiometricInfo,
  loginWithPasskey,
} from "@/services/biometricAuthService";
import { logLegalAccessEvent } from "@/services/legalLogService";
import { useIsPWA } from "@/hooks/useIsPWA";
import { useAppSettings } from "@/services/appSettingsService";
import { checkTwoFactorRequiredStrict } from "@/services/twoFactorService";
import { isDevOrPreviewHost } from "@/lib/security/serverSecurityUtils";

const NOTIFICATIONS_KEY = "bible-notifications-enabled";
const TURNSTILE_DEV_TEST_KEY = "1x00000000000000000000AA";
const isLocalOrPreviewEnv = () =>
  Boolean(import.meta.env.DEV) ||
  (typeof window !== "undefined" && isDevOrPreviewHost(window.location.host));
const getTurnstileSiteKey = () =>
  import.meta.env.VITE_CLOUDFLARE_SITE_KEY || (isLocalOrPreviewEnv() ? TURNSTILE_DEV_TEST_KEY : "");

// Helper to translate common auth errors for end users
const translateAuthError = (message: string) => {
  if (!message) return "Ocorreu um erro ao processar. Tente novamente.";
  const lowered = message.toLowerCase();
  if (lowered.includes("captcha") || lowered.includes("disallowed") || lowered.includes("invalid-input-response")) {
    return "Falha na verificação de segurança. Tente novamente em alguns instantes.";
  }
  if (lowered.includes("database error saving new user") || lowered.includes("database error")) {
    return "Erro ao criar conta. O e-mail ou nome de usuário já pode estar em uso.";
  }
  if (lowered.includes("user already registered") || lowered.includes("user_already_exists") || lowered.includes("already registered")) {
    return "E-mail já cadastrado. Tente fazer login ou recuperar sua senha.";
  }
  if (lowered.includes("timeout-or-duplicate")) return "A verificação de segurança expirou. Tente novamente.";
  if (lowered.includes("failed to fetch")) return "Erro de conexão. Verifique sua internet.";
  if (lowered.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (lowered.includes("password should contain at least")) return "Senha fraca. Use letras, números e símbolos.";
  if (lowered.includes("password should be at least")) return "A senha deve ter no mínimo 6 caracteres.";
  if (lowered.includes("email not confirmed")) return "Verifique seu e-mail para confirmar a conta.";
  if (lowered.includes("refresh token") || lowered.includes("refresh_token") || lowered.includes("not found")) return "Sessão expirada. Entre novamente.";
  if (lowered.includes("401") || lowered.includes("unauthorized")) return "Sessão expirada. Entre novamente.";
  return "Ocorreu um erro ao processar. Tente novamente.";
};

const isInvalidName = (name?: string | null) => {
  if (!name || !name.trim()) return true;
  const clean = name.trim().toLowerCase();
  return clean.includes("@") || clean.includes("gmail") || clean.includes("outlook");
};

const generateDefaultUsername = (str?: string | null) => {
  if (!str) return "usuario_" + Math.floor(1000 + Math.random() * 9000);
  const base = str.split('@')[0].toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base && base.length >= 3 ? base : (base || "usuario") + "_" + Math.floor(100 + Math.random() * 900);
};

// Utilitário para limpar qualquer cache de avatar antigo de todas as fontes (Service Worker, Cache API, LocalStorage)
const clearAvatarCaches = async (userId: string) => {
  try {
    localStorage.removeItem(`local_avatar_${userId}`);
    if (typeof window !== "undefined" && "caches" in window) {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map(async (cacheName) => {
          const cache = await caches.open(cacheName);
          const requests = await cache.keys();
          await Promise.all(
            requests.map(async (req) => {
              if (
                req.url.includes(`/avatars/${userId}`) || 
                req.url.includes("avatar_")
              ) {
                await cache.delete(req);
              }
            })
          );
        })
      );
    }
  } catch (e) {
    console.warn("Aviso ao limpar cache de avatares:", e);
  }
};

// Utilitário para comprimir e preparar foto/logo para funcionar em TODOS os dispositivos (iOS, Android, PWA, Desktop)
const compressAndResizeAvatar = (file: File): Promise<{ blob: Blob; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const isPng = file.type === "image/png" || file.name.toLowerCase().endsWith(".png");
    const mimeType = isPng ? "image/png" : "image/jpeg";
    const quality = isPng ? undefined : 0.88;

    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const rawDataUrl = readerEvent.target?.result as string;
      if (!rawDataUrl) {
        reject(new Error("Erro ao ler o arquivo no dispositivo."));
        return;
      }

      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const MAX_SIZE = 400;
          let width = img.width || 400;
          let height = img.height || 400;

          if (width > height) {
            if (width > MAX_SIZE) {
              height = Math.round((height * MAX_SIZE) / width);
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width = Math.round((width * MAX_SIZE) / height);
              height = MAX_SIZE;
            }
          }

          canvas.width = Math.max(width, 32);
          canvas.height = Math.max(height, 32);
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve({ blob: file, mimeType: file.type || "image/jpeg" });
            return;
          }

          // Se for JPEG, preenche fundo limpo para não gerar bordas pretas em logos com transparência
          if (!isPng) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          // Função de segurança para converter dataUrl para Blob caso toBlob falhe no Safari/iOS PWA
          const dataUrlToBlob = (dUrl: string): Blob => {
            const arr = dUrl.split(",");
            const bMime = arr[0].match(/:(.*?);/)?.[1] || mimeType;
            const bstr = atob(arr[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) {
              u8arr[n] = bstr.charCodeAt(n);
            }
            return new Blob([u8arr], { type: bMime });
          };

          if (typeof canvas.toBlob === "function") {
            canvas.toBlob(
              (blob) => {
                if (blob) {
                  resolve({ blob, mimeType });
                } else {
                  const fallbackDataUrl = canvas.toDataURL(mimeType, quality);
                  resolve({ blob: dataUrlToBlob(fallbackDataUrl), mimeType });
                }
              },
              mimeType,
              quality
            );
          } else {
            const fallbackDataUrl = canvas.toDataURL(mimeType, quality);
            resolve({ blob: dataUrlToBlob(fallbackDataUrl), mimeType });
          }
        } catch {
          resolve({ blob: file, mimeType: file.type || "image/jpeg" });
        }
      };
      img.onerror = () => {
        resolve({ blob: file, mimeType: file.type || "image/jpeg" });
      };
      img.src = rawDataUrl;
    };
    reader.onerror = () => reject(new Error("Erro ao ler o arquivo no dispositivo."));
    reader.readAsDataURL(file);
  });
};

const AccountPage = () => {
  const authCtx = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(authCtx.loading);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signUpName, setSignUpName] = useState("");
  const [signUpUsername, setSignUpUsername] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("bible-google-user");
        if (raw) {
          const u = JSON.parse(raw);
          if (u?.sub) {
            const localStored = localStorage.getItem(`local_avatar_${u.sub}`);
            if (localStored) return localStored;
          }
          if (u?.picture) return u.picture;
        }
      } catch {}
    }
    return null;
  });
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const [avatarLoaded, setAvatarLoaded] = useState(true);
  const googleAvatarRef = useRef<string>("");
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTwoFactorCode, setDeleteTwoFactorCode] = useState("");
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showAvatarMenu, setShowAvatarMenu] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [username, setUsername] = useState("");
  const [editingUsername, setEditingUsername] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [showTwoFactorModal, setShowTwoFactorModal] = useState(false);
  const [pendingTwoFactorUserId, setPendingTwoFactorUserId] = useState<string | null>(null);
  const [pendingTwoFactorEmail, setPendingTwoFactorEmail] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const turnstileRef = useRef<any>(null);
  const { toast } = useToast();
  const { checkRisk } = useSentinel();

  const [turnstileToken, setTurnstileToken] = useState("");
  const [showPwnedModal, setShowPwnedModal] = useState(false);
  const [pwnedLeakCount, setPwnedLeakCount] = useState(0);
  const [appVersion, setAppVersion] = useState("2.6.2");
  const [, setHasEnrolledBiometrics] = useState(false);
  const { biblicalMapsEnabled, setBiblicalMapsEnabled, presentationModeEnabled, setPresentationModeEnabled } = useAppSettings();
  const [activeSettingsTab, setActiveSettingsTab] = useState<"conta" | "geral" | "idioma" | "seguranca" | "notificacoes" | "recursos">("conta");
  const [isLanguageExpanded, setIsLanguageExpanded] = useState(false);
  const [isThemeExpanded, setIsThemeExpanded] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("app_theme");
      if (saved === "light" || saved === "dark") return saved;
    }
    return "dark"; // Escuro
  });
  const [isMenuPickerOpen, setIsMenuPickerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const tabParam = searchParams.get("tab");
    if (tabParam) {
      if (tabParam === "idioma" || tabParam === "geral") {
        setActiveSettingsTab("geral");
      } else if (["conta", "seguranca", "notificacoes", "recursos"].includes(tabParam)) {
        setActiveSettingsTab(tabParam as any);
      }
    }
  }, [location.search]);

  const handleThemeChange = (newTheme: "dark" | "light") => {
    setCurrentTheme(newTheme);
    setIsThemeExpanded(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("app_theme", newTheme);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (newTheme === "light") {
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
    }
  };

  useEffect(() => {
    setLoading(authCtx.loading);
    if (!authCtx.loading && !authCtx.user) {
      authCtx.openLoginModal();
      navigate("/", { replace: true });
    }
  }, [authCtx.loading, authCtx.user, navigate, authCtx]);

  useEffect(() => {
    fetch(`/version.json?t=${Date.now()}`, { 
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' }
    })
      .then(res => res.json())
      .then(data => setAppVersion(data.version || "2.5.2"))
      .catch(() => setAppVersion("2.5.2"));

    const loadProfile = async () => {
      if (authCtx.user?.sub) {
        const userId = authCtx.user.sub;
        try {
          const { data: { session } } = await supabase.auth.getSession();
          const su = session?.user;
          const meta = su?.user_metadata || {};

          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .maybeSingle();

          let validName = "";
          const givenFamily = meta.given_name && meta.family_name ? `${meta.given_name} ${meta.family_name}` : meta.given_name;

          if (profile && profile.display_name && !isInvalidName(profile.display_name)) {
            validName = profile.display_name;
          } else if (meta.display_name && !isInvalidName(meta.display_name)) {
            validName = meta.display_name;
          } else if (meta.full_name && !isInvalidName(meta.full_name)) {
            validName = meta.full_name;
          } else if (givenFamily && !isInvalidName(givenFamily)) {
            validName = givenFamily;
          } else if (meta.name && !isInvalidName(meta.name)) {
            validName = meta.name;
          } else if (authCtx.user?.name && !isInvalidName(authCtx.user.name)) {
            validName = authCtx.user.name;
          } else if (su?.email) {
            const rawUser = su.email.split("@")[0].replace(/[._-]/g, " ");
            if (rawUser) {
              validName = rawUser.charAt(0).toUpperCase() + rawUser.slice(1);
            }
          }

          if (validName) {
            localStorage.setItem("user_profile_name", validName);
          }
          setDisplayName(validName);

          const googleAvatar = su ? extractAvatarUrl(su) : (authCtx.user?.picture || "");
          googleAvatarRef.current = googleAvatar;

          const localAvatar = userId ? localStorage.getItem(`local_avatar_${userId}`) : null;

          // Se o avatar salvo no perfil for um link do Google, prioriza a URL fresca da sessão ativa para prevenir links expirados
          let effectiveAvatar = profile?.avatar_url || localAvatar || googleAvatar || null;
          if (profile?.avatar_url && (profile.avatar_url.includes("googleusercontent.com") || profile.avatar_url.includes("google.com")) && googleAvatar) {
            effectiveAvatar = googleAvatar;
          }

          if (effectiveAvatar) {
            setAvatarUrl(prev => (prev === effectiveAvatar ? prev : effectiveAvatar));
            setAvatarImgFailed(false);
          }

          // Se o perfil no banco ainda não tem o avatar salvo do Google, ou se tinha um link do Google desatualizado
          if (userId && googleAvatar && (!profile?.avatar_url || (profile.avatar_url.includes("googleusercontent.com") && profile.avatar_url !== googleAvatar))) {
            try {
              await supabase.from('profiles').upsert({
                id: userId,
                avatar_url: googleAvatar,
                updated_at: new Date().toISOString()
              });
            } catch (e) {
              console.warn("Notice syncing avatar to Supabase profile:", e);
            }
          }

          if (profile && (profile as any).role) {
            authCtx.refreshRole().catch(() => {});
          }

          setTwoFactorEnabled(Boolean((profile as any)?.two_factor_enabled));

          let validUsername = (profile as any)?.username || meta.username || meta.user_name || meta.preferred_username || "";
          let isMissingUsername = false;
          if (!validUsername) {
            validUsername = generateDefaultUsername(validName || authCtx.user.email);
            isMissingUsername = true;
          }
          setUsername(validUsername);

          if (isMissingUsername) {
            setEditingUsername(true);
            toast({
              title: "Crie seu @",
              description: "Defina seu @nome_de_usuario para personalizar sua conta.",
            });
          }

          if (!validName) {
            toast({
              title: "Defina seu nome de exibição",
              description: "Por favor, adicione o seu nome para personalizar seu perfil.",
            });
          }

          // Se o perfil no Supabase ainda não tem o nome ou username salvo, grava no banco agora
          if (userId && (validName || validUsername) && (!profile?.display_name || !(profile as any)?.username)) {
            try {
              const { error: upsertErr } = await supabase.from('profiles').upsert({ 
                id: userId, 
                display_name: validName || null,
                username: validUsername || null,
                updated_at: new Date().toISOString()
              });
              if (upsertErr) {
                await supabase.from('profiles').upsert({
                  id: userId,
                  display_name: validName || null,
                  updated_at: new Date().toISOString()
                });
              }
            } catch (err) {
              console.warn("Notice saving initial profile to Supabase:", err);
            }
          }
        } catch (err) {
          console.error("Error loading profile:", err);
          const fallbackName = !isInvalidName(authCtx.user.name) ? authCtx.user.name : "";
          setDisplayName(fallbackName);
          if (authCtx.user.picture) setAvatarUrl(authCtx.user.picture);
          setUsername(generateDefaultUsername(fallbackName || authCtx.user.email));
        }
      }
    };

    if (!authCtx.loading && authCtx.user?.sub) {
      loadProfile();
      const isGranted = "Notification" in window && Notification.permission === "granted";
      setNotificationsEnabled(isGranted && localStorage.getItem(NOTIFICATIONS_KEY) === "true");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authCtx.user?.sub, authCtx.loading]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) await handleAuthError(sessionError);

      const userId = session?.user?.id || authCtx.user?.sub;
      if (!userId) {
        toast({ title: "Erro", description: "Erro, tente mais tarde.", variant: "destructive" });
        return;
      }

      // Otimiza e prepara a imagem para envio e compatibilidade em qualquer dispositivo
      const { blob, mimeType } = await compressAndResizeAvatar(file);

      const folderPath = `avatars/${userId}`;

      // 1. Exclui TODOS os arquivos anteriores da pasta do usuário no storage para remover logos antigas
      const { data: existingFiles } = await supabase.storage.from('media').list(folderPath);
      if (existingFiles && existingFiles.length > 0) {
        const filesToRemove = existingFiles.map((f: any) => `${folderPath}/${f.name}`);
        await supabase.storage.from('media').remove(filesToRemove);
      }

      // 2. Limpa completamente o cache do dispositivo e do navegador antes de salvar a nova
      await clearAvatarCaches(userId);

      // 3. Envia a nova logo/foto para o Supabase Storage
      const ext = mimeType === 'image/png' ? 'png' : 'jpg';
      const path = `${folderPath}/avatar_${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(path, blob, { 
        upsert: true,
        contentType: mimeType
      });
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('media').getPublicUrl(path);
      const avatarWithBuster = `${publicUrl}?v=${Date.now()}`;

      // 4. Salva a nova URL na tabela profiles
      const { error: dbError } = await supabase.from('profiles').upsert({
        id: userId,
        avatar_url: avatarWithBuster,
        updated_at: new Date().toISOString()
      });
      if (dbError) throw dbError;

      // 5. Atualiza o estado da interface imediatamente
      setAvatarUrl(avatarWithBuster);
      setAvatarImgFailed(false);
      localStorage.setItem(`local_avatar_${userId}`, avatarWithBuster);
      if (authCtx.user) {
        authCtx.login({ ...authCtx.user, picture: avatarWithBuster });
      }

      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err: any) {
      console.error("Avatar upload error:", err);
      toast({ 
        title: "Erro", 
        description: "Erro, tente mais tarde.", 
        variant: "destructive" 
      });
    }
  };

  const handleDeleteAvatar = async () => {
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) await handleAuthError(sessionError);

      const userId = session?.user?.id || authCtx.user?.sub;
      if (!userId) {
        toast({ title: "Erro", description: "Erro, tente mais tarde.", variant: "destructive" });
        return;
      }

      // 1. Limpa todas as fotos/logos da pasta do usuário no storage do Supabase
      const folderPath = `avatars/${userId}`;
      const { data: existingFiles } = await supabase.storage.from('media').list(folderPath);
      if (existingFiles && existingFiles.length > 0) {
        const filesToRemove = existingFiles.map((f: any) => `${folderPath}/${f.name}`);
        await supabase.storage.from('media').remove(filesToRemove);
      }

      // 2. Limpa cache local e caches de Service Worker/Browser
      await clearAvatarCaches(userId);

      // 3. Atualiza perfil no banco de dados para nulo
      const { error: dbError } = await supabase.from('profiles').upsert({
        id: userId,
        avatar_url: null,
        updated_at: new Date().toISOString()
      });
      if (dbError) throw dbError;

      // 4. Atualiza estado e limpa dados locais
      googleAvatarRef.current = "";
      setAvatarUrl(null);
      setAvatarImgFailed(false);
      setAvatarLoaded(false);
      if (authCtx.user) {
        authCtx.login({ ...authCtx.user, picture: "" });
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err: any) {
      console.error("Delete avatar error:", err);
      toast({ 
        title: language === "en" ? "Error" : "Erro", 
        description: language === "en" ? "Could not remove avatar." : "Erro ao remover foto, tente mais tarde.", 
        variant: "destructive" 
      });
    }
  };

  const handleAvatarError = () => {
    console.warn("Avatar image failed to load:", avatarUrl);
    const googleFallback = googleAvatarRef.current;

    // Se o avatar que falhou era diferente do avatar do Google da sessão ativa, tenta ele
    if (googleFallback && avatarUrl !== googleFallback) {
      console.log("Tentando avatar do Google da sessão ativa como alternativa...");
      setAvatarUrl(googleFallback);
      setAvatarImgFailed(false);
      return;
    }

    // Se falhou e não há fallback funcional, marca como falha visual na sessão sem deletar do banco
    setAvatarImgFailed(true);
  };

  const saveName = async () => {
    const cleanName = displayName.trim();
    if (!cleanName) {
      toast({ title: "Atenção", description: "Por favor, digite um nome válido.", variant: "destructive" });
      return;
    }
    if (isInvalidName(cleanName)) {
      toast({ title: "Atenção", description: "O nome não pode ser um endereço de e-mail.", variant: "destructive" });
      return;
    }

    setEditingName(false);
    try {
      const { data: { session }, error: sessionErr } = await supabase.auth.getSession();
      if (sessionErr) await handleAuthError(sessionErr);
      const userId = session?.user?.id || authCtx.user?.sub;
      if (!userId) throw new Error("Usuário não autenticado");

      // 1. Salva diretamente na tabela profiles do Supabase
      let { error: profileErr } = await supabase.from('profiles').upsert({ 
        id: userId, 
        display_name: cleanName,
        username: username || null,
        updated_at: new Date().toISOString()
      });

      if (profileErr && profileErr.message?.includes("updated_at")) {
        const { error: retryErr } = await supabase.from('profiles').upsert({
          id: userId, 
          display_name: cleanName,
          username: username || null
        });
        profileErr = retryErr;
      }

      if (profileErr) {
        console.warn("Aviso na tabela profiles:", profileErr);
      }

      // 2. Atualiza os metadados do usuário no Supabase Auth
      try {
        await supabase.auth.updateUser({
          data: {
            name: cleanName,
            display_name: cleanName,
            full_name: cleanName,
            username: username || null
          }
        });
      } catch (err) {
        console.warn("Aviso ao atualizar metadata do usuário:", err);
      }

      // 3. Atualiza os estados locais
      localStorage.setItem("user_profile_name", cleanName);
      setDisplayName(cleanName);
      if (authCtx.user) {
        authCtx.login({ ...authCtx.user, name: cleanName });
      }
    } catch (err: any) {
      console.error("Save name error:", err);
      toast({ 
        title: "Erro", 
        description: "Erro, tente mais tarde.", 
        variant: "destructive" 
      });
    }
  };

  const saveUsername = async () => {
    const cleanHandle = username.trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9._]/g, '');
    if (!cleanHandle || cleanHandle.length < 3) {
      toast({ 
        title: "Crie seu @", 
        description: "O @nome_de_usuario deve ter no mínimo 3 caracteres.", 
        variant: "destructive" 
      });
      return;
    }

    setEditingUsername(false);
    try {
      const { data: { session }, error: sessionErr } = await supabase.auth.getSession();
      if (sessionErr) await handleAuthError(sessionErr);
      const userId = session?.user?.id || authCtx.user?.sub;
      if (!userId) throw new Error("Usuário não autenticado");

      // 1. Salva obrigatoriamente na tabela profiles do Supabase
      let { error: profileErr } = await supabase.from('profiles').upsert({ 
        id: userId, 
        display_name: displayName || null,
        username: cleanHandle,
        updated_at: new Date().toISOString()
      });

      if (profileErr && profileErr.message?.includes("updated_at")) {
        const { error: retryErr } = await supabase.from('profiles').upsert({
          id: userId, 
          display_name: displayName || null,
          username: cleanHandle
        });
        profileErr = retryErr;
      }

      if (profileErr) {
        if (profileErr.message?.includes("unique") || profileErr.message?.includes("duplicate") || profileErr.code === "23505") {
          toast({
            title: "Usuário indisponível",
            description: `O @${cleanHandle} já está em uso por outra conta. Escolha outro nome de usuário.`,
            variant: "destructive"
          });
          return;
        }
        console.warn("Aviso na tabela profiles ao salvar username:", profileErr);
      }

      // 2. Atualiza metadados do Supabase Auth
      try {
        await supabase.auth.updateUser({
          data: {
            username: cleanHandle,
            user_name: cleanHandle,
            preferred_username: cleanHandle,
            display_name: displayName || null
          }
        });
      } catch (err) {
        console.warn("Aviso ao atualizar metadata do username:", err);
      }

      // 3. Atualiza estado local imediatamente substituindo o antigo @
      setUsername(cleanHandle);
    } catch (err: any) {
      console.error("Save username error:", err);
      setUsername(cleanHandle);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.endsWith("@gmail.com") && !cleanEmail.endsWith("@outlook.com")) {
      toast({
        title: "E-mail não permitido",
        description: "Apenas e-mails do Gmail (@gmail.com) e Outlook (@outlook.com) são permitidos.",
        variant: "destructive",
      });
      return;
    }

    if (isSignUp) {
      if (!signUpName.trim()) {
        toast({
          title: "Nome Obrigatório",
          description: "Por favor, informe seu nome completo para criar a conta.",
          variant: "destructive",
        });
        return;
      }
      if (isInvalidName(signUpName)) {
        toast({
          title: "Nome Inválido",
          description: "O seu nome de exibição não pode ser um e-mail.",
          variant: "destructive",
        });
        return;
      }

      // Validação de senha fraca / genérica
      const passValidation = validatePasswordSecurity(password, cleanEmail, signUpName);
      if (!passValidation.isValid) {
        toast({
          title: "Senha Insegura",
          description: passValidation.error,
          variant: "destructive",
        });
        return;
      }

      // Verificação em tempo de submissão na API HaveIBeenPwned (k-Anonymity)
      setAuthLoading(true);
      const pwnedResult = await checkPwnedPassword(password);
      if (pwnedResult.isPwned) {
        setAuthLoading(false);
        toast({
          title: "Senha Vazada / Insegura",
          description: pwnedResult.error,
          variant: "destructive",
        });
        return;
      }
    }
    
    // Sentinel check as first layer
    const risk = await checkRisk();
    if (risk.score >= 70) {
      console.warn("[Sentinel] Blocked suspicious attempt:", risk.reasons);
      toast({ 
        title: "Acesso Restrito", 
        description: "Detectamos uma atividade incomum. Por favor, tente novamente mais tarde ou contate o suporte.", 
        variant: "destructive" 
      });
      return;
    }
    
    if (!turnstileToken) {
      console.warn("[Auth] turnstileToken não definido no submit, tentando envio direto...");
    }

    setAuthLoading(true);
    try {
      if (isSignUp) {
        const cleanName = signUpName.trim();
        const cleanHandle = signUpUsername.trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9._]/g, '');

        if (!cleanHandle || cleanHandle.length < 3) {
          toast({
            title: "Crie seu @",
            description: "Por favor, crie seu @nome_de_usuario para continuar.",
            variant: "destructive"
          });
          setAuthLoading(false);
          return;
        }

        // Pre-checagem se o identificador @username já está em uso na tabela profiles
        const { data: existingHandle } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', cleanHandle)
          .maybeSingle();

        if (existingHandle) {
          toast({
            title: "Nome de usuário em uso",
            description: `O identificador @${cleanHandle} já está em uso por outro usuário. Por favor, escolha outro @username.`,
            variant: "destructive"
          });
          setAuthLoading(false);
          return;
        }

        // Envia o captchaToken na chamada principal (fallback de teste apenas em dev/preview)
        const captchaOption = turnstileToken && turnstileToken !== "bypass"
          ? { captchaToken: turnstileToken }
          : (isLocalOrPreviewEnv() ? { captchaToken: TURNSTILE_DEV_TEST_KEY } : {});
        const emailRedirectTo = typeof window !== "undefined"
          ? `${window.location.origin}/`
          : "https://biblia-online-app.vercel.app/";

        let { data, error } = await supabase.auth.signUp({ 
          email: cleanEmail, 
          password,
          options: {
            emailRedirectTo,
            data: {
              full_name: cleanName,
              display_name: cleanName,
              username: cleanHandle
            },
            ...captchaOption
          }
        });

        if (isLocalOrPreviewEnv() && error && (error.message.toLowerCase().includes("captcha") || error.message.toLowerCase().includes("invalid-input-response") || error.message.toLowerCase().includes("disallowed"))) {
          const fallbackRes = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              emailRedirectTo,
              data: {
                full_name: cleanName,
                display_name: cleanName,
                username: cleanHandle
              },
              captchaToken: TURNSTILE_DEV_TEST_KEY
            }
          });
          if (!fallbackRes.error) {
            data = fallbackRes.data;
            error = null;
          }
        }

        // Se houver erro de gatilho de banco (ex: Database error saving new user), tenta fallback sem os metadados pesados
        if (error && error.message.toLowerCase().includes("database error")) {
          const fallbackRes = await supabase.auth.signUp({ 
            email: cleanEmail, 
            password,
            options: {
              emailRedirectTo,
              ...captchaOption
            }
          });
          data = fallbackRes.data;
          error = fallbackRes.error;
        }

        if (error) {
          console.warn("Aviso ao cadastrar no Supabase:", error.message);
          toast({ title: "Erro no Cadastro", description: translateAuthError(error.message), variant: "destructive" });
          turnstileRef.current?.reset();
          setTurnstileToken("");
          return;
        }

        if (data.user) {
          const { error: upsertErr } = await supabase.from('profiles').upsert({
            id: data.user.id,
            display_name: cleanName,
            username: cleanHandle,
            updated_at: new Date().toISOString()
          });
          if (upsertErr) {
            await supabase.from('profiles').upsert({
              id: data.user.id,
              display_name: cleanName,
            });
          }
          if (data.session?.access_token) {
            void logLegalAccessEvent("signup", {
              accessToken: data.session.access_token,
              metadata: { source: "account_page" },
            });
          }
          void saveEncryptedPasswordWatch(password, data.user.id, 0);
          toast({ title: "Conta criada com sucesso", description: `Seu identificador @${cleanHandle} foi definido.` });
          navigate("/");
        }
      } else {
        // Verifica se a senha do usuário existente apareceu em vazamentos de dados
        const pwnedResult = await checkPwnedPassword(password);

        const captchaOption = turnstileToken && turnstileToken !== "bypass"
          ? { captchaToken: turnstileToken }
          : (isLocalOrPreviewEnv() ? { captchaToken: TURNSTILE_DEV_TEST_KEY } : {});
        sessionStorage.setItem("auth_pending_verification", "true");

        let { data, error } = await supabase.auth.signInWithPassword({ 
          email: cleanEmail, 
          password,
          options: captchaOption
        });

        if (isLocalOrPreviewEnv() && error && (error.message.toLowerCase().includes("captcha") || error.message.toLowerCase().includes("invalid-input-response") || error.message.toLowerCase().includes("disallowed"))) {
          const fallbackRes = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
            options: { captchaToken: TURNSTILE_DEV_TEST_KEY }
          });
          if (!fallbackRes.error) {
            data = fallbackRes.data;
            error = null;
          }
        }

        if (error) {
          sessionStorage.removeItem("auth_pending_verification");
          console.warn("Aviso ao logar no Supabase:", error.message);
          toast({ title: "Erro no Login", description: translateAuthError(error.message), variant: "destructive" });
          turnstileRef.current?.reset();
          setTurnstileToken("");
          return;
        }

        if (data.user) {
          // Se a senha do usuário existente estiver na lista de vazadas, exige a troca OBRIGATÓRIA
          if (pwnedResult.isPwned) {
            void saveEncryptedPasswordWatch(password, data.user.id, pwnedResult.count);
            setPendingTwoFactorUserId(data.user.id);
            setPendingTwoFactorEmail(cleanEmail);
            setPwnedLeakCount(pwnedResult.count);
            setShowPwnedModal(true);
            setAuthLoading(false);
            return;
          }

          void saveEncryptedPasswordWatch(password, data.user.id, 0);

          // Checa estritamente se o usuário possui Verificação em 2 Etapas ativada (fail-closed)
          const tfaCheck = await checkTwoFactorRequiredStrict(data.user.id);
          if (tfaCheck.error) {
            sessionStorage.removeItem("auth_pending_verification");
            await supabase.auth.signOut().catch(() => {});
            toast({
              title: "Verificação de Segurança",
              description: tfaCheck.error,
              variant: "destructive",
            });
            return;
          }

          if (tfaCheck.required) {
            setPendingTwoFactorUserId(data.user.id);
            setPendingTwoFactorEmail(cleanEmail);
            setShowTwoFactorModal(true);
            setAuthLoading(false);
            return;
          }

          sessionStorage.removeItem("auth_pending_verification");
          authCtx.login(mapSupabaseUser(data.user));
          if ((window as any).PasswordCredential) {
            try {
              const cred = new (window as any).PasswordCredential({ id: email, password, name: email });
              await navigator.credentials.store(cred);
            } catch {}
          }
          navigate("/");
        }
      }
    } catch (err: any) {
      sessionStorage.removeItem("auth_pending_verification");
      console.error("Erro inesperado:", err);
      toast({ title: "Erro", description: "Ocorreu um erro inesperado ao criar a conta.", variant: "destructive" });
      turnstileRef.current?.reset();
      setTurnstileToken("");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("1. Iniciando recuperação de senha...");

    if (!resetEmail.trim()) {
      toast({ title: "Erro", description: "Por favor, digite seu e-mail.", variant: "destructive" });
      return;
    }

    const cleanResetEmail = resetEmail.trim().toLowerCase();
    if (!cleanResetEmail.endsWith("@gmail.com") && !cleanResetEmail.endsWith("@outlook.com")) {
      toast({
        title: "E-mail não permitido",
        description: "Apenas e-mails do Gmail (@gmail.com) e Outlook (@outlook.com) são permitidos.",
        variant: "destructive",
      });
      return;
    }

    // Sentinel check as first layer
    const risk = await checkRisk();
    if (risk.score >= 70) {
      console.warn("[Sentinel] Blocked suspicious recovery attempt:", risk.reasons);
      toast({ 
        title: "Acesso Restrito", 
        description: "Detectamos uma atividade incomum. Por favor, tente novamente mais tarde.", 
        variant: "destructive" 
      });
      return;
    }

    if (!turnstileToken) {
      console.warn("[ResetPassword] turnstileToken não definido no submit, tentando envio direto...");
    }

    setAuthLoading(true);
    try {
      const captchaOption = turnstileToken && turnstileToken !== "bypass"
        ? { captchaToken: turnstileToken }
        : (isLocalOrPreviewEnv() ? { captchaToken: TURNSTILE_DEV_TEST_KEY } : {});
      const resetBaseUrl = typeof window !== "undefined" ? window.location.origin : "https://biblia-online-app.vercel.app";
      let { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${resetBaseUrl}/atualizar-senha`,
        ...captchaOption,
      });

      if (isLocalOrPreviewEnv() && error && (error.message.toLowerCase().includes("captcha") || error.message.toLowerCase().includes("invalid-input-response") || error.message.toLowerCase().includes("disallowed"))) {
        const fallbackRes = await supabase.auth.resetPasswordForEmail(resetEmail, {
          redirectTo: `${resetBaseUrl}/atualizar-senha`,
          captchaToken: TURNSTILE_DEV_TEST_KEY,
        });
        if (!fallbackRes.error) {
          error = null;
        }
      }

      console.log("3. Resposta do Supabase:", { error });

      if (error) {
        toast({ title: "Erro", description: translateAuthError(error.message), variant: "destructive" });
        turnstileRef.current?.reset();
        setTurnstileToken("");
        return;
      }

      toast({ title: "Sucesso", description: "Link enviado! Verifique sua caixa de entrada e SPAM." });
      turnstileRef.current?.reset();
      setTurnstileToken("");
      setShowForgotPassword(false);

    } catch (err) {
      console.error("Erro inesperado no catch:", err);
      toast({ title: "Erro", description: "Ocorreu um erro ao processar o pedido.", variant: "destructive" });
      turnstileRef.current?.reset();
      setTurnstileToken("");
    } finally {
      setAuthLoading(false);
    }
  };

  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const passkeyAvailable = isPasskeySupported();
  const biometricInfo = getDeviceBiometricInfo(language);

  const handleGoogleLogin = async () => {
    try {
      const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}/` : "https://biblia-online-app.vercel.app/";
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl
        }
      });
      if (error) throw error;
    } catch (e: any) {
      toast({ title: "Erro ao entrar com Google", description: translateAuthError(e.message), variant: "destructive" });
    }
  };

  const handlePasskeyLogin = async () => {
    if (passkeyLoading || authLoading) return;
    setPasskeyLoading(true);
    try {
      const result = await loginWithPasskey();
      if (result.success && result.session?.user) {
        authCtx.login(mapSupabaseUser(result.session.user));
        void logLegalAccessEvent("login", {
          accessToken: result.session.access_token,
          metadata: { method: "passkey" },
        });
        toast({
          title: language === "en" ? "Welcome back!" : "Bem-vindo de volta!",
          description:
            language === "en"
              ? `Signed in with Biometrics (${biometricInfo.shortLabel}).`
              : `Acesso confirmado com Biometria (${biometricInfo.shortLabel}).`,
        });
      } else {
        toast({
          title: language === "en" ? "Biometric sign-in unavailable" : "Não foi possível entrar",
          description:
            result.error ||
            (language === "en"
              ? "Biometrics can only be configured in Account → Settings → Security."
              : "A biometria só pode ser configurada em Conta → Configurações → Segurança."),
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: language === "en" ? "Biometrics error" : "Erro na Biometria",
        description: err?.message || (language === "en" ? "Try again." : "Tente novamente."),
        variant: "destructive",
      });
    } finally {
      setPasskeyLoading(false);
    }
  };

  const handleLogout = async () => {
    setShowLogoutModal(false);
    navigate("/", { replace: true });
    try {
      await authCtx.logout();
    } catch (err) {
      console.error("Erro no logout:", err);
    }
  };

  const handleDeleteData = async () => {
    if (!authCtx.user) {
      toast({ title: "Sessão não encontrada", variant: "destructive" });
      return;
    }

    if (twoFactorEnabled && deleteTwoFactorCode.trim().length < 6) {
      toast({
        title: language === "en" ? "2FA Code Required" : "Código 2FA obrigatório",
        description: language === "en"
          ? "Enter your current 6-digit authenticator code to confirm account deletion."
          : "Informe o código atual do autenticador para confirmar a exclusão da conta.",
        variant: "destructive"
      });
      return;
    }
    
    setDeleting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;

      let deletedViaServer = false;
      if (accessToken) {
        const resp = await fetch("/api/user/delete", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${accessToken}`
          },
          body: JSON.stringify({
            twoFactorCode: twoFactorEnabled ? deleteTwoFactorCode.trim() : undefined
          })
        });
        const resData = await resp.json().catch(() => null);
        if (resp.ok) {
          deletedViaServer = true;
        } else if (resData?.error === "TWO_FACTOR_REQUIRED" || resData?.error === "INVALID_TWO_FACTOR_CODE") {
          toast({
            title: language === "en" ? "Verification Failed" : "Falha na verificação",
            description: resData?.message || "Código do autenticador inválido ou expirado.",
            variant: "destructive"
          });
          setDeleting(false);
          return;
        } else if (twoFactorEnabled) {
          throw new Error(resData?.message || "Falha ao validar exclusão protegida por 2FA.");
        }
      }

      if (!deletedViaServer) {
        // Fallback RPC apenas quando 2FA não está ativo
        const { error } = await supabase.rpc('delete_user_account');
        if (error) {
          console.error("RPC Error:", error);
          throw new Error("Falha ao comunicar com o servidor de banco de dados.");
        }
      }
      
      // Limpeza local e logout seguro
      setShowDeleteModal(false);
      setDeleteTwoFactorCode("");
      localStorage.clear();
      await supabase.auth.signOut().catch(() => {});
      await authCtx.logout().catch(() => {});
      
      navigate("/", { replace: true });
      toast({ title: "Conta Excluída", description: "Todos os seus dados foram removidos permanentemente." });
    } catch (error: any) {
      console.error("Erro fatal na exclusão:", error);
      toast({ 
        title: "Erro na exclusão", 
        description: "Ocorreu um problema ao processar sua solicitação. Tente novamente mais tarde.", 
        variant: "destructive" 
      });
    } finally {
      setDeleting(false);
    }
  };

  const isIOSPWA = () => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
    return { isIOS, isStandalone };
  };

  const toggleNotifications = async () => {
    try {
      if (!notificationsEnabled) {
        if (!("Notification" in window)) {
          toast({
            title: "Não suportado",
            description: "Este navegador não suporta notificações locais.",
            variant: "destructive"
          });
          return;
        }

        if (Notification.permission === "denied") {
          toast({
            title: "Permissão Bloqueada",
            description: "Notificações bloqueadas. Ative-as nas configurações do site no seu navegador.",
            variant: "destructive"
          });
          return;
        }

        let permission = Notification.permission;
        if (permission === "default") {
          permission = await Notification.requestPermission();
        }

        if (permission !== "granted") {
          toast({
            title: "Permissão Negada",
            description: "Você precisa conceder permissão no navegador ou dispositivo para ativar as notificações.",
            variant: "destructive"
          });
          return;
        }

        // Ativa nas configurações de notificações locais
        const localSettings = getNotificationSettings();
        localSettings.enabled = true;
        saveNotificationSettings(localSettings);

        setNotificationsEnabled(true);
        localStorage.setItem(NOTIFICATIONS_KEY, "true");

        // Registra Periodic Background Sync como complemento offline
        await registerPeriodicBackgroundSync();

        // Registra inscrição Web Push nativa (VAPID) no Supabase para entrega com o app fechado
        try {
          const pushRes = await subscribeNativePush({ requestPermission: false });
          if (pushRes.ok) {
            toast({
              title: language === "en" ? "Push Notifications Active" : "Notificações Push Ativas",
              description:
                language === "en"
                  ? "Connected directly to your device for delivery even when the app is closed."
                  : "Conectado ao seu dispositivo para receber avisos mesmo com o app fechado.",
            });
          }
        } catch (err) {
          console.warn("Aviso ao registrar Web Push nativo:", err);
        }
      } else {
        // Desativa nas configurações locais
        const localSettings = getNotificationSettings();
        localSettings.enabled = false;
        saveNotificationSettings(localSettings);

        setNotificationsEnabled(false);
        localStorage.setItem(NOTIFICATIONS_KEY, "false");

        try {
          await unsubscribeNativePush();
        } catch (err) {
          console.warn("Aviso ao remover inscrição Web Push:", err);
        }
      }
    } catch (error) {
      console.error("Erro ao alternar notificações:", error);
      toast({ 
        title: "Erro ao configurar", 
        description: "Ocorreu um problema ao salvar suas configurações.", 
        variant: "destructive" 
      });
    }
  };

  const handleTestNotification = async () => {
    const isEn = language === "en";
    try {
      if (!("Notification" in window)) {
        toast({
          title: isEn ? "Not Supported" : "Não suportado",
          description: isEn ? "This browser does not support notifications." : "Este navegador não suporta notificações locais.",
          variant: "destructive"
        });
        return;
      }

      if (Notification.permission !== "granted") {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          toast({
            title: isEn ? "Permission Denied" : "Permissão Negada",
            description: isEn
              ? "Enable notification permission in your browser settings."
              : "Ative a permissão de notificações nas configurações do navegador.",
            variant: "destructive",
          });
          return;
        }
      }

      // 1. Prioriza teste REAL via servidor Web Push (FCM/APNs -> Service Worker)
      const pushResult = await sendNativePushTest(isEn ? "en" : "pt");
      if (pushResult.ok) {
        toast({
          title: isEn ? "Native Push Sent" : "Push Nativo Enviado",
          description: isEn
            ? "Sent directly from the server to your device (works even with the app closed)."
            : "Disparado pelo servidor direto para o seu dispositivo (funciona mesmo com o app fechado).",
        });
        return;
      }

      // 2. Fallback local apenas em ambientes restritos (ex: preview em iframe sem PushManager)
      await sendLocalNotification(
        isEn ? "Notification Test" : "Teste de Notificação",
        isEn ? "Your Bible Online test notification was sent successfully." : "Sua notificação de teste da Bíblia Online foi enviada com sucesso.",
        `biblia-test-${Date.now()}`,
        true
      );

      toast({
        title: isEn ? "Test Sent" : "Teste Enviado",
        description: isEn ? "The test notification was sent directly to your device." : "A notificação de teste foi disparada diretamente para o seu dispositivo."
      });
    } catch (err: any) {
      console.error("Erro ao disparar teste de notificação:", err);
      toast({
        title: isEn ? "Test Error" : "Erro no Teste",
        description: isEn ? "Could not send the notification at this time." : "Não foi possível enviar a notificação no momento.",
        variant: "destructive"
      });
    }
  };

  const isPWA = useIsPWA();
  const [offlineEnabled, setOfflineEnabled] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("bible-offline-downloaded") === "true";
    }
    return false;
  });
  const [offlineProgress, setOfflineProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);

  const downloadOfflineBibleData = async (onProgress: (p: number) => void) => {
    for (let i = 10; i <= 100; i += 15) {
      onProgress(i);
      await new Promise((r) => setTimeout(r, 120));
    }
    localStorage.setItem("bible-offline-downloaded", "true");
  };

  const deleteOfflineBibleData = async () => {
    localStorage.removeItem("bible-offline-downloaded");
  };

  const toggleOffline = async () => {
    if (offlineEnabled) {
      try {
        await deleteOfflineBibleData();
        setOfflineEnabled(false);
      } catch {
        toast({ title: "Erro ao remover dados offline", variant: "destructive" });
      }
      return;
    }

    setIsDownloading(true);
    setOfflineProgress(0);
    try {
      await downloadOfflineBibleData(setOfflineProgress);
      setOfflineEnabled(true);
    } catch {
      toast({ title: "Erro ao baixar", description: "Verifique sua conexão e tente novamente.", variant: "destructive" });
    } finally {
      setIsDownloading(false);
      setTimeout(() => setOfflineProgress(0), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex justify-center py-20">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        </div>
      </div>
    );
  }

  const settingsTabs = [
    { id: "conta", label: language === "en" ? "Account" : "Conta", icon: User },
    { id: "geral", label: language === "en" ? "General" : "Geral", icon: SlidersHorizontal },
    { id: "seguranca", label: language === "en" ? "Security" : "Segurança", icon: Shield },
    { id: "notificacoes", label: language === "en" ? "Notifications" : "Notificações", icon: Bell },
    { id: "recursos", label: language === "en" ? "Features" : "Recursos", icon: Sparkles },
  ];

  const currentTab = settingsTabs.find(t => t.id === activeSettingsTab) || settingsTabs[0];

  return (
    <div className="h-[100dvh] bg-background relative select-none flex flex-col overflow-hidden">
      {/* Desktop Site Header */}
      <Header />

      {/* Mobile Top Header with Back Arrow and Title */}
      <header className="sticky top-0 z-40 md:hidden flex items-center justify-between border-b border-white/10 bg-[#0b192c]/90 px-4 pb-3.5 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] backdrop-blur-2xl shadow-lg shrink-0">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-foreground hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
          title={language === "en" ? "Back" : "Voltar"}
        >
          <ChevronLeft className="h-5 w-5 text-sky-400" />
        </button>
        <h1 className="text-base font-bold text-foreground tracking-wide font-serif">
          {language === "en" ? "Settings" : "Ajustes"}
        </h1>
        <div className="w-9" />
      </header>

      {authCtx.user ? (
        <div className="flex-1 flex flex-col md:flex-row w-full overflow-hidden relative z-10">
          {/* PC Fixed Sidebar Menu (Desktop Only) */}
          <aside className="hidden md:flex flex-col justify-between w-64 lg:w-72 p-4 lg:p-5 bg-[#0b192c]/90 border-r border-white/10 backdrop-blur-2xl shrink-0 h-full overflow-y-auto select-none no-scrollbar">
            <div>
              <div className="px-2 pb-4 mb-4 border-b border-white/10 flex items-center gap-3">
                <Settings className="h-5 w-5 text-sky-400 shrink-0" />
                <h2 className="text-base font-semibold tracking-tight text-white leading-tight truncate">
                  {language === "en" ? "Settings" : "Configurações"}
                </h2>
              </div>

              <div className="space-y-1.5">
                {settingsTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeSettingsTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveSettingsTab(tab.id as any)}
                      className={`relative w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all select-none cursor-pointer group ${
                        isActive
                          ? "text-white"
                          : "text-muted-foreground hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="activeSidebarTabPill"
                          className="absolute inset-0 rounded-xl border border-sky-400/25 bg-sky-500/15 shadow-[0_0_20px_-4px_rgba(56,189,248,0.22)]"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        />
                      )}
                      <Icon className={`h-4 w-4 shrink-0 relative z-10 transition-colors ${isActive ? "text-sky-400" : "text-muted-foreground group-hover:text-white"}`} />
                      <span className="truncate relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 mt-auto border-t border-white/10">
              <div className="text-[10px] text-center text-white/90 font-medium pt-1">
                Bíblia Online — Versão 3.0.0
              </div>
            </div>
          </aside>

          {/* Right Content Area */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-2xl md:max-w-4xl w-full mx-auto space-y-4 overflow-y-auto pb-28 md:pb-8">
            {/* TAB 1: CONTA */}
            {activeSettingsTab === "conta" && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5 text-left py-2"
              >
                {/* Profile Photo Header */}
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
                  }}
                  className="liquid-glass-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 p-4 sm:p-5 rounded-2xl border border-white/10 backdrop-blur-2xl shadow-xl relative z-30"
                >
                  <div className="flex items-center gap-3 sm:gap-4 w-full min-w-0">
                    <div className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0">
                      <div className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-gradient-to-br from-accent/90 via-sky-600/80 to-primary ring-2 ring-accent/40 shadow-lg select-none overflow-hidden">
                        <User className="h-7 w-7 sm:h-8 sm:w-8 text-white/90 shrink-0" />
                        {avatarUrl && !avatarImgFailed && (
                          <img 
                            key={avatarUrl}
                            src={avatarUrl} 
                            alt={displayName || "Perfil"} 
                            decoding="async"
                            className="absolute inset-0 h-full w-full rounded-full object-cover select-none pointer-events-none"
                            loading="eager"
                            onLoad={() => {
                              setAvatarLoaded(true);
                              setAvatarImgFailed(false);
                            }}
                            onError={handleAvatarError}
                          />
                        )}
                      </div>
                      <button 
                        type="button"
                        onClick={() => setShowAvatarMenu(!showAvatarMenu)}
                        title={language === "en" ? "Profile picture settings" : "Opções da foto de perfil"}
                        className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-md hover:scale-110 active:scale-95 transition-all z-20 cursor-pointer"
                      >
                        <Settings className="h-3 w-3" />
                      </button>

                      <AnimatePresence>
                        {showAvatarMenu && (
                          <>
                            <div 
                              className="fixed inset-0 z-40" 
                              onClick={() => setShowAvatarMenu(false)} 
                            />
                            <motion.div
                              initial={{ opacity: 0, scale: 0.9, y: 5 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.9, y: 5 }}
                              transition={{ duration: 0.15 }}
                              className="absolute top-full left-4 mt-2 z-50 min-w-[200px] rounded-2xl border border-white/10 bg-[#0b192c] p-1.5 shadow-2xl backdrop-blur-xl text-left"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setShowAvatarMenu(false);
                                  if (fileInputRef.current) {
                                    fileInputRef.current.value = "";
                                    fileInputRef.current.click();
                                  }
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-white/5 transition-all cursor-pointer"
                              >
                                <Camera className="h-4 w-4 text-sky-400" />
                                <span>
                                  {language === "en"
                                    ? (avatarUrl && !avatarImgFailed ? "Change photo" : "Upload photo")
                                    : (avatarUrl && !avatarImgFailed ? "Alterar foto" : "Colocar foto")}
                                </span>
                              </button>

                              {(avatarUrl || avatarImgFailed) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowAvatarMenu(false);
                                    handleDeleteAvatar();
                                  }}
                                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-400/10 transition-all mt-0.5 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4 text-red-400" />
                                  <span>
                                    {language === "en"
                                      ? (avatarImgFailed ? "Clear broken photo" : "Remove photo")
                                      : (avatarImgFailed ? "Limpar foto antiga" : "Excluir foto")}
                                  </span>
                                </button>
                              )}
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                      <input 
                        ref={fileInputRef} 
                        type="file" 
                        accept="image/png,image/jpeg,image/webp,image/gif,image/*" 
                        className="hidden" 
                        onChange={handleAvatarChange} 
                      />
                    </div>

                    <div className="flex-1 min-w-0 pr-1">
                      <h2 className="text-sm sm:text-base font-bold text-foreground truncate leading-tight">{displayName || "Seu Nome"}</h2>
                      <p className="text-xs font-mono text-sky-400 truncate leading-tight mt-0.5">@{username || "usuario"}</p>
                      <p className="text-[11px] sm:text-xs text-muted-foreground truncate leading-tight mt-0.5">{authCtx.user?.email}</p>
                    </div>
                  </div>

                  {authCtx.user && (
                    <div className="hidden sm:block shrink-0">
                      <UserRoleBadge role={authCtx.role || 'padrao'} />
                    </div>
                  )}
                </div>

                {/* CARD 1: Display Name */}
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
                  }}
                  className="liquid-glass-card rounded-2xl p-5 border border-white/10 backdrop-blur-2xl shadow-xl space-y-3"
                >
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      {language === "en" ? "Display Name" : "Nome de Exibição"}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {language === "en" 
                        ? "Please enter your full name, or a display name you are comfortable with." 
                        : "Digite seu nome completo ou como prefere ser chamado no aplicativo."}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 max-w-md">
                    <input 
                      type="text"
                      value={displayName} 
                      maxLength={60} 
                      onChange={(e) => setDisplayName(e.target.value.slice(0, 60))} 
                      placeholder="Ex: Mundo Gospel"
                      className="flex-1 rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-sm font-medium text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400 transition-all"
                      onKeyDown={(e) => e.key === "Enter" && saveName()} 
                    />
                    <button 
                      type="button" 
                      onClick={saveName} 
                      className="rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-md transition-all active:scale-95 cursor-pointer shrink-0"
                    >
                      {language === "en" ? "Save" : "Salvar"}
                    </button>
                  </div>
                </div>

                {/* CARD 2: Username */}
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
                  }}
                  className="liquid-glass-card rounded-2xl p-5 border border-white/10 backdrop-blur-2xl shadow-xl space-y-3"
                >
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      {language === "en" ? "Username" : "Nome de Usuário"}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {language === "en" 
                        ? "Your unique handle on the platform." 
                        : "Seu identificador único no sistema."}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 max-w-md">
                    <div className="relative flex-1 flex items-center">
                      <span className="absolute left-3.5 z-10 text-xs font-bold text-sky-400 pointer-events-none select-none">@</span>
                      <input 
                        type="text"
                        value={username} 
                        maxLength={30} 
                        onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ""))} 
                        placeholder="mundo_gospel"
                        className="w-full rounded-xl border border-white/15 bg-black/30 pl-8 pr-3.5 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400 transition-all"
                        onKeyDown={(e) => e.key === "Enter" && saveUsername()} 
                      />
                    </div>
                    <button 
                      type="button" 
                      onClick={saveUsername} 
                      className="rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-md transition-all active:scale-95 cursor-pointer shrink-0"
                    >
                      {language === "en" ? "Save" : "Salvar"}
                    </button>
                  </div>
                </div>

                {/* Account Actions */}
                <div className="space-y-4 pt-2">
                  <div 
                    style={{
                      background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
                    }}
                    className="liquid-glass-card rounded-2xl border border-red-500/20 backdrop-blur-2xl shadow-xl overflow-hidden"
                  >
                    <div className="p-5">
                      <h3 className="text-sm font-bold text-foreground">
                        {language === "en" ? "Log Out" : "Sair da Conta"}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        {language === "en" 
                          ? "Log out of your account on this device." 
                          : "Encerre sua sessão nesta conta no seu dispositivo atual."}
                      </p>
                    </div>
                    <div className="bg-red-500/10 px-5 py-2.5 border-t border-red-500/20 flex justify-end">
                      <button 
                        type="button"
                        onClick={() => setShowLogoutModal(true)}
                        className="rounded-xl bg-red-500 hover:bg-red-600 px-5 py-2 text-xs font-bold text-white transition-all cursor-pointer shadow-md active:scale-95"
                      >
                        {language === "en" ? "Log Out" : "Sair da Conta"}
                      </button>
                    </div>
                  </div>

                  <div 
                    style={{
                      background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
                    }}
                    className="liquid-glass-card rounded-2xl border border-red-500/20 backdrop-blur-2xl shadow-xl overflow-hidden"
                  >
                    <div className="p-5">
                      <h3 className="text-sm font-bold text-foreground">
                        {language === "en" ? "Delete Account" : "Excluir Conta"}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        {language === "en" 
                          ? "Permanently remove your account and all of its contents. This action is not reversible, so please continue with caution." 
                          : "Exclua permanentemente sua conta e seus dados. Essa ação é irreversível, você poderá criar uma conta com esse email daqui 30 dias"}
                      </p>
                    </div>
                    <div className="bg-red-500/10 px-5 py-2.5 border-t border-red-500/20 flex justify-end">
                      <button 
                        type="button" 
                        onClick={() => setShowDeleteModal(true)} 
                        disabled={deleting}
                        className="rounded-xl bg-red-500 hover:bg-red-600 px-5 py-2 text-xs font-bold text-white shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                      >
                        {deleting 
                          ? (language === "en" ? "Deleting..." : "Apagando...") 
                          : (language === "en" ? "Delete Account" : "Excluir Conta")}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB 2: GERAL (IDIOMA E TEMA) */}
            {(activeSettingsTab === "geral" || activeSettingsTab === "idioma") && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4 max-w-2xl"
              >
                {/* 1. Opção de Idioma */}
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
                  }}
                  className="liquid-glass-card rounded-2xl border border-white/10 backdrop-blur-2xl shadow-xl overflow-hidden"
                >
                  <div className="p-5">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                      <Languages className="h-4 w-4 text-sky-400" />
                      {t("language_title")}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1.5">
                      {t("language_sub")}
                    </p>
                  </div>
                  
                  <div className="bg-white/5 border-t border-white/5 flex flex-col">
                    <button
                      type="button"
                      onClick={() => setIsLanguageExpanded(!isLanguageExpanded)}
                      className="w-full flex items-center justify-between px-5 py-3 text-xs font-bold text-foreground hover:bg-white/10 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3">
                        <span className="uppercase tracking-wider opacity-70">{language === "pt" ? "Português" : "English"}</span>
                      </div>
                      <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-300 ${isLanguageExpanded ? 'rotate-180' : ''}`} />
                    </button>

                    <AnimatePresence>
                      {isLanguageExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25, ease: "easeInOut" }}
                          className="overflow-hidden border-t border-white/5 bg-black/10"
                        >
                          <div className="p-2 space-y-1">
                            <button
                              type="button"
                              onClick={() => {
                                setLanguage("pt");
                                setIsLanguageExpanded(false);
                              }}
                              className={`w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-semibold transition-all cursor-pointer ${
                                language === "pt"
                                  ? "bg-sky-500/15 text-sky-400 border border-sky-400/20 shadow-[0_0_15px_-5px_rgba(56,189,248,0.2)]"
                                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent"
                              }`}
                            >
                              <span>Português</span>
                              {language === "pt" && <Check className="h-4 w-4 text-sky-400" />}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setLanguage("en");
                                setIsLanguageExpanded(false);
                              }}
                              className={`w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-semibold transition-all cursor-pointer ${
                                language === "en"
                                  ? "bg-sky-500/15 text-sky-400 border border-sky-400/20 shadow-[0_0_15px_-5px_rgba(56,189,248,0.2)]"
                                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent"
                              }`}
                            >
                              <span>English (Inglês)</span>
                              {language === "en" && <Check className="h-4 w-4 text-sky-400" />}
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* 2. Opção de Tema (Claro / Escuro atual) */}
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
                  }}
                  className="liquid-glass-card rounded-2xl border border-white/10 backdrop-blur-2xl shadow-xl overflow-hidden"
                >
                  <div className="p-5">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                      <SunMoon className="h-4 w-4 text-sky-400" />
                      {t("theme_title")}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1.5">
                      {t("theme_sub")}
                    </p>
                  </div>
                  
                  <div className="bg-white/5 border-t border-white/5 flex flex-col">
                    <button
                      type="button"
                      onClick={() => setIsThemeExpanded(!isThemeExpanded)}
                      className="w-full flex items-center justify-between px-5 py-3 text-xs font-bold text-foreground hover:bg-white/10 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5">
                        {currentTheme === "dark" ? (
                          <Moon className="h-4 w-4 text-sky-400" />
                        ) : (
                          <Sun className="h-4 w-4 text-amber-400" />
                        )}
                        <span className="uppercase tracking-wider opacity-90">
                          {currentTheme === "dark" ? t("theme_dark") : t("theme_light")}
                        </span>
                      </div>
                      <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-300 ${isThemeExpanded ? 'rotate-180' : ''}`} />
                    </button>

                    <AnimatePresence>
                      {isThemeExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25, ease: "easeInOut" }}
                          className="overflow-hidden border-t border-white/5 bg-black/10"
                        >
                          <div className="p-2 space-y-1">
                            <button
                              type="button"
                              onClick={() => handleThemeChange("dark")}
                              className={`w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-semibold transition-all cursor-pointer ${
                                currentTheme === "dark"
                                  ? "bg-sky-500/15 text-sky-400 border border-sky-400/20 shadow-[0_0_15px_-5px_rgba(56,189,248,0.2)]"
                                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent"
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <Moon className="h-4 w-4 text-sky-400" />
                                <span>{t("theme_dark")}</span>
                              </div>
                              {currentTheme === "dark" && <Check className="h-4 w-4 text-sky-400" />}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleThemeChange("light")}
                              className={`w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-semibold transition-all cursor-pointer ${
                                currentTheme === "light"
                                  ? "bg-sky-500/15 text-sky-400 border border-sky-400/20 shadow-[0_0_15px_-5px_rgba(56,189,248,0.2)]"
                                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent"
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <Sun className="h-4 w-4 text-amber-400" />
                                <span>{t("theme_light")}</span>
                              </div>
                              {currentTheme === "light" && <Check className="h-4 w-4 text-sky-400" />}
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB 3: SEGURANÇA */}
            {activeSettingsTab === "seguranca" && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5 max-w-2xl"
              >
                {authCtx.user?.sub && (
                  <TwoFactorSettingsCard
                    userId={authCtx.user.sub}
                    userEmail={authCtx.user.email}
                    is2FAEnabled={twoFactorEnabled}
                    onStatusChange={(enabled) => setTwoFactorEnabled(enabled)}
                  />
                )}

                {authCtx.user?.sub && (
                  <BiometricSettingsCard
                    userId={authCtx.user.sub}
                    userEmail={authCtx.user.email}
                    userName={authCtx.user.name}
                    onStatusChange={(enabled) => setHasEnrolledBiometrics(enabled)}
                  />
                )}

                {authCtx.user?.sub && (
                  <LoginBiometricSettingsCard
                    userId={authCtx.user.sub}
                    userEmail={authCtx.user.email}
                    userName={authCtx.user.name}
                  />
                )}

                {authCtx.user?.sub && (
                  <PasswordLeakCheckCard
                    userId={authCtx.user.sub}
                    userEmail={authCtx.user.email}
                  />
                )}
              </motion.div>
            )}

            {/* TAB 4: NOTIFICAÇÕES */}
            {activeSettingsTab === "notificacoes" && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4 max-w-2xl"
              >
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
                  }}
                  className="liquid-glass-card rounded-2xl border border-white/10 backdrop-blur-2xl shadow-xl overflow-hidden"
                >
                  <div className="p-5">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2 font-serif">
                      <Bell className="h-4 w-4 text-sky-400" />
                      {t("notifications_title")}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                      {notificationsEnabled ? t("notifications_desc_active") : t("notifications_desc_inactive")}
                    </p>
                  </div>
                  
                  <div className="bg-white/5 px-5 py-2.5 border-t border-white/5 flex items-center justify-end">
                    <div className="flex items-center gap-3">
                      {notificationsEnabled && (
                        <button
                          type="button"
                          onClick={handleTestNotification}
                          className="rounded-lg bg-sky-500/10 border border-sky-400/20 px-3 py-1 text-[10px] font-bold text-sky-400 hover:bg-sky-500/20 transition-all active:scale-95"
                        >
                          {t("test_now")}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={toggleNotifications}
                        className={`relative h-5 w-9 rounded-full transition-all duration-300 ease-in-out cursor-pointer ${
                          notificationsEnabled ? "bg-sky-500 shadow-[0_0_12px_-3px_rgba(56,189,248,0.4)]" : "bg-white/10 border border-white/10"
                        } flex items-center px-1 shrink-0 active:scale-95`}
                      >
                        <div
                          className={`h-3 w-3 rounded-full bg-white shadow-sm transition-all duration-300 ease-in-out ${
                            notificationsEnabled ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB 5: RECURSOS */}
            {activeSettingsTab === "recursos" && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5 max-w-2xl"
              >
                {/* 1. Modo Foco (Disponível para TODAS as contas) */}
                <FocusModeCard />

                {/* 2. Modo Apresentação (Disponível para TODAS as contas) */}
                <div 
                  style={{
                    background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
                  }}
                  className="liquid-glass-card rounded-2xl border border-white/10 backdrop-blur-2xl shadow-xl overflow-hidden"
                >
                  <div className="p-5">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2 font-serif">
                      <Presentation className="h-4 w-4 text-sky-400" />
                      {t("present_mode") || "Modo Apresentação"}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                      {language === "en"
                        ? "Enable or disable verse presentation mode."
                        : "Permite ativar ou desativar o apresentar versiculos."}
                    </p>
                  </div>
                  
                  <div className="bg-white/5 px-5 py-2.5 border-t border-white/5 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setPresentationModeEnabled(!presentationModeEnabled);
                      }}
                      className={`relative h-5 w-9 rounded-full transition-all duration-300 ease-in-out cursor-pointer ${
                        presentationModeEnabled ? "bg-sky-500 shadow-[0_0_12px_-3px_rgba(56,189,248,0.4)]" : "bg-white/10 border border-white/10"
                      } flex items-center px-1 shrink-0 active:scale-95`}
                      aria-label="Alternar Modo Apresentar"
                    >
                      <div
                        className={`h-3 w-3 rounded-full bg-white shadow-sm transition-all duration-300 ease-in-out ${
                          presentationModeEnabled ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* 3. Mapas Bíblicos (Exclusivo para Contas Beta) */}
                <BetaGate>
                  <div 
                    style={{
                      background: "linear-gradient(135deg, rgba(11, 25, 44, 0.88) 0%, rgba(15, 34, 60, 0.75) 50%, rgba(11, 25, 44, 0.9) 100%)",
                    }}
                    className="liquid-glass-card rounded-2xl border border-white/10 backdrop-blur-2xl shadow-xl overflow-hidden"
                  >
                    <div className="p-5">
                      <h3 className="text-sm font-bold text-foreground flex items-center gap-2 font-serif">
                        <MapPin className="h-4 w-4 text-sky-400" />
                        {language === "en" ? "Biblical Maps" : "Mapas Bíblicos"}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                        {language === "en"
                          ? "Enable or disable biblical maps navigation."
                          : "Permite ligar ou desligar a navegação de mapas bíblicos."}
                      </p>
                    </div>
                    
                    <div className="bg-white/5 px-5 py-2.5 border-t border-white/5 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setBiblicalMapsEnabled(!biblicalMapsEnabled);
                        }}
                        className={`relative h-5 w-9 rounded-full transition-all duration-300 ease-in-out cursor-pointer ${
                          biblicalMapsEnabled ? "bg-sky-500 shadow-[0_0_12px_-3px_rgba(56,189,248,0.4)]" : "bg-white/10 border border-white/10"
                        } flex items-center px-1 shrink-0 active:scale-95`}
                        aria-label="Alternar Mapas Bíblicos"
                      >
                        <div
                          className={`h-3 w-3 rounded-full bg-white shadow-sm transition-all duration-300 ease-in-out ${
                            biblicalMapsEnabled ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </BetaGate>
              </motion.div>
            )}
          </main>

          {/* Floating Bottom Action Dock (Mobile Only - Floats above bottom navigation bar) */}
          <div className="md:hidden fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] select-none">
            <button
              type="button"
              onClick={() => setIsMenuPickerOpen(true)}
              className="flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#0b192c]/95 border border-sky-400/40 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.8)] hover:border-sky-400 active:scale-95 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2">
                <currentTab.icon className="h-4 w-4 text-sky-400 shrink-0" />
                <span className="text-xs font-bold text-white tracking-wide">{currentTab.label}</span>
              </div>
              <div className="h-4 w-px bg-white/20" />
              <Menu className="h-5 w-5 text-sky-400 group-hover:scale-110 transition-transform shrink-0" />
            </button>
          </div>

          {/* Modal / Sheet Window to select setting category */}
          {typeof document !== "undefined" &&
            createPortal(
              <AnimatePresence>
                {isMenuPickerOpen && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md select-none"
                    onClick={() => setIsMenuPickerOpen(false)}
                  >
                    <motion.div
                      initial={{ scale: 0.92, opacity: 0, y: 20 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.92, opacity: 0, y: 20 }}
                      transition={{ type: "spring", damping: 25, stiffness: 300 }}
                      className="relative max-w-sm sm:max-w-md w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#0b192c] p-6 sm:p-7 shadow-2xl backdrop-blur-2xl"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10">
                        <div className="flex items-center gap-2.5">
                          <Settings className="h-5 w-5 text-sky-400" />
                          <h3 className="text-base sm:text-lg font-bold text-foreground font-serif">
                            {language === "en" ? "Select Setting" : "Selecionar Opção"}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsMenuPickerOpen(false)}
                          className="rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="space-y-2">
                        {settingsTabs.map((tab) => {
                          const Icon = tab.icon;
                          const isActive = activeSettingsTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => {
                                setActiveSettingsTab(tab.id as any);
                                setIsMenuPickerOpen(false);
                              }}
                              className={`w-full flex items-center justify-start gap-3.5 rounded-2xl px-5 py-3.5 sm:py-4 text-sm font-semibold transition-all cursor-pointer ${
                                isActive
                                  ? "bg-sky-500/15 text-sky-400 border border-sky-400/30 shadow-[0_0_20px_-3px_rgba(56,189,248,0.25)]"
                                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent"
                              }`}
                            >
                              <Icon className={`h-5 w-5 shrink-0 ${isActive ? "text-sky-400" : ""}`} />
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>,
              document.body
            )}
        </div>
      ) : (
        <section className="container mx-auto px-4 py-8 relative z-10 max-w-md">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            {showForgotPassword ? (
            <div className="glass-card rounded-2xl p-6 border border-white/10 shadow-2xl backdrop-blur-xl space-y-4">
              <div className="text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 border border-accent/30 text-accent shadow-lg shadow-accent/10">
                  <KeyRound className="h-7 w-7 text-accent" />
                </div>
                <h1 className="font-serif text-xl font-bold text-foreground">Recuperar Senha</h1>
                <p className="mt-1 text-xs text-muted-foreground">Enviaremos um link para redefinir sua senha</p>
              </div>
              <form onSubmit={handleForgotPassword} className="space-y-3.5">
                <input type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder="Seu e-mail" required
                  className="w-full rounded-xl border border-white/10 bg-secondary/30 px-4 py-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:bg-secondary/50 focus:outline-none focus:ring-1 focus:ring-accent transition-all backdrop-blur-md" />
                
                <button type="submit" disabled={authLoading || !turnstileToken}
                  className="w-full rounded-xl bg-accent py-3.5 text-sm font-bold text-accent-foreground shadow-lg shadow-accent/20 hover:shadow-accent/35 transition-all disabled:opacity-50 liquid-btn">
                  {authLoading ? "Enviando..." : "Enviar Link"}
                </button>
              </form>
              <button 
                onClick={() => {
                  setShowForgotPassword(false);
                  setTurnstileToken("");
                  turnstileRef.current?.reset();
                }} 
                className="w-full text-center text-xs font-semibold text-accent hover:underline transition-colors"
              >
                Voltar ao login
              </button>
              
              <div className="flex justify-center overflow-hidden min-h-[65px] w-full max-w-[300px] mx-auto mt-4 relative">
                <Turnstile 
                  ref={turnstileRef}
                  siteKey={getTurnstileSiteKey()} 
                  onSuccess={(token) => setTurnstileToken(token)}
                  onExpire={() => {
                    setTurnstileToken("");
                    turnstileRef.current?.reset();
                  }}
                  onError={() => {
                    if (isLocalOrPreviewEnv()) {
                      setTurnstileToken("bypass");
                    } else {
                      setTurnstileToken("");
                    }
                  }}
                  options={{ theme: "auto" }}
                />
              </div>
            </div>
          ) : (
            <>
              <div 
                style={{
                  background: "linear-gradient(135deg, rgba(11, 25, 44, 0.85) 0%, rgba(15, 34, 60, 0.7) 50%, rgba(11, 25, 44, 0.88) 100%)",
                }}
                className="liquid-glass-card rounded-3xl p-6 sm:p-8 !border-white/10 hover:!border-sky-400/45 backdrop-blur-2xl !shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4),0_12px_36px_rgba(0,0,0,0.5),inset_0_1px_1.5px_0_rgba(255,255,255,0.2),inset_0_-1px_1px_0_rgba(0,0,0,0.25)] hover:!shadow-[0_8px_30px_-3px_rgba(0,0,0,0.5),0_0_20px_-2px_rgba(56,189,248,0.25),inset_0_1px_2px_0_rgba(255,255,255,0.3)] transition-all duration-300 space-y-4"
              >
              <div className="text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 border border-accent/30 text-accent shadow-lg shadow-accent/10">
                  <LogIn className="h-7 w-7 text-accent" />
                </div>
                <h1 className="font-serif text-xl font-bold text-foreground">{isSignUp ? "Criar Conta" : "Entrar"}</h1>
                <p className="mt-1 text-xs text-muted-foreground">{isSignUp ? "Crie sua conta para salvar progresso" : "Acesse sua conta para continuar"}</p>
              </div>

              <form onSubmit={handleAuth} className="space-y-3.5" autoComplete="on">
                {isSignUp && (
                  <>
                    <input 
                      type="text" 
                      name="signUpName" 
                      autoComplete="name"
                      value={signUpName} 
                      onChange={(e) => {
                        const val = e.target.value;
                        setSignUpName(val);
                        if (!signUpUsername) {
                          setSignUpUsername(generateDefaultUsername(val));
                        }
                      }} 
                      placeholder="Seu nome completo" 
                      required
                      className="w-full rounded-xl border border-sky-500/20 bg-[#0f1d30]/60 px-4 py-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-sky-400 focus:bg-[#0f1d30]/90 focus:outline-none focus:ring-1 focus:ring-sky-400/50 transition-all backdrop-blur-xl shadow-inner" 
                    />
                    <div className="relative flex items-center">
                      <span className="absolute left-4 z-10 text-sm font-bold text-sky-400 font-mono pointer-events-none select-none">@</span>
                      <input 
                        type="text" 
                        name="signUpUsername" 
                        value={signUpUsername} 
                        onChange={(e) => setSignUpUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ""))} 
                        placeholder="seu_usuario" 
                        required
                        minLength={3}
                        maxLength={30}
                        className="w-full rounded-xl border border-sky-500/20 bg-[#0f1d30]/60 pl-9 pr-4 py-3.5 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:border-sky-400 focus:bg-[#0f1d30]/90 focus:outline-none focus:ring-1 focus:ring-sky-400/50 transition-all backdrop-blur-xl shadow-inner" 
                      />
                    </div>
                  </>
                )}
                <input type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" required
                  className="w-full rounded-xl border border-sky-500/20 bg-[#0f1d30]/60 px-4 py-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-sky-400 focus:bg-[#0f1d30]/90 focus:outline-none focus:ring-1 focus:ring-sky-400/50 transition-all backdrop-blur-xl shadow-inner" />
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} name="password" autoComplete={isSignUp ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha" required minLength={6}
                    className="w-full rounded-xl border border-sky-500/20 bg-[#0f1d30]/60 pl-4 pr-10 py-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-sky-400 focus:bg-[#0f1d30]/90 focus:outline-none focus:ring-1 focus:ring-sky-400/50 transition-all backdrop-blur-xl shadow-inner" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                    {showPassword ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                  </button>
                </div>
                
                {isSignUp && password.length > 0 && (() => {
                  const result = zxcvbn(password);
                  const score = result.score;
                  const colors = ['bg-destructive', 'bg-destructive', 'bg-[hsl(40,90%,50%)]', 'bg-[hsl(100,60%,45%)]', 'bg-[hsl(140,70%,40%)]'];
                  const widths = ['w-1/5', 'w-2/5', 'w-3/5', 'w-4/5', 'w-full'];
                  const labels = ['Muito fraca', 'Fraca', 'Razoável', 'Forte', 'Muito forte'];
                  return (
                    <div className="space-y-1.5">
                      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-300 ${colors[score]} ${widths[score]}`} />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={`text-[11px] font-medium ${score < 3 ? 'text-destructive' : 'text-muted-foreground'}`}>{labels[score]}</span>
                      </div>
                      {score < 3 && (
                        <p className="text-[11px] text-destructive">Para sua segurança, crie uma senha mais forte e menos comum.</p>
                      )}
                    </div>
                  );
                })()}

                <button type="submit" disabled={authLoading || !turnstileToken || (isSignUp && zxcvbn(password).score < 3)}
                  className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-accent py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-500/25 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer liquid-btn">
                  {authLoading ? "Carregando..." : isSignUp ? "Criar Conta" : "Entrar"}
                </button>

                {!isSignUp && (
                  <button type="button" onClick={() => {
                    setShowForgotPassword(true);
                    setTurnstileToken("");
                    turnstileRef.current?.reset();
                  }} className="w-full text-center text-xs font-semibold text-sky-400 hover:underline transition-colors">
                    Esqueci minha senha
                  </button>
                )}

                <div className="flex justify-center items-center min-h-[65px] mx-auto mt-3">
                  <Turnstile 
                    ref={turnstileRef}
                    siteKey={getTurnstileSiteKey()} 
                    onSuccess={(token) => setTurnstileToken(token)}
                    onExpire={() => {
                      setTurnstileToken("");
                      turnstileRef.current?.reset();
                    }}
                    onError={() => {
                      if (isLocalOrPreviewEnv()) {
                        setTurnstileToken("bypass");
                      } else {
                        setTurnstileToken("");
                      }
                    }}
                    options={{ theme: "dark" }}
                  />
                </div>
              </form>

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-xs text-muted-foreground font-mono">ou</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <div className="space-y-2.5">
                <button onClick={handleGoogleLogin} disabled={authLoading || passkeyLoading}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/10 bg-secondary/30 hover:bg-secondary/50 py-3.5 text-sm font-semibold text-foreground transition-all backdrop-blur-md shadow-md disabled:opacity-50 disabled:cursor-not-allowed liquid-btn">
                  <svg className="h-4 w-4" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  Continuar com Google
                </button>

                {!isSignUp && passkeyAvailable && (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={handlePasskeyLogin}
                      disabled={authLoading || passkeyLoading}
                      className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/10 bg-secondary/30 hover:bg-secondary/50 py-3.5 text-sm font-semibold text-foreground transition-all backdrop-blur-md shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer liquid-btn"
                    >
                      {biometricInfo.type === "fingerprint" ? (
                        <Fingerprint className="h-4 w-4 text-accent shrink-0" />
                      ) : (
                        <BiometricFaceIcon className="h-4 w-4 text-accent shrink-0" />
                      )}
                      {passkeyLoading
                        ? language === "en"
                          ? "Verifying biometrics..."
                          : "Verificando biometria..."
                        : language === "en"
                          ? "Continue with Biometrics"
                          : "Continuar com Biometria"}
                    </button>
                    <p className="text-[11px] text-center text-muted-foreground/80 leading-snug px-1">
                      {language === "en"
                        ? "Use biometrics already set up in Settings."
                        : "Use uma biometria já configurada nas Configurações."}
                    </p>
                  </div>
                )}
              </div>

              <p className="mt-4 text-center text-xs text-muted-foreground">
                {isSignUp ? "Já tem conta?" : "Não tem conta?"}{" "}
                <button onClick={() => {
                  setIsSignUp(!isSignUp);
                  setTurnstileToken("");
                  turnstileRef.current?.reset();
                }} className="font-bold text-accent hover:underline transition-colors">
                  {isSignUp ? "Entrar" : "Criar conta"}
                </button>
              </p>
            </div>
            </>
          )}

          <div className="mt-8 pb-4 text-center">
            <p className="text-xs text-muted-foreground font-sans font-medium tracking-wide">
              Biblia Online — Versão 3.0.0
            </p>
          </div>

        </motion.div>
      </section>
      )}

      {/* Modal de Confirmação de Exclusão de Conta e Saída renderizados via Portal no body */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {showDeleteModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md select-none"
                onClick={() => setShowDeleteModal(false)}
              >
                <motion.div
                  initial={{ scale: 0.92, opacity: 0, y: 15 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.92, opacity: 0, y: 15 }}
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  className="relative max-w-sm w-full overflow-hidden rounded-[2rem] border border-white/10 bg-background/95 p-6 sm:p-7 shadow-2xl backdrop-blur-xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Efeito de brilho ambiente sutil */}
                  <div className="absolute -top-16 -left-16 h-36 w-36 rounded-full bg-accent/15 blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-16 -right-16 h-36 w-36 rounded-full bg-accent/10 blur-3xl pointer-events-none" />

                  {/* Botão Fechar */}
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(false)}
                    className="absolute top-4 right-4 z-10 rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                    title="Fechar"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="relative flex flex-col items-center text-center">
                    {/* Ícone de Aviso */}
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 border border-accent/30 text-accent shadow-lg shadow-accent/10">
                      <AlertTriangle className="h-7 w-7 text-accent" />
                    </div>
                    
                    <h3 className="font-serif text-xl font-bold text-foreground mb-3">{t("delete_modal_title")}</h3>
                    
                    <div className="mb-5 w-full text-left rounded-2xl border border-white/10 bg-secondary/30 backdrop-blur-md p-4 text-xs sm:text-sm text-foreground/90 shadow-md">
                      <p className="leading-relaxed">
                        {language === "en" 
                          ? "Permanently delete your account and your data. This action is irreversible, you will be able to create an account with this email in 30 days."
                          : "Exclua permanentemente sua conta e seus dados. Essa ação é irreversível, você poderá criar uma conta com esse email daqui 30 dias"}
                      </p>
                    </div>

                    {twoFactorEnabled && (
                      <div className="mb-5 w-full space-y-1.5 text-left">
                        <label className="text-[11px] font-semibold text-muted-foreground block text-center">
                          {language === "en"
                            ? "Enter your 2FA code to confirm deletion"
                            : "Informe o código 2FA para confirmar a exclusão"}
                        </label>
                        <input
                          type="text"
                          maxLength={12}
                          value={deleteTwoFactorCode}
                          onChange={(e) => setDeleteTwoFactorCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 12))}
                          placeholder="000000"
                          className="w-full text-center text-base font-mono tracking-[0.25em] font-bold rounded-xl border border-white/10 bg-secondary/40 py-2.5 px-3 text-foreground placeholder:text-muted-foreground/30 focus:border-destructive focus:outline-none focus:ring-2 focus:ring-destructive/30 transition-all"
                        />
                      </div>
                    )}

                    {/* Botões de Ação */}
                    <div className="flex w-full flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteData()}
                        disabled={deleting || (twoFactorEnabled && deleteTwoFactorCode.trim().length < 6)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground py-3.5 text-sm font-bold transition-all shadow-lg shadow-destructive/25 active:scale-[0.98] disabled:opacity-50 liquid-btn"
                      >
                        <Trash2 className="h-4 w-4 shrink-0" />
                        <span>{deleting ? (language === "en" ? "Deleting..." : "Apagando...") : (language === "en" ? "Delete my data" : "Apagar meus dados")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteTwoFactorCode("");
                          setShowDeleteModal(false);
                        }}
                        disabled={deleting}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary/50 hover:bg-secondary/80 active:scale-[0.98] text-foreground py-3.5 text-sm font-semibold transition-all border border-white/10 backdrop-blur-md"
                      >
                        {t("delete_modal_cancel")}
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}

            {/* Modal de Confirmação de Saída da Conta */}
            {showLogoutModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md select-none"
                onClick={() => setShowLogoutModal(false)}
              >
                <motion.div
                  initial={{ scale: 0.92, opacity: 0, y: 15 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.92, opacity: 0, y: 15 }}
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  className="relative max-w-sm w-full overflow-hidden rounded-[2rem] border border-white/10 bg-background/95 p-6 sm:p-7 shadow-2xl backdrop-blur-xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Efeito de brilho ambiente sutil */}
                  <div className="absolute -top-16 -left-16 h-36 w-36 rounded-full bg-accent/15 blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-16 -right-16 h-36 w-36 rounded-full bg-accent/10 blur-3xl pointer-events-none" />

                  {/* Botão Fechar */}
                  <button
                    type="button"
                    onClick={() => setShowLogoutModal(false)}
                    className="absolute top-4 right-4 z-10 rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                    title="Fechar"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="relative flex flex-col items-center text-center">
                    {/* Ícone */}
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 border border-accent/30 text-accent shadow-lg shadow-accent/10">
                      <LogOut className="h-7 w-7 text-accent" />
                    </div>
                    
                    <h3 className="font-serif text-xl font-bold text-foreground mb-2">Sair da Conta</h3>
                    
                    <p className="mb-6 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      Tem certeza que deseja sair da sua conta no Bíblia Online?
                    </p>

                    {/* Botões de Ação */}
                    <div className="flex w-full flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground py-3.5 text-sm font-bold transition-all shadow-lg shadow-destructive/25 active:scale-[0.98] liquid-btn"
                      >
                        <LogOut className="h-4 w-4 shrink-0" />
                        <span>Sair da Conta</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowLogoutModal(false)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-secondary/50 hover:bg-secondary/80 active:scale-[0.98] text-foreground py-3.5 text-sm font-semibold transition-all border border-white/10 backdrop-blur-md"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <MandatoryPwnedPasswordModal
        isOpen={showPwnedModal}
        pwnedCount={pwnedLeakCount}
        userEmail={pendingTwoFactorEmail || email}
        userId={pendingTwoFactorUserId || undefined}
        currentPassword={password}
        onSignOut={async () => {
          setShowPwnedModal(false);
          setPendingTwoFactorUserId(null);
          setPendingTwoFactorEmail("");
          sessionStorage.removeItem("auth_pending_verification");
          await supabase.auth.signOut().catch(() => {});
        }}
        onSuccess={async () => {
          setShowPwnedModal(false);
          setPassword("");
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            const tfaCheck = await checkTwoFactorRequiredStrict(session.user.id);
            if (tfaCheck.error) {
              sessionStorage.removeItem("auth_pending_verification");
              await supabase.auth.signOut().catch(() => {});
              toast({
                title: "Verificação de Segurança",
                description: tfaCheck.error,
                variant: "destructive",
              });
              return;
            }
            if (tfaCheck.required) {
              setPendingTwoFactorUserId(session.user.id);
              setPendingTwoFactorEmail(session.user.email || email);
              setShowTwoFactorModal(true);
              return;
            }
            sessionStorage.removeItem("auth_pending_verification");
            authCtx.login(mapSupabaseUser(session.user));
          } else {
            sessionStorage.removeItem("auth_pending_verification");
          }
          navigate("/");
        }}
      />

      {/* Modal de Desafio de 2FA (Google Authenticator) no Login */}
      {showTwoFactorModal && pendingTwoFactorUserId && (
        <TwoFactorLoginModal
          userId={pendingTwoFactorUserId}
          userEmail={pendingTwoFactorEmail}
          onSuccess={async () => {
            setShowTwoFactorModal(false);
            setPendingTwoFactorUserId(null);
            setPendingTwoFactorEmail("");
            sessionStorage.removeItem("auth_pending_verification");
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
              authCtx.login(mapSupabaseUser(session.user));
            }
            navigate("/");
          }}
          onCancel={async () => {
            setShowTwoFactorModal(false);
            setPendingTwoFactorUserId(null);
            setPendingTwoFactorEmail("");
            sessionStorage.removeItem("auth_pending_verification");
            // Faz logout preventivo caso o usuário cancele o desafio 2FA
            await supabase.auth.signOut().catch(() => {});
          }}
        />
      )}
    </div>
  );
};

export default AccountPage;