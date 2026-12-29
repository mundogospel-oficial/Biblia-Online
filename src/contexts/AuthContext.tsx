import { createContext, useContext, useState, useEffect, useRef, ReactNode } from "react";
import { supabase, isAuthRefreshError } from "@/integrations/supabase/client";
import type { User as SupaUser } from "@supabase/supabase-js";
import { setupPushNotifications } from "@/services/pushService";
import { syncAllUserDataFromSupabaseOnLogin, deactivatePlansAndSyncOnLogout, clearAllLocalUserData } from "@/services/userSyncService";
import { saveVerifiedRole, getVerifiedRoleFromCache, verifyBetaPermissionWithServer } from "@/services/tamperProtectionService";
import { sanitizeAvatarUrl } from "@/lib/security/serverSecurityUtils";
import { LoginModal } from "@/components/LoginModal";
import { logLegalAccessEvent } from "@/services/legalLogService";
import { toast } from "@/hooks/use-toast";

export interface GoogleUser {
  name: string;
  email: string;
  picture: string;
  sub: string;
  role?: string;
}

interface AuthContextType {
  user: GoogleUser | null;
  isLoggedIn: boolean;
  login: (userData: GoogleUser) => void;
  logout: () => Promise<void>;
  loading: boolean;
  role: string;
  isBeta: boolean;
  isAdmin: boolean;
  hasAccess: (requiredRole?: string) => boolean;
  refreshRole: () => Promise<string>;
  isLoginModalOpen: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoggedIn: false,
  login: () => {},
  logout: async () => {},
  loading: true,
  role: 'padrao',
  isBeta: false,
  isAdmin: false,
  hasAccess: () => false,
  refreshRole: async () => 'padrao',
  isLoginModalOpen: false,
  openLoginModal: () => {},
  closeLoginModal: () => {},
});

export const useAuth = () => useContext(AuthContext);

const BIBLE_USER_KEY = "bible-google-user";

const getStoredUser = (): GoogleUser | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(BIBLE_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && (parsed.email || parsed.sub)) {
      return parsed as GoogleUser;
    }
  } catch (e) {
    console.error("Erro ao ler dados do usuário do localStorage:", e);
  }
  return null;
};

const setStoredUser = (userData: GoogleUser | null) => {
  if (typeof window === "undefined") return;
  try {
    if (userData) {
      localStorage.setItem(BIBLE_USER_KEY, JSON.stringify(userData));
    } else {
      localStorage.removeItem(BIBLE_USER_KEY);
    }
  } catch (e) {
    console.error("Erro ao salvar dados do usuário no localStorage:", e);
  }
};

const isInvalidName = (name?: string | null) => {
  if (!name || !name.trim()) return true;
  const clean = name.trim().toLowerCase();
  return (
    clean.includes("@") ||
    clean.includes("gmail") ||
    clean.includes("outlook") ||
    clean.includes("mundo gospel") ||
    clean.includes("mundogospel") ||
    clean.includes("mundo_gospel") ||
    clean.includes("biblia online") ||
    clean.includes("ia biblica")
  );
};

export const extractAvatarUrl = (su: SupaUser | null | undefined): string => {
  if (!su) return "";
  const meta = su.user_metadata || {};
  
  const candidates: any[] = [
    meta.avatar_url,
    meta.picture,
    meta.avatar,
    meta.profile_image,
  ];

  // Procura nas identities do provedor (Google, etc.)
  if (Array.isArray(su.identities)) {
    for (const ident of su.identities) {
      const idData = ident.identity_data || {};
      candidates.push(idData.avatar_url, idData.picture, idData.avatar);
    }
  }

  for (const c of candidates) {
    const safeUrl = sanitizeAvatarUrl(c);
    if (safeUrl) {
      return safeUrl;
    }
  }

  return "";
};

