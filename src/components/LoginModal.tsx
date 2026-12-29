import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, LogIn, KeyRound, Eye, EyeOff, Lock, UserCheck, Fingerprint } from "lucide-react";
import zxcvbn from "zxcvbn";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, extractAvatarUrl, mapSupabaseUser } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { Turnstile } from "@marsidev/react-turnstile";
import { useSentinel } from "@/hooks/useSentinel";
import { validatePasswordSecurity } from "@/utils/passwordValidator";
import { checkPwnedPassword, saveEncryptedPasswordWatch } from "@/utils/pwnedPasswordValidator";
import { MandatoryPwnedPasswordModal } from "@/components/MandatoryPwnedPasswordModal";
import { TwoFactorLoginModal } from "@/components/TwoFactorLoginModal";
import { checkTwoFactorRequiredStrict } from "@/services/twoFactorService";
import { isDevOrPreviewHost } from "@/lib/security/serverSecurityUtils";
import { logLegalAccessEvent } from "@/services/legalLogService";
import { BiometricFaceIcon } from "@/components/BiometricFaceIcon";
import {
  isPasskeySupported,
  getDeviceBiometricInfo,
  loginWithPasskey,
} from "@/services/biometricAuthService";

const isLocalOrPreviewEnv = () =>
  Boolean(import.meta.env.DEV) ||
  (typeof window !== "undefined" && isDevOrPreviewHost(window.location.host));

const TURNSTILE_DEV_TEST_KEY = "1x00000000000000000000AA";
const getTurnstileSiteKey = () =>
  import.meta.env.VITE_CLOUDFLARE_SITE_KEY || (isLocalOrPreviewEnv() ? TURNSTILE_DEV_TEST_KEY : "");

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

