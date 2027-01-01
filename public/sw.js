// Native Web Push (VAPID) + Offline-First Service Worker (sem SDK externo)
const CACHE_NAME = 'biblia-online-v2.8.10';
const MAX_SCHEDULE_DELAY_MS = 7 * 24 * 60 * 60 * 1000;

const sanitizeSameOriginUrl = (rawUrl) => {
  if (typeof rawUrl !== 'string') return '/';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '/';
  // Permite apenas caminhos relativos internos seguros (bloqueia //evil.com, javascript:, data:, https://externo)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed, self.location.origin);
    if (parsed.origin === self.location.origin) {
      return parsed.pathname + parsed.search + parsed.hash;
    }
  } catch {
    // fallback seguro
  }
  return '/';
};
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/data/biblia-livre.json',
  '/data/almeida-arc-1911.json',
  '/data/kjv.json',
  '/data/web.json',
  '/data/bbe.json',
  '/browserconfig.xml',
  '/safari-pinned-tab.svg',
  '/favicon.ico',
  '/favicon-16x16.png',
  '/favicon-32x32.png',
  '/favicon-48x48.png',
  '/favicon.png',
  '/pwa-icon-48.png',
  '/pwa-icon-72.png',
  '/pwa-icon-96.png',
  '/pwa-icon-128.png',
  '/pwa-icon-144.png',
  '/pwa-icon-192.png',
  '/pwa-icon-256.png',
  '/pwa-icon-384.png',
  '/pwa-icon-512.png',
  '/pwa-maskable-192.png',
  '/pwa-maskable-512.png',
  '/apple-touch-icon.png',
  '/apple-touch-icon-180x180.png',
  '/apple-touch-icon-167x167.png',
  '/apple-touch-icon-152x152.png',
  '/apple-touch-icon-120x120.png',
  '/apple-touch-icon-precomposed.png',
  '/icons/logo2.png',
  '/icons/logo3.png',
  '/icons/logo4.png',
  '/placeholder.svg'
];

// Bíblia Livre 100% local em /data/biblia-livre.json (sem fallback externo)

