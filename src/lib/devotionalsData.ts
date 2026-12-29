import { devotionalsEn } from "./devotionalsDataEn";
import { devotionalsExtraPt1 } from "./devotionalsExtraPt1";
import { devotionalsExtraPt2 } from "./devotionalsExtraPt2";
import { devotionalsExtraPt3 } from "./devotionalsExtraPt3";

export interface Devotional {
  id: number;
  title: string;
  verse: string;
  reference: string;
  category: string;
  meditation: string;
  prayer: string;
}

export const devotionals: Devotional[] = [
  // FÉ (1-10)
  {
    id: 1,
    title: "A Fé que Move Montanhas",
    verse: "Se tiverdes fé como um grão de mostarda, direis a este monte: Passa daqui para acolá, e ele passará.",
    reference: "Mateus 17:20",
    category: "Fé",
    meditation: "A fé não precisa ser gigante para operar milagres; ela precisa apenas ser viva. Um pequeno grão de mostarda tem em si o potencial de crescer e se tornar uma grande árvore. Assim também, uma pequena fé depositada no Deus Todo-Poderoso é capaz de desatar nós, abrir portas fechadas e acalmar as tempestades mais violentas do coração.",
    prayer: "Senhor, aumenta a minha fé hoje, mesmo que ela pareça pequena. Entrego em tuas mãos os montes de dificuldades diante de mim, confiando no teu poder soberano. Amém."
  },
  {
    id: 2,
    title: "Caminhando por Fé, Não por Vista",
    verse: "Porque andamos por fé, e não por vista.",
    reference: "2 Coríntios 5:7",
    category: "Fé",
    meditation: "Caminhar por vista significa depender das circunstâncias físicas ao nosso redor. Caminhar por fé significa olhar para as promessas eternas de Deus. Quando as circunstâncias dizem 'não', a fé olha para o Criador e diz 'Deus proverá'. Treine seus olhos espirituais para ver além das nuvens cinzentas.",
    prayer: "Pai celeste, ajuda-me a não ser guiado pelo medo do que vejo, mas pela certeza de quem Tu és. Guarda meus passos firmes na tua verdade. Amém."
  },
  {
    id: 3,
    title: "O Escudo da Fé",
    verse: "Tomando sobretudo o escudo da fé, com o qual podereis apagar todos os dardos inflamados do maligno.",
    reference: "Efésios 6:16",
    category: "Fé",
    meditation: "Todos os dias somos bombardeados por pensamentos de dúvida, medo, acusação e desânimo. A fé funciona como um escudo protetor que intercepta e apaga esses ataques antes que eles penetrem e firam nossa alma. Fortaleça sua mente meditando na Palavra de Deus.",
    prayer: "Deus zeloso, levanto hoje o escudo da fé sobre a minha mente e meu coração. Protege-me das mentiras do inimigo e enche-me de tua verdade absoluta. Amém."
  },
  {
    id: 4,
    title: "A Certeza das Coisas que Não se Veem",
    verse: "Ora, a fé é o firme fundamento das coisas que se esperam, e a prova das coisas que se não veem.",
    reference: "Hebreus 11:1",
    category: "Fé",
    meditation: "A fé é a ponte entre o reino invisível de Deus e a nossa realidade visível. Ela nos dá a garantia interna de que Deus está trabalhando nos bastidores, mesmo quando nada parece estar acontecendo. É a certeza absoluta de que as promessas de Deus são reais e imutáveis.",
    prayer: "Senhor Deus, obrigado porque o invisível aos meus olhos é perfeitamente conhecido por Ti. Descanso na certeza de que Tu estás agindo em meu favor. Amém."
  },
  {
    id: 5,
    title: "A Fé no Tempo da Prova",
    verse: "Sabendo que a prova da vossa fé produz a paciência.",
    reference: "Tiago 1:3",
    category: "Fé",
    meditation: "Ninguém gosta de passar por provações, mas elas exercem um papel crucial em nosso amadurecimento espiritual. Uma fé que nunca passou por testes não pode ser plenamente provada. O fogo da provação purifica o ouro da nossa fé, removendo as impurezas e gerando perseverança espiritual.",
    prayer: "Pai Amado, dá-me paciência e firmeza durante as provações. Que minha fé saia fortalecida e purificada de cada momento de desafio. Amém."
  },
  {
    id: 6,
    title: "Firme no Fundamento Correto",
    verse: "Todo aquele, pois, que escuta estas minhas palavras, e as pratica, assemelhá-lo-ei ao homem prudente, que edificou a sua casa sobre a rocha.",
    reference: "Mateus 7:24",
    category: "Fé",
    meditation: "A rocha inabalável é a Palavra de Cristo. Quando edificamos nossas vidas na obediência e na fé prática das Escrituras, as chuvas de problemas e os ventos de crises podem soprar com toda força, mas nossa estrutura espiritual permanecerá intacta e firme.",
    prayer: "Jesus Cristo, Rocha da minha salvação, ajuda-me a praticar os teus ensinamentos diariamente, para que minha vida seja espiritualmente inabalável. Amém."
  },
  {
    id: 7,
    title: "O Justo Viverá da Fé",
    verse: "Mas o justo viverá da fé; e, se ele recuar, a minha alma não terá prazer nele.",
    reference: "Hebreus 10:38",
    category: "Fé",
    meditation: "A vida de fé não é um evento isolado ou uma emoção de momento, mas um estilo de vida diário. Viver da fé significa tomar decisões, falar, agir e planejar o futuro confiando que Deus está no comando, sem retroceder diante das barreiras do caminho.",
    prayer: "Deus eterno, capacita-me a caminhar com integridade e fé inabalável todos os dias, sem olhar para trás ou desanimar com os obstáculos. Amém."
  },
  {
    id: 8,
    title: "A Fé que Agrada a Deus",
    verse: "Sem fé é impossível agradar-lhe; porque é necessário que aquele que se aproxima de Deus creia que ele existe, e que é galardoador dos que o buscam.",
    reference: "Hebreus 11:6",
    category: "Fé",
    meditation: "Deus não busca perfeição religiosa ou rituais vazios, Ele busca corações que creiam verdadeiramente em Sua existência e em Sua bondade ativa. Quando você se aproxima de Deus em oração, faça-o sabendo que Ele ouve e recompensa os que o buscam com sinceridade.",
    prayer: "Pai Celestial, eu creio na tua presença e no teu amor recompensador. Aproximo-me de Ti com o coração aberto, buscando a tua face hoje. Amém."
  },
  {
    id: 9,
    title: "Deus é o Nosso Refúgio",
    verse: "O Senhor é a minha luz e a minha salvação; a quem temerei? O Senhor é a força da minha vida; de quem me recearei?",
    reference: "Salmos 27:1",
    category: "Fé",
    meditation: "O medo paralisa, mas a fé liberta. Quando reconhecemos que o próprio Criador do universo é a nossa luz pessoal e a fortaleza da nossa existência, os temores perdem o poder sobre nós. Não há treva ou adversidade que possa prevalecer contra a luz do Senhor.",
    prayer: "Senhor, Tu és o meu porto seguro. Afasta de mim todo espírito de medo e ansiedade, e preenche-me com a tua coragem e paz divina. Amém."
  },
  {
    id: 10,
    title: "Olhando para o Autor da Fé",
    verse: "Olhando para Jesus, autor e consumador da fé.",
    reference: "Hebreus 12:2",
    category: "Fé",
    meditation: "Se olharmos para as nossas próprias limitações ou para as falhas dos outros, ficaremos desapontados. A chave para manter a fé ativa é manter os olhos fixos em Jesus. Ele começou a boa obra em nós e Ele mesmo a completará perfeitamente.",
    prayer: "Jesus, ajusta o foco dos meus olhos hoje. Que eu olhe somente para Ti, encontrando em tua vida o exemplo perfeito e a fonte da minha força. Amém."
  },

  // AMOR (11-20)
  {
    id: 11,
    title: "O Amor que Tudo Sofre",
    verse: "O amor é sofredor, é benigno; o amor não é invejoso; o amor não trata com leviandade, não se envaidece.",
    reference: "1 Coríntios 13:4",
    category: "Amor",
    meditation: "O verdadeiro amor, conforme descrito pela Bíblia, não é um sentimento instável, mas uma decisão ativa da vontade. Ele se expressa através da paciência, da bondade prática e do respeito mútuo. Amar significa colocar o bem do outro acima do nosso próprio egoísmo.",
    prayer: "Deus de amor, ensina-me a amar as pessoas ao meu redor com paciência e benignidade. Remove do meu coração todo egoísmo, inveja ou orgulho. Amém."
  },
  {
    id: 12,
    title: "A Prova Máxima do Amor",
    verse: "Ninguém tem maior amor do que este: de dar alguém a sua vida pelos seus amigos.",
    reference: "João 15:13",
    category: "Amor",
    meditation: "Jesus demonstrou o amor não apenas com palavras bonitas, mas entregando-se voluntariamente na cruz. Esse sacrifício nos mostra o valor que temos para Ele. O amor de Deus é sacrificial, incondicional e totalmente focado em nossa salvação e restauração.",
    prayer: "Jesus amado, obrigado por me amar a ponto de entregar a tua vida por mim na cruz. Ajuda-me a refletir esse amor sacrificial nas minhas relações cotidianas. Amém."
  },
  {
    id: 13,
    title: "O Perfeito Amor Lança Fora o Medo",
    verse: "No amor não há temor, antes o perfeito amor lança fora o temor.",
    reference: "1 João 4:18",
    category: "Amor",
    meditation: "O medo nos faz sentir inseguros e ameaçados. No entanto, quando compreendemos e aceitamos o amor perfeito e incondicional que o Pai tem por nós, a segurança espiritual toma o lugar do medo. Sabemos que estamos seguros nas mãos de quem nos ama infinitamente.",
    prayer: "Pai Celestial, inunda-me com o teu amor perfeito hoje. Que esse amor dissipe todo medo do futuro, da rejeição ou do fracasso. Amém."
  },
  {
    id: 14,
    title: "Amando com Atitudes Práticas",
    verse: "Meus filhinhos, não amemos de palavra, nem de língua, mas por obra e em verdade.",
    reference: "1 João 3:18",
    category: "Amor",
    meditation: "Falar sobre amor é fácil; demonstrá-lo exige esforço prático. O evangelho nos desafia a transformar nossas palavras de afeto em atitudes reais de serviço, apoio emocional e generosidade material. O amor verdadeiro deixa pegadas de bondade por onde passa.",
    prayer: "Senhor Deus, abre meus olhos para as necessidades práticas daqueles ao meu redor hoje. Que minhas ações demonstrem o teu amor de forma tangível. Amém."
  },
  {
    id: 15,
    title: "O Vínculo da Perfeição",
    verse: "E, sobre tudo isto, revesti-vos de amor, que é o vínculo da perfeição.",
    reference: "Colossenses 3:14",
    category: "Amor",
    meditation: "Podemos ter talentos brilhantes, conhecimento profundo e grandes realizações, mas sem o amor, tudo se torna vazio. O amor é como a vestimenta que coroa e une todas as outras virtudes cristãs, trazendo harmonia e equilíbrio completo às nossas vidas.",
    prayer: "Deus compassivo, que eu me revista de amor todas as manhãs. Que minhas palavras e reações sejam guiadas por esse vínculo perfeito de união. Amém."
  },
  {
    id: 16,
    title: "Amar como Fomos Amados",
    verse: "Um novo mandamento vos dou: Que vos ameis uns aos outros; como eu vos amei a vós, que também vós uns aos outros vos ameis.",
    reference: "João 13:34",
    category: "Amor",
    meditation: "O padrão para o nosso amor ao próximo não é o nosso sentimento humano, mas a forma perfeita como Jesus nos amou: com graça, paciência, perdão sem limites e entrega total. Esse amor mútuo é o maior testemunho que podemos dar ao mundo.",
    prayer: "Senhor, capacita-me a amar as pessoas exatamente como Tu me amaste, perdoando quando necessário e estendendo a mão com misericórdia. Amém."
  },
  {
    id: 17,
    title: "O Amor de Deus é Eterno",
    verse: "Com amor eterno te amei; por isso, com benignidade te atraí.",
    reference: "Jeremias 31:3",
    category: "Amor",
    meditation: "Os amores humanos podem falhar, mudar ou esfriar, mas o amor de Deus é uma constante universal eterna. Ele nos amou antes de fazermos qualquer coisa para merecer e continua nos amando com uma fidelidade que nunca se esgota ao longo do tempo.",
    prayer: "Pai Amado, obrigado por me amar com um amor que nunca falha e nunca muda. Descanso hoje na doce segurança do teu infinito afeto. Amém."
  },
  {
    id: 18,
    title: "A Essência Divina",
    verse: "Aquele que não ama não conhece a Deus; porque Deus é amor.",
    reference: "1 João 4:8",
    category: "Amor",
    meditation: "Deus não apenas pratica o amor; Ele é a própria definição e essência do amor. Consequentemente, nossa comunhão real com Deus é validada pelo quanto permitimos que o amor flua de nós para os nossos semelhantes, transformando o ambiente ao redor.",
    prayer: "Deus Santo, que és a própria fonte de amor, flui através de mim hoje. Que minha vida reflita a tua natureza amorosa e compassiva para todos. Amém."
  },
  {
    id: 19,
    title: "O Amor que Perdoa as Falhas",
    verse: "O amor cobre uma multidão de pecados.",
    reference: "1 Pedro 4:8",
    category: "Amor",
    meditation: "O amor não se alegra com o erro alheio nem expõe as fraquezas dos outros para humilhar. Em vez disso, o amor prefere perdoar, cobrir com misericórdia e buscar a restauração. Perdoar é libertar o outro e libertar a si mesmo do peso do rancor.",
    prayer: "Senhor misericordioso, dá-me um coração pronto para perdoar e esquecer as ofensas. Que o amor prevaleça sobre qualquer mágoa no meu coração. Amém."
  },
  {
    id: 20,
    title: "Nada Pode nos Separar",
    verse: "Quem nos separará do amor de Cristo? A tribulação, ou a angústia, ou a perseguição, ou a fome, ou a nudez, ou o perigo, ou a espada?",
    reference: "Romanos 8:35",
    category: "Amor",
    meditation: "Nenhuma crise financeira, doença, perda ou desafio emocional é forte o suficiente para nos afastar do amor protetor de Cristo. Estamos firmemente guardados sob os Seus cuidados eternos e, em todas as dificuldades, somos mais do que vencedores.",
    prayer: "Obrigado, Jesus, por teu amor inabalável que me protege de todas as tempestades. Sinto-me seguro e amparado debaixo das tuas asas hoje. Amém."
  },

  // PAZ (21-30)
  {
    id: 21,
    title: "A Paz que Excede o Entendimento",
    verse: "E a paz de Deus, que excede todo o entendimento, guardará os vossos corações e os vossos sentimentos em Cristo Jesus.",
    reference: "Filipenses 4:7",
    category: "Paz",
    meditation: "A paz do mundo depende de circunstâncias favoráveis. A paz de Deus se manifesta em meio ao caos. É uma tranquilidade sobrenatural que não faz sentido lógico para quem olha de fora, mas que estabelece uma fortaleza protetora sobre as nossas emoções.",
    prayer: "Pai amado, derrama sobre mim a tua paz incompreensível hoje. Guarda minhas emoções e pensamentos firmes e serenos em Cristo Jesus. Amém."
  },
  {
    id: 22,
    title: "A Paz do Senhor Como Herança",
    verse: "Deixo-vos a paz, a minha paz vos dou; não vo-la dou como o mundo a dá. Não se turbe o vosso coração, nem se atemorize.",
    reference: "João 14:27",
    category: "Paz",
    meditation: "Antes de ir para a cruz, Jesus deixou um presente inestimável para os Seus discípulos: a Sua própria paz. Não é uma ausência de problemas externos, mas a presença constante e consoladora do Espírito Santo habitando dentro de nós em cada momento.",
    prayer: "Obrigado, Jesus, pelo presente da tua paz. Decido hoje não permitir que o medo ou a perturbação controlem minhas decisões e atitudes. Amém."
  },
  {
    id: 23,
    title: "Em Paz me Deitarei e Dormirei",
    verse: "Em paz me deitarei e dormirei, porque só tu, Senhor, me fazes habitar em segurança.",
    reference: "Salmos 4:8",
    category: "Paz",
    meditation: "A insônia muitas vezes é o reflexo de uma mente sobrecarregada por preocupações e ansiedades. Quando entregamos nosso amanhã nas mãos Daquele que nunca dorme, podemos descansar o corpo e a mente na mais absoluta e doce segurança espiritual.",
    prayer: "Senhor, entrego todas as minhas preocupações do dia em tuas mãos. Concede-me uma noite de sono reparador e em paz absoluta sob tua guarda. Amém."
  },
  {
    id: 24,
    title: "O Castigo que nos Trouxe a Paz",
    verse: "Mas ele foi ferido por causa das nossas transgressões... o castigo que nos traz a paz estava sobre ele.",
    reference: "Isaías 53:5",
    category: "Paz",
    meditation: "Nossa reconciliação com Deus custou um preço altíssimo. Jesus levou sobre si a condenação dos nossos pecados para que hoje pudéssemos usufruir de livre acesso ao Pai e de paz real na nossa consciência espiritual. Viva com alegria essa paz conquistada na cruz.",
    prayer: "Jesus, obrigado pelo sacrifício glorioso que me deu acesso à verdadeira paz com o Pai. Celebro a redenção e o perdão que tenho em Ti. Amém."
  },
  {
    id: 25,
    title: "Ele Conduz às Águas Tranquilas",
    verse: "Guia-me mansamente a águas tranquilas. Refrigera a minha alma.",
    reference: "Salmos 23:2-3",
    category: "Paz",
    meditation: "O Bom Pastor sabe quando nossa alma está cansada e estressada pela rotina pesada. Ele nos convida a pausar a correria e a nos deixarmos ser guiados por Ele para pastos verdejantes e fontes de águas tranquilas, onde nossa alma é restaurada e reenergizada.",
    prayer: "Meu Bom Pastor, guia-me hoje a esses momentos de quietude espiritual. Restaura minhas forças e traz refrigério para a minha alma cansada. Amém."
  },
  {
    id: 26,
    title: "Confiar Produz Paz Perfeita",
    verse: "Tu conservarás em paz aquele cuja mente está firme em ti; porque ele confia em ti.",
    reference: "Isaías 26:3",
    category: "Paz",
    meditation: "Nossa mente se assemelha ao leme de um navio: se estiver fixa nos problemas, seremos jogados pelas ondas da ansiedade. Se estiver fixada na grandeza, fidelidade e amor de Deus, navegaremos em águas de paz perfeita e constante, independentemente do tempo.",
    prayer: "Deus Altíssimo, decido fixar meus pensamentos na tua fidelidade e grandeza hoje. Mantém minha mente em paz enquanto confio em Ti. Amém."
  },
  {
    id: 27,
    title: "O Senhor da Paz Convosco",
    verse: "Ora, o mesmo Senhor da paz vos dê sempre paz de toda maneira.",
    reference: "2 Tessalonicenses 3:16",
    category: "Paz",
    meditation: "O desejo do apóstolo Paulo para a igreja era que eles experimentassem paz de todas as maneiras e em todas as situações possíveis. Deus deseja inundar sua casa, seu trabalho, sua mente e seus relacionamentos com a Sua harmonia celestial inigualável.",
    prayer: "Senhor da Paz, rogo que derrames a tua paz sobre a minha família, meus negócios e minha mente hoje, de todas as formas possíveis. Amém."
  },
  {
    id: 28,
    title: "Segurança à Sombra do Onipotente",
    verse: "Aquele que habita no esconderijo do Altíssimo, à sombra do Onipotente descansará.",
    reference: "Salmos 91:1",
    category: "Paz",
    meditation: "Há um lugar espiritual de proteção e paz profunda chamado 'esconderijo do Altíssimo'. É um abrigo seguro onde as tempestades da vida não podem nos atingir no espírito. Habitar ali exige intimidade diária através da oração e da adoração sincera.",
    prayer: "Pai Amado, escolho habitar no teu esconderijo hoje. Encontro meu descanso seguro e minha paz profunda à sombra da tua presença protetora. Amém."
  },
  {
    id: 29,
    title: "Promover a Paz Traz Felicidade",
    verse: "Bem-aventurados os pacificadores, porque eles serão chamados filhos de Deus.",
    reference: "Mateus 5:9",
    category: "Paz",
    meditation: "Ser pacificador é mais do que apenas evitar brigas; é ser um agente ativo de reconciliação, perdão e harmonia nos ambientes em que frequentamos. Quando promovemos a paz nas nossas palavras e atitudes, refletimos diretamente o caráter do nosso Pai.",
    prayer: "Senhor, faz-me um canal da tua paz hoje. Onde houver discórdia ou ressentimento, que eu possa levar palavras de perdão e união. Amém."
  },
  {
    id: 30,
    title: "Segurança no Vale Escuro",
    verse: "Ainda que eu andasse pelo vale da sombra da morte, não temeria mal algum, porque tu estás comigo.",
    reference: "Salmos 23:4",
    category: "Paz",
    meditation: "O vale escuro é uma realidade temporária na jornada humana, mas a paz permanece porque a presença do Pastor é contínua. Ele não nos abandona no momento de escuridão; Sua vara e Seu cajado nos protegem, guiam e nos dão profundo consolo na alma.",
    prayer: "Senhor, mesmo nos dias difíceis em que tudo parece escuro ao meu redor, confio plenamente que estás comigo e que me guiarás para a luz. Amém."
  },

  // FORÇA (31-40)
  {
    id: 31,
    title: "Força Para os Cansados",
    verse: "Dá força ao cansado, e multiplica as forças ao que não tem nenhum vigor.",
    reference: "Isaías 40:29",
    category: "Força",
    meditation: "Deus não exige que sejamos fortes o tempo todo por nós mesmos. Pelo contrário, Ele se especializa em restaurar os cansados e recarregar as energias daqueles que chegaram ao limite das suas próprias capacidades humanas. Aceite a força divina hoje.",
    prayer: "Pai compassivo, confesso que me sinto cansado e sem forças físicas ou emocionais. Multiplica minhas forças hoje segundo a tua promessa. Amém."
  },
  {
    id: 32,
    title: "Como Águias que Voam Alto",
    verse: "Mas os que esperam no Senhor renovarão as suas forças; subirão com asas como águias; correrão, e não se cansarão; caminharão, e não se fatigarão.",
    reference: "Isaías 40:31",
    category: "Força",
    meditation: "A palavra chave aqui é 'esperar'. Esperar em Deus não é uma atitude passiva de preguiça, mas uma postura ativa de confiança inabalável. Aqueles que gastam tempo na presença do Senhor recebem uma renovação diária e conseguem voar acima das crises do mundo.",
    prayer: "Senhor, escolho esperar pacientemente em Ti hoje. Renova minhas forças espirituais e físicas para que eu possa voar alto e caminhar firme. Amém."
  },
  {
    id: 33,
    title: "Tudo Posso em Cristo",
    verse: "Tudo posso naquele que me fortalece.",
    reference: "Filipenses 4:13",
    category: "Força",
    meditation: "Muitas vezes usamos esse versículo de forma triunfalista, mas o contexto de Paulo era sobre passar por escassez ou abundância mantendo o contentamento. O fortalecimento de Cristo nos capacita a enfrentar qualquer fase da vida com dignidade, fé e integridade.",
    prayer: "Senhor Jesus, derrama sobre mim a tua capacitação sobrenatural hoje para que eu enfrente com alegria e integridade todo e qualquer desafio. Amém."
  },
  {
    id: 34,
    title: "A Alegria do Senhor é a Nossa Força",
    verse: "Não vos entristeçais, porque a alegria do Senhor é a vossa força.",
    reference: "Neemias 8:10",
    category: "Força",
    meditation: "A tristeza profunda drena nossa energia vital física e emocional. A verdadeira alegria, que provém de saber que somos amados, perdoados e guardados por Deus, atua como um tônico revigorante que nos enche de ânimo novo e força para seguir em frente na jornada.",
    prayer: "Pai Amado, inunda meu ser com a tua alegria celestial hoje. Que esse contentamento divino seja o meu combustível e a minha fortaleza diária. Amém."
  },
  {
    id: 35,
    title: "Sê Forte e Corajoso",
    verse: "Não to mandei eu? Sê forte e corajoso; não temas, nem te espantes, porque o Senhor, teu Deus, é contigo por onde quer que andares.",
    reference: "Josué 1:9",
    category: "Força",
    meditation: "Josué tinha a imensa tarefa de liderar uma nação inteira rumo à Terra Prometida. A ordem de Deus foi clara: coragem e força. O motivo da coragem não estava nas habilidades militares de Josué, mas na presença constante do Deus Todo-Poderoso ao seu lado.",
    prayer: "Senhor, assumo hoje o compromisso de ser forte e corajoso. Afasto o medo e avanço rumo às tuas promessas, sabendo que caminhas comigo. Amém."
  },
  {
    id: 36,
    title: "O Senhor é o Meu Escudo",
    verse: "O Senhor é a minha força e o meu escudo; nele confiou o meu coração, e fui socorrido; pelo que o meu coração salta de prazer.",
    reference: "Salmos 28:7",
    category: "Força",
    meditation: "Ter a Deus como força significa que não estamos desamparados nas batalhas diárias. Ter a Ele como escudo significa que somos ativamente protegidos de perigos. O resultado dessa maravilhosa confiança é um coração grato e transbordante de alegria pura.",
    prayer: "Deus Poderoso, Tu és minha fortaleza impenetrável e o meu defensor. Agradeço hoje por teu socorro sempre presente nas horas difíceis. Amém."
  },
  {
    id: 37,
    title: "O Poder Aperfeiçoado na Fraqueza",
    verse: "E disse-me: A minha graça te basta, porque o meu poder se aperfeiçoa na fraqueza.",
    reference: "2 Coríntios 12:9",
    category: "Força",
    meditation: "Quando achamos que somos autossuficientes, não deixamos espaço para o agir de Deus. Mas quando reconhecemos nossas limitações e fraquezas sinceras, o poder sobrenatural de Deus encontra o canal perfeito para se manifestar com toda glória em nós.",
    prayer: "Senhor Jesus, tua graça me basta por completo. Que o teu poder se manifeste poderosamente através das minhas limitações e fraquezas hoje. Amém."
  },
  {
    id: 38,
    title: "Fortalecidos no Homem Interior",
    verse: "Para que... vos conceda que sejais corroborados com poder pelo seu Espírito no homem interior.",
    reference: "Efésios 3:16",
    category: "Força",
    meditation: "Muitas vezes cuidamos excessivamente do nosso corpo exterior, mas negligenciamos nossa saúde e vigor espiritual. O Espírito Santo deseja fortalecer o nosso 'homem interior' diariamente, dando-nos vigor moral, paz mental e convicção firme de fé.",
    prayer: "Espírito Santo de Deus, sopra vigor e poder sobre a minha alma hoje. Fortalece o meu espírito para que eu resista a todas as tentações e pressões. Amém."
  },
  {
    id: 39,
    title: "O Senhor Dá Força ao Seu Povo",
    verse: "O Senhor dará força ao seu povo; o Senhor abençoará o seu povo com paz.",
    reference: "Salmos 29:11",
    category: "Força",
    meditation: "Deus não é um espectador indiferente à nossa caminhada. Ele derrama força soberana sobre o Seu povo e nos coroa com a Sua paz celestial inabalável. Temos a herança divina do fortalecimento espiritual e da quietude emocional garantida em Sua Palavra.",
    prayer: "Deus de Israel, recebo hoje a tua força sobrenatural e a tua bênção de paz sobre a minha vida, minha casa e todos os meus projetos. Amém."
  },
  {
    id: 40,
    title: "Fortalecei-vos no Senhor",
    verse: "No demais, irmãos meus, fortalecei-vos no Senhor e na força do seu poder.",
    reference: "Efésios 6:10",
    category: "Força",
    meditation: "As batalhas espirituais não podem ser travadas com armas humanas. Nossa força deve vir diretamente da nossa união com o Senhor e do revestimento do Seu Espírito. Permaneça conectado à videira verdadeira para receber a energia diária espiritual.",
    prayer: "Senhor Deus, eu me conecto a Ti hoje. Revisto-me da tua força divina e da tua armadura espiritual para vencer todos os ataques do dia. Amém."
  },

  // GRATIDÃO (41-50)
  {
    id: 41,
    title: "Em Tudo Dai Graças",
    verse: "Em tudo dai graças, porque esta é a vontade de Deus em Cristo Jesus para convosco.",
    reference: "1 Tessalonicenses 5:18",
    category: "Gratidão",
    meditation: "Dar graças em tudo não significa agradecer pelo mal em si, mas sim manter uma atitude de gratidão a Deus apesar das circunstâncias ruins. É saber que Ele é soberano e pode transformar qualquer situação adversa em bênção e crescimento espiritual.",
    prayer: "Deus soberano, mesmo diante dos desafios de hoje, escolho te dar graças porque sei que estás no controle de cada detalhe da minha vida. Amém."
  },
  {
    id: 42,
    title: "Bendize, ó Minha Alma, ao Senhor",
    verse: "Bendize, ó minha alma, ao Senhor, e não te esqueças de nenhum de seus benefícios.",
    reference: "Salmos 103:2",
    category: "Gratidão",
    meditation: "A nossa mente tem uma tendência natural a se esquecer das bênçãos recebidas e focar apenas nas queixas atuais. Faça um esforço consciente hoje para listar as orações respondidas, os livramentos invisíveis e o sustento diário que Deus tem te dado.",
    prayer: "Minha alma bendiz ao Senhor hoje! Obrigado por tua fidelidade diária, pelo pão na mesa, pela saúde e por tantos livramentos concedidos. Amém."
  },
  {
    id: 43,
    title: "Entrando com Ações de Graças",
    verse: "Entrai pelas portas dele com louvor, e em seus átrios com hinos; louvai-o, e bendizei o seu nome.",
    reference: "Salmos 100:4",
    category: "Gratidão",
    meditation: "A nossa oração não deve começar com uma lista de pedidos egoístas, mas com um coração transbordante de gratidão e louvor por quem Deus é. A ação de graças abre as portas da percepção da doce presença do Espírito Santo ao nosso redor.",
    prayer: "Senhor maravilhoso, entro em tua presença louvando o teu santo nome. Tu és bom, fiel e misericordioso de geração em geração. Amém."
  },
  {
    id: 44,
    title: "Transbordando em Ações de Graças",
    verse: "Arraigados e edificados nele, e confirmados na fé, assim como fostes ensinados, crescendo nela com ações de graças.",
    reference: "Colossenses 2:7",
    category: "Gratidão",
    meditation: "Uma fé madura e enraizada em Cristo sempre se expressa através de uma gratidão abundante. Quanto mais conhecemos o amor do Salvador, mais motivos descobrimos para agradecer diariamente, tornando nossa vida mais leve, produtiva e feliz.",
    prayer: "Jesus amado, firma minhas raízes em Ti hoje. Que meu coração transborde em ações de graças genuínas e contínuas por tua obra em minha vida. Amém."
  },
  {
    id: 45,
    title: "A Gratidão Guarda o Coração",
    verse: "Não estejais inquietos por coisa alguma; antes, as vossas petições sejam em tudo conhecidas diante de Deus pela oração e súplica, com ação de graças. E a paz de Deus, que excede todo o entendimento, guardará os vossos corações.",
    reference: "Filipenses 4:6-7",
    category: "Gratidão",
    meditation: "Agradecer antes mesmo de ver a resposta de uma oração é um dos maiores exercícios de fé que existem. Mostra que confiamos no caráter de Deus de forma incondicional, sabendo que Ele responderá de acordo com Sua perfeita vontade.",
    prayer: "Pai Amado, apresento a Ti minhas preocupações hoje, mas também já te agradeço antecipadamente pelo teu agir e pela tua resposta perfeita. Amém."
  },
  {
    id: 46,
    title: "O Senhor é Bom e Fiel",
    verse: "Porque o Senhor é bom, e eterna a sua misericórdia; e a sua fidelidade dura de geração em geração.",
    reference: "Salmos 100:5",
    category: "Gratidão",
    meditation: "Se fôssemos depender do que merecemos, estaríamos perdidos. Mas a nossa gratidão se fundamenta na verdade consoladora de que a misericórdia de Deus é eterna e Sua bondade nunca falha. Sua fidelidade atravessa as gerações da nossa família.",
    prayer: "Senhor, obrigado por tua imensa bondade que me sustenta e por tua misericórdia que se renova sobre a minha vida a cada nova manhã. Amém."
  },
  {
    id: 47,
    title: "Agradecer Pela Salvação Gloriosa",
    verse: "Graças a Deus, pois, pelo seu dom inefável.",
    reference: "2 Coríntios 9:15",
    category: "Gratidão",
    meditation: "O maior motivo de gratidão que um ser humano pode possuir é a salvação e a vida eterna concedidas gratuitamente através de Jesus Cristo. Nenhum problema terreno é capaz de anular a maravilhosa realidade de termos nossos nomes escritos no livro da vida.",
    prayer: "Obrigado, Deus, pelo teu dom indescritível: Jesus Cristo! Agradeço pela redenção, pela vida eterna e pela certeza do meu lar celestial. Amém."
  },
  {
    id: 48,
    title: "A Gratidão Afasta a Murmuração",
    verse: "Fazei todas as coisas sem murmurações nem contendas.",
    reference: "Filipenses 2:14",
    category: "Gratidão",
    meditation: "A reclamação constante adoece a alma e cega nossos olhos para a beleza da provisão diária de Deus. A gratidão é o único antídoto eficaz contra a murmuração. Substitua cada queixa por um agradecimento sincero hoje e veja o ambiente mudar.",
    prayer: "Pai querido, perdoa-me pelas vezes em que murmurei. Decido hoje vigiar minhas palavras e cultivar um coração grato pelas tuas bênçãos. Amém."
  },
  {
    id: 49,
    title: "Dando Graças Pelo Pão Diário",
    verse: "E, tomando os sete pães e os peixes, e dando graças, partiu-os, e deu-os aos seus discípulos.",
    reference: "Mateus 15:36",
    category: "Gratidão",
    meditation: "Jesus nos deu o exemplo de dar graças pelo alimento diário, mesmo quando ele parecia insuficiente para a multidão. Quando agradecemos pelo pouco que temos, Deus honra a nossa gratidão e multiplica a provisão de forma sobrenatural em nossas mãos.",
    prayer: "Obrigado, Senhor, pelo alimento de cada dia na minha mesa e pela provisão que nunca falta na minha casa. Abençoa os necessitados hoje. Amém."
  },
  {
    id: 50,
    title: "Coração Grato no Lar",
    verse: "Seja a paz de Cristo o árbitro em vossos corações... e sede agradecidos.",
    reference: "Colossenses 3:15",
    category: "Gratidão",
    meditation: "Uma atmosfera doméstica saudável é cultivada quando os membros da família são gratos a Deus e expressam gratidão uns aos outros pelas pequenas coisas do dia a dia. Valorize sua família e agradeça a Deus pela vida de cada um hoje.",
    prayer: "Senhor Jesus, abençoa a minha casa e minha família. Que a gratidão seja a marca principal do nosso relacionamento diário e do nosso lar. Amém."
  },

  // SABEDORIA (51-60)
  {
    id: 51,
    title: "Pedindo Sabedoria ao Pai",
    verse: "E, se algum de vós tem falta de sabedoria, peça-a a Deus, que a todos dá liberalmente.",
    reference: "Tiago 1:5",
    category: "Sabedoria",
    meditation: "A sabedoria divina é diferente do conhecimento intelectual acumulado. É a capacidade espiritual de tomar decisões acertadas de acordo com os princípios eternos de Deus. Se você está enfrentando uma encruzilhada, não hesite em pedir sabedoria em oração.",
    prayer: "Deus Sábio, preciso de direção para as decisões da minha vida hoje. Peço que derrames sobre mim sabedoria espiritual e discernimento claro. Amém."
  },
  {
    id: 52,
    title: "O Princípio da Sabedoria",
    verse: "O temor do Senhor é o princípio da sabedoria, e o conhecimento do Santo, a prudência.",
    reference: "Provérbios 9:10",
    category: "Sabedoria",
    meditation: "O temor do Senhor não significa ter pavor de Deus, mas nutrir um respeito profundo e reverente por Sua santidade, autoridade e Palavra. Esse respeito nos afasta do erro e estabelece a base correta para uma vida sábia e verdadeiramente próspera.",
    prayer: "Senhor, cultiva em meu coração um temor reverente pela tua santidade e pela tua Palavra. Que minhas escolhas glorifiquem o teu santo nome. Amém."
  },
  {
    id: 53,
    title: "Guardando as Palavras de Sabedoria",
    verse: "Filho meu, se aceitares as minhas palavras, e esconderes contigo os meus mandamentos... então entenderás o temor do Senhor.",
    reference: "Provérbios 2:1-5",
    category: "Sabedoria",
    meditation: "A busca pela sabedoria exige dedicação ativa e estudo sincero da Palavra de Deus. Quando valorizamos as Escrituras acima das opiniões humanas passageiras e guardamos Seus conselhos em nosso coração, somos guardados de ciladas e caminhos perigosos.",
    prayer: "Pai Amado, dá-me fome e sede pela tua Palavra hoje. Desejo guardar os teus mandamentos no mais profundo da minha alma para não pecar contra Ti. Amém."
  },
  {
    id: 54,
    title: "A Sabedoria que Vem do Alto",
    verse: "Mas a sabedoria que do alto vem é, primeiramente, pura, depois, pacífica, moderada, tratável, cheia de misericórdia e de bons frutos.",
    reference: "Tiago 3:17",
    category: "Sabedoria",
    meditation: "A sabedoria deste mundo muitas vezes promove o egoísmo e a competição desleal. A sabedoria que vem do céu se manifesta através de um caráter pacífico, moderado, bondoso e repleto de frutos de amor. Avalie suas ações sob este padrão celestial hoje.",
    prayer: "Espírito Santo, inspira-me a agir com a sabedoria que vem do céu hoje: com pureza, paciência, misericórdia e moderação em todas as coisas. Amém."
  },
  {
    id: 55,
    title: "Remindo o Tempo Sabiamente",
    verse: "Portanto, vede prudentemente como andais, não como néscios, mas como sábios, remindo o tempo; porquanto os dias são maus.",
    reference: "Efésios 5:15-16",
    category: "Sabedoria",
    meditation: "O tempo é um dos recursos mais preciosos e escassos que Deus nos confiou. Viver sabiamente significa priorizar as coisas eternas e não desperdiçar nossa energia com distrações fúteis ou conflitos estéreis. Planeje seu dia com sabedoria.",
    prayer: "Senhor, ensina-me a usar o meu tempo de forma inteligente e produtiva hoje. Que eu priorize o que realmente importa para a tua glória. Amém."
  },
  {
    id: 56,
    title: "O Valor Conselheiro da Sabedoria",
    verse: "Melhor é a sabedoria do que a força; ainda que a sabedoria do pobre seja desprezada.",
    reference: "Eclesiastes 9:16",
    category: "Sabedoria",
    meditation: "A força bruta ou a agressividade podem parecer eficazes no início, mas a sabedoria silenciosa e o conselho prudente sempre prevalecem a longo prazo. Prefira agir com calma, bom senso e inteligência em vez de se deixar levar pelo impulso.",
    prayer: "Senhor, afasta de mim as reações impulsivas. Concede-me serenidade e palavras sábias para resolver todos os conflitos que surgirem hoje. Amém."
  },
  {
    id: 57,
    title: "Conselhos que Trazem Vitória",
    verse: "Onde não há conselhos os projetos fracassam, mas com muitos conselheiros eles se estabelecem.",
    reference: "Provérbios 15:22",
    category: "Sabedoria",
    meditation: "O orgulho nos faz acreditar que sabemos tudo e que não precisamos de ninguém. O sábio reconhece suas limitações e busca mentores experientes e amigos fiéis para aconselhar suas decisões importantes antes de dar passos precipitados.",
    prayer: "Deus do conselho, coloca em meu caminho mentores e amigos sábios que possam me orientar com verdade e sabedoria em minhas decisões. Amém."
  },
  {
    id: 58,
    title: "A Sabedoria Edifica a Casa",
    verse: "Com a sabedoria se edifica a casa, e com o entendimento ela se estabelece.",
    reference: "Provérbios 24:3",
    category: "Sabedoria",
    meditation: "Construir uma família sólida e feliz exige mais do que recursos financeiros; exige sabedoria espiritual nas palavras, discernimento nas atitudes diárias e paciência para lidar com as diferenças de temperamento. Deixe que a sabedoria seja a arquiteta do seu lar.",
    prayer: "Senhor Jesus, edifica a minha casa e a minha família com a tua sabedoria. Que a paciência e a harmonia reinem em nossas conversas diárias. Amém."
  },
  {
    id: 59,
    title: "Vigiar as Palavras Proferidas",
    verse: "O que guarda a sua boca e a sua língua guarda a sua alma das angústias.",
    reference: "Provérbios 21:23",
    category: "Sabedoria",
    meditation: "Muitas das dores de cabeça e arrependimentos que temos na vida provêm de coisas que dissemos sem pensar no calor do momento. A sabedoria nos ensina a pensar antes de falar, escolhendo palavras que edifiquem em vez de ferir.",
    prayer: "Senhor, põe uma guarda na minha boca hoje. Que minhas palavras sejam sempre temperadas com graça, verdade, respeito e amor pelo próximo. Amém."
  },
  {
    id: 60,
    title: "Contando Nossos Dias",
    verse: "Ensina-nos a contar os nossos dias, de tal maneira que alcancemos corações sábios.",
    reference: "Salmos 90:12",
    category: "Sabedoria",
    meditation: "A nossa vida terrena é breve e passa rapidamente como um sopro. Ter a consciência de que nossa existência aqui é temporária nos motiva a focar no que realmente possui valor eterno e a buscar intimidade diária com o nosso Criador e Salvador.",
    prayer: "Senhor Deus, ajuda-me a compreender a brevidade da vida para que eu invista meu tempo, amor e recursos nas coisas que duram para sempre. Amém."
  },

  // ANSIEDADE (61-70)
  {
    id: 61,
    title: "Entregando Suas Preocupações",
    verse: "Lançando sobre ele toda a vossa ansiedade, porque ele tem cuidado de vós.",
    reference: "1 Pedro 5:7",
    category: "Ansiedade",
    meditation: "A ansiedade é um fardo pesado demais para os ombros humanos carregarem sozinhos. O convite do apóstolo Pedro é para transferir ativamente esse peso para Deus. Ele não é indiferente; Ele tem um cuidado minucioso e diário com cada área da sua vida.",
    prayer: "Pai Amado, entrego em tuas mãos todas as minhas ansiedades e medos em relação ao meu futuro. Escolho confiar no teu cuidado infinito por mim. Amém."
  },
  {
    id: 62,
    title: "Buscando Primeiro o Reino",
    verse: "Mas, buscai primeiro o reino de Deus, e a sua justiça, e todas estas coisas vos serão acrescentadas.",
    reference: "Mateus 6:33",
    category: "Ansiedade",
    meditation: "A ansiedade nos faz focar obsessivamente nas nossas necessidades de provisão diária (comida, roupas, dinheiro). Jesus nos convida a reajustar o foco: buscar o Seu Reino em primeiro lugar. Ele promete cuidar das nossas necessidades secundárias pessoalmente.",
    prayer: "Senhor, reajusto minhas prioridades hoje. Busco primeiro a tua presença e a tua justiça, descansando na promessa de que Tu suprirás minhas necessidades. Amém."
  },
  {
    id: 63,
    title: "O Amanhã Pertence a Deus",
    verse: "Não vos inquieteis, pois, pelo dia de amanhã, porque o dia de amanhã cuidará de si mesmo. Basta a cada dia o seu mal.",
    reference: "Mateus 6:34",
    category: "Ansiedade",
    meditation: "Viver no futuro é o combustível da ansiedade. Deus nos concede a graça necessária para enfrentar um dia de cada vez, não o ano inteiro de uma só vez. Traga seus pensamentos de volta para o presente e execute as tarefas de hoje com paz.",
    prayer: "Jesus, perdoa-me por tentar adiantar os problemas de amanhã. Ajuda-me a viver o hoje com fidelidade e a descansar sabendo que amanhã estarás lá. Amém."
  },
  {
    id: 64,
    title: "Não Andeis Ansiosos",
    verse: "Não andeis ansiosos de coisa alguma; em tudo, porém, sejam conhecidas diante de Deus as vossas petições, pela oração e pela súplica.",
    reference: "Filipenses 4:6",
    category: "Ansiedade",
    meditation: "A ordem bíblica de 'não andar ansioso' parece difícil, mas ela vem acompanhada de um método prático: a oração fervorosa acompanhada de gratidão. Sempre que a preocupação bater à porta, converta-a imediatamente em uma petição fervorosa a Deus.",
    prayer: "Senhor, em vez de me desesperar com as dificuldades de hoje, escolho orar e te entregar cada detalhe em total gratidão. Guarda o meu coração. Amém."
  },
  {
    id: 65,
    title: "Entregando o Teu Caminho ao Senhor",
    verse: "Entrega o teu caminho ao Senhor, confia nele, e o mais ele fará.",
    reference: "Salmos 37:5",
    category: "Ansiedade",
    meditation: "A palavra 'entrega' no original tem a ideia de rolar um fardo pesado das suas costas para as costas de outra pessoa mais forte. Quando você entrega verdadeiramente o seu caminho a Deus e confia em Seu amor, Ele se encarrega de agir em seu favor.",
    prayer: "Deus eterno, rolo para cima de Ti todos os meus problemas, decisões difíceis e fardos. Confio inteiramente no teu poder para agir por mim. Amém."
  },
  {
    id: 66,
    title: "A Paz Diante das Tempestades",
    verse: "E ele, despertando, repreendeu o vento, e disse ao mar: Cala-te, aquieta-te. E o vento se aquietou, e houve grande bonança.",
    reference: "Marcos 4:39",
    category: "Ansiedade",
    meditation: "Jesus estava dormindo tranquilamente no barco durante uma violenta tempestade porque confiava plenamente no Pai. Quando os discípulos o acordaram desesperados, Ele mostrou que Sua voz é soberana sobre as forças da natureza e as tempestades da nossa alma.",
    prayer: "Jesus amado, entra na tempestade dos meus pensamentos hoje e diz: 'Cala-te, aquieta-te'. Restaura a grande bonança no meu coração cansado. Amém."
  },
  {
    id: 67,
    title: "Deus Sabe do Que Precisamos",
    verse: "Pois vosso Pai celestial sabe que necessitais de todas estas coisas.",
    reference: "Mateus 6:32",
    category: "Ansiedade",
    meditation: "Deus não é um Pai distante que ignora as nossas lutas ou necessidades de sobrevivência financeira e física. Ele conhece cada detalhe do que você precisa hoje. Essa certeza deve acalmar nossos corações agitados pelas pressões da vida diária.",
    prayer: "Obrigado, Pai Celestial, porque me conheces profundamente e já sabes de todas as minhas necessidades de hoje. Descanso na tua provisão amorosa. Amém."
  },
  {
    id: 68,
    title: "Como Criança Desmamada no Colo da Mãe",
    verse: "Pelo contrário, fiz calar e sossegar a minha alma; como a criança desmamada nos braços de sua mãe.",
    reference: "Salmos 131:2",
    category: "Ansiedade",
    meditation: "Uma criança desmamada não busca a mãe apenas pelo alimento físico imediato, mas pelo simples prazer de estar em seus braços quentes e seguros. Busque a presença de Deus hoje não apenas pelo que Ele pode dar, mas pelo valor imenso de estar perto Dele.",
    prayer: "Senhor, acalma e sossega a minha alma agitada hoje. Desejo desfrutar do aconchego e da segurança da tua doce e reconfortante presença. Amém."
  },
  {
    id: 69,
    title: "O Senhor é o Meu Ajudador",
    verse: "De maneira que com confiança ousemos dizer: O Senhor é o meu ajudador, e não temerei o que me possa fazer o homem.",
    reference: "Hebreus 13:6",
    category: "Ansiedade",
    meditation: "A ansiedade em relação à rejeição humana ou às ameaças dos outros perde a força quando declaramos com fé que o próprio Deus Todo-Poderoso é a nossa ajuda ativa e protetor pessoal. Se Deus é por nós, quem poderá prevalecer contra nossa caminhada?",
    prayer: "Senhor, Tu és o meu ajudador e escudo fiel. Não temerei as más notícias, as opiniões alheias ou o futuro, pois sei que estás comigo. Amém."
  },
  {
    id: 70,
    title: "A Palavra de Ânimo Cura a Alma",
    verse: "A ansiedade no coração deixa o homem abatido, mas uma boa palavra o alegra.",
    reference: "Provérbios 12:25",
    category: "Ansiedade",
    meditation: "A ansiedade prolongada deprime o ânimo físico e emocional. Uma das melhores formas de vencer o abatimento é meditar nas boas palavras de encorajamento da Bíblia e ser também aquele que leva uma palavra de consolo e ânimo para quem está sofrendo.",
    prayer: "Pai Amado, que as boas promessas da tua Palavra alegrem o meu coração hoje. Usa-me também para levar ânimo novo a alguém que está cansado. Amém."
  },

  // ESPERANÇA (71-80)
  {
    id: 71,
    title: "O Deus da Esperança",
    verse: "O Deus da esperança vos encha de todo o gozo e paz no vosso crer, para que abundeis em esperança pelo poder do Espírito Santo.",
    reference: "Romanos 15:13",
    category: "Esperança",
    meditation: "Nossa esperança não é um otimismo humano artificial ou ilusório; ela é uma força viva gerada diretamente pelo Espírito Santo dentro de nós. Quando confiamos em Deus, Ele nos preenche com uma alegria e paz profundas que nos sustentam em dias difíceis.",
    prayer: "Deus da esperança, inunda o meu coração com alegria e paz no meu crer diário. Que eu transborde de esperança pelo poder do teu Espírito hoje. Amém."
  },
  {
    id: 72,
    title: "Pensamentos de Paz e Futuro",
    verse: "Porque eu bem sei os pensamentos que tenho sobre vós, diz o Senhor; pensamentos de paz, e não de mal, para vos dar o fim que esperais.",
    reference: "Jeremias 29:11",
    category: "Esperança",
    meditation: "Essas palavras foram ditas ao povo de Israel durante o exílio na Babilônia, um momento de extrema dor e incerteza. Deus assegurou a eles que, apesar da crise atual, Ele possuía um plano soberano de restauração, paz e um futuro brilhante pela frente.",
    prayer: "Pai querido, obrigado porque os teus planos para a minha vida são planos de paz, restauração e futuro. Descanso no teu agir bondoso. Amém."
  },
  {
    id: 73,
    title: "A Âncora Segura da Alma",
    verse: "A qual temos como âncora da alma, segura e firme, e que penetra até ao interior do véu.",
    reference: "Hebreus 6:19",
    category: "Esperança",
    meditation: "Um navio precisa de uma âncora firme para não ser arrastado pelas tempestades marinhas. A nossa esperança baseada na promessa e no sacrifício de Jesus atua como a âncora da nossa alma, mantendo-nos firmes, seguros e inabaláveis em meio às crises.",
    prayer: "Jesus, Tu és a âncora inabalável da minha alma. Que a minha esperança em Ti me mantenha firme e sereno diante de qualquer tempestade da vida. Amém."
  },
  {
    id: 74,
    title: "Esperando Contra a Esperança",
    verse: "O qual, em esperança, creu contra a esperança, para que se tornasse pai de muitas nações.",
    reference: "Romanos 4:18",
    category: "Esperança",
    meditation: "Abraão creu na promessa de Deus mesmo quando sua idade avançada e a esterilidade de Sara diziam que era humanamente impossível. A esperança cristã brilha mais forte quando as possibilidades humanas chegam ao fim, pois ela confia no Deus dos milagres.",
    prayer: "Deus do impossível, ajuda-me a crer nas tuas promessas mesmo quando as circunstâncias externas disserem o contrário. Confio no teu poder. Amém."
  },
  {
    id: 75,
    title: "O Choro Pode Durar Uma Noite",
    verse: "O choro pode durar uma noite, mas a alegria vem pela manhã.",
    reference: "Salmos 30:5",
    category: "Esperança",
    meditation: "As noites de dor e lágrimas são inevitáveis na jornada humana, mas elas possuem um limite de tempo determinado por Deus. A escuridão não vai durar para sempre; o sol da justiça de Deus vai nascer novamente e trazer alegria de volta ao seu coração.",
    prayer: "Senhor, consola o meu coração nas noites de choro e dor. Renova a minha esperança na promessa de que a alegria virá com a nova manhã. Amém."
  },
  {
    id: 76,
    title: "Aqueles que Esperam Não Serão Confundidos",
    verse: "E saberás que eu sou o Senhor, que os que esperam em mim não serão confundidos.",
    reference: "Isaías 49:23",
    category: "Esperança",
    meditation: "Colocar nossa esperança em pessoas ou em riquezas materiais muitas vezes nos leva à frustração e decepção. Mas colocar nossa esperança e confiança no caráter imutável de Deus é a única garantia de que nunca seremos envergonhados ou confundidos.",
    prayer: "Senhor Deus, deposito toda a minha confiança e expectativa em Ti. Sei que a minha esperança não será frustrada porque Tu és fiel. Amém."
  },
  {
    id: 77,
    title: "Espera no Senhor e Sê Forte",
    verse: "Espera no Senhor, anima-te, e ele fortalecerá o teu coração; espera, pois, no Senhor.",
    reference: "Salmos 27:14",
    category: "Esperança",
    meditation: "Esperar em Deus exige coragem ativa e ânimo interior. Quando decidimos esperar pelo tempo perfeito Dele em vez de agirmos por impulsividade humana, o Senhor injeta força sobrenatural em nosso coração para perseverarmos com dignidade.",
    prayer: "Senhor Jesus, ajuda-me a saber esperar o teu tempo ideal para cada coisa. Fortalece o meu coração enquanto aguardo as tuas respostas. Amém."
  },
  {
    id: 78,
    title: "A Esperança Não Nos Decepciona",
    verse: "E a esperança não traz confusão, porquanto o amor de Deus está derramado em nossos corações pelo Espírito Santo.",
    reference: "Romanos 5:5",
    category: "Esperança",
    meditation: "A nossa esperança não falha porque ela está enraizada no amor infinito de Deus que nos foi revelado e derramado em nossas almas pelo Espírito Santo. Esse amor nos dá a certeza absoluta de que Deus está cuidando do nosso futuro de forma perfeita.",
    prayer: "Obrigado, Deus, pelo teu amor derramado em meu coração pelo teu Espírito Santo. Sinto-me seguro de que meu futuro está seguro em Ti. Amém."
  },
  {
    id: 79,
    title: "Espero na Tua Palavra",
    verse: "Aguardo ao Senhor; a minha alma o aguarda, e espero na sua palavra. A minha alma anseia pelo Senhor, mais do que os guardas pela manhã.",
    reference: "Salmos 130:5-6",
    category: "Esperança",
    meditation: "Os guardas noturnos esperam com certeza a chegada da luz do amanhecer porque sabem que o sol sempre nasce. Com essa mesma certeza absoluta devemos aguardar o agir de Deus em nossas vidas, ancorados fielmente nas promessas inerrantes da Sua Palavra.",
    prayer: "Senhor, minha alma anseia por Ti e pela tua intervenção em minha vida. Espero com total certeza nas promessas infalíveis da tua Palavra. Amém."
  },
  {
    id: 80,
    title: "Esperança Além desta Vida",
    verse: "Se esperamos em Cristo só nesta vida, somos os mais miseráveis de todos os homens.",
    reference: "1 Coríntios 15:19",
    category: "Esperança",
    meditation: "A nossa esperança como cristãos não se limita a receber bênçãos ou resoluções de problemas terrenos imediatos. A nossa maior e mais gloriosa esperança está na eternidade, na ressurreição e no dia em que viveremos para sempre com o Senhor.",
    prayer: "Senhor Jesus, eleva o meu olhar para as realidades eternas da minha salvação. Obrigado porque a minha maior esperança está em Ti para sempre. Amém."
  },

  // ORAÇÃO (81-90)
  {
    id: 81,
    title: "Clama a Mim e Responder-te-ei",
    verse: "Clama a mim, e responder-te-ei, e anunciar-te-ei coisas grandes e firmes que não sabes.",
    reference: "Jeremias 33:3",
    category: "Oração",
    meditation: "Deus faz um convite direto e ousado para conversarmos com Ele de forma sincera e intensa. A oração sincera não é um monólogo vazio, mas uma chave espiritual que abre as portas do céu para revelações e milagres que transcendem nossa compreensão humana.",
    prayer: "Senhor Deus, eu clamo a Ti hoje. Abre os meus olhos espirituais e revela-me os teus caminhos excelentes e os teus propósitos maravilhosos. Amém."
  },
  {
    id: 82,
    title: "O Poder da Oração Sincera",
    verse: "A oração feita por um justo pode muito em seus efeitos.",
    reference: "Tiago 5:16",
    category: "Oração",
    meditation: "A oração de uma pessoa que busca viver em retidão e comunhão sincera com Deus possui um poder tremendo diante do trono do Pai. Ela cura enfermos, desfaz jugos e transforma realidades inteiras porque Deus ouve com alegria a voz dos Seus filhos fiéis.",
    prayer: "Pai Amado, purifica o meu coração hoje. Que a minha oração seja sincera, cheia de fé e eficaz para edificar vidas e trazer o teu mover à terra. Amém."
  },
  {
    id: 83,
    title: "A Oração do Pai Nosso",
    verse: "Portanto, vós orareis assim: Pai nosso, que estás nos céus, santificado seja o teu nome.",
    reference: "Mateus 6:9",
    category: "Oração",
    meditation: "Jesus nos ensinou a base correta da oração: o relacionamento de filhos íntimos com o 'Pai'. A oração deve buscar primeiro a santificação do Seu nome e a implantação do Seu Reino, para depois apresentar nossas necessidades diárias de pão, perdão e proteção.",
    prayer: "Pai nosso que estás nos céus, que a tua perfeita vontade seja feita na minha vida hoje assim como ela é feita perfeitamente no céu. Amém."
  },
  {
    id: 84,
    title: "Orando em Todo o Tempo",
    verse: "Orai sem cessar.",
    reference: "1 Tessalonicenses 5:17",
    category: "Oração",
    meditation: "Orar sem cessar não significa ficar de joelhos o dia inteiro sem trabalhar, mas sim cultivar uma atmosfera contínua de diálogo e intimidade com Deus em todas as tarefas da nossa rotina — conversando com o Espírito Santo no trânsito, no trabalho e no lar.",
    prayer: "Espírito Santo, ensina-me a manter o meu coração conectado em Ti durante todo o dia de hoje, em cada conversa, decisão e pensamento. Amém."
  },
  {
    id: 85,
    title: "Vigilância na Oração",
    verse: "Vigiai e orai, para que não entreis em tentação; na verdade, o espírito está pronto, mas a carne é fraca.",
    reference: "Mateus 26:41",
    category: "Oração",
    meditation: "A nossa natureza humana é frágil e propensa a falhar diante das tentações diárias. A oração vigilante atua como uma sentinela espiritual que fortalece nossa mente e nosso espírito, blindando-nos contra as ciladas do pecado e do desânimo moral.",
    prayer: "Senhor, ajuda-me a vigiar minhas atitudes e a orar constantemente. Fortalece o meu espírito para que eu vença todas as tentações de hoje. Amém."
  },
  {
    id: 86,
    title: "Pedi e Dar-se-vos-á",
    verse: "Pedi, e dar-se-vos-á; buscai, e encontrareis; batei, e abrir-se-vos-á.",
    reference: "Mateus 7:7",
    category: "Oração",
    meditation: "Jesus nos incentiva à perseverança e à persistência em nossa vida de oração através de três ações dinâmicas: pedir com fé, buscar com determinação e bater com insistência. Deus tem prazer em responder à persistência sincera de Seus filhos.",
    prayer: "Deus generoso, eu peço, busco e bato diante da tua porta hoje, sabendo que és um Pai amoroso que tem o melhor preparado para dar a mim. Amém."
  },
  {
    id: 87,
    title: "Orando de Acordo com a Vontade Dele",
    verse: "E esta é a confiança que temos nele, que, se pedirmos alguma coisa, segundo a sua vontade, ele nos ouve.",
    reference: "1 João 5:14",
    category: "Oração",
    meditation: "A oração eficaz não busca manipular a vontade de Deus para satisfazer nossos caprichos egoístas, mas sim alinhar os nossos desejos ao Seu plano soberano e perfeito. Quando oramos alinhados à Palavra de Deus, temos a certeza da resposta favorável.",
    prayer: "Pai Amado, alinha os desejos do meu coração à tua perfeita e boa vontade. Que minhas orações reflitam sempre os teus princípios eternos. Amém."
  },
  {
    id: 88,
    title: "A Oração Que Humilha e Cura",
    verse: "E se o meu povo, que se chama pelo meu nome, se humilhar, e orar, e buscar a minha face... então eu ouvirei dos céus, perdoarei os seus pecados e sararei a sua terra.",
    reference: "2 Crônicas 7:14",
    category: "Oração",
    meditation: "A cura de uma família, de uma igreja ou de uma nação inteira começa com a postura humilde e de arrependimento sincero do povo de Deus em oração. Quando buscamos a face do Senhor de todo o coração, Ele se inclina dos céus para derramar perdão e cura.",
    prayer: "Senhor Deus, eu me humilho na tua presença hoje. Perdoa os meus pecados e cura o meu lar, a minha família e a nossa nação com o teu poder. Amém."
  },
  {
    id: 89,
    title: "O Espírito Intercede por Nós",
    verse: "E da mesma maneira também o Espírito ajuda as nossas fraquezas; porque não sabemos o que havemos de pedir como convém, mas o mesmo Espírito intercede por nós.",
    reference: "Romanos 8:26",
    category: "Oração",
    meditation: "Muitas vezes a dor ou o cansaço são tão intensos que não conseguimos formular palavras para orar de forma adequada. Nesses momentos difíceis, o Espírito Santo traduz os gemidos da nossa alma abatida e intercede perfeitamente por nós diante de Deus.",
    prayer: "Espírito Santo, obrigado por compreenderes minhas dores e fraquezas. Intercede por mim hoje e traduz minhas orações diante do trono do Pai. Amém."
  },
  {
    id: 90,
    title: "Aproximando-se com Confiança",
    verse: "Cheguemos, pois, com confiança ao trono da graça, para que possamos alcançar misericórdia e achar graça, a fim de sermos ajudados em tempo oportuno.",
    reference: "Hebreus 4:16",
    category: "Oração",
    meditation: "Por causa do sangue vertido por Jesus na cruz, não precisamos nos aproximar de Deus com medo ou culpa de escravos. Temos livre acesso ao 'trono da graça' como filhos amados, prontos para receber o socorro, a misericórdia e o acolhimento oportuno.",
    prayer: "Jesus, meu Salvador, obrigado por me dar livre acesso ao trono da graça. Aproximo-me hoje buscando tua misericórdia e o teu auxílio diário. Amém."
  },

  // PROPÓSITO E PROTEÇÃO (91-105)
  {
    id: 91,
    title: "Todas as Coisas Cooperam para o Bem",
    verse: "E sabemos que todas as coisas cooperam juntamente para o bem daqueles que amam a Deus, daqueles que são chamados segundo o seu propósito.",
    reference: "Romanos 8:28",
    category: "Propósito",
    meditation: "Deus é o mestre tecelão da nossa história. Ele pega as linhas brilhantes de nossas vitórias e as linhas escuras de nossos sofrimentos e as entrelaça em um design magnífico para cumprir o Seu propósito eterno em nós: moldar-nos à imagem de Cristo.",
    prayer: "Senhor, confio que mesmo os momentos dolorosos ou incompreensíveis de hoje cooperarão para o meu amadurecimento e para o teu propósito em mim. Amém."
  },
  {
    id: 92,
    title: "Eu Sei Que o Meu Redentor Vive",
    verse: "Porque eu sei que o meu Redentor vive, e que por fim se levantará sobre a terra.",
    reference: "Jó 19:25",
    category: "Propósito",
    meditation: "Mesmo tendo perdido seus filhos, riquezas e saúde física, Jó manteve viva a sua maior certeza espiritual: a existência de um Deus vivo e redentor que traria justiça final sobre sua história. Essa mesma verdade vitoriosa sustenta nossa caminhada hoje.",
    prayer: "Senhor, eu sei que estás vivo e que cuidas de mim em meio a qualquer perda ou sofrimento terreno. Minha redenção final está segura em Ti. Amém."
  },
  {
    id: 93,
    title: "Aquele Que Começou a Boa Obra",
    verse: "Tendo por certo isto mesmo, que aquele que em vós começou a boa obra a aperfeiçoará até ao dia de Jesus Cristo.",
    reference: "Filipenses 1:6",
    category: "Propósito",
    meditation: "Deus nunca deixa Seus projetos inacabados ou pela metade. Ele iniciou a obra de transformação na sua vida através do novo nascimento espiritual, e Ele mesmo é quem vai garantir o aperfeiçoamento contínuo do seu caráter até o dia da glória eterna.",
    prayer: "Jesus maravilhoso, continua a esculpir o meu caráter hoje. Conclui em mim a tua boa obra para que eu reflita cada vez mais o teu amor. Amém."
  },
  {
    id: 94,
    title: "Criados Para Boas Obras",
    verse: "Porque somos feitura sua, criados em Cristo Jesus para as boas obras, as quais Deus preparou para que andássemos nelas.",
    reference: "Efésios 2:10",
    category: "Propósito",
    meditation: "Você não é fruto do acaso ou de um acidente biológico; você é uma obra de arte planejada e executada de forma excelente pelas mãos do Criador do universo. Deus já preparou um roteiro de boas obras e serviço para você trilhar com amor hoje.",
    prayer: "Criador do universo, obrigado por me planejar com tanto amor e propósito. Ajuda-me a trilhar hoje as boas obras que preparaste para mim. Amém."
  },
  {
    id: 95,
    title: "A Provisão do Altíssimo",
    verse: "Porque aos seus anjos dará ordem a teu respeito, para te guardarem em todos os teus caminhos.",
    reference: "Salmos 91:11",
    category: "Proteção",
    meditation: "Deus estabelece um sistema ativo e poderoso de proteção angelical invisível ao redor daqueles que amam e confiam no Seu nome. Você está guardado ao ir para o trabalho, ao voltar para casa e em cada passo da sua jornada debaixo da ordem divina.",
    prayer: "Obrigado, Pai querido, por enviar os teus santos anjos para me guardarem e protegerem a mim e à minha família de todos os perigos visíveis e invisíveis. Amém."
  },
  {
    id: 96,
    title: "O Senhor te Guardará de Todo o Mal",
    verse: "O Senhor guardará a tua entrada e a tua saída, desde agora e para sempre.",
    reference: "Salmos 121:8",
    category: "Proteção",
    meditation: "Esse salmo nos lembra que nossa segurança real não provém de muros altos ou exércitos humanos, mas Daquele que fez o céu e a terra e que nunca cochila ou dorme. Ele vigia nossos caminhos e nos concede cuidado constante e fiel.",
    prayer: "Deus eterno, vigia a minha saída de casa hoje e abençoa o meu retorno seguro no fim do dia. Minha segurança total está depositada em Ti. Amém."
  },
  {
    id: 97,
    title: "O Escudo da Minha Salvação",
    verse: "Tu me deste também o escudo da tua salvação; a tua mão direita me susteve, e a tua mansidão me engrandeceu.",
    reference: "Salmos 18:35",
    category: "Proteção",
    meditation: "Davi conhecia bem as batalhas físicas da guerra, mas reconhecia que seu verdadeiro sustento vinha da mão direita vitoriosa do Senhor. Deus nos sustenta nas lutas espirituais e mentais cotidianas com paciência, amor e graça incomparáveis.",
    prayer: "Senhor, obrigado por me sustentares com a tua mão direita vitoriosa em todas as lutas. Tua mansidão e bondade me transformam hoje. Amém."
  },
  {
    id: 98,
    title: "Nenhuma Arma Prevalecerá",
    verse: "Toda a ferramenta preparada contra ti não prosperará; e toda a língua que se levantar contra ti em juízo tu a condenarás.",
    reference: "Isaías 54:17",
    category: "Proteção",
    meditation: "Esta promessa gloriosa nos dá a garantia de que as conspirações invisíveis, invejas, mentiras ou calúnias que tentarem se levantar para atrapalhar nossa história de fé perderão a força e fracassarão por completo debaixo da justiça soberana de Deus.",
    prayer: "Senhor Altíssimo, defende a minha vida, a minha carreira e o meu lar de toda inveja, malícia ou injustiça. Tua justiça é o meu escudo protetor. Amém."
  },
  {
    id: 99,
    title: "O Selo Protetor do Espírito",
    verse: "Em quem também vós, tendo ouvido a palavra da verdade... fostes selados com o Espírito Santo da promessa.",
    reference: "Efésios 1:13",
    category: "Proteção",
    meditation: "O selo antigamente indicava propriedade e proteção absoluta do rei sobre um objeto. Nós fomos selados espiritualmente com o Espírito Santo de Deus. Pertencemos ao Rei dos reis e nenhuma força das trevas tem autorização para violar essa maravilhosa propriedade divina.",
    prayer: "Espírito Santo de Deus, obrigado pelo privilégio de ser selado e pertencer ao meu Pai Celestial pela fé em Cristo. Sinto-me plenamente seguro e guardado. Amém."
  },
  {
    id: 100,
    title: "O Senhor é o Meu Refúgio",
    verse: "Porque tu, ó Senhor, és o meu refúgio! O Altíssimo fizeste a tua habitação. Nenhum mal te sucederá, nem praga alguma chegará à tua tenda.",
    reference: "Salmos 91:9-10",
    category: "Proteção",
    meditation: "Fazer de Deus a nossa habitação diária significa gastar tempo em oração e viver debaixo dos Seus princípios. Quando nossa vida está oculta com Cristo em Deus, descansamos sob a bênção e a soberana proteção do céu.",
    prayer: "Deus Onipotente, faço de Ti a minha habitação segura hoje. Guarda o meu lar e a minha família sob a tua soberana proteção e livra-nos de todo mal. Amém."
  },
  {
    id: 101,
    title: "O Propósito Inabalável",
    verse: "Bem sei eu que tudo podes, e que nenhum dos teus pensamentos pode ser impedido.",
    reference: "Jó 42:2",
    category: "Propósito",
    meditation: "Depois de passar por um longo processo de lutas, Jó reconheceu a soberania inigualável e indomável de Deus. Quando Deus determina realizar algo na vida de um de Seus servos, não há circunstância terrena ou poder infernal que possa barrar o Seu agir.",
    prayer: "Senhor Soberano, eu me submeto aos teus pensamentos e planos inabaláveis para mim hoje. Cumpre em minha história toda a tua perfeita vontade. Amém."
  },
  {
    id: 102,
    title: "Um Futuro Cheio de Esperança",
    verse: "Porque há esperança para a árvore que, se for cortada, ainda se renovará, e não cessarão os seus renovos.",
    reference: "Jó 14:7",
    category: "Esperança",
    meditation: "Mesmo que você sinta que foi cortado pelas circunstâncias difíceis ou que perdeu suas folhas, saiba que no seu espírito há uma raiz viva alimentada pela Palavra de Deus. Ao cheiro das águas do mover do Espírito Santo, você vai brotar e florescer novamente.",
    prayer: "Espírito Santo de Deus, derrama a tua chuva de refrigério sobre as minhas raízes hoje. Faze-me brotar, florescer e dar frutos abundantes novamente. Amém."
  },
  {
    id: 103,
    title: "A Segurança da Ovelha",
    verse: "As minhas ovelhas ouvem a minha voz, e eu conheço-as, e elas me seguem... e ninguém as arrebatará da minha mão.",
    reference: "João 10:27-28",
    category: "Proteção",
    meditation: "A nossa segurança não depende apenas da nossa frágil capacidade de nos segurarmos em Deus, mas da fidelidade poderosa da mão do Bom Pastor, que guarda com firmeza inabalável as ovelhas que ouvem a Sua voz e O seguem. Escute a Sua voz suave hoje através das Escrituras e siga Seus passos.",
    prayer: "Jesus, meu Bom Pastor, obrigado por me segurar firme em tuas mãos protetoras de onde ninguém pode me arrebatar. Escolho te ouvir e seguir fielmente. Amém."
  },
  {
    id: 104,
    title: "Deus Combaterá Por Vós",
    verse: "O Senhor pelejará por vós, e vós vos calareis.",
    reference: "Êxodo 14:14",
    category: "Proteção",
    meditation: "Diante do Mar Vermelho e com o exército de Faraó se aproximando, o povo de Israel entrou em desespero. A instrução divina foi clara: aquietar o coração. Muitas vezes nossa melhor atitude diante das lutas é silenciar, descansar e permitir que Deus guerree por nós.",
    prayer: "Senhor, acalmo o meu coração diante das batalhas de hoje. Escolho silenciar e confiar que Tu mesmo pelejarás por mim e me darás vitória. Amém."
  },
  {
    id: 105,
    title: "O Propósito das Nossas Vidas",
    verse: "O Senhor cumprirá o seu propósito para comigo; a tua misericórdia, ó Senhor, dura para sempre.",
    reference: "Salmos 138:8",
    category: "Propósito",
    meditation: "Podemos respirar aliviados hoje sabendo que a responsabilidade final de cumprir o plano de Deus para nossas vidas repousa na fidelidade e no poder do próprio Senhor. A Sua misericórdia inesgotável garante que Ele não abandonará o trabalho de Suas mãos.",
    prayer: "Deus eterno, obrigado por teu compromisso amoroso em cumprir o teu propósito em mim. Entrego-me inteiramente em tuas mãos criadoras e fiéis. Amém."
  },
  // FÉ (106-115)
  {
    id: 106,
    title: "Fé para Vencer os Gigantes",
    verse: "Tu vens a mim com espada, e com lança, e com escudo; porém eu venho a ti em nome do Senhor dos Exércitos.",
    reference: "1 Samuel 17:45",
    category: "Fé",
    meditation: "Os gigantes das nossas vidas parecem assustadores quando medidos pela nossa força humana. Davi não olhou para o tamanho de Golias, mas para o tamanho de Deus. A fé focaliza no Onipotente, tornando qualquer obstáculo pequeno diante do Seu nome glorioso.",
    prayer: "Senhor dos Exércitos, fortalece minha fé para enfrentar os desafios do meu dia. Reconheço pela fé que a vitória vem de Ti e não das minhas próprias forças. Amém."
  },
  {
    id: 107,
    title: "A Promessa Inabalável",
    verse: "Deus não é homem, para que minta; nem filho do homem, para que se arrependa.",
    reference: "Números 23:19",
    category: "Fé",
    meditation: "Homens podem falhar e promessas terrenas podem se quebrar, mas a Palavra de Deus permanece para sempre. Quando Deus faz uma promessa, o tempo e as circunstâncias não podem anulá-la. Descanse no caráter imutável do Criador.",
    prayer: "Deus fiel, obrigado porque a tua palavra é sim e amém. Firma meu coração nas tuas promessas eternas e afasta de mim toda dúvida. Amém."
  },
  {
    id: 108,
    title: "Crer sem Ter Visto",
    verse: "Porque me viste, Tomé, creste; bem-aventurados os que não viram e creram.",
    reference: "João 20:29",
    category: "Fé",
    meditation: "A verdadeira fé não exige provas visíveis antes de confiar. Ela crê primeiro no amor e na Palavra de Deus, e como fruto, experimenta os milagres. Bendita é a alma que confia em Cristo no escuro, pois verá a Sua luz brilhar radiante.",
    prayer: "Jesus amado, ensina-me a confiar em Ti mesmo quando meus olhos físicos não veem o caminho. Tu és a minha luz e minha certeza. Amém."
  },
  {
    id: 109,
    title: "Fé que Purifica o Coração",
    verse: "E nenhuma diferença fez entre nós e eles, purificando os seus corações pela fé.",
    reference: "Atos 15:9",
    category: "Fé",
    meditation: "A fé não altera apenas nosso futuro eterno, ela transforma nossa vida presente. Quando a fé em Jesus se estabelece em nós, o Espírito Santo limpa o coração de amarguras, discórdias e incertezas, trazendo a pureza da graça.",
    prayer: "Senhor Deus, purifica meu coração através do poder da fé em Jesus Cristo. Que meus pensamentos e intenções reflitam a tua santidade. Amém."
  },
  {
    id: 110,
    title: "Permanecendo Inabalável",
    verse: "Portanto, meus amados irmãos, sede firmes e constantes, sempre abundantes na obra do Senhor.",
    reference: "1 Coríntios 15:58",
    category: "Fé",
    meditation: "A perseverança é o selo da fé autêntica. Quando os ventos do desânimo soprarem, continue firme na oração e na prática do bem. Nenhum trabalho oferecido a Deus com fé sincera será em vão no Senhor.",
    prayer: "Pai celeste, renova minhas forças para que eu permaneça constante e firme no teu serviço, sabendo que meu trabalho no Senhor não é em vão. Amém."
  },
  {
    id: 111,
    title: "Luz para o Meu Caminho",
    verse: "Lâmpada para os meus pés é tua palavra, e luz para o meu caminho.",
    reference: "Salmos 119:105",
    category: "Fé",
    meditation: "A Palavra de Deus não ilumina a milha inteira de uma vez, mas ilumina o próximo passo que precisamos dar com fé. Caminhe passo a passo na revelação das Escrituras e veja o caminho da bênção se abrir diante de você.",
    prayer: "Senhor, guia meus passos diários através da tua Palavra sagrada. Que ela seja a bússola que orienta minhas decisões e meu falar. Amém."
  },
  {
    id: 112,
    title: "Restaurando a Confiança",
    verse: "Não rejeiteis, pois, a vossa confiança, que tem grande e glorioso galardão.",
    reference: "Hebreus 10:35",
    category: "Fé",
    meditation: "Nos momentos em que a espera se prolonga, o inimigo tenta nos convencer a abandonar a fé. Mas a Bíblia nos exorta a manter a confiança bem alta, pois há uma grande e eterna recompensa guardada para aqueles que perseveram.",
    prayer: "Pai de amor, preserva em mim uma confiança inabalável. Não permitas que o cansaço roube a minha certeza de que Tu és fiel. Amém."
  },
  {
    id: 113,
    title: "O Autor da Vida",
    verse: "Porque nele vivemos, e nos movemos, e existimos.",
    reference: "Atos 17:28",
    category: "Fé",
    meditation: "Cada respiração que damos é um presente divino. Quando compreendemos que nossa própria existência está imersa na presença de Deus, compreendemos que nunca estamos sozinhos ou desamparados no universo.",
    prayer: "Senhor Deus, em Ti encontro a razão do meu viver. Que toda a minha vida seja uma oferta contínua de louvor e gratidão a Ti. Amém."
  },
  {
    id: 114,
    title: "A Vitória que Vence o Mundo",
    verse: "Porque todo o que é nascido de Deus vence o mundo; e esta é a vitória que vence o mundo, a nossa fé.",
    reference: "1 João 5:4",
    category: "Fé",
    meditation: "O mundo tenta nos impressionar com suas pressões e tentações, mas aquele que nasceu de novo possui um poder superior: a fé em Cristo. Essa fé nos eleva acima dos padrões corrompidos e nos concede a vitória moral e espiritual.",
    prayer: "Jesus vitorioso, concede-me a graça de viver como vencedor sobre as pressões do mundo através da fé sincera no teu nome. Amém."
  },
  {
    id: 115,
    title: "A Espera que Fortalece",
    verse: "Espera no Senhor, anima-te, e ele fortalecerá o teu coração; espera, pois, no Senhor.",
    reference: "Salmos 27:14",
    category: "Fé",
    meditation: "Saber esperar no Senhor não é passividade, mas uma atitude ativa de fé e rendição. Enquanto esperamos, Deus trabalha em nosso caráter, amadurece nossas emoções e prepara a bênção perfeita no tempo certo.",
    prayer: "Senhor, fortalece o meu coração enquanto aguardo o teu agir. Ensina-me a descansar na perfeição do teu tempo. Amém."
  },

  // AMOR (116-125)
  {
    id: 116,
    title: "Amor Incondicional",
    verse: "Nisto se manifestou o amor de Deus para conosco: que Deus enviou seu Filho unigênito ao mundo, para que por ele vivamos.",
    reference: "1 João 4:9",
    category: "Amor",
    meditation: "O amor de Deus não é medido por nossos méritos, mas por Sua imensa graça. Ele não esperou que fôssemos perfeitos para nos amar; enviou Seu Filho Jesus para nos resgatar e nos dar nova vida abundante.",
    prayer: "Pai celestial, obrigado pelo amor supremo demonstrado na cruz. Ensina-me a amar o meu próximo com essa mesma graça incondicional. Amém."
  },
  {
    id: 117,
    title: "O Vínculo da Perfeição",
    verse: "E, sobre tudo isto, revesti-vos de amor, que é o vínculo da perfeição.",
    reference: "Colossenses 3:14",
    category: "Amor",
    meditation: "Todas as virtudes cristãs ganham valor e beleza quando unidas pelo amor. O amor atua como o elo que mantém a igreja, os lares e os relacionamentos em harmonia, superando as divergências com compaixão.",
    prayer: "Senhor Jesus, reveste-me do teu amor hoje. Que minhas palavras e atitudes reflitam o vínculo gracioso do teu reino. Amém."
  },
  {
    id: 118,
    title: "Amor que Lança Fora o Medo",
    verse: "No amor não há medo, antes o perfeito amor lança fora o medo.",
    reference: "1 João 4:18",
    category: "Amor",
    meditation: "O medo paralisa porque antecipa a rejeição ou o castigo. Mas quando nos sentimos verdadeiramente amados por Deus, a segurança do Seu abraço dissolve todo o receio e nos enche de paz constante.",
    prayer: "Pai amado, enche meu ser com o teu perfeito amor. Que a certeza da tua aceitação dissipe todo medo do meu coração. Amém."
  },
  {
    id: 119,
    title: "Amor em Ações e Verdade",
    verse: "Meus filhinhos, não amemos de palavra, nem de língua, mas por obra e em verdade.",
    reference: "1 João 3:18",
    category: "Amor",
    meditation: "As palavras de afeto são belas, mas o amor real se demonstra na prática: um gesto de ajuda, uma escuta atenta, um ato de perdão. O evangelho nos desafia a ser canais ativos do carinho de Deus.",
    prayer: "Senhor, transforma meus sentimentos em ações concretas de bondade e compaixão por quem precisa ao meu redor. Amém."
  },
  {
    id: 120,
    title: "Permanecendo no Amor de Cristo",
    verse: "Como o Pai me amou, também eu vos amei a vós; permanecei no meu amor.",
    reference: "João 15:9",
    category: "Amor",
    meditation: "Permanecer no amor de Cristo significa fazer da Sua presença a nossa morada habitual. Quando permanecemos n’Ele, nossas fontes espirituais nunca secam e produzimos frutos duradouros.",
    prayer: "Jesus querido, quero morar e permanecer no teu amor todos os dias. Que nada deste mundo consiga me afastar de Ti. Amém."
  },
  {
    id: 121,
    title: "Amar ao Próximo como a Si Mesmo",
    verse: "Amarás o teu próximo como a ti mesmo.",
    reference: "Mateus 22:39",
    category: "Amor",
    meditation: "A regra de ouro do reino de Deus coloca o cuidado com os outros no mesmo nível do cuidado próprio. Quando olhamos para as necessidades alheias com empatia, cumprimos o segundo grande mandamento.",
    prayer: "Deus de bondade, dá-me um coração sensível para enxergar e acolher as dores e alegrias do meu próximo. Amém."
  },
  {
    id: 122,
    title: "A Paciência do Amor",
    verse: "O amor é paciente, o amor é bondoso.",
    reference: "1 Coríntios 13:4",
    category: "Amor",
    meditation: "A paciência é uma das faces mais belas do amor. Ela nos ensina a suportar as imperfeições alheias, a esperar o tempo de maturidade dos outros e a responder com doçura às ofensas.",
    prayer: "Espírito Santo, cultiva em mim o fruto da paciência e da bondade para com todas as pessoas da minha convivência. Amém."
  },
  {
    id: 123,
    title: "Nada nos Separará do Amor de Deus",
    verse: "Porque estou certo de que, nem a morte, nem a vida... nos poderá separar do amor de Deus, que está em Cristo Jesus.",
    reference: "Romanos 8:38-39",
    category: "Amor",
    meditation: "Não há crise, dor, perseguição ou momento de solidão capaz de cortar o vínculo indestrutível do amor de Deus por você. Em Cristo, você está seguro sob a graça e o amor fiel do Pai.",
    prayer: "Senhor meu Deus, louvo o teu nome porque teu amor por mim é invencível e eterno. Descanso feliz em teus braços. Amém."
  },
  {
    id: 124,
    title: "Perdoando por Amor",
    verse: "Antes sede uns para com os outros benignos, misericordiosos, perdoando-vos uns aos outros, como também Deus vos perdoou em Cristo.",
    reference: "Efésios 4:32",
    category: "Amor",
    meditation: "O perdão é a expressão máxima do amor em um mundo imperfeito. Quando perdoamos, libertamos o outro e curamos a nós mesmos, imitando o perdão generoso que recebemos na cruz.",
    prayer: "Pai clemente, ajuda-me a perdoar de coração a quem me ofendeu, assim como fui perdoado por Ti em Cristo Jesus. Amém."
  },
  {
    id: 125,
    title: "O Maior dos Dons",
    verse: "Agora, pois, permanecem a fé, a esperança e o amor, estes três, mas o maior destes é o amor.",
    reference: "1 Coríntios 13:13",
    category: "Amor",
    meditation: "A fé e a esperança nos guiam na jornada terrena, mas o amor durará por toda a eternidade. Quando amamos verdadeiramente, estamos experimentando um pedaço do céu aqui na terra.",
    prayer: "Senhor Deus, faz do amor a marca registrada da minha caminhada e a essência de tudo o que eu fizer. Amém."
  },

  // PAZ (126-135)
  {
    id: 126,
    title: "A Paz que Excede Todo Entendimento",
    verse: "E a paz de Deus, que excede todo o entendimento, guardará os vossos corações e os vossos pensamentos em Cristo Jesus.",
    reference: "Filipenses 4:7",
    category: "Paz",
    meditation: "A paz do mundo depende de tudo estar dando certo ao redor. A paz de Deus habita no interior mesmo durante o furacão. É uma serenidade sobrenatural que guarda as emoções e a mente contra o pânico.",
    prayer: "Príncipe da Paz, guarda meu coração com a tua paz inexplicável hoje. Que meu espírito permaneça tranquilo em Ti. Amém."
  },
  {
    id: 127,
    title: "Deixando a Minha Paz",
    verse: "Deixo-vos a paz, a minha paz vos dou; não vo-la dou como o mundo a dá. Não se turbe o vosso coração, nem se atemorize.",
    reference: "João 14:27",
    category: "Paz",
    meditation: "Jesus nos deixou Seu próprio legado de paz antes de ir para a cruz. Essa paz é a garantia de que o Reino de Deus está no controle e nada pode abalar o destino reservado para os Seus filhos.",
    prayer: "Jesus amado, recebo de mãos abertas a tua paz pura. Afasta do meu coração qualquer perturbação ou sobressalto. Amém."
  },
  {
    id: 128,
    title: "Habitando em Segurança",
    verse: "Em paz também me deitarei e dormirei, porque só tu, Senhor, me fazes habitar em segurança.",
    reference: "Salmos 4:8",
    category: "Paz",
    meditation: "Dormir com a mente tranquila é uma dádiva divina. Quando entregamos as preocupações do dia nas mãos do Pai, podemos deitar a cabeça no travesseiro com a certeza de que Ele vela por nosso sono.",
    prayer: "Senhor, entrego os cuidados da minha noite em tuas mãos. Concede-me um sono reparador e cheio da tua santa paz. Amém."
  },
  {
    id: 129,
    title: "Guardado em Perfeita Paz",
    verse: "Tu conservarás em paz aquele cuja mente está firme em ti; porque ele confia em ti.",
    reference: "Isaías 26:3",
    category: "Paz",
    meditation: "A mente que se fixa nas notícias ruins e nos problemas fica agitada como o mar. Mas a mente que se fixa em Deus e em Seus atributos imutáveis permanece ancorada em perfeita tranquilidade.",
    prayer: "Deus eterno, ajuda-me a manter meu pensamento fixado em Ti. Que a tua fidelidade seja o ancoradouro da minha alma. Amém."
  },
  {
    id: 130,
    title: "Promotores da Paz",
    verse: "Bem-aventurados os pacificadores, porque eles serão chamados filhos de Deus.",
    reference: "Mateus 5:9",
    category: "Paz",
    meditation: "Ser um pacificador significa espalhar calma onde há discórdia e reconciliação onde há brigas. Os filhos de Deus carregam a marca da paz e transformam ambientes tensos em lugares de bênção.",
    prayer: "Pai celestial, faz de mim um instrumento da tua paz. Onde houver ódio ou brigas, que eu leve o teu amor e concórdia. Amém."
  },
  {
    id: 131,
    title: "O Senhor é o Meu Pastor",
    verse: "O Senhor é o meu pastor, nada me faltará. Deitar-me faz em verdes pastos, guia-me suavemente a águas tranquilas.",
    reference: "Salmos 23:1-2",
    category: "Paz",
    meditation: "O Bom Pastor sabe exatamente onde estão as águas puras e as pastagens verdes para a alma cansada. Permita que Jesus guie seu ritmo de vida para lugares de descanso e restauração espiritual.",
    prayer: "Jesus, meu Pastor, renova minhas forças e guia-me às águas puras da tua presença. Descanso no teu cuidado amoroso. Amém."
  },
  {
    id: 132,
    title: "Calmaria no Meio da Tempestade",
    verse: "E ele, despertando, repreendeu o vento, e disse ao mar: Cessa, cala-te. E o vento se aquietou, e houve grande bonança.",
    reference: "Marcos 4:39",
    category: "Paz",
    meditation: "Os discípulos achavam que afundariam, mas a voz do Mestre sobrepôs-se ao barulho das ondas. A mesma voz que acalmou o Mar da Galileia continua ordenando paz ao seu coração agitado.",
    prayer: "Senhor Jesus, fala 'paz' sobre as tempestades das minhas emoções. Eu creio na tua autoridade sobre todo vento contrário. Amém."
  },
  {
    id: 133,
    title: "A Aliança de Paz",
    verse: "Porque as montanhas se retirarão, e os outeiros serão abalados; porém a minha benignidade não se retirará de ti, e a aliança da minha paz não mudará.",
    reference: "Isaías 54:10",
    category: "Paz",
    meditation: "Tudo neste mundo pode mudar e oscilar, mas a aliança de paz firmada por Deus com Seus escolhidos permanece eterna. Deus não volta atrás em Sua aliança de amor e proteção.",
    prayer: "Deus compassivo, obrigado pela tua aliança inquebrável de paz. Tua bondade para comigo é mais firme que as montanhas. Amém."
  },
  {
    id: 134,
    title: "Paz no Relacionamento com Deus",
    verse: "Tendo sido, pois, justificados pela fé, temos paz com Deus, por nosso Senhor Jesus Cristo.",
    reference: "Romanos 5:1",
    category: "Paz",
    meditation: "A maior de todas as pazes é a reconciliação com o Criador. Através do sacrifício de Jesus, a barreira do pecado foi destruída e agora temos livre acesso à presença do Pai com alegria e sem culpa.",
    prayer: "Pai celestial, louvo-te pela salvação em Jesus e pela paz profunda de saber que sou teu filho amado pela tua graça. Amém."
  },
  {
    id: 135,
    title: "Buscando a Paz com Todos",
    verse: "Segui a paz com todos, e a santificação, sem a qual ninguém verá o Senhor.",
    reference: "Hebreus 12:14",
    category: "Paz",
    meditation: "A paz interior se reflete nos relacionamentos interpessoais. Procurar viver em paz com o próximo e manter uma vida santificada limpa os nossos olhos espirituais para ver a glória de Deus.",
    prayer: "Senhor Deus, capacita-me a conviver em harmonia com todos ao meu redor e guarda-me no teu caminho de santidade. Amém."
  },

  // FORÇA (136-145)
  {
    id: 136,
    title: "Força que se Renova",
    verse: "Mas os que esperam no Senhor renovarão as forças, subirão com asas como águias; correrão, e não se cansarão.",
    reference: "Isaías 40:31",
    category: "Força",
    meditation: "A força humana tem limites claros e até os mais jovens se cansam. Mas quando nos conectamos à fonte inesgotável do Senhor, Ele nos concede forças sobrenaturais para voar alto e vencer o cansaço.",
    prayer: "Senhor Deus, renova minhas energias físicas, mentais e espirituais hoje. Faz-me voar alto como a águia em tua presença. Amém."
  },
  {
    id: 137,
    title: "O Senhor é a Minha Força",
    verse: "O Senhor é a minha força, e o meu escudo; nele confiou o meu coração, e fui socorrido.",
    reference: "Salmos 28:7",
    category: "Força",
    meditation: "Quando nos sentimos fracos e incapazes, é o momento em que a força de Deus mais se manifesta. Reconhecer nossa fragilidade e recorrer a Deus nos transforma em guerreiros invencíveis.",
    prayer: "Deus da minha salvação, Tu és a minha fortaleza. Em Ti confio inteiramente e me alegro no teu socorro bem presente. Amém."
  },
  {
    id: 138,
    title: "Tudo Posso em Cristo",
    verse: "Posso todas as coisas em Cristo que me fortalece.",
    reference: "Filipenses 4:13",
    category: "Força",
    meditation: "Essa afirmação de Paulo não significa ter um superpoder para desejos egoístas, mas a capacidade dada por Cristo para suportar qualquer fase, enfrentando escassez ou fartura com alegria interior.",
    prayer: "Jesus, fortalece-me para superar os momentos difíceis e permanecer fiel e grato em qualquer situação da vida. Amém."
  },
  {
    id: 139,
    title: "Fortalecidos no Poder do Senhor",
    verse: "No demais, irmãos meus, fortalecei-vos no Senhor e na força do seu poder.",
    reference: "Efésios 6:10",
    category: "Força",
    meditation: "A nossa batalha diária não é contra carne e sangue, mas no reino espiritual. Por isso, não adianta confiar em armas humanas. Vista a armadura de Deus e fortaleça-se na autoridade de Cristo.",
    prayer: "Senhor soberano, visto a tua armadura espiritual hoje e confio na vitória que vem de Ti pelo poder do Espírito Santo. Amém."
  },
  {
    id: 140,
    title: "Coragem diante do Desconhecido",
    verse: "Não to mandei eu? Sê forte e corajoso; não temas, nem te espantes; porque o Senhor teu Deus é contigo, por onde quer que andares.",
    reference: "Josué 1:9",
    category: "Força",
    meditation: "Diante de um novo ciclo ou desafio gigante, o medo tenta nos paralisar. A ordem de Deus para Josué vale para nós: seja forte! A razão da nossa coragem não é nossa capacidade, mas a presença constante de Deus conosco.",
    prayer: "Pai celestial, recebo pela fé a tua promessa de companhia e proteção. Caminho com coragem e ousadia no teu nome. Amém."
  },
  {
    id: 141,
    title: "Força para os Cansados",
    verse: "Dá força ao cansado, e multiplica as forças ao que não tem nenhum vigor.",
    reference: "Isaías 40:29",
    category: "Força",
    meditation: "Se você se sente exausto hoje pelas demandas da vida, saiba que Deus é especialista em multiplicar forças onde não resta mais vigor. Apresente o seu cansaço ao Senhor em oração.",
    prayer: "Senhor misericordioso, derrama a tua energia restauradora sobre a minha alma cansada. Renova-me por completo. Amém."
  },
  {
    id: 142,
    title: "O Poder Aperfeiçoado na Fraqueza",
    verse: "A minha graça te basta, porque o meu poder se aperfeiçoa na fraqueza.",
    reference: "2 Coríntios 12:9",
    category: "Força",
    meditation: "As nossas fraquezas e limitações não são barreiras para Deus; são o palco perfeito para a exibição da Sua glória. Quando admitimos que precisamos de ajuda, a graça de Deus se derrama em abundância.",
    prayer: "Jesus amado, a tua graça me basta. Entrego minhas limitações em tuas mãos para que o teu poder se manifeste em mim. Amém."
  },
  {
    id: 143,
    title: "Inabalável como o Monte Sião",
    verse: "Os que confiam no Senhor serão como o monte Sião, que não se abala, mas permanece para sempre.",
    reference: "Salmos 125:1",
    category: "Força",
    meditation: "A confiança firme no Senhor nos concede estabilidade emocional e espiritual. As tempestades externas podem sacudir a superfície, mas a nossa estrutura continua arraigada na Rocha da Salvação.",
    prayer: "Deus eterno, firma meus pés e meu coração em Ti. Que a minha fé seja inabalável perante as surpresas da vida. Amém."
  },
  {
    id: 144,
    title: "Coragem para Enfrentar o Dia",
    verse: "Deus é o nosso refúgio e fortaleza, socorro bem presente na angústia.",
    reference: "Salmos 46:1",
    category: "Força",
    meditation: "A presença de Deus não é distante ou atrasada; Ele é socorro bem presente. Em cada aflição, o Criador do universo está ao seu lado para sustentar seus passos e lhe dar bom ânimo.",
    prayer: "Senhor meu refúgio, obrigado porque nunca estou desamparado. Em cada aflição, sinto a tua presença consoladora e forte. Amém."
  },
  {
    id: 145,
    title: "Oração que Vence a Ansiedade",
    verse: "Não estejais inquietos por coisa alguma; antes, as vossas petições sejam em tudo conhecidas diante de Deus pela oração e súplica, com ação de graças.",
    reference: "Filipenses 4:6",
    category: "Força",
    meditation: "A oração é a força mais preciosa dada ao cristão diante das pressões. Ajoelhar-se diante de Deus entregando cada preocupação com gratidão é o segredo para colocar-se de pé com firmeza e paz diante de qualquer desafio.",
    prayer: "Pai de poder, ensina-me a vencer a ansiedade em oração. Que o tempo a sós contigo seja a fonte principal da minha força diária. Amém."
  },

  // GRATIDÃO (146-155)
  {
    id: 146,
    title: "Orando com Ações de Graças",
    verse: "Em tudo dai graças, porque esta é a vontade de Deus em Cristo Jesus para convosco.",
    reference: "1 Tessalonicenses 5:18",
    category: "Gratidão",
    meditation: "Dar graças em tudo não significa agradecer pelo mal ou pela dor, mas reconhecer que Deus está no controle de todas as coisas e transformará o mal em bem. A gratidão abre os olhos para ver as bênçãos ocultas.",
    prayer: "Senhor, entrego-te meu louvor e gratidão por tudo. Sei que a tua mão cuida de mim em todas as circunstâncias. Amém."
  },
  {
    id: 147,
    title: "Bendize, ó Minha Alma, ao Senhor",
    verse: "Bendize, ó minha alma, ao Senhor, e não te esqueças de nenhum de seus benefícios.",
    reference: "Salmos 103:2",
    category: "Gratidão",
    meditation: "A nossa memória tende a registrar os problemas e esquecer as inúmeras bênçãos diárias. Exercite a gratidão intencional: lembre-se do perdão, da cura, do sustento e do livramento que Deus já lhe concedeu.",
    prayer: "Pai celestial, perdoa a minha falta de memória espiritual. Hoje eu expresso meu louvor e recordo tuas imensas bondades. Amém."
  },
  {
    id: 148,
    title: "Um Coração Agradecido",
    verse: "Entrai pelas portas dele com louvor, e em seus átrios com hinos; louvai-o, e bendizei o seu nome.",
    reference: "Salmos 100:4",
    category: "Gratidão",
    meditation: "A gratidão é a chave que abre os portões da intimidade com Deus. Quando nos aproximamos d’Ele com um coração grato, experimentamos a alegria transbordante da Sua presença incomparável.",
    prayer: "Deus de glória, entro em tua presença com cantos de alegria e profunda gratidão por quem Tu és em minha vida. Amém."
  },
  {
    id: 149,
    title: "A Fonte de Todas as Dádivas",
    verse: "Toda a boa dádiva e todo o dom perfeito vem do alto, descendo do Pai das luzes.",
    reference: "Tiago 1:17",
    category: "Gratidão",
    meditation: "Cada raio de sol, cada refeição à mesa, a saúde, a família e a paz do espírito são presentes amorosos do Pai Celestial. Reconhecer a origem das bênçãos nos mantém humildes e gratos.",
    prayer: "Pai das luzes, obrigado por cada dádiva generosa e perfeita que enche minha vida. Tu és o doador supremo. Amém."
  },
  {
    id: 150,
    title: "Sacrifício de Louvor",
    verse: "Ofereçamos sempre por ele a Deus sacrifício de louvor, isto é, o fruto dos lábios que confessam o seu nome.",
    reference: "Hebreus 13:15",
    category: "Gratidão",
    meditation: "Muitas vezes o louvor mais precioso é aquele oferecido em dias difíceis, quando o coração está triste. Agradecer a Deus em meio às lágrimas é um sacrifício suave que move o coração do Pai.",
    prayer: "Senhor, mesmo quando o dia é difícil, eu decido te louvar e agradecer. Tu és digno de todo louvor em qualquer tempo. Amém."
  },
  {
    id: 151,
    title: "Transbordando em Ações de Graças",
    verse: "Arraigados e edificados nele, e confirmados na fé... crescendo em ação de graças.",
    reference: "Colossenses 2:7",
    category: "Gratidão",
    meditation: "À medida que amadurecemos na fé, a marca da nossa maturidade é o aumento da gratidão. Um cristão enraizado em Cristo reclama menos e agradece muito mais por tudo.",
    prayer: "Jesus amado, faz-me crescer em maturidade e gratidão diária. Que minha vida transborde o teu louvor. Amém."
  },
  {
    id: 152,
    title: "O Cântico Novo no Coração",
    verse: "E pôs um novo cântico na minha boca, um hino ao nosso Deus.",
    reference: "Salmos 40:3",
    category: "Gratidão",
    meditation: "Quando Deus nos retira de um poço de lama e ansiedade, Ele coloca nos nossos lábios uma nova canção de libertação. Compartilhe o testemunho do que Deus fez por você com alegria.",
    prayer: "Senhor meu Libertador, obrigado por me tirar da escuridão. Coloca na minha boca um cântico novo de vitória. Amém."
  },
  {
    id: 153,
    title: "Celebrando a Bondade Divina",
    verse: "Grandes coisas fez o Senhor por nós, pelas quais estamos alegres.",
    reference: "Salmos 126:3",
    category: "Gratidão",
    meditation: "Olhar para trás e ver os livramentos e as portas abertas por Deus enche o coração de riso e celebração. Deus fez, faz e continuará fazendo maravilhas em favor daqueles que o amam.",
    prayer: "Deus de milagres, celebro hoje com alegria as grandes coisas que fizeste em minha história. Toda glória a Ti! Amém."
  },
  {
    id: 154,
    title: "Vivendo para a Glória de Deus",
    verse: "Quer comais quer bebais, ou façais outra qualquer coisa, fazei tudo para a glória de Deus.",
    reference: "1 Coríntios 10:31",
    category: "Gratidão",
    meditation: "Até as tarefas cotidianas mais simples do nosso dia podem se tornar um ato sagrado de louvor e gratidão quando feitas com amor e dedicadas do coração ao Criador.",
    prayer: "Senhor, dedico cada tarefa e momento do meu dia para a tua glória. Seja glorificado na minha simplicidade. Amém."
  },
  {
    id: 155,
    title: "A Gratidão Transforma Ambientes",
    verse: "A palavra de Cristo habite em vós abundantemente... cantando ao Senhor com gratidão no vosso coração.",
    reference: "Colossenses 3:16",
    category: "Gratidão",
    meditation: "A atitude de gratidão contagia as pessoas ao redor, dissipando a murmuração e trazendo o ambiente celestial para dentro dos lares e locais de trabalho. Seja um semeador de gratidão.",
    prayer: "Espírito Santo, enche meu lar e meu ambiente de trabalho com hinos de gratidão e alegria divina. Amém."
  },

  // SABEDORIA (156-165)
  {
    id: 156,
    title: "O Princípio da Sabedoria",
    verse: "O temor do Senhor é o princípio da sabedoria, e o conhecimento do Santo é a prudência.",
    reference: "Provérbios 9:10",
    category: "Sabedoria",
    meditation: "A verdadeira sabedoria não começa nas universidades ou nos livros humanos, mas no respeito reverente a Deus. Reconhecer a santidade do Criador alinha nossa mente com a verdade eterna.",
    prayer: "Senhor Deus, ensina-me a temer e respeitar a tua palavra em cada decisão. Concede-me a sabedoria que vem do alto. Amém."
  },
  {
    id: 157,
    title: "Pedindo Sabedoria a Deus",
    verse: "E, se algum de vós tem falta de sabedoria, peça-a a Deus, que a todos dá liberalmente, e não o lança em rosto.",
    reference: "Tiago 1:5",
    category: "Sabedoria",
    meditation: "Deus não cobra nem ridiculariza a nossa ignorância; Ele se alegra em derramar sabedoria abundante sobre quem pede com humildade e fé. Quando não souber o que fazer, ore antes de agir.",
    prayer: "Pai de luzes, peço-te sabedoria para lidar com os dilemas do meu dia. Guia meu entendimento com a tua verdade. Amém."
  },
  {
    id: 158,
    title: "Palavras de Vida e Cura",
    verse: "Há alguns cujas palavras são como pontas de espada, mas a língua dos sábios é saúde.",
    reference: "Provérbios 12:18",
    category: "Sabedoria",
    meditation: "O uso das nossas palavras revela a medida da nossa sabedoria. Palavras precipitadas ferem como espadas, mas a fala sábia traz cura, consolo, edificação e esperança aos ouvintes.",
    prayer: "Senhor, guarda a minha língua e os meus lábios. Que minhas palavras sejam fonte de vida, cura e restauração. Amém."
  },
  {
    id: 159,
    title: "Caminhando com os Sábios",
    verse: "O que anda com os sábios ficará sábio, mas o companheiro dos tolos será destruído.",
    reference: "Provérbios 13:20",
    category: "Sabedoria",
    meditation: "As nossas companhias exercem uma enorme influência em nosso caráter e escolhas. Busque andar com pessoas que temem a Deus, que amam a verdade e que incentivam seu crescimento espiritual.",
    prayer: "Pai celeste, concede-me discernimento para escolher amizades sábias e abençoadas que me aproximem de Ti. Amém."
  },
  {
    id: 160,
    title: "A Mansidão da Sabedoria",
    verse: "Mas a sabedoria que do alto vem é, primeiramente pura, depois pacífica, moderada, tratável, cheia de misericórdia.",
    reference: "Tiago 3:17",
    category: "Sabedoria",
    meditation: "A sabedoria do céu não é arrogante ou agressiva. Ela é marcada pela mansidão, pela pureza e pela capacidade de tratar as pessoas com misericórdia e moderação constante.",
    prayer: "Senhor Jesus, enche-me da tua sabedoria pura e humilde. Que eu seja tratável e misericordioso para com todos. Amém."
  },
  {
    id: 161,
    title: "Contando os Nossos Dias",
    verse: "Ensina-nos a contar os nossos dias, de tal maneira que alcancemos corações sábios.",
    reference: "Salmos 90:12",
    category: "Sabedoria",
    meditation: "O tempo nesta terra é curto e precioso. A verdadeira sabedoria consiste em priorizar aquilo que é eterno: a salvação, o amor à família, a comunhão com Deus e o investimento em vidas humanas.",
    prayer: "Senhor Deus, ensina-me a valorizar cada dia como um presente precioso e a investir meu tempo no que é eterno. Amém."
  },
  {
    id: 162,
    title: "Guardando o Coração",
    verse: "Sobre tudo o que se deve guardar, guarda o teu coração, porque dele procedem as fontes da vida.",
    reference: "Provérbios 4:23",
    category: "Sabedoria",
    meditation: "O coração é o centro da vontade e das emoções. Proteger o coração de amarguras, ressentimentos e contaminações morais é o ato mais inteligente para preservar a pureza espiritual da vida.",
    prayer: "Pai amado, guarda o meu coração contra as sementes do mal e da amargura. Mantém minhas fontes interiores puras. Amém."
  },
  {
    id: 163,
    title: "O Prudente Constrói sobre a Rocha",
    verse: "Todo aquele que ouve estas minhas palavras e as pratica é como um homem prudente.",
    reference: "Mateus 7:24",
    category: "Sabedoria",
    meditation: "Saber a teoria bíblica sem praticar não produz sabedoria. O prudente é aquele que escuta a voz de Jesus e aplica imediatamente no seu trabalho, lar e vida pessoal.",
    prayer: "Senhor Jesus, concede-me a graça de ser um praticante prudente da tua palavra, edificado na Rocha. Amém."
  },
  {
    id: 164,
    title: "A Resposta Branda",
    verse: "A resposta branda desvia o furor, mas a palavra dura suscita a ira.",
    reference: "Provérbios 15:1",
    category: "Sabedoria",
    meditation: "Apagar o fogo de uma discussão requer a sabedoria da serenidade. Uma resposta mansa e cheia de autocontrole neutraliza o conflito e preserva a paz nos relacionamentos.",
    prayer: "Senhor, dá-me autocontrole e serenidade no falar. Que a minha resposta branda seja um instrumento de paz. Amém."
  },
  {
    id: 165,
    title: "Conselhos de Sabedoria",
    verse: "Onde não há conselho os projetos saem vãos, mas na multidão de conselheiros há firmeza.",
    reference: "Provérbios 15:22",
    category: "Sabedoria",
    meditation: "A autossuficiência e o orgulho levam a erros custosos. O sábio reconhece que precisa aprender e busca o conselho prudente de irmãos espirituais experientes antes de grandes decisões.",
    prayer: "Pai celestial, livra-me da soberba de achar que sei tudo. Ensina-me a ouvir conselhos sábios e tementes a Ti. Amém."
  },

  // ANSIEDADE (166-175)
  {
    id: 166,
    title: "Lançando as Ansiedades sobre Ele",
    verse: "Lançando sobre ele toda a vossa ansiedade, porque ele tem cuidado de vós.",
    reference: "1 Pedro 5:7",
    category: "Ansiedade",
    meditation: "A ansiedade surge quando tentamos carregar um fardo de preocupações que não nos cabe sustentar. Entregue os seus amanhãs nas mãos de Deus, pois Ele cuida de você com amor infinito.",
    prayer: "Pai amado, entrego em tuas mãos todas as minhas ansiedades e medos do futuro. Descanso no teu cuidado perfeito. Amém."
  },
  {
    id: 167,
    title: "Não Andeis Ansiosos",
    verse: "Não andeis ansiosos por coisa alguma; antes as vossas petições sejam em tudo conhecidas diante de Deus pela oração.",
    reference: "Filipenses 4:6",
    category: "Ansiedade",
    meditation: "O remédio divino contra a ansiedade é a oração confiante acompanhada de gratidão. Sempre que um pensamento de pavor tentar invadir sua mente, transforme esse pensamento em uma petição de fé a Deus.",
    prayer: "Senhor, troco minhas preocupações por orações de fé. Entrego-te minhas causas e recebo a tua paz celestial. Amém."
  },
  {
    id: 168,
    title: "Basta a Cada Dia o Seu Mal",
    verse: "Não vos inquieteis, pois, pelo dia de amanhã, porque o dia de amanhã cuidará de si mesmo.",
    reference: "Mateus 6:34",
    category: "Ansiedade",
    meditation: "Viver antecipando as dores do futuro esgota as energias do presente. Deus nos concede a graça necessária para o dia de hoje. Viva um dia de cada vez debaixo da provisão diária do Senhor.",
    prayer: "Pai celestial, ajuda-me a viver o dia de hoje com gratidão e confiança, sem me desgastar com as incertezas do amanhã. Amém."
  },
  {
    id: 169,
    title: "Olhai para as Aves do Céu",
    verse: "Olhai para as aves do céu... o vosso Pai celestial as alimenta. Não valeis vós muito mais do que elas?",
    reference: "Mateus 6:26",
    category: "Ansiedade",
    meditation: "Se o Criador cuida com tanto carinho de pequenos passarinhos que não semeiam nem colhem, quanto mais cuidará de você, Seu filho amado, comprado com o sangue precioso de Jesus!",
    prayer: "Senhor Deus, obrigado por teu imenso amor e cuidado. Sei que tenho um valor incalculável para Ti e não serei desamparado. Amém."
  },
  {
    id: 170,
    title: "O Pavor Noturno Desfeito",
    verse: "Não terás medo do pavor noturno, nem da seta que voa de dia.",
    reference: "Salmos 91:5",
    category: "Ansiedade",
    meditation: "Os ataques de ansiedade costumam se intensificar no silêncio da noite. Medite na verdade do Salmo 91 sobre a sua mente: você está abrigado sob o cuidado do Altíssimo e guardado de todo pavor.",
    prayer: "Deus meu refúgio, entrego minha mente à tua proteção durante o dia e a noite. Afasta de mim todo pavor no nome de Jesus. Amém."
  },
  {
    id: 171,
    title: "Descarregando o Fardo",
    verse: "Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.",
    reference: "Mateus 11:28",
    category: "Ansiedade",
    meditation: "Jesus faz um convite pessoal para quem está sobrecarregado pelas emoções e exigências da vida. Chegar até Ele significa trocar o peso insuportável pela leveza do Seu suave jugo.",
    prayer: "Jesus amado, venho a Ti trazer a minha alma cansada. Acolho o teu alívio, a tua paz e o teu suave descanso. Amém."
  },
  {
    id: 172,
    title: "Em Meio à Multidão de Solicitudes",
    verse: "Na multidão dos meus pensamentos dentro de mim, as tuas consolações recreiam a minha alma.",
    reference: "Salmos 94:19",
    category: "Ansiedade",
    meditation: "Quando a mente se transforma em um turbilhão de pensamentos confusos, as consolações da Palavra de Deus vêm como uma brisa suave, trazendo alento, direção e refresco para o espírito.",
    prayer: "Senhor, no meio dos pensamentos agitados que tentam me confundir, que o teu Espírito traga consolação e ordem ao meu ser. Amém."
  },
  {
    id: 173,
    title: "A Boa Palavra que Alegra o Coração",
    verse: "A ansiedade no coração do homem o abate, mas a boa palavra o alegra.",
    reference: "Provérbios 12:25",
    category: "Ansiedade",
    meditation: "A ansiedade é um fardo pesado que entristece a alma, mas uma palavra de fé, esperança e encorajamento tem o poder de reerguer o ânimo e devolver a alegria de viver.",
    prayer: "Senhor, enche-me com a tua boa Palavra hoje. Usa-me também para levar palavras de vida e alegria a quem está abatido. Amém."
  },
  {
    id: 174,
    title: "Firmeza e Tranquilidade",
    verse: "Não temerá maus relatos; o seu coração está firme, confiando no Senhor.",
    reference: "Salmos 112:7",
    category: "Ansiedade",
    meditation: "O cristão cujo coração está ancorado em Deus não entra em pavor diante de más notícias. Ele sabe que, independente da notícia, Deus continua no trono reinando com sabedoria.",
    prayer: "Pai celestial, firma o meu coração em Ti. Que nenhum boato ou má notícia abale a minha confiança na tua soberania. Amém."
  },
  {
    id: 175,
    title: "O Braço Forte de Deus",
    verse: "Não temas, porque eu sou contigo; não te assombres, porque eu sou o teu Deus; eu te fortaleço, e te ajudo, e te sustento com a destra da minha justiça.",
    reference: "Isaías 41:10",
    category: "Ansiedade",
    meditation: "Nesta promessa Deus nos dá cinco garantias: Ele é conosco, Ele é nosso Deus, Ele nos fortalece, Ele nos ajuda e Ele nos sustenta com Sua mão vitoriosa. Você não precisa temer!",
    prayer: "Senhor Deus, recebo pela fé esta promessa. Sei que estás comigo e que a tua mão direita vitoriosa me sustenta em tudo. Amém."
  },

  // ESPERANÇA (176-185)
  {
    id: 176,
    title: "A Âncora da Alma",
    verse: "A qual temos como âncora da alma, segura e firme, e que penetra até ao interior do véu.",
    reference: "Hebreus 6:19",
    category: "Esperança",
    meditation: "A esperança cristã não é um mero desejo otimista, mas uma âncora espiritual presa na presença inabalável de Deus. Quando as ondas da vida balançarem o seu barco, a âncora manterá você seguro.",
    prayer: "Senhor Jesus, minha esperança está ancorada na tua fidelidade eterna. Que minha alma permaneça firme e segura em Ti. Amém."
  },
  {
    id: 177,
    title: "Renovando a Esperança",
    verse: "Quero trazer à memória o que me pode dar esperança.",
    reference: "Lamentações 3:21",
    category: "Esperança",
    meditation: "O profeta Jeremias estava cercado de ruínas, mas decidiu intencionalmente focar sua mente na misericórdia de Deus. Traga à memória as vitórias passadas e alimente sua esperança no Senhor.",
    prayer: "Pai misericordioso, decido lembrar das tuas fiéis misericórdias que se renovam a cada manhã. A minha esperança está em Ti. Amém."
  },
  {
    id: 178,
    title: "A Misericórdia Renovada a Cada Manhã",
    verse: "As misericórdias do Senhor são a causa de não sermos consumidos... renovam-se cada manhã; grande é a tua fidelidade.",
    reference: "Lamentações 3:22-23",
    category: "Esperança",
    meditation: "A cada alvorecer, Deus disponibiliza um estoque inteiramente novo de compaixão e graça para o nosso dia. O ontem passou com seus erros e dores; hoje é um novo dia de recomeço com Deus.",
    prayer: "Deus fiel, agradeço pelas tuas misericórdias que se renovam neste novo dia. Recebo a tua graça para recomeçar com esperança. Amém."
  },
  {
    id: 179,
    title: "O Deus de Toda a Esperança",
    verse: "Ora o Deus de esperança vos encha de todo o gozo e paz em crença, para que abundeis em esperança pelo poder do Espírito Santo.",
    reference: "Romanos 15:13",
    category: "Esperança",
    meditation: "Deus é a própria fonte da esperança. Quando somos cheios do Seu Espírito, a esperança não apenas habita em nós, mas transborda para consolar e encorajar outras pessoas ao nosso redor.",
    prayer: "Deus da esperança, enche-me com a tua alegria e paz no crer. Que o teu Espírito faça transbordar esperança em meu ser. Amém."
  },
  {
    id: 180,
    title: "Esperança que Não Decepciona",
    verse: "E a esperança não traz confusão, porquanto o amor de Deus está derramado em nossos corações pelo Espírito Santo.",
    reference: "Romanos 5:5",
    category: "Esperança",
    meditation: "A esperança no Senhor nunca termina em vergonha ou decepção. O cumprimento das promessas divinas virá no tempo certo e superará todas as nossas expectativas humanas.",
    prayer: "Senhor, confio que a esperança em Ti jamais me decepcionará. Derrama o teu amor em meu coração hoje. Amém."
  },
  {
    id: 181,
    title: "Luz na Escuridão",
    verse: "O povo que andava em trevas viu uma grande luz, e sobre os que habitavam na região da sombra da morte resplandeceu a luz.",
    reference: "Isaías 9:2",
    category: "Esperança",
    meditation: "Por mais densas que pareçam as trevas ao seu redor, a luz de Cristo é infinitamente mais poderosa. O nascimento e a presença de Jesus trazem o amanhecer da esperança às situações mais sombrias.",
    prayer: "Jesus, Luz do Mundo, resplandece sobre qualquer área escura da minha vida. Traze o alvorecer da tua vitória. Amém."
  },
  {
    id: 182,
    title: "Aguardando Mais que os Guardas pela Manhã",
    verse: "A minha alma espera pelo Senhor, mais do que os guardas pelo romper da manhã.",
    reference: "Salmos 130:6",
    category: "Esperança",
    meditation: "O guarda da noite tem a certeza absoluta de que a manhã vai chegar. Da mesma forma, podemos aguardar o agir de Deus com a certeza inabalável de que a Sua luz surgirá em nosso favor.",
    prayer: "Senhor, minha alma aguarda ansiosa e confiante pela tua intervenção. Sei que a tua luz raiará no meu caminho. Amém."
  },
  {
    id: 183,
    title: "A Glória Futura",
    verse: "Porque para mim tenho por certo que as aflições deste tempo presente não são para comparar com a glória que em nós há de ser revelada.",
    reference: "Romanos 8:18",
    category: "Esperança",
    meditation: "Todas as dores e sofrimentos do tempo presente são temporários e leves quando comparados com o peso eterno de glória e felicidade que Deus preparou para os Seus salvos na eternidade.",
    prayer: "Pai eterno, ajuda-me a manter os olhos no meu destino celestial. Que a glória futura me dê forças para superar os desafios de hoje. Amém."
  },
  {
    id: 184,
    title: "Ressuscitados para uma Viva Esperança",
    verse: "Nos gerou de novo para uma viva esperança, pela ressurreição de Jesus Cristo dentre os mortos.",
    reference: "1 Pedro 1:3",
    category: "Esperança",
    meditation: "A ressurreição de Cristo garantiu que a morte e o fracasso não têm a última palavra. Em Jesus temos uma viva esperança que supera os túmulos das impossibilidades terrenas.",
    prayer: "Jesus ressuscitado, louvo-te porque estás vivo e operante! Tua vitória me concede uma viva esperança para todos os dias. Amém."
  },
  {
    id: 185,
    title: "Regozijando-se na Esperança",
    verse: "Alegrai-vos na esperança, sede pacientes na tribulação, perseverai na oração.",
    reference: "Romanos 12:12",
    category: "Esperança",
    meditation: "Este versículo resume a atitude do cristão vitorioso: alegria por causa da esperança futura, paciência durante as lutas presentes e constante perseverança na vida de oração.",
    prayer: "Senhor, concede-me alegria na esperança, paciência nas lutas e uma vida de oração fervorosa e constante. Amém."
  },

  // ORAÇÃO (186-195)
  {
    id: 186,
    title: "O Poder da Oração do Justo",
    verse: "A oração feita por um justo pode muito em seus efeitos.",
    reference: "Tiago 5:16",
    category: "Oração",
    meditation: "Nunca subestime o poder de uma oração sincera feita por um coração alinhado com Deus. A oração da fé move a mão Onipotente e desata bênçãos espirituais sobre famílias e nações.",
    prayer: "Pai celestial, ensina-me a orar com fervor e alinhamento com a tua vontade. Que minhas orações produzam frutos poderosos. Amém."
  },
  {
    id: 187,
    title: "Clama a Mim e Responder-te-ei",
    verse: "Clama a mim, e responder-te-ei, e anunciar-te-ei coisas grandes e firmes que não sabes.",
    reference: "Jeremias 33:3",
    category: "Oração",
    meditation: "Deus tem respostas, direção e grandes obras conforme a Sua Palavra para revelar àqueles que O buscam de todo o coração. O clamor em oração é o convite para conhecer os tesouros profundos da sabedoria divina.",
    prayer: "Senhor Deus, eu clamo a Ti hoje. Revela-me a tua vontade e mostra-me os caminhos grandes e firmes que preparaste. Amém."
  },
  {
    id: 188,
    title: "Buscai o Senhor Enquanto se Pode Achar",
    verse: "Buscai ao Senhor enquanto se pode achar, invocai-o enquanto está perto.",
    reference: "Isaías 55:6",
    category: "Oração",
    meditation: "O tempo de buscar a Deus é hoje. Aproveite a oportunidade da graça para se aproximar do Pai em oração, pois Ele está sempre perto dos que O invocam em verdade.",
    prayer: "Senhor, busco a tua face neste momento. Quero viver em constante comunhão contigo, aproveitando o tempo da tua graça. Amém."
  },
  {
    id: 189,
    title: "Pedindo, Buscando e Batendo",
    verse: "Pedi, e dar-se-vos-á; buscai, e encontrareis; batei, e abrir-se-vos-á.",
    reference: "Mateus 7:7",
    category: "Oração",
    meditation: "Jesus enfatizou a perseverança na oração através de três ações contínuas: pedir, buscar e bater. A persistência amorosa na oração demonstra a profundidade da nossa fé e confiança no Pai.",
    prayer: "Pai amado, continuo pedindo, buscando e batendo na tua porta. Confio na tua bondade para responder no tempo perfeito. Amém."
  },
  {
    id: 190,
    title: "Orando Sem Cessar",
    verse: "Orai sem cessar.",
    reference: "1 Tessalonicenses 5:17",
    category: "Oração",
    meditation: "Orar sem cessar não significa ficar de joelhos o dia todo, mas cultivar uma atitude contínua de conversa interna com Deus em meio às atividades, decisões e pensamentos do cotidiano.",
    prayer: "Senhor, faz da minha mente um altar contínuo de oração e comunhão contigo ao longo de todo o meu dia. Amém."
  },
  {
    id: 191,
    title: "A Intercessão do Espírito Santo",
    verse: "E da mesma maneira também o Espírito ajuda as nossas fraquezas; porque não sabemos o que havemos de pedir... mas o mesmo Espírito intercede por nós.",
    reference: "Romanos 8:26",
    category: "Oração",
    meditation: "Nos momentos de tanta dor em que as palavras falham e nos faltam gemidos articulados, o Espírito Santo assume nossa causa e traduz a angústia em oração perfeita diante do Pai.",
    prayer: "Espírito Santo de Deus, obrigado por interceder por mim quando faltam palavras em minha boca. Guia minhas orações. Amém."
  },
  {
    id: 192,
    title: "Entrando no Quarto Secreto",
    verse: "Mas tu, quando orares, entra no teu quarto e, fechando a tua porta, ora a teu Pai que está em secreto; e teu Pai, que vê em secreto, te recompensará.",
    reference: "Mateus 6:6",
    category: "Oração",
    meditation: "O lugar secreto de oração é onde a alma é desnudada diante do Pai sem máscaras nem religiosidade. É na intimidade com Deus que recebemos autoridade, paz e recompensa pública.",
    prayer: "Pai celestial, amo estar no lugar secreto contigo. Que o meu momento a sós no teu altar seja a minha maior prioridade. Amém."
  },
  {
    id: 193,
    title: "Orando no Espírito",
    verse: "Orando em todo o tempo com toda a oração e súplica no Espírito.",
    reference: "Efésios 6:18",
    category: "Oração",
    meditation: "Orar no Espírito significa ser guiado pelo Espírito Santo sobre o que e como orar, em vez de repetir palavras mecânicas. É uma oração viva, fervorosa e conectada ao coração de Deus.",
    prayer: "Espírito Santo, inspira minhas orações e alinha meus pedidos aos desejos do Reino de Deus. Amém."
  },
  {
    id: 194,
    title: "Oração de Agradecimento e Louvor",
    verse: "Perseverai em oração, velando nela com ação de graças.",
    reference: "Colossenses 4:2",
    category: "Oração",
    meditation: "Uma vida de oração equilibrada une os pedidos de ajuda à celebração e gratidão pelas bênçãos já recebidas. Agradecer na oração fortalece a certeza da resposta divina.",
    prayer: "Senhor Deus, persevero em oração com o coração repleto de agradecimento por tudo o que já fizeste e ainda farás. Amém."
  },
  {
    id: 195,
    title: "O Trono da Graça",
    verse: "Cheguemos, pois, com confiança ao trono da graça, para que possamos alcançar misericórdia e achar graça.",
    reference: "Hebreus 4:16",
    category: "Oração",
    meditation: "Não nos aproximamos de Deus como mendigos assustados, mas como filhos amados convidados a se assentarem diante do Trono da Graça para receber misericórdia e socorro oportuno.",
    prayer: "Pai amado, aproximo-me do teu trono da graça com ousadia e fé em Jesus. Obrigado pelo teu acolhimento amoroso. Amém."
  },

  // PROPÓSITO E PROTEÇÃO (196-205)
  {
    id: 196,
    title: "Criados para Boas Obras",
    verse: "Porque somos feitura sua, criados em Cristo Jesus para as boas obras, as quais Deus preparou para que andássemos nelas.",
    reference: "Efésios 2:10",
    category: "Propósito",
    meditation: "Você é uma obra de arte exclusiva de Deus, desenhada com amor e dotada de talentos específicos para cumprir boas obras preparadas desde a eternidade. Caminhe no seu propósito divino com alegria.",
    prayer: "Senhor meu Criador, obrigado por me desenhar com um propósito lindo. Usa meus talentos para abençoar vidas e glorificar teu nome. Amém."
  },
  {
    id: 197,
    title: "Chamados Segundo o Seu Propósito",
    verse: "E sabemos que todas as coisas contribuem juntamente para o bem daqueles que amam a Deus, daqueles que são chamados segundo o seu propósito.",
    reference: "Romanos 8:28",
    category: "Propósito",
    meditation: "Até mesmo os erros do passado, os desvios e as dores são tecidos pela sabedoria de Deus para produzir o seu bem final e o cumprimento do Seu propósito eterno em sua vida.",
    prayer: "Deus soberano, confio que Tu usas todas as fases da minha vida para o meu bem e para o teu propósito eterno. Amém."
  },
  {
    id: 198,
    title: "Sal e Luz do Mundo",
    verse: "Vós sois o sal da terra... Vós sois a luz do mundo; não se pode esconder uma cidade edificada sobre um monte.",
    reference: "Mateus 5:13-14",
    category: "Propósito",
    meditation: "O seu propósito diário onde quer que esteja é dar sabor com o amor de Cristo e iluminar a escuridão com a verdade e a integridade do Evangelho. Seja luz nos seus relacionamentos.",
    prayer: "Jesus amado, faz-me ser sal que preserva o bem e luz que ilumina a vida das pessoas ao meu redor hoje. Amém."
  },
  {
    id: 199,
    title: "A Vontade Boa, Agradável e Perfeita",
    verse: "Para que experimenteis qual seja a boa, agradável, e perfeita vontade de Deus.",
    reference: "Romanos 12:2",
    category: "Propósito",
    meditation: "Quando renovamos nossa mente através da Palavra e recusamos os moldes errados do mundo, descobrimos por experiência própria que os planos de Deus são infinitamente melhores que os nossos.",
    prayer: "Pai celestial, entrego-me inteiramente à tua boa, agradável e perfeita vontade para minha vida. Amém."
  },
  {
    id: 200,
    title: "Anjos Protetores ao Redor",
    verse: "Porque aos seus anjos dará ordem a teu respeito, para te guardarem em todos os teus caminhos.",
    reference: "Salmos 91:11",
    category: "Proteção",
    meditation: "Existem exércitos celestiais invisíveis destacados por Deus para guardar Seus filhos nas viagens, nas ruas e nos afazeres diários. Caminhe em paz sabendo da escolta divina ao seu redor.",
    prayer: "Senhor dos Exércitos, agradeço pelo envio dos teus anjos para guardar a mim e à minha família em todos os caminhos. Amém."
  },
  {
    id: 201,
    title: "O Escondedouro do Altíssimo",
    verse: "Aquele que habita no esconderijo do Altíssimo, à sombra do Onipotente descansará.",
    reference: "Salmos 91:1",
    category: "Proteção",
    meditation: "O esconderijo do Altíssimo é a presença de Deus cultivada em oração e obediência. Estar debaixo da sombra do Todo-Poderoso é a maior garantia de segurança física, emocional e espiritual.",
    prayer: "Deus Onipotente, escolho habitar no teu esconderijo e descansar seguro debaixo da tua sombra protetora. Amém."
  },
  {
    id: 202,
    title: "Guardando a Tua Saída e a Tua Entrada",
    verse: "O Senhor guardará a tua saída e a tua entrada, desde agora e para sempre.",
    reference: "Salmos 121:8",
    category: "Proteção",
    meditation: "Ao sair de casa pela manhã ou ao retornar ao lar no fim do dia, a bênção de Deus o acompanha. Ele guarda seus passos no trânsito, no trabalho e na convivência familiar.",
    prayer: "Senhor meu Guarda, abençoa a minha saída e a minha entrada hoje. Guarda meus passos de todo o mal. Amém."
  },
  {
    id: 203,
    title: "A Armadura Inviolável",
    verse: "O Guarda de Israel não tosquenejará nem dormirá.",
    reference: "Salmos 121:4",
    category: "Proteção",
    meditation: "Os guardas humanos se cansam e dormem, mas o Guarda da sua alma nunca pisca ou se descuida. Deus vela por você 24 horas por dia com atenção ininterrupta e amor perene.",
    prayer: "Senhor Deus de Israel, louvo-te porque nunca dormes e velas continuamente por minha vida e meus entes queridos. Amém."
  },
  {
    id: 204,
    title: "A Luta Pertence ao Senhor",
    verse: "Da parte do Senhor vem a salvação; sobre o teu povo seja a tua bênção.",
    reference: "Salmos 3:8",
    category: "Proteção",
    meditation: "Diante de oposições ou incompreensões, lembre-se de que a salvação e a vitória pertencem a Deus. Ele defende a causa dos Seus servos e abençoa com honra os que n’Ele confiam.",
    prayer: "Senhor meu Libertador, confio que de Ti vem a minha salvação e vitória. Derrama a tua bênção sobre mim e meu lar. Amém."
  },
  {
    id: 205,
    title: "A Fiel Torre Forte",
    verse: "Torre forte é o nome do Senhor; para ela corre o justo, e está em alto refúgio.",
    reference: "Provérbios 18:10",
    category: "Proteção",
    meditation: "Antigamente, a torre forte da cidade era o lugar mais seguro durante uma invasão. O Nome de Jesus é a nossa torre forte e inabalável: corra para Ele em oração e encontre proteção absoluta.",
    prayer: "Senhor Jesus, Nome que está sobre todo nome, Tu és a minha torre forte. Corro para Ti e encontro refúgio e paz eterna. Amém."
  },
  ...devotionalsExtraPt1,
  ...devotionalsExtraPt2,
  ...devotionalsExtraPt3
];

export const getLocalizedDevotionals = (language: string = "pt"): Devotional[] => {
  if (language === "en") {
    return devotionalsEn;
  }
  return devotionals;
};

export const getTodayDevotional = (language: string = "pt"): Devotional => {
  const list = getLocalizedDevotionals(language);
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - startOfYear.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  const index = (dayOfYear + now.getDate()) % list.length;
  return list[index] || list[0];
};
