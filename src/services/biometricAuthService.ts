/**
 * Serviço de Biometria Independente com Passkey Compartilhada (WebAuthn)
 *
 * As duas funções possuem controles totalmente INDEPENDENTES, mas compartilham
 * a MESMA Passkey configurada no dispositivo (evitando duplicidade de chaves):
 *
 *  1. Biometria (abrir o app / bloqueio PWA):
 *     - Flag independente: `bible_biometric_device_enabled`
 *     - Usa a mesma Passkey do dispositivo para desbloquear ao abrir o app.
 *
 *  2. Login com Biometria ("Continuar com Biometria" na tela de login):
 *     - Flag independente: `bible_passkey_login_enabled` (e `loginEnabled` no servidor)
 *     - Usa a mesma Passkey do dispositivo validada criptograficamente no servidor
 *       para emitir uma sessão oficial Supabase.
 *
 * SEGURANÇA:
 * - Nenhum token de sessão (`accessToken`/`refreshToken`) ou senha é salvo no localStorage.
 * - A Passkey só é revogada no servidor quando AMBAS as funções estão desativadas.
 * - Enquanto "Login com Biometria" estiver desligado, o servidor bloqueia login com a Passkey
 *   mesmo que a Biometria de desbloqueio do app continue ativa.
 */

import { supabase } from "@/integrations/supabase/client";

export interface BiometricEnrolledUser {
  userId: string;
  email: string;
  name: string;
  enrolledAt: string;
  credentialId: string; // Base64URL da Passkey compartilhada
  deviceLabel?: string;
  rpId?: string;
}

export interface ServerPasskeyInfo {
  credentialId: string;
  deviceLabel: string;
  loginEnabled: boolean;
  createdAt: string;
  lastUsedAt: string | null;
}

// Armazenamento da Passkey compartilhada (ZERO tokens) + flags independentes
const STORAGE_KEY_USERS = "bible_biometric_enrolled_users";
const STORAGE_KEY_PASSKEY_USERS = "bible_passkey_enrolled_users";
const STORAGE_KEY_APP_LOCK = "bible_biometric_device_enabled";
const STORAGE_KEY_LOGIN_ENABLED = "bible_passkey_login_enabled";
const SESSION_KEY_UNLOCKED = "bible_pwa_session_unlocked";

// ============================================================================
// Utilitários Base64URL
// ============================================================================

function bufferToBase64Url(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToUint8Array(base64url: string): Uint8Array {
  let base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4 !== 0) {
    base64 += "=";
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// ============================================================================
// Detecção de PWA, Capacidade WebAuthn e Erros Amigáveis
// ============================================================================

export function isPWAMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const isStandaloneDisplay =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.matchMedia("(display-mode: minimal-ui)").matches ||
      window.matchMedia("(display-mode: window-controls-overlay)").matches;
    const isIOSStandalone = (window.navigator as any).standalone === true;
    const isAndroidAppReferrer =
      typeof document !== "undefined" && document.referrer.includes("android-app://");

    return isStandaloneDisplay || isIOSStandalone || isAndroidAppReferrer;
  } catch {
    return false;
  }
}

export function isPasskeySupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.credentials !== "undefined" &&
    typeof navigator.credentials.create === "function" &&
    typeof navigator.credentials.get === "function"
  );
}

function isRunningInCrossOriginIframe(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.self !== window.top && window.top?.location.origin !== window.location.origin;
  } catch {
    return true;
  }
}

function formatWebAuthnError(
  err: any,
  fallbackMessage: string,
  context: "login" | "register" | "unlock" = "unlock"
): string {
  const rawMsg = String(err?.message || "");
  if (
    rawMsg.includes("publickey-credentials-create") ||
    rawMsg.includes("publickey-credentials-get") ||
    rawMsg.includes("Permissions Policy") ||
    isRunningInCrossOriginIframe()
  ) {
    return "A biometria nativa do navegador é bloqueada em janelas incorporadas (preview/iframe). Abra o aplicativo diretamente em uma nova aba do navegador para ativar e usar a biometria.";
  }
  if (err?.name === "NotAllowedError" || err?.name === "AbortError") {
    if (context === "login") {
      return "Nenhuma biometria de login encontrada ou operação cancelada. Para configurar, entre com e-mail ou Google e ative em Conta → Configurações → Segurança.";
    }
    if (context === "register") {
      return "Configuração de biometria cancelada ou não autorizada pelo dispositivo.";
    }
    return "Autenticação biométrica cancelada ou nenhuma Passkey configurada neste aparelho.";
  }
  if (err?.name === "InvalidStateError") {
    return "Este dispositivo já possui uma Passkey cadastrada para esta conta.";
  }
  if (err?.name === "NotSupportedError" || err?.name === "SecurityError") {
    return "A biometria exige conexão segura (HTTPS) e biometria/PIN configurado no aparelho.";
  }
  return rawMsg || fallbackMessage;
}