// Curated verses for 100% offline background notifications when the app is closed
const OFFLINE_DAILY_VERSES = [
  { id: 1, text: "O SENHOR é o meu pastor; nada me faltará.", reference: "Salmos 23:1" },
  { id: 2, text: "Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.", reference: "João 3:16" },
  { id: 3, text: "Tudo posso naquele que me fortalece.", reference: "Filipenses 4:13" },
  { id: 4, text: "Se Deus é por nós, quem será contra nós?", reference: "Romanos 8:31" },
  { id: 5, text: "Lancem sobre ele todas as suas ansiedades, porque ele cuida de vocês.", reference: "1 Pedro 5:7" },
  { id: 6, text: "Busquem em primeiro lugar o Reino de Deus e a sua justiça, e todas estas coisas lhes serão acrescentadas.", reference: "Mateus 6:33" },
  { id: 7, text: "Seja forte e corajoso! Não tenha medo, nem desanime, pois o SENHOR, seu Deus, estará com você por onde quer que você andar.", reference: "Josué 1:9" },
  { id: 8, text: "Confie no SENHOR de todo o seu coração, e não se apoie em seu próprio entendimento.", reference: "Provérbios 3:5" },
  { id: 9, text: "Mil poderão cair ao seu lado, e dez mil à sua direita, mas você não será atingido.", reference: "Salmos 91:7" },
  { id: 10, text: "E sabemos que todas as coisas cooperam para o bem daqueles que amam a Deus.", reference: "Romanos 8:28" },
  { id: 11, text: "Não fiquem ansiosos por coisa alguma; antes, as suas petições sejam conhecidas diante de Deus em oração.", reference: "Filipenses 4:6" },
  { id: 12, text: "E a paz de Deus, que excede todo o entendimento, guardará os seus corações e as suas mentes em Cristo Jesus.", reference: "Filipenses 4:7" },
  { id: 13, text: "O SENHOR é a minha luz e a minha salvação; de quem terei medo? O SENHOR é a fortaleza da minha vida.", reference: "Salmos 27:1" },
  { id: 14, text: "Porque sou eu que conheço os planos que tenho para vocês, planos de paz e não de mal, para lhes dar um futuro e uma esperança.", reference: "Jeremias 29:11" },
  { id: 15, text: "Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho.", reference: "Salmos 119:105" },
  { id: 16, text: "Disse-lhe Jesus: Eu sou o caminho, e a verdade, e a vida; ninguém vem ao Pai, senão por mim.", reference: "João 14:6" },
  { id: 17, text: "Mas os que esperam no SENHOR renovarão as suas forças; subirão com asas como águias; correrão e não se cansarão.", reference: "Isaías 40:31" },
  { id: 18, text: "Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.", reference: "Mateus 11:28" },
  { id: 19, text: "Alegrem-se na esperança, sejam pacientes na tribulação, perseverem na oração.", reference: "Romanos 12:12" },
  { id: 20, text: "Deixo-vos a paz, a minha paz vos dou; não se turbe o vosso coração, nem se atemorize.", reference: "João 14:27" },
  { id: 21, text: "Deleite-se no SENHOR, e ele lhe concederá os desejos do seu coração.", reference: "Salmos 37:4" },
  { id: 22, text: "O coração do homem traça o seu caminho, mas o SENHOR estabelece os seus passos.", reference: "Provérbios 16:9" },
  { id: 23, text: "Porque para Deus nada será impossível.", reference: "Lucas 1:37" },
  { id: 24, text: "Em tudo deem graças, porque esta é a vontade de Deus em Cristo Jesus para com vocês.", reference: "1 Tessalonicenses 5:18" },
  { id: 25, text: "Aquele que habita no esconderijo do Altíssimo, à sombra do Onipotente descansará.", reference: "Salmos 91:1" },
  { id: 26, text: "Ainda que eu ande pelo vale da sombra da morte, não temerei mal algum, porque tu estás comigo.", reference: "Salmos 23:4" },
  { id: 27, text: "Em paz me deitarei e dormirei, porque só tu, SENHOR, me fazes habitar em segurança.", reference: "Salmos 4:8" },
  { id: 28, text: "Elevo os meus olhos para os montes; de onde me virá o socorro? O meu socorro vem do SENHOR.", reference: "Salmos 121:1-2" },
  { id: 29, text: "Peçam, e lhes será dado; busquem, e encontrarão; batam, e a porta se abrirá para vocês.", reference: "Mateus 7:7" },
  { id: 30, text: "Consagre ao SENHOR tudo o que você faz, e os seus planos serão bem-sucedidos.", reference: "Provérbios 16:3" },
  { id: 31, text: "O SENHOR é a minha força e o meu escudo; nele o meu coração confiou, e fui socorrido.", reference: "Salmos 28:7" },
  { id: 32, text: "O SENHOR guardará a tua saída e a tua entrada, desde agora e para sempre.", reference: "Salmos 121:8" },
  { id: 33, text: "No mundo tereis aflições, mas tende bom ânimo, eu venci o mundo.", reference: "João 16:33" }
];

const getOfflineVerseForCurrentTime = () => {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  const isEvening = now.getHours() >= 18;
  const index = ((dayOfYear * 2) + (isEvening ? 1 : 0)) % OFFLINE_DAILY_VERSES.length;
  const verse = OFFLINE_DAILY_VERSES[index];
  return { verse, isEvening };
};

const FOCUS_STATE_CACHE = 'biblia-focus-state';
const FOCUS_STATE_KEY = '/__focus_mode_state__';
let swFocusExpiresAt = 0;

const setSwFocusMode = async (active, expiresAt) => {
  swFocusExpiresAt = active && expiresAt ? Number(expiresAt) : 0;
  try {
    const cache = await caches.open(FOCUS_STATE_CACHE);
    await cache.put(
      FOCUS_STATE_KEY,
      new Response(JSON.stringify({ active: Boolean(active), expiresAt: swFocusExpiresAt }), {
        headers: { 'Content-Type': 'application/json' }
      })
    );
  } catch (err) {
    console.warn('[SW] Não foi possível salvar estado do Modo Foco:', err);
  }
};

const isSwFocusModeActive = async () => {
  const now = Date.now();
  if (swFocusExpiresAt > now) return true;
  try {
    const cache = await caches.open(FOCUS_STATE_CACHE);
    const res = await cache.match(FOCUS_STATE_KEY);
    if (!res) return false;
    const data = await res.json();
    if (data && data.active && data.expiresAt && Number(data.expiresAt) > now) {
      swFocusExpiresAt = Number(data.expiresAt);
      return true;
    }
  } catch {
    // ignora
  }
  swFocusExpiresAt = 0;
  return false;
};

