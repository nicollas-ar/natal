// Dados do RPG: atributos, talentos, itens, equipamentos, receitas, inimigos, personagens e missões.
// Só dados e textos; a lógica fica em rpg.js e as telas em rpg-ui.js.

export const NIVEL_MAX = 25;
export const xpParaSubir = n => Math.round(55 * Math.pow(n, 1.62));

export const ATRIBUTOS = [
  {id: 'magia', nome: 'Magia', icone: '✦', desc: '+7% de dano das magias por ponto.'},
  {id: 'vigor', nome: 'Vigor', icone: '❤', desc: '+8 de energia máxima por ponto.'},
  {id: 'agilidade', nome: 'Agilidade', icone: '➶', desc: '+2% de velocidade e de cadência e +1% de crítico por ponto.'},
  {id: 'fe', nome: 'Fé', icone: '✝', desc: '+0,25 de energia por segundo e magias especiais 2,5% mais rápidas por ponto.'},
];

export const RAMOS = {
  gelo: {nome: 'Gelo', icone: '❄', cor: '#8fe3ff'},
  luz: {nome: 'Luz', icone: '✦', cor: '#ffd36e'},
  fe: {nome: 'Fé', icone: '✝', cor: '#ffb8d9'},
};
export const TALENTOS = [
  {id: 'afiado', ramo: 'gelo', tier: 1, max: 3, nome: 'Gelo afiado', desc: r => `+${6 * Math.max(1, r)}% de dano das magias.`},
  {id: 'estilhaco', ramo: 'gelo', tier: 2, max: 3, nome: 'Estilhaços', desc: r => `${[20, 20, 35, 50][r]}% de chance de a magia atravessar o inimigo e seguir.`},
  {id: 'congelar', ramo: 'gelo', tier: 3, max: 3, nome: 'Toque congelante', desc: r => `${[8, 8, 14, 20][r]}% de chance de congelar o inimigo por 2 s.`},
  {id: 'nevasca', ramo: 'gelo', tier: 4, max: 1, ult: true, nome: 'Nevasca', desc: () => 'Especial: uma tempestade de gelo gira em volta de você por 6 s, ferindo e prendendo os inimigos perto.'},
  {id: 'estrela', ramo: 'luz', tier: 1, max: 3, nome: 'Olhar de estrela', desc: r => `+${4 * Math.max(1, r)}% de chance de acerto crítico (dano dobrado).`},
  {id: 'rajada', ramo: 'luz', tier: 2, max: 3, nome: 'Rajada tripla', desc: r => `A cada ${[5, 5, 4, 3][r]} magias, a varinha lança três de uma vez, em leque.`},
  {id: 'supernova', ramo: 'luz', tier: 3, max: 3, nome: 'Supernova', desc: r => `Inimigos derrotados explodem e ferem quem está perto (${[100, 100, 150, 200][r]}% do seu dano).`},
  {id: 'chuva', ramo: 'luz', tier: 4, max: 1, ult: true, nome: 'Chuva de estrelas', desc: () => 'Especial: doze estrelas caem do céu sobre os inimigos em volta.'},
  {id: 'bencao', ramo: 'fe', tier: 1, max: 3, nome: 'Bênção', desc: r => `+${(.6 * Math.max(1, r)).toFixed(1).replace('.', ',')} de energia por segundo.`},
  {id: 'manto', ramo: 'fe', tier: 2, max: 3, nome: 'Manto de luz', desc: r => `Um escudo de ${[15, 15, 25, 35][r]} que se refaz depois de 12 s sem levar dano.`},
  {id: 'segunda', ramo: 'fe', tier: 3, max: 3, nome: 'Segunda chance', desc: r => `Ao desmaiar, você se levanta com ${[30, 30, 45, 60][r]}% de energia (uma vez a cada 5 minutos).`},
  {id: 'coro', ramo: 'fe', tier: 4, max: 1, ult: true, nome: 'Coro de anjos', desc: () => 'Especial: cura 60% da energia, dá um escudo e deixa tontos os inimigos em volta.'},
];