export async function isBiometricAvailable(): Promise<boolean> {
  if (!isPasskeySupported()) return false;
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === "function") {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch {
    return false;
  }
}

export function getDeviceBiometricInfo(language: string = "pt"): {
  type: "face" | "fingerprint" | "generic";
  label: string;
  shortLabel: string;
  deviceLabel: string;
} {
  if (typeof navigator === "undefined") {
    return {
      type: "generic",
      label: language === "en" ? "Biometrics" : "Biometria",
      shortLabel: language === "en" ? "Biometrics" : "Biometria",
      deviceLabel: "Biometria do dispositivo",
    };
  }

  const ua = navigator.userAgent || "";
  const platform = (navigator.platform || "").toLowerCase();
  const isIPhone = /iPhone/i.test(ua);
  const isIPad = /iPad/i.test(ua) || (platform === "macintel" && navigator.maxTouchPoints > 1);
  const isMac = /Macintosh|Mac OS X/i.test(ua) && !isIPad;
  const isAndroid = /Android/i.test(ua);
  const isWindows = /Windows/i.test(ua);

  if (isIPhone) {
    return {
      type: "face",
      label: language === "en" ? "Face ID / Touch ID" : "Face ID / Digital",
      shortLabel: "Face ID",
      deviceLabel: "iPhone (Face ID / Touch ID)",
    };
  }
  if (isIPad) {
    return {
      type: "face",
      label: "Face ID / Touch ID",
      shortLabel: "Face ID",
      deviceLabel: "iPad (Face ID / Touch ID)",
    };
  }
  if (isMac) {
    return {
      type: "fingerprint",
      label: "Touch ID",
      shortLabel: "Touch ID",
      deviceLabel: "Mac (Touch ID)",
    };
  }
  if (isAndroid) {
    return {
      type: "fingerprint",
      label: language === "en" ? "Fingerprint / Face Unlock" : "Digital / Reconhecimento Facial",
      shortLabel: language === "en" ? "Biometrics" : "Digital / Facial",
      deviceLabel: "Android (Digital / Facial)",
    };
  }
  if (isWindows) {
    return {
      type: "face",
      label: "Windows Hello",
      shortLabel: "Windows Hello",
      deviceLabel: "Windows Hello",
    };
  }

  return {
    type: "generic",
    label: language === "en" ? "Device Biometrics" : "Biometria do dispositivo",
    shortLabel: language === "en" ? "Biometrics" : "Biometria",
    deviceLabel: "Biometria do dispositivo",
  };
}

// ============================================================================
// Armazenamento Local da Passkey Compartilhada (ZERO Tokens)
// ============================================================================

function parseAndScrubUserList(storageKey: string): BiometricEnrolledUser[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    let hadLegacyTokens = false;
    const sanitized: BiometricEnrolledUser[] = parsed
      .filter((u: any) => u && typeof u.userId === "string" && typeof u.credentialId === "string")
      .map((u: any) => {
        if ("accessToken" in u || "refreshToken" in u) {
          hadLegacyTokens = true;
        }
        return {
          userId: u.userId,
          email: typeof u.email === "string" ? u.email : "",
          name: typeof u.name === "string" ? u.name : "",
          enrolledAt: typeof u.enrolledAt === "string" ? u.enrolledAt : new Date().toISOString(),
          credentialId: u.credentialId,
          ...(typeof u.deviceLabel === "string" ? { deviceLabel: u.deviceLabel } : {}),
          ...(typeof u.rpId === "string" ? { rpId: u.rpId } : {}),
        };
      });

    if (hadLegacyTokens) {
      localStorage.setItem(storageKey, JSON.stringify(sanitized));
    }

    return sanitized;
  } catch {
    return [];
  }
}

export function getEnrolledBiometricUsers(): BiometricEnrolledUser[] {
  return parseAndScrubUserList(STORAGE_KEY_USERS);
}

