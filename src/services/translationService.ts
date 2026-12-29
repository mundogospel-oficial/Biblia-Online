import { checkAndIncrementUsage } from './usageService';
import { fetchKeys } from './aiService';
import { GENERIC_AI_ERROR_MESSAGE } from '@/lib/errorUtils';

export interface VerseToTranslate {
  verse: number;
  text: string;
}

export interface TranslatedVerse {
  verse: number;
  text: string;
}

export const checkAndIncrementQuota = async (userId: string): Promise<{ success: boolean; error?: string; remaining?: number }> => {
  try {
    const hasQuota = await checkAndIncrementUsage('translation');
    if (!hasQuota) {
      return { success: false, error: "Limite diário de traduções atingido." };
    }
    return { success: true };
  } catch (error) {
    console.error("Erro ao gerenciar cota:", error);
    return { success: false, error: "Erro ao verificar limite diário" };
  }
};

/**
 * Tradução exclusiva do Modo Bilíngue utilizando GROQ.
 * Não utiliza OpenRouter, mantendo o OpenRouter exclusivamente no chat simples.
 */
export const translateVersesAI = async (
  verses: VerseToTranslate[],
  targetLang: 'en' | 'pt',
  signal?: AbortSignal
): Promise<TranslatedVerse[]> => {
  const sourceLang = targetLang === 'en' ? 'Português' : 'Inglês';
  const languageName = targetLang === 'en' ? 'Inglês' : 'Português';

  const prompt = `Traduza literalmente os versículos bíblicos abaixo do ${sourceLang} para o ${languageName}.
Regras:
- Linguagem bíblica fluida e fiel (${targetLang === 'en' ? 'KJV/NIV' : 'Almeida'}).
- Não invente, omita ou acrescente palavras que não estejam nos versículos originais.
- Mantenha exatamente o número de cada versículo.
- Retorne APENAS JSON válido, sem markdown e sem comentários.

Formato obrigatório:
{"translations":[{"verse":1,"text":"texto traduzido"}]}

Versículos:
${verses.map(v => `${v.verse}: ${v.text}`).join('\n')}`;

  const normalizeItems = (items: any[]): TranslatedVerse[] | null => {
    const valid = items
      .map((item) => ({
        verse: Number(item?.verse),
        text: typeof item?.text === 'string' ? item.text.trim() : '',
      }))
      .filter((item) => Number.isFinite(item.verse) && item.verse > 0 && item.text.length > 0);
    return valid.length > 0 ? valid : null;
  };

  const parseTranslationContent = (content: string): TranslatedVerse[] | null => {
    if (!content) return null;
    const cleanContent = content
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/```json\s*|```/gi, '')
      .trim();

    try {
      const parsed = JSON.parse(cleanContent);
      if (parsed && Array.isArray(parsed.translations)) {
        return normalizeItems(parsed.translations);
      }
      if (Array.isArray(parsed)) {
        return normalizeItems(parsed);
      }
    } catch {}

    try {
      const jsonMatch = cleanContent.match(/\{[\s\S]*"translations"[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed && Array.isArray(parsed.translations)) {
          return normalizeItems(parsed.translations);
        }
      }
    } catch {}

    // Recuperação resiliente caso o JSON venha parcialmente cortado ou com texto extra
    try {
      const recovered: TranslatedVerse[] = [];
      const itemRegex = /\{\s*"verse"\s*:\s*"?(\d+)"?\s*,\s*"text"\s*:\s*"((?:\\.|[^"\\])*)"\s*\}/g;
      let match: RegExpExecArray | null;
      while ((match = itemRegex.exec(cleanContent)) !== null) {
        try {
          const decodedText = JSON.parse(`"${match[2]}"`);
          if (decodedText && typeof decodedText === 'string') {
            recovered.push({ verse: Number(match[1]), text: decodedText.trim() });
          }
        } catch {}
      }
      if (recovered.length > 0) {
        return normalizeItems(recovered);
      }
    } catch {}

    return null;
  };

  // 1. Tentar primeiro via proxy seguro no backend (onde GROQ_API_KEY fica protegida no servidor)
  try {
    const backendRes = await fetch("/api/groq/bilingual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          { role: "system", content: "Você é um tradutor bíblico. Responda somente JSON válido no formato {\"translations\":[{\"verse\":1,\"text\":\"...\"}]}." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 2048
      }),
      signal
    });

    if (backendRes.ok) {
      const data = await backendRes.json();
      const content = data?.choices?.[0]?.message?.content;
      const translations = parseTranslationContent(content);
      if (translations && translations.length > 0) {
        return translations;
      }
    }
  } catch (backendErr: any) {
    if (backendErr.name === 'AbortError') throw backendErr;
  }

  // 2. Fallback direto no cliente com GROQ (modelos ativos no plano gratuito)
  const { groqKey } = await fetchKeys();
  const candidateKeys = [groqKey].filter(Boolean);

  if (candidateKeys.length === 0) {
    throw new Error(GENERIC_AI_ERROR_MESSAGE);
  }

  const groqCandidateModels = [
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-120b",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant"
  ];

  let lastError = GENERIC_AI_ERROR_MESSAGE;

  for (const activeKey of candidateKeys) {
    for (const model of groqCandidateModels) {
      try {
        if (!navigator.onLine) throw new Error("Sem conexão com a internet.");

        const payload: any = {
          model: model,
          messages: [
            { role: "system", content: "Você é um tradutor bíblico. Responda somente JSON válido no formato {\"translations\":[{\"verse\":1,\"text\":\"...\"}]}." },
            { role: "user", content: prompt }
          ],
          temperature: 0.1,
          max_tokens: 2048
        };
        if (model.startsWith("openai/gpt-oss")) {
          payload.reasoning_effort = "low";
        }

        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${activeKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload),
          signal
        });

        if (response.ok) {
          const data = await response.json();
          const content = data?.choices?.[0]?.message?.content;
          const translations = parseTranslationContent(content);
          if (translations && translations.length > 0) {
            return translations;
          }
        } else {
          const errorData = await response.json().catch(() => null);
          lastError = errorData?.error?.message || `Status HTTP: ${response.status}`;
        }
      } catch (err: any) {
        if (err.name === 'AbortError') throw err;
      }
    }
  }

  throw new Error(GENERIC_AI_ERROR_MESSAGE);
};

