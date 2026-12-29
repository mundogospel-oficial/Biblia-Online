import {
  fetchKeys,
  validateInstructionWithGemini,
  checkProhibitedInstructionLocally
} from "@/services/aiService";
import { checkAndIncrementUsage, refundUsage } from "@/services/usageService";
import { GENERIC_AI_ERROR_MESSAGE } from "@/lib/errorUtils";

export interface CustomSkill {
  id: string;
  name: string;
  command: string; // Ex: "exegese" (acionado digitando /exegese)
  description: string;
  instructions: string;
  category?: "exegese" | "homiletica" | "teologia" | "devocional" | "pastoral" | "geral";
  createdAt: string;
  updatedAt?: string;
  isPreset?: boolean;
}

// Sem habilidades prontas de fábrica (lista inicia limpa conforme solicitado)
export const PRESET_SKILLS: CustomSkill[] = [];

const getStorageKey = (userId?: string): string => {
  return `bible_ai_custom_skills_${userId || "guest"}`;
};

export const getStoredSkills = (userId?: string): CustomSkill[] => {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) {
      return [];
    }
    const parsed: CustomSkill[] = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    
    // Remove quaisquer habilidades antigas que eram presets
    const cleanList = parsed.filter(s => !s.isPreset && !s.id.startsWith("preset-"));
    if (cleanList.length !== parsed.length) {
      localStorage.setItem(getStorageKey(userId), JSON.stringify(cleanList));
    }
    return cleanList;
  } catch (err) {
    console.error("Erro ao carregar habilidades:", err);
    return [];
  }
};

export const saveSkill = (skill: CustomSkill, userId?: string): CustomSkill[] => {
  const current = getStoredSkills(userId);
  const cleanCommand = sanitizeCommand(skill.command);
  
  const skillToSave: CustomSkill = {
    ...skill,
    command: cleanCommand,
    updatedAt: new Date().toISOString()
  };

  const existingIndex = current.findIndex(s => s.id === skill.id || s.command === cleanCommand);
  let updated: CustomSkill[];

  if (existingIndex >= 0) {
    updated = [...current];
    updated[existingIndex] = skillToSave;
  } else {
    updated = [skillToSave, ...current];
  }

  localStorage.setItem(getStorageKey(userId), JSON.stringify(updated));
  return updated;
};

export const deleteSkill = (id: string, userId?: string): CustomSkill[] => {
  const current = getStoredSkills(userId);
  const updated = current.filter(s => s.id !== id);
  localStorage.setItem(getStorageKey(userId), JSON.stringify(updated));
  return updated;
};

export const sanitizeCommand = (cmd: string): string => {
  return cmd
    .toLowerCase()
    .replace(/^\/+/, "") // remove barra inicial se digitada
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove acentos
    .replace(/[^a-z0-9_-]/g, "") // apenas letras, números e hífens
    .trim();
};

export const findSkillByCommand = (cmd: string, skills: CustomSkill[]): CustomSkill | undefined => {
  const target = sanitizeCommand(cmd);
  if (!target) return undefined;
  return skills.find(s => sanitizeCommand(s.command) === target);
};

export const extractSkillFromText = (
  text: string,
  skills: CustomSkill[]
): { skill: CustomSkill; cleanText: string } | null => {
  const trimmed = text.trim();
  if (!trimmed.startsWith("/")) return null;

  // Encontra a primeira palavra iniciada com /
  const match = trimmed.match(/^\/([a-zA-Z0-9_-]+)(?:\s+(.*))?$/s);
  if (!match) return null;

  const candidateCmd = match[1];
  const remainingText = (match[2] || "").trim();

  // Se o comando for "criar" ou "nova", trata como comando de criação da IA
  if (candidateCmd.toLowerCase() === "criar" || candidateCmd.toLowerCase() === "habilidade") {
    return null;
  }

  const skill = findSkillByCommand(candidateCmd, skills);
  if (!skill) return null;

  return {
    skill,
    cleanText: remainingText
  };
};

/**
 * Extrai dados de uma habilidade criada pela IA na resposta do chat
 */
