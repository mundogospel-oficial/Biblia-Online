export interface BibleBook {
  name: string;
  nameEn: string;
  abbrev: string;
  chapters: number;
  testament: 'old' | 'new';
  usfm: string;
}

export const bibleBooks: BibleBook[] = [
  // Antigo Testamento / Old Testament
  { name: 'Gênesis', nameEn: 'Genesis', abbrev: 'gn', chapters: 50, testament: 'old', usfm: 'GEN' },
  { name: 'Êxodo', nameEn: 'Exodus', abbrev: 'ex', chapters: 40, testament: 'old', usfm: 'EXO' },
  { name: 'Levítico', nameEn: 'Leviticus', abbrev: 'lv', chapters: 27, testament: 'old', usfm: 'LEV' },
  { name: 'Números', nameEn: 'Numbers', abbrev: 'nm', chapters: 36, testament: 'old', usfm: 'NUM' },
  { name: 'Deuteronômio', nameEn: 'Deuteronomy', abbrev: 'dt', chapters: 34, testament: 'old', usfm: 'DEU' },
  { name: 'Josué', nameEn: 'Joshua', abbrev: 'js', chapters: 24, testament: 'old', usfm: 'JOS' },
  { name: 'Juízes', nameEn: 'Judges', abbrev: 'jz', chapters: 21, testament: 'old', usfm: 'JDG' },
  { name: 'Rute', nameEn: 'Ruth', abbrev: 'rt', chapters: 4, testament: 'old', usfm: 'RUT' },
  { name: '1 Samuel', nameEn: '1 Samuel', abbrev: '1sm', chapters: 31, testament: 'old', usfm: '1SA' },
  { name: '2 Samuel', nameEn: '2 Samuel', abbrev: '2sm', chapters: 24, testament: 'old', usfm: '2SA' },
  { name: '1 Reis', nameEn: '1 Kings', abbrev: '1rs', chapters: 22, testament: 'old', usfm: '1KI' },
  { name: '2 Reis', nameEn: '2 Kings', abbrev: '2rs', chapters: 25, testament: 'old', usfm: '2KI' },
  { name: '1 Crônicas', nameEn: '1 Chronicles', abbrev: '1cr', chapters: 29, testament: 'old', usfm: '1CH' },
  { name: '2 Crônicas', nameEn: '2 Chronicles', abbrev: '2cr', chapters: 36, testament: 'old', usfm: '2CH' },
  { name: 'Esdras', nameEn: 'Ezra', abbrev: 'ed', chapters: 10, testament: 'old', usfm: 'EZR' },
  { name: 'Neemias', nameEn: 'Nehemiah', abbrev: 'ne', chapters: 13, testament: 'old', usfm: 'NEH' },
  { name: 'Ester', nameEn: 'Esther', abbrev: 'et', chapters: 10, testament: 'old', usfm: 'EST' },
  { name: 'Jó', nameEn: 'Job', abbrev: 'job', chapters: 42, testament: 'old', usfm: 'JOB' },
  { name: 'Salmos', nameEn: 'Psalms', abbrev: 'sl', chapters: 150, testament: 'old', usfm: 'PSA' },
  { name: 'Provérbios', nameEn: 'Proverbs', abbrev: 'pv', chapters: 31, testament: 'old', usfm: 'PRO' },
  { name: 'Eclesiastes', nameEn: 'Ecclesiastes', abbrev: 'ec', chapters: 12, testament: 'old', usfm: 'ECC' },
  { name: 'Cânticos', nameEn: 'Song of Solomon', abbrev: 'ct', chapters: 8, testament: 'old', usfm: 'SNG' },
  { name: 'Isaías', nameEn: 'Isaiah', abbrev: 'is', chapters: 66, testament: 'old', usfm: 'ISA' },
  { name: 'Jeremias', nameEn: 'Jeremiah', abbrev: 'jr', chapters: 52, testament: 'old', usfm: 'JER' },
  { name: 'Lamentações', nameEn: 'Lamentations', abbrev: 'lm', chapters: 5, testament: 'old', usfm: 'LAM' },
  { name: 'Ezequiel', nameEn: 'Ezekiel', abbrev: 'ez', chapters: 48, testament: 'old', usfm: 'EZK' },
  { name: 'Daniel', nameEn: 'Daniel', abbrev: 'dn', chapters: 12, testament: 'old', usfm: 'DAN' },
  { name: 'Oséias', nameEn: 'Hosea', abbrev: 'os', chapters: 14, testament: 'old', usfm: 'HOS' },
  { name: 'Joel', nameEn: 'Joel', abbrev: 'jl', chapters: 3, testament: 'old', usfm: 'JOL' },
  { name: 'Amós', nameEn: 'Amos', abbrev: 'am', chapters: 9, testament: 'old', usfm: 'AMO' },
  { name: 'Obadias', nameEn: 'Obadiah', abbrev: 'ob', chapters: 1, testament: 'old', usfm: 'OBA' },
  { name: 'Jonas', nameEn: 'Jonah', abbrev: 'jn', chapters: 4, testament: 'old', usfm: 'JON' },
  { name: 'Miquéias', nameEn: 'Micah', abbrev: 'mq', chapters: 7, testament: 'old', usfm: 'MIC' },
  { name: 'Naum', nameEn: 'Nahum', abbrev: 'na', chapters: 3, testament: 'old', usfm: 'NAM' },
  { name: 'Habacuque', nameEn: 'Habakkuk', abbrev: 'hc', chapters: 3, testament: 'old', usfm: 'HAB' },
  { name: 'Sofonias', nameEn: 'Zephaniah', abbrev: 'sf', chapters: 3, testament: 'old', usfm: 'ZEP' },
  { name: 'Ageu', nameEn: 'Haggai', abbrev: 'ag', chapters: 2, testament: 'old', usfm: 'HAG' },
  { name: 'Zacarias', nameEn: 'Zechariah', abbrev: 'zc', chapters: 14, testament: 'old', usfm: 'ZEC' },
  { name: 'Malaquias', nameEn: 'Malachi', abbrev: 'ml', chapters: 4, testament: 'old', usfm: 'MAL' },
  // Novo Testamento / New Testament
  { name: 'Mateus', nameEn: 'Matthew', abbrev: 'mt', chapters: 28, testament: 'new', usfm: 'MAT' },
  { name: 'Marcos', nameEn: 'Mark', abbrev: 'mc', chapters: 16, testament: 'new', usfm: 'MRK' },
  { name: 'Lucas', nameEn: 'Luke', abbrev: 'lc', chapters: 24, testament: 'new', usfm: 'LUK' },
  { name: 'João', nameEn: 'John', abbrev: 'jo', chapters: 21, testament: 'new', usfm: 'JHN' },
  { name: 'Atos', nameEn: 'Acts', abbrev: 'at', chapters: 28, testament: 'new', usfm: 'ACT' },
  { name: 'Romanos', nameEn: 'Romans', abbrev: 'rm', chapters: 16, testament: 'new', usfm: 'ROM' },
  { name: '1 Coríntios', nameEn: '1 Corinthians', abbrev: '1co', chapters: 16, testament: 'new', usfm: '1CO' },
  { name: '2 Coríntios', nameEn: '2 Corinthians', abbrev: '2co', chapters: 13, testament: 'new', usfm: '2CO' },
  { name: 'Gálatas', nameEn: 'Galatians', abbrev: 'gl', chapters: 6, testament: 'new', usfm: 'GAL' },
  { name: 'Efésios', nameEn: 'Ephesians', abbrev: 'ef', chapters: 6, testament: 'new', usfm: 'EPH' },
  { name: 'Filipenses', nameEn: 'Philippians', abbrev: 'fp', chapters: 4, testament: 'new', usfm: 'PHP' },
  { name: 'Colossenses', nameEn: 'Colossians', abbrev: 'cl', chapters: 4, testament: 'new', usfm: 'COL' },
  { name: '1 Tessalonicenses', nameEn: '1 Thessalonians', abbrev: '1ts', chapters: 5, testament: 'new', usfm: '1TH' },
  { name: '2 Tessalonicenses', nameEn: '2 Thessalonians', abbrev: '2ts', chapters: 3, testament: 'new', usfm: '2TH' },
  { name: '1 Timóteo', nameEn: '1 Timothy', abbrev: '1tm', chapters: 6, testament: 'new', usfm: '1TI' },
  { name: '2 Timóteo', nameEn: '2 Timothy', abbrev: '2tm', chapters: 4, testament: 'new', usfm: '2TI' },
  { name: 'Tito', nameEn: 'Titus', abbrev: 'tt', chapters: 3, testament: 'new', usfm: 'TIT' },
  { name: 'Filemom', nameEn: 'Philemon', abbrev: 'fm', chapters: 1, testament: 'new', usfm: 'PHM' },
  { name: 'Hebreus', nameEn: 'Hebrews', abbrev: 'hb', chapters: 13, testament: 'new', usfm: 'HEB' },
  { name: 'Tiago', nameEn: 'James', abbrev: 'tg', chapters: 5, testament: 'new', usfm: 'JAS' },
  { name: '1 Pedro', nameEn: '1 Peter', abbrev: '1pe', chapters: 5, testament: 'new', usfm: '1PE' },
  { name: '2 Pedro', nameEn: '2 Peter', abbrev: '2pe', chapters: 3, testament: 'new', usfm: '2PE' },
  { name: '1 João', nameEn: '1 John', abbrev: '1jo', chapters: 5, testament: 'new', usfm: '1JN' },
  { name: '2 João', nameEn: '2 John', abbrev: '2jo', chapters: 1, testament: 'new', usfm: '2JN' },
  { name: '3 João', nameEn: '3 John', abbrev: '3jo', chapters: 1, testament: 'new', usfm: '3JN' },
  { name: 'Judas', nameEn: 'Jude', abbrev: 'jd', chapters: 1, testament: 'new', usfm: 'JUD' },
  { name: 'Apocalipse', nameEn: 'Revelation', abbrev: 'ap', chapters: 22, testament: 'new', usfm: 'REV' },
];