// ------------------------------------------------------------------ itens
export const ITENS = {
  madeira: {nome: 'Madeira de pinheiro', icone: '🪵', tipo: 'material', valor: 4, desc: 'Lenha seca dos troncos caídos do Bosque.'},
  frutinha: {nome: 'Frutinhas vermelhas', icone: '🍒', tipo: 'material', valor: 5, desc: 'Azedinhas e doces ao mesmo tempo. Nascem nos arbustos do Bosque e dos Campos.'},
  erva: {nome: 'Erva-doce de inverno', icone: '🌿', tipo: 'material', valor: 5, desc: 'Cheirosa, boa para chá e biscoito.'},
  farinha: {nome: 'Farinha do moinho', icone: '🌾', tipo: 'material', valor: 8, desc: 'Moída no Moinho dos Campos.'},
  la: {nome: 'Lã de ovelha', icone: '🧶', tipo: 'material', valor: 7, desc: 'Macia e quentinha. Os pastores dão em troca de ajuda.'},
  peixe: {nome: 'Peixe do lago', icone: '🐟', tipo: 'material', valor: 12, desc: 'Pescado num buraco do Lago Espelhado.'},
  peixe_prata: {nome: 'Truta prateada', icone: '🐠', tipo: 'material', valor: 35, desc: 'Brilha como papel de presente. Vale bem na carroça do Bartô.'},
  peixe_dourado: {nome: 'Peixe dourado', icone: '🐡', tipo: 'material', valor: 140, desc: 'Dizem que só aparece na noite de Natal. Raríssimo!'},
  cristal: {nome: 'Cristal de gelo', icone: '💎', tipo: 'material', valor: 14, desc: 'Cresce nas pedras dos Montes Gelados e na Mina de Cristal.'},
  pedra: {nome: 'Pedra estelar', icone: '🌟', tipo: 'material', valor: 55, desc: 'Um pedacinho de estrela que caiu nas montanhas. Morna ao toque.'},
  pelo: {nome: 'Pelo de fera', icone: '🐾', tipo: 'material', valor: 6, desc: 'Pelo grosso de lobos e Krampus. Esquenta qualquer luva.'},
  chifre: {nome: 'Chifre de Krampus', icone: '🐐', tipo: 'material', valor: 16, desc: 'Torcido e pesado. O Bartô coleciona.'},
  sino: {nome: 'Sininho de bronze', icone: '🔔', tipo: 'material', valor: 12, desc: 'Os Krampus e os duendes vivem roubando sininhos.'},
  gelo: {nome: 'Gelo eterno', icone: '🧊', tipo: 'material', valor: 15, desc: 'Um gelo que não derrete nunca. Vem dos bonecos de neve e dos golens.'},
  essencia: {nome: 'Essência de aurora', icone: '🌌', tipo: 'material', valor: 20, desc: 'Luz da aurora presa num vidrinho. Os Krampus voadores carregam.'},
  chocolate: {nome: 'Chocolate quente', icone: '☕', tipo: 'consumivel', valor: 20, efeito: {cura: .35}, desc: 'Recupera 35% da energia.'},
  biscoito: {nome: 'Biscoito de gengibre', icone: '🍪', tipo: 'consumivel', valor: 22, efeito: {buff: 'veloz', dur: 45}, desc: 'Você fica 20% mais rápido por 45 s.'},
  peixe_assado: {nome: 'Peixe assado', icone: '🍢', tipo: 'consumivel', valor: 30, efeito: {cura: .5, buff: 'forte', dur: 60}, desc: 'Recupera 50% da energia e dá +15% de dano por 60 s.'},
  panetone: {nome: 'Panetone da Vó', icone: '🍞', tipo: 'consumivel', valor: 70, efeito: {cura: 1, buff: 'regen', dur: 20}, desc: 'Energia cheia e +4 de energia por segundo por 20 s.'},
  cha: {nome: 'Chá de erva-doce', icone: '🍵', tipo: 'consumivel', valor: 30, efeito: {recarga: true}, desc: 'Recarrega na hora a Aurora, o Cristal e o Especial.'},
  vela: {nome: 'Vela abençoada', icone: '🕯', tipo: 'consumivel', valor: 45, efeito: {escudo: 60, dur: 40}, desc: 'Um escudo de luz que absorve 60 de dano (40 s).'},
  chave: {nome: 'Chave de gelo', icone: '🗝', tipo: 'chave', valor: 40, desc: 'Abre os baús congelados espalhados pelo mundo.'},
  sino_pastor: {nome: 'Sino do pastor', icone: '🛎', tipo: 'missao', valor: 0, desc: 'Um dos sinos que os duendes roubaram do Pastor Davi.'},
};
export const ORDEM_CONSUMO = ['chocolate', 'peixe_assado', 'panetone', 'biscoito', 'cha', 'vela'];

export const SLOTS = [
  {id: 'gorro', nome: 'Cabeça', icone: '🎩'}, {id: 'cachecol', nome: 'Pescoço', icone: '🧣'},
  {id: 'luvas', nome: 'Mãos', icone: '🧤'}, {id: 'botas', nome: 'Pés', icone: '🥾'}, {id: 'amuleto', nome: 'Amuleto', icone: '📿'},
];
export const BASES = {
  gorro: {nomes: ['Gorro de lã', 'Touca de tricô', 'Gorro de pompom', 'Chapéu de pele'], stats: ['vigor', 'fe', 'defesa', 'magia']},
  cachecol: {nomes: ['Cachecol listrado', 'Cachecol de lã', 'Echarpe de inverno'], stats: ['vigor', 'defesa', 'fe', 'regen']},
  luvas: {nomes: ['Luvas de tricô', 'Luvas de pelo', 'Mitenes de lã'], stats: ['magia', 'critico', 'agilidade']},
  botas: {nomes: ['Botas forradas', 'Botas de neve', 'Botinhas de pele'], stats: ['agilidade', 'velocidade', 'defesa']},
  amuleto: {nomes: ['Amuleto de azevinho', 'Medalhinha de prata', 'Pingente de cristal', 'Terço de madeira'], stats: ['magia', 'fe', 'critico', 'vigor', 'regen']},
};
export const RARIDADES = [
  {nome: 'Comum', cor: '#c9d6df', mult: 1, n: 1, sufixo: ''},
  {nome: 'Incomum', cor: '#7ee787', mult: 1.35, n: 2, sufixo: ' do Inverno'},
  {nome: 'Raro', cor: '#6cb6ff', mult: 1.8, n: 3, sufixo: ' Estelar'},
  {nome: 'Épico', cor: '#c58bff', mult: 2.4, n: 3, sufixo: ' da Aurora'},
  {nome: 'Lendário', cor: '#ffb347', mult: 3, n: 3, sufixo: ''},
];
// quanto vale 1 ponto de "orçamento" em cada estatística
export const STATS = {
  magia: {nome: 'Magia', peso: 1, fmt: v => `+${v} Magia`},
  vigor: {nome: 'Vigor', peso: 1, fmt: v => `+${v} Vigor`},
  agilidade: {nome: 'Agilidade', peso: 1, fmt: v => `+${v} Agilidade`},
  fe: {nome: 'Fé', peso: 1, fmt: v => `+${v} Fé`},
  defesa: {nome: 'Defesa', peso: 1.6, fmt: v => `+${v} Defesa`},
  critico: {nome: 'Crítico', peso: .7, fmt: v => `+${v}% Crítico`},
  velocidade: {nome: 'Velocidade', peso: 1.1, fmt: v => `+${v}% Velocidade`},
  regen: {nome: 'Regeneração', peso: .12, fmt: v => `+${String(v).replace('.', ',')}/s Energia`},
  moedas: {nome: 'Moedas', peso: 2, fmt: v => `+${v}% Moedas`},
  xp: {nome: 'Experiência', peso: 1.5, fmt: v => `+${v}% Experiência`},
};
export const LENDARIOS = {
  coroa_alfa: {slot: 'gorro', nome: 'Coroa do Lobo Alfa', icone: '👑', nivel: 6, stats: {vigor: 7, agilidade: 6, velocidade: 10}, especial: 'O uivo do Alfa corre nas suas veias.'},
  cachecol_yeti: {slot: 'cachecol', nome: 'Cachecol do Yeti', icone: '🧣', nivel: 11, stats: {vigor: 14, defesa: 20, regen: 1.2}, especial: 'Tão felpudo que nem a nevasca atravessa.'},
  manoplas_golem: {slot: 'luvas', nome: 'Manoplas do Golem', icone: '🧤', nivel: 15, stats: {magia: 14, critico: 9, defesa: 10}, especial: 'Feitas de gelo ancestral, nunca derretem.'},
  botas_leguas: {slot: 'botas', nome: 'Botas de Sete Léguas', icone: '🥾', nivel: 16, stats: {agilidade: 12, velocidade: 18, defesa: 8}, especial: 'Cada passo vale por sete.'},
  medalha_nicolau: {slot: 'amuleto', nome: 'Medalha de São Nicolau', icone: '🏅', nivel: 20, stats: {magia: 12, fe: 12, vigor: 12, regen: 2, moedas: 25}, especial: 'O bispo que dava presentes escondido: quem a usa ganha mais moedas.'},
  coroa_estrela: {slot: 'gorro', nome: 'Coroa de Estrelas', icone: '⭐', nivel: 18, stats: {magia: 12, fe: 10, xp: 15}, especial: 'Feita com a pedra estelar do Observatório.'},
};

