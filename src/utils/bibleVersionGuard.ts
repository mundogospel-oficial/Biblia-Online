import { bibleBooks, fetchChapter, translations, type BibleBook } from "@/lib/bibleData";

export interface AllowedSiteBibleVersion {
  id: "almeida" | "blivre" | "kjv" | "web" | "bbe";
  labelPt: string;
  labelEn: string;
  language: "pt" | "en";
}

export const ALLOWED_SITE_BIBLE_VERSIONS: AllowedSiteBibleVersion[] = [
  { id: "almeida", labelPt: "Almeida Revista e Corrigida 1911 (ARC 1911)", labelEn: "Almeida Revista e Corrigida 1911 (ARC 1911 - Portuguese)", language: "pt" },
  { id: "blivre", labelPt: "Bíblia Livre (BLivre)", labelEn: "Bíblia Livre (BLivre - Portuguese)", language: "pt" },
  { id: "kjv", labelPt: "King James Version (KJV)", labelEn: "King James Version (KJV)", language: "en" },
  { id: "web", labelPt: "World English Bible (WEB)", labelEn: "World English Bible (WEB)", language: "en" },
  { id: "bbe", labelPt: "Bible in Basic English (BBE)", labelEn: "Bible in Basic English (BBE)", language: "en" },
];

interface DisallowedVersionPattern {
  label: string;
  pattern: RegExp;
}

/**
 * Padrões de versões/traduções bíblicas que NÃO existem no site.
 * Evita falsos positivos em palavras comuns (ex: "para", "mensagem", "internet").
 */
const DISALLOWED_BIBLE_VERSION_PATTERNS: DisallowedVersionPattern[] = [
  { label: "NVI (Nova Versão Internacional)", pattern: /\b(?:nvi|nvi-pt|nova\s+versao\s+internacional)\b/i },
  { label: "NTLH (Nova Tradução na Linguagem de Hoje)", pattern: /\b(?:ntlh|nova\s+traducao\s+na\s+linguagem\s+de\s+hoje)\b/i },
  { label: "NVT (Nova Versão Transformadora)", pattern: /\b(?:nvt|nova\s+versao\s+transformadora)\b/i },
  { label: "NAA (Nova Almeida Atualizada)", pattern: /\b(?:naa|nova\s+almeida\s+atualizada)\b/i },
  { label: "ARA (Almeida Revista e Atualizada)", pattern: /\b(?:almeida\s+revista\s+e\s+atualizada)\b|\(\s*ara\s*\)|\d+\s*[-–]?\s*ara\b|(?:(?:versao|traducao|biblia|na|em|pela|da|compara\w*|cite|leia|resum\w*)\s+[^.!?\n]{0,20}\bara\b)|\bara\s+(?:e|ou|vs|versus)\s+(?:arc|almeida|blivre|kjv|nvi)/i },
  { label: "ACF (Almeida Corrigida Fiel)", pattern: /\b(?:acf|almeida\s+corrigida\s+fiel)\b/i },
  { label: "AS21 (Almeida Século 21)", pattern: /\b(?:as21|almeida\s+seculo\s+21)\b/i },
  { label: "KJA / KJF (King James em Português)", pattern: /\b(?:kja|kjf|king\s+james\s+atualizada|king\s+james\s+fiel)\b/i },
  { label: "VFL (Versão Fácil de Ler)", pattern: /\b(?:vfl|versao\s+facil\s+de\s+ler)\b/i },
  { label: "TNM (Tradução do Novo Mundo)", pattern: /\b(?:tnm|traducao\s+do\s+novo\s+mundo)\b/i },
  { label: "LTT (Literal do Texto Tradicional)", pattern: /\b(?:ltt|literal\s+do\s+texto\s+tradicional)\b/i },
  { label: "Bíblia de Jerusalém", pattern: /\bbiblia\s+de\s+jerusalem\b/i },
  { label: "Bíblia Ave Maria", pattern: /\b(?:biblia\s+)?ave\s+maria\b/i },
  { label: "Bíblia Pastoral", pattern: /\bbiblia\s+pastoral\b/i },
  { label: "Bíblia CNBB", pattern: /\b(?:biblia\s+)?cnbb\b/i },
  { label: "Bíblia Viva", pattern: /\bbiblia\s+viva\b/i },
  { label: "A Mensagem (The Message)", pattern: /\b(?:biblia\s+a\s+mensagem|versao\s+a\s+mensagem|traducao\s+a\s+mensagem|na\s+a\s+mensagem|em\s+a\s+mensagem|the\s+message\s+(?:bible|version|translation))\b/i },
  { label: "Tradução Brasileira (TB)", pattern: /\btraducao\s+brasileira\b/i },
  { label: "NIV (New International Version)", pattern: /\b(?:niv|new\s+international\s+version)\b/i },
  { label: "ESV (English Standard Version)", pattern: /\b(?:esv|english\s+standard\s+version)\b/i },
  { label: "NLT (New Living Translation)", pattern: /\b(?:nlt|new\s+living\s+translation)\b/i },
  { label: "NKJV (New King James Version)", pattern: /\b(?:nkjv|new\s+king\s+james\s+version)\b/i },
  { label: "NASB (New American Standard Bible)", pattern: /\b(?:nasb|new\s+american\s+standard(?:\s+bible)?)\b/i },
  { label: "NRSV (New Revised Standard Version)", pattern: /\b(?:nrsv|new\s+revised\s+standard(?:\s+version)?)\b/i },
  { label: "CSB / HCSB (Christian Standard Bible)", pattern: /\b(?:hcsb|csb|christian\s+standard\s+bible)\b/i },
  { label: "AMP (Amplified Bible)", pattern: /\b(?:amplified\s+bible|versao\s+amp|version\s+amp)\b/i },
  { label: "RSV (Revised Standard Version)", pattern: /\b(?:rsv|revised\s+standard\s+version)\b/i },
  { label: "GNT / CEV / NET Bible", pattern: /\b(?:good\s+news\s+translation|contemporary\s+english\s+version|net\s+bible)\b/i },
];