export interface BibleTranslation {
  id: string;
  name: string;
  language: 'pt' | 'en';
}

export const translations: BibleTranslation[] = [
  { id: 'almeida', name: 'Almeida Revista e Corrigida 1911 (ARC 1911)', language: 'pt' },
  { id: 'blivre', name: 'Bíblia Livre (Offline)', language: 'pt' },
  { id: 'kjv', name: 'King James Version (KJV)', language: 'en' },
  { id: 'web', name: 'World English Bible (WEB)', language: 'en' },
  { id: 'bbe', name: 'Bible in Basic English (BBE)', language: 'en' },
];

export interface VerseData {
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface ChapterResponse {
  reference: string;
  verses: VerseData[];
  text: string;
}

interface LocalBibleFileMeta {
  url: string;
  label: string;
  lang: 'pt' | 'en';
}

const LOCAL_BIBLE_FILES: Record<string, LocalBibleFileMeta> = {
  almeida: { url: '/data/almeida-arc-1911.json', label: 'Almeida ARC 1911', lang: 'pt' },
  blivre: { url: '/data/biblia-livre.json', label: 'Bíblia Livre', lang: 'pt' },
  kjv: { url: '/data/kjv.json', label: 'King James Version (KJV)', lang: 'en' },
  web: { url: '/data/web.json', label: 'World English Bible (WEB)', lang: 'en' },
  bbe: { url: '/data/bbe.json', label: 'Bible in Basic English (BBE)', lang: 'en' },
};

// ── In-memory caches to avoid re-fetching ──
const chapterCache = new Map<string, ChapterResponse>();
const localBibleDataCache = new Map<string, any[]>();
const localBibleLoadingPromises = new Map<string, Promise<any[]>>();

export const OFFLINE_KEY = "bible-offline-enabled";
export const OFFLINE_DOWNLOADED_KEY = "bible-offline-downloaded";

export function isOfflineBibleAllowed(): boolean {
  return true;
}

export function clearBibliaLivreMemoryCache(): void {
  localBibleDataCache.clear();
  localBibleLoadingPromises.clear();
  chapterCache.clear();
}

export async function deleteOfflineBibleData(): Promise<void> {
  clearBibliaLivreMemoryCache();
}

export async function downloadOfflineBibleData(onProgress?: (percent: number) => void): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return;
  }

  try {
    const cache = await caches.open('biblia-offline-data');

    const activeScripts = Array.from(document.querySelectorAll('script')).map(s => s.getAttribute('src')).filter(Boolean) as string[];
    const activeStyles = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(l => l.getAttribute('href')).filter(Boolean) as string[];
    const activeImages = Array.from(document.querySelectorAll('img')).map(i => i.getAttribute('src')).filter(Boolean) as string[];

    const filesToCache = Array.from(new Set([
      '/',
      '/index.html',
      '/manifest.json',
      '/manifest.v2.json',
      '/manifest.webmanifest',
      '/browserconfig.xml',
      '/safari-pinned-tab.svg',
      '/favicon.ico',
      '/favicon-16x16.png',
      '/favicon-32x32.png',
      '/favicon-48x48.png',
      '/apple-touch-icon.png',
      '/apple-touch-icon-180x180.png',
      '/apple-touch-icon-167x167.png',
      '/apple-touch-icon-152x152.png',
      '/apple-touch-icon-120x120.png',
      '/apple-touch-icon-precomposed.png',
      '/mstile-70x70.png',
      '/mstile-144x144.png',
      '/mstile-150x150.png',
      '/mstile-310x150.png',
      '/mstile-310x310.png',
      '/icon-144.png',
      '/icon-192.png',
      '/icon-256.png',
      '/icon-384.png',
      '/icon-512.png',
      '/icons/apple-touch-icon.png',
      '/icons/icon-192.png',
      '/icons/icon-512.png',
      '/icons/icon-any-192.png',
      '/icons/icon-any-512.png',
      '/icons/icon-maskable-192.png',
      '/icons/icon-maskable-512.png',
      '/icons/logo2.png',
      '/placeholder.svg',
      '/criar',
      '/ia',
      '/ai',
      '/buscar',
      '/pesquisa',
      '/favoritos',
      '/reacoes',
      '/reacao',
      '/devocionais',
      '/devocional',
      '/conta',
      '/data/biblia-livre.json',
      '/data/almeida-arc-1911.json',
      '/data/kjv.json',
      '/data/web.json',
      '/data/bbe.json',
      ...activeScripts,
      ...activeStyles,
      ...activeImages
    ]));

    const CONCURRENCY = 12;
    let completed = 0;
    const total = filesToCache.length;

    for (let i = 0; i < total; i += CONCURRENCY) {
      const batch = filesToCache.slice(i, i + CONCURRENCY);
      await Promise.all(
        batch.map(async (url) => {
          try {
            const response = await fetch(url, { mode: 'cors' });
            if (response.ok) {
              await cache.put(url, response.clone());
            }
          } catch {
            try {
              const response = await fetch(url);
              if (response.ok) {
                await cache.put(url, response.clone());
              }
            } catch {}
          }
          completed++;
        })
      );
      if (onProgress) {
        onProgress(Math.min(99, Math.round((completed / total) * 100)));
      }
    }

    // Pre-load Portuguese versions in memory and set offline flags
    localStorage.setItem(OFFLINE_KEY, 'true');
    localStorage.setItem(OFFLINE_DOWNLOADED_KEY, 'true');

    try {
      await Promise.all([loadBibliaLivre(), loadAlmeida1911()]);
    } catch (e) {
      console.warn("Pré-carregamento das Bíblias locais:", e);
    }

    if (onProgress) {
      onProgress(100);
    }
  } catch (err) {
    console.warn("Erro durante o download dos dados offline:", err);
  }
}

