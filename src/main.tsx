import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initDeviceOptimization } from "./services/deviceCapabilityService";

// Detecta capacidades do dispositivo (Android, iOS, PC e RAM) e otimiza seletivamente
initDeviceOptimization();

// Soften console.error for transient network glitches
const originalConsoleError = console.error.bind(console);
console.error = (...args: any[]) => {
  const text = args.map(a => (a?.message || a?.stack || String(a || ''))).join(' ');
  if (
    text.includes('Failed to fetch') ||
    text.includes('NetworkError') ||
    text.includes('fetch failed') ||
    text.includes('Load failed')
  ) {
    console.warn('[Rede] Falha transitória de conexão interceptada com segurança:', ...args);
    return;
  }
  originalConsoleError(...args);
};

// Global error handler to catch network/fetch glitches and LockManager timeouts gracefully without breaking app UI
window.addEventListener("unhandledrejection", (event) => {
  const reasonStr = event.reason
    ? (typeof event.reason === "string"
        ? event.reason
        : event.reason.message || String(event.reason) || "")
    : "";

  if (
    reasonStr.includes("Failed to fetch") ||
    reasonStr.includes("NetworkError") ||
    reasonStr.includes("Load failed") ||
    reasonStr.includes("fetch failed") ||
    reasonStr.includes("LockManager") ||
    reasonStr.includes("NavigatorLock") ||
    reasonStr.includes("lock:sb-") ||
    (reasonStr.includes("lock") && reasonStr.includes("timed out waiting"))
  ) {
    console.warn("[Sistema] Exceção assíncrona interceptada com segurança:", reasonStr);
    event.preventDefault(); // Prevents runtime error overlay for network blips / lock timeouts
  }
});

window.addEventListener("error", (event) => {
  const msg = event.message || "";
  if (
    msg.includes("Failed to fetch") ||
    msg.includes("NetworkError") ||
    msg.includes("Load failed") ||
    msg.includes("fetch failed") ||
    msg.includes("Script error") ||
    msg.includes("LockManager") ||
    msg.includes("NavigatorLock") ||
    msg.includes("lock:sb-") ||
    (msg.includes("lock") && msg.includes("timed out waiting"))
  ) {
    console.warn("[Sistema] Erro global interceptado com segurança:", msg);
    event.preventDefault();
  }
});

// PWA: Register native Web Push & Offline SW cleanly (single /sw.js, no OneSignal conflict)
const CURRENT_VERSION = "2.8.10";
const isInIframe = (() => {
  try { return window.self !== window.top; } catch { return true; }
})();

// Validação e limpeza de cache antigo entre versões e falso-positivo de bloqueio
if (typeof window !== "undefined") {
  try {
    // Remove qualquer bloqueio espúrio de bot salvo em sessões antigas no celular
    localStorage.removeItem("sentinel_bot_blocked");

    const savedVer = localStorage.getItem("app_version");
    if (!savedVer || savedVer !== CURRENT_VERSION) {
      console.log(`[Update] Atualizando da versão ${savedVer || 'antiga'} para ${CURRENT_VERSION}...`);
      if ("caches" in window) {
        caches.keys().then((names) => {
          names.forEach((name) => {
            if (name !== "biblia-offline-data" && !name.includes("offline-data") && !name.includes(CURRENT_VERSION)) {
              caches.delete(name).catch(() => {});
            }
          });
        }).catch(() => {});
      }
      localStorage.setItem("app_version", CURRENT_VERSION);
    }
  } catch {}
}

if (!isInIframe && "serviceWorker" in navigator) {
  const registerServiceWorker = async () => {
    try {
      // Remove Service Workers legados do OneSignal para evitar conflito em segundo plano
      const existingRegs = await navigator.serviceWorker.getRegistrations();
      for (const reg of existingRegs) {
        const scriptUrl = (reg.active || reg.installing || reg.waiting)?.scriptURL || "";
        if (scriptUrl.toLowerCase().includes("onesignal")) {
          await reg.unregister().catch(() => {});
        }
      }

      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      console.log(`[SW] Service Worker nativo v${CURRENT_VERSION} ativo:`, reg);
      reg.update().catch(() => {});

      reg.addEventListener("updatefound", () => {
        const installingWorker = reg.installing;
        if (installingWorker) {
          installingWorker.addEventListener("statechange", () => {
            if (installingWorker.state === "installed" && navigator.serviceWorker.controller) {
              console.log("[SW] Nova versão instalada e pronta.");
            }
          });
        }
      });
    } catch (err) {
      console.warn("Service Worker registration failed:", err);
    }
  };

  if (document.readyState === "complete") {
    void registerServiceWorker();
  } else {
    window.addEventListener("load", () => {
      void registerServiceWorker();
    }, { once: true });
  }
} else if (isInIframe && "serviceWorker" in navigator) {
  // Unregister stale SWs in preview safely
  try {
    navigator.serviceWorker.getRegistrations()
      .then((regs) => {
        regs.forEach((r) => r.unregister().catch(() => {}));
      })
      .catch((err) => {
        console.warn("Failed to get SW registrations:", err);
      });
  } catch (err) {
    console.warn("Service Worker API is unavailable or restricted:", err);
  }
}

createRoot(document.getElementById("root")!).render(<App />);
