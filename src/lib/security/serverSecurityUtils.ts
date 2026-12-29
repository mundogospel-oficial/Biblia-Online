/**
 * Pure, dependency-free security utility functions shared across server and client layers.
 * Enforces strict origin validation, host validation, query secret stripping,
 * CSS color sanitization, prototype-pollution-safe JSON parsing, and input clamping.
 */

const SAFE_HOSTNAME_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i;

const DANGEROUS_JSON_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const SENSITIVE_QUERY_PARAMS = new Set([
  "key",
  "token",
  "api_key",
  "apikey",
  "secret",
  "access_token",
  "auth",
]);

export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
]);

function normalizeHostWithoutPort(rawHost?: string | null): string {
  if (!rawHost || typeof rawHost !== "string") return "";
  const trimmed = rawHost.trim().toLowerCase();
  if (!trimmed) return "";
  // Handle IPv6 brackets if present, otherwise strip :port
  if (trimmed.startsWith("[")) {
    const endBracket = trimmed.indexOf("]");
    return endBracket !== -1 ? trimmed.slice(0, endBracket + 1) : trimmed;
  }
  const colonIdx = trimmed.indexOf(":");
  return colonIdx !== -1 ? trimmed.slice(0, colonIdx) : trimmed;
}

/**
 * Validates that a hostname contains only RFC-1123 characters (prevents Host header injection / open redirect).
 */
export function isSafeHostname(rawHostname?: string | null): boolean {
  if (!rawHostname || typeof rawHostname !== "string") return false;
  const host = rawHostname.trim().toLowerCase();
  if (!host || host.length > 253) return false;
  if (host === "localhost" || host === "127.0.0.1") return true;
  return SAFE_HOSTNAME_REGEX.test(host);
}

/**
 * Strictly determines if a host belongs to local development or an authorized preview platform.
 * Uses exact equality or dot-prefixed suffix matching (never substring `.includes()`).
 */
export function isDevOrPreviewHost(rawHostname?: string | null): boolean {
  if (!rawHostname || typeof rawHostname !== "string") return false;
  const host = normalizeHostWithoutPort(rawHostname);
  if (!host) return false;

  // Local / private network hosts
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.startsWith("192.168.") ||
    host.startsWith("10.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    return true;
  }

  // Known authorized preview/dev platforms using strict domain boundary matching
  if (
    host.endsWith(".run.app") ||
    host === "aistudio.google.com" ||
    host.endsWith(".aistudio.google.com") ||
    host.endsWith(".usercontent.goog") ||
    host.endsWith(".gitpod.io") ||
    host.endsWith(".github.dev") ||
    host.endsWith(".stackblitz.io") ||
    host.endsWith(".codesandbox.io")
  ) {
    return true;
  }

  // Vercel preview deployments specifically belonging to this project (never arbitrary *.vercel.app)
  if (
    host.endsWith(".vercel.app") &&
    host !== "biblia-online-app.vercel.app" &&
    host !== "online-biblia.vercel.app" &&
    (host.startsWith("biblia-online-app-") || host.startsWith("online-biblia-"))
  ) {
    return true;
  }

  return false;
}

/**
 * Strictly validates CORS Origin headers against same-origin and an explicit domain allowlist.
 * Prevents credentialed cross-origin bypasses via lookalike domains (e.g., evil-aistudio.com).
 */
export function isAllowedCorsOrigin(
  origin?: string,
  requestHost?: string,
  extraAllowedHosts: string[] = []
): boolean {
  // Requests without Origin header (same-origin navigation, mobile PWA, server-to-server)
  if (!origin) return true;

  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }

    const originHostWithPort = parsed.host.toLowerCase();
    const originHost = parsed.hostname.toLowerCase();

    // Always allow exact same-origin requests (supports custom production domains seamlessly)
    if (requestHost) {
      const normalizedReqHostWithPort = requestHost.trim().toLowerCase();
      const normalizedReqHost = normalizeHostWithoutPort(requestHost);
      if (
        originHostWithPort === normalizedReqHostWithPort ||
        originHost === normalizedReqHost
      ) {
        return true;
      }
    }

    // Explicitly configured hosts (e.g. APP_URL / VERCEL_URL)
    for (const extra of extraAllowedHosts) {
      const normalizedExtra = normalizeHostWithoutPort(extra);
      if (normalizedExtra && originHost === normalizedExtra) {
        return true;
      }
    }

    // Production canonical domain
    if (
      originHost === "biblia-online-app.vercel.app" ||
      originHost === "www.biblia-online-app.vercel.app"
    ) {
      return true;
    }

    // Local development & authorized preview platforms (strict suffix/exact matching)
    if (isDevOrPreviewHost(originHost)) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Strips sensitive authentication query parameters (key, token, api_key, secret) from URLs
 * before returning URLs to clients or logs.
 */