// Message event registered at initial evaluation
self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.action === 'setFocusMode') {
    setSwFocusMode(Boolean(event.data.active), Number(event.data.expiresAt || 0));
    return;
  }

  if (event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
  
  if (event.data.action === 'cleanCache') {
    caches.keys().then((keys) => {
      keys.forEach((key) => caches.delete(key));
    });
  }

  // Permite testar notificação em segundo plano com delay
  if (event.data.action === 'scheduleNotification') {
    const { delayMs, title, body, tag } = event.data;
    const rawDelay = Number(delayMs);
    const timeout = Number.isFinite(rawDelay)
      ? Math.min(Math.max(1000, rawDelay), MAX_SCHEDULE_DELAY_MS)
      : 5000;
    const isManualTest = String(tag || '').includes('test');

    setTimeout(async () => {
      try {
        if (!isManualTest && (await isSwFocusModeActive())) {
          return;
        }
        await self.registration.showNotification(title || 'Bíblia Online', {
          body: body || 'Notificação em segundo plano entregue com sucesso.',
          icon: '/icons/logo2.png',
          badge: '/apple-touch-icon.png',
          tag: tag || `biblia-scheduled-${Date.now()}`,
          renotify: true,
          vibrate: [200, 100, 200],
          data: {
            url: '/',
            scheduledAt: Date.now()
          }
        });
      } catch (err) {
        console.error('[SW] Erro ao disparar notificação agendada:', err);
      }
    }, timeout);
  }

  // Disparo manual imediato de versículo pelo Service Worker
  if (event.data.action === 'triggerDailyVerse') {
    (async () => {
      if (await isSwFocusModeActive()) return;
      const { verse, isEvening } = getOfflineVerseForCurrentTime();
      const title = isEvening 
        ? `Versículo da Noite - ${verse.reference}`
        : `Versículo do Dia - ${verse.reference}`;
      
      self.registration.showNotification(title, {
        body: verse.text,
        icon: '/icons/logo2.png',
        badge: '/apple-touch-icon.png',
        tag: `biblia-daily-${isEvening ? 'evening' : 'morning'}-${Date.now()}`,
        renotify: true,
        vibrate: [200, 100, 200],
        data: { url: '/', verse }
      }).catch((err) => console.warn('[SW] Erro ao disparar versículo:', err));
    })();
  }
});

// Periodic Background Sync
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'biblia-daily-verse' || event.tag === 'biblia-notifications') {
    event.waitUntil(
      (async () => {
        try {
          if (await isSwFocusModeActive()) {
            return;
          }
          const { verse, isEvening } = getOfflineVerseForCurrentTime();
          const title = isEvening 
            ? `Versículo da Noite - ${verse.reference}` 
            : `Versículo do Dia - ${verse.reference}`;

          await self.registration.showNotification(title, {
            body: verse.text,
            icon: '/icons/logo2.png',
            badge: '/apple-touch-icon.png',
            tag: `biblia-daily-${isEvening ? 'evening' : 'morning'}`,
            renotify: true,
            vibrate: [200, 100, 200],
            data: { url: '/', verse }
          });
        } catch (err) {
          console.warn('[SW] Erro no periodicSync:', err);
        }
      })()
    );
  }
});

// Native Web Push Event (acorda o Service Worker mesmo com o app 100% fechado)
self.addEventListener('push', (event) => {
  if (!event.data) return;

  try {
    const rawData = event.data.text();
    let payload = null;
    try {
      payload = JSON.parse(rawData);
    } catch {
      payload = { title: 'Bíblia Online', body: rawData };
    }

    const title = (payload && payload.title) || 'Bíblia Online';
    const body = (payload && (payload.body || payload.text)) || 'Você tem uma nova mensagem bíblica.';
    const isManualTest = Boolean(payload && payload.isManualTest);

    event.waitUntil(
      (async () => {
        if (!isManualTest && (await isSwFocusModeActive())) {
          return;
        }
        await self.registration.showNotification(title, {
          body,
          icon: (payload && payload.icon) || '/icons/logo2.png',
          badge: (payload && payload.badge) || '/apple-touch-icon.png',
          tag: (payload && payload.tag) || `biblia-push-${Date.now()}`,
          renotify: true,
          vibrate: [200, 100, 200],
          data: {
            url: sanitizeSameOriginUrl(payload && payload.url),
            slot: (payload && payload.slot) || 'push',
          }
        });
      })()
    );
  } catch (err) {
    console.warn('[SW] Erro no push handler:', err);
  }
});