// Inicializador de download automático em segundo plano
let autoDownloadStarted = false;
export function autoDownloadOfflineBible(): void {
  if (typeof window === 'undefined' || autoDownloadStarted) return;
  autoDownloadStarted = true;

  const trigger = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      await downloadOfflineBibleData();
      console.log('[Offline] Bíblia e recursos essenciais sincronizados para uso offline.');
    } catch (err) {
      console.warn('[Offline] Sincronização automática em segundo plano:', err);
    }
  };

  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(() => trigger(), { timeout: 3000 });
  } else {
    setTimeout(trigger, 1500);
  }

  window.addEventListener('online', () => {
    trigger();
  });
}

// ── Unified 100% local JSON loader (ZERO external URLs, ZERO cross-version fallbacks) ──
export async function loadLocalBible(translation: string): Promise<any[]> {
  const key = translation.toLowerCase();
  const meta = LOCAL_BIBLE_FILES[key];
  if (!meta) {
    throw new Error(`UNSUPPORTED_TRANSLATION:${translation}`);
  }

  const cachedData = localBibleDataCache.get(key);
  if (cachedData) return cachedData;

  const inflight = localBibleLoadingPromises.get(key);
  if (inflight) return inflight;

  const promise = (async () => {
    try {
      const LOCAL_URL = meta.url;
      let rawText = '';

      // 1. Carrega exclusivamente do arquivo local do próprio site
      try {
        const localRes = await fetch(LOCAL_URL);
        if (localRes.ok) {
          rawText = await localRes.text();
        }
      } catch (err) {
        console.warn(`Aviso ao carregar ${LOCAL_URL}:`, err);
      }

      // 2. Quando offline no PWA, lê o mesmo arquivo local já salvo no CacheStorage do navegador
      if (!rawText && typeof window !== 'undefined' && 'caches' in window) {
        try {
          const cachedAny = await caches.match(LOCAL_URL, { ignoreSearch: true });
          if (cachedAny) {
            rawText = await cachedAny.text();
          } else {
            const cache = await caches.open('biblia-offline-data');
            const cached = await cache.match(LOCAL_URL, { ignoreSearch: true });
            if (cached) {
              rawText = await cached.text();
            }
          }
        } catch (cacheErr) {
          console.warn(`Aviso ao acessar cache offline de ${meta.label}:`, cacheErr);
        }
      }

      if (!rawText) {
        throw new Error(`OFFLINE_DATA_MISSING: Arquivo local de ${meta.label} não encontrado.`);
      }

      try {
        const data = JSON.parse(rawText);
        const books = Array.isArray(data) ? (data[0]?.abrev ? data : data.slice(1)) : data;
        const normalized = books.map((b: any, index: number) => ({
          abrev: (bibleBooks[index]?.abbrev || b.abrev || '').toLowerCase().replace(/\s+/g, ''),
          nome: meta.lang === 'en'
            ? (bibleBooks[index]?.nameEn || b.nome || b.name || b.book || '')
            : (bibleBooks[index]?.name || b.nome || b.name || b.book || ''),
          capitulos: b.capitulos || b.chapters
        })).filter((item: any) => item.capitulos && item.abrev);

        localBibleDataCache.set(key, normalized);
        return normalized;
      } catch (e) {
        console.error(`Erro ao fazer parse de ${meta.label}:`, e);
        throw new Error(`OFFLINE_DATA_MISSING: Falha ao ler o arquivo local de ${meta.label}.`);
      }
    } finally {
      localBibleLoadingPromises.delete(key);
    }
  })();

  localBibleLoadingPromises.set(key, promise);
  return promise;
}

