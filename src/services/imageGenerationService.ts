import { supabase } from '@/integrations/supabase/client';
import { APP_WHITE_LOGO_DATA_URL } from '@/assets/appLogoWhite';
import { generateCreateModeImage } from './createModeImageService';
import { GENERIC_AI_ERROR_MESSAGE } from '@/lib/errorUtils';

/**
 * ============================================================================
 * SERVIÇO DE GERAÇÃO DE IMAGENS DO CHAT
 * ============================================================================
 * - O Chat utiliza exclusivamente Cloudflare Workers AI (1ª chave) via backend.
 * - O Modo Criar (Estúdio) delega para createModeImageService (2ª chave).
 * ============================================================================
 */

// Singleton cache para a logo do aplicativo em branco
let watermarkLogoCache: HTMLImageElement | null = null;
const getWatermarkLogo = (): Promise<HTMLImageElement | null> => {
  return new Promise((resolve) => {
    if (watermarkLogoCache && watermarkLogoCache.complete && watermarkLogoCache.naturalWidth) {
      resolve(watermarkLogoCache);
      return;
    }
    const img = new Image();
    img.onload = () => {
      watermarkLogoCache = img;
      resolve(img);
    };
    img.onerror = () => {
      resolve(null);
    };
    img.src = APP_WHITE_LOGO_DATA_URL;
  });
};

/**
 * Desenha a marca d'água permanente do app (logo branca com transparência e sombra)
 * diretamente no canvas da imagem gerada.
 */
export const drawWatermarkOnCanvas = (
  ctx: CanvasRenderingContext2D, 
  canvasWidth: number, 
  canvasHeight: number, 
  logoImg?: HTMLImageElement | null
) => {
  try {
    const watermarkImg = logoImg || watermarkLogoCache;
    if (!watermarkImg || !watermarkImg.complete || !watermarkImg.naturalWidth) return;

    const w = canvasWidth;
    const h = canvasHeight;

    const baseDim = Math.min(w, h);
    const watermarkHeight = Math.max(24, Math.round(baseDim * 0.065));
    const aspect = (watermarkImg.naturalWidth || 200) / (watermarkImg.naturalHeight || 200);
    const watermarkWidth = Math.round(watermarkHeight * aspect);

    const paddingRight = Math.max(12, Math.round(baseDim * 0.035));
    const paddingBottom = Math.max(12, Math.round(baseDim * 0.035));

    const x = w - watermarkWidth - paddingRight;
    const y = h - watermarkHeight - paddingBottom;

    ctx.save();
    ctx.globalAlpha = 0.50;
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = Math.round(watermarkHeight * 0.15);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;

    ctx.drawImage(watermarkImg, x, y, watermarkWidth, watermarkHeight);
    ctx.restore();
  } catch (err) {
    console.warn("[Watermark] Erro ao desenhar marca d'água no canvas:", err);
  }
};

/**
 * Garante que qualquer imagem (data URL ou HTTP) receba a marca d'água carimbada no canvas em base64
 */
export const ensureWatermarkedImage = async (imageUrl: string): Promise<string> => {
  if (!imageUrl) return imageUrl;

  try {
    const logoImg = await getWatermarkLogo();
    return new Promise<string>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";

      const timeout = setTimeout(() => {
        resolve(imageUrl);
      }, 10000);

      img.onload = () => {
        clearTimeout(timeout);
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth || img.width || 1024;
          canvas.height = img.naturalHeight || img.height || 1024;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(imageUrl);
            return;
          }
          ctx.drawImage(img, 0, 0);
          drawWatermarkOnCanvas(ctx, canvas.width, canvas.height, logoImg);
          resolve(canvas.toDataURL("image/jpeg", 0.95));
        } catch (canvasErr) {
          console.warn("[Watermark] Falha ao gravar no canvas:", canvasErr);
          resolve(imageUrl);
        }
      };

      img.onerror = () => {
        clearTimeout(timeout);
        resolve(imageUrl);
      };

      img.src = imageUrl;
    });
  } catch {
    return imageUrl;
  }
};

