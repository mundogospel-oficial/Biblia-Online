import { syncKeyToSupabase } from './userSyncService';
import { supabase } from '@/integrations/supabase/client';
import {
  saveConversationsToIDB,
  getConversationsFromIDB,
  saveImageToIDB,
  deleteImagesForConversationFromIDB,
  pruneOldImagesFromIDB
} from '@/lib/imageStorageDB';

async function getAuthHeader(): Promise<Record<string, string>> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      return { Authorization: `Bearer ${session.access_token}` };
    }
  } catch {}
  return {};
}

export interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  image?: string;
  mediaDeleted?: boolean;
  feedback?: "like" | "dislike";
  timestamp?: number;
}

export interface ChatConversation {
  id: string;
  title: string;
  messages: ChatMsg[];
  timestamp: number;
  engine?: "simples" | "complexo";
  mode?: string | null;
}

const GUEST_KEY = "ia-biblica-conversations_guest";

export const getConversationStorageKey = (userSub?: string | null): string => {
  return userSub ? `ia-biblica-conversations_${userSub}` : GUEST_KEY;
};

export const MAX_CONVERSATIONS = 50;
export const MAX_GENERATED_IMAGES = 20;

const hasValidMessageImage = (m: ChatMsg): boolean =>
  Boolean(m.image && typeof m.image === "string" && m.image.length > 10);

/**
 * Aplica a política de retenção:
 * - No máximo 20 imagens geradas no total: ao ultrapassar 20, remove o chat mais antigo que contém imagem(ns) para liberar espaço.
 * - No máximo 50 chats no total: ao ultrapassar 50, exclui os chats mais antigos (os últimos da lista).
 */
export function applyImageHistoryRetention(convs: ChatConversation[]): ChatConversation[] {
  const sorted = [...convs].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  let totalImages = 0;
  const keptWithinImageLimit: ChatConversation[] = [];

  for (const conv of sorted) {
    const msgs = conv.messages || [];
    const convImages = msgs.filter(hasValidMessageImage).length;

    if (convImages === 0) {
      keptWithinImageLimit.push(conv);
      continue;
    }

    if (totalImages + convImages <= MAX_GENERATED_IMAGES) {
      keptWithinImageLimit.push(conv);
      totalImages += convImages;
    } else if (totalImages === 0 && convImages > MAX_GENERATED_IMAGES) {
      // Caso extremo: uma única conversa mais recente tem > 20 imagens; preserva apenas as 20 últimas imagens dela
      let seenNewestImages = 0;
      const trimmedMsgsReverse: ChatMsg[] = [];
      for (let i = msgs.length - 1; i >= 0; i--) {
        const m = msgs[i];
        if (hasValidMessageImage(m)) {
          if (seenNewestImages < MAX_GENERATED_IMAGES) {
            trimmedMsgsReverse.push(m);
            seenNewestImages++;
          }
        } else {
          trimmedMsgsReverse.push(m);
        }
      }
      keptWithinImageLimit.push({
        ...conv,
        messages: trimmedMsgsReverse.reverse(),
      });
      totalImages = MAX_GENERATED_IMAGES;
    }
    // Caso contrário (totalImages + convImages > 20), remove este chat de imagem antigo
  }

  // Máximo de 50 chats no total (exclui os últimos/mais antigos)
  return keptWithinImageLimit.slice(0, MAX_CONVERSATIONS);
}

/**
 * Salva com tolerância total a falhas de cota no localStorage e persistência integral no IndexedDB
 */
