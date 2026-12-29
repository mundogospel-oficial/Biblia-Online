import * as React from "react";

import type { ToastActionElement, ToastProps } from "@/components/ui/toast";
import { isFocusModeActive } from "@/services/focusModeService";
import { translateToastToEnglish } from "@/lib/toastTranslations";

const TOAST_LIMIT = 1;
const TOAST_REMOVE_DELAY = 5000;
const TOAST_AUTO_DISMISS_DELAY = 5000;

type ToasterToast = ToastProps & {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: ToastActionElement;
  important?: boolean;
};

const actionTypes = {
  ADD_TOAST: "ADD_TOAST",
  UPDATE_TOAST: "UPDATE_TOAST",
  DISMISS_TOAST: "DISMISS_TOAST",
  REMOVE_TOAST: "REMOVE_TOAST",
} as const;

let count = 0;

function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER;
  return count.toString();
}

type ActionType = typeof actionTypes;

type Action =
  | {
      type: ActionType["ADD_TOAST"];
      toast: ToasterToast;
    }
  | {
      type: ActionType["UPDATE_TOAST"];
      toast: Partial<ToasterToast>;
    }
  | {
      type: ActionType["DISMISS_TOAST"];
      toastId?: ToasterToast["id"];
    }
  | {
      type: ActionType["REMOVE_TOAST"];
      toastId?: ToasterToast["id"];
    };

interface State {
  toasts: ToasterToast[];
}

const toastTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

const addToRemoveQueue = (toastId: string) => {
  if (toastTimeouts.has(toastId)) {
    return;
  }

  const timeout = setTimeout(() => {
    toastTimeouts.delete(toastId);
    dispatch({
      type: "REMOVE_TOAST",
      toastId: toastId,
    });
  }, TOAST_REMOVE_DELAY);

  toastTimeouts.set(toastId, timeout);
};

export const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case "ADD_TOAST":
      return {
        ...state,
        toasts: [action.toast, ...state.toasts].slice(0, TOAST_LIMIT),
      };

    case "UPDATE_TOAST":
      return {
        ...state,
        toasts: state.toasts.map((t) => (t.id === action.toast.id ? { ...t, ...action.toast } : t)),
      };

    case "DISMISS_TOAST": {
      const { toastId } = action;

      // ! Side effects ! - This could be extracted into a dismissToast() action,
      // but I'll keep it here for simplicity
      if (toastId) {
        addToRemoveQueue(toastId);
      } else {
        state.toasts.forEach((toast) => {
          addToRemoveQueue(toast.id);
        });
      }

      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === toastId || toastId === undefined
            ? {
                ...t,
                open: false,
              }
            : t,
        ),
      };
    }
    case "REMOVE_TOAST":
      if (action.toastId === undefined) {
        return {
          ...state,
          toasts: [],
        };
      }
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.toastId),
      };
  }
};

const listeners: Array<(state: State) => void> = [];

let memoryState: State = { toasts: [] };

function dispatch(action: Action) {
  memoryState = reducer(memoryState, action);
  listeners.forEach((listener) => {
    listener(memoryState);
  });
}

// Quando o Modo Foco é ativado, dispensa imediatamente qualquer toast não-essencial já visível na tela
if (typeof window !== "undefined") {
  window.addEventListener("bible-focus-mode-change", () => {
    if (isFocusModeActive()) {
      memoryState.toasts.forEach((t) => {
        const isImportant = t.important === true || t.variant === "destructive";
        if (!isImportant) {
          dispatch({ type: "DISMISS_TOAST", toastId: t.id });
        }
      });
    }
  });
}

type Toast = Omit<ToasterToast, "id">;

