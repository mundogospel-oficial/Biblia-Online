export type SituationCategory = 'cruzes' | 'cenarios' | 'simbolos' | 'personagens' | 'momentos';

export interface BiblicalSituation {
  id: string;
  title: string;
  category: SituationCategory;
  categoryLabel: string;
  description: string;
  prompt: string;
  directEnglishPrompt: string;
  requiresHuman: boolean;
  badge: string;
}

export const BIBLICAL_SITUATION_CATEGORIES = [
  { id: 'todas', label: 'Todas as Situações' },
  { id: 'momentos', label: '🌱 Momentos da Vida & Fé' },
  { id: 'cruzes', label: '✝️ Cruzes e Gólgota (Sem Pessoas)' },
  { id: 'cenarios', label: '🌄 Cenários e Sepulcro (Sem Pessoas)' },
  { id: 'simbolos', label: '👑 Símbolos e Animais (Sem Pessoas)' },
  { id: 'personagens', label: '👤 Personagens Bíblicos Fidedignos' }
] as const;

export const BIBLICAL_SITUATIONS: BiblicalSituation[] = [
  // 0. MOMENTOS DA VIDA & FÉ
  {
    id: 'oracao-manha-amanhecer',
    title: 'Oração e Devoção Matinal',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Momento sereno de oração e leitura da Palavra no nascer do sol',
    prompt: 'Bíblia aberta sobre mesa de madeira acolhedora ao amanhecer, feixe de luz solar dourada entrando pela janela, xícara e atmosfera de paz e devocional',
    directEnglishPrompt: 'An open ancient leather-bound Holy Bible resting on a warm rustic wooden table next to a steaming ceramic coffee mug at peaceful sunrise, gentle golden morning sunlight streaming through window illuminating highlighted verses, quiet devotional morning, no faces, photorealistic 8k, tack-sharp focus',
    requiresHuman: false,
    badge: 'Devoção'
  },
  {
    id: 'leitura-biblica-familia',
    title: 'Altar da Família e Oração no Lar',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Família unida em oração e leitura da Bíblia na sala de estar',
    prompt: 'Família em harmonia reunida na sala iluminada lendo a Bíblia e orando juntos, atmosfera de amor, paz e comunhão sagrada',
    directEnglishPrompt: 'A loving family gathered together peacefully in warm cozy living room, reading from an open Holy Bible together in gentle golden lighting, atmospheric feeling of faith, unity and spiritual warmth, photorealistic 8k',
    requiresHuman: true,
    badge: 'Família'
  },
  {
    id: 'superacao-tempestade-fe',
    title: 'Paz no Meio da Tempestade',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Fé inabalável e luz de esperança surgindo em meio aos ventos e tempestades',
    prompt: 'Pessoa em atitude de fé e esperança com braços estendidos olhando para o céu onde raios de luz divina rompem as nuvens escuras de tempestade',
    directEnglishPrompt: 'A person standing courageously on a high ocean cliff in storm, looking up as brilliant golden beams of celestial divine light break through heavy dark storm clouds, powerful metaphor of faith overcoming trials, cinematic lighting, 8k',
    requiresHuman: true,
    badge: 'Superação'
  },
  {
    id: 'gratidao-vitorias-conquistadas',
    title: 'Gratidão pelas Vitórias',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Coração grato a Deus no topo da montanha ao pôr do sol',
    prompt: 'Pessoa de braços abertos em sinal de gratidão no topo de uma colina ao pôr do sol dourado, celebrando a bênção e a vitória concedida por Deus',
    directEnglishPrompt: 'A figure standing with arms outstretched wide in profound gratitude atop a scenic mountain peak at fiery golden sunset, atmospheric celebration of victory and divine blessing, cinematic masterwork 8k',
    requiresHuman: true,
    badge: 'Gratidão'
  },
  {
    id: 'cura-e-consolo-enfermo',
    title: 'Oração de Cura e Consolo',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Mãos unidas em oração com fé pela restauração da saúde',
    prompt: 'Mãos acolhedoras segurando carinhosamente a mão de alguém acamado, luz suave celestial emanando, simbolizando oração de cura e compaixão',
    directEnglishPrompt: 'Gentle hands holding another hand in compassionate healing prayer, soft warm celestial light surrounding the hands, deeply moving quiet atmosphere of hope and restoration, 8k uhd',
    requiresHuman: true,
    badge: 'Cura'
  },
  {
    id: 'louvor-comunidade-adoracao',
    title: 'Louvor e Adoração na Comunidade',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Momento de adoração vibrante com mãos erguidas em louvor',
    prompt: 'Multidão em ambiente de adoração com mãos erguidas para o céu, luzes calorosas e atmosfera de profunda presença espiritual e louvor',
    directEnglishPrompt: 'A congregation in passionate worship with hands raised toward heavenly light rays, warm golden ambient lighting, deep atmosphere of joy and spiritual presence, photorealistic 8k',
    requiresHuman: true,
    badge: 'Adoração'
  },
  {
    id: 'descanso-noite-paz',
    title: 'Paz e Descanso ao Fim do Dia',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Oração da noite e entregando as preocupações a Deus',
    prompt: 'Quarto aconchegante à noite com Bíblia aberta na cabeceira, vela acesa com chama serena e visão de céu estrelado pela janela, paz profunda',
    directEnglishPrompt: 'A cozy peaceful bedroom scene at night, open Bible resting on wooden bedside table next to a glowing warm candle, view of calm starry night sky through window, deep rest in God, 8k',
    requiresHuman: false,
    badge: 'Paz'
  },
  {
    id: 'refugio-angustia-solidao',
    title: 'Refúgio na Hora da Angústia',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Pessoa em oração sincera encontrando consolo nas promessas de Deus',
    prompt: 'Pessoa dobrando os joelhos em oração num local silencioso, feixe acolhedor de luz celestial envolvendo seus ombros com paz e segurança',
    directEnglishPrompt: 'A solitary person kneeling in quiet sincere prayer in rustic sanctuary, a warm golden beam of heavenly light enveloping them, feeling of comfort, refuge and divine presence, 8k uhd',
    requiresHuman: true,
    badge: 'Consolo'
  },
  {
    id: 'novo-comeco-esperanca',
    title: 'Fé para um Novo Começo',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Caminhando em direção à luz em uma estrada limpa ao amanhecer',
    prompt: 'Pessoa caminhando com esperança em uma bela estrada cercada de campos no nascer do sol radiante, simbolizando recomeço com Deus',
    directEnglishPrompt: 'A person walking with confidence and hope along a picturesque country road at vibrant sunrise, surrounded by blooming fields, symbolizing new beginnings with faith, 8k',
    requiresHuman: true,
    badge: 'Esperança'
  },
  {
    id: 'decisao-sabedoria-oracao',
    title: 'Busca de Sabedoria em Decisões',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Consultando a Palavra e pedindo direção divina para a vida',
    prompt: 'Pessoa refletindo em silêncio com a Bíblia aberta e caderno de anotações, luz focada e suave, buscando conselho do Senhor',
    directEnglishPrompt: 'A thoughtful person studying the Scriptures at dusk, open Bible and journal on desk, warm soft lamp light, seeking wisdom and divine guidance, high detail 8k',
    requiresHuman: true,
    badge: 'Sabedoria'
  },
  {
    id: 'perdao-restauracao-lacos',
    title: 'Perdão e Reconciliação',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Abraço sincero de perdão e restauração de laços familiares',
    prompt: 'Duas pessoas se abraçando com lágrimas de alegria e reconciliação, luz calorosa ao fundo simbolizando restauração do amor e perdão',
    directEnglishPrompt: 'Two family members embracing in emotional reconciliation and forgiveness, golden soft backlight, profound expression of love, restoration and peace, 8k',
    requiresHuman: true,
    badge: 'Perdão'
  },
  {
    id: 'gratidao-pao-diario',
    title: 'Agradecimento pelo Alimento',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Oração de gratidão na mesa refeição em família',
    prompt: 'Mesa de jantar simples e fartamente disposta com pão rústico, mãos dadas em oração de agradecimento pelo alimento concedido por Deus',
    directEnglishPrompt: 'Hands joined together around a rustic dining table with freshly baked bread, offering a blessing of thanksgiving before meal, warm ambient kitchen lighting, 8k',
    requiresHuman: true,
    badge: 'Provisão'
  },
  {
    id: 'trabalho-etica-dedicacao',
    title: 'Trabalho com Ética e Dedicação',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Dedicando o trabalho diário como uma oferta a Deus',
    prompt: 'Pessoa trabalhando com empenho e sorriso sereno em seu ambiente de trabalho, luz natural agradável, simbolizando excelência e bom testemunho',
    directEnglishPrompt: 'A dedicated worker focused with joyful determination at their workstation, bright inspiring workplace lighting, representing diligence, integrity and faith in work, 8k',
    requiresHuman: true,
    badge: 'Trabalho'
  },
  {
    id: 'meditacao-intimidade-silencio',
    title: 'Intimidade com Deus no Silêncio',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Momento a sós com Deus na natureza para renovar o espírito',
    prompt: 'Pessoa sentada pacificamente à beira de um lago cristalino ao amanhecer com Bíblia no colo, contemplando a criação divina em silêncio',
    directEnglishPrompt: 'A solitary person sitting peacefully by a serene mountain lake at dawn with a Bible, quietly contemplating God in creation, mist over water, 8k masterwork',
    requiresHuman: true,
    badge: 'Intimidade'
  },
  {
    id: 'espera-promessa-perseveranca',
    title: 'Perseverança na Espera das Promessas',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Esperando com firmeza e paciência no tempo de Deus',
    prompt: 'Pessoa observando o horizonte com firmeza no olhar sob céu de transição entre a noite e o alvorecer, simbolizando a perseverança da fé',
    directEnglishPrompt: 'A steadfast figure gazing toward glowing horizon at early dawn, quiet strength and patience, metaphor of awaiting God promises with unwavering faith, 8k',
    requiresHuman: true,
    badge: 'Perseverança'
  },
  {
    id: 'conforto-luto-esperanca',
    title: 'Consolo no Momento da Perda',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Abraço de consolo e a esperança da ressurreição em Cristo',
    prompt: 'Amigos abraçando com carinho e orando por alguém em momento de luto, feixe de luz celestial suave trazendo consolo e paz ao coração',
    directEnglishPrompt: 'A compassionate friend embracing someone grieving, soft warm light beam shining down, atmosphere of comfort, hope and Christian empathy, 8k uhd',
    requiresHuman: true,
    badge: 'Consolo'
  },
  {
    id: 'vitoria-ansiedade-paz',
    title: 'Vitória sobre a Ansiedade',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Entregando o fardo e recebendo a paz que excede o entendimento',
    prompt: 'Pessoa soltando um peso e respirando fundo ao ar livre sob feixes de luz solar, fisionomia de alívio e paz restaurada',
    directEnglishPrompt: 'A person letting go of worries, taking a deep peaceful breath in sunlit open field, expression of profound relief and serene joy, peace overcoming anxiety, 8k',
    requiresHuman: true,
    badge: 'Paz de Espírito'
  },
  {
    id: 'encorajamento-dias-dificeis',
    title: 'Renovo de Forças no Cansaço',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Como asas de águia, recebendo novas forças do Senhor',
    prompt: 'Pessoa no topo de um rochedo sendo renovada por vento suave e raios de sol, águia voando alto no céu ao fundo, energia e renovo espiritual',
    directEnglishPrompt: 'A person standing refreshed on cliff face as morning breeze blows, a magnificent eagle soaring high in golden sky behind, symbolizing renewed strength like eagles, 8k',
    requiresHuman: true,
    badge: 'Renovo'
  },
  {
    id: 'batismo-renovacao-espiritual',
    title: 'Batismo e Nova Vida',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Momento sagrado de batismo nas águas e declaração de fé',
    prompt: 'Batismo em águas cristalinas ao ar livre ao pôr do sol, raios celestiais refletindo na água, alegria da salvação e nova vida em Cristo',
    directEnglishPrompt: 'A baptism in clear serene natural waters at golden hour, divine light reflecting on water surface, atmosphere of joy, purity and new life in Christ, 8k',
    requiresHuman: true,
    badge: 'Batismo'
  },
  {
    id: 'celebracao-vitoria-testemunho',
    title: 'Testemunho e Celebração do Milagre',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Contando as maravilhas de Deus com alegria e emoção',
    prompt: 'Pessoa compartilhando seu testemunho com sorriso radiante e lágrimas de emoção para um grupo atento, atmosfera de celebração da fé',
    directEnglishPrompt: 'A person sharing their joyful testimony of a miracle with a warm attentive gathering, glowing heartfelt emotion and thankfulness, 8k',
    requiresHuman: true,
    badge: 'Testemunho'
  },
  {
    id: 'paternidade-ensino-filhos',
    title: 'Pai Ensinando os Caminhos de Deus',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Pai orientando o filho com sabedoria e amor sobre a Bíblia',
    prompt: 'Pai atencioso sentado ao lado do filho mostrando histórias bíblicas com carinho, luz ambiente acolhedora e inspiradora',
    directEnglishPrompt: 'A loving father sitting with his young child explaining a story from an illustrated Holy Bible, warm fatherly guidance and devotion, 8k',
    requiresHuman: true,
    badge: 'Paternidade'
  },
  {
    id: 'maternidade-oracao-protecao',
    title: 'Mãe Orando pelos Filhos',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Mãe em oração fervorosa pela vida e proteção da família',
    prompt: 'Mãe com mãos unidas em oração carinhosa ao lado do berço do filho adormecido, luz divina suave velando o ambiente com paz',
    directEnglishPrompt: 'A mother praying tenderly by her sleeping child bedside at night, soft warm angelic glow surrounding the room, motherly protection and faith, 8k',
    requiresHuman: true,
    badge: 'Maternidade'
  },
  {
    id: 'uniao-casal-alianca',
    title: 'Casal Firme na Aliança e Oração',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Marido e mulher orando de mãos dadas fortalecendo o casamento',
    prompt: 'Casal de mãos dadas em oração conjunta na varanda ao cair da tarde, aliança brilhando suavemente, união baseada no amor de Deus',
    directEnglishPrompt: 'A husband and wife holding hands in prayer on cozy porch at dusk, glowing wedding bands, strong union built on faith and love, 8k',
    requiresHuman: true,
    badge: 'Casamento'
  },
  {
    id: 'juventude-coragem-proposito',
    title: 'Jovens Firmados no Propósito',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Jovens com coragem e entusiasmo servindo ao Senhor',
    prompt: 'Grupo de jovens sorridentes com Bíblias na mão reunidos ao ar livre, atmosfera de entusiasmo, amizade limpa e propósito espiritual',
    directEnglishPrompt: 'A group of vibrant Christian youth standing together outdoors with Bibles, radiant smiles, true friendship and spiritual purpose, 8k',
    requiresHuman: true,
    badge: 'Juventude'
  },
  {
    id: 'sabedoria-anciao-fe',
    title: 'Legado Espiritual dos Anciãos',
    category: 'momentos',
    categoryLabel: 'Momentos da Vida',
    description: 'Ancião de fé compartilhando sabedoria com a nova geração',
    prompt: 'Ancião de olhar sábio e acolhedor conversando com jovens ao redor de uma mesa com café e Bíblia, transmissão de legado espiritual',
    directEnglishPrompt: 'A wise Christian elder sharing story and wisdom with younger listeners around a table, legacy of faith passed down, heartwarming 8k',
    requiresHuman: true,
    badge: 'Sabedoria'
  },

  // 1. CRÚZES E GÓLGOTA (SEM PESSOAS)
  {
    id: 'cruz-por-do-sol',
    title: 'Cruz de Cristo ao Pôr do Sol',
    category: 'cruzes',
    categoryLabel: 'Cruzes e Gólgota',
    description: 'Cruz de madeira rústica solitária no Monte Calvário ao pôr do sol dourado',
    prompt: 'Cruz de madeira rústica solitária no Monte Calvário ao pôr do sol dourado, céu dramático com raios de luz divina, sem pessoas',
    directEnglishPrompt: 'A solitary, empty, rugged weathered wooden Christian cross standing tall on the rocky hill of Golgotha at dramatic golden hour sunset, breathtaking fiery orange and amber volumetric light rays piercing through parted clouds, empty landscape, no people, no humans, no woman, no man, no human figures, no faces, no hands, ultra-photorealistic masterwork, 8k uhd resolution, cinematic lighting, tack-sharp focus, edge-to-edge bleed',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'cruz-luz-celestial',
    title: 'Cruz sob Raios de Glória',
    category: 'cruzes',
    categoryLabel: 'Cruzes e Gólgota',
    description: 'Cruz de madeira no topo da montanha com feixes celestiais de luz divina',
    prompt: 'Cruz de madeira antiga iluminada por poderosos raios de luz celestial descendo do céu azul profundo, montanha serena, sem pessoas',
    directEnglishPrompt: 'A solitary rugged ancient wooden cross atop a serene hill, powerful dramatic celestial god rays of radiant golden white light beaming down from parting heavenly clouds in deep blue sky, empty tranquil landscape, no people, no humans, no woman, no man, no faces, tack-sharp focus, ultra-photorealistic 8k, edge-to-edge, full bleed',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'cruz-amanhecer-nevoa',
    title: 'Cruz ao Amanhecer Sereno',
    category: 'cruzes',
    categoryLabel: 'Cruzes e Gólgota',
    description: 'Cruz no nascer do sol com névoa mística e atmosfera de paz e ressurreição',
    prompt: 'Cruz de madeira rústica ao nascer do sol celestial com névoa suave matinal sobre colinas da Judeia, atmosfera de paz, sem pessoas',
    directEnglishPrompt: 'A solitary weathered wooden Christian cross at peaceful sunrise on Judean hills, soft morning golden mist, tranquil dawn sky with warm pastel pink and gold hues, empty scenic nature, no people, no humans, no faces, photorealistic 8k, tack-sharp focus, full bleed edge-to-edge',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'altar-pedras-cruz',
    title: 'Altar de Pedras e Cruz',
    category: 'cruzes',
    categoryLabel: 'Cruzes e Gólgota',
    description: 'Altar bíblico de pedras brutas com cruz ao fundo sob céu estrelado',
    prompt: 'Altar sagrado de pedras rústicas não lavradas no deserto com cruz de madeira rústica ao fundo sob céu estrelado límpido, sem pessoas',
    directEnglishPrompt: 'An ancient biblical stone altar made of unhewn natural stones in desert landscape, solitary weathered wooden cross standing on distant ridge under pristine starry night sky with Milky Way, sacred quiet atmosphere, no people, no humans, no woman, no man, no faces, 8k resolution, tack-sharp focus',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },

  // 2. CENÁRIOS E SEPULCRO (SEM PESSOAS)
  {
    id: 'tumulo-vazio-ressurreicao',
    title: 'O Túmulo Vazio e a Pedra Rolada',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Sepulcro esculpido na rocha aberto com a pedra redonda rolada e lençóis de linho',
    prompt: 'Túmulo bíblico esculpido na rocha aberto e vazio, a grande pedra redonda rolada para o lado, lençóis de linho dobrados na laje, luz celestial dourada saindo do sepulcro ao amanhecer, sem pessoas',
    directEnglishPrompt: 'The empty tomb of Jesus Christ carved into ancient rock, massive round stone rolled away from the entrance, folded white linen burial cloths resting on stone bench inside, radiant golden celestial light emanating from within the empty tomb at sunrise, garden flowers outside, no people, no humans, no woman, no man, no faces, no hands, ultra-photorealistic 8k uhd, cinematic lighting, tack-sharp focus',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'mar-vermelho-aberto',
    title: 'Abertura do Mar Vermelho',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Muralhas colossais de água cristalina divididas com solo seco',
    prompt: 'As águas do Mar Vermelho abertas formando colossais paredes de água cristalina límpida, caminho de solo seco no leito do mar iluminado por coluna de luz celestial, sem pessoas',
    directEnglishPrompt: 'The miraculous parting of the Red Sea, towering colossal vertical walls of surging crystal-clear turquoise ocean water on both sides, wide dry seabed pathway illuminated by a pillar of divine celestial light, epic dramatic biblical atmosphere, no people, no humans, no faces, no figures, cinematic 8k resolution, tack-sharp focus, wide angle masterwork',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'monte-sinai-gloria',
    title: 'Monte Sinai sob Glória Divina',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Pico colossal rochoso do Monte Sinai envolto em nuvens sagradas e relâmpagos',
    prompt: 'O colossal pico rochoso do Monte Sinai envolto em densas nuvens de glória divina, raios dourados e fogo celestial no cume, paisagem árida e majestosa, sem pessoas',
    directEnglishPrompt: 'Majestic jagged rocky peak of Mount Sinai surrounded by epic divine storm clouds, golden celestial fire and radiant light glowing on mountain summit, dramatic volumetric lightning, rugged arid desert mountain range, no people, no humans, no faces, no figures, 8k uhd, tack-sharp focus, epic cinematic landscape',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'getsemani-luar',
    title: 'Jardim do Getsêmani ao Luar',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Oliveiras centenárias e retorcidas sob a luz prateada da lua cheia',
    prompt: 'Oliveiras centenárias com troncos retorcidos no Jardim do Getsêmani sob a suave luz prateada da lua cheia e céu estrelado de Jerusalém, atmosfera solene e serena, sem pessoas',
    directEnglishPrompt: 'Ancient gnarled centuries-old olive trees in the Garden of Gethsemane under bright silver full moonlight and pristine starry night sky, soft ethereal mist, ancient stone pathways, deeply solemn, sacred peaceful atmosphere, no people, no humans, no faces, no figures, 8k resolution, tack-sharp focus, cinematic full bleed',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'mar-da-galileia-entardecer',
    title: 'Mar da Galileia ao Entardecer',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Águas tranquilas refletindo o pôr do sol com barco de pesca de madeira ancorado',
    prompt: 'Águas cristalinas e tranquilas do Mar da Galileia ao pôr do sol dourado, colinas suaves ao fundo, barco de pesca rústico de madeira ancorado na margem com pedras, sem pessoas',
    directEnglishPrompt: 'Calm crystal-clear waters of the Sea of Galilee at golden sunset, rolling green hills in background, solitary authentic wooden biblical fishing boat anchored near pebble shoreline, warm glowing reflections on water, peaceful spiritual atmosphere, no people, no humans, no faces, ultra-photorealistic 8k, tack-sharp focus',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'jardim-eden-criacao',
    title: 'Jardim do Éden e Rio da Vida',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Natureza pura da Criação com rio cristalino, árvores floridas e luz celestial',
    prompt: 'O Jardim do Éden perfeito com rio de águas puras e cristalinas, árvores verdejantes repletas de frutos, flores coloridas e raios de luz celestial da Criação, sem pessoas',
    directEnglishPrompt: 'Pristine untouched Garden of Eden paradise, crystal-clear flowing river of life, lush verdant trees with glowing fruit, vibrant blooming biblical flowers, divine rays of golden sunlight piercing the canopy, harmonious nature, no people, no humans, no woman, no man, no faces, 8k uhd masterwork, tack-sharp focus',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },

  // 3. SÍMBOLOS SAGRADOS E ANIMAIS (SEM PESSOAS)
  {
    id: 'arca-da-alianca-shekinah',
    title: 'A Arca da Aliança e a Glória Shekinah',
    category: 'simbolos',
    categoryLabel: 'Símbolos e Animais',
    description: 'A Arca de ouro puro com querubins de asas abertas sob a luz divina no Tabernáculo',
    prompt: 'A Arca da Aliança revestida em ouro puro brilhante com querubins esculpidos de asas estendidas no Santo dos Santos do Tabernáculo, banhada pela nuvem de glória Shekinah, sem pessoas',
    directEnglishPrompt: 'The sacred Ark of the Covenant crafted of pure hammered gleaming gold, two sculptured cherubim with outstretched wings facing the Mercy Seat in the Holy of Holies, radiant luminous divine Shekinah glory glowing from above, rich ancient linen tapestries in background, no people, no humans, no faces, no hands, ultra-photorealistic 8k, tack-sharp focus, cinematic masterwork',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'leao-de-juda-nobre',
    title: 'O Leão de Judá Majestoso',
    category: 'simbolos',
    categoryLabel: 'Símbolos e Animais',
    description: 'Leão majestoso sobre rochas antigas sob a luz dourada do pôr do sol',
    prompt: 'O majestoso e imponente Leão da Tribo de Judá com juba farta e olhar nobre e sereno sobre rochedos antigos ao pôr do sol dourado, atmosfera divina cinematográfica, sem pessoas',
    directEnglishPrompt: 'A solitary magnificent noble Lion of Judah standing with calm sovereign authority atop ancient rugged rocks, thick luxuriant golden mane catching golden hour sunset light, clear dignified eyes, vast dramatic biblical valley in background, no people, no humans, no faces, ultra-photorealistic wildlife masterwork, 8k uhd, tack-sharp focus',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'cordeiro-pastos-verdes',
    title: 'Cordeiro Santo em Pastos Verdejantes',
    category: 'simbolos',
    categoryLabel: 'Símbolos e Animais',
    description: 'Cordeiro branco e dócil repousando junto a águas mansas da Judeia',
    prompt: 'Um dócil e puro cordeiro branco descansando em pastos verdejantes e floridos junto a águas tranquilas e límpidas de um riacho, sob luz solar calorosa, sem pessoas',
    directEnglishPrompt: 'A solitary pure white innocent woolly lamb resting peacefully in lush green blooming pasture beside still crystal-clear waters, soft warm golden sunshine, picturesque Judean landscape, no people, no humans, no faces, 8k resolution, tack-sharp focus, peaceful biblical scene',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'pomba-da-paz-celeste',
    title: 'Pomba da Paz e Céus Abertos',
    category: 'simbolos',
    categoryLabel: 'Símbolos e Animais',
    description: 'Pomba branca voando sob raios celestiais dourados entre nuvens de glória',
    prompt: 'Pomba branca pura voando com asas abertas sob feixes de luz celestial dourada descendo de céus abertos entre nuvens resplandecentes, sem pessoas',
    directEnglishPrompt: 'A solitary pure white dove in flight with graceful outstretched wings, illuminated by brilliant celestial golden light rays bursting through majestic parting clouds, radiant spiritual halo of light, no people, no humans, no faces, ultra-photorealistic 8k, tack-sharp focus, edge-to-edge bleed',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'menora-templo-ouro',
    title: 'A Menorá Sagrada no Templo',
    category: 'simbolos',
    categoryLabel: 'Símbolos e Animais',
    description: 'Candelabro sagrado de ouro puro com sete chamas vivas de azeite',
    prompt: 'A sagrada Menorá de ouro puro batido com seus sete braços e chamas vivas acesas com azeite de oliva no interior de pedra do templo antigo, iluminação acolhedora e solene, sem pessoas',
    directEnglishPrompt: 'The sacred golden Menorah of beaten pure gold, seven burning flames with natural olive oil illumination, ancient temple stone altar room with warm flickering candlelight, golden reflections, solemn reverence, no people, no humans, no faces, no hands, ultra-photorealistic 8k, tack-sharp focus',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },

  // 4. PERSONAGENS BÍBLICOS (FIDEDIGNOS E HISTÓRICOS - COM RIGOR ANATÔMICO)
  {
    id: 'jesus-orando-getsemani',
    title: 'Jesus em Oração no Getsêmani',
    category: 'personagens',
    categoryLabel: 'Personagens Bíblicos',
    description: 'Jesus Cristo em oração fervorosa sob a luz da lua, semblante de paz e 5 dedos perfeitos',
    prompt: 'Jesus Cristo de 33 anos com túnica de linho cru do século I e manto drapeado, de joelhos em profunda oração sob a luz prateada da lua entre oliveiras, semblante sereno de paz e compaixão divina, mãos naturais com exatamente 5 dedos proporcionais em cada mão, rigor histórico bíblico',
    directEnglishPrompt: 'Jesus Christ, a 33-year-old first-century Semitic Jewish man with neat dark brown hair and natural beard, wearing an authentic seamless unbleached rustic linen tunic and draped mantle, kneeling in devout prayer in the Garden of Gethsemane under soft silver moonlight, compassionate serene expression of holy reverence and peace, anatomically flawless hands with exactly five distinct proportional fingers clasped in prayer, natural human skin texture with pores, tack-sharp focus, cinematic biblical masterpiece, 8k uhd, no mutations, no extra limbs',
    requiresHuman: true,
    badge: 'Personagem Bíblico'
  },
  {
    id: 'bom-pastor-ovelha',
    title: 'O Bom Pastor com a Ovelha',
    category: 'personagens',
    categoryLabel: 'Personagens Bíblicos',
    description: 'O Bom Pastor segurando carinhosamente a ovelha nos ombros com feições de amor',
    prompt: 'O Bom Pastor com semblante compassivo e afetuoso, túnica rústica de linho bíblico, segurando com cuidado e carinho uma ovelha dócil nos ombros, em pastos verdejantes ensolarados, mãos anatômicas perfeitas com 5 dedos naturais',
    directEnglishPrompt: 'The Good Shepherd, Semitic first-century man with warm compassionate loving gaze, authentic rustic woven wool tunic, gently carrying a docile white woolly sheep on his shoulders, sunny green hillside pasture with Judean rolling hills, anatomically perfect natural hands with exactly five fingers firmly and tenderly holding the lamb, realistic skin, photorealistic 8k uhd, tack-sharp focus',
    requiresHuman: true,
    badge: 'Personagem Bíblico'
  },
  {
    id: 'moises-tabuas-lei',
    title: 'Moisés no Monte Sinai com as Tábuas',
    category: 'personagens',
    categoryLabel: 'Personagens Bíblicos',
    description: 'Moisés no cume do Sinai segurando as duas tábuas de pedra com a lei de Deus',
    prompt: 'Moisés, patriarca venerável com cabelos e barba grisalha natural, túnica rústica de peregrino do deserto, segurando com firmeza as duas tábuas de pedra dos Dez Mandamentos no Monte Sinai sob céus dramáticos, semblante solene e reverente, mãos perfeitas com 5 dedos',
    directEnglishPrompt: 'Moses, venerable first-century Semitic elder with weathered dignified features and natural grey beard, rustic desert linen robes and leather sandals, holding the two stone tablets of the Ten Commandments atop Mount Sinai, dramatic sky with parted clouds and golden rays, anatomically perfect five-fingered hands gripping stone tablets, photorealistic 8k, tack-sharp focus, historical biblical accuracy',
    requiresHuman: true,
    badge: 'Personagem Bíblico'
  },
  {
    id: 'davi-pastor-harpa',
    title: 'Davi Louvando com a Harpa',
    category: 'personagens',
    categoryLabel: 'Personagens Bíblicos',
    description: 'Jovem Davi com harpa rústica de madeira louvando sob o céu estrelado',
    prompt: 'O jovem Davi pastor de ovelhas com túnica rústica simples de lã, tocando uma harpa rústica de madeira antiga em colinas de Belém sob céu noturno estrelado, olhar sincero de adoração a Deus, anatomia perfeita e mãos com 5 dedos',
    directEnglishPrompt: 'Young shepherd David with authentic ancient simple wool tunic, sitting on rocks on hills of Bethlehem under spectacular starry night sky, playing an authentic ancient wooden lyre harp, joyful reverent expression looking up in praise, anatomically perfect natural hands with five proportional fingers plucking the strings, 8k uhd photorealistic, tack-sharp focus',
    requiresHuman: true,
    badge: 'Personagem Bíblico'
  },
  {
    id: 'pessoa-adoracao-oracao',
    title: 'Cristão em Fervorosa Oração',
    category: 'personagens',
    categoryLabel: 'Personagens Bíblicos',
    description: 'Pessoa em humilde oração de joelhos sob luz celestial acolhedora',
    prompt: 'Pessoa de joelhos em sincera e humilde oração a Deus, mãos postas com respeito, sob um raio acolhedor de luz celestial dourada, semblante sereno de fé e paz, anatomia perfeita sem deformações',
    directEnglishPrompt: 'A devout worshipper kneeling in sincere humble prayer, hands clasped naturally in prayer with anatomically perfect five fingers on each hand, gentle beam of warm golden celestial light illuminating the scene, calm serene expression of faith, authentic modest biblical attire, tack-sharp focus, photorealistic 8k, no distortions',
    requiresHuman: true,
    badge: 'Personagem Bíblico'
  },
  // NOVAS 100 SITUAÇÕES E CENÁRIOS BÍBLICOS PARA PESQUISA E CRIAÇÃO
  {
    id: 'calvario-amanhecer-vazio',
    title: 'Monte Calvário ao Amanhecer Sereno',
    category: 'cruzes',
    categoryLabel: 'Cruzes e Gólgota',
    description: 'Três cruzes no Monte Calvário ao alvorecer com céus em tons de lilás e dourado',
    prompt: 'Três cruzes de madeira no Monte Calvário durante um alvorecer radiante com céus em tons de ouro e lilás, luz da manhã, sem pessoas',
    directEnglishPrompt: 'Three rugged wooden crosses atop Mount Golgotha at serene dawn with golden and violet sky, soft morning mist, empty landscape, no people, no humans, no faces, 8k resolution',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'cruz-tempestade-dramatica',
    title: 'Cruz na Tempestade Dramática',
    category: 'cruzes',
    categoryLabel: 'Cruzes e Gólgota',
    description: 'Cruz de madeira solitária durante tempestade com nuvens escuras e raio de luz cruzando as nuvens',
    prompt: 'Cruz solitária de madeira antiga em um cume rochoso sob tempestade com nuvens escuras e um feixe de luz abrindo o céu, sem pessoas',
    directEnglishPrompt: 'A solitary ancient wooden cross on rocky summit under dramatic storm clouds with a beam of celestial golden light piercing through, no people, no humans, photorealistic 8k',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'cruz-monte-olivas',
    title: 'Cruz com Visão de Jerusalém',
    category: 'cruzes',
    categoryLabel: 'Cruzes e Gólgota',
    description: 'Cruz de madeira em colina com vista panorâmica distante de Jerusalém antiga ao pôr do sol',
    prompt: 'Cruz rústica em colina elevada com visão panorâmica distante da antiga Jerusalém sob luz dourada do pôr do sol, sem pessoas',
    directEnglishPrompt: 'Rustic wooden cross on high hill with distant panoramic view of ancient Jerusalem under warm golden sunset light, empty scenery, no people, no humans, 8k uhd',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'cruz-estrada-emaus',
    title: 'Cruz na Estrada de Emaús',
    category: 'cruzes',
    categoryLabel: 'Cruzes e Gólgota',
    description: 'Cruz de madeira à beira do caminho de terra entre oliveiras milenares ao Entardecer',
    prompt: 'Cruz de madeira rústica à beira de uma estrada antiga de terra da Galileia entre oliveiras ao entardecer com luz suave, sem pessoas',
    directEnglishPrompt: 'Rustic wooden cross beside an ancient dirt pathway in Judean countryside surrounded by old olive trees at twilight, no people, no humans, photorealistic 8k',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'sepulcro-jardim-flores',
    title: 'Sepulcro no Jardim Florido',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Entrada da tumba escavada na rocha em meio a um jardim tranquilo em flor',
    prompt: 'Tumba de pedra escavada na rocha com pedra rolada para o lado em um jardim tranquilo da Judeia com flores da primavera ao nascer do sol, sem pessoas',
    directEnglishPrompt: 'Ancient rock-hewn tomb with stone rolled away in a serene blooming Judean garden at peaceful sunrise, light beaming from tomb entrance, no people, no humans, 8k uhd',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'rio-jordao-amanhecer',
    title: 'Rio Jordão ao Amanhecer',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Águas calmas do Rio Jordão ladeado por palmeiras e vegetação bíblica ao amanhecer',
    prompt: 'Rio Jordão sereno com águas cristalinas ao nascer do sol dourado, vegetação bíblica e tamargueiras nas margens, névoa matinal, sem pessoas',
    directEnglishPrompt: 'Serene Jordan River with crystal clear waters at golden sunrise, lush biblical vegetation and tamarisk trees on riverbanks, soft morning mist, no people, no humans, 8k uhd',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'mar-galileia-calmaria',
    title: 'Mar da Galileia ao Pôr do Sol',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Águas espelhadas do Mar da Galileia refletindo o pôr do sol nas colinas ao redor',
    prompt: 'Águas tranquilas do Mar da Galileia refletindo as cores alaranjadas do pôr do sol com as colinas do Golan ao fundo, barco de madeira rústico ancorado na margem, sem pessoas',
    directEnglishPrompt: 'Tranquil waters of the Sea of Galilee reflecting orange sunset hues with Golan hills in background, small rustic wooden fishing boat tied on shore, no people, no humans, 8k',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'deserto-judeia-estrelado',
    title: 'Deserto da Judeia sob Noite Estrelada',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Vistas vastas do deserto de rochas e dunas da Judeia sob a Via Láctea brilhante',
    prompt: 'Vasto deserto rochoso da Judeia sob céu noturno limpo com a Via Láctea brilhando intensamente e estrelas cadentes, luz prateada do luar nas rochas, sem pessoas',
    directEnglishPrompt: 'Vast Judean desert hills under brilliant starry night sky with Milky Way and soft silver moonlight, ancient peaceful desert landscape, no people, no humans, 8k uhd',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'paco-templo-jerusalem',
    title: 'Átrio do Templo de Salomão',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Colunas de mármore e detalhes em ouro do antigo templo de Jerusalém iluminado',
    prompt: 'Átrio do antigo templo de Jerusalém com grandes colunas de pedra e pórticos iluminados por tochas e luz do sol, atmosfera solene e sagrada, sem pessoas',
    directEnglishPrompt: 'Court of ancient Jerusalem temple with grand stone pillars and porticos illuminated by golden sunlight and torches, sacred reverent atmosphere, no people, no humans, 8k uhd',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'poco-jacó-samaria',
    title: 'Poço de Jacó em Samaria',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Antigo poço de pedra no campo com cântaro de barro e luz matinal',
    prompt: 'Poço de pedra antigo no campo de Sicar em Samaria, cântaro de barro rústico na borda de pedra sob a sombra de oliveira ao meio-dia, sem pessoas',
    directEnglishPrompt: 'Ancient stone well in Samaritan field near Sychar, rustic clay water jar on stone edge under olive tree shadow at noon, peaceful scene, no people, no humans, 8k',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'tenda-abraao-manre',
    title: 'Tendas Patriarcais nos Carvalhos de Manre',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Tendas rústicas de nómadas entre os antigos carvalhos de Manre ao entardecer',
    prompt: 'Tendas rústicas de tecido escuro sob grandes carvalhos antigos de Manre na Judeia, fogueira suave no acampamento ao entardecer, sem pessoas',
    directEnglishPrompt: 'Rustic dark woven nomad tents under ancient oak trees of Mamre in Judea, soft campfire smoke at twilight, peaceful biblical camp, no people, no humans, 8k',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'monte-carmelo-fogo-ceu',
    title: 'Altar do Monte Carmelo',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Altar de doze pedras com luz divina e céu azul no Monte Carmelo',
    prompt: 'Altar de doze pedras não lavradas no cume do Monte Carmelo com vislumbre do mar ao fundo sob raio de luz divina celestial, sem pessoas',
    directEnglishPrompt: 'Altar of twelve unhewn stones on Mount Carmel summit with Mediterranean Sea in distance under ray of divine celestial light, no people, no humans, 8k uhd',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'vale-ossos-secos-restauracao',
    title: 'Vale de Ossos Secos Transmitindo Vida',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Vale desértico sob o sopro do vento do Espírito trazendo luz e vida renovada',
    prompt: 'Vasto vale no deserto com luz dourada do Espírito Santo soprando como vento suave restaurando a paisagem com vegetação viva brotando, sem pessoas',
    directEnglishPrompt: 'Vast desert valley with golden divine light of the Holy Spirit as gentle wind bringing sprouts of green life across arid land, symbolic restoration, no people, no humans, 8k',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'rio-agua-viva-trono',
    title: 'Rio de Água da Vida do Trono',
    category: 'cenarios',
    categoryLabel: 'Cenários e Sepulcro',
    description: 'Rio límpido como cristal fluindo entre árvores da vida com frutos',
    prompt: 'Rio celestial de água da vida límpida como cristal ladeado pela Árvore da Vida com frutos e folhas de cura, iluminação radiante celestial, sem pessoas',
    directEnglishPrompt: 'Celestial river of water of life clear as crystal flanked by the Tree of Life with vibrant leaves and fruits, radiant heavenly glow, majestic paradise, no people, no humans, 8k',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'leao-e-cordeiro-paz',
    title: 'O Leão e o Cordeiro em Paz',
    category: 'simbolos',
    categoryLabel: 'Símbolos e Animais',
    description: 'O Leão de Judá e o manso Cordeiro descansando lado a lado em harmonia celestial',
    prompt: 'O majestoso Leão de Judá e um dócil Cordeiro branco descansando juntos em perfeita harmonia e paz em pastos verdejantes ao pôr do sol, sem pessoas',
    directEnglishPrompt: 'The noble Lion of Judah and an innocent white Lamb resting peacefully together side-by-side in lush green pasture at golden hour sunset, symbolic harmony, no people, no humans, 8k',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'armadura-de-deus-simbolo',
    title: 'A Armadura Completa de Deus',
    category: 'simbolos',
    categoryLabel: 'Símbolos e Animais',
    description: 'Escudo da fé, capacete da salvação, espada do espírito sobre altar de pedra',
    prompt: 'O escudo da fé com o símbolo da cruz, o capacete da salvação e a espada do espírito repousando sobre um altar de pedra antiga iluminados por luz dourada, sem pessoas',
    directEnglishPrompt: 'The shield of faith with cross symbol, helmet of salvation, and sword of the Spirit resting upon an ancient stone altar illuminated by golden light, symbolic armor, no people, 8k',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'sarca-ardente-monte-horebe',
    title: 'A Sarça Ardente no Monte Horebe',
    category: 'simbolos',
    categoryLabel: 'Símbolos e Animais',
    description: 'Arbusto no deserto em chamas brilhantes que não se consome sob o céu do Sinai',
    prompt: 'Uma sarça no deserto rochoso do Sinai ardendo em fogo brilhante de glória divina sem se consumir, raios de luz santa ao redor, terreno sagrado, sem pessoas',
    directEnglishPrompt: 'A desert bush on rocky Mount Horeb burning with bright divine golden flame without being consumed, holy radiant light rays, sacred ground, no people, no humans, 8k uhd',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'coluna-fogo-nuvem-exodo',
    title: 'A Coluna de Fogo e Nuvem',
    category: 'simbolos',
    categoryLabel: 'Símbolos e Animais',
    description: 'Coluna celestial de nuvem de dia e fogo radiante de noite sobre o deserto',
    prompt: 'Coluna majestosa de fogo e nuvem celestial erguendo-se no deserto da Judeia sob céu estrelado, guiando o caminho com luz da glória de Deus, sem pessoas',
    directEnglishPrompt: 'Majestic pillar of fire and celestial cloud rising in desert under starry night sky, illuminating the landscape with divine Shekinah light, no people, no humans, 8k uhd',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'pao-e-vinho-santa-ceia',
    title: 'O Pão e o Cálice da Aliança',
    category: 'simbolos',
    categoryLabel: 'Símbolos e Animais',
    description: 'Pão ázimo partido e cálice de bronze com vinho sobre mesa de madeira rústica',
    prompt: 'Pão ázimo rústico partido ao meio e um cálice de bronze com vinho sobre mesa de madeira antiga, iluminados por luz suave de vela no cenáculo, sem pessoas',
    directEnglishPrompt: 'Rustic unleavened bread broken in half and ancient bronze goblet with wine on old wooden table, illuminated by soft candlelight, solemn communion symbols, no people, 8k',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'vara-de-aarao-florida',
    title: 'A Vara de Aarão Florindo',
    category: 'simbolos',
    categoryLabel: 'Símbolos e Animais',
    description: 'Vara seca de madeira que brotou e floresceu com flores de amendoeira e frutos',
    prompt: 'A vara de madeira seca de Aarão brotando milagrosamente com flores brancas de amendoeira e amêndoas maduras sobre o altar do tabernáculo, sem pessoas',
    directEnglishPrompt: 'The wooden staff of Aaron miraculously sprouting white almond blossoms and ripe almonds on ancient temple stone altar, glowing divine miracle, no people, no humans, 8k',
    requiresHuman: false,
    badge: 'Sem Pessoas'
  },
  {
    id: 'apóstolo-paulo-escrevendo',
    title: 'Apóstolo Paulo Escrevendo as Cartas',
    category: 'personagens',
    categoryLabel: 'Personagens Bíblicos',
    description: 'Apóstolo Paulo na prisão de Roma escrevendo com pena em pergaminho à luz de vela',
    prompt: 'O apóstolo Paulo com barba grisalha e olhar profundo de fé, túnica rústica de linho, sentado em cela de pedra escrevendo em pergaminho com pena à luz de uma lâmpada de azeite, mãos perfeitas com 5 dedos em cada mão',
    directEnglishPrompt: 'Apostle Paul as a first-century Semitic elder with dark grey beard, rustic linen robes, sitting in stone cell writing on parchment scroll with quill by warm oil lamp light, contemplative faithful expression, anatomically perfect hands with five proportional fingers, 8k uhd',
    requiresHuman: true,
    badge: 'Personagem Bíblico'
  },
  {
    id: 'rainha-ester-intercessao',
    title: 'Rainha Ester em Oração',
    category: 'personagens',
    categoryLabel: 'Personagens Bíblicos',
    description: 'Rainha Ester com trajes nobres persas e coroa de joias em oração pelo seu povo',
    prompt: 'Rainha Ester, jovem judia nobre e formosa com vestido elegante de linho e detalhes persas, orando com reverência e determinação pelo seu povo, iluminação suave, mãos perfeitas com 5 dedos',
    directEnglishPrompt: 'Queen Esther, a beautiful 1st-century Jewish queen with dignified Persian royal linen gown and delicate jewelry, hands clasped in fervent prayer, solemn courageous expression, anatomically flawless hands with five proportional fingers, photorealistic 8k, tack-sharp focus',
    requiresHuman: true,
    badge: 'Personagem Bíblico'
  },
  {
    id: 'rei-davi-salmista',
    title: 'Rei Davi Adorando no Trono',
    category: 'personagens',
    categoryLabel: 'Personagens Bíblicos',
    description: 'Rei Davi com túnica real tocando harpa em adoração ao Senhor',
    prompt: 'Rei Davi em seu palácio de Jerusalém com vestes reais e olhar de gratidão, tocando harpa rústica em louvor a Deus com luz do sol entrando pelas janelas, mãos com 5 dedos perfeitos',
    directEnglishPrompt: 'King David in royal Judean robes sitting in Jerusalem palace room playing wooden lyre harp in heartfelt worship, warm sunlight beaming through arch windows, anatomically perfect five-fingered hands on strings, 8k uhd photorealistic',
    requiresHuman: true,
    badge: 'Personagem Bíblico'
  },
  {
    id: 'profeta-daniel-cova-leoes',
    title: 'Daniel em Paz na Cova dos Leões',
    category: 'personagens',
    categoryLabel: 'Personagens Bíblicos',
    description: 'Daniel calmo e orando cercado por leões mansos sob feixe de luz celestial',
    prompt: 'O profeta Daniel, homem idoso temente a Deus em túnica de exilado, de joelhos em oração serena cercado por leões majestosos e mansos adormecidos na cova de pedra, raio de luz abrindo o teto, mãos com 5 dedos perfeitos',
    directEnglishPrompt: 'Prophet Daniel as a noble elder in rustic tunic kneeling serenely in prayer in stone lion den, calm majestic lions resting quietly around him, golden beam of light from above, anatomically perfect five-fingered hands, photorealistic 8k',
    requiresHuman: true,
    badge: 'Personagem Bíblico'
  },
  {
    id: 'joao-batista-pregação-jordao',
    title: 'João Batista Pregando no Jordão',
    category: 'personagens',
    categoryLabel: 'Personagens Bíblicos',
    description: 'João Batista com vestes de pelos de camelo apontando para os céus no Rio Jordão',
    prompt: 'João Batista com rústica veste de pelos de camelo e cinto de couro, de pé nas margens do Rio Jordão com mão erguida apontando para a luz celestial, olhar fervoroso de fé, mãos anatômicas com 5 dedos',
    directEnglishPrompt: 'John the Baptist in rustic camel hair tunic and leather belt, standing by Jordan River with arm raised in passionate preaching pointing up to heavenly light, authentic prophet look, anatomically perfect hands with five fingers, 8k uhd',
    requiresHuman: true,
    badge: 'Personagem Bíblico'
  }
];

