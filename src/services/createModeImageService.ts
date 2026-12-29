/**
 * ============================================================================
 * MODO CRIAR (ESTÚDIO) - SERVIÇO DEDICADO COM CLOUDFLARE WORKERS AI (2ª CHAVE)
 * ============================================================================
 * Este arquivo é 100% exclusivo do MODO CRIAR (Estúdio / Cartões de Versículos).
 * Utiliza exclusivamente o endpoint backend /api/create-mode/generate-image
 * autenticado com a 2ª chave da Cloudflare (CLOUDFLARE_API_TOKEN_2), sem
 * interferir na chave do Chat e sem fallbacks.
 * ============================================================================
 */

import { supabase } from '@/integrations/supabase/client';

export interface CreateModeImageOptions {
  signal?: AbortSignal;
  aspectRatio?: 'square' | 'story' | 'landscape';
  returnRawUrl?: boolean;
  isComplex?: boolean;
}

/**
 * Gera imagem bíblica exclusivamente para o Modo Criar (Estúdio)
 * usando Cloudflare Workers AI via backend (2ª chave dedicada).
 */
export const generateCreateModeImage = async (
  userPrompt: string,
  options: CreateModeImageOptions = {}
): Promise<string> => {
  const {
    signal,
    aspectRatio = 'square',
    returnRawUrl = true,
    isComplex = true
  } = options;

  // Limpar tags internas preservando o estilo escolhido
  const cleanPrompt = userPrompt
    .replace(/\[Modo:[^\]]+\]/g, "")
    .replace(/\[Arquivo:[^\]]+\]/g, "")
    .replace(/[\r\n]+/g, " ")
    .trim();

  const displayPrompt = cleanPrompt.replace(/\[Estilo:\s*[^\]]+\]/gi, '').trim() || cleanPrompt;

  try {
    const { data: { session } } = await supabase.auth.getSession();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }

    const response = await fetch('/api/create-mode/generate-image', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt: cleanPrompt,
        aspectRatio,
        source: 'create',
        isComplex
      }),
      signal
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => null);
      const errMessage = errData?.error || errData?.message;

      if (response.status === 400) {
        const blockedError = new Error(errMessage || "A descrição fornecida contém termos que violam as diretrizes de conteúdo visual e bíblico.");
        (blockedError as any).isBlocked = true;
        throw blockedError;
      }

      if (response.status === 401 || response.status === 429) {
        throw new Error(errMessage || "A solicitação de imagem do Modo Criar foi recusada.");
      }

      throw new Error(errMessage || "Erro, tente novamente mais tarde");
    }

    const data = await response.json().catch(() => null);
    if (!data) {
      throw new Error("Não foi possível processar a resposta do servidor de imagens.");
    }

    const rawImage = data.base64Image || data.imageUrl;
    if (!rawImage) {
      throw new Error("O servidor do Modo Criar não retornou uma imagem válida.");
    }

    if (returnRawUrl) return rawImage;
    return `![${displayPrompt}](${rawImage})`;
  } catch (error: any) {
    const isAbort = error?.name === 'AbortError' || signal?.aborted || error?.message?.toLowerCase().includes('abort');
    if (isAbort) {
      const abortError = new Error("Geração interrompida.");
      abortError.name = "AbortError";
      throw abortError;
    }
    if (error?.isBlocked) {
      throw error;
    }
    throw new Error("Erro, tente novamente mais tarde");
  }
};
