/**
 * Utilitário de persistência robusta em IndexedDB para conversas e imagens de IA.
 * Garante que imagens base64 e dados completos nunca sejam truncados ou perdidos por limites de cota do localStorage.
 */

const DB_NAME = "ia_biblica_local_db";
const DB_VERSION = 1;
const CONV_STORE = "conversations";
const IMAGE_STORE = "images";

let dbPromise: Promise<IDBDatabase> | null = null;

function getDB(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.reject(new Error("IndexedDB não suportado no ambiente atual."));
  }

  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(CONV_STORE)) {
          db.createObjectStore(CONV_STORE, { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains(IMAGE_STORE)) {
          db.createObjectStore(IMAGE_STORE, { keyPath: "id" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        reject(request.error);
      };
    });
  }

  return dbPromise;
}

export async function saveConversationsToIDB(key: string, data: any[]): Promise<void> {
  try {
    const db = await getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CONV_STORE, "readwrite");
      const store = tx.objectStore(CONV_STORE);
      store.put({ key, data, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.debug("[IndexedDB] Falha ao salvar conversas:", err);
  }
}

export async function getConversationsFromIDB(key: string): Promise<any[] | null> {
  try {
    const db = await getDB();
    return await new Promise<any[] | null>((resolve, reject) => {
      const tx = db.transaction(CONV_STORE, "readonly");
      const store = tx.objectStore(CONV_STORE);
      const request = store.get(key);
      request.onsuccess = () => {
        if (request.result && Array.isArray(request.result.data)) {
          resolve(request.result.data);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.debug("[IndexedDB] Falha ao ler conversas:", err);
    return null;
  }
}

export async function saveImageToIDB(
  id: string,
  base64OrUrl: string,
  prompt?: string,
  timestamp?: number,
  userSub?: string | null,
  conversationId?: string | null
): Promise<void> {
  if (!id || !base64OrUrl) return;
  const owner = userSub || "guest";
  try {
    const db = await getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE, "readwrite");
      const store = tx.objectStore(IMAGE_STORE);
      store.put({
        id,
        data: base64OrUrl,
        prompt: prompt || "",
        timestamp: timestamp || Date.now(),
        userSub: owner,
        conversationId: conversationId || ""
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.debug("[IndexedDB] Falha ao salvar imagem:", err);
  }
}

export async function getImageFromIDB(id: string): Promise<string | null> {
  if (!id) return null;
  try {
    const db = await getDB();
    return await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE, "readonly");
      const store = tx.objectStore(IMAGE_STORE);
      const request = store.get(id);
      request.onsuccess = () => {
        if (request.result && request.result.data) {
          resolve(request.result.data);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.debug("[IndexedDB] Falha ao recuperar imagem:", err);
    return null;
  }
}

export async function getAllImagesFromIDB(
  userSub?: string | null
): Promise<Array<{ id: string; data: string; prompt: string; timestamp: number; userSub?: string; conversationId?: string }>> {
  try {
    const db = await getDB();
    const targetUser = userSub || "guest";
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE, "readonly");
      const store = tx.objectStore(IMAGE_STORE);
      const request = store.getAll();
      request.onsuccess = () => {
        if (Array.isArray(request.result)) {
          const filtered = request.result.filter((item: any) => {
            const itemUser = item.userSub || "guest";
            return itemUser === targetUser;
          });
          resolve(filtered);
        } else {
          resolve([]);
        }
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.debug("[IndexedDB] Falha ao listar todas as imagens:", err);
    return [];
  }
}

export async function deleteImagesForConversationFromIDB(
  conversationId: string,
  userSub?: string | null
): Promise<void> {
  if (!conversationId) return;
  try {
    const db = await getDB();
    const targetUser = userSub || "guest";
    const all = await getAllImagesFromIDB(targetUser);
    const toDelete = all.filter(
      img => img.conversationId === conversationId || img.id.startsWith(`${conversationId}_`)
    );
    if (toDelete.length === 0) return;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE, "readwrite");
      const store = tx.objectStore(IMAGE_STORE);
      toDelete.forEach(img => {
        store.delete(img.id);
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.debug("[IndexedDB] Erro ao deletar imagens da conversa:", err);
  }
}

export async function deleteImagesByDataFromIDB(
  imageData: string,
  userSub?: string | null
): Promise<void> {
  if (!imageData) return;
  try {
    const db = await getDB();
    const targetUser = userSub || "guest";
    const all = await getAllImagesFromIDB(targetUser);
    const toDelete = all.filter(img => img.data === imageData);
    if (toDelete.length === 0) return;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE, "readwrite");
      const store = tx.objectStore(IMAGE_STORE);
      toDelete.forEach(img => {
        store.delete(img.id);
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.debug("[IndexedDB] Erro ao deletar imagem da biblioteca:", err);
  }
}

export async function clearImagesFromIDBForUser(userSub?: string | null): Promise<void> {
  try {
    const targetUser = userSub || "guest";
    const db = await getDB();
    const all = await getAllImagesFromIDB(targetUser);
    if (all.length === 0) return;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE, "readwrite");
      const store = tx.objectStore(IMAGE_STORE);
      all.forEach(img => {
        store.delete(img.id);
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.debug("[IndexedDB] Erro ao limpar todas as imagens do usuário:", err);
  }
}

/**
 * Política de Retenção:
 * - Mantém no máximo 20 imagens geradas por usuário, removendo as mais antigas para abrir espaço às novas.
 */
export const MAX_STORED_IMAGES = 20;

export async function pruneOldImagesFromIDB(userSub?: string | null): Promise<void> {
  try {
    const all = await getAllImagesFromIDB(userSub);
    if (all.length <= MAX_STORED_IMAGES) {
      return;
    }

    const sorted = [...all].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    const toDelete = sorted.slice(MAX_STORED_IMAGES);

    if (toDelete.length === 0) return;

    const db = await getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IMAGE_STORE, "readwrite");
      const store = tx.objectStore(IMAGE_STORE);
      toDelete.forEach(img => {
        store.delete(img.id);
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.debug("[IndexedDB] Erro ao aplicar retenção de imagens antigas:", err);
  }
}