export function getEnrolledPasskeyUsers(): BiometricEnrolledUser[] {
  return parseAndScrubUserList(STORAGE_KEY_PASSKEY_USERS);
}

function saveSharedPasskeyLocally(entry: BiometricEnrolledUser): void {
  const cleanEntry: BiometricEnrolledUser = {
    userId: entry.userId,
    email: entry.email,
    name: entry.name,
    enrolledAt: entry.enrolledAt,
    credentialId: entry.credentialId,
    ...(entry.deviceLabel ? { deviceLabel: entry.deviceLabel } : {}),
    rpId: entry.rpId || (typeof window !== "undefined" ? window.location.hostname : undefined),
  };

  for (const key of [STORAGE_KEY_PASSKEY_USERS, STORAGE_KEY_USERS]) {
    const list = parseAndScrubUserList(key).filter(
      (u) => u.userId !== cleanEntry.userId && u.credentialId !== cleanEntry.credentialId
    );
    list.push(cleanEntry);
    localStorage.setItem(key, JSON.stringify(list));
  }
}

function removeSharedPasskeyLocally(userId: string): void {
  for (const key of [STORAGE_KEY_PASSKEY_USERS, STORAGE_KEY_USERS]) {
    const remaining = parseAndScrubUserList(key).filter((u) => u.userId !== userId);
    localStorage.setItem(key, JSON.stringify(remaining));
  }
}

function getSharedPasskeyForUser(userId?: string): BiometricEnrolledUser | null {
  if (!userId) return null;
  const currentHost = typeof window !== "undefined" ? window.location.hostname : "";
  const candidates = [
    ...getEnrolledPasskeyUsers(),
    ...getEnrolledBiometricUsers(),
  ].filter((u) => u.userId === userId && (!u.rpId || u.rpId === currentHost));

  return candidates[0] || null;
}

// ============================================================================
// Flags Independentes das Duas Funções (Compartilhando a Mesma Passkey)
// ============================================================================

export function isAppLockFlagOn(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY_APP_LOCK) === "true";
  } catch {
    return false;
  }
}

export function isLoginBiometricFlagOn(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY_LOGIN_ENABLED) === "true";
  } catch {
    return false;
  }
}

function setLoginBiometricFlag(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(STORAGE_KEY_LOGIN_ENABLED, "true");
    } else {
      localStorage.removeItem(STORAGE_KEY_LOGIN_ENABLED);
    }
  } catch {
    // ignore
  }
}

export function setAppBiometricLockEnabled(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(STORAGE_KEY_APP_LOCK, "true");
    } else {
      localStorage.removeItem(STORAGE_KEY_APP_LOCK);
    }
  } catch {
    // ignore
  }
}

export function isUserBiometricEnrolled(userId?: string): boolean {
  if (!userId) return false;
  return isAppLockFlagOn() && Boolean(getSharedPasskeyForUser(userId));
}

export function isUserPasskeyEnrolled(userId?: string): boolean {
  if (!userId) return false;
  return isLoginBiometricFlagOn() && Boolean(getSharedPasskeyForUser(userId));
}

export function hasAnyEnrolledBiometricUser(): boolean {
  return getEnrolledBiometricUsers().length > 0 || getEnrolledPasskeyUsers().length > 0;
}

export function isAppBiometricLockEnabled(): boolean {
  if (!isPWAMode()) return false;
  return isAppLockFlagOn() && hasAnyEnrolledBiometricUser();
}

export function isAppSessionUnlocked(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY_UNLOCKED) === "true";
  } catch {
    return false;
  }
}

export function setAppSessionUnlocked(unlocked: boolean): void {
  try {
    if (unlocked) {
      sessionStorage.setItem(SESSION_KEY_UNLOCKED, "true");
    } else {
      sessionStorage.removeItem(SESSION_KEY_UNLOCKED);
    }
  } catch {
    // ignore
  }
}

// ============================================================================
// Operações de Servidor da Passkey Compartilhada
// ============================================================================