// Renovação automática caso o navegador rotacione as chaves da inscrição push em segundo plano
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const res = await fetch('/api/push/vapid-public-key', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!data || !data.publicKey) return;

        const padding = '='.repeat((4 - (data.publicKey.length % 4)) % 4);
        const base64 = (data.publicKey + padding).replace(/-/g, '+').replace(/_/g, '/');
        const rawKey = atob(base64);
        const applicationServerKey = new Uint8Array(rawKey.length);
        for (let i = 0; i < rawKey.length; i++) {
          applicationServerKey[i] = rawKey.charCodeAt(i);
        }

        const newSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });

        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscription: newSub.toJSON() }),
        });
      } catch (err) {
        console.warn('[SW] Falha ao renovar inscrição push automaticamente:', err);
      }
    })()
  );
});

// Notification Click Event
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = sanitizeSameOriginUrl(event.notification.data && event.notification.data.url);

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

// Install Event - Pre-cache all essential app assets and offline Bible database
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[SW] Pre-caching static assets and offline Bible database...');
      
      for (const asset of STATIC_ASSETS) {
        try {
          await cache.add(asset);
        } catch (err) {
          console.warn(`[SW] Static asset skipped/cached: ${asset}`);
        }
      }

      return self.skipWaiting();
    })
  );
});

// Activate Event - Claim clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== 'biblia-offline-data' && cacheName !== FOCUS_STATE_CACHE) {
            console.log('[SW] Cleaning up old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event - Instant Offline-First Cache Strategy for PWA
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Bypass cross-origin APIs (Supabase, external avatars, Google)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Skip API endpoints and Vite dev server module requests
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/socket.io') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.includes('node_modules') ||
    url.pathname.includes('vite') ||
    url.pathname === '/sw.js'
  ) {
    return;
  }

  // Manifests: sempre Network-First para PC/Android nunca lerem manifest antigo em cache
  if (
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/manifest.json' ||
    url.pathname === '/manifest.v2.json'
  ) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return networkResponse;
        })
        .catch(() => caches.match(event.request, { ignoreSearch: true }))
    );
    return;
  }

  // 1. Bible databases: exclusivamente arquivos locais em /data/*.json (ARC 1911, Bíblia Livre, KJV, WEB, BBE)
  const localBibleFiles = [
    '/data/biblia-livre.json',
    '/data/almeida-arc-1911.json',
    '/data/kjv.json',
    '/data/web.json',
    '/data/bbe.json',
  ];
  const matchedLocalBiblePath = localBibleFiles.find((p) => url.pathname.endsWith(p));
  if (matchedLocalBiblePath) {
    const localDataPath = matchedLocalBiblePath;
    event.respondWith(
      (async () => {
        const cached = (await caches.match(event.request, { ignoreSearch: true })) ||
                       (await caches.match(localDataPath, { ignoreSearch: true }));
        if (cached) return cached;

        try {
          const offlineCache = await caches.open('biblia-offline-data');
          const altMatch = await offlineCache.match(localDataPath, { ignoreSearch: true });
          if (altMatch) return altMatch;
        } catch {}

        try {
          const networkResponse = await fetch(event.request);
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkResponse;
        } catch (err) {
          return new Response(JSON.stringify({ error: "Offline" }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      })()
    );
    return;
  }

  // 2. Navigation requests (Opening the PWA or navigating between pages):
  // Cache-First / Stale-While-Revalidate so it opens INSTANTLY offline with zero wait.
  if (
    event.request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('.html') ||
    event.request.headers.get('accept')?.includes('text/html')
  ) {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(event.request);
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, copy);
              cache.put('/index.html', copy.clone());
              cache.put('/', copy.clone());
            }).catch(() => {});
            return networkResponse;
          }
        } catch (err) {
          // Falha de rede ou offline -> Recorre ao cache imediatamente
        }

        const cachedShell = (await caches.match(event.request, { ignoreSearch: true })) ||
                            (await caches.match('/index.html', { ignoreSearch: true })) ||
                            (await caches.match('/', { ignoreSearch: true }));

        if (cachedShell) {
          return cachedShell;
        }

        return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      })()
    );
    return;
  }

  // 3. Static assets (JS, CSS, images, icons, fonts)
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
      if (cachedResponse) {
        // Revalidação em segundo plano quando online
        if (navigator.onLine && (url.pathname.endsWith('.css') || url.pathname.endsWith('.js'))) {
          fetch(event.request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse));
            }
          }).catch(() => {});
        }
        return cachedResponse;
      }

      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || (networkResponse.type !== 'basic' && networkResponse.type !== 'cors')) {
          return networkResponse;
        }

        const copy = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return networkResponse;
      }).catch(async () => {
        if (event.request.headers.get('accept')?.includes('image')) {
          const fallbackLogo = await caches.match('/icons/logo2.png');
          if (fallbackLogo) return fallbackLogo;
        }
        return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
      });
    })
  );
});
