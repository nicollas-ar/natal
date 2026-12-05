(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const bookPage = $('#jogo'),
    canvas = $('#game'),
    ctx = canvas.getContext('2d');
  const W = 480,
    H = 410,
    base = { x: W / 2, y: 365 },
    skyline = 310;
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const fmt = (n) => Math.round(n).toLocaleString('pt-BR');
  const questions = [
    [
      'Onde Jesus nasceu?',
      ['Nazaré', 'Belém', 'Roma'],
      1,
      'Maria e José chegaram a Belém à procura de abrigo. Neste Natal, quem poderia encontrar acolhida na sua casa?'
    ],
    [
      'Quem anunciou a Maria o nascimento de Jesus?',
      ['Gabriel', 'Pedro', 'José'],
      0,
      'Maria escutou o anúncio de Gabriel e respondeu com confiança. Hoje, reserve um momento de silêncio para escutar alguém com essa mesma atenção.'
    ],
    [
      'Quem foi ao presépio depois de ouvir os anjos?',
      ['Soldados', 'Pescadores', 'Pastores'],
      2,
      'Os pastores levaram a boa notícia que ouviram naquela noite. Pense em alguém que ficaria feliz em ouvir sua voz e deseje a essa pessoa um santo Natal.'
    ],
    [
      'Quais presentes os magos ofereceram a Jesus?',
      ['Ouro, incenso e mirra', 'Pão e vinho', 'Prata e trigo'],
      0,
      'Os magos levaram ouro, incenso e mirra ao Menino. Você também tem algo precioso para oferecer. A quem poderia dedicar um pouco do seu tempo hoje?'
    ],
    [
      'O que celebramos no Natal?',
      ['Os enfeites', 'O nascimento de Jesus', 'A chegada da neve'],
      1,
      'No centro da festa está Jesus que nasceu para nós. Antes da ceia, convide quem estiver à mesa a agradecer com você pelo dom da sua presença.'
    ],
    [
      'Qual tempo prepara a Igreja para o Natal?',
      ['Advento', 'Quaresma', 'Pentecostes'],
      0,
      'No Advento, a Igreja aprende a esperar com esperança. Pense em alguém que passa por um momento difícil e ofereça uma ajuda que você possa cumprir.'
    ],
    [
      'Quem foi São Nicolau?',
      ['Um rei', 'Um bispo', 'Um pastor'],
      1,
      'São Nicolau, bispo de Mira, ficou na memória do povo por sua generosidade. Que tal escolher alguém para ajudar em segredo neste Natal?'
    ],
    [
      'Onde Maria deitou Jesus ao nascer?',
      ['Num barco', 'Num palácio', 'Numa manjedoura'],
      2,
      'Maria deitou o Menino numa manjedoura. Ao olhar o presépio, lembre-se de quem tem pouco e pense em algo seu que possa partilhar.'
    ]
  ];
  // perguntas bônus do modo infinito (a ordem das opções é embaralhada)
  const bonus = [
    ['Em que cidade Maria e José moravam?', ['Nazaré', 'Belém', 'Jerusalém'], 0],
    ['Quantas velas tem a coroa do Advento?', ['Quatro', 'Três', 'Sete'], 0],
    ['De que cor é a vela do 3º domingo do Advento?', ['Rosa', 'Verde', 'Azul'], 0],
    ['O que os pastores cuidavam naquela noite?', ['Ovelhas', 'Peixes', 'Camelos'], 0],
    ['O que guiou os magos até Jesus?', ['Uma estrela', 'Um rio', 'Um mapa'], 0],
    ['Em que dia celebramos o Natal?', ['25 de dezembro', '1º de janeiro', '6 de janeiro'], 0],
    ['O que significa o nome Emanuel?', ['Deus conosco', 'Rei dos reis', 'Filho da luz'], 0],
    ['Quem era o rei da Judeia quando Jesus nasceu?', ['Herodes', 'Davi', 'Salomão'], 0],
    ['De onde vieram os magos?', ['Do Oriente', 'Do Egito', 'De Roma'], 0],
    ['Qual era o trabalho de José?', ['Carpinteiro', 'Pescador', 'Soldado'], 0],
    ['Como se chama a festa dos Reis Magos?', ['Epifania', 'Páscoa', 'Pentecostes'], 0],
    ['Quem preparou o caminho de Jesus, anunciando sua chegada?', ['João Batista', 'Pedro', 'Paulo'], 0]
  ];
  const STORY = questions.length;
  const MAX_VIDAS = 4;
  const POWERS = {
    tripla: { nome: 'Luz tripla', cor: '#f4c542', tempo: 12 },
    rapida: { nome: 'Luz rápida', cor: '#e8664f', tempo: 9 },
    calma: { nome: 'Noite calma', cor: '#7fc4d8', tempo: 7 },
    anjo: { nome: 'Anjo da guarda', cor: '#fff3d6' },
    cometa: { nome: 'Cometa!', cor: '#b98ae6' },
    raio: { nome: 'Raio de luz', cor: '#f27fb2', tempo: 5 },
    bolsa: { nome: 'Bolsa de moedas', cor: '#d9a520' },
    dobro: { nome: 'Pontos em dobro', cor: '#ffd700', tempo: 10 },
    gigante: { nome: 'Luz gigante', cor: '#8fd19e', tempo: 9 }
  };
  const SORTEIO = [
    ['tripla', 22], ['rapida', 20], ['dobro', 16], ['calma', 15], ['anjo', 15], ['gigante', 12], ['cometa', 12], ['raio', 10], ['bolsa', 10]
  ];
  // Canhões que a criança escolhe antes de começar (e pode trocar na oficina do Seu Bartô)
  // recarga: multiplica o tempo entre disparos · extra: luzes a mais no ar · leque: luzes a mais em cada disparo
  const CANHOES = {
    belem: {
      nome: 'Canhão de Belém', corpo: '#346756', aro: '#c59b55', tiro: '#c48238', recarga: 1, extra: 0, leque: 0,
      desc: 'Equilibrado. A Estrela de Belém enche mais rápido.'
    },
    pastores: {
      nome: 'Canhão dos Pastores', corpo: '#7a5a3a', aro: '#e0c08a', tiro: '#e0a458', recarga: 0.6, extra: 3, leque: 0,
      desc: 'Dispara muito rápido, com mais luzes no ar.'
    },
    magos: {
      nome: 'Canhão dos Magos', corpo: '#5c4a8a', aro: '#f4c542', tiro: '#b98ae6', recarga: 1.3, extra: 0, leque: 2,
      desc: 'Lança 3 luzes por vez, mas recarrega devagar.'
    },
    anjo: {
      nome: 'Canhão do Anjo', corpo: '#e9e2cf', aro: '#f4c542', tiro: '#e6b93f', recarga: 1, extra: 0, leque: 0,
      desc: 'A luz faz curva sozinha e um anjo já protege.'
    },
    fogos: {
      nome: 'Canhão de Fogos', corpo: '#8e1f16', aro: '#ffd56b', tiro: '#e8664f', recarga: 1.35, extra: 0, leque: 0,
      desc: 'A luz explode e acerta as nuvens em volta.'
    },
    ouro: {
      nome: 'Canhão de Ouro', corpo: '#c9962e', aro: '#fff1a8', tiro: '#f4c542', recarga: 1, extra: 0, leque: 0, roda: '#b8862b',
      desc: 'Tudo vale 50% mais pontos e moedas.'
    }
  };
  // Bênçãos: melhorias que a criança escolhe e que valem até o fim da partida
  const BENCAOS = {
    estrela: {
      nome: 'Estrela ajudante', icone: '★', cor: '#f4c542', max: 3,
      desc: (n) => (n === 1 ? 'Uma estrelinha voa ao seu lado e ilumina as nuvens sozinha.' : 'A estrelinha dispara mais depressa.')
    },
    dupla: {
      nome: 'Luz dupla', icone: '⇈', cor: '#f7d77a', max: 2,
      desc: (n) => (n === 1 ? 'Cada disparo sai em dobro.' : 'Cada disparo sai em três.')
    },
    canhao: {
      nome: 'Canhão reforçado', icone: '»', cor: '#e0a458', max: 3,
      desc: () => 'Dispara mais rápido e lança mais luzes de uma vez.'
    },
    atravessa: {
      nome: 'Luz que atravessa', icone: '↟', cor: '#e8664f', max: 2,
      desc: (n) => 'A luz atravessa ' + (n === 1 ? 'uma nuvem' : 'duas nuvens') + ' e continua voando.'
    },
    faisca: {
      nome: 'Faíscas de estrela', icone: '✺', cor: '#ffb347', max: 2,
      desc: (n) => (n === 1 ? 'Cada nuvem iluminada solta faíscas que acertam as vizinhas.' : 'As faíscas chegam mais longe.')
    },
    vento: {
      nome: 'Vento manso', icone: '≋', cor: '#7fc4d8', max: 3,
      desc: () => 'As nuvens descem 12% mais devagar.'
    },
    anjos: {
      nome: 'Anjos nos telhados', icone: '◠', cor: '#fff3d6', max: 2,
      desc: (n) => 'Um anjo da guarda chega agora e outro a cada ' + (n === 1 ? 30 : 20) + ' segundos.'
    },
    coracao: {
      nome: 'Coração generoso', icone: '♥', cor: '#ff8a7a', max: 2,
      desc: () => '+1 vida máxima e recupera uma vida.'
    },
    presentes: {
      nome: 'Céu de presentes', icone: '❖', cor: '#b98ae6', max: 2,
      desc: () => 'Os presentes do céu aparecem mais e duram mais.'
    },
    procura: {
      nome: 'Luz que procura', icone: '➶', cor: '#ffd56b', max: 2,
      desc: (n) => (n === 1 ? 'A luz faz curva sozinha até a nuvem mais perto.' : 'A curva fica mais forte: quase não erra.')
    },
    quica: {
      nome: 'Luz que quica', icone: '⤢', cor: '#9fd3ea', max: 2,
      desc: (n) => 'A luz bate nas bordas do céu e volta ' + (n === 1 ? 'uma vez.' : 'até duas vezes.')
    },
    abencoada: {
      nome: 'Luz abençoada', icone: '✧', cor: '#fff1a8', max: 3,
      desc: (n) => 'Chance de ' + [0, 15, 25, 35][n] + '% de a luz sair dourada e tirar o dobro de vida.'
    },
    sino: {
      nome: 'Sino de Belém', icone: '♫', cor: '#f0c060', max: 2,
      desc: (n) => 'A cada ' + (n === 1 ? 18 : 12) + ' segundos o sino toca, empurra as nuvens para cima e derrete as bolas de neve.'
    },
    pomba: {
      nome: 'Pomba da paz', icone: '⋎', cor: '#ffffff', max: 2,
      desc: (n) => 'A cada ' + (n === 1 ? 10 : 6) + ' segundos uma pomba cruza o céu e espanta as nuvens do caminho.'
    },
    bolsa: {
      nome: 'Bolsa do mercador', icone: '¤', cor: '#d9a520', max: 2,
      desc: (n) => 'Cada nuvem rende ' + (n === 1 ? '50%' : 'o dobro de') + ' moedas a mais.'
    },
    belem: {
      nome: 'Luz de Belém', icone: '✪', cor: '#ffe08a', max: 2,
      desc: (n) => 'A Estrela de Belém carrega ' + (n === 1 ? '40%' : '80%') + ' mais depressa.'
    },
    coral: {
      nome: 'Coral dos anjos', icone: '♪', cor: '#f7b7d2', max: 1,
      desc: () => 'O combo sobe a cada 3 nuvens e vai até x8.'
    },
    ouro: {
      nome: 'Ouro dos magos', icone: '◆', cor: '#ffd700', max: 2,
      desc: (n) => (n === 1 ? 'Cada nuvem e cada chefão valem 50% mais pontos.' : 'Agora valem o dobro de pontos.')
    }
  };
  // quando todas as bênçãos já estão no máximo
  const NICOLAU = { nome: 'Bênção de São Nicolau', icone: '✚', cor: '#8fd19e', desc: () => '+1 vida, +400 pontos e +20 moedas.' };
  const MIRA_DESDE = 3; // etapa 4 em diante: linha da mira dos magos
  const FANTASMA_DESDE = STORY + 2; // nuvem fantasma: só na noite sem fim (etapa 11 em diante)
  // bênção depois das etapas 3, 6 e 8 e, na noite sem fim, depois das etapas sem chefão (11, 13, 15...)
  const ganhaBencao = (w) => w === 2 || w === 5 || w === STORY - 1 || (w > STORY && (w - STORY) % 2 === 0);
  // Carroça do Seu Bartô (loja): depois das etapas 4 e 7 e, na noite sem fim, depois de cada chefão
  const temLoja = (w) => w === 3 || w === 6 || (w > STORY && (w - STORY) % 2 === 1);
  // lanternas dos pastores: cada uma segura uma nuvem por etapa (1 na noite sem fim, 2 a partir da etapa 15)
  // e a loja vende mais uma (até 2)
  const lanternasMax = () => Math.min(4, (wave >= 14 ? 2 : wave >= STORY ? 1 : 0) + compras.lanterna);
  const LANTERNAS = [
    [26, 352],
    [410, 350],
    [66, 357],
    [372, 353]
  ];
  // Estrela de Belém: botão do especial, no canto de baixo
  const ESTRELA = { x: 452, y: 334, r: 21 };
  const CARGA_POR_NUVEM = 1 / 28;
  // Moedas que cada tipo de nuvem rende (a Bolsa do mercador aumenta)
  const MOEDAS = { cloud: 1, green: 1, gold: 4, storm: 2, cracked: 2, moedas: 10, gemea: 1, mini: 1, fantasma: 2, veloz: 2 };
  const PONTOS = { cloud: 20, green: 20, gold: 60, storm: 50, cracked: 50, moedas: 80, gemea: 25, mini: 15, fantasma: 40, veloz: 40 };
  // Carroça do Seu Bartô: coisinhas para comprar com as moedas
  // preco(n) recebe quantas vezes o item já foi comprado na partida
  const LOJA = {
    chocolate: {
      nome: 'Chocolate quente', icone: '♥', cor: '#e58a6a', preco: () => 18,
      desc: () => 'Recupera 1 vida.', pode: () => lives < maxVidas(), comprar: () => (lives = Math.min(maxVidas(), lives + 1))
    },
    aureola: {
      nome: 'Auréola de anjo', icone: '◠', cor: '#fff3d6', preco: () => 16,
      desc: () => 'Um anjo da guarda protege o canhão agora.', pode: () => shield < 2, comprar: () => (shield = Math.min(2, shield + 1))
    },
    estrelinhas: {
      nome: 'Pacote de estrelinhas', icone: '⁂', cor: '#f4c542', preco: () => 12,
      desc: () => 'Começa a próxima etapa com a Luz tripla.', pode: () => !naProxima.tripla, comprar: () => (naProxima.tripla = true)
    },
    lua: {
      nome: 'Lua de prata', icone: '☽', cor: '#cfe3ec', preco: () => 14,
      desc: () => 'Na próxima etapa as nuvens descem 30% mais devagar.', pode: () => !naProxima.lua, comprar: () => (naProxima.lua = true)
    },
    biscoito: {
      nome: 'Biscoito de gengibre', icone: '☺︎', cor: '#e0a458', preco: () => 10,
      desc: () => 'O combo começa a próxima etapa em x3.', pode: () => !naProxima.combo, comprar: () => (naProxima.combo = true)
    },
    fogos: {
      nome: 'Saco de fogos', icone: '✴', cor: '#ffd56b', preco: () => 22,
      desc: () => 'Enche a Estrela de Belém na hora.', pode: () => carga < 1, comprar: () => (carga = 1)
    },
    lanterna: {
      nome: 'Lanterna dos pastores', icone: '⌂', cor: '#ffd56b', preco: (n) => [30, 55][n],
      desc: () => 'Mais uma lanterna que segura uma nuvem em toda etapa.', pode: () => compras.lanterna < 2,
      comprar: () => compras.lanterna++
    },
    polvora: {
      nome: 'Pólvora de estrela', icone: '✹', cor: '#e8664f', preco: (n) => [35, 60][n],
      desc: () => 'Cada luz tira +1 de vida dos chefões.', pode: () => compras.polvora < 2, comprar: () => compras.polvora++
    },
    luneta: {
      nome: 'Luneta dos magos', icone: '⌖', cor: '#c48238', preco: () => 20,
      desc: () => 'A mira fica mais comprida e aparece desde já.', pode: () => !compras.luneta, comprar: () => (compras.luneta = 1)
    },
    terco: {
      nome: 'Terço da vovó', icone: '✝', cor: '#d7b4f3', preco: (n) => 45 + n * 20,
      desc: () => 'Se as vidas acabarem, você volta com 2 vidas (uma vez).', pode: () => !terco, comprar: () => (terco = true)
    },
    pergaminho: {
      nome: 'Pergaminho de bênção', icone: '✚', cor: '#8fd19e', preco: (n) => 40 + n * 25,
      desc: () => 'Escolha mais uma bênção agora mesmo.', pode: () => Object.keys(BENCAOS).some((k) => up[k] < BENCAOS[k].max),
      comprar: () => {}
    },
    medalha: {
      nome: 'Medalha dos magos', icone: '✬', cor: '#ffd700', preco: () => 12,
      desc: () => 'Começa a próxima etapa com Pontos em dobro.', pode: () => !naProxima.dobro, comprar: () => (naProxima.dobro = true)
    },
    oficina: {
      nome: 'Oficina do Seu Bartô', icone: '◎', cor: '#c59b55', preco: () => 15,
      desc: () => 'Troque de canhão agora mesmo.', pode: () => true, comprar: () => {}
    }
  };
  const OFERTAS_POR_VISITA = 6;
  // Noites especiais: algumas etapas da noite sem fim mudam as regras
  const NOITES = {
    estrelas: { nome: 'Chuva de estrelas', icone: '★', sub: 'Mais nuvens douradas (e mais moedas)!' },
    ventania: { nome: 'Ventania', icone: '≋', sub: 'O vento empurra as luzes: siga a mira!' },
    neblina: { nome: 'Noite de neblina', icone: '☁', sub: 'Nuvens fantasmas: acerte quando aparecerem' },
    presentes: { nome: 'Noite dos presentes', icone: '❖', sub: 'Caem mais presentes do céu!' },
    gemeas: { nome: 'Noite das gêmeas', icone: '∞', sub: 'Nuvens que se dividem em duas' }
  };
  // Chefões da noite sem fim (um a cada 2 etapas, nesta ordem, e depois recomeçam mais fortes)
  const CHEFES = {
    redemoinho: {
      nome: 'Redemoinho de neve', hp: 14, cor: '#7fb3d5',
      dica: 'Quando ele tremer, vai pular!',
      status: 'O redemoinho de neve pula de um lado para o outro: o círculo mostra para onde ele vai!',
      vitoria: 'Redemoinho desfeito!', passou: 'O redemoinho passou...'
    },
    cristal: {
      nome: 'Cristal do inverno', hp: 13, cor: '#9fd3ea',
      dica: 'Mire entre os gelos que giram',
      status: 'Os gelos que giram protegem o cristal: mire nos espaços entre eles ou quebre os gelos!',
      vitoria: 'Cristal derretido!', passou: 'O cristal passou...'
    },
    dragao: {
      nome: 'Dragão de neblina', hp: 18, cor: '#b3a8dc',
      dica: 'Acertar a cabeça vale dobrado!',
      status: 'O dragão de neblina serpenteia pelo céu: acertar a cabeça dá dano dobrado!',
      vitoria: 'Dragão espantado!', passou: 'O dragão passou...'
    },
    tempestade: {
      nome: 'Grande tempestade', hp: 15, cor: '#f4c542',
      dica: 'Ela solta nuvens de raio',
      status: 'A grande tempestade solta nuvens de raio: vença-a antes que chegue aos telhados!',
      vitoria: 'Tempestade vencida!', passou: 'A tempestade passou...'
    },
    boneco: {
      nome: 'Boneco de neve gigante', hp: 16, cor: '#cfe3f2',
      dica: 'Derrube as bolas de neve!',
      status: 'O boneco de neve joga bolas no canhão: acerte as bolas no ar ou o canhão congela!',
      vitoria: 'Boneco derretido!', passou: 'O boneco passou...'
    },
    coruja: {
      nome: 'Coruja da nevasca', hp: 17, cor: '#d9c29a',
      dica: 'Quando ela bater as asas, vem vento!',
      status: 'A coruja da nevasca faz ventar: as setas mostram para onde o vento leva a luz. Siga a mira!',
      vitoria: 'Coruja voou embora!', passou: 'A coruja passou...'
    },
    mae: {
      nome: 'Nuvem-mãe', hp: 18, cor: '#a99bd6',
      dica: 'Ela se divide quando apanha!',
      status: 'A nuvem-mãe se divide em nuvens menores: ilumine todas antes que cheguem aos telhados!',
      vitoria: 'Nuvem-mãe desfeita!', passou: 'Os pedaços passaram...'
    },
    krampus: {
      nome: 'Krampus do trenó', hp: 20, cor: '#c0392b',
      dica: 'Correntes vermelhas seguram a luz!',
      status: 'O Krampus joga sacos de presentes roubados. Quando as correntes brilham, espere: elas seguram a luz!',
      vitoria: 'Krampus fugiu! Presentes salvos!', passou: 'O Krampus fugiu com os presentes...'
    }
  };
  // os novos aparecem logo, intercalados com os antigos
  const ORDEM_CHEFES = ['boneco', 'redemoinho', 'coruja', 'cristal', 'krampus', 'dragao', 'mae', 'tempestade'];

  let phase = 'idle',
    wave = 0,
    score = 0,
    lives = 3,
    hits = 0,
    streak = 0,
    shield = 0,
    answers = [];
  const semPoderes = () => ({ tripla: 0, rapida: 0, calma: 0, raio: 0, dobro: 0, gigante: 0 });
  let power = semPoderes();
  const semBencaos = () => Object.fromEntries(Object.keys(BENCAOS).map((k) => [k, 0]));
  let up = semBencaos(),
    ajudante = { x: base.x, y: base.y - 96, t: 1 },
    anjoT = 0,
    lanternas = 0,
    raios = [],
    avisouEsperanca = false;
  // moedas, loja e o especial
  const semCompras = () => ({ lanterna: 0, polvora: 0, luneta: 0, vezes: {} });
  let moedas = 0,
    compras = semCompras(),
    naProxima = {},
    terco = false,
    carga = 0,
    avisouEstrela = false,
    ofertas = [],
    voltaDaBencao = null;
  // mecânicas: vento, canhão congelado, sino, pomba, noite especial, raio
  let vento = 0,
    ventoAviso = 0,
    ventoDir = 1,
    ventoT = 0,
    gelado = 0,
    sinoT = 0,
    ondas = [],
    pombaT = 0,
    pombas = [],
    noite = null,
    luaEtapa = false,
    raioTick = 0,
    feixe = null,
    parado = 0;
  let targets = [],
    shots = [],
    sparks = [],
    popups = [],
    banner = null,
    boss = null,
    flash = 0,
    angle = 0,
    aim = 0,
    cooldown = 0,
    spawn = 0;
  let pointer = null,
    frameId = 0,
    last = 0,
    clock = 0,
    session = 0,
    ticket = null,
    bonusFila = [],
    quizTipo = 'story',
    encerrou = false;
  const keys = new Set(),
    letterKey = 'natal-canhao-carta-1',
    RECORDE = 'natal-canhao-recorde';
  const nivel = () => Math.min(wave, 14);
  // chefão nas etapas 10, 12, 14... e pergunta bônus nas etapas 10, 13, 16...
  const isBoss = () => wave >= STORY && (wave - STORY) % 2 === 1;
  const temBonus = () => wave >= STORY && (wave - STORY) % 3 === 1;
  const ordemChefe = () => Math.floor((wave - STORY) / 2);
  const chefeDaEtapa = () => ORDEM_CHEFES[ordemChefe() % ORDEM_CHEFES.length];
  const goal = () => (isBoss() ? 1 : Math.min(5 + wave, 14));
  const passoCombo = () => (up.coral ? 3 : 5);
  const comboMax = () => (up.coral ? 7 : 5);
  const mult = () => 1 + Math.min(comboMax(), Math.floor(streak / passoCombo()));
  // canhão de ouro, ouro dos magos e pontos em dobro multiplicam o que as nuvens e os chefões valem
  const fatorPontos = () => (canhao === 'ouro' ? 1.5 : 1) * (1 + 0.5 * up.ouro) * (power.dobro > 0 ? 2 : 1);
  function pontuar(n) {
    const p = Math.round(n * fatorPontos());
    score += p;
    return p;
  }
  const maxVidas = () => MAX_VIDAS + up.coracao;
  // última vida: as nuvens descem mais devagar e caem mais presentes
  const esperanca = () => lives === 1 && phase === 'playing';
  function fatorQueda() {
    let f = 1 - 0.12 * up.vento;
    if (power.calma > 0) f *= 0.45;
    if (esperanca()) f *= 0.85;
    if (luaEtapa) f *= 0.7;
    return f;
  }
  const temMira = () => wave >= MIRA_DESDE || compras.luneta;
  const tone = (hz) => bookPage.dispatchEvent(new CustomEvent('chime', { detail: hz }));
  const guardar = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  };
  const ler = (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  // o último canhão escolhido fica guardado neste aparelho
  const CANHAO_KEY = 'natal-canhao';
  let canhao = Object.keys(CANHOES).includes(ler(CANHAO_KEY)) ? ler(CANHAO_KEY) : 'belem',
    voltaDoCanhao = null,
    bonusEtapa = 0;

  // A vila e o céu são uma única gravura, reaproveitada a cada quadro.
  const background = document.createElement('canvas');
  background.width = W * 2;
  background.height = H * 2;
  const ink = background.getContext('2d');
  ink.scale(2, 2);
  const wash = ink.createLinearGradient(0, 5, 0, H);
  wash.addColorStop(0, '#e5d5ad');
  wash.addColorStop(0.28, '#f7eac9');
  wash.addColorStop(1, '#f4dfac');
  ink.fillStyle = wash;
  ink.fillRect(0, 0, W, H);
  function star(c, x, y, radius, color) {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        r = i % 2 ? radius * 0.24 : radius;
      const px = x + Math.cos(a) * r,
        py = y + Math.sin(a) * r;
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  for (let i = 0; i < 52; i++)
    star(ink, (i * 137 + 13) % W, (i * 71 + 17) % 269, (i % 3) + 1, '#b79a62');
  ink.strokeStyle = '#aa885585';
  ink.lineWidth = 1;
  ink.beginPath();
  ink.arc(375, 53, 19, 0, 2 * Math.PI);
  ink.stroke();
  star(ink, 375, 53, 23, '#bf842e');
  for (const [y, color, shift] of [
    [255, '#c8c2a0', 0],
    [276, '#a4ad8a', 38]
  ]) {
    ink.beginPath();
    ink.moveTo(0, H);
    for (let x = 0; x <= W; x += 4)
      ink.lineTo(x, y + 14 * Math.sin((x + shift) / 47) + 10 * Math.cos(x / 92));
    ink.lineTo(W, H);
    ink.fillStyle = color;
    ink.fill();
  }
  for (let i = 0; i < 18; i++) {
    const x = i * 29 - 10,
      y = 294 + ((i * 17) % 25),
      width = 24 + (i % 4) * 2;
    ink.fillStyle = '#d7bb83';
    ink.strokeStyle = '#806b4d';
    ink.fillRect(x, y, width, 43);
    ink.strokeRect(x, y, width, 43);
    ink.beginPath();
    ink.moveTo(x - 2, y);
    ink.quadraticCurveTo(x + width / 2, y - 22 - (i % 5), x + width + 2, y);
    ink.closePath();
    ink.fillStyle = i % 3 ? '#ad8f64' : '#789285';
    ink.fill();
    ink.stroke();
    ink.fillStyle = '#77674d';
    ink.fillRect(x + 6, y + 8, 4, 7);
    ink.fillRect(x + 15, y + 8, 4, 7);
  }
  ink.beginPath();
  ink.moveTo(0, H);
  ink.lineTo(0, 345);
  ink.quadraticCurveTo(135, 302, 269, 345);
  ink.quadraticCurveTo(363, 368, 480, 331);
  ink.lineTo(W, H);
  ink.closePath();
  ink.fillStyle = '#b3ac81';
  ink.fill();
  ink.stroke();
  for (let i = 0; i < 100; i++) {
    const x = (i * 181) % W,
      y = 363 + ((i * 47) % 44);
    ink.fillStyle = '#8b856a';
    ink.fillRect(x, y, 3 + (i % 4), 0.7);
  }
  const fade = ink.createLinearGradient(0, 0, 0, H);
  fade.addColorStop(0, '#fdf6e3');
  fade.addColorStop(0.1, '#fdf6e300');
  fade.addColorStop(0.91, '#fdf6e300');
  fade.addColorStop(1, '#fdf6e3');
  ink.fillStyle = fade;
  ink.fillRect(0, 0, W, H);

  // ---------------------------------------------------------------- desenho
  const PALETA = {
    cloud: ['#859697', '#495d60'],
    gold: ['#edc876', '#8a6631'],
    green: ['#98b99a', '#486b55'],
    storm: ['#5f6b7a', '#2c3540'],
    cracked: ['#7d8996', '#3a4652'],
    boss: ['#4a5463', '#1f262f'],
    gemea: ['#b4a9d6', '#5b4f86'],
    mini: ['#a9b3cf', '#4f5a7c'],
    fantasma: ['#dfe6ee', '#7b8a9c'],
    moedas: ['#e6b85c', '#7a5520'],
    veloz: ['#9fc0c9', '#3e6670'],
    mae: ['#8e83bd', '#3d3466']
  };
  // nuvem fantasma: aparece e some; só dá para acertar quando está visível
  const alfaFantasma = (o) => 0.5 + 0.5 * Math.sin(clock * 2.1 + o.drift * 3);
  const fantasmaSumiu = (o) => o.kind === 'fantasma' && alfaFantasma(o) < 0.3;
  function cloud(o) {
    const pal = o.tipo === 'mae' ? 'mae' : o.kind;
    const [fill, outline] = PALETA[pal];
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.kind === 'fantasma') ctx.globalAlpha = 0.12 + 0.88 * alfaFantasma(o);
    // linhas de velocidade atrás das nuvens ventania
    if (o.kind === 'veloz') {
      const lado = Math.cos(clock * 1.7 * o.sway * 2.4 + o.drift) > 0 ? -1 : 1;
      ctx.strokeStyle = '#3e667088';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (const dy of [-6, 1, 8]) {
        ctx.moveTo(lado * 30, dy);
        ctx.lineTo(lado * (42 + Math.abs(dy)), dy);
      }
      ctx.stroke();
    }
    if (o.scale) ctx.scale(o.scale, o.scale);
    if (o.hurt > 0) ctx.translate(Math.sin(clock * 90) * 1.5, 0);
    ctx.beginPath();
    ctx.moveTo(-17, 9);
    ctx.bezierCurveTo(-35, 6, -27, -12, -15, -9);
    ctx.bezierCurveTo(-11, -27, 10, -24, 15, -10);
    ctx.bezierCurveTo(33, -12, 35, 10, 18, 10);
    ctx.closePath();
    ctx.fillStyle = o.hurt > 0 ? '#c9d1da' : fill;
    ctx.fill();
    ctx.lineWidth = o.scale && o.scale > 1 ? 1.4 : 2;
    ctx.strokeStyle = outline;
    if (o.kind === 'fantasma') ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (o.kind === 'gemea') {
      // costura no meio: ela se divide em duas
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(0, 9);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#5b4f86';
      for (const dx of [-9, 9]) {
        ctx.beginPath();
        ctx.arc(dx, -3, 1.8, 0, 7);
        ctx.fill();
      }
    }
    if (o.kind === 'moedas') {
      ctx.beginPath();
      ctx.arc(0, -4, 8, 0, 7);
      ctx.fillStyle = '#fff0b8';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#7a5520';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -4, 4.5, 0, 7);
      ctx.stroke();
    }
    if (o.tipo === 'mae') {
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.ellipse(-8, -6, 3.6, 4.2, 0, 0, 7);
      ctx.ellipse(8, -6, 3.6, 4.2, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#2c2546';
      ctx.beginPath();
      ctx.arc(-7.4, -5, 1.8, 0, 7);
      ctx.arc(8.6, -5, 1.8, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#2c2546';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.lineTo(-4, -10);
      ctx.moveTo(12, -12);
      ctx.lineTo(4, -10);
      ctx.moveTo(-5, 4);
      ctx.quadraticCurveTo(0, 1, 5, 4);
      ctx.stroke();
    }
    if (o.kind === 'green') {
      ctx.fillStyle = '#fff5da';
      ctx.fillRect(-2, -10, 4, 12);
      ctx.fillRect(-6, -6, 12, 4);
    }
    if (o.kind === 'gold') star(ctx, 0, -4, 8, '#fff6cb');
    if (o.kind === 'storm' || o.kind === 'cracked' || o.tipo === 'tempestade') {
      ctx.beginPath();
      ctx.moveTo(2, -14);
      ctx.lineTo(-5, -1);
      ctx.lineTo(1, -1);
      ctx.lineTo(-4, 10);
      ctx.lineTo(6, -4);
      ctx.lineTo(0, -4);
      ctx.closePath();
      ctx.fillStyle = o.kind === 'cracked' ? '#f7e2a0' : '#f4c542';
      ctx.fill();
    }
    if (o.tipo === 'tempestade') {
      ctx.fillStyle = '#f7e2a0';
      ctx.beginPath();
      ctx.arc(-9, -8, 2.2, 0, 7);
      ctx.arc(9, -8, 2.2, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }
  // ---------------------------------------------------------------- chefões
  function chefe(o) {
    if (o.tipo === 'tempestade' || o.tipo === 'mae') return cloud(o);
    if (o.tipo === 'redemoinho') return redemoinho(o);
    if (o.tipo === 'cristal') return cristal(o);
    if (o.tipo === 'boneco') return boneco(o);
    if (o.tipo === 'coruja') return coruja(o);
    if (o.tipo === 'krampus') return krampus(o);
    dragao(o);
  }
  function olhos(x, y, abertura, cor = '#2c3540') {
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.ellipse(x - abertura, y, 4.2, 4.8, 0, 0, 7);
    ctx.ellipse(x + abertura, y, 4.2, 4.8, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.arc(x - abertura + 0.8, y + 1, 2.2, 0, 7);
    ctx.arc(x + abertura + 0.8, y + 1, 2.2, 0, 7);
    ctx.fill();
    // sobrancelhas bravas
    ctx.strokeStyle = cor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - abertura - 5, y - 8);
    ctx.lineTo(x - abertura + 4, y - 5);
    ctx.moveTo(x + abertura + 5, y - 8);
    ctx.lineTo(x + abertura - 4, y - 5);
    ctx.stroke();
  }
  function redemoinho(o) {
    // destino do próximo pulo
    if (o.proxX !== null) {
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.lineDashOffset = clock * 30;
      ctx.strokeStyle = '#5b6f82aa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(o.proxX, o.y, 32, 40, 0, 0, 7);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.hurt > 0 || o.proxX !== null) ctx.translate(Math.sin(clock * 80) * 2.2, 0);
    for (let i = 0; i < 7; i++) {
      const yy = -38 + i * 12.5,
        w = 40 - i * 4.8,
        dx = Math.sin(clock * 7 + i * 0.9) * (2 + i * 1.3);
      ctx.beginPath();
      ctx.ellipse(dx, yy, w, 7.5, 0, 0, 7);
      ctx.fillStyle = o.hurt > 0 ? '#eef3f8' : i % 2 ? '#c9d6e2' : '#dbe5ee';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#5b6f82';
      ctx.stroke();
    }
    olhos(Math.sin(clock * 7) * 2, -30, 9);
    // flocos que giram em volta
    for (let k = 0; k < 6; k++) {
      const a = clock * 4 + (k * Math.PI) / 3;
      star(ctx, Math.cos(a) * (36 + (k % 2) * 8), Math.sin(a) * 34, 3.5, '#ffffff');
    }
    ctx.restore();
  }
  function cristal(o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.giro * 0.25);
    for (const [largura, cor] of [
      [7, '#3d6f8a'],
      [3.5, o.hurt > 0 ? '#ffffff' : '#bfe6f5']
    ]) {
      ctx.lineWidth = largura;
      ctx.strokeStyle = cor;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3,
          c = Math.cos(a),
          s = Math.sin(a);
        ctx.moveTo(c * 14, s * 14);
        ctx.lineTo(c * 38, s * 38);
        for (const [d, l] of [
          [24, 8],
          [32, 6]
        ]) {
          for (const sinal of [-1, 1]) {
            const b = a + sinal * 0.75;
            ctx.moveTo(c * d, s * d);
            ctx.lineTo(c * d + Math.cos(b) * l, s * d + Math.sin(b) * l);
          }
        }
      }
      ctx.stroke();
    }
    ctx.beginPath();
    for (let k = 0; k < 6; k++) ctx.lineTo(Math.cos((k * Math.PI) / 3) * 17, Math.sin((k * Math.PI) / 3) * 17);
    ctx.closePath();
    ctx.fillStyle = o.hurt > 0 ? '#ffffff' : '#e8f7ff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3d6f8a';
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(o.x, o.y);
    olhos(0, -2, 6, '#1d4a63');
    ctx.restore();
  }
  function gelo(o) {
    const a = o.dono.giro + (o.idx * Math.PI) / 2;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fillStyle = o.hurt > 0 ? '#ffffff' : o.hp > 1 ? '#a9dcf0' : '#e2f4fb';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3d6f8a';
    ctx.stroke();
    ctx.strokeStyle = '#ffffffcc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, -9);
    ctx.lineTo(3, -1);
    if (o.hp < 2) {
      ctx.moveTo(-5, 2);
      ctx.lineTo(1, 5);
      ctx.lineTo(-1, 10);
    }
    ctx.stroke();
    ctx.restore();
  }
  function dragao(o) {
    // névoa
    ctx.fillStyle = '#b3a8dc22';
    for (const c of o.corpo) {
      ctx.beginPath();
      ctx.arc(c.x, c.y + 4, c.r + 9, 0, 7);
      ctx.fill();
    }
    // corpo, da cauda para a cabeça
    for (let i = o.corpo.length - 1; i >= 0; i--) {
      const c = o.corpo[i];
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, 7);
      ctx.fillStyle = o.hurt > 0 ? '#e9e5f6' : i % 2 ? '#9d93c4' : '#b3a8dc';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#4b4566';
      ctx.stroke();
      // espinhos
      ctx.beginPath();
      ctx.moveTo(c.x - 3, c.y - c.r + 1);
      ctx.lineTo(c.x, c.y - c.r - 6);
      ctx.lineTo(c.x + 3, c.y - c.r + 1);
      ctx.fillStyle = '#f4c542';
      ctx.fill();
    }
    // cabeça (olha para onde vai)
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.vx < 0) ctx.scale(-1, 1);
    if (o.hurt > 0) ctx.translate(Math.sin(clock * 90) * 1.5, 0);
    // chifres
    ctx.fillStyle = '#f4c542';
    ctx.strokeStyle = '#4b4566';
    ctx.lineWidth = 1.5;
    for (const dx of [-10, 0]) {
      ctx.beginPath();
      ctx.moveTo(dx - 3, -12);
      ctx.quadraticCurveTo(dx - 8, -22, dx - 16, -27);
      ctx.quadraticCurveTo(dx - 4, -22, dx + 4, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(2, 0, 22, 16, 0, 0, 7);
    ctx.fillStyle = o.hurt > 0 ? '#ffffff' : '#c9c0ea';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#4b4566';
    ctx.stroke();
    // focinho e narinas
    ctx.beginPath();
    ctx.ellipse(16, 4, 9, 8, 0, 0, 7);
    ctx.fillStyle = '#ddd6f4';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4b4566';
    ctx.beginPath();
    ctx.arc(19, 2, 1.4, 0, 7);
    ctx.arc(21, 6, 1.4, 0, 7);
    ctx.fill();
    // bigodes
    ctx.strokeStyle = '#f4c542';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(22, 8);
    ctx.quadraticCurveTo(34, 12 + Math.sin(clock * 5) * 4, 40, 4);
    ctx.moveTo(20, 10);
    ctx.quadraticCurveTo(28, 22, 36, 20 + Math.sin(clock * 5 + 1) * 3);
    ctx.stroke();
    // olho
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(4, -5, 5, 4.2, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#2c3540';
    ctx.beginPath();
    ctx.arc(5.5, -4.6, 2.1, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  function bolaNeve(cx, cy, r, ferido) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 7);
    ctx.fillStyle = ferido ? '#ffffff' : '#f4f8fb';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#6f8aa0';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + r * 0.25, cy + r * 0.25, r * 0.62, 0.2, 1.9);
    ctx.strokeStyle = '#c6d6e3';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  function boneco(o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.hurt > 0) ctx.translate(Math.sin(clock * 90) * 1.5, 0);
    const f = o.hurt > 0;
    // braço de graveto (o direito sobe para jogar)
    ctx.strokeStyle = '#6b4a2e';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const acena = Math.sin(clock * 4) * 4;
    const jogando = o.carrega > 0;
    ctx.beginPath();
    ctx.moveTo(-17, -10);
    ctx.lineTo(-40, -24 + acena);
    ctx.moveTo(-31, -19 + acena / 2);
    ctx.lineTo(-36, -31 + acena);
    ctx.moveTo(17, -10);
    ctx.lineTo(jogando ? 32 : 40, jogando ? -42 : -24 - acena);
    ctx.stroke();
    if (jogando) bolaNeve(34, -48, 7, false);
    bolaNeve(0, 22, 26, f);
    bolaNeve(0, -8, 19, f);
    bolaNeve(0, -34, 14, f);
    // botões de carvão
    ctx.fillStyle = '#2c3540';
    for (const y of [-14, -6, 2]) {
      ctx.beginPath();
      ctx.arc(0, y, 2, 0, 7);
      ctx.fill();
    }
    // cachecol
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-13, -24, 26, 6);
    ctx.fillRect(5, -22, 6, 15);
    ctx.fillStyle = '#f4c542';
    ctx.fillRect(5, -11, 6, 2);
    // olhos bravos, nariz de cenoura e boca de carvão
    ctx.fillStyle = '#2c3540';
    ctx.beginPath();
    ctx.arc(-5, -38, 2.2, 0, 7);
    ctx.arc(5, -38, 2.2, 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#2c3540';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-9, -44);
    ctx.lineTo(-2, -42);
    ctx.moveTo(9, -44);
    ctx.lineTo(2, -42);
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(-6 + k * 3, -27 - Math.sin((k / 4) * Math.PI) * -2, 1.1, 0, 7);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(15, -32);
    ctx.lineTo(0, -31);
    ctx.closePath();
    ctx.fillStyle = '#e8762c';
    ctx.fill();
    // cartola (cai quando ele fica bravo)
    if (!o.semChapeu) {
      ctx.fillStyle = '#2c3540';
      ctx.fillRect(-15, -49, 30, 4);
      ctx.fillRect(-10, -68, 20, 20);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(-10, -53, 20, 4);
    }
    if (jogando) {
      ctx.font = 'bold 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c0392b';
      ctx.fillText('!', 0, o.semChapeu ? -52 : -72);
    }
    ctx.restore();
    if (o.chapeu) {
      // a cartola caindo
      const c = o.chapeu;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.giro);
      ctx.fillStyle = '#2c3540';
      ctx.fillRect(-15, 8, 30, 4);
      ctx.fillRect(-10, -12, 20, 20);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(-10, 4, 20, 4);
      ctx.restore();
    }
  }
  function coruja(o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.hurt > 0) ctx.translate(Math.sin(clock * 90) * 1.5, 0);
    const f = o.hurt > 0;
    const forte = ventoAviso > 0 || vento !== 0;
    const bate = Math.sin(clock * (forte ? 22 : 7)) * (forte ? 0.55 : 0.25);
    for (const lado of [-1, 1]) {
      ctx.save();
      ctx.translate(lado * 16, -4);
      ctx.rotate(lado * (0.35 + bate));
      ctx.beginPath();
      ctx.ellipse(lado * 17, 2, 21, 9, 0, 0, 7);
      ctx.fillStyle = f ? '#ffffff' : '#e9dfca';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#6b5a3e';
      ctx.stroke();
      ctx.strokeStyle = '#a8946f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const dx of [10, 18, 26]) {
        ctx.moveTo(lado * dx, -3);
        ctx.lineTo(lado * (dx + 3), 6);
      }
      ctx.stroke();
      ctx.restore();
    }
    // corpo e penas
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 27, 0, 0, 7);
    ctx.fillStyle = f ? '#ffffff' : '#f4ecdb';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#6b5a3e';
    ctx.stroke();
    ctx.fillStyle = '#a8946f';
    for (let k = 0; k < 7; k++) {
      ctx.beginPath();
      ctx.ellipse(-10 + (k % 4) * 7, 8 + Math.floor(k / 4) * 8, 2.4, 1.3, 0, 0, 7);
      ctx.fill();
    }
    // tufos das orelhas
    ctx.fillStyle = '#e9dfca';
    for (const lado of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(lado * 8, -20);
      ctx.lineTo(lado * 17, -32);
      ctx.lineTo(lado * 17, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // rosto
    ctx.beginPath();
    ctx.ellipse(0, -10, 18, 13, 0, 0, 7);
    ctx.fillStyle = '#fffaf0';
    ctx.fill();
    for (const lado of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(lado * 8, -11, 6.5, 0, 7);
      ctx.fillStyle = '#f4c542';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#6b5a3e';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(lado * 8 + Math.sin(clock * 1.3) * 1.2, -10.5, 3.1, 0, 7);
      ctx.fillStyle = '#2c3540';
      ctx.fill();
    }
    ctx.strokeStyle = '#6b5a3e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, -20);
    ctx.lineTo(-3, -16);
    ctx.moveTo(15, -20);
    ctx.lineTo(3, -16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.lineTo(3, -6);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = '#c48238';
    ctx.fill();
    // garras
    ctx.strokeStyle = '#c48238';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const dx of [-8, 8]) {
      ctx.moveTo(dx - 3, 27);
      ctx.lineTo(dx - 4, 32);
      ctx.moveTo(dx, 28);
      ctx.lineTo(dx, 33);
      ctx.moveTo(dx + 3, 27);
      ctx.lineTo(dx + 4, 32);
    }
    ctx.stroke();
    ctx.restore();
  }
  function krampus(o) {
    // correntes: brilham vermelhas e seguram a luz
    if (o.corrente > 0 || o.avisoCorrente > 0) {
      const pisca = o.corrente > 0 ? 1 : Math.sin(clock * 30) > 0 ? 0.5 : 0;
      if (pisca) {
        ctx.save();
        ctx.globalAlpha = pisca;
        ctx.setLineDash([9, 5]);
        ctx.lineDashOffset = clock * 40;
        ctx.lineWidth = o.corrente > 0 ? 5 : 2;
        ctx.strokeStyle = '#e8664f';
        ctx.shadowColor = '#ff5a3c';
        ctx.shadowBlur = o.corrente > 0 ? 14 : 0;
        ctx.beginPath();
        ctx.ellipse(o.x, o.y - 6, 50, 40, 0, 0, 7);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.vx < 0) ctx.scale(-1, 1);
    if (o.hurt > 0) ctx.translate(Math.sin(clock * 90) * 1.5, 0);
    const f = o.hurt > 0;
    // saco nas costas
    ctx.beginPath();
    ctx.ellipse(-26, -12, 13, 15, -0.3, 0, 7);
    ctx.fillStyle = f ? '#ffffff' : '#8a6a44';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#4a3426';
    ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-30, -31, 9, 7);
    ctx.fillStyle = '#f4c542';
    ctx.fillRect(-26.5, -31, 2, 7);
    // Krampus: pelo, chifres, olhos e língua
    ctx.beginPath();
    ctx.ellipse(-4, -14, 13, 15, 0, 0, 7);
    ctx.fillStyle = f ? '#ffffff' : '#4a3426';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, -33, 10, 0, 7);
    ctx.fillStyle = f ? '#ffffff' : '#5b3f2e';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8dcc0';
    for (const dx of [-5, 7]) {
      ctx.beginPath();
      ctx.moveTo(dx - 3, -40);
      ctx.quadraticCurveTo(dx - 9, -52, dx - 2, -60);
      ctx.quadraticCurveTo(dx - 3, -50, dx + 3, -41);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd84a';
    ctx.beginPath();
    ctx.arc(1, -35, 2.2, 0, 7);
    ctx.arc(8, -35, 2.2, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#d6455d';
    ctx.beginPath();
    ctx.moveTo(6, -28);
    ctx.quadraticCurveTo(10, -18 + Math.sin(clock * 6) * 2, 6, -14);
    ctx.quadraticCurveTo(4, -20, 3, -28);
    ctx.closePath();
    ctx.fill();
    // braço com a vara de bétula
    ctx.strokeStyle = '#4a3426';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(4, -18);
    ctx.lineTo(16, -26 + Math.sin(clock * 5) * 3);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a44';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const a of [-0.5, -0.2, 0.1]) {
      ctx.moveTo(16, -26);
      ctx.lineTo(16 + Math.cos(a - 1.2) * 18, -26 + Math.sin(a - 1.2) * 18);
    }
    ctx.stroke();
    // trenó
    ctx.beginPath();
    ctx.moveTo(-36, -4);
    ctx.lineTo(30, -4);
    ctx.quadraticCurveTo(40, -4, 38, -16);
    ctx.quadraticCurveTo(46, -10, 40, 4);
    ctx.lineTo(-34, 10);
    ctx.closePath();
    ctx.fillStyle = f ? '#ffffff' : '#a52a1f';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#4a1712';
    ctx.stroke();
    ctx.strokeStyle = '#f4c542';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-32, 2);
    ctx.lineTo(30, -1);
    ctx.stroke();
    // esquis
    ctx.strokeStyle = '#4a1712';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-38, 18);
    ctx.lineTo(36, 18);
    ctx.quadraticCurveTo(48, 18, 44, 8);
    ctx.moveTo(-22, 10);
    ctx.lineTo(-22, 18);
    ctx.moveTo(20, 6);
    ctx.lineTo(20, 18);
    ctx.stroke();
    ctx.restore();
  }
  function saco(o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(Math.sin(clock * 5 + o.drift) * 0.25);
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.quadraticCurveTo(-14, -6, -12, 4);
    ctx.quadraticCurveTo(-10, 12, 0, 12);
    ctx.quadraticCurveTo(10, 12, 12, 4);
    ctx.quadraticCurveTo(14, -6, 4, -10);
    ctx.closePath();
    ctx.fillStyle = '#9b7a4e';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#4a3426';
    ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-4, -15, 8, 6);
    ctx.fillStyle = '#f4c542';
    ctx.fillRect(-1, -15, 2, 6);
    ctx.strokeStyle = '#4a3426';
    ctx.beginPath();
    ctx.moveTo(-5, -9);
    ctx.lineTo(5, -9);
    ctx.stroke();
    ctx.restore();
  }
  function pomba(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.vx < 0) ctx.scale(-1, 1);
    const asa = Math.sin(clock * 16) * 9;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#7b8a9c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 7, 0, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-22, -5);
    ctx.lineTo(-21, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3, -2);
    ctx.quadraticCurveTo(-2, -14 - asa, 8, -18 - asa);
    ctx.quadraticCurveTo(4, -6, 5, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, -3, 5.5, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2c3540';
    ctx.beginPath();
    ctx.arc(13.5, -4, 1.2, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#e0a458';
    ctx.beginPath();
    ctx.moveTo(17, -3);
    ctx.lineTo(22, -2);
    ctx.lineTo(17, -1);
    ctx.fill();
    // raminho de oliveira
    ctx.strokeStyle = '#4f7a3a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(20, -1);
    ctx.lineTo(28, 4);
    ctx.stroke();
    ctx.fillStyle = '#6f9a4a';
    for (const [x, y] of [
      [23, 0],
      [26, 4],
      [24, 5]
    ]) {
      ctx.beginPath();
      ctx.ellipse(x, y, 2.6, 1.3, 0.6, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }
  function orb(o) {
    const p = POWERS[o.power];
    ctx.save();
    ctx.translate(o.x, o.y);
    const pulse = 1 + Math.sin(clock * 6) * 0.06;
    ctx.scale(pulse, pulse);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 24);
    glow.addColorStop(0, p.cor + 'cc');
    glow.addColorStop(1, p.cor + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, 7);
    ctx.fillStyle = '#2f3b4a';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = p.cor;
    ctx.stroke();
    icone(o.power, 0, 0, 1);
    ctx.restore();
  }
  function icone(tipo, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const p = POWERS[tipo];
    if (tipo === 'tripla') {
      star(ctx, -6, 3, 5, p.cor);
      star(ctx, 0, -5, 5, p.cor);
      star(ctx, 6, 3, 5, p.cor);
    } else if (tipo === 'rapida') {
      ctx.beginPath();
      ctx.moveTo(3, -10);
      ctx.lineTo(-6, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-3, 10);
      ctx.lineTo(7, -2);
      ctx.lineTo(1, -2);
      ctx.closePath();
      ctx.fillStyle = p.cor;
      ctx.fill();
    } else if (tipo === 'calma') {
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, 7);
      ctx.fillStyle = '#fff6cf';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(4, -3, 7, 0, 7);
      ctx.fillStyle = '#2f3b4a';
      ctx.fill();
    } else if (tipo === 'anjo') {
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.ellipse(-6, 2, 6, 3.4, -0.5, 0, 7);
      ctx.ellipse(6, 2, 6, 3.4, 0.5, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#f4c542';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -6, 5, 2, 0, 0, 7);
      ctx.stroke();
    } else if (tipo === 'raio') {
      ctx.lineCap = 'round';
      ctx.strokeStyle = p.cor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-7, 8);
      ctx.lineTo(7, -8);
      ctx.stroke();
      ctx.strokeStyle = '#fff6f9';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      star(ctx, 7, -8, 5, '#fff6cb');
    } else if (tipo === 'bolsa') {
      ctx.beginPath();
      ctx.moveTo(-3, -7);
      ctx.quadraticCurveTo(-11, -3, -9, 4);
      ctx.quadraticCurveTo(-7, 9, 0, 9);
      ctx.quadraticCurveTo(7, 9, 9, 4);
      ctx.quadraticCurveTo(11, -3, 3, -7);
      ctx.closePath();
      ctx.fillStyle = p.cor;
      ctx.fill();
      ctx.fillStyle = '#5a3d10';
      ctx.fillRect(-4, -10, 8, 3);
      ctx.beginPath();
      ctx.arc(0, 2, 3.4, 0, 7);
      ctx.fillStyle = '#fff0b8';
      ctx.fill();
    } else if (tipo === 'dobro') {
      ctx.fillStyle = p.cor;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('×2', 0, 1);
    } else if (tipo === 'gigante') {
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, 7);
      ctx.strokeStyle = p.cor;
      ctx.lineWidth = 2;
      ctx.stroke();
      star(ctx, 0, 0, 8.5, '#fff6cb');
    } else {
      ctx.strokeStyle = p.cor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, 9);
      ctx.lineTo(1, -1);
      ctx.moveTo(-10, 3);
      ctx.lineTo(-1, -3);
      ctx.stroke();
      star(ctx, 3, -3, 7, '#fff1c9');
    }
    ctx.restore();
  }
  function lanterna(x, y, acesa) {
    ctx.save();
    ctx.translate(x, y);
    if (acesa) {
      const g = ctx.createRadialGradient(0, -6, 2, 0, -6, 26);
      g.addColorStop(0, '#ffe08acc');
      g.addColorStop(1, '#ffe08a00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -6, 26, 0, 7);
      ctx.fill();
    }
    ctx.strokeStyle = '#563f30';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 22);
    ctx.stroke();
    ctx.fillStyle = acesa ? '#ffd56b' : '#8b856a';
    ctx.fillRect(-5, -13, 10, 13);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-5, -13, 10, 13);
    ctx.beginPath();
    ctx.moveTo(-7, -13);
    ctx.lineTo(0, -19);
    ctx.lineTo(7, -13);
    ctx.closePath();
    ctx.fillStyle = '#563f30';
    ctx.fill();
    ctx.restore();
  }
  function pill(x, y, w, h, fill) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, h / 2) : ctx.rect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  // caminho da luz (com vento e ricochete) para a mira dos magos
  function trajetoria() {
    const dx = Math.sin(angle),
      dy = -Math.cos(angle);
    let x = base.x + dx * 44,
      y = base.y + dy * 44,
      vx = dx * 560,
      vy = dy * 560,
      q = up.quica,
      dist = 0;
    const limite = (compras.luneta ? 470 : 286) + (up.quica ? 130 : 0);
    const h = 1 / 120,
      pts = [[x, y]];
    for (let k = 0; dist < limite && k < 600; k++) {
      vx += vento * h;
      x += vx * h;
      y += vy * h;
      dist += 560 * h;
      if ((x < 0 && vx < 0) || (x > W && vx > 0)) {
        pts.push([x, y]);
        if (q-- <= 0) break;
        vx = -vx;
      } else if (y < 0 && vy < 0) {
        pts.push([x, y]);
        if (q-- <= 0) break;
        vy = -vy;
      } else if (k % 4 === 0) pts.push([x, y]);
    }
    pts.push([x, y]);
    return pts;
  }
  function desenharVento() {
    const dir = vento !== 0 ? Math.sign(vento) : ventoDir;
    ctx.save();
    if (vento !== 0) {
      ctx.strokeStyle = '#6f8aa070';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const y = 26 + ((i * 53) % 260),
          x = ((((i * 97 + clock * 430 * dir) % (W + 90)) + W + 90) % (W + 90)) - 45;
        ctx.moveTo(x, y);
        ctx.lineTo(x - dir * (24 + (i % 3) * 12), y);
      }
      ctx.stroke();
    }
    // setas grandes: para onde o vento vai levar a luz
    ctx.globalAlpha = vento !== 0 ? 0.3 : 0.4 + 0.35 * Math.sin(clock * 14);
    ctx.fillStyle = '#4b6378';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(dir > 0 ? '»  »  »' : '«  «  «', W / 2, 238);
    ctx.restore();
  }
  function botaoEstrela() {
    const { x, y, r } = ESTRELA,
      cheia = carga >= 1;
    ctx.save();
    if (cheia) {
      const pulso = 1 + Math.sin(clock * 6) * 0.15;
      const g = ctx.createRadialGradient(x, y, 4, x, y, r * 2 * pulso);
      g.addColorStop(0, '#fff1a8dd');
      g.addColorStop(1, '#fff1a800');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 2 * pulso, 0, 7);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = cheia ? '#2f3b4a' : '#2f3b4abb';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r - 3, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(1, carga));
    ctx.lineWidth = 4;
    ctx.strokeStyle = cheia ? '#fff1a8' : '#c59b55';
    ctx.stroke();
    ctx.translate(x, y);
    if (cheia) ctx.rotate(clock * 1.5);
    star(ctx, 0, 0, cheia ? 14 : 10, cheia ? '#ffe08a' : '#8b856a');
    ctx.restore();
    if (cheia) {
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fdf6e3';
      ctx.strokeText('TOQUE!', x, y + r + 12);
      ctx.fillStyle = '#8e1f16';
      ctx.fillText('TOQUE!', x, y + r + 12);
    }
  }
  function etiqueta(y, texto, fundo, largura) {
    ctx.font = 'bold 13px Georgia, serif';
    const w = largura || ctx.measureText(texto).width + 22;
    pill(10, y, w, 24, fundo);
    ctx.fillStyle = '#fff3cf';
    ctx.textAlign = 'center';
    ctx.fillText(texto, 10 + w / 2, y + 17);
    return y + 29;
  }
  // canhão (o escolhido): g é o contexto, (x, y) o eixo das rodas; fica azul e cheio de gelo quando congela
  function desenharCanhao(g, tipo, x, y, ang = 0, recuo = 0, gelo = false, corForcada = null) {
    const c = CANHOES[tipo];
    const corpo = gelo ? '#a9dcf0' : corForcada || c.corpo,
      aro = gelo ? '#e2f4fb' : c.aro;
    const cano = (baixo, cima, topo) => {
      g.beginPath();
      g.moveTo(-baixo, 4);
      g.lineTo(-cima, topo);
      g.lineTo(cima, topo);
      g.lineTo(baixo, 4);
      g.closePath();
      g.fillStyle = corpo;
      g.fill();
      g.stroke();
    };
    const anel = (meia, topo, alto) => {
      g.fillStyle = aro;
      g.fillRect(-meia, topo, meia * 2, alto);
      g.strokeRect(-meia, topo, meia * 2, alto);
    };
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.translate(0, recuo);
    g.strokeStyle = gelo ? '#3d6f8a' : '#3f4935';
    g.lineWidth = 2;
    if (tipo === 'pastores') {
      cano(6.5, 5, -42);
      anel(7, -43, 5);
      g.fillStyle = aro;
      g.fillRect(-6, -21, 12, 3);
    } else if (tipo === 'magos') {
      for (const lado of [-1, 1]) {
        g.save();
        g.translate(lado * 7, 0);
        g.rotate(lado * 0.3);
        cano(5, 3.5, -27);
        anel(4.5, -28, 4);
        g.restore();
      }
      cano(6.5, 4.5, -35);
      anel(6, -36, 5);
      if (!gelo) star(g, 0, -10, 4.5, '#fff1a8');
    } else if (tipo === 'anjo') {
      g.fillStyle = gelo ? '#e2f4fb' : '#fffaf0';
      for (const lado of [-1, 1]) {
        g.beginPath();
        g.ellipse(lado * 15, -5, 11, 5, lado * 0.55, 0, 7);
        g.fill();
        g.stroke();
      }
      cano(9, 6.5, -32);
      anel(9, -33, 6);
      if (!gelo) {
        g.strokeStyle = '#f4c542';
        g.beginPath();
        g.ellipse(0, -41, 8, 2.6, 0, 0, 7);
        g.stroke();
      }
    } else if (tipo === 'fogos') {
      cano(13, 11, -24);
      anel(13, -27, 7);
      g.fillStyle = aro;
      g.fillRect(-12, -9, 24, 3);
      g.fillRect(-11.5, -17, 23, 3);
    } else {
      cano(10, 7, -32);
      anel(10, -33, 6);
      if (tipo === 'ouro' && !gelo) star(g, 0, -15, 6, '#fff6cb');
    }
    if (gelo) {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-6, -24);
      g.lineTo(2, -14);
      g.lineTo(-3, -6);
      g.moveTo(5, -28);
      g.lineTo(1, -20);
      g.stroke();
    }
    g.restore();
    for (const dx of [-12, 12]) {
      g.beginPath();
      g.arc(x + dx, y + 5, 11, 0, Math.PI * 2);
      g.fillStyle = c.roda || '#835838';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = c.roda ? '#7a5520' : '#563f30';
      g.stroke();
      star(g, x + dx, y + 5, 8, c.roda ? '#fff1a8' : '#dbbb76');
    }
  }
  function paint() {
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(background, 0, 0, W, H);
    if (power.calma > 0 || luaEtapa) {
      ctx.fillStyle = power.calma > 0 ? '#7fc4d822' : '#cfe3ec1c';
      ctx.fillRect(0, 0, W, H);
    }
    if (parado > 0) {
      ctx.fillStyle = 'rgba(255,241,168,' + Math.min(0.25, parado * 0.12) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    if (phase === 'idle') cloud({ x: 208, y: 125, kind: 'cloud' });
    const emJogo = phase !== 'idle' && phase !== 'ended';
    if (emJogo && (vento !== 0 || ventoAviso > 0)) desenharVento();
    if (emJogo) for (let i = 0; i < lanternasMax(); i++) lanterna(LANTERNAS[i][0], LANTERNAS[i][1], i < lanternas);
    // ondas do sino de Belém
    for (const w of ondas) {
      ctx.globalAlpha = Math.max(0, w.life);
      ctx.strokeStyle = '#e0a83a';
      ctx.lineWidth = 2 + 4 * w.life;
      ctx.beginPath();
      ctx.arc(base.x, base.y - 20, w.r, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const o of targets) {
      if (o.kind === 'power') orb(o);
      else if (o.kind === 'gelo') gelo(o);
      else if (o.kind === 'bola') bolaNeve(o.x, o.y, 9, o.hurt > 0);
      else if (o.kind === 'saco') saco(o);
      else if (o.boss) chefe(o);
      else cloud(o);
    }
    for (const p of pombas) pomba(p);
    ctx.lineCap = 'round';
    for (const r of raios) {
      ctx.globalAlpha = Math.min(1, r.life * 2.5);
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.lineTo(r.x2, r.y2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = (r.cor || '#f4c542') + '66';
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff3c4';
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // mira dos magos: mostra para onde a luz vai (com vento e ricochete)
    if (emJogo && temMira() && !feixe) {
      const pts = trajetoria();
      ctx.save();
      ctx.setLineDash([2, 10]);
      ctx.lineDashOffset = -clock * 36;
      ctx.lineWidth = 3;
      ctx.strokeStyle = vento !== 0 ? '#4b6378aa' : '#c4823888';
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      ctx.restore();
    }
    // raio de luz
    if (feixe) {
      for (const [lw, cor] of [
        [16, '#f27fb244'],
        [8, '#f7a8cc99'],
        [3, '#fffaf0']
      ]) {
        ctx.lineWidth = lw + Math.sin(clock * 40) * (lw > 10 ? 3 : 0);
        ctx.strokeStyle = cor;
        ctx.beginPath();
        ctx.moveTo(feixe.x1, feixe.y1);
        ctx.lineTo(feixe.x2, feixe.y2);
        ctx.stroke();
      }
    }
    for (const s of shots) {
      if (s.gig) {
        const g = ctx.createRadialGradient(s.x, s.y, 3, s.x, s.y, 22);
        g.addColorStop(0, '#d8f5cfcc');
        g.addColorStop(1, '#d8f5cf00');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 22, 0, 7);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 0.021, s.y - s.vy * 0.021);
      ctx.lineTo(s.x, s.y);
      ctx.lineWidth = s.ajuda ? 3 : s.gig ? 10 : s.forte ? 7 : 5;
      ctx.strokeStyle = s.forte
        ? '#f4c542'
        : s.ajuda
          ? '#e6b93f'
          : power.rapida > 0
            ? '#e8664f'
            : s.fura > 0
              ? '#d9573f'
              : s.cor || '#c48238';
      ctx.stroke();
      star(ctx, s.x, s.y, s.ajuda ? 5 : s.gig ? 15 : s.forte ? 10 : 7, s.forte ? '#fffbe0' : '#fff5bd');
    }
    // estrela ajudante
    if (up.estrela && emJogo) {
      const g = ctx.createRadialGradient(ajudante.x, ajudante.y, 2, ajudante.x, ajudante.y, 24);
      g.addColorStop(0, '#fff6cbcc');
      g.addColorStop(1, '#fff6cb00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ajudante.x, ajudante.y, 24, 0, 7);
      ctx.fill();
      ctx.save();
      ctx.translate(ajudante.x, ajudante.y);
      ctx.rotate(clock * 1.5);
      star(ctx, 0, 0, 15, '#a8781c');
      star(ctx, 0, 0, 12, '#f4c542');
      ctx.restore();
      star(ctx, ajudante.x, ajudante.y, 5, '#fffaf0');
    }
    for (const p of sparks) {
      ctx.globalAlpha = Math.min(1, p.life * 3);
      star(ctx, p.x, p.y, 3.8, p.color);
    }
    ctx.globalAlpha = 1;
    // canhão escolhido (muda de cor com o raio de luz e a luz tripla)
    desenharCanhao(ctx, canhao, base.x, base.y, angle, Math.max(0, cooldown - 0.06) * 55 / CANHOES[canhao].recarga,
      gelado > 0, power.raio > 0 ? '#9a4a78' : power.tripla > 0 ? '#5c4a8a' : null);
    if (gelado > 0) {
      ctx.globalAlpha = Math.min(1, gelado * 2);
      for (let k = 0; k < 5; k++) {
        const a = clock * 2 + (k * Math.PI * 2) / 5;
        star(ctx, base.x + Math.cos(a) * 26, base.y - 14 + Math.sin(a) * 16, 4, '#ffffff');
      }
      ctx.globalAlpha = 1;
    }
    // anjo da guarda: auréolas sobre o canhão
    for (let i = 0; i < shield; i++) {
      ctx.strokeStyle = '#f4c542';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y - 46 - i * 9 + Math.sin(clock * 3 + i) * 1.5, 16 - i * 3, 4.5, 0, 0, 7);
      ctx.stroke();
    }
    // textos que sobem
    ctx.textAlign = 'center';
    for (const p of popups) {
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.font = 'bold ' + (p.big ? 20 : 15) + 'px Georgia, serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#fdf6e3';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.cor || '#8e1f16';
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
    // etiquetas do canto: combo, esperança, noite especial e terço
    let topo = 10;
    if (phase !== 'idle' && mult() > 1) topo = etiqueta(topo, 'combo x' + mult(), '#8e1f16', 74);
    if (emJogo && lives === 1) {
      ctx.globalAlpha = 0.75 + Math.sin(clock * 4) * 0.2;
      topo = etiqueta(topo, '♥ Esperança', '#1f6b45', 104);
      ctx.globalAlpha = 1;
    }
    if (emJogo && noite) topo = etiqueta(topo, NOITES[noite].icone + ' ' + NOITES[noite].nome, '#2f3b4add');
    if (emJogo && terco) topo = etiqueta(topo, '✝ Terço', '#6b4a8a');
    // bênçãos escolhidas, no chão da colina
    if (emJogo) {
      const lista = Object.keys(BENCAOS).filter((k) => up[k] > 0);
      lista.forEach((k, i) => {
        const b = BENCAOS[k],
          x = i < 6 ? 6 + i * 30 : i < 12 ? 270 + (i - 6) * 30 : 40 + (i - 12) * 30,
          y = i < 12 ? H - 24 : H - 46;
        pill(x, y, 28, 18, '#2f3b4add');
        ctx.fillStyle = b.cor;
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.fillText(b.icone, x + 10, y + 13.5);
        ctx.fillStyle = '#fff3cf';
        ctx.font = 'bold 9px system-ui, sans-serif';
        ctx.fillText(up[k], x + 22, y + 13);
      });
      botaoEstrela();
    }
    // power-ups ativos
    let px = W - 10;
    for (const k of ['calma', 'rapida', 'tripla', 'raio', 'dobro', 'gigante']) {
      if (power[k] <= 0) continue;
      px -= 58;
      pill(px, 10, 54, 26, '#2f3b4add');
      icone(k, px + 15, 23, 0.85);
      ctx.fillStyle = '#fff3cf';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(Math.ceil(power[k]) + 's', px + 38, 28);
    }
    // vida do chefão
    if (boss) {
      const bw = 200,
        c = CHEFES[boss.tipo];
      pill(W / 2 - bw / 2 - 4, 44, bw + 8, 14, '#2c3540cc');
      ctx.fillStyle = c.cor;
      ctx.fillRect(W / 2 - bw / 2, 48, (bw * Math.max(0, boss.hp)) / boss.maxHp, 6);
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fdf6e3';
      ctx.strokeText(c.nome, W / 2, 39);
      ctx.fillStyle = '#2c3540';
      ctx.fillText(c.nome, W / 2, 39);
    }
    // faixa de etapa
    if (banner) {
      const a = Math.min(1, banner.t * 2, (banner.total - banner.t) * 4);
      ctx.globalAlpha = Math.max(0, a);
      pill(W / 2 - 170, 150, 340, banner.sub ? 72 : 52, '#fdf6e3ee');
      ctx.fillStyle = '#c0392b';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.fillText(banner.text, W / 2, 185);
      if (banner.sub) {
        ctx.fillStyle = '#1f6b45';
        ctx.font = '600 14px system-ui, sans-serif';
        ctx.fillText(banner.sub, W / 2, 208);
      }
      ctx.globalAlpha = 1;
    }
    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,246,210,' + flash + ')';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.textAlign = 'start';
  }
  function resize() {
    const width = canvas.clientWidth;
    if (!width) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(((width * H) / W) * scale);
    paint();
  }
  new ResizeObserver(resize).observe(canvas);

  // ---------------------------------------------------------------- regras
  function hud() {
    $('#wave').textContent = wave < STORY ? wave + 1 + '/' + STORY : wave + 1 + ' ∞';
    $('#score').textContent = fmt(score);
    $('#lives').textContent = lives;
    $('#moedas').textContent = fmt(moedas);
    const prog = $('#waveProgress');
    if (boss) {
      prog.max = boss.maxHp;
      prog.value = boss.maxHp - boss.hp;
    } else {
      prog.max = goal();
      prog.value = hits;
    }
  }
  function release() {
    pointer = null;
    keys.clear();
  }
  function setPhase(value) {
    phase = value;
    bookPage.dataset.playing = String(value === 'playing');
    release();
    cancelAnimationFrame(frameId);
  }
  function popup(x, y, text, cor, big) {
    popups.push({ x, y, text, cor, big, life: 1.1 });
  }
  // moedas: a Bolsa do mercador aumenta o que cada nuvem rende
  function ganharMoedas(n) {
    const total = Math.round(n * (1 + 0.5 * up.bolsa) * (canhao === 'ouro' ? 1.5 : 1));
    moedas += total;
    return total;
  }
  // Estrela de Belém: carrega com as nuvens iluminadas e com os acertos nos chefões
  function carregar(q) {
    if (carga >= 1) return;
    carga = Math.min(1, carga + q * (1 + 0.4 * up.belem) * (canhao === 'belem' ? 1.5 : 1));
    if (carga < 1) return;
    popup(W / 2, 112, 'A Estrela de Belém está pronta!', '#a8781c', true);
    if (!avisouEstrela) {
      avisouEstrela = true;
      $('#gameStatus').textContent = 'A Estrela de Belém está pronta: toque nela, no canto de baixo (ou aperte E).';
    }
    tone(1320);
  }
  function shoot() {
    if (gelado > 0 || power.raio > 0) return;
    const rapida = power.rapida > 0,
      tripla = power.tripla > 0,
      c = CANHOES[canhao];
    // luz dupla soma raios; a luz tripla e o canhão dos magos abrem o leque
    const n = 1 + up.dupla + (tripla ? 2 : 0) + c.leque,
      passo = tripla || c.leque ? 0.12 : 0.075;
    const angulos = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * passo);
    const max = (rapida || tripla ? 8 : 2 + up.canhao) + (n - 1) * 2 + up.quica * 2 + c.extra;
    const voando = shots.filter((s) => !s.ajuda).length;
    if (cooldown > 0 || voando + angulos.length > max) return;
    const chance = [0, 0.15, 0.25, 0.35][up.abencoada];
    for (const d of angulos) {
      const a = angle + d,
        dx = Math.sin(a),
        dy = -Math.cos(a);
      shots.push({
        x: base.x + dx * 33,
        y: base.y + dy * 33,
        vx: dx * 560,
        vy: dy * 560,
        fura: up.atravessa,
        quica: up.quica,
        forte: Math.random() < chance,
        gig: power.gigante > 0,
        cor: c.tiro
      });
    }
    cooldown = (rapida ? 0.12 - up.canhao * 0.01 : [0.3, 0.25, 0.21, 0.17][up.canhao]) * c.recarga;
  }
  const PERTO_GIGANTE = [[15, 0], [-15, 0], [0, -15], [0, 15], [11, -11], [-11, -11], [11, 11], [-11, 11]];
  // velocidade com que o alvo desce (para a estrela ajudante mirar na frente dele)
  const velQueda = (o) => (o.kind === 'bola' ? o.vy : (o.speed || 0) * fatorQueda());
  // a estrela ajudante mira na nuvem mais baixa e dispara sozinha
  function passoAjudante(dt) {
    ajudante.x = base.x + Math.sin(clock * 0.8) * 100;
    ajudante.y = base.y - 96 + Math.sin(clock * 2.3) * 6;
    ajudante.t -= dt;
    if (ajudante.t > 0 || banner) return;
    let alvo = null;
    for (const o of targets)
      if (o.kind !== 'power' && !fantasmaSumiu(o) && o.y > 4 && (!alvo || o.y > alvo.y)) alvo = o;
    if (!alvo || shots.filter((s) => s.ajuda).length >= 3) return;
    const v = 520,
      queda = parado > 0 ? 0 : velQueda(alvo);
    let ty = alvo.y;
    for (let k = 0; k < 3; k++) ty = alvo.y + (queda * Math.hypot(alvo.x - ajudante.x, ty - ajudante.y)) / v;
    const dx = alvo.x - ajudante.x,
      dy = ty - ajudante.y,
      d = Math.hypot(dx, dy) || 1;
    shots.push({ x: ajudante.x, y: ajudante.y, vx: (dx / d) * v, vy: (dy / d) * v, ajuda: true, fura: 0 });
    ajudante.t = [0, 1.5, 1.1, 0.75][up.estrela];
    tone(1180);
  }
  // luz que procura: a luz faz curva até o alvo mais perto que está na frente dela
  function curvar(s, dt) {
    const taxa = (up.procura === 2 ? 4.8 : up.procura === 1 ? 2.6 : 0) + (canhao === 'anjo' ? 2.2 : 0),
      v = Math.hypot(s.vx, s.vy) || 1;
    let melhor = null,
      menor = 260 * 260;
    for (const o of targets) {
      if (o.kind === 'power' || o.kind === 'gelo' || fantasmaSumiu(o) || (s.feitos && s.feitos.includes(o))) continue;
      const dx = o.x - s.x,
        dy = o.y - s.y,
        d2 = dx * dx + dy * dy;
      if (d2 > menor || (dx * s.vx + dy * s.vy) / v < Math.sqrt(d2) * 0.35) continue;
      melhor = o;
      menor = d2;
    }
    if (!melhor) return;
    const atual = Math.atan2(s.vy, s.vx);
    let dif = Math.atan2(melhor.y - s.y, melhor.x - s.x) - atual;
    while (dif > Math.PI) dif -= 2 * Math.PI;
    while (dif < -Math.PI) dif += 2 * Math.PI;
    const na = atual + clamp(dif, -taxa * dt, taxa * dt);
    s.vx = Math.cos(na) * v;
    s.vy = Math.sin(na) * v;
  }
  // faíscas de estrela: a nuvem iluminada acerta as vizinhas
  // canhão de fogos: a luz explode e acerta as nuvens em volta (no chefão, só as nuvens perto dele)
  function explodir(x, y, acertado) {
    const r = 52;
    burst({ x, y }, '#ffd56b', 14, 125);
    burst({ x, y }, '#e8664f', 8, 70);
    for (const t of [...targets]) {
      if (t === acertado || t.kind === 'power' || t.boss || t.peca || t.preso || !targets.includes(t)) continue;
      if ((t.x - x) ** 2 + (t.y - y) ** 2 > r * r) continue;
      atingir(t, 1, { semFaisca: true });
    }
  }
  function faiscas(o) {
    const r = 40 + up.faisca * 18;
    burst(o, '#ffb347', 12, r * 2.2);
    for (const t of [...targets]) {
      if (t === o || t.kind === 'power' || t.boss || t.preso || !targets.includes(t)) continue;
      if ((t.x - o.x) ** 2 + (t.y - o.y) ** 2 > r * r) continue;
      atingir(t, 1, { semFaisca: true });
    }
  }
  function sortearPower() {
    let r = Math.random() * SORTEIO.reduce((a, [, p]) => a + p, 0);
    for (const [k, p] of SORTEIO) if ((r -= p) <= 0) return k;
    return 'tripla';
  }
  const sorteia = (lista) => lista[Math.floor(Math.random() * lista.length)];
  function newCloud(first = false) {
    const L = nivel();
    let chance = (0.08 + 0.05 * up.presentes) * (lives === 1 ? 2 : 1);
    if (noite === 'presentes') chance *= 2.2;
    if (!first && wave >= 1 && !targets.some((t) => t.kind === 'power') && Math.random() < chance) {
      targets.push({
        kind: 'power',
        power: sortearPower(),
        x: 44 + Math.random() * (W - 88),
        y: -18,
        speed: 60 + L * 3,
        drift: Math.random() * 6.28,
        sway: 1,
        hp: 1
      });
      return;
    }
    let kind = 'cloud';
    if (!first) {
      // tipos novos vão entrando com as etapas; as noites especiais mudam as chances
      const pesos = [
        ['green', lives < maxVidas() ? 6 : 0],
        ['gold', 18 * (noite === 'estrelas' ? 3 : 1)],
        ['storm', wave >= 2 ? Math.min(30, wave * 5) : 0],
        ['moedas', wave >= 2 && !targets.some((t) => t.kind === 'moedas') ? 4 : 0],
        ['gemea', wave >= 4 ? Math.min(14, (wave - 3) * 2) * (noite === 'gemeas' ? 4 : 1) : 0],
        ['fantasma', wave >= FANTASMA_DESDE ? Math.min(12, (wave - FANTASMA_DESDE + 1) * 3) * (noite === 'neblina' ? 4 : 1) : 0],
        ['veloz', wave >= STORY ? 10 : 0]
      ];
      const soma = pesos.reduce((a, [, p]) => a + p, 0);
      let r = Math.random() * (soma + Math.max(25, 100 - soma));
      for (const [k, p] of pesos)
        if ((r -= p) < 0) {
          kind = k;
          break;
        }
    }
    const speed = 38 + L * 7.5 + Math.random() * 14;
    const fator = { gold: 1.35, storm: 0.85, veloz: 1.3, moedas: 0.5 }[kind] || 1;
    const o = {
      x: first ? W / 2 : 32 + Math.random() * (W - 64),
      y: first ? 63 : -17,
      speed: speed * fator,
      kind,
      hp: kind === 'storm' ? 2 : 1,
      drift: Math.random() * 6.28,
      sway: 0.6 + Math.random() * 0.9
    };
    // ventania e nuvem de moedas fazem zigue-zague; a de moedas foge para cima depois de um tempo
    if (kind === 'veloz') Object.assign(o, { sway: 1.6, zig: 3.2 });
    if (kind === 'moedas') Object.assign(o, { sway: 2.2, zig: 4.5, vida: 5.5 });
    targets.push(o);
  }
  // nuvens pequenas (das gêmeas e dos sacos do Krampus)
  function nuvenzinha(x, y, vx, speed) {
    return { kind: 'mini', x, y, vx, speed, hp: 1, drift: Math.random() * 6.28, sway: 1.2, scale: 0.62 };
  }
  function spawnBoss() {
    const k = ordemChefe(),
      tipo = chefeDaEtapa();
    // um pouco mais resistentes a cada chefão e conforme as bênçãos da criança
    const niveis = Object.values(up).reduce((a, n) => a + n, 0);
    const hp = Math.round((CHEFES[tipo].hp + k * 3) * (1 + 0.03 * niveis));
    const ordem = k * 0.35;
    boss = { kind: 'boss', boss: true, tipo, ordem, x: W / 2, y: -40, hp, maxHp: hp, hurt: 0 };
    if (tipo === 'tempestade') Object.assign(boss, { speed: 9 + ordem * 1.5, scale: 2.3, cria: 3 });
    else if (tipo === 'redemoinho') Object.assign(boss, { speed: 10 + ordem * 1.5, alvoX: W / 2, proxX: null, tDash: 2.6 });
    else if (tipo === 'cristal') {
      Object.assign(boss, { speed: 8 + ordem * 1.2, giro: 0, regen: 5 });
      for (let i = 0; i < 4; i++) targets.push(fragmento(boss, i));
    } else if (tipo === 'boneco') Object.assign(boss, { speed: 7 + ordem, tBola: 2.4, carrega: 0, semChapeu: false, chapeu: null });
    else if (tipo === 'coruja') {
      Object.assign(boss, { y0: -40, speed: 7 + ordem });
      ventoT = 2.5;
    } else if (tipo === 'krampus') {
      Object.assign(boss, {
        y: -30, baseY: -30, vx: 90 + ordem * 8, speed: 5 + ordem * 0.8,
        corrente: 0, avisoCorrente: 0, tCorrente: 4, tSaco: 2.5
      });
    } else if (tipo === 'mae') {
      // a vida da nuvem-mãe é a soma de todos os pedaços: 1 grande, 2 médios e 4 pequenos
      const g = [Math.max(2, Math.round(hp * 0.4)), Math.max(1, Math.round(hp * 0.17)), Math.max(1, Math.round(hp * 0.065))];
      boss.hpGer = g;
      boss.hp = boss.maxHp = g[0] + 2 * g[1] + 4 * g[2];
      targets.push(pecaMae(boss, 0, W / 2, -40, 0));
      return;
    } else {
      // o dragão entra pela esquerda, com o corpo ainda fora da tela
      const trilha = [];
      for (let k = 0; k < 320; k++) trilha.push([-30 - k, 52]);
      Object.assign(boss, { x: -30, y: 52, baseY: 52, vx: 100 + ordem * 12, speed: 5 + ordem, trilha, corpo: [], segs: 9 });
    }
    targets.push(boss);
  }
  function fragmento(dono, idx) {
    return { kind: 'gelo', preso: true, dono, idx, hp: 2, hurt: 0, x: dono.x, y: dono.y, speed: 0 };
  }
  function pecaMae(dono, g, x, y, lado) {
    return {
      kind: 'boss', boss: true, tipo: 'mae', peca: true, dono, geracao: g, hpPeca: dono.hpGer[g],
      x, y, cx: x, vx: lado * (80 + g * 25), vy: g ? -60 : 0, scale: [2.1, 1.45, 0.95][g],
      speed: (8 + dono.ordem) * (1 + g * 0.45), hurt: 0, fase: Math.random() * 6.28
    };
  }
  // vida que ainda cabe num pedaço da nuvem-mãe (ele e os filhos que ainda vão nascer)
  function restoPeca(p) {
    const g = boss.hpGer;
    return p.hpPeca + (p.geracao === 0 ? 2 * g[1] + 4 * g[2] : p.geracao === 1 ? 2 * g[2] : 0);
  }
  function dividir(p) {
    const i = targets.indexOf(p);
    if (i >= 0) targets.splice(i, 1);
    burst(p, '#a99bd6', 14, 90);
    tone(470);
    if (p.geracao >= 2) return;
    for (const lado of [-1, 1]) targets.push(pecaMae(boss, p.geracao + 1, clamp(p.x + lado * 16, 40, W - 40), p.y, lado));
    popup(p.x, p.y - 24, 'Ela se dividiu!', '#5b4f86');
  }
  function removerChefe() {
    const o = boss;
    targets = targets.filter((t) => t !== o && t.dono !== o);
    boss = null;
    vento = 0;
    ventoAviso = 0;
  }
  // vento: a coruja e a noite de ventania sopram as luzes de lado
  function passoVento(dt, forca, pausa, duracao, rapidez = 1) {
    if (vento !== 0) {
      if ((ventoT -= dt) <= 0) {
        vento = 0;
        ventoT = pausa;
      }
      return;
    }
    if (ventoAviso > 0) {
      if ((ventoAviso -= dt) <= 0) {
        ventoAviso = 0;
        vento = ventoDir * forca;
        ventoT = duracao;
        tone(260);
      }
      return;
    }
    if ((ventoT -= dt * rapidez) <= 0) {
      ventoDir = Math.random() < 0.5 ? -1 : 1;
      ventoAviso = 1;
      tone(620);
    }
  }
  function jogarBola(o) {
    const x = o.x + 34,
      y = o.y - 48,
      tx = base.x + (Math.random() - 0.5) * 30,
      ty = base.y - 20,
      d = Math.hypot(tx - x, ty - y) || 1,
      v = 140 + o.ordem * 14;
    targets.push({ kind: 'bola', dono: o, x, y, vx: ((tx - x) / d) * v, vy: ((ty - y) / d) * v, hp: 1, hurt: 0 });
    tone(340);
  }
  function congelar(o) {
    burst(o, '#ffffff', 12, 90);
    gelado = Math.max(gelado, 1.6);
    popup(base.x, base.y - 74, 'Canhão congelado!', '#3d6f8a', true);
    $('#gameStatus').textContent = 'A bola de neve congelou o canhão! Acerte as próximas ainda no ar.';
    tone(200);
  }
  function estourarSaco(o) {
    burst(o, '#9b7a4e', 12, 80);
    for (const vx of [-110, 0, 110]) targets.push(nuvenzinha(o.x, o.y, vx, 55 + nivel() * 4));
    tone(300);
  }
  function moverChefe(o, dt, lento) {
    o.hurt = Math.max(0, o.hurt - dt);
    const bravo = boss && boss.hp < boss.maxHp / 2 ? 1.4 : 1;
    // entrada rápida: o chefão desce logo até ficar inteiro na tela
    const entra = !['dragao', 'coruja', 'krampus'].includes(o.tipo) && !(o.peca && o.geracao > 0);
    if (entra && o.y < 86) o.y += 55 * dt;
    if (o.tipo === 'tempestade') {
      o.y += o.speed * dt * lento;
      o.x = W / 2 + Math.sin(clock * 0.55) * 150;
      // solta nuvens de raio
      o.cria -= dt * bravo;
      if (o.cria <= 0 && o.y > 10) {
        o.cria = Math.max(3, 5 - o.ordem * 0.4);
        targets.push({ x: o.x, y: o.y + 26, speed: 50 + nivel() * 3, kind: 'storm', hp: 2, drift: Math.random() * 6.28, sway: 0.8 });
        flash = Math.max(flash, 0.18);
        tone(300);
      }
    } else if (o.tipo === 'redemoinho') {
      o.y += o.speed * dt * lento;
      o.tDash -= dt * bravo;
      if (o.tDash < 0.55 && o.proxX === null) {
        let x = 60 + Math.random() * (W - 120);
        if (Math.abs(x - o.x) < 110) x = o.x < W / 2 ? o.x + 170 : o.x - 170;
        o.proxX = x;
      }
      if (o.tDash <= 0) {
        o.alvoX = o.proxX;
        o.proxX = null;
        o.tDash = Math.max(1.3, 2.4 - o.ordem * 0.2);
        tone(250);
      }
      o.x += (o.alvoX - o.x) * (1 - Math.exp(-6 * dt * lento));
    } else if (o.tipo === 'cristal') {
      o.y += o.speed * dt * lento;
      o.x = W / 2 + Math.sin(clock * 0.45) * 120;
      o.giro += dt * (1.2 + o.ordem * 0.15) * bravo;
      // os gelos quebrados voltam depois de um tempo
      const tem = targets.filter((t) => t.dono === o).map((t) => t.idx);
      const espera = Math.max(3, 5.5 - o.ordem * 0.5);
      if (tem.length < 4) {
        o.regen -= dt;
        if (o.regen <= 0) {
          targets.push(fragmento(o, [0, 1, 2, 3].find((i) => !tem.includes(i))));
          o.regen = espera;
          tone(1250);
        }
      } else o.regen = espera;
    } else if (o.tipo === 'boneco') {
      o.y += o.speed * dt * lento;
      o.x = W / 2 + Math.sin(clock * 0.6) * 150;
      // com menos da metade da vida, a cartola cai e ele fica bravo
      if (!o.semChapeu && boss.hp < boss.maxHp / 2) {
        o.semChapeu = true;
        o.chapeu = { x: o.x, y: o.y - 58, vx: 50, vy: -90, giro: 0 };
        popup(o.x, o.y - 80, 'Ele ficou bravo!', '#3d6f8a', true);
      }
      if (o.chapeu) {
        const c = o.chapeu;
        c.vy += 420 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.giro += 5 * dt;
        if (c.y > H + 30) o.chapeu = null;
      }
      if (o.carrega > 0) {
        if ((o.carrega -= dt) <= 0) {
          o.carrega = 0;
          jogarBola(o);
        }
      } else if ((o.tBola -= dt * bravo) <= 0 && o.y > 60) {
        o.carrega = 0.6;
        o.tBola = Math.max(1.4, 2.8 - o.ordem * 0.2);
      }
    } else if (o.tipo === 'coruja') {
      if (o.y0 < 92) o.y0 += 55 * dt;
      o.y0 += o.speed * dt * lento;
      o.x = W / 2 + Math.sin(clock * 0.7) * 150;
      o.y = o.y0 + Math.sin(clock * 1.4) * 20;
      // rajadas de vento (mais fortes e mais seguidas quando ela fica brava)
      passoVento(dt, (230 + o.ordem * 20) * bravo, Math.max(2.6, 4.6 - o.ordem * 0.3), 2.6 + o.ordem * 0.15, bravo);
    } else if (o.tipo === 'krampus') {
      if (o.baseY < 80) o.baseY += 50 * dt;
      o.x += o.vx * dt * lento * bravo;
      if ((o.x < 60 && o.vx < 0) || (o.x > W - 60 && o.vx > 0)) {
        o.vx = -o.vx;
        o.baseY += 14;
      }
      o.baseY += o.speed * dt * lento;
      o.y = o.baseY + Math.sin(clock * 2.4) * 10;
      // correntes: piscam, depois brilham e seguram a luz
      if (o.corrente > 0) {
        if ((o.corrente -= dt) <= 0) o.tCorrente = Math.max(3.5, 6.5 - o.ordem * 0.4);
      } else if (o.avisoCorrente > 0) {
        if ((o.avisoCorrente -= dt) <= 0) {
          o.corrente = 2 + o.ordem * 0.15;
          tone(200);
        }
      } else if ((o.tCorrente -= dt * bravo) <= 0) o.avisoCorrente = 0.8;
      // sacos de presentes roubados: se ninguém acertar, viram nuvenzinhas
      o.tSaco -= dt * bravo;
      if (o.tSaco <= 0 && o.y > 20) {
        o.tSaco = Math.max(1.8, 3.4 - o.ordem * 0.25);
        targets.push({
          kind: 'saco', dono: o, x: o.x - Math.sign(o.vx) * 26, y: o.y - 4, vx: -o.vx * 0.2, speed: 70,
          hp: 1, drift: Math.random() * 6.28, sway: 0.5
        });
        tone(330);
      }
    } else if (o.tipo === 'mae') {
      // pedaços: se afastam um pouco ao nascer e depois descem balançando
      o.cx = clamp(o.cx + o.vx * dt, 40, W - 40);
      o.vx *= Math.exp(-2.5 * dt);
      o.y += (o.speed * lento * bravo + o.vy) * dt;
      o.vy *= Math.exp(-3 * dt);
      o.x = clamp(o.cx + Math.sin(clock * (1 + 0.35 * o.geracao) + o.fase) * (24 + o.geracao * 14), 30, W - 30);
    } else {
      o.x += o.vx * dt * lento * bravo;
      if ((o.x < 50 && o.vx < 0) || (o.x > W - 50 && o.vx > 0)) {
        o.vx = -o.vx;
        o.baseY += 16;
      }
      o.baseY += o.speed * dt * lento;
      o.y = o.baseY + Math.sin(clock * 3) * 14;
      // o corpo segue o caminho da cabeça
      o.trilha.unshift([o.x, o.y]);
      if (o.trilha.length > 700) o.trilha.length = 700;
      const corpo = [];
      let acum = 0,
        prox = 17,
        [px, py] = [o.x, o.y];
      for (const [tx, ty] of o.trilha) {
        acum += Math.hypot(tx - px, ty - py);
        px = tx;
        py = ty;
        if (acum < prox) continue;
        corpo.push({ x: tx, y: ty, r: 14 - corpo.length * 0.8 });
        prox += 17;
        if (corpo.length >= o.segs) break;
      }
      o.corpo = corpo;
    }
  }
  // quanto de dano o disparo causa no alvo (0 = errou)
  function colide(o, s) {
    const perto = (x, y, r) => (s.x - x) ** 2 + (s.y - y) ** 2 <= r * r;
    if (o.kind === 'power') return perto(o.x, o.y, 20) ? 1 : 0;
    if (o.kind === 'gelo') return perto(o.x, o.y, 13) ? 1 : 0;
    if (o.kind === 'bola') return perto(o.x, o.y, 12) ? 1 : 0;
    if (o.kind === 'saco') return perto(o.x, o.y, 15) ? 1 : 0;
    if (fantasmaSumiu(o)) return 0;
    if (o.boss && o.tipo === 'redemoinho') return ((s.x - o.x) / 30) ** 2 + ((s.y - o.y) / 42) ** 2 <= 1 ? 1 : 0;
    if (o.boss && o.tipo === 'cristal') return perto(o.x, o.y, 26) ? 1 : 0;
    if (o.boss && o.tipo === 'boneco')
      return perto(o.x, o.y + 22, 28) || perto(o.x, o.y - 8, 21) || perto(o.x, o.y - 34, 16) ? 1 : 0;
    if (o.boss && o.tipo === 'coruja') return ((s.x - o.x) / 28) ** 2 + ((s.y - o.y - 1) / 31) ** 2 <= 1 ? 1 : 0;
    if (o.boss && o.tipo === 'krampus') {
      // com as correntes brilhando, a luz bate no círculo delas
      const [rx, ry, dy] = o.corrente > 0 ? [52, 42, 6] : [42, 32, 12];
      return ((s.x - o.x) / rx) ** 2 + ((s.y - o.y + dy) / ry) ** 2 <= 1 ? 1 : 0;
    }
    if (o.boss && o.tipo === 'dragao') {
      if (perto(o.x, o.y, 21)) return 2;
      return o.corpo.some((c) => perto(c.x, c.y, c.r + 2)) ? 1 : 0;
    }
    const k = o.scale || 1;
    return ((s.x - o.x) / (25 * k)) ** 2 + ((s.y - o.y + 4 * k) / (18 * k)) ** 2 <= 1 ? 1 : 0;
  }
  function quebrarGelo(o, dano = 1) {
    o.hp -= dano;
    o.hurt = 0.12;
    if (o.hp > 0) {
      burst(o, '#d8f1fa', 5, 40);
      tone(1100);
      return;
    }
    targets.splice(targets.indexOf(o), 1);
    burst(o, '#bfe6f5', 10, 80);
    score += 5 * mult();
    ganharMoedas(1);
    popup(o.x, o.y - 8, '+' + 5 * mult(), '#3d6f8a');
    tone(1300);
  }
  function burst(o, color, n = 10, v = 65) {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n;
      sparks.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.42, color });
    }
  }
  // dano num alvo qualquer. opts: semFaisca, forca (passa pelas correntes), tiro (luz do canhão: soma a pólvora)
  function atingir(o, dano = 1, opts = {}) {
    const i = targets.indexOf(o);
    if (i < 0) return;
    if (o.kind === 'power') {
      targets.splice(i, 1);
      return ativar(o);
    }
    if (o.kind === 'gelo') return quebrarGelo(o, dano);
    if (o.kind === 'bola') {
      targets.splice(i, 1);
      burst(o, '#ffffff', 8, 60);
      pontuar(10 * mult());
      ganharMoedas(1);
      tone(1250);
      return;
    }
    if (o.kind === 'saco') {
      targets.splice(i, 1);
      burst(o, '#f4c542', 12, 80);
      pontuar(40 * mult());
      popup(o.x, o.y - 12, 'Presentes salvos! +' + ganharMoedas(3), '#a8781c');
      tone(1050);
      return;
    }
    if (o.boss) return ferirChefe(dano, o, opts);
    if (o.hp > dano) {
      o.hp -= dano;
      o.kind = 'cracked';
      o.speed *= 1.15;
      burst(o, '#7d8996');
      tone(420);
      return;
    }
    targets.splice(i, 1);
    abater(o, opts.semFaisca);
  }
  function abater(o, semFaisca = false) {
    if (!isBoss()) hits++;
    streak++;
    const pts = pontuar((PONTOS[o.kind] || 20) * mult());
    popup(o.x, o.y - 6, '+' + fmt(pts), o.kind === 'gold' || o.kind === 'moedas' || power.dobro > 0 ? '#a8781c' : '#8e1f16');
    const m = ganharMoedas(MOEDAS[o.kind] || 1);
    if (o.kind === 'moedas') popup(o.x, o.y - 28, '+' + m + ' moedas!', '#a8781c', true);
    if (o.kind === 'green') {
      lives = Math.min(maxVidas(), lives + 1);
      popup(o.x, o.y - 26, '+1 vida', '#1f6b45');
    }
    // a gêmea se divide em duas nuvenzinhas
    if (o.kind === 'gemea')
      for (const vx of [-90, 90]) targets.push(nuvenzinha(o.x + Math.sign(vx) * 10, o.y, vx, o.speed * (wave < STORY ? 1 : 1.2)));
    carregar(CARGA_POR_NUVEM);
    const degrau = streak / passoCombo();
    if (streak > 0 && Number.isInteger(degrau) && degrau <= comboMax()) popup(W / 2, 90, 'Combo x' + mult() + '!', '#c0392b', true);
    burst(o, o.kind === 'moedas' ? '#f4c542' : '#aa7428');
    tone(580 + (hits % 10) * 46);
    if (up.faisca && !semFaisca) faiscas(o);
  }
  function ferirChefe(dano, alvo = boss, opts = {}) {
    if (!boss) return false;
    // correntes do Krampus: a luz bate e volta
    if (alvo.corrente > 0 && !opts.forca) {
      burst({ x: alvo.x, y: alvo.y - 6 }, '#e8664f', 6, 70);
      tone(200);
      if (Math.random() < 0.3) popup(alvo.x, alvo.y - 56, 'As correntes seguraram!', '#8e1f16');
      return false;
    }
    if (opts.tiro) dano += compras.polvora;
    if (alvo.peca) {
      boss.hp -= Math.min(dano, alvo.hpPeca);
      alvo.hpPeca -= dano;
      alvo.hurt = 0.12;
      if (alvo.hpPeca <= 0) dividir(alvo);
    } else {
      boss.hp -= dano;
      boss.hurt = 0.12;
    }
    pontuar(10 * dano * mult());
    carregar(dano / 70);
    if (boss.hp > 0) return false;
    const o = boss,
      ox = clamp(alvo.x, 140, W - 140),
      oy = clamp(alvo.y, 90, 260);
    removerChefe();
    const pts = pontuar(800 * mult());
    const m = ganharMoedas(25 + Math.round(o.ordem * 10));
    burst(alvo, '#f4c542', 24, 140);
    if (o.tipo === 'dragao') for (const c of o.corpo) burst(c, '#b3a8dc', 6, 70);
    popup(ox, oy, CHEFES[o.tipo].vitoria + ' +' + fmt(pts), '#8e1f16', true);
    popup(ox, oy + 26, '+' + m + ' moedas', '#a8781c', true);
    flash = 0.5;
    tone(990);
    hits = goal();
    return true;
  }
  // dano em todos os pedaços do chefão (cometa e Estrela de Belém passam pelas correntes)
  function danoNoChefe(dano) {
    if (!boss) return;
    const alvos = boss.tipo === 'mae' ? targets.filter((t) => t.peca && t.geracao === Math.min(...targets.filter((p) => p.peca).map((p) => p.geracao))) : [boss];
    for (const t of alvos) if (boss) ferirChefe(Math.max(1, Math.round(dano / alvos.length)), t, { forca: true });
  }
  function ativar(o) {
    const p = POWERS[o.power];
    burst(o, p.cor, 14, 90);
    popup(o.x, o.y - 10, p.nome, '#2f3b4a', true);
    tone(990);
    $('#gameStatus').textContent = p.nome + '!';
    if (o.power === 'anjo') shield = Math.min(2, shield + 1);
    else if (o.power === 'bolsa') popup(o.x, o.y + 14, '+' + ganharMoedas(15) + ' moedas', '#a8781c', true);
    else if (o.power === 'cometa') {
      flash = 0.6;
      for (const t of [...targets]) {
        if (t.kind === 'power' || t.boss || !targets.includes(t)) continue;
        if (t.preso) {
          targets.splice(targets.indexOf(t), 1);
          burst(t, '#bfe6f5', 10, 80);
        } else atingir(t, 9, { semFaisca: true });
      }
      danoNoChefe(4);
    } else {
      power[o.power] = p.tempo * (1 + 0.4 * up.presentes);
      if (o.power === 'raio') {
        raioTick = 0;
        $('#gameStatus').textContent = 'Raio de luz! Segure para varrer o céu.';
      }
    }
  }
  // Estrela de Belém: raios da estrela do céu limpam as nuvens e o tempo para um pouquinho
  function usarEstrela() {
    if (phase !== 'playing' || carga < 1 || banner) return;
    carga = 0;
    flash = 0.8;
    parado = 2.5;
    tone(1320);
    popup(W / 2, 128, 'Estrela de Belém!', '#a8781c', true);
    for (const t of [...targets]) {
      if (t.boss || t.preso || !targets.includes(t)) continue;
      raios.push({ x1: 375, y1: 53, x2: t.x, y2: t.y, life: 0.8 });
      atingir(t, 9, { semFaisca: true });
    }
    if (boss) {
      const alvo = boss.tipo === 'mae' ? targets.find((t) => t.peca) : boss;
      if (alvo) raios.push({ x1: 375, y1: 53, x2: alvo.x, y2: alvo.y, life: 0.8 });
      danoNoChefe(8 + Math.round(boss.ordem * 2));
    }
    hud();
    if (phase === 'playing' && hits >= goal()) etapaCompleta();
  }
  // raio de luz: enquanto segura, um feixe varre tudo o que estiver na linha
  function passoRaio(dt, atirando) {
    feixe = null;
    if (power.raio <= 0 || gelado > 0 || !atirando) return false;
    const dx = Math.sin(angle),
      dy = -Math.cos(angle),
      x1 = base.x + dx * 34,
      y1 = base.y + dy * 34;
    const len = Math.min(dx > 0 ? (W - x1) / dx : dx < 0 ? -x1 / dx : 1e9, -y1 / dy, 700);
    feixe = { x1, y1, x2: x1 + dx * len, y2: y1 + dy * len };
    if ((raioTick -= dt) > 0) return false;
    raioTick = 0.12;
    tone(1500);
    for (const o of [...targets]) {
      if (!targets.includes(o)) continue;
      const ox = o.x - x1,
        oy = o.y - y1;
      if (Math.abs(ox * dy - oy * dx) > 75) continue;
      let toca = false;
      for (let t = 0; t <= len && !toca; t += 8) toca = colide(o, { x: x1 + dx * t, y: y1 + dy * t }) > 0;
      if (!toca) continue;
      // nos chefões o raio pesa menos
      if (o.boss && (o.tickRaio = (o.tickRaio || 0) + 1) % 3) continue;
      atingir(o, 1);
    }
    hud();
    if (hits >= goal()) {
      etapaCompleta();
      return true;
    }
    return false;
  }
  // sino de Belém: empurra as nuvens para cima e derrete as bolas de neve
  function tocarSino() {
    ondas.push({ r: 24, life: 1 });
    popup(base.x, base.y - 96, 'Dlim-dlom!', '#a8781c', true);
    tone(660);
    for (const o of [...targets]) {
      if (!targets.includes(o)) continue;
      if (o.kind === 'bola') atingir(o);
      else if (!o.boss && !o.preso && o.kind !== 'power') o.y = Math.max(-12, o.y - 55);
    }
  }
  // pomba da paz: cruza o céu e espanta as nuvens do caminho
  function soltarPomba() {
    const daEsquerda = Math.random() < 0.5;
    pombas.push({ x: daEsquerda ? -30 : W + 30, y: 110 + Math.random() * 140, vx: daEsquerda ? 230 : -230, feitos: [] });
    tone(1400);
  }
  function passoPombas(dt) {
    for (const p of pombas) {
      p.x += p.vx * dt;
      p.y += Math.sin(clock * 3 + p.x * 0.01) * 20 * dt;
      for (const o of [...targets]) {
        if (!targets.includes(o) || p.feitos.includes(o) || o.kind === 'power') continue;
        if (!colide(o, p) && (o.x - p.x) ** 2 + (o.y - p.y) ** 2 > 26 * 26) continue;
        p.feitos.push(o);
        atingir(o, o.boss ? 2 : 1, { semFaisca: true });
        if (!boss && hits >= goal()) return true;
        if (phase !== 'playing') return true;
      }
    }
    pombas = pombas.filter((p) => p.x > -60 && p.x < W + 60);
    return false;
  }
  function perder(n) {
    for (let k = 0; k < n; k++) {
      if (shield > 0) {
        shield--;
        popup(base.x, base.y - 70, 'O anjo protegeu!', '#a8781c', true);
      } else lives = Math.max(0, lives - 1);
    }
    // o combo não zera: cai só pela metade
    streak = Math.floor(streak / 2);
    hud();
  }
  // sem vidas: o terço da vovó dá mais uma chance; senão, acaba a partida
  function semVidas() {
    if (lives > 0) return false;
    if (!terco) {
      finish();
      return true;
    }
    terco = false;
    lives = 2;
    flash = 0.9;
    for (const t of targets) if (!t.boss && !t.preso && t.kind !== 'power' && t.y > 150) t.y = 30 + Math.random() * 60;
    popup(W / 2, 140, 'O terço da vovó: mais uma chance!', '#6b4a8a', true);
    $('#gameStatus').textContent = 'O terço da vovó deu mais uma chance: você voltou com 2 vidas!';
    tone(880);
    hud();
    return false;
  }
  function step(dt) {
    clock += dt;
    cooldown = Math.max(0, cooldown - dt);
    flash = Math.max(0, flash - dt * 1.5);
    parado = Math.max(0, parado - dt);
    for (const k in power) power[k] = Math.max(0, power[k] - dt);
    if (banner && (banner.t -= dt) <= 0) banner = null;
    if (gelado > 0 && (gelado -= dt) <= 0) {
      gelado = 0;
      $('#gameStatus').textContent = statusEtapa();
    }
    aim = clamp(aim + (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * 2 * dt, -1.37, 1.37);
    angle += (aim - angle) * (1 - Math.exp(-22 * dt));
    const atirando = pointer !== null || keys.has(' ');
    if (atirando) shoot();
    if (passoRaio(dt, atirando)) return;
    if (up.estrela) passoAjudante(dt);
    if (up.anjos) {
      const periodo = up.anjos === 1 ? 30 : 20;
      anjoT = Math.min(periodo, anjoT + dt);
      if (anjoT >= periodo && shield < 2) {
        anjoT = 0;
        shield++;
        popup(base.x, base.y - 84, 'Um anjo chegou!', '#a8781c', true);
        tone(990);
      }
    }
    if (up.sino && !banner && (sinoT += dt) >= (up.sino === 1 ? 18 : 12)) {
      sinoT = 0;
      tocarSino();
    }
    if (up.pomba && !banner && (pombaT += dt) >= (up.pomba === 1 ? 10 : 6)) {
      pombaT = 0;
      soltarPomba();
    }
    if (lives === 1 && !avisouEsperanca) {
      avisouEsperanca = true;
      popup(W / 2, 112, 'Esperança! As nuvens ficam mais lentas', '#1f6b45', true);
    } else if (lives > 1) avisouEsperanca = false;
    for (const r of raios) r.life -= dt;
    raios = raios.filter((r) => r.life > 0);
    for (const w of ondas) {
      w.r += 380 * dt;
      w.life -= dt * 1.3;
    }
    ondas = ondas.filter((w) => w.life > 0);
    // na noite de ventania o vento vem sozinho (com chefão, quem manda é a coruja)
    if (noite === 'ventania' && !boss && !banner) passoVento(dt, 200, 4, 2.6);
    if (!banner && parado <= 0) {
      spawn -= dt;
      if (spawn <= 0) {
        newCloud();
        spawn = Math.max(0.62, 1.3 - nivel() * 0.1) * (0.8 + Math.random() * 0.4) * (boss ? 1.8 : 1);
      }
    }
    const lento = fatorQueda();
    if (parado <= 0) {
      for (const o of targets) {
        if (o.preso) continue;
        if (o.boss) {
          moverChefe(o, dt, lento);
          continue;
        }
        if (o.kind === 'bola') {
          o.x += o.vx * dt * lento;
          o.y += o.vy * dt * lento;
          continue;
        }
        if (o.kind === 'moedas' && !o.foge && (o.vida -= dt) <= 0) o.foge = true;
        o.y += o.foge ? -110 * dt : o.speed * dt * (o.kind === 'power' ? 1 : lento);
        if (o.vx) {
          o.x += o.vx * dt;
          o.vx *= Math.exp(-2.2 * dt);
        }
        const balanco = Math.sin(clock * 1.7 * o.sway + o.drift) * dt * (14 + nivel() * 6) * (o.zig || 1) * lento;
        o.x = clamp(o.x + balanco + vento * 0.05 * dt, 28, W - 28);
      }
    }
    // gelos do cristal giram em volta dele
    for (const o of targets) {
      if (!o.preso) continue;
      const a = o.dono.giro + (o.idx * Math.PI) / 2;
      o.x = o.dono.x + Math.cos(a) * 54;
      o.y = o.dono.y + Math.sin(a) * 48;
      o.hurt = Math.max(0, o.hurt - dt);
    }
    // bola de neve no canhão, saco que estoura e nuvem de moedas que foge
    for (let i = targets.length - 1; i >= 0; i--) {
      const o = targets[i];
      if (o.kind === 'bola' && o.y > base.y - 42 && Math.abs(o.x - base.x) < 30) {
        targets.splice(i, 1);
        congelar(o);
      } else if (o.kind === 'saco' && o.y > 212) {
        targets.splice(i, 1);
        estourarSaco(o);
      } else if (o.foge && o.y < -30) {
        targets.splice(i, 1);
        popup(clamp(o.x, 100, W - 100), 30, 'A nuvem de moedas fugiu!', '#7a5520');
      }
    }
    if (pombas.length && passoPombas(dt)) return phase === 'playing' && hits >= goal() ? etapaCompleta() : undefined;
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      if ((up.procura || canhao === 'anjo') && !s.ajuda) curvar(s, dt);
      if (vento) s.vx += vento * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      // luz que quica: bate nas bordas do céu e volta
      if (s.quica > 0) {
        const lado = (s.x < 0 && s.vx < 0) || (s.x > W && s.vx > 0);
        if (lado || (s.y < 0 && s.vy < 0)) {
          if (lado) s.vx = -s.vx;
          else s.vy = -s.vy;
          s.quica--;
          burst(s, '#9fd3ea', 5, 40);
          tone(900);
        }
      }
      let dano = 0;
      const index = targets.findIndex((o) => {
        if (s.feitos && s.feitos.includes(o)) return false;
        dano = colide(o, s);
        // luz gigante: acerta também o que passa perto dela
        if (!dano && s.gig) for (const [ox, oy] of PERTO_GIGANTE) if ((dano = colide(o, { x: s.x + ox, y: s.y + oy }))) break;
        return dano > 0;
      });
      if (index < 0) {
        if (s.y < -10 || s.y > H + 10 || s.x < -10 || s.x > W + 10) shots.splice(i, 1);
        continue;
      }
      const o = targets[index];
      // luz que atravessa: segue voando depois de acertar
      if (s.fura > 0) {
        s.fura--;
        (s.feitos ||= []).push(o);
      } else shots.splice(i, 1);
      const cabeca = dano > 1;
      if (s.forte) dano *= 2;
      if (o.boss) {
        const preso = o.corrente > 0;
        burst({ x: s.x, y: s.y }, preso ? '#e8664f' : dano > 1 ? '#f4c542' : '#c9d1da', dano > 1 ? 10 : 6, dano > 1 ? 80 : 50);
        if (!preso) tone(dano > 1 ? 520 : 360);
        if (!preso && cabeca && Math.random() < 0.35) popup(s.x, s.y - 12, 'Na cabeça!', '#a8781c');
        else if (!preso && s.forte && Math.random() < 0.3) popup(s.x, s.y - 12, 'Luz abençoada!', '#a8781c');
        atingir(o, dano, { tiro: !s.ajuda });
      } else atingir(o, dano);
      if (canhao === 'fogos' && !s.ajuda && phase === 'playing') explodir(s.x, s.y, o);
      hud();
      if (phase !== 'playing') return;
      if (hits >= goal()) return etapaCompleta();
    }
    for (let i = targets.length - 1; i >= 0; i--) {
      const o = targets[i];
      if (o.preso || o.y < skyline - (o.boss ? 18 : 0)) continue;
      targets.splice(i, 1);
      if (o.kind === 'power') continue;
      burst(o, o.kind === 'bola' ? '#ffffff' : '#8f4438');
      if (o.kind === 'bola' || o.kind === 'saco') continue;
      // pedaço da nuvem-mãe nos telhados: perde uma vida
      if (o.peca) {
        boss.hp -= restoPeca(o);
        perder(1);
        if (semVidas()) return;
        popup(clamp(o.x, 100, W - 100), 280, 'Um pedaço passou!', '#2c3540');
        if (!targets.some((t) => t.peca)) {
          removerChefe();
          popup(W / 2, 120, CHEFES.mae.passou, '#2c3540', true);
          hits = goal();
          return etapaCompleta();
        }
        continue;
      }
      if (o.boss) {
        removerChefe();
        perder(2);
        if (semVidas()) return;
        popup(W / 2, 120, CHEFES[o.tipo].passou, '#2c3540', true);
        hits = goal();
        return etapaCompleta();
      }
      // lanterna dos pastores: segura a nuvem antes do telhado
      if (lanternas > 0) {
        lanternas--;
        const [lx, ly] = LANTERNAS[lanternas];
        raios.push({ x1: lx, y1: ly - 8, x2: o.x, y2: o.y, life: 0.5 });
        burst(o, '#f4c542', 12, 90);
        popup(clamp(o.x, 120, W - 120), o.y - 14, 'Os pastores seguraram!', '#a8781c', true);
        tone(760);
        continue;
      }
      perder(1);
      if (semVidas()) return;
    }
    for (const p of sparks) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    sparks = sparks.filter((p) => p.life > 0);
    for (const p of popups) {
      p.y -= 32 * dt;
      p.life -= dt;
    }
    popups = popups.filter((p) => p.life > 0);
  }
  function frame(t) {
    if (phase !== 'playing') return;
    let dt = Math.min(0.06, (t - last) / 1000);
    last = t;
    while (dt > 0 && phase === 'playing') {
      const part = Math.min(dt, 1 / 90);
      step(part);
      dt -= part;
    }
    paint();
    if (phase === 'playing') frameId = requestAnimationFrame(frame);
  }
  function statusEtapa() {
    if (isBoss()) return CHEFES[chefeDaEtapa()].status;
    if (wave === MIRA_DESDE) return 'Nova ajuda: a mira dos magos mostra para onde a luz vai. Ilumine ' + goal() + ' nuvens.';
    if (wave === 1) return 'Cada nuvem dá moedas para a carroça do Seu Bartô. Ilumine ' + goal() + ' nuvens.';
    if (wave === 4) return 'A nuvem gêmea (lilás) se divide em duas: ilumine as duas! São ' + goal() + ' nuvens.';
    if (wave === FANTASMA_DESDE) return 'A nuvem fantasma some e aparece: acerte quando ela estiver visível. Ilumine ' + goal() + ' nuvens.';
    if (wave < STORY) return 'Ilumine ' + goal() + ' nuvens para abrir a pergunta ' + (wave + 1) + '.';
    if (wave === STORY) return 'Noite sem fim: a lanterna dos pastores segura uma nuvem por etapa. Ilumine ' + goal() + ' nuvens!';
    if (wave === 14) return 'Mais uma lanterna acesa: agora são duas por etapa. Ilumine ' + goal() + ' nuvens!';
    if (noite) return NOITES[noite].nome + ': ' + NOITES[noite].sub.toLowerCase() + ' Ilumine ' + goal() + ' nuvens.';
    return 'Noite sem fim: ilumine ' + goal() + ' nuvens. Até onde você chega?';
  }
  function play() {
    setPhase('playing');
    last = performance.now();
    $('#begin').textContent = 'Pausar';
    $('#begin').hidden = false;
    $('#encerrar').hidden = true;
    $('#gameStatus').textContent = statusEtapa();
    canvas.focus({ preventScroll: true });
    frameId = requestAnimationFrame(frame);
  }
  function pause() {
    if (phase !== 'playing') return;
    setPhase('paused');
    $('#begin').textContent = 'Continuar';
    $('#encerrar').hidden = false;
    $('#gameStatus').textContent = 'Partida pausada.';
    paint();
  }
  const NOVIDADES = {
    1: ['Moedas!', 'Junte moedas: a carroça do Seu Bartô vem aí'],
    [MIRA_DESDE]: ['Nova ajuda!', 'Mira dos magos: veja para onde a luz vai'],
    4: ['Nuvem nova!', 'A gêmea se divide em duas: ilumine as duas'],
    [FANTASMA_DESDE]: ['Nuvem fantasma!', 'Ela some e aparece: acerte quando aparecer']
  };
  function nextWave() {
    targets = [];
    shots = [];
    sparks = [];
    popups = [];
    boss = null;
    raios = [];
    pombas = [];
    ondas = [];
    feixe = null;
    hits = 0;
    spawn = 1.1;
    cooldown = 0;
    parado = 0;
    gelado = 0;
    vento = 0;
    ventoAviso = 0;
    ventoT = 3;
    lanternas = lanternasMax();
    // o que foi comprado na carroça para esta etapa
    luaEtapa = !!naProxima.lua;
    if (naProxima.tripla) power.tripla = Math.max(power.tripla, 12);
    if (naProxima.combo) streak = Math.max(streak, passoCombo() * 2);
    if (naProxima.dobro) power.dobro = Math.max(power.dobro, 18);
    naProxima = {};
    noite = wave > STORY && !isBoss() && wave !== 14 && !NOVIDADES[wave] && Math.random() < 0.45 ? sorteia(Object.keys(NOITES)) : null;
    if (NOVIDADES[wave]) {
      banner = { text: NOVIDADES[wave][0], sub: NOVIDADES[wave][1], t: 2.2, total: 2.2 };
      spawn = 2.3;
    } else if (wave >= STORY) {
      const titulo =
        wave === STORY ? 'Noite sem fim!' : isBoss() ? CHEFES[chefeDaEtapa()].nome + '!' : noite ? NOITES[noite].nome + '!' : 'Etapa ' + (wave + 1);
      const sub =
        wave === STORY
          ? 'Uma lanterna dos pastores guarda a vila'
          : wave === 14
            ? 'Mais uma lanterna acesa!'
            : isBoss()
              ? CHEFES[chefeDaEtapa()].dica
              : noite
                ? NOITES[noite].sub
                : '';
      const t = isBoss() || noite ? 2.5 : 1.8;
      banner = { text: titulo, sub, t, total: t };
      spawn = 1.9;
    }
    if (isBoss()) spawnBoss();
    else newCloud(true);
    if (bonusEtapa) {
      popup(W / 2, 262, 'Bônus da etapa +' + fmt(bonusEtapa), '#1f6b45', true);
      bonusEtapa = 0;
    }
    hud();
    // se já estamos dentro do laço do jogo, só segue; senão, começa a jogar
    if (phase === 'playing') $('#gameStatus').textContent = statusEtapa();
    else play();
  }
  function proximoBonus() {
    if (!bonusFila.length) bonusFila = [...bonus].sort(() => Math.random() - 0.5);
    const [q, opts, correct] = bonusFila.pop();
    const ordem = opts.map((o, i) => [o, i]).sort(() => Math.random() - 0.5);
    return [q, ordem.map(([o]) => o), ordem.findIndex(([, i]) => i === correct)];
  }
  // bônus por terminar a etapa: cresce com a etapa e com as vidas que sobraram
  const valorBonusEtapa = () => 40 * (wave + 1) + 25 * lives;
  function etapaCompleta() {
    bonusEtapa = valorBonusEtapa();
    score += bonusEtapa;
    hud();
    if (wave < STORY) return showQuiz(questions[wave], 'story');
    if (temBonus()) return showQuiz(proximoBonus(), 'bonus');
    avancar();
  }
  // o que vem depois da etapa: bênção, carroça do Seu Bartô ou a próxima etapa
  const vaiTerLoja = () => temLoja(wave) && podeComprarAlgo();
  function avancar() {
    $('#quiz').hidden = true;
    if (ganhaBencao(wave)) return showBencao();
    if (vaiTerLoja()) return showLoja();
    proxima();
  }
  function proxima() {
    $('#loja').hidden = true;
    $('#bencao').hidden = true;
    canvas.hidden = false;
    wave++;
    nextWave();
  }

  // ------------------------------------------------ carroça do Seu Bartô
  const CONSUMIVEIS = ['chocolate', 'aureola', 'estrelinhas', 'lua', 'biscoito', 'fogos', 'medalha'];
  // os consumíveis ficam um pouco mais caros com o passar das etapas
  const precoDe = (k) => LOJA[k].preco(compras.vezes[k] || 0) + (CONSUMIVEIS.includes(k) ? Math.floor(wave / 4) * 2 : 0);
  const podeComprarAlgo = () => Object.keys(LOJA).some((k) => LOJA[k].pode() && moedas >= precoDe(k));
  function showLoja(manter = false) {
    setPhase('loja');
    canvas.hidden = true;
    $('#begin').hidden = true;
    $('#quiz').hidden = true;
    $('#bencao').hidden = true;
    $('#loja').hidden = false;
    if (!manter) {
      const disp = Object.keys(LOJA)
        .filter((k) => k !== 'oficina' && LOJA[k].pode())
        .sort(() => Math.random() - 0.5);
      // chocolate quente sempre aparece quando falta vida
      if (lives <= 2 && disp.includes('chocolate')) disp.unshift(...disp.splice(disp.indexOf('chocolate'), 1));
      // a oficina (trocar de canhão) fica sempre por último
      ofertas = [...disp.slice(0, OFERTAS_POR_VISITA - 1), 'oficina'].map((k) => ({ k, comprado: false }));
    }
    hud();
    desenharLoja();
    $('#gameStatus').textContent = 'Toque no que quiser comprar. Depois é só seguir viagem.';
    $('#lojaTitulo').focus({ preventScroll: true });
    tone(740);
  }
  function desenharLoja(foco = -1) {
    $('#lojaMoedas').textContent = fmt(moedas);
    $('#lojaItens').replaceChildren(
      ...ofertas.map((of, idx) => {
        const it = LOJA[of.k],
          preco = precoDe(of.k),
          serve = it.pode();
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'loja-card' + (of.comprado ? ' comprado' : '');
        btn.style.setProperty('--c', it.cor);
        btn.disabled = of.comprado || !serve || moedas < preco;
        const icone = document.createElement('i');
        icone.setAttribute('aria-hidden', 'true');
        icone.textContent = it.icone;
        const nome = document.createElement('b');
        nome.textContent = it.nome;
        const desc = document.createElement('span');
        desc.textContent = it.desc();
        const etiqueta = document.createElement('em');
        etiqueta.textContent = of.comprado ? 'Comprado ✓' : !serve ? 'Não precisa' : preco + ' moedas';
        if (!of.comprado && serve && moedas < preco) etiqueta.className = 'falta';
        btn.append(icone, nome, desc, etiqueta);
        btn.onclick = () => comprar(of, idx);
        return btn;
      })
    );
    const botoes = [...$('#lojaItens').children];
    if (foco >= 0) (botoes.slice(foco).find((b) => !b.disabled) || $('#lojaSair')).focus({ preventScroll: true });
  }
  function comprar(of, idx) {
    if (phase !== 'loja' || of.comprado) return;
    const it = LOJA[of.k],
      preco = precoDe(of.k);
    if (!it.pode() || moedas < preco) return;
    moedas -= preco;
    compras.vezes[of.k] = (compras.vezes[of.k] || 0) + 1;
    of.comprado = true;
    it.comprar();
    tone(990);
    hud();
    if (of.k === 'pergaminho') return showBencao('loja');
    if (of.k === 'oficina') return showCanhoes('loja');
    desenharLoja(idx);
    $('#gameStatus').textContent = it.nome + ': comprado! Ainda tem ' + fmt(moedas) + ' moedas.';
  }
  $('#lojaSair').onclick = () => {
    if (phase !== 'loja') return;
    proxima();
  };

  // ------------------------------------------------------ escolha do canhão
  // antes de cada partida e na oficina do Seu Bartô (volta = 'loja')
  function showCanhoes(volta = null) {
    voltaDoCanhao = volta;
    setPhase('canhoes');
    canvas.hidden = true;
    $('#begin').hidden = true;
    $('#encerrar').hidden = true;
    $('#quiz').hidden = true;
    $('#bencao').hidden = true;
    $('#loja').hidden = true;
    $('#fimJogo').hidden = true;
    $('#canhoes').hidden = false;
    $('#canhoesTitulo').textContent = volta === 'loja' ? 'Oficina: escolha o canhão novo' : 'Escolha seu canhão';
    $('#gameStatus').textContent = volta === 'loja' ? 'Toque no canhão que quer usar daqui em diante.' : 'Cada canhão dispara de um jeito. Toque num deles para começar!';
    $('#canhoesOpcoes').replaceChildren(
      ...Object.keys(CANHOES).map((k) => {
        const c = CANHOES[k],
          atual = k === canhao;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'canhao-card' + (atual ? ' atual' : '');
        btn.style.setProperty('--c', c.aro);
        btn.disabled = volta === 'loja' && atual;
        const tela = document.createElement('canvas');
        tela.width = tela.height = 96;
        tela.setAttribute('aria-hidden', 'true');
        const g = tela.getContext('2d');
        g.scale(96 / 64, 96 / 64);
        desenharCanhao(g, k, 32, 47, -0.18);
        const nome = document.createElement('b');
        nome.textContent = c.nome;
        if (atual) {
          const tag = document.createElement('small');
          tag.textContent = volta === 'loja' ? 'em uso' : 'último';
          nome.append(' ', tag);
        }
        const desc = document.createElement('span');
        desc.textContent = c.desc;
        btn.append(tela, nome, desc);
        btn.onclick = () => escolherCanhao(k);
        return btn;
      })
    );
    $('#canhoesTitulo').focus({ preventScroll: true });
    tone(820);
  }
  function escolherCanhao(k) {
    if (phase !== 'canhoes') return;
    canhao = k;
    guardar(CANHAO_KEY, k);
    $('#canhoes').hidden = true;
    if (voltaDoCanhao === 'loja') {
      voltaDoCanhao = null;
      if (k === 'anjo') shield = Math.max(shield, 1);
      showLoja(true);
      $('#gameStatus').textContent = CANHOES[k].nome + ' pronto! Quer mais alguma coisa da carroça?';
      return;
    }
    start();
    popup(W / 2, 262, CANHOES[k].nome + '!', '#1f6b45', true);
  }

  // ------------------------------------------------------------ bênçãos
  function showBencao(volta = null) {
    voltaDaBencao = volta;
    setPhase('bencao');
    canvas.hidden = true;
    $('#begin').hidden = true;
    $('#loja').hidden = true;
    $('#bencao').hidden = false;
    $('#bencaoTitulo').textContent = volta === 'loja' ? 'Pergaminho: escolha uma bênção' : 'Escolha uma bênção';
    $('#gameStatus').textContent = 'Toque numa bênção. Ela vale até o fim da partida.';
    const livres = Object.keys(BENCAOS)
      .filter((k) => up[k] < BENCAOS[k].max)
      .sort(() => Math.random() - 0.5);
    // a estrela ajudante sempre aparece na primeira escolha
    if (!up.estrela && Object.values(up).every((n) => !n)) livres.unshift(...livres.splice(livres.indexOf('estrela'), 1));
    const opcoes = livres.slice(0, 3);
    if (opcoes.length < 3) opcoes.push('nicolau');
    hud();
    $('#bencaoOpcoes').replaceChildren(
      ...opcoes.map((k) => {
        const b = BENCAOS[k] || NICOLAU,
          nivel = (up[k] || 0) + 1;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bencao-card';
        btn.style.setProperty('--c', b.cor);
        const icone = document.createElement('i');
        icone.setAttribute('aria-hidden', 'true');
        icone.textContent = b.icone;
        const nome = document.createElement('b');
        nome.textContent = b.nome;
        if (b.max > 1) {
          const tag = document.createElement('small');
          tag.textContent = nivel > 1 ? 'nível ' + nivel : 'nova';
          nome.append(' ', tag);
        }
        const desc = document.createElement('span');
        desc.textContent = b.desc(nivel);
        btn.append(icone, nome, desc);
        btn.onclick = () => escolherBencao(k);
        return btn;
      })
    );
    $('#bencaoTitulo').focus({ preventScroll: true });
    tone(880);
  }
  function escolherBencao(k) {
    if (phase !== 'bencao') return;
    const b = BENCAOS[k] || NICOLAU;
    if (k === 'nicolau') {
      lives = Math.min(maxVidas(), lives + 1);
      score += 400;
      moedas += 20;
    } else up[k]++;
    if (k === 'coracao') lives = Math.min(maxVidas(), lives + 1);
    if (k === 'anjos') {
      shield = Math.min(2, shield + 1);
      anjoT = 0;
    }
    if (k === 'estrela') ajudante.t = 1.2;
    if (k === 'sino') sinoT = 0;
    // a primeira pomba vem logo
    if (k === 'pomba') pombaT = (up.pomba === 1 ? 10 : 6) - 2;
    $('#bencao').hidden = true;
    hud();
    if (voltaDaBencao === 'loja') {
      voltaDaBencao = null;
      showLoja(true);
      $('#gameStatus').textContent = b.nome + '! Quer mais alguma coisa da carroça?';
      return;
    }
    proxima();
    popup(W / 2, 262, b.nome + '!', '#1f6b45', true);
    tone(990);
  }
  function showQuiz(pergunta, tipo) {
    quizTipo = tipo;
    setPhase('quiz');
    canvas.hidden = true;
    $('#begin').hidden = true;
    $('#quiz').hidden = false;
    $('#gameStatus').textContent = '';
    $('#answerFeedback').textContent = '';
    $('#continueWave').hidden = true;
    $('#questionNumber').textContent =
      tipo === 'bonus' ? 'Pergunta bônus · vale +250, uma vida e moedas' : 'Pergunta ' + (wave + 1) + ' de ' + STORY;
    const [q, opts, correct] = pergunta;
    $('#question').textContent = q;
    $('#answers').replaceChildren();
    opts.forEach((option, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option;
      button.onclick = () => {
        if (phase !== 'quiz') return;
        setPhase('answered');
        const right = index === correct;
        let texto;
        if (tipo === 'story') {
          answers.push(right);
          if (right) score += 100;
          else lives = Math.max(1, lives - 1);
          texto = right ? 'Acertou! +100 pontos.' : 'A resposta é ' + opts[correct] + '. Você perdeu uma vida.';
        } else {
          if (right) {
            score += 250;
            lives = Math.min(maxVidas(), lives + 1);
            moedas += 10;
          }
          texto = right ? 'Acertou! +250 pontos, +1 vida e +10 moedas.' : 'Quase! A resposta é ' + opts[correct] + '.';
        }
        if (bonusEtapa) {
          texto += ' Bônus da etapa: +' + fmt(bonusEtapa) + '.';
          bonusEtapa = 0;
        }
        tone(right ? 880 : 330);
        hud();
        for (const [i, b] of [...$('#answers').children].entries()) {
          b.disabled = true;
          if (i === correct) b.classList.add('correct');
          else if (i === index) b.classList.add('missed');
        }
        $('#answerFeedback').textContent = texto;
        $('#continueWave').hidden = false;
        $('#continueWave').textContent = ganhaBencao(wave)
          ? 'Escolher uma bênção →'
          : vaiTerLoja()
            ? 'Ir à carroça do Seu Bartô →'
            : tipo === 'story' && wave === STORY - 1
              ? 'Continuar: a noite não acaba! →'
              : 'Próxima etapa →';
        $('#continueWave').focus({ preventScroll: true });
      };
      $('#answers').append(button);
    });
    $('#question').focus({ preventScroll: true });
  }
  $('#continueWave').onclick = () => {
    if (phase !== 'answered') return;
    avancar();
  };

  // ------------------------------------------------- mensagem do livro e fim
  function letter(result) {
    const count = result.filter(Boolean).length;
    let message =
      'Ao ver a estrela no presépio, lembre-se dos magos que se puseram a caminho. Que o Menino Jesus abençoe seus primeiros passos e sua família neste Natal.';
    if (result.length) {
      const missed = result.indexOf(false);
      const theme = missed >= 0 ? missed : result.length - 1;
      message = questions[theme][3] + ' Que o Menino Jesus abençoe você e sua família!';
    }
    $('#christmasLetter').textContent = message;
    $('#letterScore').textContent = result.length
      ? 'Você acertou ' + count + ' de ' + result.length + ' ' +
        (result.length === 1 ? 'pergunta respondida.' : 'perguntas respondidas.')
      : 'Sua caminhada está começando.';
    $('#letterScore').hidden = false;
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(letterKey));
    if (Array.isArray(saved) && saved.length <= questions.length && saved.every((v) => typeof v === 'boolean'))
      letter(saved);
  } catch {}
  function finish() {
    setPhase('ended');
    targets = [];
    shots = [];
    sparks = [];
    banner = null;
    boss = null;
    paint();
    letter(answers);
    try {
      sessionStorage.setItem(letterKey, JSON.stringify(answers));
    } catch {}
    const anterior = Number(ler(RECORDE)) || 0;
    const recorde = score > anterior;
    if (recorde) guardar(RECORDE, String(score));
    $('#fimTitulo').textContent = recorde && score > 0 ? 'Novo recorde!' : encerrou ? 'Partida encerrada' : 'Fim da aventura!';
    $('#fimResumo').textContent =
      'Você chegou à etapa ' + (wave + 1) + ' e fez ' + fmt(score) + ' pontos.' +
      (recorde || !anterior ? '' : ' Seu recorde: ' + fmt(anterior) + '.');
    $('#fimJogo').hidden = false;
    canvas.hidden = true;
    $('#quiz').hidden = true;
    $('#bencao').hidden = true;
    $('#loja').hidden = true;
    $('#canhoes').hidden = true;
    $('#waveProgress').hidden = true;
    $('#begin').hidden = true;
    $('#encerrar').hidden = true;
    $('#backToScore').hidden = false;
    $('#saveform').hidden = !ticket || score <= 0;
    $('#gameStatus').textContent = '';
    if (!$('#playername').value) $('#playername').value = ler('natal-nome') || '';
    $('#cartinhaBtn').focus({ preventScroll: true });
  }
  async function start() {
    const current = ++session;
    ticket = null;
    encerrou = false;
    wave = 0;
    score = 0;
    lives = 3;
    streak = 0;
    shield = 0;
    power = semPoderes();
    up = semBencaos();
    anjoT = 0;
    moedas = 0;
    compras = semCompras();
    naProxima = {};
    terco = false;
    carga = 0;
    avisouEstrela = false;
    ofertas = [];
    voltaDaBencao = null;
    sinoT = 0;
    pombaT = 0;
    noite = null;
    luaEtapa = false;
    ajudante.t = 1;
    avisouEsperanca = false;
    answers = [];
    clock = 0;
    angle = aim = 0;
    bonusEtapa = 0;
    voltaDoCanhao = null;
    // canhão do anjo: já começa com um anjo da guarda
    if (canhao === 'anjo') shield = 1;
    $('#fimJogo').hidden = true;
    $('#quiz').hidden = true;
    $('#bencao').hidden = true;
    $('#loja').hidden = true;
    $('#canhoes').hidden = true;
    $('#waveProgress').hidden = false;
    canvas.hidden = false;
    $('#backToScore').hidden = true;
    $('#saveform').hidden = true;
    $('#saveform button').disabled = false;
    $('#savefeedback').textContent = '';
    nextWave();
    try {
      const r = await fetch('/api/partida', { method: 'POST' });
      if (!r.ok) throw Error();
      const data = await r.json();
      if (current !== session) return;
      ticket = data.bilhete;
      if (phase === 'ended') $('#saveform').hidden = !ticket || score <= 0;
    } catch {
      if (current === session) $('#savefeedback').textContent = 'O ranking está indisponível. A aventura continua.';
    }
  }
  $('#begin').onclick = () => {
    if (phase === 'playing') pause();
    else if (phase === 'paused') play();
    else showCanhoes();
  };
  $('#encerrar').onclick = () => {
    if (phase !== 'paused') return;
    encerrou = true;
    finish();
  };
  $('#jogarDeNovo').onclick = () => showCanhoes();
  $('#cartinhaBtn').onclick = () =>
    document.dispatchEvent(
      new CustomEvent('cartinha', {
        detail: { nome: $('#playername').value.trim() || ler('natal-nome') || '', pontos: score, etapa: wave + 1 }
      })
    );

  // ---------------------------------------------------------------- controles
  function noCeu(e) {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height];
  }
  function point(e) {
    const [x, y] = noCeu(e);
    aim = clamp(Math.atan2(x - base.x, Math.max(12, base.y - y)), -1.37, 1.37);
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (phase !== 'playing' || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    // toque na Estrela de Belém (quando está cheia) solta o especial
    const [x, y] = noCeu(e);
    if (carga >= 1 && (x - ESTRELA.x) ** 2 + (y - ESTRELA.y) ** 2 <= (ESTRELA.r + 10) ** 2) {
      canvas.focus({ preventScroll: true });
      return usarEstrela();
    }
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    point(e);
    pointer = e.pointerId;
    angle = aim;
    shoot();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (phase === 'playing' && (pointer === e.pointerId || e.pointerType === 'mouse')) point(e);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (e) => {
      if (pointer === e.pointerId) pointer = null;
    });
  }
  canvas.addEventListener('keydown', (e) => {
    if (phase === 'playing' && ['e', 'E', 'Enter'].includes(e.key)) {
      e.preventDefault();
      return usarEstrela();
    }
    if (phase !== 'playing' || !['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) return;
    e.preventDefault();
    keys.add(e.key);
    if (e.key === ' ' && !e.repeat) shoot();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key));
  canvas.addEventListener('blur', release);
  bookPage.addEventListener('bookleave', pause);
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });

  // ---------------------------------------------------------------- ranking
  async function lider() {
    try {
      const r = await fetch('/api/ranking?limite=1');
      const d = await r.json();
      if (Array.isArray(d) && d[0]) $('#lider').textContent = '1º lugar: ' + d[0].nome + ' · ' + fmt(d[0].pontos) + ' pts';
    } catch {}
  }
  $('#saveform').onsubmit = async (e) => {
    e.preventDefault();
    if (!ticket || phase !== 'ended') return;
    const btn = $('#saveform button'),
      s = session;
    btn.disabled = true;
    guardar('natal-nome', $('#playername').value.trim());
    try {
      const r = await fetch('/api/ranking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: $('#playername').value, pontos: score, bilhete: ticket })
      });
      const d = await r.json();
      if (s !== session) return;
      if (!r.ok) throw Error(d.erro || 'Não foi possível salvar.');
      $('#savefeedback').textContent = 'Pontuação salva! Você está em ' + d.posicao + 'º lugar.';
      $('#saveform').hidden = true;
      ticket = null;
      lider();
    } catch (err) {
      if (s === session) {
        $('#savefeedback').textContent = err.message;
        btn.disabled = false;
      }
    }
  };
  lider();
  paint();
  hud();
})();