export function safeSaveToLocalStorage(key: string, convs: ChatConversation[], userSubArg?: string | null): void {
  if (typeof window === "undefined") return;

  const effectiveUserSub = userSubArg || (key.includes("ia-biblica-conversations_") ? key.split("ia-biblica-conversations_")[1] : "guest");

  // 1. Aplica regra de retenção (máximo 50 chats e 20 imagens geradas)
  const cleanedConvs = applyImageHistoryRetention(convs);

  // Remove do IndexedDB as imagens pertencentes aos chats que foram excluídos pela retenção
  const keptIds = new Set(cleanedConvs.map(c => c.id));
  convs.forEach(c => {
    if (c.id && !keptIds.has(c.id)) {
      deleteImagesForConversationFromIDB(c.id, effectiveUserSub).catch(() => {});
    }
  });

  // 2. Salva cada imagem gerada individualmente no store de imagens do IndexedDB para garantia extra
  cleanedConvs.forEach(c => {
    c.messages?.forEach((m, idx) => {
      if (hasValidMessageImage(m) && m.image) {
        const imageId = `${c.id}_msg_${idx}`;
        saveImageToIDB(imageId, m.image, m.content || c.title, m.timestamp || c.timestamp, effectiveUserSub, c.id).catch(() => {});
      }
    });
  });

  // 3. Salva sempre no IndexedDB com todas as imagens intactas (capacidade de GBs)
  saveConversationsToIDB(key, cleanedConvs).catch(() => {});
  pruneOldImagesFromIDB(effectiveUserSub).catch(() => {});

  // 4. Salva no LocalStorage de forma resiliente
  try {
    localStorage.setItem(key, JSON.stringify(cleanedConvs));
  } catch (err) {
    console.warn("[ChatHistory] Cota do localStorage excedida. Salvando versão resumida no LocalStorage e mantendo íntegro no IndexedDB...", err);
    try {
      // Cria versão otimizada para o LocalStorage sem jamais afetar o IndexedDB
      const optimized = cleanedConvs.map((c, idx) => {
        // Mantém as imagens das conversas mais recentes no LocalStorage
        if (idx < 8) return c;
        return {
          ...c,
          messages: c.messages.map(m => {
            if (m.image && m.image.startsWith("data:image") && m.image.length > 20000) {
              return { ...m, image: undefined, content: m.content || "" };
            }
            return m;
          })
        };
      });
      localStorage.setItem(key, JSON.stringify(optimized));
    } catch (err2) {
      console.warn("[ChatHistory] LocalStorage ainda lotado, dados garantidos no IndexedDB:", err2);
    }
  }
}

/**
 * Lê do LocalStorage com recuperação de integridade
 */
export function loadFromLocalStorage(key: string): ChatConversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((c: ChatConversation) => ({
          ...c,
          messages: (c.messages || []).map((m: ChatMsg) => {
            if (m.image && m.image.includes("[imagem-salva-no-servidor]")) {
              return { ...m, image: undefined };
            }
            return m;
          })
        }));
      }
    }
  } catch (err) {
    console.warn("[ChatHistory] Erro ao ler do localStorage:", err);
  }
  return [];
}

/**
 * Carrega histórico mesclando IndexedDB (dados locais completos com imagens) e LocalStorage
 */
export async function loadFullConversations(key: string): Promise<ChatConversation[]> {
  const fromIDB = await getConversationsFromIDB(key);
  const fromLocal = loadFromLocalStorage(key);

  if (fromIDB && fromIDB.length > 0) {
    // Dá prioridade total aos dados e imagens do IndexedDB
    return mergeChatConversations(fromIDB, fromLocal);
  }
  return applyImageHistoryRetention(fromLocal);
}

/**
 * Salva o histórico completo no servidor (e sincroniza com Supabase se disponível)
 */
export async function saveHistoryToServer(
  userId: string | undefined | null,
  conversations: ChatConversation[]
): Promise<boolean> {
  const safeId = userId || "guest";

  try {
    const authHeaders = await getAuthHeader();
    const response = await fetch("/api/chat/history", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": safeId,
        ...authHeaders,
      },
      body: JSON.stringify({
        userId: safeId,
        conversations,
      }),
    });

    if (!response.ok) {
      console.warn("[ChatHistory] Servidor retornou erro ao salvar histórico:", response.status);
      return false;
    }

    return true;
  } catch (netErr) {
    console.warn("[ChatHistory] Falha de conexão ao salvar histórico no servidor (mantido local):", netErr);
    return false;
  }
}

