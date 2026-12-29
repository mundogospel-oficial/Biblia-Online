import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { clearBibliaLivreMemoryCache, fetchChapter } from "@/lib/bibleData";

describe("bibleData — todas as 5 versões 100% locais e zero fallback", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearBibliaLivreMemoryCache();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearBibliaLivreMemoryCache();
  });

  it("carrega a Almeida Revista e Corrigida 1911 (ARC 1911) exclusivamente do arquivo local com ortografia atualizada e texto fiel à edição de 1911", async () => {
    const localJsonPath = path.resolve(process.cwd(), "public/data/almeida-arc-1911.json");
    const rawJson = fs.readFileSync(localJsonPath, "utf8");
    const parsed = JSON.parse(rawJson);

    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed).toHaveLength(66);

    const fetchedUrls: string[] = [];
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      fetchedUrls.push(url);
      if (url === "/data/almeida-arc-1911.json") {
        return new Response(rawJson, { status: 200 });
      }
      throw new Error(`Unexpected external fetch: ${url}`);
    }) as typeof fetch;

    const gen1 = await fetchChapter("gn", 1, "almeida");
    expect(gen1.verses[0].text).toBe("No princípio criou Deus os céus e a terra.");
    expect(gen1.verses[1].text).toBe(
      "E a terra era sem forma e vazia; e havia trevas sobre a face do abismo: e o Espírito de Deus se movia sobre a face das águas."
    );
    expect(gen1.verses[8].text).toBe(
      "E disse Deus: Ajuntem-se as águas debaixo dos céus num lugar; e apareça a porção seca: e assim foi"
    );

    const jo3 = await fetchChapter("jo", 3, "almeida");
    expect(jo3.verses[15].text).toBe(
      "Porque Deus amou o mundo de tal maneira, que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna."
    );

    const co13 = await fetchChapter("1co", 13, "almeida");
    expect(co13.verses[0].text).toBe(
      "Ainda que eu falasse as línguas dos homens e dos anjos, e não tivesse caridade, seria como o metal que soa ou como o sino que tine."
    );

    const jn5 = await fetchChapter("1jo", 5, "almeida");
    expect(jn5.verses[6].text).toBe(
      "Porque três são os que testificam no céu: o Pai, a Palavra, e o Espírito Santo; e estes três são um"
    );

    const jer6 = await fetchChapter("jr", 6, "almeida");
    expect(jer6.verses[27].text).toBe(
      "Todos eles são os mais rebeldes; que andam murmurando; são duros como bronze e ferro: todos eles são corruptores."
    );

    const rev22 = await fetchChapter("ap", 22, "almeida");
    expect(rev22.verses[20].text).toBe(
      "A graça de nosso Senhor Jesus Cristo seja com todos vós. Amém."
    );

    expect(fetchedUrls).toEqual(["/data/almeida-arc-1911.json"]);
  });

  it("carrega a Bíblia Livre exclusivamente do arquivo local preservando o texto exato do arquivo bliv-tr_vpl", async () => {
    const localJsonPath = path.resolve(process.cwd(), "public/data/biblia-livre.json");
    const rawJson = fs.readFileSync(localJsonPath, "utf8");
    const parsed = JSON.parse(rawJson);

    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed).toHaveLength(66);

    const fetchedUrls: string[] = [];
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      fetchedUrls.push(url);
      if (url === "/data/biblia-livre.json") {
        return new Response(rawJson, { status: 200 });
      }
      throw new Error(`Unexpected external fetch: ${url}`);
    }) as typeof fetch;

    const gen1 = await fetchChapter("gn", 1, "blivre");
    expect(gen1.verses[0].text).toBe("No princípio criou Deus os céus e a terra.");

    const rev22 = await fetchChapter("ap", 22, "blivre");
    expect(rev22.verses[20].text).toBe(
      "A graça do nosso Senhor Jesus Cristo [seja] com todos vós. Amém!"
    );

    expect(fetchedUrls).toEqual(["/data/biblia-livre.json"]);
  });

  it("carrega KJV, WEB e BBE exclusivamente dos arquivos locais preservando o texto exato das fontes originais", async () => {
    const versions: Array<{
      id: string;
      file: string;
      url: string;
      checks: {
        gn1_1: string;
        sl23_1: string;
        jo3_16: string;
        ap22_21: string;
        sl3_2?: string;
      };
    }> = [
      {
        id: "kjv",
        file: "public/data/kjv.json",
        url: "/data/kjv.json",
        checks: {
          gn1_1: "In the beginning God created the heaven and the earth.",
          sl23_1: "A Psalm of David. The Lord is my shepherd; I shall not want.",
          jo3_16:
            "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
          ap22_21: "The grace of our Lord Jesus Christ be with you all. Amen.",
        },
      },
      {
        id: "web",
        file: "public/data/web.json",
        url: "/data/web.json",
        checks: {
          gn1_1: "In the beginning, God created the heavens and the earth.",
          sl23_1: "Yahweh is my shepherd: I shall lack nothing.",
          sl3_2: "Many there are who say of my soul, “There is no help for him in God.” Selah.",
          jo3_16:
            "For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.",
          ap22_21: "The grace of the Lord Jesus Christ be with all the saints. Amen.",
        },
      },
      {
        id: "bbe",
        file: "public/data/bbe.json",
        url: "/data/bbe.json",
        checks: {
          gn1_1: "At the first God made the heaven and the earth.",
          sl23_1: "The Lord takes care of me as his sheep; I will not be without any good thing.",
          jo3_16:
            "For God had such love for the world that he gave his only Son, so that whoever has faith in him may not come to destruction but have eternal life.",
          ap22_21: "The grace of the Lord Jesus be with the saints. So be it.",
        },
      },
    ];

    for (const v of versions) {
      clearBibliaLivreMemoryCache();
      const rawJson = fs.readFileSync(path.resolve(process.cwd(), v.file), "utf8");
      const parsed = JSON.parse(rawJson);

      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed).toHaveLength(66);

      const fetchedUrls: string[] = [];
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        fetchedUrls.push(url);
        if (url === v.url) {
          return new Response(rawJson, { status: 200 });
        }
        throw new Error(`Unexpected external fetch: ${url}`);
      }) as typeof fetch;

      const gen1 = await fetchChapter("gn", 1, v.id);
      expect(gen1.reference).toBe("Genesis 1");
      expect(gen1.verses[0].text).toBe(v.checks.gn1_1);

      const ps23 = await fetchChapter("sl", 23, v.id);
      expect(ps23.verses[0].text).toBe(v.checks.sl23_1);

      if (v.checks.sl3_2) {
        const ps3 = await fetchChapter("sl", 3, v.id);
        expect(ps3.verses[1].text).toBe(v.checks.sl3_2);
      }

      const john3 = await fetchChapter("jo", 3, v.id);
      expect(john3.verses[15].text).toBe(v.checks.jo3_16);

      const rev22 = await fetchChapter("ap", 22, v.id);
      expect(rev22.verses[20].text).toBe(v.checks.ap22_21);

      expect(fetchedUrls).toEqual([v.url]);
    }
  });

  it("não faz fallback externo nem entre versões quando qualquer um dos 5 arquivos locais falha", async () => {
    for (const [version, expectedUrl] of [
      ["almeida", "/data/almeida-arc-1911.json"],
      ["blivre", "/data/biblia-livre.json"],
      ["kjv", "/data/kjv.json"],
      ["web", "/data/web.json"],
      ["bbe", "/data/bbe.json"],
    ] as const) {
      clearBibliaLivreMemoryCache();
      const fetchedUrls: string[] = [];
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        fetchedUrls.push(String(input));
        return new Response("Not Found", { status: 404 });
      }) as typeof fetch;

      await expect(fetchChapter("gn", 1, version)).rejects.toThrow("OFFLINE_DATA_MISSING");
      expect(fetchedUrls).toEqual([expectedUrl]);
    }
  });
});