export const RECEITAS = [
  {id: 'chocolate', local: 'cozinha', resultado: ['chocolate', 1], ing: [['frutinha', 2], ['erva', 1]]},
  {id: 'biscoito', local: 'cozinha', resultado: ['biscoito', 2], ing: [['erva', 2], ['farinha', 1]]},
  {id: 'peixe_assado', local: 'cozinha', resultado: ['peixe_assado', 1], ing: [['peixe', 1], ['madeira', 1]]},
  {id: 'cha', local: 'cozinha', resultado: ['cha', 1], ing: [['erva', 3]]},
  {id: 'panetone', local: 'cozinha', resultado: ['panetone', 1], ing: [['farinha', 2], ['frutinha', 3], ['erva', 1]], requer: 'receita'},
  {id: 'vela', local: 'oficina', resultado: ['vela', 1], ing: [['sino', 1], ['essencia', 2]]},
  {id: 'chave', local: 'oficina', resultado: ['chave', 1], ing: [['gelo', 2], ['cristal', 1]]},
  {id: 'eq_gorro', local: 'oficina', equipamento: 'gorro', ing: [['la', 3], ['pelo', 1]]},
  {id: 'eq_cachecol', local: 'oficina', equipamento: 'cachecol', ing: [['la', 4], ['frutinha', 1]]},
  {id: 'eq_luvas', local: 'oficina', equipamento: 'luvas', ing: [['pelo', 3], ['la', 1]]},
  {id: 'eq_botas', local: 'oficina', equipamento: 'botas', ing: [['pelo', 2], ['madeira', 2], ['la', 1]]},
  {id: 'eq_amuleto', local: 'oficina', equipamento: 'amuleto', ing: [['cristal', 2], ['pedra', 1], ['sino', 1]], raroMin: 2},
  {id: 'coroa_estrela', local: 'oficina', lendario: 'coroa_estrela', ing: [['pedra', 5], ['cristal', 6], ['essencia', 4]], requer: 'estrela'},
];
export const LOJA = [['chocolate', 28], ['biscoito', 30], ['cha', 40], ['vela', 75], ['chave', 110], ['la', 9], ['madeira', 6], ['farinha', 10], ['frutinha', 7], ['erva', 7]];

// ------------------------------------------------------------------ inimigos
// hp e dano são do nível 1; crescem com o nível (rpg.js). raio/alvoY: tamanho do alvo para a magia.
export const INIMIGOS = {
  krampus: {nome: 'Krampus', render: 'krampus', hp: 5, dano: 5, vel: 2.4, xp: 14, alcance: 1.5, cd: 1.1, moedas: [3, 6], raio: .85, alvoY: 1.2,
    loot: [['pelo', .4], ['chifre', .22], ['sino', .14]], lore: 'O ajudante bravo do inverno. Carrega correntes e um cesto para levar as crianças levadas... mas foge de uma boa magia de luz.'},
  krampus_veloz: {nome: 'Krampus veloz', render: 'krampus', fast: true, hp: 3.5, dano: 4, vel: 3.6, xp: 13, alcance: 1.4, cd: .9, moedas: [3, 5], raio: .7, alvoY: .95,
    loot: [['pelo', .45], ['sino', .15]], lore: 'Menor, mais leve e muito mais rápido. Ataca pelos lados.'},
  krampus_voador: {nome: 'Krampus voador', render: 'krampus', flying: true, hp: 4, dano: 5, vel: 3.1, xp: 17, alcance: 1.6, cd: 1.1, moedas: [4, 7], raio: .8, alvoY: 1.05,
    loot: [['essencia', .42], ['pelo', .2]], lore: 'Asas de couro e um gosto enorme por roubar a luz da aurora.'},
  lobo: {nome: 'Lobo de gelo', render: 'lobo', hp: 4, dano: 4, vel: 4.4, xp: 12, alcance: 1.6, cd: .9, moedas: [1, 4], raio: .75, alvoY: .75,
    loot: [['pelo', .6]], lore: 'Andam em matilha e uivam para a lua de inverno. O frio do Ancião deixou os olhos deles azuis e brilhantes.'},
  boneco: {nome: 'Boneco de neve bravo', render: 'boneco', hp: 7, dano: 6, vel: 1.5, xp: 18, distancia: true, alcance: 17, cd: 2.5, recua: 7, moedas: [2, 6], raio: .7, alvoY: 1.1,
    loot: [['gelo', .32], ['cristal', .14], ['frutinha', .2]], lore: 'Alguém montou esse boneco com a cara emburrada... e ele ficou assim. Joga bolas de neve de longe; chegue perto!'},
  duende: {nome: 'Duende travesso', render: 'duende', hp: 3.5, dano: 3, vel: 4, xp: 10, alcance: 1.3, cd: 1, ladrao: true, moedas: [6, 12], raio: .5, alvoY: .7, escala: 1.15,
    loot: [['sino', .3], ['frutinha', .3], ['erva', .2]], lore: 'Rouba moedas e sininhos e sai correndo dando risada. Derrote-o para pegar tudo de volta.'},
  golem: {nome: 'Golem de gelo', render: 'golem', hp: 14, dano: 10, vel: 1.55, xp: 32, alcance: 2.3, cd: 1.9, pancada: true, moedas: [5, 10], raio: 1, alvoY: 1.4, escala: .85,
    loot: [['gelo', .6], ['cristal', .45], ['pedra', .08]], lore: 'Pedra, gelo e um coração de cristal. Lento, mas cada pancada faz o chão tremer.'},
  alfa: {nome: 'Lobo Alfa Prateado', render: 'alfa', chefe: true, nivel: 6, hp: 62, dano: 8, vel: 4.7, xp: 900, alcance: 2.4, cd: 1.1, escala: 1.9, raio: 1.25, alvoY: 1.3,
    moedas: [80, 120], accent: 0x9fdcff, loot: [['pelo', 1], ['pelo', 1]], lore: 'O antigo guardião do Bosque. O frio do Ancião congelou o coração dele.'},
  yeti: {nome: 'Yeti do Lago', render: 'yeti', chefe: true, nivel: 11, hp: 72, dano: 14, vel: 2.7, xp: 1800, alcance: 3, cd: 1.6, escala: 1.15, raio: 1.5, alvoY: 2.2,
    moedas: [150, 220], accent: 0xbff4ff, loot: [['gelo', 1], ['gelo', 1]], lore: 'Mora numa toca de pedra na margem do lago e não gosta nada de visita.'},
  ancestral: {nome: 'Golem Ancestral', render: 'ancestral', chefe: true, nivel: 15, hp: 86, dano: 18, vel: 1.9, xp: 2800, alcance: 3.4, cd: 2, escala: 1.7, raio: 1.9, alvoY: 2.4,
    moedas: [220, 320], accent: 0xffd27a, loot: [['pedra', 1], ['cristal', 1]], lore: 'Feito quando as montanhas ainda eram jovens. Guarda o Circo de Pedra há mil invernos.'},
  anciao: {nome: 'Krampus Ancião', render: 'krampus', kind: 'king', chefe: true, nivel: 20, hp: 105, dano: 20, vel: 2.9, xp: 6000, alcance: 3.2, cd: 1.4, escala: 3.1, raio: 2.4, alvoY: 2.8,
    moedas: [600, 800], accent: 0xc27cff, loot: [['essencia', 1], ['chifre', 1]], lore: 'O primeiro e o mais velho de todos os Krampus. Dormia no Covil desde antes da vila existir.'},
};
export const CHEFES_SELO = {alfa: 'bosque', yeti: 'lago', ancestral: 'montes'};

