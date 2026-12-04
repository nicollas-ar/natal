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
    cometa: { nome: 'Cometa!', cor: '#b98ae6' }
  };
  const SORTEIO = [['tripla', 25], ['rapida', 24], ['calma', 18], ['anjo', 17], ['cometa', 16]];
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
    }
  };
  // quando todas as bênçãos já estão no máximo
  const NICOLAU = { nome: 'Bênção de São Nicolau', icone: '✚', cor: '#8fd19e', desc: () => '+1 vida e +150 pontos.' };
  const MIRA_DESDE = 3; // etapa 4 em diante: linha da mira dos magos
  // bênção depois das etapas 3, 6 e 8 e, na noite sem fim, a cada 2 etapas
  const ganhaBencao = (w) => w === 2 || w === 5 || w === STORY - 1 || (w > STORY && (w - STORY - 1) % 2 === 0);
  // lanternas dos pastores: cada uma segura uma nuvem por etapa (1 na noite sem fim, 2 a partir da etapa 15)
  const lanternasMax = () => (wave >= 14 ? 2 : wave >= STORY ? 1 : 0);
  const LANTERNAS = [
    [26, 352],
    [454, 346]
  ];
  // Chefões da noite sem fim (um a cada 4 etapas, nesta ordem, e depois recomeça mais forte)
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
    }
  };
  const ORDEM_CHEFES = ['redemoinho', 'cristal', 'dragao', 'tempestade'];

  let phase = 'idle',
    wave = 0,
    score = 0,
    lives = 3,
    hits = 0,
    streak = 0,
    shield = 0,
    answers = [];
  let power = { tripla: 0, rapida: 0, calma: 0 };
  const semBencaos = () => Object.fromEntries(Object.keys(BENCAOS).map((k) => [k, 0]));
  let up = semBencaos(),
    ajudante = { x: base.x, y: base.y - 96, t: 1 },
    anjoT = 0,
    lanternas = 0,
    raios = [],
    avisouEsperanca = false;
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
  const isBoss = () => wave >= STORY && (wave - STORY) % 4 === 3;
  const ordemChefe = () => Math.floor((wave - STORY) / 4);
  const chefeDaEtapa = () => ORDEM_CHEFES[ordemChefe() % ORDEM_CHEFES.length];
  const goal = () => (isBoss() ? 1 : Math.min(5 + wave, 14));
  const mult = () => 1 + Math.min(4, Math.floor(streak / 6));
  const maxVidas = () => MAX_VIDAS + up.coracao;
  // última vida: as nuvens descem mais devagar e caem mais presentes
  const esperanca = () => lives === 1 && phase === 'playing';
  function fatorQueda() {
    let f = 1 - 0.12 * up.vento;
    if (power.calma > 0) f *= 0.45;
    if (esperanca()) f *= 0.85;
    return f;
  }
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
  function cloud(o) {
    const palette = {
      cloud: ['#859697', '#495d60'],
      gold: ['#edc876', '#8a6631'],
      green: ['#98b99a', '#486b55'],
      storm: ['#5f6b7a', '#2c3540'],
      cracked: ['#7d8996', '#3a4652'],
      boss: ['#4a5463', '#1f262f']
    };
    const [fill, outline] = palette[o.kind];
    ctx.save();
    ctx.translate(o.x, o.y);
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
    ctx.lineWidth = o.scale ? 1.4 : 2;
    ctx.strokeStyle = outline;
    ctx.stroke();
    if (o.kind === 'green') {
      ctx.fillStyle = '#fff5da';
      ctx.fillRect(-2, -10, 4, 12);
      ctx.fillRect(-6, -6, 12, 4);
    }
    if (o.kind === 'gold') star(ctx, 0, -4, 8, '#fff6cb');
    if (o.kind === 'storm' || o.kind === 'cracked' || o.kind === 'boss') {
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
    if (o.kind === 'boss') {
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
    if (o.tipo === 'tempestade') return cloud(o);
    if (o.tipo === 'redemoinho') return redemoinho(o);
    if (o.tipo === 'cristal') return cristal(o);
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
  function paint() {
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(background, 0, 0, W, H);
    if (power.calma > 0) {
      ctx.fillStyle = '#7fc4d822';
      ctx.fillRect(0, 0, W, H);
    }
    if (phase === 'idle') cloud({ x: 208, y: 125, kind: 'cloud' });
    const emJogo = phase !== 'idle' && phase !== 'ended';
    if (emJogo) for (let i = 0; i < lanternasMax(); i++) lanterna(LANTERNAS[i][0], LANTERNAS[i][1], i < lanternas);
    for (const o of targets) (o.kind === 'power' ? orb : o.kind === 'gelo' ? gelo : o.boss ? chefe : cloud)(o);
    ctx.lineCap = 'round';
    for (const r of raios) {
      ctx.globalAlpha = Math.min(1, r.life * 2.5);
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.lineTo(r.x2, r.y2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#f4c54266';
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff3c4';
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // mira dos magos: mostra para onde a luz vai
    if (emJogo && wave >= MIRA_DESDE) {
      const dx = Math.sin(angle),
        dy = -Math.cos(angle);
      ctx.save();
      ctx.setLineDash([2, 10]);
      ctx.lineDashOffset = -clock * 36;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#c4823888';
      ctx.beginPath();
      ctx.moveTo(base.x + dx * 44, base.y + dy * 44);
      ctx.lineTo(base.x + dx * 330, base.y + dy * 330);
      ctx.stroke();
      ctx.restore();
    }
    for (const s of shots) {
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 0.021, s.y - s.vy * 0.021);
      ctx.lineTo(s.x, s.y);
      ctx.lineWidth = s.ajuda ? 3 : 5;
      ctx.strokeStyle = s.ajuda ? '#e6b93f' : power.rapida > 0 ? '#e8664f' : s.fura > 0 ? '#d9573f' : '#c48238';
      ctx.stroke();
      star(ctx, s.x, s.y, s.ajuda ? 5 : 7, '#fff5bd');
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
    // canhão
    ctx.save();
    ctx.translate(base.x, base.y);
    ctx.rotate(angle);
    ctx.translate(0, Math.max(0, cooldown - 0.06) * 55);
    ctx.fillStyle = power.tripla > 0 ? '#5c4a8a' : '#346756';
    ctx.strokeStyle = '#3f4935';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-7, -32);
    ctx.lineTo(7, -32);
    ctx.lineTo(11, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c59b55';
    ctx.fillRect(-10, -33, 20, 6);
    ctx.strokeRect(-10, -33, 20, 6);
    ctx.restore();
    for (const dx of [-12, 12]) {
      ctx.beginPath();
      ctx.arc(base.x + dx, base.y + 5, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#835838';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#563f30';
      ctx.stroke();
      star(ctx, base.x + dx, base.y + 5, 8, '#dbbb76');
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
    // combo
    let topo = 10;
    if (phase !== 'idle' && mult() > 1) {
      pill(10, topo, 74, 26, '#8e1f16');
      ctx.fillStyle = '#fff3cf';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText('combo x' + mult(), 47, topo + 18);
      topo += 31;
    }
    // esperança: última vida
    if (emJogo && lives === 1) {
      ctx.globalAlpha = 0.75 + Math.sin(clock * 4) * 0.2;
      pill(10, topo, 104, 26, '#1f6b45');
      ctx.fillStyle = '#fff3cf';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText('♥ Esperança', 62, topo + 18);
      ctx.globalAlpha = 1;
    }
    // bênçãos escolhidas, no chão da colina
    if (emJogo) {
      const lista = Object.keys(BENCAOS).filter((k) => up[k] > 0);
      lista.forEach((k, i) => {
        const b = BENCAOS[k],
          x = i < 5 ? 12 + i * 37 : W - 12 - 32 - (i - 5) * 37,
          y = H - 30;
        pill(x, y, 32, 20, '#2f3b4add');
        ctx.fillStyle = b.cor;
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.fillText(b.icone, x + 11, y + 15);
        ctx.fillStyle = '#fff3cf';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.fillText(up[k], x + 25, y + 14);
      });
    }
    // power-ups ativos
    let px = W - 10;
    for (const k of ['calma', 'rapida', 'tripla']) {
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
  function shoot() {
    const rapida = power.rapida > 0,
      tripla = power.tripla > 0;
    // luz dupla soma raios; a luz tripla abre o leque
    const n = 1 + up.dupla + (tripla ? 2 : 0),
      passo = tripla ? 0.13 : 0.075;
    const angulos = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * passo);
    const max = (rapida || tripla ? 8 : 2 + up.canhao) + (n - 1) * 2;
    const voando = shots.filter((s) => !s.ajuda).length;
    if (cooldown > 0 || voando + angulos.length > max) return;
    for (const d of angulos) {
      const a = angle + d,
        dx = Math.sin(a),
        dy = -Math.cos(a);
      shots.push({ x: base.x + dx * 33, y: base.y + dy * 33, vx: dx * 560, vy: dy * 560, fura: up.atravessa });
    }
    cooldown = rapida ? 0.12 - up.canhao * 0.01 : [0.3, 0.25, 0.21, 0.17][up.canhao];
  }
  // a estrela ajudante mira na nuvem mais baixa e dispara sozinha
  function passoAjudante(dt) {
    ajudante.x = base.x + Math.sin(clock * 0.8) * 100;
    ajudante.y = base.y - 96 + Math.sin(clock * 2.3) * 6;
    ajudante.t -= dt;
    if (ajudante.t > 0 || banner) return;
    let alvo = null;
    for (const o of targets) if (o.kind !== 'power' && o.y > 4 && (!alvo || o.y > alvo.y)) alvo = o;
    if (!alvo || shots.filter((s) => s.ajuda).length >= 3) return;
    const v = 520,
      queda = alvo.speed * fatorQueda();
    let ty = alvo.y;
    for (let k = 0; k < 3; k++) ty = alvo.y + (queda * Math.hypot(alvo.x - ajudante.x, ty - ajudante.y)) / v;
    const dx = alvo.x - ajudante.x,
      dy = ty - ajudante.y,
      d = Math.hypot(dx, dy) || 1;
    shots.push({ x: ajudante.x, y: ajudante.y, vx: (dx / d) * v, vy: (dy / d) * v, ajuda: true, fura: 0 });
    ajudante.t = [0, 1.5, 1.1, 0.75][up.estrela];
    tone(1180);
  }
  // faíscas de estrela: a nuvem iluminada acerta as vizinhas
  function faiscas(o) {
    const r = 40 + up.faisca * 18;
    burst(o, '#ffb347', 12, r * 2.2);
    for (const t of [...targets]) {
      if (t === o || t.kind === 'power' || t.boss || t.preso || !targets.includes(t)) continue;
      if ((t.x - o.x) ** 2 + (t.y - o.y) ** 2 > r * r) continue;
      if (t.hp > 1) {
        t.hp--;
        t.kind = 'cracked';
        t.speed *= 1.15;
        burst(t, '#7d8996');
      } else {
        targets.splice(targets.indexOf(t), 1);
        abater(t, true);
      }
    }
  }
  function sortearPower() {
    let r = Math.random() * SORTEIO.reduce((a, [, p]) => a + p, 0);
    for (const [k, p] of SORTEIO) if ((r -= p) <= 0) return k;
    return 'tripla';
  }
  function newCloud(first = false) {
    const L = nivel();
    const chance = (0.08 + 0.05 * up.presentes) * (lives === 1 ? 2 : 1);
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
    const r = Math.random();
    let kind = 'cloud';
    if (!first) {
      if (r < 0.06 && lives < maxVidas()) kind = 'green';
      else if (r < 0.2) kind = 'gold';
      else if (wave >= 2 && r < 0.2 + Math.min(0.3, wave * 0.05)) kind = 'storm';
    }
    const speed = 38 + L * 7.5 + Math.random() * 14;
    targets.push({
      x: first ? W / 2 : 32 + Math.random() * (W - 64),
      y: first ? 63 : -17,
      speed: kind === 'gold' ? speed * 1.35 : kind === 'storm' ? speed * 0.85 : speed,
      kind,
      hp: kind === 'storm' ? 2 : 1,
      drift: Math.random() * 6.28,
      sway: 0.6 + Math.random() * 0.9
    });
  }
  function spawnBoss() {
    const ordem = ordemChefe(),
      tipo = chefeDaEtapa();
    // um pouco mais resistentes a cada volta e conforme as bênçãos da criança
    const niveis = Object.values(up).reduce((a, n) => a + n, 0);
    const hp = Math.round((CHEFES[tipo].hp + ordem * 6) * (1 + 0.03 * niveis));
    boss = { kind: 'boss', boss: true, tipo, ordem, x: W / 2, y: -40, hp, maxHp: hp, hurt: 0 };
    if (tipo === 'tempestade') Object.assign(boss, { speed: 9 + ordem * 1.5, scale: 2.3, cria: 3 });
    else if (tipo === 'redemoinho') Object.assign(boss, { speed: 10 + ordem * 1.5, alvoX: W / 2, proxX: null, tDash: 2.6 });
    else if (tipo === 'cristal') {
      Object.assign(boss, { speed: 8 + ordem * 1.2, giro: 0, regen: 5 });
      for (let i = 0; i < 4; i++) targets.push(fragmento(boss, i));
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
  function removerChefe() {
    const o = boss;
    targets = targets.filter((t) => t !== o && t.dono !== o);
    boss = null;
  }
  function moverChefe(o, dt, lento) {
    o.hurt = Math.max(0, o.hurt - dt);
    const bravo = o.hp < o.maxHp / 2 ? 1.4 : 1;
    // entrada rápida: o chefão desce logo até ficar inteiro na tela
    if (o.tipo !== 'dragao' && o.y < 86) o.y += 55 * dt;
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
    if (o.boss && o.tipo === 'redemoinho') return ((s.x - o.x) / 30) ** 2 + ((s.y - o.y) / 42) ** 2 <= 1 ? 1 : 0;
    if (o.boss && o.tipo === 'cristal') return perto(o.x, o.y, 26) ? 1 : 0;
    if (o.boss && o.tipo === 'dragao') {
      if (perto(o.x, o.y, 21)) return 2;
      return o.corpo.some((c) => perto(c.x, c.y, c.r + 2)) ? 1 : 0;
    }
    const k = o.scale || 1;
    return ((s.x - o.x) / (25 * k)) ** 2 + ((s.y - o.y + 4 * k) / (18 * k)) ** 2 <= 1 ? 1 : 0;
  }
  function quebrarGelo(o) {
    o.hp--;
    o.hurt = 0.12;
    if (o.hp > 0) {
      burst(o, '#d8f1fa', 5, 40);
      tone(1100);
      return;
    }
    targets.splice(targets.indexOf(o), 1);
    burst(o, '#bfe6f5', 10, 80);
    score += 5 * mult();
    popup(o.x, o.y - 8, '+' + 5 * mult(), '#3d6f8a');
    tone(1300);
  }
  function burst(o, color, n = 10, v = 65) {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n;
      sparks.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.42, color });
    }
  }
  function abater(o, semFaisca = false) {
    if (!isBoss()) hits++;
    streak++;
    const pts = (o.kind === 'gold' ? 30 : o.kind === 'cracked' ? 25 : 10) * mult();
    score += pts;
    popup(o.x, o.y - 6, '+' + pts, o.kind === 'gold' ? '#a8781c' : '#8e1f16');
    if (o.kind === 'green') {
      lives = Math.min(maxVidas(), lives + 1);
      popup(o.x, o.y - 26, '+1 vida', '#1f6b45');
    }
    if (streak > 0 && streak % 6 === 0 && mult() <= 5) popup(W / 2, 90, 'Combo x' + mult() + '!', '#c0392b', true);
    burst(o, '#aa7428');
    tone(580 + (hits % 10) * 46);
    if (up.faisca && !semFaisca) faiscas(o);
  }
  function ferirChefe(dano) {
    boss.hp -= dano;
    boss.hurt = 0.12;
    score += 5 * dano * mult();
    if (boss.hp > 0) return false;
    const o = boss;
    removerChefe();
    const pts = 300 * mult();
    score += pts;
    burst(o, '#f4c542', 24, 140);
    if (o.tipo === 'dragao') for (const c of o.corpo) burst(c, '#b3a8dc', 6, 70);
    popup(clamp(o.x, 140, W - 140), clamp(o.y, 90, 260), CHEFES[o.tipo].vitoria + ' +' + pts, '#8e1f16', true);
    flash = 0.5;
    tone(990);
    hits = goal();
    return true;
  }
  function ativar(o) {
    const p = POWERS[o.power];
    burst(o, p.cor, 14, 90);
    popup(o.x, o.y - 10, p.nome, '#2f3b4a', true);
    tone(990);
    $('#gameStatus').textContent = p.nome + '!';
    if (o.power === 'anjo') shield = Math.min(2, shield + 1);
    else if (o.power === 'cometa') {
      flash = 0.6;
      for (const t of [...targets]) {
        if (t.kind === 'power' || t.boss || !targets.includes(t)) continue;
        targets.splice(targets.indexOf(t), 1);
        if (t.preso) burst(t, '#bfe6f5', 10, 80);
        else abater(t, true);
      }
      if (boss) ferirChefe(4);
    } else power[o.power] = p.tempo * (1 + 0.4 * up.presentes);
  }
  function perder(n) {
    for (let k = 0; k < n; k++) {
      if (shield > 0) {
        shield--;
        popup(base.x, base.y - 70, 'O anjo protegeu!', '#a8781c', true);
      } else lives = Math.max(0, lives - 1);
    }
    streak = 0;
    hud();
  }
  function step(dt) {
    clock += dt;
    cooldown = Math.max(0, cooldown - dt);
    flash = Math.max(0, flash - dt * 1.5);
    for (const k in power) power[k] = Math.max(0, power[k] - dt);
    if (banner && (banner.t -= dt) <= 0) banner = null;
    aim = clamp(aim + (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * 2 * dt, -1.37, 1.37);
    angle += (aim - angle) * (1 - Math.exp(-22 * dt));
    if (pointer !== null || keys.has(' ')) shoot();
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
    if (lives === 1 && !avisouEsperanca) {
      avisouEsperanca = true;
      popup(W / 2, 112, 'Esperança! As nuvens ficam mais lentas', '#1f6b45', true);
    } else if (lives > 1) avisouEsperanca = false;
    for (const r of raios) r.life -= dt;
    raios = raios.filter((r) => r.life > 0);
    if (!banner) {
      spawn -= dt;
      if (spawn <= 0) {
        newCloud();
        spawn = Math.max(0.62, 1.3 - nivel() * 0.1) * (0.8 + Math.random() * 0.4) * (boss ? 1.8 : 1);
      }
    }
    const lento = fatorQueda();
    for (const o of targets) {
      if (o.preso) continue;
      if (o.boss) {
        moverChefe(o, dt, lento);
        continue;
      }
      o.y += o.speed * dt * (o.kind === 'power' ? 1 : lento);
      o.x = clamp(o.x + Math.sin(clock * 1.7 * o.sway + o.drift) * dt * (14 + nivel() * 6) * lento, 28, W - 28);
    }
    // gelos do cristal giram em volta dele
    for (const o of targets) {
      if (!o.preso) continue;
      const a = o.dono.giro + (o.idx * Math.PI) / 2;
      o.x = o.dono.x + Math.cos(a) * 54;
      o.y = o.dono.y + Math.sin(a) * 48;
      o.hurt = Math.max(0, o.hurt - dt);
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      let dano = 0;
      const index = targets.findIndex((o) => {
        if (s.feitos && s.feitos.includes(o)) return false;
        dano = colide(o, s);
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
      if (o.kind === 'power') {
        targets.splice(index, 1);
        ativar(o);
      } else if (o.kind === 'gelo') {
        quebrarGelo(o);
      } else if (o.boss) {
        burst({ x: s.x, y: s.y }, dano > 1 ? '#f4c542' : '#c9d1da', dano > 1 ? 10 : 6, dano > 1 ? 80 : 50);
        tone(dano > 1 ? 520 : 360);
        if (dano > 1 && Math.random() < 0.35) popup(s.x, s.y - 12, 'Na cabeça!', '#a8781c');
        ferirChefe(dano);
      } else if (o.hp > 1) {
        o.hp--;
        o.kind = 'cracked';
        o.speed *= 1.15;
        burst(o, '#7d8996');
        tone(420);
      } else {
        targets.splice(index, 1);
        abater(o);
      }
      hud();
      if (hits >= goal()) return etapaCompleta();
    }
    for (let i = targets.length - 1; i >= 0; i--) {
      const o = targets[i];
      if (o.preso || o.y < skyline - (o.boss ? 18 : 0)) continue;
      targets.splice(i, 1);
      if (o.kind === 'power') continue;
      burst(o, '#8f4438');
      if (o.boss) {
        removerChefe();
        perder(2);
        if (!lives) return finish();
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
      if (!lives) return finish();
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
    if (wave < STORY) return 'Ilumine ' + goal() + ' nuvens para abrir a pergunta ' + (wave + 1) + '.';
    if (wave === STORY) return 'Noite sem fim: a lanterna dos pastores segura uma nuvem por etapa. Ilumine ' + goal() + ' nuvens!';
    if (wave === 14) return 'Mais uma lanterna acesa: agora são duas por etapa. Ilumine ' + goal() + ' nuvens!';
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
  function nextWave() {
    targets = [];
    shots = [];
    sparks = [];
    popups = [];
    boss = null;
    raios = [];
    hits = 0;
    spawn = 1.1;
    cooldown = 0;
    lanternas = lanternasMax();
    if (wave === MIRA_DESDE) {
      banner = { text: 'Nova ajuda!', sub: 'Mira dos magos: veja para onde a luz vai', t: 2.2, total: 2.2 };
      spawn = 2.3;
    }
    if (wave >= STORY) {
      const titulo = wave === STORY ? 'Noite sem fim!' : isBoss() ? CHEFES[chefeDaEtapa()].nome + '!' : 'Etapa ' + (wave + 1);
      const sub =
        wave === STORY
          ? 'Uma lanterna dos pastores guarda a vila'
          : wave === 14
            ? 'Mais uma lanterna acesa!'
            : isBoss()
              ? CHEFES[chefeDaEtapa()].dica
              : '';
      const t = isBoss() ? 2.5 : 1.8;
      banner = { text: titulo, sub, t, total: t };
      spawn = 1.9;
    }
    if (isBoss()) spawnBoss();
    else newCloud(true);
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
  function etapaCompleta() {
    if (wave < STORY) return showQuiz(questions[wave], 'story');
    if ((wave - STORY) % 3 === 2) return showQuiz(proximoBonus(), 'bonus');
    avancar();
  }
  function avancar() {
    $('#quiz').hidden = true;
    if (ganhaBencao(wave)) return showBencao();
    canvas.hidden = false;
    wave++;
    nextWave();
  }

  // ------------------------------------------------------------ bênçãos
  function showBencao() {
    setPhase('bencao');
    canvas.hidden = true;
    $('#begin').hidden = true;
    $('#bencao').hidden = false;
    $('#gameStatus').textContent = 'Toque numa bênção. Ela vale até o fim da partida.';
    const livres = Object.keys(BENCAOS)
      .filter((k) => up[k] < BENCAOS[k].max)
      .sort(() => Math.random() - 0.5);
    // a estrela ajudante sempre aparece na primeira escolha
    if (!up.estrela && Object.values(up).every((n) => !n)) livres.unshift(...livres.splice(livres.indexOf('estrela'), 1));
    const opcoes = livres.slice(0, 3);
    if (opcoes.length < 3) opcoes.push('nicolau');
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
      score += 150;
    } else up[k]++;
    if (k === 'coracao') lives = Math.min(maxVidas(), lives + 1);
    if (k === 'anjos') {
      shield = Math.min(2, shield + 1);
      anjoT = 0;
    }
    if (k === 'estrela') ajudante.t = 1.2;
    $('#bencao').hidden = true;
    canvas.hidden = false;
    wave++;
    nextWave();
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
      tipo === 'bonus' ? 'Pergunta bônus · vale +100 e uma vida' : 'Pergunta ' + (wave + 1) + ' de ' + STORY;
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
          if (right) score += 50;
          else lives = Math.max(1, lives - 1);
          texto = right ? 'Acertou! +50 pontos.' : 'A resposta é ' + opts[correct] + '. Você perdeu uma vida.';
        } else {
          if (right) {
            score += 100;
            lives = Math.min(MAX_VIDAS, lives + 1);
          }
          texto = right ? 'Acertou! +100 pontos e +1 vida.' : 'Quase! A resposta é ' + opts[correct] + '.';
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
    power = { tripla: 0, rapida: 0, calma: 0 };
    up = semBencaos();
    anjoT = 0;
    ajudante.t = 1;
    avisouEsperanca = false;
    answers = [];
    clock = 0;
    angle = aim = 0;
    $('#fimJogo').hidden = true;
    $('#quiz').hidden = true;
    $('#bencao').hidden = true;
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
    else start();
  };
  $('#encerrar').onclick = () => {
    if (phase !== 'paused') return;
    encerrou = true;
    finish();
  };
  $('#jogarDeNovo').onclick = start;
  $('#cartinhaBtn').onclick = () =>
    document.dispatchEvent(
      new CustomEvent('cartinha', {
        detail: { nome: $('#playername').value.trim() || ler('natal-nome') || '', pontos: score, etapa: wave + 1 }
      })
    );

  // ---------------------------------------------------------------- controles
  function point(e) {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) * W) / r.width,
      y = ((e.clientY - r.top) * H) / r.height;
    aim = clamp(Math.atan2(x - base.x, Math.max(12, base.y - y)), -1.37, 1.37);
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (phase !== 'playing' || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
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