/**
 * Garante que no Modo Gerar Imagens do Chat, qualquer representação de cruz
 * seja OBRIGATORIAMENTE uma cruz vazia, sem Cristo e sem ninguém pendurado na cruz.
 */
export const enforceEmptyCrossPromptForChat = (prompt: string): string => {
  if (!prompt) return prompt;
  const isCross = /\b(cruz|cruzes|cross|crosses|crucif|calv[aá]rio|calvary|g[oó]lgota|golgotha)\b/i.test(prompt);
  if (!isCross) return prompt;

  let cleaned = prompt
    .replace(/\b(jesus|cristo|jesus\s+cristo|christ)\s+(na|no|sobre\s+a|pendurado\s+na|pregado\s+na)\s+(cruz|madeiro)\b/gi, 'cruz vazia')
    .replace(/\b(jesus|christ)\s+(on|upon|hanging\s+on|crucified\s+on)\s+(the\s+)?cross\b/gi, 'empty wooden cross')
    .replace(/\b(crucificado|crucificada|crucificados|crucified|pregad[oa]s?|pendurad[oa]s?)\b/gi, '')
    .trim();

  if (!/cruz vazia|empty cross|sem corpo|desocupada/i.test(cleaned)) {
    cleaned += " (cruz vazia de madeira rústica, sem Cristo e sem ninguém pendurado na cruz, cruz desocupada da ressurreição)";
  }

  return cleaned;
};

/**
 * Garante fidelidade e decência bíblica em representações de personagens:
 * - Em cenas de Adão e Eva ou casais bíblicos: estritamente 1 homem (Adão) e 1 mulher (Eva), evitando confusão de 2 homens.
 * - Para homens bíblicos: cabelo masculino natural de época bíblica (curto ou médio natural), com visual digno e respeitoso.
 * - Para mulheres bíblicas: traços femininos graciosos e distintos com cabelos femininos naturais e vestidos modestos.
 */