// grupos de inimigos que aparecem juntos nos acampamentos
export const GRUPOS = {
  lobo: ['lobo', 'lobo', 'lobo'],
  krampus: ['krampus', 'krampus', 'krampus_veloz'],
  boneco: ['boneco', 'boneco', 'lobo'],
  duende: ['duende', 'duende', 'duende'],
  golem: ['golem', 'boneco'],
  voador: ['krampus_voador', 'krampus_voador', 'krampus'],
  elite: ['krampus', 'krampus_veloz', 'krampus_voador', 'krampus'],
};
// acampamentos: [x, z, grupo]
export const ACAMPAMENTOS = [
  [-20, -70, 'lobo'], [30, -72, 'krampus'], [-40, -90, 'lobo'], [42, -100, 'lobo'], [-14, -124, 'krampus'], [28, -130, 'lobo'],
  [-70, -100, 'lobo'], [82, -110, 'krampus'], [0, -140, 'lobo'], [-36, -140, 'krampus'],
  [26, 72, 'duende'], [-28, 78, 'duende'], [38, 96, 'krampus'], [-40, 104, 'duende'], [60, 104, 'lobo'], [-70, 128, 'duende'],
  [20, 134, 'krampus'], [76, 140, 'duende'], [-12, 142, 'lobo'],
  [76, -28, 'lobo'], [86, 42, 'boneco'], [112, 48, 'boneco'], [100, -46, 'lobo'], [140, 30, 'boneco'], [118, -72, 'voador'],
  [70, -58, 'krampus'], [92, 74, 'boneco'], [104, 12, 'boneco'], [124, -16, 'boneco'],
  [-70, -20, 'krampus'], [-84, 40, 'golem'], [-100, 2, 'boneco'], [-110, 58, 'voador'], [-138, 16, 'golem'], [-118, -28, 'golem'],
  [-80, -62, 'voador'], [-140, -22, 'boneco'], [-102, 92, 'golem'], [-132, 82, 'voador'],
  [-100, -120, 'elite'], [-132, -96, 'elite'], [-96, -140, 'elite'],
];