export async function fetchServerPasskeyStatus(): Promise<{
  hasPasskey: boolean;
  loginEnabled: boolean;
  credentials: ServerPasskeyInfo[];
}> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      return { hasPasskey: false, loginEnabled: false, credentials: [] };
    }
    const res = await fetch("/api/auth/passkey/status", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });
    if (!res.ok) {
      return { hasPasskey: false, loginEnabled: false, credentials: [] };
    }
    const data = await res.json();
    return {
      hasPasskey: Boolean(data?.hasPasskey),
      loginEnabled: Boolean(data?.loginEnabled),
      credentials: Array.isArray(data?.credentials) ? data.credentials : [],
    };
  } catch {
    return { hasPasskey: false, loginEnabled: false, credentials: [] };
  }
}

async function updateServerLoginEnabled(enabled: boolean): Promise<{ ok: boolean; updatedCount: number }> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return { ok: false, updatedCount: 0 };

    const res = await fetch("/api/auth/passkey/login-enabled", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ enabled }),
    });
    if (!res.ok) return { ok: false, updatedCount: 0 };
    const data = await res.json().catch(() => ({}));
    return { ok: Boolean(data?.ok), updatedCount: Number(data?.updatedCount || 0) };
  } catch {
    return { ok: false, updatedCount: 0 };
  }
}

async function revokeServerPasskey(credentialId?: string): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      await fetch("/api/auth/passkey", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(credentialId ? { credentialId } : {}),
      });
    }
  } catch (err) {
    console.warn("Não foi possível revogar a Passkey no servidor:", err);
  }
}

/**
 * Confirma localmente uma Passkey já existente no dispositivo (reaproveitamento sem criar chave duplicada).
 */
async function verifyExistingPasskeyLocally(credentialId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);

    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [
          {
            id: base64UrlToUint8Array(credentialId),
            type: "public-key",
            transports: ["internal"],
          },
        ],
        userVerification: "required",
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return { success: false, error: "Verificação biométrica cancelada." };
    }
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: formatWebAuthnError(err, "Não foi possível confirmar sua Passkey neste dispositivo."),
    };
  }
}

/**
 * Cria UMA Passkey compartilhada no dispositivo e registra sua chave pública no servidor.
 */
async function createSharedPasskey(
  user: { userId: string; email: string; name: string },
  initialLoginEnabled: boolean
): Promise<{ success: boolean; credentialId?: string; error?: string }> {
  if (!isPasskeySupported()) {
    return {
      success: false,
      error: "Seu navegador ou dispositivo não oferece suporte à biometria WebAuthn.",
    };
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      return {
        success: false,
        error: "Sessão expirada. Faça login novamente para configurar a biometria.",
      };
    }

    const optionsRes = await fetch("/api/auth/passkey/register/options", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    const optionsData = await optionsRes.json().catch(() => ({}));
    if (!optionsRes.ok || !optionsData?.challenge || !optionsData?.challengeId) {
      return {
        success: false,
        error: optionsData?.error || "Não foi possível iniciar o cadastro da biometria.",
      };
    }

    const excludeCredentials: PublicKeyCredentialDescriptor[] = Array.isArray(optionsData.excludeCredentials)
      ? optionsData.excludeCredentials.map((c: { id: string }) => ({
          id: base64UrlToUint8Array(c.id),
          type: "public-key",
          transports: ["internal"],
        }))
      : [];

    const buildCreationOptions = (requireDiscoverable: boolean): PublicKeyCredentialCreationOptions => ({
      challenge: base64UrlToUint8Array(optionsData.challenge),
      rp: {
        name: optionsData.rp?.name || "Bíblia Online",
        id: optionsData.rp?.id || window.location.hostname,
      },
      user: {
        id: base64UrlToUint8Array(optionsData.user.id),
        name: optionsData.user.name || user.email,
        displayName: optionsData.user.displayName || user.name || user.email,
      },
      pubKeyCredParams: [
        { alg: -7, type: "public-key" },
        { alg: -257, type: "public-key" },
      ],
      excludeCredentials,
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: requireDiscoverable ? "required" : "preferred",
        requireResidentKey: requireDiscoverable,
      },
      timeout: 60000,
      attestation: "none",
    });

    let credential: PublicKeyCredential | null = null;
    try {
      credential = (await navigator.credentials.create({
        publicKey: buildCreationOptions(true),
      })) as PublicKeyCredential | null;
    } catch (createErr: any) {
      if (createErr?.name === "NotSupportedError") {
        credential = (await navigator.credentials.create({
          publicKey: buildCreationOptions(false),
        })) as PublicKeyCredential | null;
      } else {
        throw createErr;
      }
    }

    if (!credential) {
      return { success: false, error: "Cadastro de biometria cancelado." };
    }

    const response = credential.response as AuthenticatorAttestationResponse;
    const credentialId = bufferToBase64Url(credential.rawId);
    const clientDataJSON = bufferToBase64Url(response.clientDataJSON);
    const attestationObject = bufferToBase64Url(response.attestationObject);

    let authenticatorData: string | undefined;
    let publicKeySpki: string | undefined;
    let algorithm: number | undefined;

    if (typeof (response as any).getAuthenticatorData === "function") {
      const authDataBuf = (response as any).getAuthenticatorData();
      if (authDataBuf) authenticatorData = bufferToBase64Url(authDataBuf);
    }
    if (typeof (response as any).getPublicKey === "function") {
      const spkiBuf = (response as any).getPublicKey();
      if (spkiBuf) publicKeySpki = bufferToBase64Url(spkiBuf);
    }
    if (typeof (response as any).getPublicKeyAlgorithm === "function") {
      algorithm = (response as any).getPublicKeyAlgorithm();
    }

    const deviceInfo = getDeviceBiometricInfo("pt");

    const verifyRes = await fetch("/api/auth/passkey/register/verify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        challengeId: optionsData.challengeId,
        credentialId,
        clientDataJSON,
        attestationObject,
        authenticatorData,
        publicKeySpki,
        algorithm,
        deviceLabel: deviceInfo.deviceLabel,
        loginEnabled: initialLoginEnabled,
      }),
    });

    const verifyData = await verifyRes.json().catch(() => ({}));
    if (!verifyRes.ok || !verifyData?.ok) {
      return {
        success: false,
        error: verifyData?.error || "Falha ao confirmar a Passkey no servidor.",
      };
    }

    saveSharedPasskeyLocally({
      userId: user.userId,
      email: user.email,
      name: user.name || user.email.split("@")[0],
      enrolledAt: verifyData.credential?.createdAt || new Date().toISOString(),
      credentialId,
      deviceLabel: deviceInfo.deviceLabel,
      rpId: window.location.hostname,
    });

    return { success: true, credentialId };
  } catch (err: any) {
    console.error("Erro ao criar Passkey compartilhada:", err);
    return {
      success: false,
      error: formatWebAuthnError(err, "Erro ao configurar biometria no dispositivo.", "register"),
    };
  }
}

