/**
 * Motor Léxico-Semântico de Sentimentos e Conceitos Bíblicos (100% Offline / Sem IA)
 * 
 * Permite buscar versículos e passagens bíblicas baseando-se em sentimentos,
 * estados emocionais, dores humanas e conceitos teológicos (ex: "ansiedade",
 * "perdi alguém", "estou triste", "dívidas", "cura", "preciso de forças").
 * 
 * Executa em < 25ms, sem rede, sem custos de API e com preservação total de privacidade.
 */

import { bibleBooks } from "./bibleData";

export interface CuratedSemanticVerse {
  reference: string;
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
  contextReason: string;
}

export interface SemanticConcept {
  id: string;
  name: string;
  emoji: string;
  badge: string;
  description: string;
  triggers: string[];
  synonyms: string[];
  curatedVerses: CuratedSemanticVerse[];
}

export interface SemanticVerseResult {
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
  reference: string;
  score: number;
  conceptId?: string;
  conceptName?: string;
  conceptEmoji?: string;
  contextReason?: string;
}

export interface SemanticSearchResult {
  detectedConcept: SemanticConcept | null;
  allMatchedConcepts: SemanticConcept[];
  verses: SemanticVerseResult[];
  totalMatches: number;
  isConceptual: boolean;
  searchSummary?: string;
}