// ------------------------------------------------------------------ personagens novos
export const NPCS = {
  vo: {nome: 'Vó Neve', papel: 'cozinheira', x: -7.4, z: 74.4,
    fig: {casaco: 0x8a2a3a, barra: 0xf4f1ea, saia: true, meia: 0x5b3a2a, bota: 0x5b3a2a, pele: 0xf0c8a5, cabelo: 0xf2f2f2, penteado: 'coque', avental: 0xf3ead6, oculos: 0xb08a4a, cachecol: [0xf3d36b, 0x8a2a3a], escala: .92},
    falas: ['Tá com frio, meu bem? Nada que um chocolate quente não resolva.', 'Na minha época a gente enfrentava Krampus com colher de pau!', 'Quem cozinha com amor nunca erra a receita.', 'Traz frutinhas e erva-doce que a Vó faz um chocolate pra você.']},
  barto: {nome: 'Seu Bartô', papel: 'mercador viajante', x: 8.6, z: 61.2,
    fig: {casaco: 0x5a3f8a, barra: 0xf3d36b, calca: 0x3b2a22, bota: 0x3b2a22, pele: 0xe0ad8a, cabelo: 0x3b2416, penteado: 'curto', chapeu: 'boina', chapeuCor: 0xb3243a, bigode: 0x3b2416, bolsa: 0x8a5a36, escala: 1},
    falas: ['Compro, vendo, troco! Só não troco a minha boina.', 'Chifre de Krampus? Pago bem! Tenho uma coleção lá em casa.', 'Rodei o mundo todo e nunca vi um Natal tão bonito quanto o do Limão.', 'Mercadoria nova chega toda hora. Volte sempre, freguês!']},
  iris: {nome: 'Íris, a caçadora', papel: 'guardiã das estradas', x: 8.8, z: 70,
    fig: {casaco: 0x2f5a3a, barra: 0xc9b48a, calca: 0x3b3f4a, bota: 0x3b2a22, pele: 0xf3cfae, cabelo: 0xc0612b, penteado: 'longo', chapeu: 'pele', chapeuCor: 0x8a6a4a, chapeuBarra: 0xe9dcc4, bolsa: 0x6b4a33, luvas: 0x6b4a33, cachecol: [0xc9b48a, 0x2f5a3a], escala: .98},
    falas: ['As estradas estão perigosas. Fique atento aos uivos.', 'O mural tem caçadas novas o tempo todo.', 'Um bom caçador conhece o terreno. Acenda os altares e você nunca se perde.', 'Os bonecos de neve atiram de longe: chegue perto e eles se atrapalham.']},
  joaquim: {nome: 'Seu Joaquim', papel: 'lenhador', x: 18.6, z: -94.6,
    fig: {casaco: 0xa33a2c, barra: 0x2b2a30, calca: 0x3b3f4a, bota: 0x3b2a22, pele: 0xd9a582, cabelo: 0x5a3a26, penteado: 'curto', chapeu: 'pele', chapeuCor: 0x6b4a33, chapeuBarra: 0x8a6a52, barba: 0x6b4a33, luvas: 0x6b4a33, escala: 1.08},
    falas: ['Machado afiado e coração quente: assim se atravessa o inverno.', 'Ouviu? São os lobos. Eles não eram bravos assim antes.', 'Essa cabana foi meu avô que levantou, tronco por tronco.', 'A Árvore Ancestral é mais velha que a vila. Vá lá rezar um pouquinho.']},
  cida: {nome: 'Dona Cida', papel: 'pescadora', x: 71.5, z: 11.5,
    fig: {casaco: 0xe2b735, barra: 0xf4f1ea, saia: true, meia: 0x2f3d55, bota: 0x2f3d55, pele: 0xc99273, cabelo: 0xb9bcc2, penteado: 'coque', chapeu: 'gorro', chapeuCor: 0x2f5f8a, chapeuBarra: 0xf4f1ea, cachecol: [0x2f5f8a, 0xf4f1ea], avental: 0x7a8592, escala: .98},
    falas: ['Peixe bom é peixe pescado com paciência.', 'O gelo tá firme, pode andar. Só cuidado que escorrega!', 'Cada peixe que eu pesco vai pra ceia de quem não tem.', 'O Yeti nunca foi de briga... alguma coisa mudou lá na toca.']},
  davi: {nome: 'Pastor Davi', papel: 'pastor de ovelhas', x: -2.6, z: 97.6,
    fig: {casaco: 0x8a6a4a, barra: 0xe9dcc4, calca: 0x5a4a3a, bota: 0x4a3328, pele: 0x8d5a3f, cabelo: 0x1f1512, penteado: 'cacheado', chapeu: 'lenco', chapeuCor: 0xd9c49a, chapeuBarra: 0xb3243a, barba: 0x1f1512, cachecol: [0xb3243a, 0xe9dcc4], escala: 1.04},
    falas: ['Foi a pastores como nós que o anjo anunciou o nascimento de Jesus.', 'Uma ovelha perdida vale a busca inteira.', 'Senta aqui na fogueira. Noite fria é melhor em companhia.', 'Esses duendes são um problema: levam tudo que brilha!']},
  tomas: {nome: 'Frei Tomás', papel: 'astrônomo', x: -121, z: 39.6,
    fig: {casaco: 0x6b4a2e, barra: 0x5a3a26, saia: true, meia: 0x3b2a22, bota: 0x3b2a22, pele: 0xf0c8a0, cabelo: 0xb9bcc2, penteado: 'careca', barba: 0xc8cbd0, sobrancelha: 0xc8cbd0, cinto: 0xe8e0c8, oculos: 0x7a5230, escala: 1.02},
    falas: ['Os céus contam a glória de Deus. Basta olhar com calma.', 'Os magos também seguiram uma estrela. Às vezes a resposta está lá em cima.', 'Aqui no alto o frio é grande, mas a vista compensa.', 'Cuidado com os golens: eles dormem de olho aberto.']},
};