export async function loadBibliaLivre(): Promise<any[]> {
  return loadLocalBible('blivre');
}

export async function loadAlmeida1911(): Promise<any[]> {
  return loadLocalBible('almeida');
}

async function fetchFromLocalBible(
  abbrev: string,
  chapter: number,
  translation: string
): Promise<ChapterResponse> {
  const key = translation.toLowerCase();
  const meta = LOCAL_BIBLE_FILES[key];
  if (!meta) {
    throw new Error(`UNSUPPORTED_TRANSLATION:${translation}`);
  }

  const data = await loadLocalBible(key);
  const cleanKey = abbrev.toLowerCase().replace(/\s+/g, '');

  const bookEntry = data.find((b: any) =>
    b.abrev === cleanKey ||
    b.nome?.toLowerCase() === cleanKey
  );
  if (!bookEntry) throw new Error(`Livro ${abbrev} não encontrado em ${meta.label}`);

  const chapterIndex = chapter - 1;
  const verses = bookEntry.capitulos[chapterIndex];
  if (!verses?.length) throw new Error('Capítulo não encontrado');

  const book = bibleBooks.find(b => b.abbrev.toLowerCase() === cleanKey);
  const bookName = meta.lang === 'en'
    ? (book?.nameEn || bookEntry.nome)
    : (book?.name || bookEntry.nome);

  return {
    reference: `${bookName} ${chapter}`,
    verses: verses.map((text: string, i: number) => ({
      book_name: bookName,
      chapter,
      verse: i + 1,
      text: String(text),
    })),
    text: verses.map((t: string) => String(t)).join(' '),
  };
}