export function mapSupabaseUser(su: SupaUser): GoogleUser {
  const meta = su.user_metadata || {};
  const givenFamily = meta.given_name && meta.family_name ? `${meta.given_name} ${meta.family_name}` : meta.given_name;
  
  const candidates = [
    meta.display_name,
    meta.full_name,
    givenFamily,
    meta.name,
  ];

  if (Array.isArray(su.identities)) {
    for (const ident of su.identities) {
      const idData = ident.identity_data || {};
      const identGivenFamily = idData.given_name && idData.family_name ? `${idData.given_name} ${idData.family_name}` : idData.given_name;
      candidates.push(idData.full_name, identGivenFamily, idData.name, idData.display_name);
    }
  }

  let validName = candidates.find(n => typeof n === "string" && !isInvalidName(n)) || "";
  
  // Se nenhum nome válido foi encontrado nas metadados, extrai o nome de usuário do e-mail
  if (!validName && su.email) {
    const rawUser = su.email.split("@")[0].replace(/[._-]/g, " ");
    if (rawUser) {
      validName = rawUser.charAt(0).toUpperCase() + rawUser.slice(1);
    }
  }

  const picture = extractAvatarUrl(su);

  return {
    name: validName,
    email: su.email || meta.email || "",
    picture: picture,
    sub: su.id,
  };
}

export const forceSignOut = async () => {
  try {
    // 1. Previne reautenticação automática do navegador (Credential Manager API)
    if (typeof window !== "undefined" && (navigator as any).credentials?.preventSilentAccess) {
      await (navigator as any).credentials.preventSilentAccess().catch(() => {});
    }

    // 2. Limpeza completa dos dados do usuário do localStorage
    clearAllLocalUserData();

    // 3. Encerra a sessão no Supabase globalmente
    await supabase.auth.signOut({ scope: "global" }).catch(() => {
      return supabase.auth.signOut().catch(() => {});
    });

    // 4. Limpeza manual agressiva de TODOS os tokens e chaves sensíveis no localStorage
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (
        key.startsWith('sb-') || 
        key.includes('supabase.auth') || 
        key.includes('user_') ||
        key.startsWith('secure_role_payload_') ||
        key.startsWith('bible_biometric_') ||
        key.startsWith('biblia_pw_watch_') ||
        key === 'bible-google-user'
      )) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));

    // 5. Limpa sessionStorage
    try { sessionStorage.clear(); } catch {}

    // 6. Notifica outras abas e componentes locais sobre o deslogamento
    localStorage.setItem('auth-sync-logout', Date.now().toString());
    window.dispatchEvent(new Event('auth-sync-logout-local'));

    console.log("Limpeza profunda e completa de sessão realizada.");
  } catch (err) {
    console.error("Erro durante a limpeza de sessão:", err);
  }
};

/**
 * Centrally handles auth errors, specifically "Invalid Refresh Token"
 */
export const handleAuthError = async (error: any): Promise<boolean> => {
  if (!error) return false;
  
  if (isAuthRefreshError(error)) {
    console.warn("Auth error detected, cleaning up session...");
    await forceSignOut();
    return true;
  }
  return false;
};

