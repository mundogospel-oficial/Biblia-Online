import { describe, it, expect } from "vitest";
import {
  ALLOWED_SITE_BIBLE_VERSIONS,
  buildDisallowedVersionResponse,
  detectDisallowedBibleVersionRequest,
  detectRequestedAllowedVersions,
  extractBibleReferencesFromPrompt,
} from "@/utils/bibleVersionGuard";
import { askBibleAI } from "@/services/aiService";

describe("bibleVersionGuard — restrição exclusiva às versões disponíveis no site", () => {
  it("contém exatamente as 5 versões oficiais disponíveis no site", () => {
    expect(ALLOWED_SITE_BIBLE_VERSIONS.map((v) => v.id)).toEqual([
      "almeida",
      "blivre",
      "kjv",
      "web",
      "bbe",
    ]);
  });

  it("bloqueia pedidos que mencionam versões bíblicas indisponíveis no site", () => {
    const blockedPrompts = [
      "Quero um resumo de Gênesis 1 na NVI",
      "Leia João 3:16 na Nova Versão Internacional",
      "Explique Salmos 23 na NTLH",
      "Quero Gênesis 1:1 na NVT",
      "Me passe Romanos 8:28 na NAA",
      "Cite João 3:16 na ARA",
      "João 3:16 (ARA)",
      "Quero Gênesis 1 na Almeida Revista e Atualizada",
      "Leia Salmos 91 na ACF",
      "Explique Mateus 5 na Almeida Corrigida Fiel",
      "Cite Efésios 2:8 na KJA",
      "Compare com a Bíblia de Jerusalém",
      "Resumo de Gênesis 1 na Bíblia Ave Maria",
      "Leia João 1:1 na Bíblia Pastoral",
      "Cite Provérbios 3:5 na versão A Mensagem",
      "Summary of Genesis 1 in NIV",
      "Quote John 3:16 in ESV",
      "Explain Psalm 23 in NLT",
      "Read Romans 8:28 in NKJV",
      "Show Genesis 1:1 in NASB",
      "Compare Genesis 1 in NRSV",
      "Quote John 3:16 in CSB",
      "Read John 3:16 in RSV",
      "Explique João 1:1 na TNM",
    ];

    for (const prompt of blockedPrompts) {
      const result = detectDisallowedBibleVersionRequest(prompt);
      expect(result.blocked, `Deveria bloquear: "${prompt}"`).toBe(true);
      expect(result.versionLabel).toBeTruthy();
    }
  });

  it("não bloqueia perguntas normais nem as 5 versões oficiais do site", () => {
    const allowedPrompts = [
      "quero um resumo de genesis 1",
      "quero um resumo de genesis 1 para estudar hoje",
      "qual a mensagem de fé em João 3:16?",
      "leia João 3:16 em Almeida",
      "resumo de Gênesis 1 na ARC",
      "explique Salmos 23 na Bíblia Livre",
      "compare Gênesis 1:1 na BLivre e KJV",
      "quote John 3:16 in King James Version",
      "read Genesis 1:1 in World English Bible",
      "show Psalm 23:1 in BBE",
      "mostre João 3:16 na versão WEB",
      "quais são todas as versões disponíveis para João 3:16?",
    ];

    for (const prompt of allowedPrompts) {
      const result = detectDisallowedBibleVersionRequest(prompt);
      expect(result.blocked, `Não deveria bloquear: "${prompt}"`).toBe(false);
    }
  });

  it("gera resposta de recusa listando apenas as 5 versões oficiais do site em PT e EN", () => {
    const pt = buildDisallowedVersionResponse("NVI (Nova Versão Internacional)", "pt");
    expect(pt).toContain("Almeida Revista e Corrigida 1911 (ARC 1911)");
    expect(pt).toContain("Bíblia Livre (BLivre)");
    expect(pt).toContain("King James Version (KJV)");
    expect(pt).toContain("World English Bible (WEB)");
    expect(pt).toContain("Bible in Basic English (BBE)");

    const en = buildDisallowedVersionResponse("NIV (New International Version)", "en");
    expect(en).toContain("King James Version (KJV)");
    expect(en).toContain("World English Bible (WEB)");
    expect(en).toContain("Bible in Basic English (BBE)");
    expect(en).toContain("Almeida Revista e Corrigida 1911 (ARC 1911 - Portuguese)");
    expect(en).toContain("Bíblia Livre (BLivre - Portuguese)");
  });

  it("extrai corretamente capítulos e versículos específicos da pergunta", () => {
    const gen1 = extractBibleReferencesFromPrompt("quero um resumo de genesis 1");
    expect(gen1).toHaveLength(1);
    expect(gen1[0].book.abbrev).toBe("gn");
    expect(gen1[0].chapter).toBe(1);
    expect(gen1[0].verseStart).toBeUndefined();

    const john316 = extractBibleReferencesFromPrompt("o que diz João 3:16?");
    expect(john316).toHaveLength(1);
    expect(john316[0].book.abbrev).toBe("jo");
    expect(john316[0].chapter).toBe(3);
    expect(john316[0].verseStart).toBe(16);

    const firstJohn = extractBibleReferencesFromPrompt("explique 1 João 4:8-10");
    expect(firstJohn).toHaveLength(1);
    expect(firstJohn[0].book.abbrev).toBe("1jo");
    expect(firstJohn[0].chapter).toBe(4);
    expect(firstJohn[0].verseStart).toBe(8);
    expect(firstJohn[0].verseEnd).toBe(10);

    const ps23 = extractBibleReferencesFromPrompt("resumo de Salmos 23");
    expect(ps23).toHaveLength(1);
    expect(ps23[0].book.abbrev).toBe("sl");
    expect(ps23[0].chapter).toBe(23);

    const enGen = extractBibleReferencesFromPrompt("Genesis 1:1 in KJV");
    expect(enGen).toHaveLength(1);
    expect(enGen[0].book.abbrev).toBe("gn");
    expect(enGen[0].chapter).toBe(1);
    expect(enGen[0].verseStart).toBe(1);
  });

  it("detecta corretamente as versões oficiais solicitadas pelo usuário", () => {
    expect(detectRequestedAllowedVersions("resumo de genesis 1", "pt")).toEqual(["almeida"]);
    expect(detectRequestedAllowedVersions("summary of genesis 1", "en")).toEqual(["kjv"]);
    expect(detectRequestedAllowedVersions("João 3:16 na Bíblia Livre", "pt")).toEqual(["blivre"]);
    expect(detectRequestedAllowedVersions("compare João 3:16 na Almeida e KJV", "pt", true)).toEqual(["almeida", "kjv"]);
    expect(detectRequestedAllowedVersions("João 3:16 em todas as versões disponíveis", "pt", true)).toEqual([
      "almeida",
      "blivre",
      "kjv",
      "web",
      "bbe",
    ]);
    expect(detectRequestedAllowedVersions("resumo de Gênesis 1 em todas as versões disponíveis", "pt", false)).toEqual([
      "almeida",
      "blivre",
    ]);
  });

  it("bloqueia versões externas diretamente tanto na IA Simples quanto na IA Complexa", async () => {
    const simpleReply = await askBibleAI(
      "Quero um resumo de Gênesis 1 na NVI",
      "simple",
      undefined,
      null,
      undefined,
      true,
      "pt"
    );
    expect(simpleReply).toContain("não está disponível no site");
    expect(simpleReply).toContain("Almeida Revista e Corrigida 1911 (ARC 1911)");
    expect(simpleReply).toContain("Bíblia Livre (BLivre)");

    const complexReply = await askBibleAI(
      "Explique João 3:16 na ESV",
      "complex",
      undefined,
      null,
      undefined,
      true,
      "pt"
    );
    expect(complexReply).toContain("não está disponível no site");
    expect(complexReply).toContain("King James Version (KJV)");
    expect(complexReply).toContain("World English Bible (WEB)");
    expect(complexReply).toContain("Bible in Basic English (BBE)");
  });
});