// ------------------------------------------------------------------ missões secundárias
// objetivos: derrotar (alvo = tipo de inimigo ou 'krampus*'), coletar (item), altar (id), especial (id), chefe (tipo)
export const MISSOES = [
  {id: 'alem', npc: 'iris', titulo: 'Além da vila', nivel: 1,
    desc: 'Acenda os altares de luz das quatro regiões em volta da vila.',
    objetivos: [{tipo: 'altar', alvo: 'bosque', texto: 'Altar do Bosque'}, {tipo: 'altar', alvo: 'campos', texto: 'Altar dos Campos'}, {tipo: 'altar', alvo: 'lago', texto: 'Altar do Lago'}, {tipo: 'altar', alvo: 'montes', texto: 'Altar dos Montes'}],
    recompensa: {xp: 450, moedas: 120, equip: {slot: 'botas', raridade: 1}},
    falas: {
      oferta: ['Ei, você! É você que anda protegendo a Vila do Limão? Eu sou a Íris. Cuido das estradas.', 'A vila é só o começo. Lá fora tem o Bosque, os Campos de Belém, o Lago Espelhado e os Montes Gelados. E tem coisa estranha acontecendo em todos eles.', 'Em cada região há um altar de luz. Acenda os quatro: depois é só tocar num altar aceso para viajar até outro.'],
      andamento: 'Os altares ficam perto das estradas. Siga os postes de luz e as placas!',
      entrega: ['Os quatro altares acesos! Agora você pode atravessar o mundo num piscar de olhos.', 'Tome estas botas. E passe no Frei Tomás, lá no Observatório do Pico: ele anda vendo coisas no céu.'],
    }},
  {id: 'receita', npc: 'vo', titulo: 'A receita da Vó', nivel: 1,
    desc: 'Leve 5 frutinhas vermelhas e 3 erva-doces para a Vó Neve.',
    objetivos: [{tipo: 'coletar', item: 'frutinha', qtd: 5}, {tipo: 'coletar', item: 'erva', qtd: 3}], entregarItens: true,
    recompensa: {xp: 220, itens: [['panetone', 2], ['chocolate', 2]], receita: 'panetone'},
    falas: {
      oferta: ['Ai, que bom que apareceu alguém de perna boa! Eu sou a Vó Neve.', 'Quero fazer meu panetone de Natal para o grupo de jovens do Danilo, mas a perna não ajuda mais a andar no mato.', 'Me traz 5 frutinhas vermelhas e 3 erva-doces? Os arbustos ficam no Bosque e nos Campos.'],
      andamento: 'Frutinhas nos arbustos com bolinhas vermelhas; erva-doce nas moitinhas de flor branca. Chegue perto e colete!',
      entrega: ['Que frutinhas lindas! Toma, dois panetones quentinhos e um chocolate pra viagem.', 'E vou te ensinar a receita: agora você também sabe fazer panetone. É só ter farinha do moinho!'],
    }},
  {id: 'chocolate', npc: 'vo', titulo: 'Chocolate para o grupo', nivel: 3, requer: ['receita'],
    desc: 'Cozinhe 5 chocolates quentes e entregue à Vó Neve, para o grupo de jovens.',
    objetivos: [{tipo: 'coletar', item: 'chocolate', qtd: 5}], entregarItens: true,
    recompensa: {xp: 380, moedas: 60, equip: {slot: 'gorro', raridade: 2}},
    falas: {
      oferta: ['Os jovens do Danilo vão ensaiar a noite toda. Já pensou num chocolate quente pra cada um?', 'Faz 5 chocolates na cozinha ou numa fogueira e traz pra mim. Eu levo lá pro palco.'],
      andamento: 'Duas frutinhas e uma erva-doce dão um chocolate. A cozinha fica aqui do meu lado!',
      entrega: ['Hmm, cheirinho de Natal! Os meninos vão adorar.', 'Esse gorro eu tricotei pensando em você. Use, que esquenta as ideias!'],
    }},
  {id: 'lenha', npc: 'joaquim', titulo: 'Lenha para a Missa do Galo', nivel: 2,
    desc: 'Junte 8 madeiras de pinheiro nos troncos caídos do Bosque.',
    objetivos: [{tipo: 'coletar', item: 'madeira', qtd: 8}], entregarItens: true,
    recompensa: {xp: 260, moedas: 60, itens: [['chocolate', 2]]},
    falas: {
      oferta: ['Opa! Gente nova no bosque. Sou o Joaquim, lenhador desde que me entendo por gente.', 'Todo ano eu levo a lenha da fogueira da Missa do Galo. Mas com esses lobos rondando, não tô conseguindo trabalhar.', 'Me ajuda a juntar 8 madeiras dos troncos caídos? Eles ficam espalhados pelo bosque.'],
      andamento: 'Troncos caídos, cobertos de neve. Chegue perto e colete.',
      entrega: ['Isso dá uma fogueira de respeito! A Missa do Galo vai ser quentinha este ano.', 'Toma um chocolate da Vó pra você. E fica de olho: os lobos estão cada vez mais perto.'],
    }},
  {id: 'lobos', npc: 'joaquim', titulo: 'Uivos na mata', nivel: 3, requer: ['lenha'],
    desc: 'Derrote 6 lobos de gelo no Bosque.',
    objetivos: [{tipo: 'derrotar', alvo: 'lobo', qtd: 6}],
    recompensa: {xp: 420, moedas: 70, equip: {slot: 'luvas', raridade: 1}},
    falas: {
      oferta: ['Os lobos do bosque sempre foram tranquilos. Agora estão com os olhos azuis, brilhando, e atacam qualquer um.', 'Afaste 6 deles daqui, pode ser? Cuidado: andam em grupo.'],
      andamento: 'Lobo ataca em bando. Recue, use o Cristal para congelar e não deixe cercarem você.',
      entrega: ['Ufa, o bosque já está mais calmo.', 'Mas ouvi um uivo diferente vindo da Clareira do Uivo... um uivo grande demais.'],
    }},
  {id: 'alfa', npc: 'joaquim', titulo: 'O Lobo Alfa Prateado', nivel: 6, requer: ['lobos'],
    desc: 'Enfrente o Lobo Alfa Prateado na Clareira do Uivo.',
    objetivos: [{tipo: 'chefe', alvo: 'alfa', qtd: 1, texto: 'Derrote o Lobo Alfa na Clareira do Uivo'}],
    recompensa: {xp: 1000, moedas: 150, lendario: 'coroa_alfa', selo: 'bosque'},
    falas: {
      oferta: ['O Alfa Prateado era o guardião deste bosque. Meu avô dizia que ele protegia os viajantes perdidos.', 'Se ele está bravo, é porque alguma coisa congelou o coração dele. Vá até a Clareira do Uivo, a oeste, e liberte o velho guardião.'],
      andamento: 'A Clareira do Uivo fica a oeste da cabana, no fim da trilha. Quando ele uivar, corra: chama a matilha!',
      entrega: ['Você conseguiu! E olhe: ele não foi embora bravo. Foi embora em paz.', 'Ele deixou isto para trás. Um selo de luz verde... e essa coroa. Acho que é sua agora.'],
    }},
  {id: 'pesca', npc: 'cida', titulo: 'Pescaria de Natal', nivel: 4,
    desc: 'Pesque 3 peixes nos buracos do Lago Espelhado.',
    objetivos: [{tipo: 'especial', alvo: 'pesca', qtd: 3, texto: 'Peixes pescados'}],
    recompensa: {xp: 320, moedas: 50, itens: [['peixe_assado', 2]]},
    falas: {
      oferta: ['Boa noite, viajante! Eu sou a Cida. Pesco aqui desde menina.', 'Estou juntando peixe para a ceia de Natal das famílias que não têm. Me ajuda a pescar 3?', 'Os buracos no gelo ficam ali na frente do píer. Segure a linha no peixe até ele cansar!'],
      andamento: 'Quando o peixe puxar, mantenha a faixa verde em cima dele. Paciência!',
      entrega: ['Que beleza de peixe! Vai dar ceia para muita gente.', 'Toma, assei dois para você. Peixe assado dá força para a caminhada.'],
    }},
  {id: 'bonecos', npc: 'cida', titulo: 'Bonecos bagunceiros', nivel: 7, requer: ['pesca'],
    desc: 'Derrote 6 bonecos de neve bravos em volta do lago.',
    objetivos: [{tipo: 'derrotar', alvo: 'boneco', qtd: 6}],
    recompensa: {xp: 600, moedas: 90, equip: {slot: 'cachecol', raridade: 2}},
    falas: {
      oferta: ['Alguém fez bonecos de neve emburrados no lago e eles ganharam vida! Ficam jogando bola de neve em todo mundo.', 'Derrote 6 deles, por favor. Dica de pescadora: eles são lentos. Chegue perto e não pare de se mexer.'],
      andamento: 'Bola de neve vem em arco: dê um passo para o lado (ou use a esquiva) quando eles levantarem o braço.',
      entrega: ['O lago voltou a ficar sossegado. Obrigada!', 'Mas os bonecos vieram da Toca do Yeti, do outro lado do lago... Ele nunca fez isso.'],
    }},
  {id: 'yeti', npc: 'cida', titulo: 'O Yeti do Lago', nivel: 10, requer: ['bonecos'],
    desc: 'Vá até a Toca do Yeti e acalme o guardião do lago.',
    objetivos: [{tipo: 'chefe', alvo: 'yeti', qtd: 1, texto: 'Derrote o Yeti perto da toca'}],
    recompensa: {xp: 1800, moedas: 240, lendario: 'cachecol_yeti', selo: 'lago'},
    falas: {
      oferta: ['O Yeti sempre foi o guardião do lago. Quando eu era criança, ele me tirou de um buraco no gelo!', 'Se ele está mandando bonecos bravos contra nós, alguma coisa está errada. A toca fica do outro lado, a leste. Vá com cuidado: ele pula e faz o gelo tremer.'],
      andamento: 'Quando ele erguer os braços, saia de perto: a pancada faz o chão tremer em volta dele.',
      entrega: ['Ouvi o rugido daqui... e depois silêncio. Ele está bem?', 'Um selo azul! E esse cachecol felpudo... parece que ele quis agradecer.'],
    }},
  {id: 'ovelhas', npc: 'davi', titulo: 'As ovelhas perdidas', nivel: 3,
    desc: 'Encontre as 6 ovelhas perdidas e leve até o curral.',
    objetivos: [{tipo: 'especial', alvo: 'ovelhas', qtd: 6, texto: 'Ovelhas no curral'}],
    recompensa: {xp: 450, moedas: 60, itens: [['la', 8]], equip: {slot: 'amuleto', raridade: 1}},
    falas: {
      oferta: ['Paz e bem! Sou o Davi, pastor destes campos.', 'Os Krampus espantaram o meu rebanho e 6 ovelhas se perderam pelos Campos de Belém.', 'Chegue perto de uma ovelha e chame: ela segue você. Leve até o curral, aqui do lado.'],
      andamento: 'As ovelhas têm um sininho dourado no pescoço. Se você correr demais, elas ficam para trás!',
      entrega: ['Todas de volta! O bom pastor não descansa enquanto falta uma.', 'Tome esta lã e este amuleto. Que ele proteja você como você protegeu o rebanho.'],
    }},
  {id: 'sinos', npc: 'davi', titulo: 'Os duendes ladrões', nivel: 4, requer: ['ovelhas'],
    desc: 'Recupere 5 sinos do pastor roubados pelos duendes travessos.',
    objetivos: [{tipo: 'coletar', item: 'sino_pastor', qtd: 5}], entregarItens: true,
    recompensa: {xp: 480, moedas: 150},
    falas: {
      oferta: ['Os duendes travessos levaram os sinos do meu rebanho! Sem sino, ovelha perdida não é achada.', 'Eles andam em bando pelos Campos. Derrote-os e pegue os sinos de volta: preciso de 5.'],
      andamento: 'Os duendes roubam moedas também. Derrote-os rápido e tudo volta!',
      entrega: ['Blém, blém! Que som bonito.', 'Tome estas moedas. E escute: a Gruta de Belém, aqui perto, está escura. Isso não é bom sinal.'],
    }},
  {id: 'gruta', npc: 'davi', titulo: 'A luz da gruta', nivel: 5, requer: ['sinos'],
    desc: 'Acenda as 4 lanternas da Gruta de Belém.',
    objetivos: [{tipo: 'especial', alvo: 'lanternas', qtd: 4, texto: 'Lanternas acesas'}],
    recompensa: {xp: 650, moedas: 80, talento: 1, bencao: 'belem'},
    falas: {
      oferta: ['Todo Natal, os pastores acendem as lanternas da Gruta de Belém, lembrando a noite em que Jesus nasceu numa manjedoura.', 'Este ano o vento frio do Ancião apagou todas. Você acende as 4 para nós?'],
      andamento: 'A gruta fica a oeste do acampamento. As lanternas estão em volta da manjedoura.',
      entrega: ['Olhe só a gruta iluminada... Parece aquela primeira noite.', 'Receba a Bênção de Belém. Daqui em diante, você aprende mais com cada passo que dá.'],
    }},
  {id: 'selos', npc: 'tomas', titulo: 'Os Selos do Inverno', nivel: 6,
    desc: 'Reúna os três selos de luz dos guardiões: Bosque, Lago e Montes.',
    objetivos: [{tipo: 'especial', alvo: 'selos', qtd: 3, texto: 'Selos reunidos'}],
    recompensa: {xp: 1200, moedas: 200},
    falas: {
      oferta: ['Seja bem-vindo ao Observatório! Sou o Frei Tomás. Passo as noites olhando o céu.', 'Há semanas as estrelas estão estranhas. Uma sombra fria se espalha a partir do noroeste: do Covil do Krampus.', 'Lá dorme o Krampus Ancião, o primeiro de todos. Ele acordou e congelou o coração dos guardiões desta terra: o Alfa do Bosque, o Yeti do Lago e o Golem Ancestral dos Montes.', 'O portão do Covil só abre com os três selos de luz que os guardiões guardam. Liberte os guardiões e traga os selos.'],
      andamento: 'O Alfa fica na Clareira do Uivo, o Yeti na toca do lago e o Golem no Circo de Pedra. Fale com quem mora perto de cada um.',
      entrega: ['Os três selos! Verde do bosque, azul do lago, branco da montanha.', 'Agora o portão do Covil vai se abrir para você. Descanse, prepare-se... e me procure quando estiver pronto.'],
    }},
  {id: 'cristais', npc: 'tomas', titulo: 'Cristais para o telescópio', nivel: 9,
    desc: 'Traga 6 cristais de gelo para consertar a lente do telescópio.',
    objetivos: [{tipo: 'coletar', item: 'cristal', qtd: 6}], entregarItens: true,
    recompensa: {xp: 560, moedas: 100, equip: {slot: 'amuleto', raridade: 2}},
    falas: {
      oferta: ['A lente do meu telescópio rachou com o frio. Preciso de 6 cristais de gelo para fazer uma nova.', 'A Mina de Cristal, a sudeste daqui, tem bastante. Os golens também carregam.'],
      andamento: 'Cristais brilham em azul nas pedras dos Montes. Chegue perto e colete.',
      entrega: ['Que cristais puros! Agora sim vou enxergar longe.', 'Um amuleto de presente. Diz a tradição que o cristal guarda a luz das estrelas.'],
    }},
  {id: 'estrela', npc: 'tomas', titulo: 'Seguindo a estrela', nivel: 11, requer: ['cristais'],
    desc: 'Acenda os 3 faróis de cristal das montanhas em menos de 3 minutos.',
    objetivos: [{tipo: 'especial', alvo: 'farois', qtd: 3, texto: 'Faróis acesos'}],
    recompensa: {xp: 900, moedas: 120, talento: 1, bencao: 'estrela'},
    falas: {
      oferta: ['Os magos do Oriente seguiram uma estrela até Belém. Eu quero que você siga três!', 'Há três faróis de cristal nos picos em volta. Se acenderem juntos, iluminam o céu e eu consigo ver de onde vem a sombra.', 'Mas a luz dura pouco: você terá 3 minutos para acender os três. Pronto? A contagem começa quando acender o primeiro.'],
      andamento: 'Os faróis ficam no alto dos morros: um ao sul, um a oeste e um ao norte daqui. O tempo começa no primeiro!',
      entrega: ['Vi! A estrela brilhou e mostrou o caminho: a sombra vem mesmo do Covil.', 'Você ganhou a Bênção da Estrela. E agora eu sei fazer a Coroa de Estrelas, se você trouxer pedra estelar para a oficina.'],
    }},
  {id: 'golem', npc: 'tomas', titulo: 'O Golem Ancestral', nivel: 14, requer: ['estrela'],
    desc: 'Enfrente o Golem Ancestral no Circo de Pedra.',
    objetivos: [{tipo: 'chefe', alvo: 'ancestral', qtd: 1, texto: 'Derrote o Golem Ancestral no Circo de Pedra'}],
    recompensa: {xp: 2600, moedas: 300, lendario: 'manoplas_golem', selo: 'montes'},
    falas: {
      oferta: ['O Golem Ancestral guarda o Circo de Pedra, ao sul da mina, há mil invernos. É o mais forte dos guardiões.', 'Quando as runas das pedras acenderem, ele vai acordar. Cuidado com os estilhaços de gelo: eles voam em círculo. Procure os espaços entre eles!'],
      andamento: 'Estilhaços saem em roda: fique no vão entre eles. E não fique parado quando ele erguer os punhos.',
      entrega: ['A montanha suspirou de alívio. Eu senti daqui!', 'O selo branco das montanhas... e manoplas de gelo ancestral. Use bem, criança.'],
    }},
  {id: 'anciao', npc: 'tomas', titulo: 'O Krampus Ancião', nivel: 18, requer: ['selos'],
    desc: 'Abra o portão do Covil do Krampus e enfrente o Krampus Ancião.',
    objetivos: [{tipo: 'chefe', alvo: 'anciao', qtd: 1, texto: 'Derrote o Krampus Ancião no Covil'}],
    recompensa: {xp: 6000, moedas: 1000, lendario: 'medalha_nicolau', titulo: 'Lenda do Limão'},
    falas: {
      oferta: ['Chegou a hora. Os três selos vão abrir o portão do Covil, a noroeste, no fim da trilha dos Montes.', 'O Ancião é velho, forte e muito sozinho. Mas lembre: o Natal é luz que chega justamente onde está mais escuro.', 'Vá com fé. Eu vou rezar por você daqui do alto.'],
      andamento: 'O Covil fica a noroeste. Leve chocolate, velas e chá: a luta é longa.',
      entrega: ['Eu vi do telescópio: a sombra sumiu e as estrelas voltaram a brilhar!', 'Você é a Lenda do Limão. Tome a Medalha de São Nicolau, o santo que deu origem ao Papai Noel. Ela é sua por direito.'],
    }},
];