// ── Public API: fetchChapter — todas as 5 versões 100% locais, ZERO fallback externo ou entre versões ──
export async function fetchChapter(
  abbrev: string,
  chapter: number,
  translation: string = 'almeida'
): Promise<ChapterResponse> {
  const key = translation.toLowerCase();
  if (!LOCAL_BIBLE_FILES[key]) {
    throw new Error(`UNSUPPORTED_TRANSLATION:${translation}`);
  }

  const cacheKey = `${abbrev}:${chapter}:${key}`;
  const cached = chapterCache.get(cacheKey);
  if (cached) return cached;

  const result = await fetchFromLocalBible(abbrev, chapter, key);
  chapterCache.set(cacheKey, result);
  return result;
}

// ── Public API: fetchVerse (single verse) ──
export async function fetchVerse(
  abbrev: string,
  chapter: number,
  verse: number,
  translation: string = 'almeida'
): Promise<VerseData> {
  // Reuse the chapter fetch (cached) and extract the verse
  const chapterData = await fetchChapter(abbrev, chapter, translation);
  const found = chapterData.verses.find(v => v.verse === verse);
  if (found) return found;

  throw new Error('Versículo não encontrado');
}

export function getBookByAbbrev(abbrev: string): BibleBook | undefined {
  return bibleBooks.find(b => b.abbrev.toLowerCase() === abbrev.toLowerCase());
}

export function getBookDisplayName(abbrev: string, lang: 'pt' | 'en' = 'pt'): string {
  const book = getBookByAbbrev(abbrev);
  if (!book) return abbrev;
  return lang === 'en' ? (book.nameEn || book.name) : book.name;
}

export function formatVerseReference(
  abbrev: string,
  chapter: number,
  verse: number | number[] | string,
  lang: 'pt' | 'en' = 'pt'
): string {
  const bookName = getBookDisplayName(abbrev, lang);
  const verseStr = Array.isArray(verse) ? verse.join(',') : verse;
  return `${bookName} ${chapter}:${verseStr}`;
}

