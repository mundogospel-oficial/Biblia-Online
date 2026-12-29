import { subscribeNativePush, syncPushPreferences, unsubscribeNativePush } from "./pushService";

/**
 * Camada de compatibilidade legada — todas as notificações agora usam Web Push nativo (VAPID + Supabase).
 */
export class OneSignalService {
  private static instance: OneSignalService | null = null;

  public static getInstance(): OneSignalService {
    if (!OneSignalService.instance) {
      OneSignalService.instance = new OneSignalService();
    }
    return OneSignalService.instance;
  }

  public async initialize(_appId: string): Promise<void> {
    // Desativado: substituído por Web Push nativo (/sw.js + VAPID)
  }

  public async setFocusModeSilenced(silenced: boolean): Promise<void> {
    await syncPushPreferences({
      focusUntil: silenced ? Date.now() + 60 * 60 * 1000 : 0,
    });
  }

  public async login(_externalId: string): Promise<void> {
    await syncPushPreferences({ touchLastSeen: true });
  }

  public async logout(): Promise<void> {
    await unsubscribeNativePush();
  }

  public async requestPermission(): Promise<void> {
    await subscribeNativePush({ requestPermission: true });
  }

  public isSubscribed(): boolean {
    if (typeof window === "undefined") return false;
    return Boolean(localStorage.getItem("biblia_native_push_endpoint"));
  }
}

export const oneSignalService = OneSignalService.getInstance();