export function stripSensitiveQueryParams(rawUrl: string): string {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  try {
    const parsed = new URL(rawUrl);
    for (const param of Array.from(parsed.searchParams.keys())) {
      if (SENSITIVE_QUERY_PARAMS.has(param.toLowerCase())) {
        parsed.searchParams.delete(param);
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl.replace(/([?&])(key|token|api_key|apikey|secret|access_token)=[^&]*/gi, "").replace(/[?&]$/, "");
  }
}

/**
 * Safely clamps numeric inputs (e.g. temperature, max_tokens) within strict server-side bounds.
 */
export function clampNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

/**
 * Validates uploaded/attached MIME types against a strict allowlist (blocks SVG/HTML XSS payloads).
 */
export function isAllowedAttachmentMimeType(mimeType: unknown): boolean {
  if (typeof mimeType !== "string") return false;
  const normalized = mimeType.split(";")[0].trim().toLowerCase();
  return ALLOWED_ATTACHMENT_MIME_TYPES.has(normalized);
}

/**
 * Sanitizes a CSS color value to prevent CSS injection (blocks url(), expression(), @import, etc.).
 */
export function sanitizeCssColorValue(rawColor: unknown): string {
  if (typeof rawColor !== "string") return "";
  const trimmed = rawColor.trim();
  if (!trimmed || trimmed.length > 100) return "";

  // Explicitly block dangerous CSS functions / directives / injection characters
  if (/[<>;"'{}\\]|url\s*\(|expression\s*\(|@import|javascript:/i.test(trimmed)) {
    return "";
  }

  // Allow safe CSS color formats: #hex, rgb/rgba/hsl/hsla/oklch/var(--name), or simple color keywords
  const SAFE_CSS_COLOR_REGEX =
    /^(#[0-9a-f]{3,8}|[a-z]{3,25}|(?:rgb|rgba|hsl|hsla|oklch|lab|lch)\(\s*[\d.,%\s/a-z()-]+\)|var\(\s*--[a-z0-9_-]+(?:\s*,\s*#[0-9a-f]{3,8})?\s*\))$/i;

  return SAFE_CSS_COLOR_REGEX.test(trimmed) ? trimmed : "";
}

/**
 * Parses JSON safely while stripping prototype pollution keys (__proto__, constructor, prototype).
 */
export function safeJsonParse<T = any>(rawJson: string): T {
  return JSON.parse(rawJson, (key, value) => {
    if (DANGEROUS_JSON_KEYS.has(key)) {
      return undefined;
    }
    return value;
  });
}

/**
 * Sanitizes log fragments by stripping control characters/newlines to prevent log forging.
 */
export function sanitizeLogValue(value: unknown, maxLen = 120): string {
  if (value === null || value === undefined) return "";
  let sanitized = "";
  const raw = String(value);
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    sanitized += code < 32 || code === 127 ? " " : raw[i];
  }
  return sanitized.trim().slice(0, maxLen);
}

/**
 * Validates and normalizes user avatar URLs, strictly permitting https: (upgrading http:)
 * and rejecting javascript:, data:, vbscript:, and malformed URLs.
 */
export function sanitizeAvatarUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== "string") return "";
  let clean = rawUrl.trim();
  if (!clean || clean === "null" || clean === "undefined") return "";
  if (clean.startsWith("http://")) {
    clean = "https://" + clean.slice(7);
  }
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    // Reject malformed URLs or unsafe schemes
  }
  return "";
}