/**
 * Busca histórico do servidor
 */
export async function fetchHistoryFromServer(
  userId: string | undefined | null
): Promise<ChatConversation[]> {
  const safeId = userId || "guest";

  try {
    const authHeaders = await getAuthHeader();
    const response = await fetch(`/api/chat/history?userId=${encodeURIComponent(safeId)}`, {
      method: "GET",
      headers: {
        "x-user-id": safeId,
        ...authHeaders,
      },
    });

    if (response.ok) {
      const data = await response.json();
      if (data && Array.isArray(data.conversations)) {
        return data.conversations;
      }
    }
  } catch (err) {
    console.warn("[ChatHistory] Não foi possível carregar do servidor:", err);
  }
  return [];
}

/**
 * Deleta conversa no servidor
 */
export async function deleteConversationOnServer(
  userId: string | undefined | null,
  conversationId: string
): Promise<void> {
  const safeId = userId || "guest";
  try {
    const authHeaders = await getAuthHeader();
    await fetch(`/api/chat/history?userId=${encodeURIComponent(safeId)}&conversationId=${encodeURIComponent(conversationId)}`, {
      method: "DELETE",
      headers: {
        ...authHeaders,
      },
    });
  } catch (err) {
    console.warn("[ChatHistory] Erro ao deletar no servidor:", err);
  }
}

/**
 * Limpa todo o histórico no servidor
 */
export async function clearAllHistoryOnServer(
  userId: string | undefined | null
): Promise<void> {
  const safeId = userId || "guest";
  try {
    const authHeaders = await getAuthHeader();
    await fetch(`/api/chat/history?userId=${encodeURIComponent(safeId)}`, {
      method: "DELETE",
      headers: {
        ...authHeaders,
      },
    });
  } catch (err) {
    console.warn("[ChatHistory] Erro ao limpar histórico no servidor:", err);
  }
}

/**
 * Mescla conversas locais com as do servidor de forma inteligente
 */
export function mergeChatConversations(
  localList: ChatConversation[],
  serverList: ChatConversation[]
): ChatConversation[] {
  const map = new Map<string, ChatConversation>();

  // 1. Carrega as do servidor
  serverList.forEach((c) => {
    if (c && c.id) {
      map.set(c.id, c);
    }
  });

  // 2. Mescla as locais: se a local tiver mensagens, mescla preservando imagens de ambas as fontes
  localList.forEach((c) => {
    if (!c || !c.id) return;
    const existing = map.get(c.id);
    if (!existing) {
      map.set(c.id, c);
    } else {
      // Mescla mensagens preservando imagens que existam em qualquer uma das fontes
      const existingMsgs = existing.messages || [];
      const localMsgs = c.messages || [];
      const maxLen = Math.max(existingMsgs.length, localMsgs.length);
      const mergedMsgs: ChatMsg[] = [];

      for (let i = 0; i < maxLen; i++) {
        const exMsg = existingMsgs[i];
        const locMsg = localMsgs[i];
        if (exMsg && locMsg) {
          const isMediaDeleted = Boolean(locMsg.mediaDeleted || exMsg.mediaDeleted);
          mergedMsgs.push({
            ...exMsg,
            ...locMsg,
            mediaDeleted: isMediaDeleted || undefined,
            // Se a mídia foi excluída da biblioteca, não restaura a imagem antiga
            image: isMediaDeleted ? undefined : (locMsg.image || exMsg.image),
            content: locMsg.content || exMsg.content || "",
          });
        } else if (locMsg) {
          mergedMsgs.push(locMsg);
        } else if (exMsg) {
          mergedMsgs.push(exMsg);
        }
      }

      map.set(c.id, {
        ...existing,
        ...c,
        messages: mergedMsgs,
        timestamp: Math.max(c.timestamp || 0, existing.timestamp || 0),
      });
    }
  });

  // Ordena pelas mais recentes no topo e aplica limite de 50 chats e 20 imagens geradas
  const merged = Array.from(map.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  return applyImageHistoryRetention(merged);
}