function cleanToastText(text?: React.ReactNode, isEn: boolean = false): React.ReactNode {
  if (typeof text !== "string") return text;
  
  let str = text.trim();
  const lowered = str.toLowerCase();

  // Sanitiza menções diretas a termos de infraestrutura interna (ex: Supabase, Firebase, Postgres, PGRST, etc.)
  if (lowered.includes("supabase") || lowered.includes("firebase") || lowered.includes("postgres") || lowered.includes("pgrst")) {
    str = str.replace(/\s*no supabase\s*/gi, " ")
             .replace(/\s*do supabase\s*/gi, " ")
             .replace(/\s*no firebase\s*/gi, " ")
             .replace(/\s*do firebase\s*/gi, " ")
             .replace(/\s*supabase\s*/gi, " ")
             .replace(/\s*firebase\s*/gi, " ")
             .replace(/\s*pgrst\w*/gi, " ")
             .replace(/\s+/g, " ")
             .trim();
    if (!str || str.length < 3) {
      return isEn ? "Operation completed successfully." : "Operação concluída com sucesso.";
    }
  }

  // Se contiver códigos de erro técnicos, números de erro, chaves, modelos ou status HTTP 4xx/5xx
  if (
    /\b[4-5]\d{2}\b/.test(str) ||
    /code:\s*\d+/i.test(str) ||
    lowered.includes("key_error") ||
    lowered.includes("openrouter") ||
    lowered.includes("groq") ||
    lowered.includes("gemini") ||
    lowered.includes("google ai") ||
    lowered.includes("openai") ||
    lowered.includes("llama") ||
    lowered.includes("qwen") ||
    lowered.includes("gemma") ||
    lowered.includes("deepseek") ||
    lowered.includes("nemotron") ||
    lowered.includes("api_key") ||
    lowered.includes("apikey") ||
    lowered.includes("api key") ||
    lowered.includes("status code") ||
    lowered.includes("status http") ||
    lowered.includes("unauthorized") ||
    lowered.includes("failed to fetch") ||
    lowered.includes("jwt") ||
    lowered.includes("bad request") ||
    lowered.includes("bad gateway") ||
    lowered.includes("service unavailable") ||
    lowered.includes("internal server error")
  ) {
    if (lowered.includes("401") || lowered.includes("unauthorized") || lowered.includes("jwt")) {
      return isEn ? "Session expired. Please sign in again." : "Sessão expirada. Entre novamente.";
    }
    return isEn ? "Error, please try again later." : "Erro, tente novamente mais tarde";
  }

  str = str.replace(/^(erro|error|key_error|exception):\s*/i, "");
  return str;
}

function toast({ ...props }: Toast) {
  // Quando o Modo Foco está ativo, silencia toasts normais não essenciais para focar na Palavra
  if (isFocusModeActive()) {
    const isImportant = props.important === true || props.variant === "destructive";
    if (!isImportant) {
      return {
        id: "suppressed-by-focus-mode",
        dismiss: () => {},
        update: () => {},
      };
    }
  }

  const id = genId();

  const lang = typeof window !== "undefined" ? localStorage.getItem("app-language") || "pt" : "pt";
  const isEn = lang === "en";

  let title = props.title;
  let description = props.description;
  const genericMsg = isEn ? "Error, please try again later." : "Erro, tente novamente mais tarde";

  const hasTechnicalAITerms = (val: string) => {
    const l = val.toLowerCase();
    return (
      /\b[4-5]\d{2}\b/.test(val) ||
      l.includes("key_error") ||
      l.includes("openrouter") ||
      l.includes("groq") ||
      l.includes("gemini") ||
      l.includes("api_key") ||
      l.includes("apikey") ||
      l.includes("status http")
    );
  };

  if (typeof title === "string") {
    if (hasTechnicalAITerms(title)) {
      title = genericMsg;
      description = undefined;
    } else {
      title = cleanToastText(title, isEn);
      if (isEn && typeof title === "string") {
        title = translateToastToEnglish(title);
      }
    }
  }

  if (typeof description === "string" && title !== genericMsg) {
    if (hasTechnicalAITerms(description)) {
      title = genericMsg;
      description = undefined;
    } else {
      description = cleanToastText(description, isEn);
      if (isEn && typeof description === "string") {
        description = translateToastToEnglish(description);
      }
    }
  }

  const sanitizedProps = {
    ...props,
    title,
    description,
  };

  const update = (props: ToasterToast) =>
    dispatch({
      type: "UPDATE_TOAST",
      toast: { ...props, id },
    });
  const dismiss = () => dispatch({ type: "DISMISS_TOAST", toastId: id });

  dispatch({
    type: "ADD_TOAST",
    toast: {
      ...sanitizedProps,
      id,
      open: true,
      onOpenChange: (open) => {
        if (!open) dismiss();
      },
    },
  });

  setTimeout(() => {
    dismiss();
  }, TOAST_AUTO_DISMISS_DELAY);

  return {
    id: id,
    dismiss,
    update,
  };
}

function useToast() {
  const [state, setState] = React.useState<State>(memoryState);

  React.useEffect(() => {
    listeners.push(setState);
    return () => {
      const index = listeners.indexOf(setState);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    };
  }, [state]);

  return {
    ...state,
    toast,
    dismiss: (toastId?: string) => dispatch({ type: "DISMISS_TOAST", toastId }),
  };
}

export { useToast, toast };