export const enforceBiblicalCharactersAndModesty = (prompt: string): string => {
  if (!prompt) return prompt;

  const isNoahArk = /\b(arca\s+de\s+no[eé]|noah'?s?\s+ark|arca\s+de\s+noe|\barca\b)\b/i.test(prompt) && !/arca\s+da\s+alian[cç]a/i.test(prompt);
  if (isNoahArk) {
    return prompt;
  }

  const isDavidAndGoliath = /\b(davi\s*e?\s*golias|david\s*and?\s*goliath|golias|goliath|vale\s+de\s+ela|valley\s+of\s+elah)\b/i.test(prompt);
  if (isDavidAndGoliath) {
    return `${prompt} (epic wide-angle landscape shot set on dry dusty rocky earthy ground terrain with Judean mountains and hills in the background under a dramatic morning sky, showing a young Hebrew shepherd boy David in a simple rustic tunic holding a sling facing a colossal towering armor-clad warrior giant Goliath holding a spear and shield, full body wide shot, realistic natural earthy colors, photorealistic 8k, no close up portrait)`;
  }

  const isAdamAndEve = /\b(ad[aã]o|adam)\b.*\b(eva|eve)\b|\b(eva|eve)\b.*\b(ad[aã]o|adam)\b/i.test(prompt) ||
    /\b(ad[aã]o\s+e\s+eva|adam\s+and\s+eve|primeiro\s+casal)\b/i.test(prompt);

  if (isAdamAndEve) {
    let enhanced = prompt;
    if (!/jardim|garden|eden|paraiso|paradise/i.test(enhanced)) {
      enhanced += ", ambientado em um exuberante fundo de jardim paradisíaco do Éden ao ar livre, com rica vegetação verde esmeralda, árvores frutíferas e flores coloridas sob luz solar radiante celestial";
    }
    if (!/looking (directly )?at (the )?camera/i.test(enhanced)) {
      enhanced += ", ambos os personagens olhando diretamente para a câmera com olhos alinhados e olhar focado (both looking directly at camera, focused aligned gaze at viewer, clear eye contact, symmetrical pupils)";
    }
    if (!/strictly one man and one woman/i.test(enhanced)) {
      enhanced += " (award-winning ultra-photorealistic raw 35mm photograph, genuine real human skin texture with natural pores, zero airbrushing, no plastic smooth skin, no CGI, depicting strictly one man Adam with masculine biblical features and neat natural hair and one woman Eve with gentle feminine beauty and long graceful hair, medium-wide environmental shot with camera comfortably pulled back showing the characters from the waist up with generous headroom, positioned with natural physical space and comfortable breathing room between them, standing side-by-side with distinct separation, not touching or overlapping shoulders, both looking directly at camera, looking at viewer with focused clear eyes and aligned symmetrical pupils, both fully clothed in modest biblical linen tunics, authentic biblical couple, set against a magnificent vibrant outdoor Garden of Eden paradise background with blooming garden flora, lush green nature and trees, clear daylight, no dark background, no two men, no two women, no cross-eyed, zero nudity, reverent holy atmosphere)";
    }
    return enhanced;
  }

  const hasWoman = /\b(mulher|mulheres|esposa|m[aã]e|filha|filhas|menina|meninas|eva|eve|maria|mary|sara|sarah|ester|esther|rute|ruth|rebeca|rebecca|raquel|rachel|leia|leah|ana|hannah|isabel|elizabeth|woman|women|female|females|lady|ladies|mother|daughter)\b/i.test(prompt);

  const isManOrMale = !isDavidAndGoliath && /\b(homem|homens|rapaz|rapazes|menino|meninos|marido|esposo|pai|filho|filhos|ad[aã]o|adam|moises|mois[eé]s|moses|davi|david|abra[aã]o|abraham|pedro|peter|paulo|paul|jo[aã]o|john|tiago|james|mateus|matthew|marcos|mark|lucas|luke|profeta|profetas|prophet|prophets|pastor|pastores|shepherd|shepherds|apostolo|ap[oó]stolo|ap[oó]stolos|apostle|apostles|discipulo|disc[ií]pulo|disc[ií]pulos|disciple|disciples|rei|reis|king|kings|sacerdote|sacerdotes|priest|priests|servo|servos|man|men|male|males|guy|guys|boy|boys|patriarch|patriarchs)\b/i.test(prompt);

  if (isManOrMale && !hasWoman) {
    if (!/natural biblical hair|masculine biblical hair/i.test(prompt)) {
      return `${prompt} (dignified biblical man, award-winning ultra-photorealistic raw 35mm photograph, genuine natural human skin texture with pores, zero airbrushing, medium-wide environmental portrait with camera comfortably pulled back showing the figure from the waist up with generous headroom, looking directly at camera with focused symmetrical eyes, natural authentic biblical hair and traditional modest biblical linen tunic)`;
    }
  } else if (hasWoman && isManOrMale) {
    return `${prompt} (award-winning ultra-photorealistic raw 35mm photograph, genuine natural human skin texture with pores, zero airbrushing, medium-wide environmental shot with camera comfortably pulled back, generous headroom, natural comfortable physical space between characters, standing side-by-side with breathing room, not glued together, not overlapping shoulders)`;
  }

  return prompt;
};

export const enforceNoahArkColossalSize = (prompt: string): string => {
  if (!prompt) return prompt;
  const isNoahArk = /\b(arca\s+de\s+no[eé]|noah'?s?\s+ark|arca\s+de\s+noe|\barca\b)\b/i.test(prompt) && !/arca\s+da\s+alian[cç]a/i.test(prompt);
  if (!isNoahArk) return prompt;

  // Crucial: remove "arch", "arching", "arco", "estrutura" which confuses text-to-image AI into generating physical stone arches/monuments/structures!
  let cleaned = prompt
    .replace(/\barching\b/gi, "spanning")
    .replace(/\barch\b/gi, "ark ship")
    .replace(/\barco\b/gi, "embarcação de madeira")
    .replace(/\barcos\b/gi, "embarcações de madeira")
    .replace(/\bestrutura\b/gi, "barco de madeira")
    .replace(/\bestruturas\b/gi, "barcos de madeira");

  if (!/colossal|gigantic|monumental|massive multi-deck|gigantesco|três andares|barco de madeira|wooden ship/i.test(cleaned)) {
    cleaned += " (a colossal gigantesque monumental wooden Ark ship vessel of Noah, a massive three-story wooden boat vessel crafted of gopher wood timber planks floating on surging flood waters or resting on Mount Ararat, towering colossal scale wooden ship boat with wooden hull, monumental ancient ark ship, epic scale wooden vessel, strictly a large wooden ship vessel, NO humans, NO people, NO man, NO person, NO human figures, NO portraits, no-humans, uninhabited environment, NO stone arches, NO architectural arches, NO Arc de Triomphe, NO stone structures, NO monuments, NO bridge, NO rock formation arch, NO stone monuments, NO small boat, NO sailboat, NO rowboat, NO canoe)";
  } else {
    cleaned += " (colossal monumental Noah's Ark wooden ship vessel, massive wooden boat hull with decks, NO humans, NO people, NO man, NO person, NO human figures, no-humans, NO stone arch, NO architectural monuments, NO stone structures, NO bridge, NO rock arch, NO small boat)";
  }
  return cleaned;
};

// Aliás mantido para compatibilidade retroativa
export const enforceShortHairForMenInImagePrompt = enforceBiblicalCharactersAndModesty;

/**
 * Geração de Imagens Bíblicas:
 * - Se source === 'create', delega 100% para o serviço dedicado do Modo Criar (Cloudflare Workers AI — 2ª chave).
 * - Se source === 'chat', aciona exclusivamente Cloudflare Workers AI (1ª chave) no backend.
 */
export const generateBiblicalImage = async (
  userPrompt: string, 
  signal?: AbortSignal,
  aspectRatio: 'square' | 'story' | 'landscape' | '1:1' | '3:4' | '4:3' | '9:16' | '16:9' = 'square',
  returnRawUrl: boolean = false,
  source: 'chat' | 'create' = 'chat',
  isComplex: boolean = false,
  isAlreadyRefined: boolean = false
): Promise<string> => {
  const normalizedAspectRatio: 'square' | 'story' | 'landscape' =
    aspectRatio === '3:4' || aspectRatio === '9:16' || aspectRatio === 'story'
      ? 'story'
      : aspectRatio === '4:3' || aspectRatio === '16:9' || aspectRatio === 'landscape'
      ? 'landscape'
      : 'square';

  // Se a chamada for destinada ao Modo Criar, delega para o serviço dedicado
  if (source === 'create') {
    return generateCreateModeImage(userPrompt, {
      signal,
      aspectRatio: normalizedAspectRatio,
      returnRawUrl,
      isComplex
    });
  }

  // Limpar apenas tags internas de sistema/arquivos, PRESERVANDO a tag de [Estilo: ...]
  let cleanPrompt = userPrompt
    .replace(/\[Modo:[^\]]+\]/g, "")
    .replace(/\[Arquivo:[^\]]+\]/g, "")
    .replace(/[\r\n]+/g, " ")
    .trim();

  // No modo chat, quando gerar uma cruz não pode ter Cristo pendurado, só a cruz vazia; e homem sempre com cabelo curto
  if (source === 'chat' && !isAlreadyRefined) {
    cleanPrompt = enforceEmptyCrossPromptForChat(cleanPrompt);
    cleanPrompt = enforceShortHairForMenInImagePrompt(cleanPrompt);
    cleanPrompt = enforceNoahArkColossalSize(cleanPrompt);
  }

  const displayPrompt = cleanPrompt.replace(/\[Estilo:\s*[^\]]+\]/gi, '').trim() || cleanPrompt;
  const shouldWatermark = true;

  // No modo chat, a moderação já é executada integrada ao Aprimorador de Prompts no servidor (/api/prompt/refine e /api/generate-image).

  try {
    const { data: { session } } = await supabase.auth.getSession();
    
    let localUserId = "";
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("bible-google-user");
        if (stored) {
          const parsed = JSON.parse(stored);
          localUserId = parsed?.sub || parsed?.id || "";
        }
      } catch {}
    }

    const effectiveUserId = session?.user?.id || localUserId;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
    if (effectiveUserId) {
      headers['x-user-id'] = effectiveUserId;
    }

    const response = await fetch('/api/generate-image', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt: cleanPrompt,
        aspectRatio: normalizedAspectRatio,
        source: 'chat',
        isComplex,
        isAlreadyRefined,
        userId: effectiveUserId || undefined
      }),
      signal
    });

    if (!response.ok) {
      let errMessage = GENERIC_AI_ERROR_MESSAGE;
      try {
        const errData = await response.json();
        if (errData && (errData.error || errData.message)) {
          const raw = errData.error || errData.message;
          if (typeof raw === 'string' && !raw.includes("HTTP") && !raw.includes("status") && !raw.includes("{")) {
            errMessage = raw;
          }
        }
      } catch {
        // Ignora erros de parsing e usa mensagem amigável padrão
      }
      throw new Error(errMessage);
    }

    const data = await response.json().catch(() => null);
    if (!data) {
      throw new Error(GENERIC_AI_ERROR_MESSAGE);
    }
    const base64Image = data.base64Image || data.imageUrl;

    if (!base64Image) {
      throw new Error(GENERIC_AI_ERROR_MESSAGE);
    }

    const watermarkedBase64 = shouldWatermark ? await ensureWatermarkedImage(base64Image) : base64Image;
    if (returnRawUrl) {
      return watermarkedBase64;
    }
    return `Aqui está a imagem gerada para: "${displayPrompt}"\n\n![${displayPrompt}](${watermarkedBase64})`;
  } catch (error: any) {
    const isAbort = error?.name === 'AbortError' || signal?.aborted || error?.message?.toLowerCase().includes('abort');
    if (isAbort) {
      const abortError = new Error("Geração interrompida.");
      abortError.name = "AbortError";
      throw abortError;
    }
    throw new Error(GENERIC_AI_ERROR_MESSAGE);
  }
};