// ── 1. Taxonomia de Sentimentos, Dores e Conceitos Bíblicos ──
export const SEMANTIC_CONCEPTS: SemanticConcept[] = [
  {
    id: "ansiedade-medo",
    name: "Ansiedade e Preocupação",
    emoji: "🕊️",
    badge: "Paz e Descanso",
    description: "Passagens bíblicas de alívio, refúgio e a paz de Deus que excede todo o entendimento para acalmar a mente.",
    triggers: [
      "ansiedade", "ansioso", "ansiosa", "angustia", "angustiado", "angustiada",
      "preocupado", "preocupada", "preocupacao", "inquieto", "inquietacao",
      "panico", "crise de panico", "insonia", "nao consigo dormir", "noite em claro",
      "aflicao", "aflito", "aflita", "sufoco", "agonia", "nervoso", "nervosa",
      "nervosismo", "desespero", "desesperado", "taquicardia", "estresse"
    ],
    synonyms: [
      "paz", "descanso", "fardo", "alivio", "aquietar", "nao andeis ansiosos",
      "refugio", "rocha", "cuidado", "abrigo", "mansidao", "tranquilidade"
    ],
    curatedVerses: [
      {
        reference: "Filipenses 4:6-7",
        book_name: "Filipenses",
        chapter: 4,
        verse: 6,
        text: "Não estejais inquietos por coisa alguma; antes as vossas petições sejam em tudo conhecidas diante de Deus pela oração e súplica, com ação de graças. E a paz de Deus, que excede todo o entendimento, guardará os vossos corações e os vossos sentimentos em Cristo Jesus.",
        contextReason: "Ensina a substituir a preocupação pela oração e receber a paz sobrenatural de Deus."
      },
      {
        reference: "1 Pedro 5:7",
        book_name: "1 Pedro",
        chapter: 5,
        verse: 7,
        text: "Lançando sobre ele toda a vossa ansiedade, porque ele tem cuidado de vós.",
        contextReason: "O Senhor te convida a entregar todo o peso do amanhã porque Ele cuida de você."
      },
      {
        reference: "Mateus 6:34",
        book_name: "Mateus",
        chapter: 6,
        verse: 34,
        text: "Não vos inquieteis, pois, pelo dia de amanhã, porque o dia de amanhã cuidará de si mesmo. Basta a cada dia o seu mal.",
        contextReason: "Jesus nos orienta a viver o presente e confiar na providência diária do Pai."
      },
      {
        reference: "Salmos 94:19",
        book_name: "Salmos",
        chapter: 94,
        verse: 19,
        text: "Na multidão dos meus pensamentos dentro de mim, as tuas consolações recreiam a minha alma.",
        contextReason: "Quando a mente se enche de pensamentos agitados, a Palavra traz refrigério."
      },
      {
        reference: "Provérbios 12:25",
        book_name: "Provérbios",
        chapter: 12,
        verse: 25,
        text: "A ansiedade no coração deixa o homem abatido, mas uma boa palavra o alegra.",
        contextReason: "A sabedoria bíblica reconhece o impacto da ansiedade e aponta a palavra de Deus como alívio."
      },
      {
        reference: "Mateus 11:28",
        book_name: "Mateus",
        chapter: 11,
        verse: 28,
        text: "Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.",
        contextReason: "O convite mais amoroso de Jesus para quem carrega fardos pesados demais."
      },
      {
        reference: "João 14:27",
        book_name: "João",
        chapter: 14,
        verse: 27,
        text: "Deixo-vos a paz, a minha paz vos dou; não vo-la dou como o mundo a dá. Não se turbe o vosso coração, nem se atemorize.",
        contextReason: "A promessa de Jesus de uma paz permanente que não depende das circunstâncias."
      }
    ]
  },
  {
    id: "medo-coragem",
    name: "Medo e Incerteza",
    emoji: "🛡️",
    badge: "Coragem e Proteção",
    description: "Versículos de vitória sobre o temor, fortalecimento nas tempestades e a presença constante do Senhor.",
    triggers: [
      "medo", "temor", "temeroso", "pavor", "terror", "assombro", "assustado",
      "inseguro", "inseguranca", "receio", "covardia", "futuro incerto", "pesadelo",
      "ameaca", "perigo", "trevas", "vulneravel"
    ],
    synonyms: [
      "nao temas", "coragem", "fortaleza", "escudo", "socorro", "amparo",
      "braco forte", "protecao", "livramento", "refugio", "baluarte"
    ],
    curatedVerses: [
      {
        reference: "Isaías 41:10",
        book_name: "Isaías",
        chapter: 41,
        verse: 10,
        text: "Não temas, porque eu sou contigo; não te assombres, porque eu sou o teu Deus; eu te fortaleço, e te ajudo, e te sustento com a destra da minha justiça.",
        contextReason: "Deus garante Sua presença e te segura firmemente com a mão direita."
      },
      {
        reference: "Josué 1:9",
        book_name: "Josué",
        chapter: 1,
        verse: 9,
        text: "Não te mandei eu? Sê forte e corajoso; não temas, nem te espantes; porque o Senhor teu Deus é contigo, por onde quer que andares.",
        contextReason: "Um chamado divino à bravura respaldado na presença de Deus em cada passo."
      },
      {
        reference: "Salmos 23:4",
        book_name: "Salmos",
        chapter: 23,
        verse: 4,
        text: "Ainda que eu andasse pelo vale da sombra da morte, não temeria mal algum, porque tu estás comigo; a tua vara e o teu cajado me consolam.",
        contextReason: "Mesmo nos momentos mais escuros da vida, o Bom Pastor caminha ao seu lado."
      },
      {
        reference: "2 Timóteo 1:7",
        book_name: "2 Timóteo",
        chapter: 1,
        verse: 7,
        text: "Porque Deus não nos deu o espírito de temor, mas de fortaleza, e de amor, e de moderação.",
        contextReason: "O medo não vem de Deus; fomos ungidos com coragem, amor e domínio próprio."
      },
      {
        reference: "Salmos 27:1",
        book_name: "Salmos",
        chapter: 27,
        verse: 1,
        text: "O Senhor é a minha luz e a minha salvação; a quem temerei? O Senhor é a força da minha vida; de quem me recearei?",
        contextReason: "A luz de Deus dissipa as sombras de qualquer ameaça humana ou espiritual."
      },
      {
        reference: "1 João 4:18",
        book_name: "1 João",
        chapter: 4,
        verse: 18,
        text: "No amor não há temor, antes o perfeito amor lança fora o temor; porque o temor tem consigo a pena, e o que teme não é perfeito em amor.",
        contextReason: "O amor incondicional de Deus desfaz todo medo e insegurança da nossa alma."
      }
    ]
  },
  {
    id: "tristeza-luto",
    name: "Tristeza, Luto e Choro",
    emoji: "💧",
    badge: "Consolo e Cura da Alma",
    description: "Palavras de consolo divino para corações partidos, momentos de perda, luto e lágrimas.",
    triggers: [
      "tristeza", "triste", "deprimido", "depressao", "luto", "falecimento",
      "perdi alguem", "morte", "pranto", "choro", "chorar", "lagrimas",
      "desolacao", "vazio", "dor no peito", "coracao partido", "angustia profunda",
      "saudade", "luto familiar", "desesperanca"
    ],
    synonyms: [
      "consolo", "alento", "enxugar lagrimas", "quebrantado", "misericordia",
      "alegria vem pela manha", "restauracao", "refrigerio", "esperanca"
    ],
    curatedVerses: [
      {
        reference: "Salmos 34:18",
        book_name: "Salmos",
        chapter: 34,
        verse: 18,
        text: "Perto está o Senhor dos que têm o coração quebrantado, e salva os contritos de espírito.",
        contextReason: "Deus não se afasta na dor; Ele se achega ainda mais perto do coração ferido."
      },
      {
        reference: "Apocalipse 21:4",
        book_name: "Apocalipse",
        chapter: 21,
        verse: 4,
        text: "E Deus limpará de seus olhos toda a lágrima; e não haverá mais morte, nem pranto, nem clamor, nem dor; porque já as primeiras coisas são passadas.",
        contextReason: "A promessa eterna de que toda lágrima será enxugada pelo próprio Criador."
      },
      {
        reference: "Mateus 5:4",
        book_name: "Mateus",
        chapter: 5,
        verse: 4,
        text: "Bem-aventurados os que choram, porque eles serão consolados.",
        contextReason: "O carinho de Jesus garantindo que o choro da aflição será respondido com consolo divino."
      },
      {
        reference: "Salmos 30:5",
        book_name: "Salmos",
        chapter: 30,
        verse: 5,
        text: "O choro pode durar uma noite, mas a alegria vem pela manhã.",
        contextReason: "A dor é passageira; a aurora da restauração de Deus sempre desponta."
      },
      {
        reference: "Salmos 147:3",
        book_name: "Salmos",
        chapter: 147,
        verse: 3,
        text: "Sara os quebrantados de coração, e lhes ata as suas feridas.",
        contextReason: "Deus cuida como um médico amoroso de cada ferida aberta pela perda."
      },
      {
        reference: "2 Coríntios 1:3-4",
        book_name: "2 Coríntios",
        chapter: 1,
        verse: 3,
        text: "Bendito seja o Deus e Pai de nosso Senhor Jesus Cristo, o Pai das misericórdias e o Deus de toda a consolação, que nos consola em toda a nossa tribulação.",
        contextReason: "Deus é a fonte inesgotável de consolação em qualquer aflição que enfrentemos."
      }
    ]
  },
  {
    id: "cansaco-desanimo",
    name: "Cansaço e Desânimo",
    emoji: "⚡",
    badge: "Renovo e Força",
    description: "Versículos para quem está esgotado, exausto, sem forças ou com vontade de desistir.",
    triggers: [
      "cansaco", "cansado", "cansada", "esgotado", "esgotada", "exausto", "exausta",
      "sem forcas", "desanimo", "desanimado", "desanimada", "desistir", "fraqueza",
      "fraco", "fraca", "sobrecarga", "burnout", "desfalecer", "pesado", "sem energia"
    ],
    synonyms: [
      "renovar forcas", "asas de aguia", "descanso", "alento", "vigor", "sustento",
      "fortalecer", "animo", "refrigera a alma", "poder"
    ],
    curatedVerses: [
      {
        reference: "Isaías 40:29-31",
        book_name: "Isaías",
        chapter: 40,
        verse: 29,
        text: "Dá força ao cansado, e multiplica as forças ao que não tem nenhum vigor. Os jovens se cansarão e se fatigarão... Mas os que esperam no Senhor renovarão as forças, subirão com asas como águias; correrão, e não se cansarão; caminharão, e não se fatigarão.",
        contextReason: "A promessa clássica de renascimento físico e espiritual para quem confia em Deus."
      },
      {
        reference: "Gálatas 6:9",
        book_name: "Gálatas",
        chapter: 6,
        verse: 9,
        text: "E não nos cansemos de fazer bem, porque a seu tempo ceifaremos, se não houvermos desfalecido.",
        contextReason: "Incentivo a permanecer firme, pois o fruto da sua dedicação certamente chegará."
      },
      {
        reference: "Filipenses 4:13",
        book_name: "Filipenses",
        chapter: 4,
        verse: 13,
        text: "Tudo posso naquele que me fortalece.",
        contextReason: "A nossa capacidade não vem de nós mesmos, mas da força inesgotável de Cristo."
      },
      {
        reference: "2 Coríntios 12:9",
        book_name: "2 Coríntios",
        chapter: 12,
        verse: 9,
        text: "E disse-me: A minha graça te basta, porque o meu poder se aperfeiçoa na fraqueza. De boa vontade, pois, me gloriarei nas minhas fraquezas, para que em mim habite o poder de Cristo.",
        contextReason: "Quando você se sente no limite da fraqueza, o poder divino se manifesta plenamente."
      },
      {
        reference: "Salmos 73:26",
        book_name: "Salmos",
        chapter: 73,
        verse: 26,
        text: "O meu coração e a minha carne podem falhar, mas Deus é a força do meu coração e a minha herança para sempre.",
        contextReason: "Mesmo se o corpo cansar, o Senhor permanece como nossa rocha inabalável."
      }
    ]
  },
  {
    id: "solidao-rejeicao",
    name: "Solidão e Rejeição",
    emoji: "🤝",
    badge: "Acolhimento e Companhia",
    description: "Versículos para quando você se sente sozinho no mundo, abandonado, esquecido ou incompreendido.",
    triggers: [
      "solidao", "sozinho", "sozinha", "abandonado", "abandonada", "desamparado",
      "desamparada", "isolado", "isolada", "rejeitado", "rejeitada", "rejeicao",
      "desprezado", "ninguem me entende", "ninguem se importa", "excluido",
      "vazio por dentro", "solitario"
    ],
    synonyms: [
      "comigo estas", "nunca te deixarei", "amigo fiel", "acolhimento", "amado",
      "presente", "pai dos orfaos", "abrigo"
    ],
    curatedVerses: [
      {
        reference: "Salmos 27:10",
        book_name: "Salmos",
        chapter: 27,
        verse: 10,
        text: "Porque, quando meu pai e minha mãe me desampararem, o Senhor me recolherá.",
        contextReason: "O amor do Pai Celestial é mais leal e acolhedor do que qualquer laço humano."
      },
      {
        reference: "Hebreus 13:5",
        book_name: "Hebreus",
        chapter: 13,
        verse: 5,
        text: "Porque ele disse: Não te deixarei, nem te desampararei.",
        contextReason: "Um compromisso selado por Deus: você nunca estará verdadeiramente sozinho."
      },
      {
        reference: "Isaías 49:15-16",
        book_name: "Isaías",
        chapter: 49,
        verse: 15,
        text: "Porventura pode uma mulher esquecer-se tanto de seu filho que cria... Todavia eu não me esquecerei de ti. Eis que nas palmas das minhas mãos te gravei.",
        contextReason: "Deus tem o seu nome gravado nas Suas mãos; Ele jamais se esquece de você."
      },
      {
        reference: "Provérbios 18:24",
        book_name: "Provérbios",
        chapter: 18,
        verse: 24,
        text: "Há um amigo mais chegado do que um irmão.",
        contextReason: "Jesus é o amigo fiel que caminha mais perto do que qualquer pessoa."
      },
      {
        reference: "Romanos 8:38-39",
        book_name: "Romanos",
        chapter: 8,
        verse: 38,
        text: "Porque estou certo de que nem a morte, nem a vida... nem qualquer outra criatura nos poderá separar do amor de Deus, que está em Cristo Jesus nosso Senhor.",
        contextReason: "Absolutamente nada pode cortar a sua comunhão com o amor inabalável de Deus."
      }
    ]
  },
  {
    id: "doenca-cura",
    name: "Enfermidade e Cura Divina",
    emoji: "🌿",
    badge: "Saúde e Milagre",
    description: "Passagens sobre restauração da saúde física e emocional, oração pelos enfermos e a graça curadora de Deus.",
    triggers: [
      "doenca", "doente", "enfermidade", "enfermo", "enferma", "dor", "dores",
      "dor fisica", "remedio", "hospital", "saude", "curar", "cura", "sarar",
      "cirurgia", "cancer", "infeccao", "diagnostico", "acamado", "fraqueza fisica",
      "cura divina", "milagre de cura"
    ],
    synonyms: [
      "medico dos medicos", "suas pisaduras", "sarados", "saude e cura",
      "virtude", "restauracao", "vida longa", "sara-me", "livramento"
    ],
    curatedVerses: [
      {
        reference: "Isaías 53:5",
        book_name: "Isaías",
        chapter: 53,
        verse: 5,
        text: "Mas ele foi ferido por causa das nossas transgressões, e moído por causa das nossas iniquidades; o castigo que nos traz a paz estava sobre ele, e pelas suas pisaduras fomos sarados.",
        contextReason: "O sacrifício de Jesus na cruz comprou paz espiritual e restauração completa."
      },
      {
        reference: "Jeremias 17:14",
        book_name: "Jeremias",
        chapter: 17,
        verse: 14,
        text: "Sara-me, Senhor, e sararei; salva-me, e serei salvo; porque tu és o meu louvor.",
        contextReason: "A oração sincera de quem coloca seu corpo e vida exclusivamente nas mãos do Médico Divino."
      },
      {
        reference: "Salmos 103:2-3",
        book_name: "Salmos",
        chapter: 103,
        verse: 2,
        text: "Bendiz, ó minha alma, ao Senhor, e não te esqueças de nenhum de seus benefícios. É ele quem perdoa todas as tuas iniquidades, e sara todas as tuas enfermidades.",
        contextReason: "Lembrança fiel de que o perdão e a cura são bênçãos do coração bondoso do Pai."
      },
      {
        reference: "Tiago 5:14-15",
        book_name: "Tiago",
        chapter: 5,
        verse: 14,
        text: "Está alguém entre vós doente? Chame os presbíteros da igreja, e orem sobre ele, ungindo-o com azeite em nome do Senhor; e a oração da fé salvará o doente, e o Senhor o levantará.",
        contextReason: "A instrução prática para buscar a oração de fé da comunidade cristã com autoridade."
      },
      {
        reference: "Êxodo 15:26",
        book_name: "Êxodo",
        chapter: 15,
        verse: 26,
        text: "Porque eu sou o Senhor que te sara.",
        contextReason: "A revelação do próprio Deus como Jeová Rafá — o Senhor que restaura e sara."
      }
    ]
  },
  {
    id: "provisao-financas",
    name: "Finanças, Dívidas e Provisão",
    emoji: "🌾",
    badge: "Provisão e Prosperidade",
    description: "Versículos sobre suprimento nas dificuldades financeiras, livramento de dívidas, trabalho e fidelidade a Deus.",
    triggers: [
      "dinheiro", "divida", "dividas", "desemprego", "desempregado", "desempregada",
      "falta de dinheiro", "contas", "crise financeira", "falencia", "escassez",
      "sustento", "fome", "precisando de dinheiro", "dificuldade financeira",
      "aluguel atrasado", "provisao financeira", "abrir portas de emprego"
    ],
    synonyms: [
      "jeova jireh", "o senhor provera", "nada faltara", "portas abertas",
      "trabalho", "prosperidade", "riquezas da gloria", "suprira", "bencaos"
    ],
    curatedVerses: [
      {
        reference: "Filipenses 4:19",
        book_name: "Filipenses",
        chapter: 4,
        verse: 19,
        text: "O meu Deus, segundo as suas riquezas, suprirá todas as vossas necessidades em glória, por Cristo Jesus.",
        contextReason: "A certeza inabalável de que Deus conhece cada boleto e supre o necessário."
      },
      {
        reference: "Salmos 23:1",
        book_name: "Salmos",
        chapter: 23,
        verse: 1,
        text: "O Senhor é o meu pastor; nada me faltará.",
        contextReason: "A declaração de fé mais poderosa sobre a suficiência do cuidado divino."
      },
      {
        reference: "Mateus 6:31-33",
        book_name: "Mateus",
        chapter: 6,
        verse: 31,
        text: "Não andeis, pois, inquietos, dizendo: Que comeremos, ou que beberemos, ou com que nos vestiremos?... Mas buscai primeiro o reino de Deus, e a sua justiça, e todas estas coisas vos serão acrescentadas.",
        contextReason: "Alinhar o coração com o Reino de Deus abre o fluxo da providência celestial."
      },
      {
        reference: "Salmos 37:25",
        book_name: "Salmos",
        chapter: 37,
        verse: 25,
        text: "Fui moço, e agora sou velho; mas nunca vi desamparado o justo, nem a sua semente a mendigar o pão.",
        contextReason: "O testemunho de vida de Davi sobre a fidelidade protetora de Deus aos Seus filhos."
      },
      {
        reference: "2 Coríntios 9:8",
        book_name: "2 Coríntios",
        chapter: 9,
        verse: 8,
        text: "E Deus é poderoso para fazer abundar em vós toda a graça, a fim de que tendo sempre, em tudo, toda a suficiência, abundeis em toda a boa obra.",
        contextReason: "Deus capacita você a ter o suficiente para viver com dignidade e abençoar outros."
      }
    ]
  },
  {
    id: "perdao-culpa",
    name: "Culpa, Pecado e Perdão",
    emoji: "🕊️",
    badge: "Graça e Liberdade",
    description: "Versículos sobre reconciliação, libertação da culpa pelo sangue de Cristo e o poder de perdoar os outros.",
    triggers: [
      "culpa", "culpado", "culpada", "errei", "pecado", "pequei", "condenacao",
      "remorso", "vergonha", "arrependimento", "pedir perdao", "perdoar", "perdao",
      "magoa", "ressentimento", "limpar a mente", "peso na consciencia", "recomeco"
    ],
    synonyms: [
      "misericordia", "justificacao", "sangue de jesus", "purificar", "lavar",
      "nenhuma condenacao", "nova criatura", "graca superabundante"
    ],
    curatedVerses: [
      {
        reference: "1 João 1:9",
        book_name: "1 João",
        chapter: 1,
        verse: 9,
        text: "Se confessarmos os nossos pecados, ele é fiel e justo para nos perdoar os pecados, e nos purificar de toda a injustiça.",
        contextReason: "A promessa límpida de perdão total e purificação imediata ao confessar a Deus."
      },
      {
        reference: "Romanos 8:1",
        book_name: "Romanos",
        chapter: 8,
        verse: 1,
        text: "Portanto, agora nenhuma condenação há para os que estão em Cristo Jesus, que não andam segundo a carne, mas segundo o Espírito.",
        contextReason: "A cruz anulou toda sentença de condenação sobre a sua vida."
      },
      {
        reference: "Salmos 103:12",
        book_name: "Salmos",
        chapter: 103,
        verse: 12,
        text: "Assim como está longe o oriente do ocidente, assim afasta de nós as nossas transgressões.",
        contextReason: "Quando Deus perdoa, Ele lança os erros no mar do esquecimento infinito."
      },
      {
        reference: "Efésios 4:32",
        book_name: "Efésios",
        chapter: 4,
        verse: 32,
        text: "Antes sede uns para com os outros benignos, misericordiosos, perdoando-vos uns aos outros, como também Deus vos perdoou em Cristo.",
        contextReason: "Liberte sua alma da amargura perdoando a quem te ofendeu, assim como Cristo te perdoou."
      },
      {
        reference: "2 Coríntios 5:17",
        book_name: "2 Coríntios",
        chapter: 5,
        verse: 17,
        text: "Assim que, se alguém está em Cristo, nova criatura é; as coisas velhas já passaram; eis que tudo se fez novo.",
        contextReason: "O passado não define mais seu destino: em Jesus você recebeu um recomeço puro."
      }
    ]
  },
  {
    id: "fe-duvida",
    name: "Fé, Dúvida e Crise Espiritual",
    emoji: "✨",
    badge: "Fé e Firmeza",
    description: "Versículos para quando a fé balança, surgem dúvidas ou você precisa de um milagre na caminhada.",
    triggers: [
      "fe", "sem fe", "duvida", "duvidando", "incredulo", "incredulidade",
      "crise espiritual", "desviado", "longe de deus", "oracao nao respondida",
      "silencio de deus", "acreditar", "crer", "fortalecer a fe"
    ],
    synonyms: [
      "autor da fe", "tudo e possivel", "firme fundamento", "prova da fe",
      "montanhas se moverem", "confianca", "certeza"
    ],
    curatedVerses: [
      {
        reference: "Hebreus 11:1",
        book_name: "Hebreus",
        chapter: 11,
        verse: 1,
        text: "Ora, a fé é o firme fundamento das coisas que se esperam, e a prova das coisas que se não veem.",
        contextReason: "A definição definitiva da fé como certeza espiritual antes da manifestação visível."
      },
      {
        reference: "Marcos 9:24",
        book_name: "Marcos",
        chapter: 9,
        verse: 24,
        text: "E logo o pai do menino, clamando, com lágrimas, disse: Eu creio, Senhor! ajuda a minha incredulidade.",
        contextReason: "Jesus acolhe o clamor honesto de quem deseja crer mesmo em meio às incertezas."
      },
      {
        reference: "Romanos 10:17",
        book_name: "Romanos",
        chapter: 10,
        verse: 17,
        text: "De sorte que a fé é pelo ouvir, e o ouvir pela palavra de Deus.",
        contextReason: "A fé se alimenta e cresce ao meditar continuamente nas Sagradas Escrituras."
      },
      {
        reference: "Mateus 17:20",
        book_name: "Mateus",
        chapter: 17,
        verse: 20,
        text: "Se tiverdes fé como um grão de mostarda, direis a este monte: Passa daqui para acolá, e há de passar; e nada vos será impossível.",
        contextReason: "Não é o tamanho da sua fé que move montes, mas o tamanho do Deus em quem você crê."
      },
      {
        reference: "Provérbios 3:5-6",
        book_name: "Provérbios",
        chapter: 3,
        verse: 5,
        text: "Confia no Senhor de todo o teu coração, e não te estribes no teu próprio entendimento. Reconhece-o em todos os teus caminhos, e ele endireitará as tuas veredas.",
        contextReason: "A entrega total da razão à soberania e sabedoria de Deus."
      }
    ]
  },
  {
    id: "sabedoria-direcao",
    name: "Sabedoria e Direção para Decisões",
    emoji: "🧭",
    badge: "Discernimento e Guiamento",
    description: "Versículos para momentos de encruzilhada, escolhas difíceis, planos de vida e busca por clareza divina.",
    triggers: [
      "sabedoria", "decisao", "decidir", "direcao", "qual caminho", "o que fazer",
      "conselho", "orientacao", "duvida de futuro", "proposito", "proposito de vida",
      "discernimento", "clareza", "escolha dificil", "vontade de deus"
    ],
    synonyms: [
      "lampada para os pes", "conselheiro", "endireitar veredas", "temor do senhor",
      "instrucao", "entendimento", "prudencia", "guia"
    ],
    curatedVerses: [
      {
        reference: "Tiago 1:5",
        book_name: "Tiago",
        chapter: 1,
        verse: 5,
        text: "E, se algum de vós tem falta de sabedoria, peça-a a Deus, que a todos dá liberalmente, e o não lança em rosto, e ser-lhe-á dada.",
        contextReason: "Deus concede sabedoria com generosidade e sem reprovações a quem pedir."
      },
      {
        reference: "Salmos 119:105",
        book_name: "Salmos",
        chapter: 119,
        verse: 105,
        text: "Lâmpada para os meus pés é tua palavra, e luz para o meu caminho.",
        contextReason: "A Bíblia ilumina os passos do hoje e a estrada do amanhã."
      },
      {
        reference: "Provérbios 16:3",
        book_name: "Provérbios",
        chapter: 16,
        verse: 3,
        text: "Confia ao Senhor as tuas obras, e teus pensamentos serão estabelecidos.",
        contextReason: "Entregue seus planos a Deus antes de executá-los e Ele alinhará suas ideias."
      },
      {
        reference: "Salmos 32:8",
        book_name: "Salmos",
        chapter: 32,
        verse: 8,
        text: "Instruir-te-ei, e ensinar-te-ei o caminho que deves seguir; guiar-te-ei com os meus olhos.",
        contextReason: "O Senhor promete te instruir pessoalmente em cada bifurcação da vida."
      },
      {
        reference: "Jeremias 33:3",
        book_name: "Jeremias",
        chapter: 33,
        verse: 3,
        text: "Clama a mim, e responder-te-ei, e anunciar-te-ei coisas grandes e firmes que não sabes.",
        contextReason: "A oração sincera abre revelações e direções que os olhos humanos não enxergavam."
      }
    ]
  },
  {
    id: "familia-casamento",
    name: "Família, Casamento e Filhos",
    emoji: "🏡",
    badge: "Lar e Relacionamentos",
    description: "Versículos para restauração do casamento, proteção dos filhos, harmonia familiar e amor paciente.",
    triggers: [
      "familia", "casamento", "marido", "esposa", "conjuge", "casal", "filhos",
      "filho", "filha", "pais", "mae", "pai", "lar", "uniao familiar", "matrimonio",
      "crise no casamento", "divorcio", "brigas na familia", "amor conjugal"
    ],
    synonyms: [
      "heranca do senhor", "cordao de tres dobras", "amor paciente",
      "casa sobre a rocha", "paz no lar", "bencao na familia"
    ],
    curatedVerses: [
      {
        reference: "Josué 24:15",
        book_name: "Josué",
        chapter: 24,
        verse: 15,
        text: "Porém eu e a minha casa serviremos ao Senhor.",
        contextReason: "A bandeira sagrada da liderança e devoção de um lar firmado em Deus."
      },
      {
        reference: "1 Coríntios 13:4-7",
        book_name: "1 Coríntios",
        chapter: 13,
        verse: 4,
        text: "O amor é sofredor, é benigno; o amor não é invejoso; o amor não trata com levidade, não se ensoberbece. Não se porta com indecência, não busca os seus interesses, não se irrita, não suspeita mal. Tudo sofre, tudo crê, tudo espera, tudo suporta.",
        contextReason: "A bússola do amor verdadeiro indispensável para qualquer casamento e lar."
      },
      {
        reference: "Salmos 127:3",
        book_name: "Salmos",
        chapter: 127,
        verse: 3,
        text: "Eis que os filhos são herança do Senhor, e o fruto do ventre o seu galardão.",
        contextReason: "Os filhos são presentes preciosos confiados por Deus aos pais."
      },
      {
        reference: "Eclesiastes 4:12",
        book_name: "Eclesiastes",
        chapter: 4,
        verse: 12,
        text: "E, se alguém prevalecer contra um, os dois lhe resistirão; e o cordão de três dobras não se quebra tão depressa.",
        contextReason: "Um casal que coloca Deus como a terceira dobra do casamento é inquebrável."
      },
      {
        reference: "Provérbios 22:6",
        book_name: "Provérbios",
        chapter: 22,
        verse: 6,
        text: "Educa a criança no caminho em que deve andar; e até quando envelhecer não se desviará dele.",
        contextReason: "O investimento espiritual na infância gera frutos eternos de retidão."
      }
    ]
  },
  {
    id: "protecao-espiritual",
    name: "Proteção Espiritual e Livramento",
    emoji: "⚔️",
    badge: "Armadura e Escudo",
    description: "Versículos de cobertura celestial contra ciladas espirituais, perigos, inveja e ataques malignos.",
    triggers: [
      "protecao", "proteger", "livramento", "livra-me", "inveja", "mal",
      "inimigo", "perigo", "tentacao", "armadura de deus", "batalha espiritual",
      "espiritual", "perseguicao", "fechado no sangue", "guarda meus passos"
    ],
    synonyms: [
      "esconderijo do altissimo", "anjos acampados", "torre forte", "escudo",
      "espada do espirito", "vencedores", "baluarte"
    ],
    curatedVerses: [
      {
        reference: "Salmos 91:1-2",
        book_name: "Salmos",
        chapter: 91,
        verse: 1,
        text: "Aquele que habita no esconderijo do Altíssimo, à sombra do Onipotente descansará. Direi do Senhor: Ele é o meu Deus, o meu refúgio, a minha fortaleza, e nele confiarei.",
        contextReason: "A cobertura espiritual máxima para quem faz de Deus sua morada."
      },
      {
        reference: "Salmos 91:11-12",
        book_name: "Salmos",
        chapter: 91,
        verse: 11,
        text: "Porque aos seus anjos dará ordem a teu respeito, para te guardarem em todos os teus caminhos. Eles te sustentarão nas suas mãos, para que não tropeces com o teu pé em pedra.",
        contextReason: "A guarda dos anjos celestiais destacada para a sua proteção em qualquer jornada."
      },
      {
        reference: "Efésios 6:10-11",
        book_name: "Efésios",
        chapter: 6,
        verse: 10,
        text: "No demais, irmãos meus, fortalecei-vos no Senhor e na força do seu poder. Revesti-vos de toda a armadura de Deus, para que possais estar firmes contra as astutas ciladas do diabo.",
        contextReason: "A armadura divina para permanecer de pé diante de qualquer adversidade."
      },
      {
        reference: "Salmos 121:7-8",
        book_name: "Salmos",
        chapter: 121,
        verse: 7,
        text: "O Senhor te guardará de todo o mal; guardará a tua alma. O Senhor guardará a tua entrada e a tua saída, desde agora e para sempre.",
        contextReason: "A bênção perpétua de proteção para todas as suas idas e vindas."
      },
      {
        reference: "Provérbios 18:10",
        book_name: "Provérbios",
        chapter: 18,
        verse: 10,
        text: "Torre forte é o nome do Senhor; para ela corre o justo, e está em alto refúgio.",
        contextReason: "Invocar o Nome do Senhor é entrar na fortaleza mais impenetrável do universo."
      }
    ]
  },
  {
    id: "gratidao-louvor",
    name: "Gratidão, Louvor e Alegria",
    emoji: "🎉",
    badge: "Celebração e Bênção",
    description: "Versículos para transbordar gratidão a Deus, louvar por Suas bênçãos e celebrar a vitória.",
    triggers: [
      "gratidao", "agradecer", "agradecido", "agradecida", "obrigado deus",
      "louvor", "louvar", "alegria", "vitoria", "bencao", "felicidade",
      "celebrar", "cantar ao senhor", "exultar", "grato", "grata"
    ],
    synonyms: [
      "rendei gracas", "bendize o minha alma", "jubilo", "acao de gracas",
      "magnificar", "cantico novo", "alegria do senhor"
    ],
    curatedVerses: [
      {
        reference: "1 Tessalonicenses 5:16-18",
        book_name: "1 Tessalonicenses",
        chapter: 5,
        verse: 16,
        text: "Regozijai-vos sempre. Orai sem cessar. Em tudo dai graças, porque esta é a vontade de Deus em Cristo Jesus para convosco.",
        contextReason: "A gratidão como estilo de vida que transforma o ambiente espiritual."
      },
      {
        reference: "Salmos 103:1-2",
        book_name: "Salmos",
        chapter: 103,
        verse: 1,
        text: "Bendiz, ó minha alma, ao Senhor, e tudo o que há em mim bendiga o seu santo nome. Bendiz, ó minha alma, ao Senhor, e não te esqueças de nenhum de seus benefícios.",
        contextReason: "Relembrar com louvor todas as misericórdias e milagres que Deus já fez."
      },
      {
        reference: "Neemias 8:10",
        book_name: "Neemias",
        chapter: 8,
        verse: 10,
        text: "Não vos entristeçais; porque a alegria do Senhor é a vossa força.",
        contextReason: "A verdadeira energia espiritual nasce da alegria imutável de pertencer a Deus."
      },
      {
        reference: "Salmos 118:24",
        book_name: "Salmos",
        chapter: 118,
        verse: 24,
        text: "Este é o dia que fez o Senhor; regozijemo-nos e alegremo-nos nele.",
        contextReason: "Cada novo dia é uma dádiva divina para celebrar a vida e o propósito."
      },
      {
        reference: "Filipenses 4:4",
        book_name: "Filipenses",
        chapter: 4,
        verse: 4,
        text: "Regozijai-vos sempre no Senhor; outra vez digo, regozijai-vos.",
        contextReason: "A exortação apostólica de manter o júbilo espiritual contínuo em Jesus."
      }
    ]
  },
  {
    id: "salvacao-graca",
    name: "Salvação, Graça e Esperança Eterna",
    emoji: "✝️",
    badge: "Cruz e Vida Eterna",
    description: "Versículos centrais sobre o amor infinito de Deus, o sacrifício redentor e a certeza da eternidade.",
    triggers: [
      "salvacao", "salvo", "salva", "vida eterna", "ceu", "cruz vazia", "graca",
      "amor de deus", "nascer de novo", "evangelho", "jesus salva", "redencao",
      "novo nascimento", "eternidade", "jesus cristo"
    ],
    synonyms: [
      "filho unigenito", "cre no senhor", "justificado", "ressurreicao",
      "caminho verdade e vida", "dom de deus"
    ],
    curatedVerses: [
      {
        reference: "João 3:16",
        book_name: "João",
        chapter: 3,
        verse: 16,
        text: "Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.",
        contextReason: "O ápice do Evangelho: a demonstração máxima do amor incondicional de Deus."
      },
      {
        reference: "Efésios 2:8-9",
        book_name: "Efésios",
        chapter: 2,
        verse: 8,
        text: "Porque pela graça sois salvos, por meio da fé; e isto não vem de vós, é dom de Deus. Não vem das obras, para que ninguém se glorie.",
        contextReason: "A salvação é um presente imerecido e irrevogável concedido pela graça do Pai."
      },
      {
        reference: "João 14:6",
        book_name: "João",
        chapter: 14,
        verse: 6,
        text: "Disse-lhe Jesus: Eu sou o caminho, e a verdade e a vida; ninguém vem ao Pai, senão por mim.",
        contextReason: "Jesus Cristo como a única ponte perfeita e viva de reconciliação com o Criador."
      },
      {
        reference: "Romanos 5:8",
        book_name: "Romanos",
        chapter: 5,
        verse: 8,
        text: "Mas Deus prova o seu amor para conosco, em que Cristo morreu por nós, sendo nós ainda pecadores.",
        contextReason: "Ele nos amou antes de qualquer merecimento, quando ainda estávamos perdidos."
      },
      {
        reference: "Romanos 10:9",
        book_name: "Romanos",
        chapter: 10,
        verse: 9,
        text: "A saber: Se com a tua boca confessares ao Senhor Jesus, e em teu coração creres que Deus o ressuscitou dentre os mortos, serás salvo.",
        contextReason: "O simples e poderoso passo de confissão e fé que sela o destino eterno."
      }
    ]
  },
  {
    id: "esperanca-futuro",
    name: "Esperança e Promessas de Deus",
    emoji: "🌅",
    badge: "Futuro e Promessa",
    description: "Versículos sobre o futuro abençoado, planos de paz e a esperança inabalável nas promessas do Senhor.",
    triggers: [
      "esperanca", "esperancas", "futuro", "promessa", "promessas", "sonhos",
      "visão de futuro", "projeto", "esperar em deus", "plano de deus", "horizonte"
    ],
    synonyms: ["pensamentos de paz", "ancora da alma", "heranca", "novo amanhecer", "fiel e o que prometeu"],
    curatedVerses: [
      {
        reference: "Jeremias 29:11",
        book_name: "Jeremias",
        chapter: 29,
        verse: 11,
        text: "Porque eu bem sei os pensamentos que tenho a vosso respeito, diz o Senhor; pensamentos de paz, e não de mal, para vos dar o fim que esperais.",
        contextReason: "Deus tem planos de paz e um futuro cheio de esperança desenhado para você."
      },
      {
        reference: "Romanos 15:13",
        book_name: "Romanos",
        chapter: 15,
        verse: 13,
        text: "Ora o Deus de esperança vos encha de todo o gozo e paz em crença, para que abundeis em esperança pela virtude do Espírito Santo.",
        contextReason: "O Espírito Santo enche nosso coração de paz e renova nossa esperança diária."
      },
      {
        reference: "Hebreus 10:23",
        book_name: "Hebreus",
        chapter: 10,
        verse: 23,
        text: "Retenhamos firmes a confissão da nossa esperança; porque fiel é o que prometeu.",
        contextReason: "Podemos confiar no amanhã porque Aquele que fez as promessas é 100% fiel."
      }
    ]
  },
  {
    id: "trabalho-profissao",
    name: "Trabalho, Profissão e Época de Semeadura",
    emoji: "💼",
    badge: "Trabalho e Excelência",
    description: "Versículos sobre dedicação, ética profissional, prosperidade no trabalho e colheita abençoada.",
    triggers: [
      "trabalho", "trabalhar", "emprego", "profissao", "carreira", "negocios",
      "empresa", "semeadura", "colheita", "esforco", "dedicacao no trabalho"
    ],
    synonyms: ["como ao senhor", "excelencia", "fruto do trabalho", "trabalhador", "honestidade"],
    curatedVerses: [
      {
        reference: "Colossenses 3:23-24",
        book_name: "Colossenses",
        chapter: 3,
        verse: 23,
        text: "E, tudo quanto fizerdes, fazei-o de todo o coração, como ao Senhor, e não aos homens, sabendo que recebereis do Senhor o galardão da herança.",
        contextReason: "Realizar o trabalho diário como uma oferta e serviço direto a Deus traz recompensa."
      },
      {
        reference: "Provérbios 14:23",
        book_name: "Provérbios",
        chapter: 14,
        verse: 23,
        text: "Em todo trabalho há proveito, mas ficar só no falar leva à pobreza.",
        contextReason: "A dedicação diligente e a ação prática geram frutos e prosperidade."
      }
    ]
  },
  {
    id: "paz-descanso",
    name: "Paz Interior e Descanso da Alma",
    emoji: "🍃",
    badge: "Sossego e Paz",
    description: "Versículos para acalmar a tempestade interior, encontrar serenidade e descansar em Deus.",
    triggers: [
      "paz interior", "descanso", "sossego", "calma", "tranquilidade",
      "descanse em deus", "aquietar a alma", "refrigério", "dormir em paz"
    ],
    synonyms: ["aquietai-vos", "aquietar", "aguas tranquilas", "pastos verdes", "dormir em seguranca"],
    curatedVerses: [
      {
        reference: "Salmos 4:8",
        book_name: "Salmos",
        chapter: 4,
        verse: 8,
        text: "Em paz também me deitarei e dormirei, porque só tu, Senhor, me fazes habitar em segurança.",
        contextReason: "A certeza da proteção divina concede um sono tranquilo e reparador."
      },
      {
        reference: "Salmos 46:10",
        book_name: "Salmos",
        chapter: 46,
        verse: 10,
        text: "Aquietai-vos, e sabei que eu sou Deus; serei exaltado entre os gentios; serei exaltado na terra.",
        contextReason: "Cessar a agitação e reconhecer o domínio supremo de Deus traz paz."
      }
    ]
  },
  {
    id: "paternidade-maternidade",
    name: "Maternidade, Paternidade e Filhos",
    emoji: "👶",
    badge: "Família e Criação",
    description: "Versículos de bênção sobre a missão de ser pai, mãe e educar a nova geração no amor de Deus.",
    triggers: [
      "maternidade", "paternidade", "criar filhos", "mãe", "pai", "bebe",
      "educacao dos filhos", "instruir o menino", "protecao dos filhos"
    ],
    synonyms: ["geracao eleita", "fruto do ventre", "heranca do senhor", "cuidado maternal"],
    curatedVerses: [
      {
        reference: "Provérbios 22:6",
        book_name: "Provérbios",
        chapter: 22,
        verse: 6,
        text: "Instrui o menino no caminho em que deve andar, e até quando envelhecer não se desviará dele.",
        contextReason: "O ensino dos caminhos de Deus na infância permanece para sempre na vida do filho."
      },
      {
        reference: "Salmos 128:3",
        book_name: "Salmos",
        chapter: 128,
        verse: 3,
        text: "A tua mulher será como a videira frutífera aos lados da tua casa; os teus filhos como plantas de oliveira ao redor da tua mesa.",
        contextReason: "A bênção da frutificação e da união dos filhos ao redor da mesa familiar."
      }
    ]
  },
  {
    id: "humildade-orgulho",
    name: "Humildade, Mansidão e Quebrantamento",
    emoji: "🌾",
    badge: "Humildade e Coração Puro",
    description: "Versículos sobre o valor de um coração humilde diante de Deus e a vitória sobre a soberba.",
    triggers: [
      "humildade", "humilde", "orgulho", "soberba", "vaidade", "quebrantamento",
      "mansidao", "coracao humilde", "arrogancia", "ser simples"
    ],
    synonyms: ["exalta os humildes", "resistira aos soberbos", "manso de coracao", "pobres de espirito"],
    curatedVerses: [
      {
        reference: "Tiago 4:6",
        book_name: "Tiago",
        chapter: 4,
        verse: 6,
        text: "Deus resiste aos soberbos, dá, porém, graça aos humildes.",
        contextReason: "A humildade atrai a graça e a atenção amorosa de Deus."
      },
      {
        reference: "Mateus 11:29",
        book_name: "Mateus",
        chapter: 11,
        verse: 29,
        text: "Tomai sobre vós o meu jugo, e aprendei de mim, que sou manso e humilde de coração; e encontrareis descanso para as vossas almas.",
        contextReason: "Seguir o exemplo de mansidão de Jesus renova o espírito."
      }
    ]
  },
  {
    id: "juventude-proposito",
    name: "Juventude, Vigor e Propósito",
    emoji: "🔥",
    badge: "Juventude e Força",
    description: "Versículos direcionados aos jovens para viverem com entusiasmo, pureza e foco no Reino.",
    triggers: [
      "jovem", "jovens", "juventude", "adolescente", "moço", "mocidade",
      "vigor da juventude", "escolhas da juventude", "força jovem"
    ],
    synonyms: ["vencestes o maligno", "lembra do teu criador", "exemplo dos fieis"],
    curatedVerses: [
      {
        reference: "1 Timóteo 4:12",
        book_name: "1 Timóteo",
        chapter: 4,
        verse: 12,
        text: "Ninguém despreze a tua mocidade; mas sê o exemplo dos fiéis, na palavra, no trato, no amor, no espírito, na fé, na pureza.",
        contextReason: "O jovem é chamado a ser modelo de fé, pureza e amor na sociedade."
      },
      {
        reference: "1 João 2:14",
        book_name: "1 João",
        chapter: 2,
        verse: 14,
        text: "Jovens, eu vos escrevi, porque sois fortes, e a palavra de Deus está em vós, e já vencestes o maligno.",
        contextReason: "A Palavra de Deus habitando no jovem concede força para vencer as tentações."
      }
    ]
  },
  {
    id: "paciencia-espera",
    name: "Paciência e Espera no Tempo de Deus",
    emoji: "⏳",
    badge: "Tempo Certo e Paciência",
    description: "Versículos para fortalecer a paciência durante o tempo de espera e amadurecimento.",
    triggers: [
      "paciencia", "espera", "esperar", "tempo de deus", "apressado", "ansiedade pelo tempo",
      "esperar no senhor", "perseverar", "longanimidade"
    ],
    synonyms: ["tudo tem o seu tempo", "esperai no senhor", "fruto da paciencia"],
    curatedVerses: [
      {
        reference: "Eclesiastes 3:1",
        book_name: "Eclesiastes",
        chapter: 3,
        verse: 1,
        text: "Tudo tem o seu tempo determinado, e há tempo para todo o propósito debaixo do céu.",
        contextReason: "Existe uma estação certa e perfeita designada por Deus para cada promessa."
      },
      {
        reference: "Salmos 40:1",
        book_name: "Salmos",
        chapter: 40,
        verse: 1,
        text: "Esperei com paciência no Senhor, e ele se inclinou para mim, e ouviu o meu clamor.",
        contextReason: "A paciência em Deus nunca é em vão; Ele escuta o clamor do coração."
      }
    ]
  },
  {
    id: "tentacao-vitoria",
    name: "Vitória sobre Tentações e Vícios",
    emoji: "🛡️",
    badge: "Libertação e Pureza",
    description: "Versículos de resistência às tentações do mundo e vitória sobre hábitos nocivos.",
    triggers: [
      "tentacao", "tentacoes", "vicio", "vicios", "pecar", "desejo da carne",
      "resisti ao diabo", "domínio próprio", "vencer o pecado"
    ],
    synonyms: ["escape", "fidelidade nas tentações", "sujeitai-vos a deus", "revestidos da armadura"],
    curatedVerses: [
      {
        reference: "1 Coríntios 10:13",
        book_name: "1 Coríntios",
        chapter: 10,
        verse: 13,
        text: "Não vos sobreveio tentação, senão humana; mas fiel é Deus, que não vos deixará tentar acima do que podeis, antes com a tentação dará também o escape, para que a possais suportar.",
        contextReason: "Deus sempre provê uma porta de saída e força para resistir a qualquer tentação."
      },
      {
        reference: "Tiago 4:7",
        book_name: "Tiago",
        chapter: 4,
        verse: 7,
        text: "Sujeitai-vos, pois, a Deus, resisti ao diabo, e ele fugirá de vós.",
        contextReason: "A submissão a Deus e a firmeza na verdade fazem o mal se afastar."
      }
    ]
  },
  {
    id: "amizade-comunhao",
    name: "Amizade Verdadeira e Comunhão",
    emoji: "🤝",
    badge: "Amizade e Irmandade",
    description: "Versículos sobre o valor dos amigos leais, união cristã e comunhão sincera.",
    triggers: [
      "amizade", "amigo", "amigos", "comunhao", "irmandade", "uniao",
      "amigo verdadeiro", "amigo leal", "irmãos em cristo"
    ],
    synonyms: ["amigo mais chegado que irmao", "em todo tempo ama o amigo", "ferro com ferro"],
    curatedVerses: [
      {
        reference: "Provérbios 17:17",
        book_name: "Provérbios",
        chapter: 17,
        verse: 17,
        text: "Em todo o tempo ama o amigo e na angústia nasce o irmão.",
        contextReason: "A verdadeira amizade se revela e se fortalece no momento da dificuldade."
      },
      {
        reference: "Salmos 133:1",
        book_name: "Salmos",
        chapter: 133,
        verse: 1,
        text: "Oh! quão bom e quão suave é que os irmãos vivam em união.",
        contextReason: "A comunhão em união atrai a bênção e a presença do Espírito Santo."
      }
    ]
  },
  {
    id: "lideranca-servico",
    name: "Liderança com Humildade de Servo",
    emoji: "👑",
    badge: "Liderança e Serviço",
    description: "Versículos sobre liderar com o exemplo de Cristo, servindo ao próximo com amor.",
    triggers: [
      "lideranca", "liderar", "lider", "servico", "servir", "exemplo",
      "pastor", "pastoreio", "ministerio", "guia espiritual"
    ],
    synonyms: ["o maior seja o que serve", "lavar os pes", "bom pastor"],
    curatedVerses: [
      {
        reference: "Mateus 20:26-28",
        book_name: "Mateus",
        chapter: 20,
        verse: 26,
        text: "Quem quiser tornar-se grande entre vós será esse o que vos sirva... assim como o Filho do Homem não veio para ser servido, mas para servir.",
        contextReason: "A verdadeira grandeza no Reino de Deus é medida pelo serviço humilde."
      }
    ]
  },
  {
    id: "justica-equidade",
    name: "Justiça Divina e Verdade",
    emoji: "⚖️",
    badge: "Justiça e Verdade",
    description: "Versículos sobre a justiça perfeita de Deus, defesa dos oprimidos e amor à verdade.",
    triggers: [
      "justica", "justo", "injustica", "verdade", "equidade", "defesa do oprimido",
      "juizo", "causa justa", "integridade"
    ],
    synonyms: ["corra a justica como rio", "deus de justica", "defende o orfao"],
    curatedVerses: [
      {
        reference: "Amós 5:24",
        book_name: "Amós",
        chapter: 5,
        verse: 24,
        text: "Corra, porém, o juízo como as águas, e a justiça como o ribeiro impetuoso.",
        contextReason: "Deus deseja que a justiça e a retidão fluam continuamente na vida em sociedade."
      },
      {
        reference: "Miqueias 6:8",
        book_name: "Miqueias",
        chapter: 6,
        verse: 8,
        text: "Ele te declarou, ó homem, o que é bom; e que é o que o Senhor pede de ti, senão que meças a justiça, e ames a misericórdia, e andes humildemente com o teu Deus?",
        contextReason: "O padrão divino para a vida: praticar a justiça, amar a misericórdia e andar com humildade."
      }
    ]
  },
  {
    id: "amor-agape",
    name: "O Amor Sacrificial de Deus (Ágape)",
    emoji: "❤️",
    badge: "Amor Incondicional",
    description: "Versículos sobre a profundeza e a imensidão do amor de Deus por cada um de nós.",
    triggers: [
      "amor de deus", "agape", "amor incondicional", "amor eterno", "deus e amor",
      "amar o proximo", "amor sacrificial"
    ],
    synonyms: ["1 joao 4", "amor que nao se acaba", "nada nos separara do amor"],
    curatedVerses: [
      {
        reference: "1 João 4:8",
        book_name: "1 João",
        chapter: 4,
        verse: 8,
        text: "Aquele que não ama não conhece a Deus; porque Deus é amor.",
        contextReason: "A essência de Deus é o amor puro e sacrificial."
      },
      {
        reference: "1 Coríntios 16:14",
        book_name: "1 Coríntios",
        chapter: 16,
        verse: 14,
        text: "Todas as vossas coisas sejam feitas com amor.",
        contextReason: "O amor deve ser a motivação de todas as ações do cristão."
      }
    ]
  },
  {
    id: "recomeco-transformacao",
    name: "Recomeço de Vida e Transformação",
    emoji: "🌱",
    badge: "Nova Criatura e Renovo",
    description: "Versículos para quem busca virar a página, renovar a mente e viver uma nova história.",
    triggers: [
      "recomeco", "recomeçar", "virar a pagina", "nova historia", "transformacao",
      "renovar a mente", "renovacao", "mudanca de vida"
    ],
    synonyms: ["nova criatura", "coisas velhas passaram", "transformai-vos pela renovacao"],
    curatedVerses: [
      {
        reference: "Romanos 12:2",
        book_name: "Romanos",
        chapter: 12,
        verse: 2,
        text: "E não sede conformados com este mundo, mas sede transformados pela renovação do vosso entendimento, para que experimenteis qual seja a boa, agradável, e perfeita vontade de Deus.",
        contextReason: "A transformação da vida começa com a renovação dos pensamentos pela Palavra."
      }
    ]
  },
  {
    id: "generosidade-doacao",
    name: "Generosidade, Dízimo e Oferta",
    emoji: "🎁",
    badge: "Generosidade e Coração Doador",
    description: "Versículos sobre abençoar outros, dizimar com fidelidade e semear com alegria.",
    triggers: [
      "generosidade", "dizimo", "dizimos", "oferta", "ofertar", "doacao",
      "coracao doador", "ajudar os necessitados", "semear"
    ],
    synonyms: ["deus ama ao que dá com alegria", "mais bem-aventurado e dar", "janelas do ceu"],
    curatedVerses: [
      {
        reference: "2 Coríntios 9:7",
        book_name: "2 Coríntios",
        chapter: 9,
        verse: 7,
        text: "Cada um contribua segundo propôs no seu coração; não com tristeza, ou por necessidade; porque Deus ama ao que dá com alegria.",
        contextReason: "A generosidade alegre e voluntária agrada profundamente ao Pai."
      }
    ]
  },
  {
    id: "adotados-filhos",
    name: "Identidade de Filho e Adoção Divina",
    emoji: "👑",
    badge: "Filho do Rei",
    description: "Versículos sobre o privilégio de ser chamado filho de Deus e herdeiro do Rei.",
    triggers: [
      "filho de deus", "filhos de deus", "adocao", "herdeiro", "co-herdeiro",
      "minha identidade", "quem eu sou em cristo", "aba pai"
    ],
    synonyms: ["espírito de adocao", "aba pai", "geracao eleita", "sacerdocio real"],
    curatedVerses: [
      {
        reference: "João 1:12",
        book_name: "João",
        chapter: 1,
        verse: 12,
        text: "Mas, a todos quantos o receberam, deu-lhes o poder de serem feitos filhos de Deus, aos que creem no seu nome.",
        contextReason: "Crer em Jesus te concede o status pleno de filho de Deus."
      },
      {
        reference: "Romanos 8:15",
        book_name: "Romanos",
        chapter: 8,
        verse: 15,
        text: "Porque não recebestes o espírito de escravidão, para outra vez estardes em temor, mas recebestes o Espírito de adoção de filhos, pelo qual clamamos: Aba, Pai.",
        contextReason: "Fomos adotados na família de Deus com amor e liberdade."
      }
    ]
  },
  {
    id: "idosos-velhice",
    name: "Terceira Idade e Legado Espiritual",
    emoji: "👴",
    badge: "Honra e Sabedoria",
    description: "Versículos de honra aos idosos, frutos na velhice e o valor da experiência de fé.",
    triggers: [
      "idoso", "idosos", "velhice", "terceira idade", "ancião", "cabelos brancos",
      "vovo", "vovoa", "legado dos idosos"
    ],
    synonyms: ["ainda na velhice darao frutos", "coroa de gloria", "cabelos grisalhos"],
    curatedVerses: [
      {
        reference: "Salmos 92:14",
        book_name: "Salmos",
        chapter: 92,
        verse: 14,
        text: "Na velhice ainda darão frutos; serão viçosos e florescentes.",
        contextReason: "A vida de quem anda com Deus continua frutífera e cheia de vigor espiritual na velhice."
      }
    ]
  },
  {
    id: "oracao-intercessao",
    name: "Oração e Intercessão Fervorosa",
    emoji: "🙏",
    badge: "Oração e Poder",
    description: "Versículos sobre o poder da oração contínua, intercessão por outros e intimidade.",
    triggers: [
      "oracao", "orar", "orando", "intercessao", "interceder", "clamor",
      "falar com deus", "quarto fechado", "orai sem cessar"
    ],
    synonyms: ["oracao do justo pode muito", "pedi e dar-se-vos-a", "buscar a face de deus"],
    curatedVerses: [
      {
        reference: "1 Tessalonicenses 5:17",
        book_name: "1 Tessalonicenses",
        chapter: 5,
        verse: 17,
        text: "Orai sem cessar.",
        contextReason: "Manter uma conversa viva e contínua com Deus em todos os momentos do dia."
      },
      {
        reference: "Mateus 6:6",
        book_name: "Mateus",
        chapter: 6,
        verse: 6,
        text: "Mas tu, quando orares, entra no teu quarto e, fechando a tua porta, ora a teu Pai que está em secreto; e teu Pai, que vê em secreto, te recompensará publicamente.",
        contextReason: "A intimidade sincera e secreta no quarto com o Pai gera frutos visíveis."
      }
    ]
  },
  {
    id: "santidade-pureza",
    name: "Santidade, Pureza e Domínio Próprio",
    emoji: "🕊️",
    badge: "Santidade e Pureza",
    description: "Versículos sobre viver em santidade, guardar o coração e ter pensamentos puros.",
    triggers: [
      "santidade", "santo", "pureza", "puro", "guardar o coracao", "mente pura",
      "dominio proprio", "temperanca", "viver para deus"
    ],
    synonyms: ["sedes santos", "puros de coracao", "renovacao do entendimento"],
    curatedVerses: [
      {
        reference: "1 Pedro 1:15-16",
        book_name: "1 Pedro",
        chapter: 1,
        verse: 15,
        text: "Mas, como é santo aquele que vos chamou, sede vós também santos em toda a vossa maneira de viver; porquanto está escrito: Sede santos, porque eu sou santo.",
        contextReason: "O chamado à vida consagrada em retidão imitando o caráter de Deus."
      }
    ]
  },
  {
    id: "alegria-refrigerio",
    name: "Alegria Inabalável e Refrigério",
    emoji: "😊",
    badge: "Alegria e Refrigério",
    description: "Versículos de alegria constante que independe das circunstâncias temporais.",
    triggers: [
      "alegria", "alegre", "sorriso", "refrigerio", "regosijo", "contentamento",
      "alegria da salvacao", "renovo de alegria"
    ],
    synonyms: ["alegria do senhor e a nossa forca", "regozijai-vos sempre"],
    curatedVerses: [
      {
        reference: "Salmos 16:11",
        book_name: "Salmos",
        chapter: 16,
        verse: 11,
        text: "Tu me farás ver a vereda da vida; na tua presença há fartura de alegrias; à tua direita há delícias perpetuamente.",
        contextReason: "Na presença de Deus encontramos a verdadeira e plena alegria."
      }
    ]
  },
  {
    id: "contentamento-paz",
    name: "Contentamento em Qualquer Situação",
    emoji: "🌾",
    badge: "Contentamento",
    description: "Versículos sobre ser grato e satisfeito tanto na fartura quanto na escassez.",
    triggers: [
      "contentamento", "satisfeito", "satisfacao", "escassez ou fartura",
      "aprender a viver com pouco", "gratidao constante"
    ],
    synonyms: ["aprendi a estar contente", "tudo posso naquele que me fortalece"],
    curatedVerses: [
      {
        reference: "Filipenses 4:11-12",
        book_name: "Filipenses",
        chapter: 4,
        verse: 11,
        text: "Não digo isto como por necessidade, porque já aprendi a contentar-me com o que tenho... Sei estar abatido, e sei também ter abundância.",
        contextReason: "O segredo da paz é encontrar nossa plenitude em Cristo independente das circunstâncias."
      }
    ]
  },
  {
    id: "unidade-concordia",
    name: "Unidade da Igreja e Concórdia",
    emoji: "⛪",
    badge: "Unidade e Paz",
    description: "Versículos sobre viver em harmonia no corpo de Cristo e evitar divisões.",
    triggers: [
      "unidade", "uniao da igreja", "corpo de cristo", "concordia", "paz entre todos",
      "mesmo sentimento", "viver em paz"
    ],
    synonyms: ["um so corpo", "um so espirito", "vincúlo da paz"],
    curatedVerses: [
      {
        reference: "Efésios 4:3",
        book_name: "Efésios",
        chapter: 4,
        verse: 3,
        text: "Procurando guardar a unidade do Espírito pelo vínculo da paz.",
        contextReason: "Preservar a comunhão e a paz com nossos irmãos é prioridade do Reino."
      }
    ]
  },
  {
    id: "coragem-testemunho",
    name: "Coragem para Testemunhar o Evangelho",
    emoji: "📢",
    badge: "Testemunho e Ide",
    description: "Versículos sobre ousadia para proclamar o amor de Cristo sem vergonha.",
    triggers: [
      "testemunho", "evangelizar", "ide", "pregar", "falar de jesus",
      "ousadia", "não me envergonho", "testemunhar"
    ],
    synonyms: ["poder do espirito santo", "ser-me-eis testemunhas", "sal da terra"],
    curatedVerses: [
      {
        reference: "Atos 1:8",
        book_name: "Atos",
        chapter: 1,
        verse: 8,
        text: "Mas sereis revestidos de poder, ao descer sobre vós o Espírito Santo, e ser-me-eis testemunhas tanto em Jerusalém... como até aos confins da terra.",
        contextReason: "O Espírito Santo concede coragem sobrenatural para falar de Jesus aos outros."
      }
    ]
  },
  {
    id: "consolo-deserto",
    name: "Consolo nos Desertos e Vales",
    emoji: "🌵",
    badge: "Presença no Deserto",
    description: "Versículos para quem passa por momentos de deserto espiritual e aflição.",
    triggers: [
      "deserto", "vale", "deserto espiritual", "secura", "momento dificil",
      "atravessando o vale", "provacao"
    ],
    synonyms: ["fontes no deserto", "deus do vale", "presenca na prova"],
    curatedVerses: [
      {
        reference: "Isaías 43:2",
        book_name: "Isaías",
        chapter: 43,
        verse: 2,
        text: "Quando passares pelas águas estarei contigo, e quando pelos rios, eles não te submergirão; quando passares pelo fogo, não te queimarás, nem a chama arderá em ti.",
        contextReason: "A presença de Deus te protege e te atravessa com segurança pelo deserto."
      }
    ]
  },
  {
    id: "libertacao-cadeias",
    name: "Libertação de Cadeias e Correntes",
    emoji: "🔗",
    badge: "Libertação e Vitória",
    description: "Versículos sobre a quebra de correntes espirituais e liberdade em Cristo.",
    triggers: [
      "libertacao", "libertar", "cadeias", "correntes", "muralhas", "vencer o mal",
      "livre em cristo", "quebra de maldição"
    ],
    synonyms: ["verdade vos libertara", "onde esta o espirito ha liberdade", "livre de verdade"],
    curatedVerses: [
      {
        reference: "João 8:36",
        book_name: "João",
        chapter: 8,
        verse: 36,
        text: "Se, pois, o Filho vos libertar, verdadeiramente sereis livres.",
        contextReason: "A libertação concedida por Jesus é completa, real e definitiva."
      }
    ]
  },
  {
    id: "fidelidade-constancia",
    name: "Fidelidade e Constância no Pouco e no Muito",
    emoji: "⭐",
    badge: "Fidelidade e Constância",
    description: "Versículos sobre ser fiel a Deus no cotidiano e perseverar sem esmorecer.",
    triggers: [
      "fidelidade", "fiel", "constancia", "fiel no pouco", "perseverar",
      "firmeza", "não esmorecer", "integridade"
    ],
    synonyms: ["fiel ate a morte", "sobre o muito te colocarei", "bem esta servo bom e fiel"],
    curatedVerses: [
      {
        reference: "Mateus 25:21",
        book_name: "Mateus",
        chapter: 25,
        verse: 21,
        text: "E o seu senhor lhe disse: Bem está, servo bom e fiel. Sobre o pouco foste fiel, sobre muito te colocarei; entra no gozo do teu senhor.",
        contextReason: "A fidelidade nas pequenas tarefas diárias abre portas para maiores responsabilidades."
      }
    ]
  },
  {
    id: "ensino-palavra",
    name: "Amor pelas Escrituras e Aprendizado",
    emoji: "📖",
    badge: "Estudo da Palavra",
    description: "Versículos sobre meditar na Bíblia dia e noite para ser bem-aventurado e próspero.",
    triggers: [
      "palavra de deus", "biblia", "escrituras", "estudo biblico", "aprender a palavra",
      "meditar na lei", "ler a biblia"
    ],
    synonyms: ["arvore junto ao rio", "palavra viva", "afiada mais que espada"],
    curatedVerses: [
      {
        reference: "Salmos 1:1-3",
        book_name: "Salmos",
        chapter: 1,
        verse: 1,
        text: "Bem-aventurado o homem que não anda segundo o conselho dos ímpios... Antes tem o seu prazer na lei do Senhor, e na sua lei medita de dia e de noite. Pois será como a árvore plantada junto a ribeiros de águas, a qual dá o seu fruto no seu tempo.",
        contextReason: "O prazer na Palavra de Deus torna a vida como árvore frutífera que nunca seca."
      }
    ]
  }
];

