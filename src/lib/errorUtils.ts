/**
 * Utilitário centralizado para higienizar e simplificar mensagens de erro.
 * Remove termos técnicos, códigos numéricos de erro e nomes de provedores/chaves,
 * exibindo apenas avisos limpos para o usuário final.
 */

export const GENERIC_AI_ERROR_MESSAGE = "Erro, tente novamente mais tarde";

export function formatFriendlyErrorMessage(
  error: unknown,
  fallbackMessage: string = GENERIC_AI_ERROR_MESSAGE
): string {
  if (!error) return fallbackMessage;

  let rawMessage = "";
  if (typeof error === "string") {
    rawMessage = error;
  } else if (error instanceof Error) {
    rawMessage = error.message || "";
  } else if (typeof error === "object" && error !== null) {
    const obj = error as Record<string, any>;
    rawMessage = obj.error || obj.message || obj.details || obj.hint || "";
  }

  const lowered = rawMessage.toLowerCase();

  // 1. Abort / Cancelamento intencional do usuário
  if (lowered.includes("abort") || lowered.includes("cancelado") || lowered.includes("interrompid")) {
    return "Operação interrompida.";
  }

  // 2. Moderação de Conteúdo e Diretrizes
  if (
    lowered.includes("improprio") ||
    lowered.includes("impróprio") ||
    lowered.includes("bloqueado") ||
    lowered.includes("inapropriad") ||
    lowered.includes("diretrizes") ||
    lowered.includes("conteúdo visual") ||
    lowered.includes("safety")
  ) {
    return "A descrição fornecida contém termos que não atendem às diretrizes de conteúdo visual.";
  }

  // 3. Limites de Cota diária do aplicativo
  if (
    lowered.includes("limite diário") ||
    lowered.includes("cota será renovada") ||
    lowered.includes("recarrega em") ||
    lowered.includes("atingiu o seu limite") ||
    lowered.includes("atingiu o limite")
  ) {
    return "Você atingiu o limite de uso diário. Sua cota será renovada em breve.";
  }

  // 4. Conexão de Rede e Offline
  if (
    lowered.includes("failed to fetch") ||
    lowered.includes("fetch failed") ||
    lowered.includes("networkerror") ||
    lowered.includes("sem conexão") ||
    lowered.includes("offline") ||
    lowered.includes("net::err") ||
    lowered.includes("econnrefused")
  ) {
    return "Erro de conexão. Verifique sua internet e tente novamente.";
  }

  // 5. Sessão e Autenticação
  if (
    lowered.includes("sessão expirada") ||
    lowered.includes("jwt") ||
    lowered.includes("refresh_token") ||
    lowered.includes("not authenticated") ||
    lowered.includes("não autenticado")
  ) {
    return "Sua sessão expirou. Por favor, faça login novamente.";
  }

  // 6. Qualquer menção a códigos de status, chaves, modelos, provedores ou termos técnicos -> fallback limpo
  const containsTechnicalJargon =
    /\b[1-5]\d{2}\b/.test(rawMessage) ||
    /http/i.test(rawMessage) ||
    /status/i.test(rawMessage) ||
    /\berror:/i.test(rawMessage) ||
    lowered.includes("unexpected token") ||
    lowered.includes("<!doctype") ||
    lowered.includes("is not valid json") ||
    lowered.includes("json.parse") ||
    lowered.includes("bad gateway") ||
    lowered.includes("internal server") ||
    lowered.includes("service unavailable") ||
    lowered.includes("cloudflare") ||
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
    lowered.includes("workers ai") ||
    lowered.includes("bolls.life") ||
    lowered.includes("pgrst") ||
    lowered.includes("postgrest") ||
    lowered.includes("typeerror") ||
    lowered.includes("syntaxerror") ||
    lowered.includes("api_key") ||
    lowered.includes("apikey") ||
    lowered.includes("api key") ||
    lowered.includes("chave") ||
    lowered.includes("modelo") ||
    lowered.includes("model") ||
    lowered.includes("token") ||
    lowered.includes("credit") ||
    lowered.includes("crédito") ||
    lowered.includes("balance") ||
    lowered.includes("saldo") ||
    lowered.includes("quota") ||
    lowered.includes("rate limit") ||
    lowered.includes("too many") ||
    lowered.includes("provider") ||
    lowered.includes("provedor") ||
    lowered.includes("endpoint") ||
    lowered.includes("proxy") ||
    lowered.includes("backend") ||
    lowered.includes("servidor") ||
    lowered.includes("unauthorized") ||
    lowered.includes("forbidden") ||
    lowered.includes("timeout") ||
    lowered.includes("timed out") ||
    lowered.includes("<html") ||
    lowered.includes("</html>") ||
    rawMessage.includes("{") ||
    rawMessage.includes("}") ||
    rawMessage.includes("<") ||
    rawMessage.length > 160;

  if (containsTechnicalJargon) {
    return fallbackMessage;
  }

  return fallbackMessage;
}