/**
 * Aprimorador de Prompts bíblicos usando OpenRouter (OPENROUTER_IMAGENS) no servidor.
 * Analisa e enriquece clareza, riqueza de detalhes visuais e iluminação
 * mantendo RIGOROSAMENTE o cenário original e o contexto bíblico intactos.
 */
export const refinePromptWithAI = async (
  prompt: string,
  mode: string = 'image',
  style?: string,
  signal?: AbortSignal,
  previousPrompt?: string,
  changeRequested?: string
): Promise<{ refinedPrompt: string; isBlocked?: boolean }> => {
  let clean = (prompt || "").trim();
  if (!clean) return { refinedPrompt: "" };

  if (mode === 'image') {
    clean = enforceEmptyCrossPromptForChat(clean);
    clean = enforceShortHairForMenInImagePrompt(clean);
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }

    const response = await fetch('/api/prompt/refine', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt: clean,
        mode,
        style,
        previousPrompt: previousPrompt ? previousPrompt.trim() : undefined,
        changeRequested: changeRequested ? changeRequested.trim() : undefined
      }),
      signal
    });

    if (response.ok) {
      const data = await response.json();
      if (data?.refinedPrompt) {
        const finalRefined = mode === 'image' ? enforceEmptyCrossPromptForChat(data.refinedPrompt) : data.refinedPrompt;
        return { refinedPrompt: finalRefined, isBlocked: false };
      }
    } else {
      const err = await response.json().catch(() => ({}));
      if (err?.isBlocked || (err?.error && err.error.includes("diretrizes"))) {
        return { refinedPrompt: "", isBlocked: true };
      }
    }
  } catch (error: any) {
    if (error?.name === 'AbortError' || signal?.aborted || error?.message?.toLowerCase().includes('abort')) {
      const abortError = new Error("Refinamento interrompido.");
      abortError.name = "AbortError";
      throw abortError;
    }
    console.warn("[refinePromptWithAI] Falha na comunicação com o servidor:", error);
  }

  return { refinedPrompt: clean, isBlocked: false };
};

