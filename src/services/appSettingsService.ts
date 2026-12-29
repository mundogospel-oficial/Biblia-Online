import { useState, useEffect } from "react";

export const BIBLICAL_MAPS_KEY = "feature_biblical_maps_v2";
export const PRESENTATION_MODE_KEY = "feature_presentation_mode";

/**
 * Obtém o estado de ativação dos Mapas Bíblicos (Padrão: true / ligado de fábrica)
 */
export const getBiblicalMapsEnabled = (): boolean => {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return true;
  const val = localStorage.getItem(BIBLICAL_MAPS_KEY);
  return val !== "false"; // Padrão ligado de fábrica (true)
};

/**
 * Altera o estado dos Mapas Bíblicos
 */
export const setBiblicalMapsEnabled = (enabled: boolean): void => {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return;
  localStorage.setItem(BIBLICAL_MAPS_KEY, enabled ? "true" : "false");
  window.dispatchEvent(new CustomEvent("bible-settings-change", { detail: { key: BIBLICAL_MAPS_KEY, value: enabled } }));
};

/**
 * Obtém o estado do Modo Apresentação (Padrão: true / ligado de fábrica para todas as contas)
 */
export const getPresentationModeEnabled = (): boolean => {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return true;
  const val = localStorage.getItem(PRESENTATION_MODE_KEY);
  return val !== "false"; // Padrão ativada / ligada (true)
};

/**
 * Altera o estado do Modo Apresentação
 */
export const setPresentationModeEnabled = (enabled: boolean): void => {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return;
  localStorage.setItem(PRESENTATION_MODE_KEY, enabled ? "true" : "false");
  window.dispatchEvent(new CustomEvent("bible-settings-change", { detail: { key: PRESENTATION_MODE_KEY, value: enabled } }));
};

/**
 * Hook reativo para consumir e alterar configurações no app.
 */
export function useAppSettings() {
  const [biblicalMapsEnabled, setBiblicalMapsState] = useState<boolean>(getBiblicalMapsEnabled);
  const [presentationModeEnabled, setPresentationModeState] = useState<boolean>(getPresentationModeEnabled);

  useEffect(() => {
    const handleSettingsChange = () => {
      setBiblicalMapsState(getBiblicalMapsEnabled());
      setPresentationModeState(getPresentationModeEnabled());
    };

    window.addEventListener("bible-settings-change", handleSettingsChange);
    window.addEventListener("storage", handleSettingsChange);
    return () => {
      window.removeEventListener("bible-settings-change", handleSettingsChange);
      window.removeEventListener("storage", handleSettingsChange);
    };
  }, []);

  return {
    biblicalMapsEnabled,
    setBiblicalMapsEnabled,
    presentationModeEnabled,
    setPresentationModeEnabled,
  };
}
