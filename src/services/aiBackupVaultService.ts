import { supabase } from "@/integrations/supabase/client";

export const VAULT_BACKUP_EXTENSION = ".biblia-vault";
const MAX_VAULT_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
const MIN_VAULT_FILE_BYTES = 142;

// 8-byte opaque binary signature (used strictly for fast client-side file rejection;
// all cryptographic keys and decryption exist exclusively on the server).
const OPAQUE_MAGIC = new Uint8Array([
  0x89, 0xb7, 0x4e, 0xd2, 0x1f, 0x9a, 0x63, 0x06,
]);

export interface VaultDecryptResponse {
  valid: boolean;
  data?: any;
  error?: string;
}

async function getAccessToken(): Promise<string | null> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token || null;
  } catch {
    return null;
  }
}

function hasValidBinaryMagic(bytes: Uint8Array): boolean {
  if (bytes.byteLength < MIN_VAULT_FILE_BYTES) return false;
  for (let i = 0; i < OPAQUE_MAGIC.length; i++) {
    if (bytes[i] !== OPAQUE_MAGIC[i]) return false;
  }
  return true;
}

/**
 * Sends the IA Bíblica export payload to the server and receives a 100% opaque
 * raw binary encrypted `.biblia-vault` Blob (zero JSON, zero Base64, zero plaintext).
 */
export async function exportEncryptedAiBackup(
  payload: Record<string, unknown>,
  isEn = false
): Promise<Blob> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error(
      isEn
        ? "Sign in to your account to export encrypted Biblical AI data."
        : "Faça login na sua conta para exportar os dados criptografados da IA Bíblica."
    );
  }

  const response = await fetch("/api/ai-backup/encrypt", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ payload }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body?.error ||
        (isEn
          ? "Could not encrypt Biblical AI data."
          : "Não foi possível criptografar os dados da IA Bíblica.")
    );
  }

  const arrayBuffer = await response.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  if (!hasValidBinaryMagic(bytes)) {
    throw new Error(
      isEn
        ? "Unexpected encrypted file format returned by server."
        : "Formato de arquivo criptografado inválido retornado pelo servidor."
    );
  }

  return new Blob([arrayBuffer], {
    type: "application/octet-stream",
  });
}

/**
 * Reads an opaque binary `.biblia-vault` file and streams the raw bytes directly
 * to the authenticated server endpoint for decryption into the target account.
 */
export async function decryptEncryptedAiBackupFile(
  file: File,
  onProgress?: (percent: number) => void,
  isEn = false
): Promise<VaultDecryptResponse> {
  try {
    if (!file) {
      return {
        valid: false,
        error: isEn ? "No file selected." : "Nenhum arquivo selecionado.",
      };
    }

    if (file.size > MAX_VAULT_FILE_BYTES) {
      return {
        valid: false,
        error: isEn
          ? "The selected encrypted file exceeds the 50 MB limit."
          : "O arquivo criptografado excede o limite máximo de 50 MB.",
      };
    }

    const token = await getAccessToken();
    if (!token) {
      return {
        valid: false,
        error: isEn
          ? "Sign in to the destination account to decrypt and import this file."
          : "Faça login na conta de destino para descriptografar e carregar este arquivo.",
      };
    }

    onProgress?.(20);

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    onProgress?.(45);

    if (!hasValidBinaryMagic(bytes)) {
      return {
        valid: false,
        error: isEn
          ? "This file is not a valid encrypted Biblical AI backup."
          : "Este arquivo não é um backup criptografado válido da IA Bíblica.",
      };
    }

    onProgress?.(65);

    const response = await fetch("/api/ai-backup/decrypt", {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        Authorization: `Bearer ${token}`,
      },
      body: arrayBuffer,
    });

    onProgress?.(90);

    const body = await response.json().catch(() => ({}));
    if (!response.ok || !body?.data) {
      return {
        valid: false,
        error:
          body?.error ||
          (isEn
            ? "Could not decrypt this encrypted file."
            : "Não foi possível descriptografar este arquivo."),
      };
    }

    onProgress?.(98);

    return {
      valid: true,
      data: body.data,
    };
  } catch {
    return {
      valid: false,
      error: isEn
        ? "Error decrypting the file. Please try again."
        : "Erro ao descriptografar o arquivo. Tente novamente.",
    };
  }
}