// ============================================================================
// FUNÇÃO 1: BIOMETRIA PARA ABRIR O APP (INDEPENDENTE, MESMA PASSKEY)
// ============================================================================

export async function registerBiometricCredential(user: {
  userId: string;
  email: string;
  name: string;
}): Promise<{ success: boolean; credentialId?: string; error?: string }> {
  if (!isPasskeySupported()) {
    return {
      success: false,
      error: "Seu dispositivo não oferece suporte à biometria WebAuthn.",
    };
  }

  // Se já existe uma Passkey configurada neste aparelho (ex: via Login com Biometria),
  // reaproveita a MESMA Passkey sem criar outra!
  const existing = getSharedPasskeyForUser(user.userId);
  if (existing) {
    const verified = await verifyExistingPasskeyLocally(existing.credentialId);
    if (verified.success) {
      saveSharedPasskeyLocally(existing);
      setAppBiometricLockEnabled(true);
      setAppSessionUnlocked(true);
      return { success: true, credentialId: existing.credentialId };
    }
    return { success: false, error: verified.error };
  }

  // Caso ainda não exista nenhuma Passkey, cria uma única Passkey compartilhada
  // mantendo o Login com Biometria desativado até o usuário optar por ativá-lo.
  const created = await createSharedPasskey(user, isLoginBiometricFlagOn());
  if (!created.success || !created.credentialId) {
    return created;
  }

  setAppBiometricLockEnabled(true);
  setAppSessionUnlocked(true);
  return created;
}

export async function removeBiometricCredential(userId: string): Promise<void> {
  // Desativa APENAS a Biometria de abertura do app
  setAppBiometricLockEnabled(false);
  setAppSessionUnlocked(true);

  // Só remove/revoga a Passkey compartilhada se o Login com Biometria também estiver desativado
  if (!isLoginBiometricFlagOn()) {
    await revokeServerPasskey();
    removeSharedPasskeyLocally(userId);
  }
}