export const extractSkillGeneratedByAI = (text: string): {
  name: string;
  command: string;
  description: string;
  instructions: string;
} | null => {
  if (!text) return null;

  // 1. Tenta bloco JSON com marcação ```skill ou ```json
  const jsonMatch = text.match(/```(?:skill|json)?\s*(\{[\s\S]*?"(?:habilidade|command|instructions)"[\s\S]*?\})\s*```/i)
    || text.match(/(\{[\s\S]*?"(?:habilidade|command|instructions)"[\s\S]*?\})/i);

  if (jsonMatch) {
    try {
      const data = JSON.parse(jsonMatch[1]);
      const cmd = data.command || data.comando || data.atalho;
      const name = data.name || data.nome || data.titulo;
      const instructions = data.instructions || data.instrucoes || data.aprendizado || data.prompt;
      const description = data.description || data.descricao || `Habilidade /${cmd}`;

      if (cmd && name && instructions) {
        return {
          name: String(name).trim(),
          command: sanitizeCommand(String(cmd)),
          description: String(description).trim(),
          instructions: String(instructions).trim(),
        };
      }
    } catch {
      // Ignora erro de parse
    }
  }

  // 2. Tenta extrair formato estruturado por marcadores [HABILIDADE_CRIADA]
  const blockMatch = text.match(/\[HABILIDADE_CRIADA\]([\s\S]*?)\[\/HABILIDADE_CRIADA\]/i);
  if (blockMatch) {
    const content = blockMatch[1];
    const nameM = content.match(/Nome:\s*(.+)/i);
    const cmdM = content.match(/Comando:\s*\/?([a-zA-Z0-9_-]+)/i);
    const descM = content.match(/Descri[çc][ãa]o:\s*(.+)/i);
    const instM = content.match(/Instru[çc][õo]es:\s*([\s\S]+)/i);

    if (nameM && cmdM && instM) {
      return {
        name: nameM[1].trim(),
        command: sanitizeCommand(cmdM[1]),
        description: descM ? descM[1].trim() : `Habilidade /${cmdM[1]}`,
        instructions: instM[1].trim(),
      };
    }
  }

  return null;
};

/**
 * Criação de habilidades pela IA com verificação rigorosa de diretrizes
 * Utiliza modelos de IA: Groq Chave 2 -> OpenRouter -> Gemini
 * Consome cota dedicada de criação (5 por dia) SEM afetar o modo complexo.
 */