// ── 2. Utilitários de Normalização e Stemming Semântico ──
export function normalizeSemanticStr(str: string): string {
  if (!str) return "";
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOP_WORDS = new Set([
  "o", "a", "os", "as", "um", "uma", "uns", "umas",
  "de", "do", "da", "dos", "das", "em", "no", "na", "nos", "nas",
  "por", "para", "com", "como", "e", "ou", "que", "se",
  "meu", "minha", "meus", "minhas", "seu", "sua", "seus", "suas",
  "eu", "tu", "ele", "ela", "nos", "vos", "eles", "elas",
  "estou", "esta", "estamos", "estao", "sinto", "sentindo",
  "muito", "muita", "muitos", "muitas", "tao", "tanto", "tanta",
  "mais", "menos", "sobre", "quando", "onde", "porque", "por que",
  "ter", "tenho", "tem", "temos", "ha", "havia", "tinha",
  "vou", "vai", "vamos", "quero", "preciso", "ajuda", "me", "te"
]);

export function extractSemanticTokens(query: string): string[] {
  const norm = normalizeSemanticStr(query);
  if (!norm) return [];
  return norm
    .split(/\s+/)
    .filter(t => t.length > 1 && !STOP_WORDS.has(t));
}

// ── 3. Detector de Conceitos e Sentimentos ──
export function detectSemanticConcepts(query: string): {
  topConcept: SemanticConcept | null;
  matchedConcepts: Array<{ concept: SemanticConcept; score: number }>;
} {
  const normQuery = normalizeSemanticStr(query);
  if (!normQuery) {
    return { topConcept: null, matchedConcepts: [] };
  }

  const queryTokens = normQuery.split(/\s+/).filter(Boolean);
  const scoredList: Array<{ concept: SemanticConcept; score: number }> = [];

  for (const concept of SEMANTIC_CONCEPTS) {
    let score = 0;

    // Checagem de triggers diretos (frases completas ou termos de disparo)
    for (const trigger of concept.triggers) {
      const normTrigger = normalizeSemanticStr(trigger);
      if (!normTrigger) continue;

      if (normQuery === normTrigger) {
        score += 250;
      } else if (normQuery.includes(normTrigger)) {
        score += 160;
      } else {
        // Checagem token a token
        const triggerTokens = normTrigger.split(/\s+/);
        const allPresent = triggerTokens.every(t => normQuery.includes(t));
        if (allPresent && triggerTokens.length > 1) {
          score += 120;
        } else {
          for (const qToken of queryTokens) {
            if (qToken.length >= 3 && triggerTokens.includes(qToken)) {
              score += 50;
            } else if (qToken.length >= 5 && triggerTokens.some(t => t.startsWith(qToken))) {
              score += 35;
            }
          }
        }
      }
    }

    // Checagem de sinônimos teológicos expandidos
    for (const syn of concept.synonyms) {
      const normSyn = normalizeSemanticStr(syn);
      if (!normSyn) continue;

      if (normQuery === normSyn) {
        score += 100;
      } else if (normQuery.includes(normSyn) && normSyn.length >= 4) {
        score += 70;
      } else {
        const synTokens = normSyn.split(/\s+/);
        for (const qToken of queryTokens) {
          if (qToken.length >= 4 && synTokens.includes(qToken)) {
            score += 30;
          }
        }
      }
    }

    // Checagem de nome do conceito
    const normName = normalizeSemanticStr(concept.name);
    if (normQuery === normName) {
      score += 200;
    } else if (normQuery.includes(normName) && normName.length >= 5) {
      score += 140;
    }

    if (score >= 50) {
      scoredList.push({ concept, score });
    }
  }

  scoredList.sort((a, b) => b.score - a.score);

  return {
    topConcept: scoredList.length > 0 ? scoredList[0].concept : null,
    matchedConcepts: scoredList
  };
}

// ── 4. Motor de Busca Semântica em Versículos ──
export async function performSemanticBibleSearch(
  query: string,
  bibliaData?: any[]
): Promise<SemanticSearchResult> {
  const normQuery = normalizeSemanticStr(query);
  if (!normQuery) {
    return {
      detectedConcept: null,
      allMatchedConcepts: [],
      verses: [],
      totalMatches: 0,
      isConceptual: false
    };
  }

  const { topConcept, matchedConcepts } = detectSemanticConcepts(query);
  const isConceptual = topConcept !== null;
  const meaningfulTokens = extractSemanticTokens(query);

  const resultMap = new Map<string, SemanticVerseResult>();

  // A. Injeta versículos curados dos conceitos identificados com prioridade máxima
  if (topConcept) {
    for (const v of topConcept.curatedVerses) {
      const key = `${v.book_name.toLowerCase()}:${v.chapter}:${v.verse}`;
      resultMap.set(key, {
        book_name: v.book_name,
        chapter: v.chapter,
        verse: v.verse,
        text: v.text,
        reference: v.reference,
        score: 300,
        conceptId: topConcept.id,
        conceptName: topConcept.name,
        conceptEmoji: topConcept.emoji,
        contextReason: v.contextReason
      });
    }

    // Também adiciona os 2 primeiros versículos do segundo conceito mais relevante se houver
    if (matchedConcepts.length > 1) {
      const second = matchedConcepts[1].concept;
      for (const v of second.curatedVerses.slice(0, 2)) {
        const key = `${v.book_name.toLowerCase()}:${v.chapter}:${v.verse}`;
        if (!resultMap.has(key)) {
          resultMap.set(key, {
            book_name: v.book_name,
            chapter: v.chapter,
            verse: v.verse,
            text: v.text,
            reference: v.reference,
            score: 240,
            conceptId: second.id,
            conceptName: second.name,
            conceptEmoji: second.emoji,
            contextReason: v.contextReason
          });
        }
      }
    }
  }

  // B. Se tiver os dados da Bíblia Livre (offline JSON), faz varredura léxico-semântica ultra rápida
  if (bibliaData && Array.isArray(bibliaData) && bibliaData.length > 0) {
    const searchTerms: Array<{ term: string; weight: number }> = [];

    // Termos da query limpa
    for (const token of meaningfulTokens) {
      if (token.length >= 3) {
        searchTerms.push({ term: token, weight: 60 });
      }
    }

    // Termos sinônimos do conceito identificado
    if (topConcept) {
      for (const syn of topConcept.synonyms.slice(0, 5)) {
        const normSyn = normalizeSemanticStr(syn);
        if (normSyn.length >= 4 && !meaningfulTokens.includes(normSyn)) {
          searchTerms.push({ term: normSyn, weight: 35 });
        }
      }
    }

    if (searchTerms.length > 0) {
      let scannedMatches = 0;
      const MAX_LOCAL_SCAN_MATCHES = 30;

      for (const book of bibliaData) {
        if (!book.capitulos || !Array.isArray(book.capitulos)) continue;

        const bookName = book.nome || book.name || "Bíblia";

        for (let c = 0; c < book.capitulos.length; c++) {
          const chapterArr = book.capitulos[c];
          if (!Array.isArray(chapterArr)) continue;

          for (let v = 0; v < chapterArr.length; v++) {
            const verseText = chapterArr[v];
            if (!verseText || typeof verseText !== "string") continue;

            const normVerse = normalizeSemanticStr(verseText);
            let verseScore = 0;

            for (const { term, weight } of searchTerms) {
              if (normVerse.includes(term)) {
                verseScore += weight;
              }
            }

            if (verseScore > 0) {
              const chapNum = c + 1;
              const verseNum = v + 1;
              const key = `${bookName.toLowerCase()}:${chapNum}:${verseNum}`;

              if (resultMap.has(key)) {
                // Soma pontuação caso já tenha entrado nos curados
                const existing = resultMap.get(key)!;
                existing.score += verseScore;
              } else if (verseScore >= 50 && scannedMatches < MAX_LOCAL_SCAN_MATCHES) {
                resultMap.set(key, {
                  book_name: bookName,
                  chapter: chapNum,
                  verse: verseNum,
                  text: verseText,
                  reference: `${bookName} ${chapNum}:${verseNum}`,
                  score: verseScore,
                  conceptId: topConcept?.id,
                  conceptName: topConcept?.name,
                  conceptEmoji: topConcept?.emoji,
                  contextReason: topConcept ? `Versículo com princípios de ${topConcept.name.toLowerCase()}` : undefined
                });
                scannedMatches++;
              }
            }
          }
        }
      }
    }
  }

  // C. Ordena por pontuação de relevância semântica
  const sortedVerses = Array.from(resultMap.values()).sort((a, b) => b.score - a.score);

  return {
    detectedConcept: topConcept,
    allMatchedConcepts: matchedConcepts.map(m => m.concept),
    verses: sortedVerses,
    totalMatches: sortedVerses.length,
    isConceptual,
    searchSummary: topConcept
      ? `Reconhecido sentimento/tema: "${topConcept.name}" — Encontradas ${sortedVerses.length} passagens sagradas de fortalecimento.`
      : undefined
  };
}