// caçadas do mural da Íris (sorteadas)
export const CACADAS = [
  {alvo: 'lobo', regiao: 'bosque', qtd: [6, 10], texto: q => `Derrote ${q} lobos de gelo`},
  {alvo: 'krampus', qtd: [8, 12], texto: q => `Derrote ${q} Krampus fora da vila`},
  {alvo: 'duende', regiao: 'campos', qtd: [5, 8], texto: q => `Derrote ${q} duendes travessos`},
  {alvo: 'boneco', regiao: 'lago', qtd: [4, 7], texto: q => `Derrote ${q} bonecos de neve bravos`, nivel: 6},
  {alvo: 'golem', regiao: 'montes', qtd: [3, 5], texto: q => `Derrote ${q} golens de gelo`, nivel: 9},
  {alvo: 'krampus_voador', qtd: [4, 6], texto: q => `Derrote ${q} Krampus voadores`, nivel: 6},
  {coleta: 'cristal', qtd: [5, 8], texto: q => `Entregue ${q} cristais de gelo`, nivel: 8},
  {coleta: 'madeira', qtd: [6, 10], texto: q => `Entregue ${q} madeiras de pinheiro`},
  {coleta: 'peixe', qtd: [3, 5], texto: q => `Entregue ${q} peixes do lago`, nivel: 4},
  {coleta: 'pelo', qtd: [6, 10], texto: q => `Entregue ${q} pelos de fera`},
];

export const BENCAOS = {
  bosque: {nome: 'Bênção do Bosque', desc: '+1 ponto de talento e +10 de energia máxima.'},
  belem: {nome: 'Bênção de Belém', desc: '+10% de experiência.'},
  estrela: {nome: 'Bênção da Estrela', desc: '+5% de crítico.'},
};

export const TITULOS = {
  aprendiz: 'Aprendiz de magia', explorador: 'Explorador das Terras do Limão', guardiao_bosque: 'Amigo do Bosque', amigo_lago: 'Amigo do Lago',
  escalador: 'Rei da Montanha', pastor: 'Bom Pastor', pescador: 'Pescador de Natal', artesao: 'Mestre Artesão', cacador: 'Caçador da Íris', lenda: 'Lenda do Limão',
};