export const LoginModal = () => {
  const { user, login, isLoginModalOpen, closeLoginModal } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const { checkRisk } = useSentinel();

  const [isSignUp, setIsSignUp] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const passkeyAvailable = isPasskeySupported();
  const biometricInfo = getDeviceBiometricInfo(language);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signUpName, setSignUpName] = useState("");
  const [signUpUsername, setSignUpUsername] = useState("");
  const [resetEmail, setResetEmail] = useState("");

  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef<any>(null);

  const [showPwnedModal, setShowPwnedModal] = useState(false);
  const [pwnedLeakCount, setPwnedLeakCount] = useState(0);

  const [showTwoFactorModal, setShowTwoFactorModal] = useState(false);
  const [pendingTwoFactorUserId, setPendingTwoFactorUserId] = useState<string | null>(null);
  const [pendingTwoFactorEmail, setPendingTwoFactorEmail] = useState("");

  useEffect(() => {
    if (user && isLoginModalOpen && !showPwnedModal && !showTwoFactorModal) {
      closeLoginModal();
    }
  }, [user, isLoginModalOpen, showPwnedModal, showTwoFactorModal, closeLoginModal]);

  if ((!isLoginModalOpen || user) && !showPwnedModal && !showTwoFactorModal) return null;

  const resetFormState = () => {
    setEmail("");
    setPassword("");
    setSignUpName("");
    setSignUpUsername("");
    setResetEmail("");
    setTurnstileToken("");
    setShowForgotPassword(false);
    setIsSignUp(false);
    setShowPassword(false);
    turnstileRef.current?.reset();
  };

  const handleClose = () => {
    resetFormState();
    closeLoginModal();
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

      const passValidation = validatePasswordSecurity(password, cleanEmail, signUpName);
      if (!passValidation.isValid) {
        toast({
          title: "Senha Insegura",
          description: passValidation.error,
          variant: "destructive",
        });
        return;
      }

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

    const risk = await checkRisk();
    if (risk.score >= 70) {
      toast({ 
        title: "Acesso Restrito", 
        description: "Detectamos uma atividade incomum. Por favor, tente novamente mais tarde.", 
        variant: "destructive" 
      });
      return;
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
          toast({ title: "Erro no Cadastro", description: translateAuthError(error.message), variant: "destructive" });
          turnstileRef.current?.reset();
          setTurnstileToken("");
          return;
        }

        if (data.user) {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            display_name: cleanName,
            username: cleanHandle,
            updated_at: new Date().toISOString()
          }).catch(() => {});

          if (data.session?.access_token) {
            void logLegalAccessEvent("signup", {
              accessToken: data.session.access_token,
              metadata: { source: "login_modal" },
            });
          }

          void saveEncryptedPasswordWatch(password, data.user.id, 0);
          toast({ title: "Conta criada com sucesso", description: `Seu identificador @${cleanHandle} foi definido.` });
          handleClose();
        }
      } else {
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
          toast({ title: "Erro no Login", description: translateAuthError(error.message), variant: "destructive" });
          turnstileRef.current?.reset();
          setTurnstileToken("");
          return;
        }

        if (data.user) {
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
          login(mapSupabaseUser(data.user));
          handleClose();
        }
      }
    } catch (err: any) {
      sessionStorage.removeItem("auth_pending_verification");
      toast({ title: "Erro", description: "Ocorreu um erro ao processar sua solicitação.", variant: "destructive" });
      turnstileRef.current?.reset();
      setTurnstileToken("");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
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

    const risk = await checkRisk();
    if (risk.score >= 70) {
      toast({ 
        title: "Acesso Restrito", 
        description: "Detectamos uma atividade incomum. Por favor, tente novamente mais tarde.", 
        variant: "destructive" 
      });
      return;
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
        if (!fallbackRes.error) error = null;
      }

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
      toast({ title: "Erro", description: "Ocorreu um erro ao processar a solicitação.", variant: "destructive" });
      turnstileRef.current?.reset();
      setTurnstileToken("");
    } finally {
      setAuthLoading(false);
    }
  };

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
        login(mapSupabaseUser(result.session.user));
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
        handleClose();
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

  return createPortal(
    <AnimatePresence>
      {isLoginModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md select-none overflow-y-auto"
          onClick={handleClose}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 20 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className="relative max-w-md w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#0b192c]/95 p-6 sm:p-7 shadow-2xl backdrop-blur-xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Efeito de brilho ambiente sutil */}
            <div className="absolute -top-16 -left-16 h-36 w-36 rounded-full bg-accent/15 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -right-16 h-36 w-36 rounded-full bg-accent/10 blur-3xl pointer-events-none" />

            {/* Botão Fechar */}
            <button
              type="button"
              onClick={handleClose}
              className="absolute top-4 right-4 z-10 rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors cursor-pointer"
              title="Fechar"
            >
              <X className="h-4 w-4" />
            </button>

            <AnimatePresence mode="wait">
              {showForgotPassword ? (
                <motion.div
                  key="forgot-password"
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: "easeInOut" }}
                  className="space-y-4"
                >
                  <div className="text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 border border-accent/30 text-accent shadow-lg shadow-accent/10">
                      <KeyRound className="h-7 w-7 text-accent" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-foreground">Recuperar Senha</h3>
                    <p className="mt-1 text-xs text-muted-foreground">Enviaremos um link para redefinir sua senha</p>
                  </div>

                  <form onSubmit={handleForgotPassword} className="space-y-3.5">
                    <input
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="Seu e-mail"
                      required
                      className="w-full rounded-xl border border-sky-500/20 bg-[#0f1d30]/60 px-4 py-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-sky-400 focus:bg-[#0f1d30]/90 focus:outline-none focus:ring-1 focus:ring-sky-400/50 transition-all backdrop-blur-xl shadow-inner"
                    />
                    
                    <button
                      type="submit"
                      disabled={authLoading || !turnstileToken}
                      className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-accent py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-500/25 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer liquid-btn"
                    >
                      {authLoading ? "Enviando..." : "Enviar Link"}
                    </button>
                  </form>

                  <button 
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(false);
                      setTurnstileToken("");
                      turnstileRef.current?.reset();
                    }} 
                    className="w-full text-center text-xs font-semibold text-sky-400 hover:underline transition-colors cursor-pointer"
                  >
                    Voltar ao login
                  </button>
                  
                  <div className="flex justify-center overflow-hidden min-h-[65px] w-full mx-auto mt-2 relative">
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
                </motion.div>
              ) : (
                <motion.div
                  key={isSignUp ? "signup" : "login"}
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: "easeInOut" }}
                  className="space-y-4"
                >
                  <div className="text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 border border-accent/30 text-accent shadow-lg shadow-accent/10">
                      <LogIn className="h-7 w-7 text-accent" />
                    </div>
                    <h3 className="font-serif text-xl font-bold text-foreground">{isSignUp ? "Criar Conta" : "Entrar"}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">{isSignUp ? "Crie sua conta para salvar seu progresso" : "Acesse sua conta no Bíblia Online"}</p>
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

                    <input 
                      type="email" 
                      name="email" 
                      autoComplete="email" 
                      value={email} 
                      onChange={(e) => setEmail(e.target.value)} 
                      placeholder="E-mail" 
                      required
                      className="w-full rounded-xl border border-sky-500/20 bg-[#0f1d30]/60 px-4 py-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-sky-400 focus:bg-[#0f1d30]/90 focus:outline-none focus:ring-1 focus:ring-sky-400/50 transition-all backdrop-blur-xl shadow-inner" 
                    />

                    <div className="relative">
                      <input 
                        type={showPassword ? 'text' : 'password'} 
                        name="password" 
                        autoComplete={isSignUp ? "new-password" : "current-password"} 
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        placeholder="Senha" 
                        required 
                        minLength={6}
                        className="w-full rounded-xl border border-sky-500/20 bg-[#0f1d30]/60 pl-4 pr-10 py-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-sky-400 focus:bg-[#0f1d30]/90 focus:outline-none focus:ring-1 focus:ring-sky-400/50 transition-all backdrop-blur-xl shadow-inner" 
                      />
                      <button 
                        type="button" 
                        onClick={() => setShowPassword(!showPassword)} 
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      >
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

                    <button 
                      type="submit" 
                      disabled={authLoading || !turnstileToken || (isSignUp && zxcvbn(password).score < 3)}
                      className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-accent py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-500/25 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer liquid-btn"
                    >
                      {authLoading ? "Carregando..." : isSignUp ? "Criar Conta" : "Entrar"}
                    </button>

                    {!isSignUp && (
                      <button 
                        type="button" 
                        onClick={() => {
                          setShowForgotPassword(true);
                          setTurnstileToken("");
                          turnstileRef.current?.reset();
                        }} 
                        className="w-full text-center text-xs font-semibold text-sky-400 hover:underline transition-colors cursor-pointer"
                      >
                        Esqueci minha senha
                      </button>
                    )}

                    <div className="flex justify-center items-center min-h-[65px] mx-auto mt-2">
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

                  <div className="my-3 flex items-center gap-3">
                    <div className="h-px flex-1 bg-white/10" />
                    <span className="text-xs text-muted-foreground font-mono">ou</span>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>

                  <div className="space-y-2.5">
                    <button 
                      type="button"
                      onClick={handleGoogleLogin} 
                      disabled={authLoading || passkeyLoading}
                      className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/10 bg-secondary/30 hover:bg-secondary/50 py-3.5 text-sm font-semibold text-foreground transition-all backdrop-blur-md shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer liquid-btn"
                    >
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
                    <button 
                      type="button"
                      onClick={() => {
                        setIsSignUp(!isSignUp);
                        setTurnstileToken("");
                        turnstileRef.current?.reset();
                      }} 
                      className="font-bold text-accent hover:underline transition-colors cursor-pointer"
                    >
                      {isSignUp ? "Entrar" : "Criar conta"}
                    </button>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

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
                login(mapSupabaseUser(session.user));
              } else {
                sessionStorage.removeItem("auth_pending_verification");
              }
              handleClose();
            }}
          />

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
                  login(mapSupabaseUser(session.user));
                }
                handleClose();
              }}
              onCancel={() => {
                setShowTwoFactorModal(false);
                setPendingTwoFactorUserId(null);
                setPendingTwoFactorEmail("");
                sessionStorage.removeItem("auth_pending_verification");
                supabase.auth.signOut().catch(() => {});
              }}
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