export function normalizeForMatching(text: string): string {
  return (text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/**
 * Verifica se o pedido do usuário solicita alguma versão/tradução bíblica que NÃO está disponível no site.
 */
export function detectDisallowedBibleVersionRequest(prompt: string): {
  blocked: boolean;
  versionLabel?: string;
} {
  if (!prompt || !prompt.trim()) return { blocked: false };
  const normalized = normalizeForMatching(prompt);

  for (const item of DISALLOWED_BIBLE_VERSION_PATTERNS) {
    if (item.pattern.test(normalized)) {
      return { blocked: true, versionLabel: item.label };
    }
  }

  return { blocked: false };
}

/**
 * Monta resposta educada informando exclusivamente as versões oficiais disponíveis no site.
 */
export function buildDisallowedVersionResponse(
  versionLabel: string,
  lang: "pt" | "en" = "pt"
): string {
  if (lang === "en") {
    const list = ALLOWED_SITE_BIBLE_VERSIONS.map((v) => `- **${v.labelEn}**`).join("\n");
    return `I cannot summarize chapters or quote verses using **${versionLabel}**, because that translation is not available on this site.\n\nFor chapter summaries, verse explanations, and Scripture quotes, I only work with the official Bible versions available on Bible Online:\n${list}\n\nPlease ask again using one of the available versions above (or without specifying an external version), and I will be glad to help.`;
  }

  const list = ALLOWED_SITE_BIBLE_VERSIONS.map(
    (v) => `- **${v.labelPt}** (${v.language === "pt" ? "Português" : "Inglês"})`
  ).join("\n");

  return `Não posso fazer resumos de capítulos ou citar versículos usando a versão **${versionLabel}**, pois ela não está disponível no site.\n\nPara resumos de capítulos, explicações e citações bíblicas, utilizo exclusivamente as versões oficiais disponíveis na Bíblia Online:\n${list}\n\nPeça novamente indicando uma dessas versões disponíveis (ou sem escolher uma versão externa) que terei prazer em ajudar.`;
}

/**
 * Detecta quais versões oficiais do site o usuário mencionou explicitamente na pergunta.
 */
export function detectRequestedAllowedVersions(
  prompt: string,
  defaultLang: "pt" | "en" = "pt",
  isSpecificVerse: boolean = false
): AllowedSiteBibleVersion["id"][] {
  const normalized = normalizeForMatching(prompt);
  const found: AllowedSiteBibleVersion["id"][] = [];

  if (/\b(?:todas\s+as\s+versoes|versoes\s+disponiveis|all\s+versions|available\s+versions)\b/.test(normalized)) {
    return isSpecificVerse
      ? ["almeida", "blivre", "kjv", "web", "bbe"]
      : defaultLang === "en"
        ? ["kjv", "web"]
        : ["almeida", "blivre"];
  }

  if (/\b(?:almeida|arc)\b/.test(normalized)) {
    found.push("almeida");
  }
  if (/\b(?:biblia\s+livre|blivre|b\.?\s*livre)\b/.test(normalized)) {
    found.push("blivre");
  }
  if (/\b(?:kjv|king\s+james)\b/.test(normalized) && !/\b(?:kja|kjf|nkjv|new\s+king\s+james)\b/.test(normalized)) {
    found.push("kjv");
  }
  if (/\b(?:world\s+english\s+bible)\b|\b(?:versao|version|traducao|translation|na|in|em)\s+web\b|\bweb\s+(?:version|versao|bible|biblia)\b/.test(normalized)) {
    found.push("web");
  }
  if (/\b(?:bbe|bible\s+in\s+basic\s+english)\b/.test(normalized)) {
    found.push("bbe");
  }

  if (found.length > 0) {
    return isSpecificVerse ? found.slice(0, 5) : found.slice(0, 2);
  }

  return defaultLang === "en" ? ["kjv"] : ["almeida"];
}

export interface ParsedBibleReference {
  book: BibleBook;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
}

interface BookAliasEntry {
  alias: string;
  book: BibleBook;
}

const BOOK_ALIASES: BookAliasEntry[] = (() => {
  const entries: BookAliasEntry[] = [];
  const pushAlias = (raw: string, book: BibleBook) => {
    const norm = normalizeForMatching(raw).trim();
    if (norm.length >= 2) {
      entries.push({ alias: norm, book });
    }
  };

  const extraAliases: Record<string, string[]> = {
    gn: ["genesis", "gn"],
    ex: ["exodo", "exodus"],
    lv: ["levitico", "leviticus"],
    nm: ["numeros", "numbers"],
    dt: ["deuteronomio", "deuteronomy"],
    js: ["josue", "joshua"],
    jz: ["juizes", "judges"],
    rt: ["rute", "ruth"],
    "1sm": ["1 samuel", "1samuel", "i samuel"],
    "2sm": ["2 samuel", "2samuel", "ii samuel"],
    "1rs": ["1 reis", "1reis", "1 kings", "1kings", "i reis"],
    "2rs": ["2 reis", "2reis", "2 kings", "2kings", "ii reis"],
    "1cr": ["1 cronicas", "1cronicas", "1 chronicles", "1chronicles"],
    "2cr": ["2 cronicas", "2cronicas", "2 chronicles", "2chronicles"],
    sl: ["salmo", "salmos", "psalm", "psalms"],
    pv: ["proverbio", "proverbios", "proverb", "proverbs"],
    ct: ["canticos", "cantares", "cantares de salomao", "song of solomon", "song of songs"],
    is: ["isaias", "isaiah"],
    jr: ["jeremias", "jeremiah"],
    lm: ["lamentacoes", "lamentations"],
    ez: ["ezequiel", "ezekiel"],
    mt: ["mateus", "matthew"],
    mc: ["marcos", "mark"],
    lc: ["lucas", "luke"],
    jo: ["joao", "john"],
    at: ["atos", "atos dos apostolos", "acts"],
    rm: ["romanos", "romans"],
    "1co": ["1 corintios", "1corintios", "1 corinthians", "1corinthians"],
    "2co": ["2 corintios", "2corintios", "2 corinthians", "2corinthians"],
    gl: ["galatas", "galatians"],
    ef: ["efesios", "ephesians"],
    fp: ["filipenses", "philippians"],
    cl: ["colossenses", "colossians"],
    "1ts": ["1 tessalonicenses", "1tessalonicenses", "1 thessalonians", "1thessalonians"],
    "2ts": ["2 tessalonicenses", "2tessalonicenses", "2 thessalonians", "2thessalonians"],
    "1tm": ["1 timoteo", "1timoteo", "1 timothy", "1timothy"],
    "2tm": ["2 timoteo", "2timoteo", "2 timothy", "2timothy"],
    hb: ["hebreus", "hebrews"],
    tg: ["tiago", "james"],
    "1pe": ["1 pedro", "1pedro", "1 peter", "1peter"],
    "2pe": ["2 pedro", "2pedro", "2 peter", "2peter"],
    "1jo": ["1 joao", "1joao", "1 john", "1john"],
    "2jo": ["2 joao", "2joao", "2 john", "2john"],
    "3jo": ["3 joao", "3joao", "3 john", "3john"],
    jd: ["judas", "jude"],
    ap: ["apocalipse", "revelation", "revelations"],
  };

  for (const book of bibleBooks) {
    pushAlias(book.name, book);
    if (book.nameEn) pushAlias(book.nameEn, book);
    const extras = extraAliases[book.abbrev];
    if (extras) {
      for (const ex of extras) pushAlias(ex, book);
    }
  }

  // Deduplica e ordena do maior para o menor para evitar que "joao" capture antes de "1 joao"
  const seen = new Set<string>();
  return entries
    .sort((a, b) => b.alias.length - a.alias.length)
    .filter((entry) => {
      const key = `${entry.alias}:${entry.book.abbrev}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
})();

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Extrai até 2 referências bíblicas (capítulo ou versículo específico) da pergunta do usuário.
 * Ex: "quero um resumo de genesis 1", "o que diz joão 3:16", "explique salmos 23:1-4".
 */
export function extractBibleReferencesFromPrompt(prompt: string): ParsedBibleReference[] {
  if (!prompt || !prompt.trim()) return [];
  const normalized = normalizeForMatching(prompt);
  const refs: ParsedBibleReference[] = [];
  const seenKeys = new Set<string>();

  for (const { alias, book } of BOOK_ALIASES) {
    if (refs.length >= 2) break;
    // Evita que "joao" capture "1 joao"
    const prefixGuard = /^[a-z]/.test(alias) ? "(?<![0-9a-z])(?<![1-3]\\s)" : "(?<![0-9a-z])";
    const regex = new RegExp(
      `${prefixGuard}${escapeRegex(alias)}\\s+(?:(?:capitulo|cap\\.?|chapter|ch\\.?)\\s+)?(\\d{1,3})(?:\\s*(?::|\\.|,|\\s+(?:versiculo|vers\\.?|v\\.?|verse)\\s+)\\s*(\\d{1,3})(?:\\s*(?:-|a|ate|to)\\s*(\\d{1,3}))?)?\\b`,
      "gi"
    );

    let match: RegExpExecArray | null;
    while ((match = regex.exec(normalized)) !== null) {
      const chapter = parseInt(match[1], 10);
      if (isNaN(chapter) || chapter < 1 || chapter > book.chapters) continue;

      const verseStart = match[2] ? parseInt(match[2], 10) : undefined;
      const verseEnd = match[3] ? parseInt(match[3], 10) : undefined;
      const key = `${book.abbrev}:${chapter}:${verseStart ?? ""}:${verseEnd ?? ""}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      refs.push({
        book,
        chapter,
        verseStart: verseStart && verseStart > 0 ? verseStart : undefined,
        verseEnd: verseEnd && verseStart && verseEnd >= verseStart ? verseEnd : undefined,
      });

      if (refs.length >= 2) break;
    }
  }

  return refs;
}

const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });

/**
 * Busca o texto exato do capítulo ou versículo diretamente nas versões oficiais disponíveis no site
 * para ancorar a IA Simples e a IA Complexa exclusivamente nas traduções do site.
 */
export async function buildSiteBibleGroundingContext(
  prompt: string,
  lang: "pt" | "en" = "pt"
): Promise<string> {
  const refs = extractBibleReferencesFromPrompt(prompt);
  if (refs.length === 0) return "";

  const primaryRef = refs[0];
  const versionIds = detectRequestedAllowedVersions(prompt, lang, Boolean(primaryRef.verseStart));
  const blocks: string[] = [];

  for (const ref of refs.slice(0, 1)) {
    for (const versionId of versionIds) {
      const meta = translations.find((t) => t.id === versionId);
      const versionName = meta?.name || versionId.toUpperCase();
      try {
        const chapterData = await withTimeout(fetchChapter(ref.book.abbrev, ref.chapter, versionId), 3500);
        if (chapterData?.verses?.length) {
          let selectedVerses = chapterData.verses;
          if (ref.verseStart) {
            const end = ref.verseEnd || ref.verseStart;
            selectedVerses = chapterData.verses.filter(
              (v) => v.verse >= ref.verseStart! && v.verse <= end
            );
          }

          if (selectedVerses.length > 0) {
            // Mantém o contexto enxuto (até ~3200 caracteres) para não estourar o limite de tokens
            const formattedLines: string[] = [];
            let totalLen = 0;
            for (const v of selectedVerses) {
              const line = `${v.verse}. ${v.text.trim()}`;
              if (totalLen + line.length > 3200) {
                formattedLines.push("(...)");
                break;
              }
              formattedLines.push(line);
              totalLen += line.length + 1;
            }

            const bookLabel = lang === "en" ? ref.book.nameEn || ref.book.name : ref.book.name;
            const refLabel = ref.verseStart
              ? ref.verseEnd && ref.verseEnd !== ref.verseStart
                ? `${bookLabel} ${ref.chapter}:${ref.verseStart}-${ref.verseEnd}`
                : `${bookLabel} ${ref.chapter}:${ref.verseStart}`
              : `${bookLabel} ${ref.chapter}`;

            blocks.push(
              `[Versão Oficial do Site: ${versionName} | Referência: ${refLabel}]\n${formattedLines.join("\n")}`
            );
          }
        }
      } catch {
        // Sem fallback entre versões: se a versão solicitada não responder, não substitui por outra tradução
      }
    }
  }

  if (blocks.length === 0) return "";

  if (lang === "en") {
    return `\n\n[OFFICIAL SITE SCRIPTURE TEXT — MANDATORY EXCLUSIVE SOURCE]:\nUse ONLY the official site translation text below to summarize, explain, or quote this passage. Always state the official site version name shown below, and NEVER quote or cite any Bible version that is not available on this site.\n\n${blocks.join("\n\n")}`;
  }

  return `\n\n[TEXTO BÍBLICO OFICIAL DO SITE — FONTE EXCLUSIVA OBRIGATÓRIA]:\nBaseie seu resumo, explicação ou citação EXCLUSIVAMENTE no texto oficial do site abaixo. Informe claramente qual versão disponível no site foi utilizada e NUNCA cite, resuma ou mencione versões que não existem no site (como NVI, NTLH, NVT, NAA, ARA, ACF, etc.).\n\n${blocks.join("\n\n")}`;
}