export function removeAllBiometricCredentials(): void {
  localStorage.removeItem(STORAGE_KEY_USERS);
  localStorage.removeItem(STORAGE_KEY_PASSKEY_USERS);
  setAppBiometricLockEnabled(false);
  setLoginBiometricFlag(false);
  setAppSessionUnlocked(true);
}

/**
 * Desbloqueia o App (PWA) usando a Passkey compartilhada do dispositivo.
 */
export async function authenticateWithBiometric(targetUserId?: string): Promise<{
  success: boolean;
  user?: BiometricEnrolledUser;
  error?: string;
}> {
  if (!isPWAMode()) {
    return { success: false, error: "Disponível apenas no aplicativo instalado (PWA)." };
  }
  if (!isPasskeySupported()) {
    return { success: false, error: "Biometria indisponível neste dispositivo." };
  }

  const users = [...getEnrolledBiometricUsers(), ...getEnrolledPasskeyUsers()].filter(
    (u, idx, arr) => arr.findIndex((x) => x.credentialId === u.credentialId) === idx
  );
  if (users.length === 0) {
    return { success: false, error: "Nenhuma biometria configurada neste aparelho." };
  }

  try {
    const filtered = targetUserId ? users.filter((u) => u.userId === targetUserId) : users;
    const targetList = filtered.length > 0 ? filtered : users;

    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);

    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: targetList.map((u) => ({
          id: base64UrlToUint8Array(u.credentialId),
          type: "public-key",
          transports: ["internal"],
        })),
        userVerification: "required",
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return { success: false, error: "Verificação biométrica cancelada." };
    }

    const usedCredId = bufferToBase64Url(assertion.rawId);
    const matchedUser = users.find((u) => u.credentialId === usedCredId) || targetList[0];

    setAppSessionUnlocked(true);
    return { success: true, user: matchedUser };
  } catch (err: any) {
    console.error("Erro na verificação biométrica de abertura:", err);
    return {
      success: false,
      error: formatWebAuthnError(err, "Falha na autenticação biométrica do dispositivo."),
    };
  }
}

// ============================================================================
// FUNÇÃO 2: LOGIN COM BIOMETRIA ("CONTINUAR COM BIOMETRIA", MESMA PASSKEY)
// ============================================================================

export async function registerPasskeyCredential(user: {
  userId: string;
  email: string;
  name: string;
}): Promise<{ success: boolean; credentialId?: string; error?: string }> {
  if (!isPasskeySupported()) {
    return {
      success: false,
      error: "Seu navegador ou dispositivo não oferece suporte à biometria WebAuthn.",
    };
  }

  // Se já existe uma Passkey configurada neste aparelho (ex: via card Biometria),
  // reaproveita a MESMA Passkey e apenas habilita o login no servidor!
  const existing = getSharedPasskeyForUser(user.userId);
  if (existing) {
    const serverStatus = await fetchServerPasskeyStatus();
    const existsOnServer = serverStatus.credentials.some(
      (c) => c.credentialId === existing.credentialId
    );

    if (existsOnServer) {
      const verified = await verifyExistingPasskeyLocally(existing.credentialId);
      if (!verified.success) {
        return { success: false, error: verified.error };
      }

      const toggled = await updateServerLoginEnabled(true);
      if (toggled.ok && toggled.updatedCount > 0) {
        saveSharedPasskeyLocally(existing);
        setLoginBiometricFlag(true);
        return { success: true, credentialId: existing.credentialId };
      }
    }
  }

  // Caso ainda não exista no aparelho ou servidor, cria uma única Passkey compartilhada com login ativo
  const created = await createSharedPasskey(user, true);
  if (!created.success || !created.credentialId) {
    return created;
  }

  setLoginBiometricFlag(true);
  return created;
}

export async function removePasskeyCredential(userId: string): Promise<void> {
  // Desativa APENAS o Login com Biometria (bloqueia no servidor imediatamente)
  setLoginBiometricFlag(false);

  if (isAppLockFlagOn()) {
    // Mantém a mesma Passkey ativa apenas para desbloquear o app, bloqueando login no servidor
    await updateServerLoginEnabled(false);
  } else {
    // Ambas as funções estão desligadas -> revoga a Passkey compartilhada por completo
    await revokeServerPasskey();
    removeSharedPasskeyLocally(userId);
  }
}

/**
 * Login na tela de entrada ("Continuar com Biometria") usando a Passkey compartilhada.
 */