export const generateSkillWithAI = async (
  topic: string,
  userId?: string
): Promise<{ success: boolean; skill?: CustomSkill; reason?: string }> => {
  const cleanTopic = (topic || "").trim();
  if (!cleanTopic) {
    return { success: false, reason: "Informe o que você deseja que a IA aprenda a fazer." };
  }

  // 1. Verificação preliminar local de diretrizes
  const localCheck = checkProhibitedInstructionLocally(cleanTopic);
  if (localCheck && !localCheck.valid) {
    return {
      success: false,
      reason: localCheck.reason || "O tema solicitado viola as diretrizes éticas e bíblicas do aplicativo."
    };
  }

  // 2. Verificação profunda de diretrizes (Groq Chave 2, OpenRouter, Gemini)
  try {
    const directiveCheck = await validateInstructionWithGemini(cleanTopic);
    if (!directiveCheck.valid) {
      return {
        success: false,
        reason: directiveCheck.reason || "O tema solicitado não está em conformidade com as diretrizes do aplicativo."
      };
    }
  } catch (err) {
    console.warn("[generateSkillWithAI] Verificação online indisponível, prosseguindo com filtros de segurança:", err);
  }

  // 3. Cota exclusiva de criação de habilidades (5 por dia sem afetar a IA Complexa)
  try {
    const hasQuota = await checkAndIncrementUsage("complex", userId);
    if (!hasQuota) {
      return {
        success: false,
        reason: "Você atingiu o limite de mensagens da IA Complexa (5 a cada 12h). Tente novamente mais tarde."
      };
    }
  } catch (err) {
    console.warn("[generateSkillWithAI] Erro ao registrar cota de criação:", err);
  }

  // 4. Execução da geração da habilidade via proxy seguro no servidor (com fallback)
  try {
    let parsedResult: { name: string; command: string; description: string; instructions: string } | null = null;

    try {
      const backendResp = await fetch("/api/ai/generate-skill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: cleanTopic })
      });
      if (backendResp.ok) {
        const backendData = await backendResp.json();
        if (backendData?.success && backendData?.skill?.name && backendData?.skill?.command && backendData?.skill?.instructions) {
          parsedResult = backendData.skill;
        }
      }
    } catch (proxyErr) {
      console.debug("[generateSkillWithAI] Backend proxy fallback:", proxyErr);
    }

    const { groqKey2, openRouterKey, openRouterKey2, googleKey, googleKey2 } = await fetchKeys();

    const generationPrompt = `Você é o arquiteto teológico e pedagógico cristão do aplicativo "Mundo Gospel / Bíblia".
O usuário solicitou a criação de uma NOVA HABILIDADE para a IA baseada no tema: "${cleanTopic}".

DIRETRIZES INEGOCIÁVEIS:
1. FIDELIDADE BÍBLICA ABSOLUTA: Todo o conteúdo deve ser fundamentado nas Sagradas Escrituras, com reverência a Deus e amor à verdade.
2. NUNCA USE GÍRIAS: A linguagem deve ser pura, respeitosa, nobre e edificante (terminantemente proibido gírias ou mundanismos).
3. ESTRUTURA PROFUNDA: As instruções devem ensinar à IA o método exato de raciocínio, etapas de resposta e referências bíblicas.
4. ATALHO CURTO: O comando deve ser uma única palavra curta em letras minúsculas (sem espaços nem acentos, ex: exegese, oracao, esboço, hermeneutica).

Retorne EXCLUSIVAMENTE formato JSON válido com as seguintes chaves:
{
  "name": "Nome descritivo e nobre da habilidade",
  "command": "atalho_curto_sem_espacos",
  "description": "Resumo em 1 linha do propósito",
  "instructions": "Instruções completas e detalhadas de aprendizado que a IA deve obedecer fielmente..."
}`;

    // 4.1 Tenta Groq Chave 2 (Llama 3.3 70B / 3.1 8B)
    if (!parsedResult && groqKey2) {
      for (const m of ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"]) {
        try {
          const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${groqKey2}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: m,
              messages: [{ role: "user", content: generationPrompt }],
              temperature: 0.3,
              max_tokens: 800,
              response_format: { type: "json_object" }
            })
          });
          if (resp.ok) {
            const data = await resp.json();
            const text = data?.choices?.[0]?.message?.content;
            if (text) {
              const mJson = text.match(/\{[\s\S]*\}/);
              if (mJson) {
                const parsed = JSON.parse(mJson[0]);
                if (parsed.name && parsed.command && parsed.instructions) {
                  parsedResult = parsed;
                  break;
                }
              }
            }
          }
        } catch (e) {
          console.debug("[generateSkillWithAI] Groq fallback error:", e);
        }
      }
    }

    // 4.2 Tenta OpenRouter
    if (!parsedResult) {
      const orKeys = [openRouterKey, openRouterKey2].filter(Boolean) as string[];
      for (const key of orKeys) {
        for (const m of ["openrouter/free", "google/gemma-4-26b-a4b-it:free", "meta-llama/llama-3.3-70b-instruct"]) {
          try {
            const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
              method: "POST",
              headers: {
                "Authorization": `Bearer ${key}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                model: m,
                messages: [{ role: "user", content: generationPrompt }],
                temperature: 0.3,
                max_tokens: 800
              })
            });
            if (resp.ok) {
              const data = await resp.json();
              const text = data?.choices?.[0]?.message?.content;
              if (text) {
                const mJson = text.match(/\{[\s\S]*\}/);
                if (mJson) {
                  const parsed = JSON.parse(mJson[0]);
                  if (parsed.name && parsed.command && parsed.instructions) {
                    parsedResult = parsed;
                    break;
                  }
                }
              }
            }
          } catch (e) {
            console.debug("[generateSkillWithAI] OpenRouter fallback error:", e);
          }
        }
        if (parsedResult) break;
      }
    }

    // 4.3 Tenta Gemini
    if (!parsedResult) {
      const geminiKeys = [googleKey, googleKey2].filter(Boolean) as string[];
      for (const key of geminiKeys) {
        for (const model of ["gemini-helium", "gemini-4-hydrogen", "gemini-2.5-flash", "gemini-2.0-flash-lite", "gemini-flash-latest"]) {
          try {
            const isGemini4 = model === "gemini-helium" || model.startsWith("gemini-4-");
            const generationConfig: Record<string, any> = {
              maxOutputTokens: isGemini4 ? 1200 : 900,
              responseMimeType: "application/json"
            };
            if (isGemini4) {
              generationConfig.thinkingConfig = { thinkingLevel: "LOW" };
            } else {
              generationConfig.temperature = 0.3;
            }
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: generationPrompt }] }],
                generationConfig
              })
            });
            if (resp.ok) {
              const data = await resp.json();
              const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
              if (text) {
                const mJson = text.match(/\{[\s\S]*\}/);
                if (mJson) {
                  const parsed = JSON.parse(mJson[0]);
                  if (parsed.name && parsed.command && parsed.instructions) {
                    parsedResult = parsed;
                    break;
                  }
                }
              }
            }
          } catch (e) {
            console.debug("[generateSkillWithAI] Gemini fallback error:", e);
          }
        }
        if (parsedResult) break;
      }
    }

    if (!parsedResult) {
      // Reembolsa cota se falhou na geração dos modelos
      await refundUsage("complex");
      return {
        success: false,
        reason: GENERIC_AI_ERROR_MESSAGE
      };
    }

    // 5. Validação final de conformidade das instruções geradas
    const instCheck = await validateInstructionWithGemini(parsedResult.instructions);
    if (!instCheck.valid) {
      await refundUsage("complex");
      return {
        success: false,
        reason: "As instruções geradas violaram as diretrizes bíblicas do app e foram bloqueadas com segurança."
      };
    }

    const createdSkill: CustomSkill = {
      id: `skill-${Date.now()}`,
      name: parsedResult.name.trim(),
      command: sanitizeCommand(parsedResult.command),
      description: parsedResult.description?.trim() || `Habilidade /${sanitizeCommand(parsedResult.command)}`,
      instructions: parsedResult.instructions.trim(),
      createdAt: new Date().toISOString()
    };

    return {
      success: true,
      skill: createdSkill
    };
  } catch {
    await refundUsage("complex");
    return {
      success: false,
      reason: GENERIC_AI_ERROR_MESSAGE
    };
  }
};