export interface ResolvedSubjectResult {
  englishSubject: string;
  requiresHuman: boolean;
  matchedSituation?: string;
}

/**
 * Resolução ultra-precisa e imediata de assuntos bíblicos para prompts prontos e termos comuns.
 * Garante que objetos e cenários sagrados (Cruz, Túmulo, Mar Vermelho, etc.)
 * NUNCA gerem pessoas, mulheres ou rostos aleatórios por engano.
 */
export function resolveBiblicalSituationSubject(rawPrompt: string): ResolvedSubjectResult | null {
  if (!rawPrompt) return null;
  const lower = rawPrompt.toLowerCase();

  // Limpeza de prefixos de estilo ou tags para verificação
  const clean = lower
    .replace(/\[estilo:[^\]]+\]/gi, '')
    .replace(/\[modo:[^\]]+\]/gi, '')
    .replace(/\[foco:[^\]]+\]/gi, '')
    .trim();

  // 1. Busca direta na lista de situações oficiais
  for (const sit of BIBLICAL_SITUATIONS) {
    if (clean.includes(sit.title.toLowerCase()) || clean.includes(sit.prompt.toLowerCase())) {
      return {
        englishSubject: sit.directEnglishPrompt,
        requiresHuman: sit.requiresHuman,
        matchedSituation: sit.title
      };
    }
  }

  // 2. Mapeamento determinístico de termos para garantir ZERO aleatoriedade em objetos e cenários
  const hasHumanRequest = /\b(homem|mulher|pessoa|pessoas|menino|menina|criança|apóstolo|apóstolos|discípulo|discípulos|profeta|profetas|rosto|rostos|mãos|pregado|crucificado)\b/i.test(clean);

  // Cruz / Calvário (REGRA ESTRITA: SEMPRE CRUZ VAZIA, SEM CRISTO OU CORPO PENDURADO)
  if (/cruz|cross|crucifixo|calv[aá]rio|g[oó]lgota/i.test(clean)) {
    return {
      englishSubject: "A solitary, completely empty, rugged weathered wooden Christian cross standing tall on the rocky hill of Golgotha at dramatic golden hour sunset, breathtaking fiery orange and amber volumetric light rays piercing through parted clouds, empty landscape, no body on the cross, no Jesus hanging, no corpse on cross, no people, no humans, no woman, no man, no human figures, no faces, no hands, pure empty cross of resurrection",
      requiresHuman: false,
      matchedSituation: "Cruz de Cristo ao Pôr do Sol"
    };
  }

  // Túmulo Vazio / Ressurreição (sem humanos)
  if (/t[uú]mulo|sepulcro|ressurrei|pedra\s+rolada/i.test(clean) && !hasHumanRequest) {
    return {
      englishSubject: "The empty tomb of Jesus Christ carved into ancient rock, massive round stone rolled away from the entrance, folded white linen burial cloths resting on stone bench inside, radiant golden celestial light emanating from within the empty tomb at sunrise, empty garden, no people, no humans, no woman, no man, no faces",
      requiresHuman: false,
      matchedSituation: "O Túmulo Vazio e a Pedra Rolada"
    };
  }

  // Mar Vermelho (sem exército/faraó)
  if (/mar\s+vermelho|red\s+sea/i.test(clean) && !hasHumanRequest) {
    return {
      englishSubject: "The miraculous parting of the Red Sea, towering colossal vertical walls of surging crystal-clear turquoise ocean water on both sides, wide dry seabed pathway illuminated by a pillar of divine celestial light, no people, no humans, no faces",
      requiresHuman: false,
      matchedSituation: "Abertura do Mar Vermelho"
    };
  }

  // Monte Sinai (sem humanos)
  if (/monte\s+sinai|mount\s+sinai/i.test(clean) && !hasHumanRequest) {
    return {
      englishSubject: "Majestic jagged rocky peak of Mount Sinai surrounded by epic divine storm clouds, golden celestial fire and radiant light glowing on mountain summit, dramatic volumetric lightning, rugged arid desert mountain range, no people, no humans, no faces",
      requiresHuman: false,
      matchedSituation: "Monte Sinai sob Glória Divina"
    };
  }

  // Arca da Aliança
  if (/arca\s+da\s+alian[cç]a|ark\s+of\s+the\s+covenant|santo\s+dos\s+santos|shekinah/i.test(clean) && !hasHumanRequest) {
    return {
      englishSubject: "The sacred Ark of the Covenant crafted of pure hammered gleaming gold, two sculptured cherubim with outstretched wings facing the Mercy Seat in the Holy of Holies, radiant luminous divine Shekinah glory glowing from above, rich ancient linen tapestries in background, no people, no humans, no faces, no hands",
      requiresHuman: false,
      matchedSituation: "A Arca da Aliança e a Glória Shekinah"
    };
  }

  // Leão de Judá
  if (/le[aã]o\s+de\s+jud[aá]|lion\s+of\s+judah/i.test(clean) && !hasHumanRequest) {
    return {
      englishSubject: "A solitary magnificent noble Lion of Judah standing with calm sovereign authority atop ancient rugged rocks, thick luxuriant golden mane catching golden hour sunset light, clear dignified eyes, vast dramatic biblical valley in background, no people, no humans, no faces",
      requiresHuman: false,
      matchedSituation: "O Leão de Judá Majestoso"
    };
  }

  // Pomba da Paz
  if (/pomba|pomba\s+branca|pomba\s+da\s+paz|white\s+dove/i.test(clean) && !hasHumanRequest) {
    return {
      englishSubject: "A solitary pure white dove in flight with graceful outstretched wings, illuminated by brilliant celestial golden light rays bursting through majestic parting clouds, radiant spiritual halo of light, no people, no humans, no faces",
      requiresHuman: false,
      matchedSituation: "Pomba da Paz e Céus Abertos"
    };
  }

  // Arca de Noé (REGRA ESTRITA: SEMPRE COLOSSAL E GIGANTESCA, NUNCA BARCO PEQUENO, CANOA OU VELEIRO)
  if (/arca\s+de\s+no[eé]|noah'?s?\s+ark|dil[uú]vio/i.test(clean) && !/arca\s+da\s+alian[cç]a/i.test(clean)) {
    return {
      englishSubject: "The colossal, gigantic, monumental biblical Ark of Noah, a massive three-story ancient wooden ship crafted of gopher wood floating on surging biblical flood waters or resting on Mount Ararat, towering epic scale ship, a radiant rainbow in the wide dramatic sky with parted storm clouds, no stone arch, no rock arch, no bridge, no small boat, no sailboat, no rowboat, no canoe, no modern vessel, ultra-photorealistic 8k uhd, tack-sharp focus, cinematic masterwork",
      requiresHuman: false,
      matchedSituation: "A Colossal Arca de Noé"
    };
  }

  // Jardim do Getsêmani (cenário de oliveiras sem pessoas)
  if (/gets[eê]mani|gethsemane|oliveiras/i.test(clean) && !hasHumanRequest && !/jesus|orando/i.test(clean)) {
    return {
      englishSubject: "Ancient gnarled centuries-old olive trees in the Garden of Gethsemane under bright silver full moonlight and pristine starry night sky, soft ethereal mist, ancient stone pathways, deeply solemn, sacred peaceful atmosphere, no people, no humans, no faces, no figures",
      requiresHuman: false,
      matchedSituation: "Jardim do Getsêmani ao Luar"
    };
  }

  return null;
}