export async function loginWithPasskey(preferredCredentialId?: string): Promise<{
  success: boolean;
  userId?: string;
  email?: string;
  name?: string;
  session?: any;
  error?: string;
}> {
  if (!isPasskeySupported()) {
    return {
      success: false,
      error: "Seu navegador não oferece suporte a login com biometria.",
    };
  }

  try {
    // Na tela de login NUNCA criamos nova biometria — apenas autenticamos com
    // alguma biometria já configurada nas Configurações da conta.
    // Omitir allowCredentials (quando nenhum ID específico é passado) permite que
    // o dispositivo/iCloud Keychain/Google Password Manager mostre todas as biometrias
    // já existentes salvas para o site, sem travar em apenas uma conta local.
    const localCredIds = preferredCredentialId ? [preferredCredentialId] : [];

    const optionsRes = await fetch("/api/auth/passkey/login/options", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credentialIds: localCredIds }),
    });

    const optionsData = await optionsRes.json().catch(() => ({}));
    if (!optionsRes.ok || !optionsData?.challenge || !optionsData?.challengeId) {
      return {
        success: false,
        error: optionsData?.error || "Não foi possível iniciar o login com biometria.",
      };
    }

    const allowCredentials: PublicKeyCredentialDescriptor[] = Array.isArray(optionsData.allowCredentials)
      ? optionsData.allowCredentials.map((c: { id: string }) => ({
          id: base64UrlToUint8Array(c.id),
          type: "public-key",
          transports: ["internal"],
        }))
      : [];

    const publicKeyOptions: PublicKeyCredentialRequestOptions & { hints?: string[] } = {
      challenge: base64UrlToUint8Array(optionsData.challenge),
      rpId: optionsData.rpId || window.location.hostname,
      userVerification: "required",
      timeout: 60000,
      hints: ["client-device"],
      ...(allowCredentials.length > 0 ? { allowCredentials } : {}),
    };

    const assertion = (await navigator.credentials.get({
      publicKey: publicKeyOptions,
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return { success: false, error: "Autenticação cancelada." };
    }

    const assertionResponse = assertion.response as AuthenticatorAssertionResponse;
    const credentialId = bufferToBase64Url(assertion.rawId);
    const clientDataJSON = bufferToBase64Url(assertionResponse.clientDataJSON);
    const authenticatorData = bufferToBase64Url(assertionResponse.authenticatorData);
    const signature = bufferToBase64Url(assertionResponse.signature);

    const verifyRes = await fetch("/api/auth/passkey/login/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challengeId: optionsData.challengeId,
        credentialId,
        clientDataJSON,
        authenticatorData,
        signature,
      }),
    });

    const verifyData = await verifyRes.json().catch(() => ({}));
    if (!verifyRes.ok || !verifyData?.ok || !verifyData?.tokenHash) {
      return {
        success: false,
        error:
          verifyData?.error ||
          "Nenhuma biometria de login configurada. Entre com e-mail ou Google e ative em Conta → Configurações → Segurança.",
      };
    }

    const { data: otpData, error: otpError } = await supabase.auth.verifyOtp({
      token_hash: verifyData.tokenHash,
      type: "magiclink",
    });

    if (otpError || !otpData?.session) {
      console.error("Erro ao validar OTP do Passkey no Supabase:", otpError);
      return {
        success: false,
        error: "A biometria foi confirmada, mas não foi possível iniciar a sessão. Tente novamente.",
      };
    }

    const deviceInfo = getDeviceBiometricInfo("pt");
    saveSharedPasskeyLocally({
      userId: verifyData.userId || otpData.session.user.id,
      email: verifyData.email || otpData.session.user.email || "",
      name: verifyData.name || otpData.session.user.user_metadata?.full_name || "",
      enrolledAt: new Date().toISOString(),
      credentialId,
      deviceLabel: deviceInfo.deviceLabel,
      rpId: window.location.hostname,
    });
    setLoginBiometricFlag(true);
    setAppSessionUnlocked(true);

    return {
      success: true,
      userId: otpData.session.user.id,
      email: otpData.session.user.email || verifyData.email,
      name: verifyData.name,
      session: otpData.session,
    };
  } catch (err: any) {
    console.error("Erro no login com Biometria (Passkey):", err);
    return {
      success: false,
      error: formatWebAuthnError(err, "Erro ao continuar com biometria.", "login"),
    };
  }
}