const fetchProfileRole = async (userId: string): Promise<string> => {
  if (!userId) return 'padrao';
  try {
    // 1. Consulta autoritativa direta com o servidor/Supabase
    const { role: serverRole, authoritative } = await verifyBetaPermissionWithServer();
    if (authoritative) {
      // Confia sempre na resposta autoritativa do servidor, inclusive em caso de rebaixamento para 'padrao'
      const clean = String(serverRole || 'padrao').trim().toLowerCase();
      return clean === 'admin' ? 'admin' : clean === 'beta' ? 'beta' : 'padrao';
    }

    // 2. Apenas em caso de falha de rede/offline, valida usando assinatura criptográfica local
    const verifiedCachedRole = await getVerifiedRoleFromCache(userId);
    const cleanCache = (verifiedCachedRole || 'padrao').trim().toLowerCase();
    return cleanCache === 'admin' ? 'admin' : cleanCache === 'beta' ? 'beta' : 'padrao';
  } catch {
    const fallback = await getVerifiedRoleFromCache(userId);
    const clean = (fallback || 'padrao').trim().toLowerCase();
    return clean === 'admin' ? 'admin' : clean === 'beta' ? 'beta' : 'padrao';
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<GoogleUser | null>(() => getStoredUser());
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string>('padrao');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const prevUserSubRef = useRef<string | null>(getStoredUser()?.sub || null);
  const lastWelcomeAtRef = useRef<number>(0);

  const showSessionStartedToast = (userData: GoogleUser) => {
    const now = Date.now();
    if (now - lastWelcomeAtRef.current < 5000) return;
    lastWelcomeAtRef.current = now;

    const isEn = typeof window !== "undefined" && localStorage.getItem("app-language") === "en";
    const rawName = (userData.name || "").trim();
    const firstName = rawName && !rawName.includes("@") ? rawName.split(/\s+/)[0] : "";

    toast({
      title: isEn ? "Session started" : "Sessão iniciada",
      description: isEn
        ? (firstName ? `Welcome, ${firstName}!` : "Welcome to Bible Online!")
        : (firstName ? `Boas-vindas, ${firstName}!` : "Boas-vindas à Bíblia Online!"),
    });
  };

  const openLoginModal = () => setIsLoginModalOpen(true);
  const closeLoginModal = () => setIsLoginModalOpen(false);

  const refreshRole = async (): Promise<string> => {
    const current = user || getStoredUser();
    if (current?.sub) {
      const r = await fetchProfileRole(current.sub);
      setRole(r);
      return r;
    }
    setRole('padrao');
    return 'padrao';
  };

  useEffect(() => {
    let isSubscribed = true;

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'auth-sync-logout') {
        setUser(null);
        setStoredUser(null);
        setRole('padrao');
        setLoading(false);
      } else if (e.key === BIBLE_USER_KEY) {
        if (!e.newValue) {
          setUser(null);
          setRole('padrao');
        } else {
          try {
            const parsed = JSON.parse(e.newValue);
            setUser(parsed);
            if (parsed?.sub) {
              getVerifiedRoleFromCache(parsed.sub).then((r) => {
                if (isSubscribed) setRole(r);
              });
            }
          } catch {}
        }
      }
    };
    
    const handleLogoutLocal = () => {
      setUser(null);
      setStoredUser(null);
      setRole('padrao');
      setLoading(false);
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('auth-sync-logout-local', handleLogoutLocal);

    // Initial session check
    const checkInitialSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          const wasCleaned = await handleAuthError(error);
          if (wasCleaned && isSubscribed) {
            setUser(null);
            setStoredUser(null);
            setRole('padrao');
            setLoading(false);
            return;
          }
          if (error.message?.includes("Failed to fetch")) {
            console.warn("Sem conexão para verificar sessão.");
          }
        }

        if (isSubscribed) {
          if (session?.user) {
            // Se uma sessão ficou pendente de 2FA ou troca obrigatória de senha vazada (ex: F5 durante o modal),
            // encerra a sessão incompleta para impedir bypass de autenticação em duas etapas
            const isPendingVerification = typeof window !== "undefined" && sessionStorage.getItem("auth_pending_verification") === "true";
            if (isPendingVerification) {
              sessionStorage.removeItem("auth_pending_verification");
              await supabase.auth.signOut().catch(() => {});
              setUser(null);
              setStoredUser(null);
              setRole('padrao');
              setLoading(false);
              return;
            }

            const mapped = mapSupabaseUser(session.user);
            prevUserSubRef.current = mapped.sub;
            setUser(mapped);
            setStoredUser(mapped);
            setupPushNotifications(session.user.id);
            syncAllUserDataFromSupabaseOnLogin().catch(console.error);
            fetchProfileRole(session.user.id).then(r => {
              if (isSubscribed) setRole(r);
            });
          } else {
            const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
            const isNetworkErr = Boolean(error?.message?.includes("Failed to fetch"));
            if (!isOffline && !isNetworkErr) {
              // Sem sessão válida do Supabase online: revoga qualquer estado residual em localStorage
              setUser(null);
              setStoredUser(null);
              setRole('padrao');
            } else {
              const localUser = getStoredUser();
              if (!localUser) {
                setUser(null);
                setRole('padrao');
              } else if (localUser.sub) {
                getVerifiedRoleFromCache(localUser.sub).then(r => {
                  if (isSubscribed) setRole(r);
                });
              }
            }
          }
        }
      } catch (err) {
        await handleAuthError(err);
      } finally {
        if (isSubscribed) setLoading(false);
      }
    };

    checkInitialSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isSubscribed) return;

      // Impede que o estado global logue o usuário antes da conclusão do 2FA ou verificação de senha vazada
      if (typeof window !== "undefined" && sessionStorage.getItem("auth_pending_verification") === "true") {
        setLoading(false);
        return;
      }
      
      if (session?.user) {
        const mapped = mapSupabaseUser(session.user);
        const wasLoggedOut = !prevUserSubRef.current;
        prevUserSubRef.current = mapped.sub;
        setUser(mapped);
        setStoredUser(mapped);
        syncAllUserDataFromSupabaseOnLogin().catch(console.error);
        fetchProfileRole(session.user.id).then(r => {
          if (isSubscribed) setRole(r);
        });
        if (event === 'SIGNED_IN') {
          if (wasLoggedOut) {
            showSessionStartedToast(mapped);
          }
          if (session.access_token) {
            void logLegalAccessEvent("login", {
              accessToken: session.access_token,
              metadata: { source: "auth_state" },
            });
          }
        }
      } else if (event === 'SIGNED_OUT') {
        prevUserSubRef.current = null;
        setUser(null);
        setStoredUser(null);
        setRole('padrao');
      }
      setLoading(false);
    });

    return () => {
      isSubscribed = false;
      subscription.unsubscribe();
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('auth-sync-logout-local', handleLogoutLocal);
    };
  }, []);

  const login = (userData: GoogleUser) => {
    prevUserSubRef.current = userData.sub || null;
    setUser(userData);
    setStoredUser(userData);
    showSessionStartedToast(userData);
    if (userData.sub) {
      setupPushNotifications(userData.sub);
      syncAllUserDataFromSupabaseOnLogin().catch(console.error);
      fetchProfileRole(userData.sub).then(r => setRole(r));
      void logLegalAccessEvent("login", { metadata: { source: "login_flow" } });
    }
  };

  const logout = async () => {
    const currentUserId = user?.sub;
    const isEn = typeof window !== "undefined" && localStorage.getItem("app-language") === "en";

    // Captura o token antes da limpeza local para gravar o registro legal de saída (Marco Civil Art. 15)
    let logoutAccessToken: string | undefined;
    try {
      const { data } = await supabase.auth.getSession();
      logoutAccessToken = data.session?.access_token;
    } catch {}

    // 1. Limpa o estado React imediatamente para feedback visual instantâneo
    prevUserSubRef.current = null;
    setUser(null);
    setStoredUser(null);
    setRole('padrao');

    // 2. Sincroniza os dados locais na nuvem ANTES de apagar o localStorage e encerrar o token Supabase
    if (currentUserId) {
      try {
        await deactivatePlansAndSyncOnLogout();
      } catch (err) {
        console.warn("Sincronização no logout:", err);
        clearAllLocalUserData();
      }
    } else {
      clearAllLocalUserData();
    }

    if (logoutAccessToken) {
      await logLegalAccessEvent("logout", {
        accessToken: logoutAccessToken,
        keepalive: true,
        metadata: { source: "user_logout" },
      });
    }

    window.dispatchEvent(new Event('auth-sync-logout-local'));

    // 3. Executa o encerramento da sessão Supabase
    try {
      await forceSignOut().catch(console.error);
    } catch (err) {
      console.error("Erro no logout:", err);
    }

    toast({
      title: isEn ? "Session ended" : "Sessão encerrada",
      description: isEn ? "You have signed out. See you soon!" : "Você saiu da sua conta. Até logo!",
    });
  };

  // Apenas aceita estritamente minúsculo ('beta' ou 'admin')
  const isBeta = role === 'beta' || role === 'admin';
  const isAdmin = role === 'admin';

  const hasAccess = (requiredRole: string = 'beta') => {
    if (role === 'admin') return true;
    if (requiredRole === 'beta') return role === 'beta' || role === 'admin';
    return role === requiredRole;
  };

  const isLoggedIn = Boolean(user);

  return (
    <AuthContext.Provider value={{ user, isLoggedIn, login, logout, loading, role, isBeta, isAdmin, hasAccess, refreshRole, isLoginModalOpen, openLoginModal, closeLoginModal }}>
      {children}
      <LoginModal />
    </AuthContext.Provider>
  );
}
