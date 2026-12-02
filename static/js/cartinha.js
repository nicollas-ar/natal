(() => {
  'use strict';
  const dialog = document.getElementById('cartinha');
  if (!dialog) return;
  const formNome = document.getElementById('cartinhaNome');
  const carta = document.getElementById('carta');
  const texto = document.getElementById('cartaTexto');
  const ps = document.getElementById('cartaPs');
  const peca = dialog.dataset.peca || '';
  let dados = { nome: '', pontos: 0, etapa: 1 };
  let ultima = -1;

  // 10 cartinhas de São Nicolau para uma criança
  const CARTAS = [
    [
      'Aqui quem escreve é São Nicolau. Lá em Mira, onde fui bispo, eu gostava de deixar presentes escondidinhos para quem precisava, sem ninguém saber quem tinha deixado. Sabe por quê? Porque o amor de verdade não precisa de aplauso.',
      'Então tenho uma missão secreta para você: neste Natal, faça uma gentileza escondida para alguém da sua casa. Arrume alguma coisa sem ninguém pedir ou deixe um bilhetinho carinhoso debaixo do travesseiro. Ninguém precisa saber que foi você. Jesus vai saber, e vai sorrir.'
    ],
    [
      'Eu vi você lá no canhão de Belém, abrindo o céu nuvem por nuvem para a estrela aparecer! Que coragem!',
      'Na vida também tem dias nublados: quando alguém está triste, quando as coisas dão errado. Nesses dias, você pode ser uma luzinha. Um abraço, uma palavra boa ou uma ajuda pequena já espantam muita nuvem. Promete que vai ser luz para alguém esta semana?'
    ],
    [
      'Quando eu era menino, aprendi que dá para conversar com Deus como quem conversa com um amigo muito querido. Não precisa de palavras difíceis!',
      'Hoje à noite, antes de dormir, conte para Jesus como foi o seu dia: o que deixou você feliz, o que foi difícil e por quem você quer rezar. Ele adora ouvir você. E, se quiser, reze também por mim, que eu rezo por você lá do céu.'
    ],
    [
      'Na noite de Natal, olhe bem para cada pessoa que estiver à mesa com você. Cada uma é um presente que Deus colocou na sua vida, até aquela que às vezes implica com você!',
      'Que tal dizer para cada uma delas uma coisa de que você gosta nela? Pode parecer pouco, mas é o tipo de presente que ninguém esquece e que não cabe em nenhum embrulho.'
    ],
    [
      'Você já reparou que no presépio todo mundo está olhando para o mesmo lugar? Maria, José, os pastores, os magos e até os animais olham para o Menino Jesus. Ele é o centro de tudo!',
      'Neste Natal, procure um presépio, em casa ou na igreja, e conte para alguém menor que você a história de cada personagem. Você vai ver como é bonito ensinar o que aprendeu neste livro.'
    ],
    [
      'Vou contar uma história minha: uma vez, deixei escondido saquinhos de moedas de ouro na casa de um pai que passava muita necessidade com suas três filhas. Foi uma das maiores alegrias da minha vida!',
      'Você não precisa de ouro para fazer isso. Olhe seus brinquedos, livros e roupas e separe alguma coisa em bom estado para doar a quem precisa. Quando a gente partilha, o coração fica do tamanho do presépio: cabe todo mundo.'
    ],
    [
      'Você sabia que Jesus é chamado de Príncipe da Paz? Por isso o Natal é o melhor momento para fazer as pazes.',
      'Se você brigou com um irmão, um primo ou um amigo, que tal dar o primeiro passo? Um "me desculpa" ou um "vamos brincar?" pode consertar muita coisa. Ser corajoso é isso: escolher o amor mesmo quando é difícil.'
    ],
    [
      'Tenho um desafio para você: amanhã, diga "obrigado" pelo menos cinco vezes, e de coração! Pela comida, por quem ajudou você, pelo seu cobertor quentinho, pela sua família...',
      'Quem aprende a agradecer descobre que já ganhou muitos presentes antes mesmo do Natal chegar. E não se esqueça de agradecer a Deus pelo maior presente de todos: Jesus.'
    ],
    [
      'Os mais velhos guardam histórias lindas, sabia? Neste Natal, sente pertinho dos seus avós, ou de alguém mais velho que você conhece, e peça para contarem como era o Natal quando eram crianças.',
      'Ouça com atenção, dê um abraço bem apertado e, se puder, faça um desenho para eles. Para quem já viveu muito, um tempinho seu vale mais que qualquer presente de loja.'
    ],
    [
      'Fiquei sabendo de uma notícia muito boa: a sua paróquia vai apresentar a Peça de Natal' + (peca ? ', ' + peca : '') + '! Que tal ir com a sua família?',
      'Lá você vai ver Maria, José, os pastores e os anjos ganhando vida no palco. Preste bastante atenção na manjedoura e, quando o Menino Jesus aparecer, faça uma oração bem baixinho, só entre vocês dois. E não se esqueça do seu vale-foto com o elenco!'
    ]
  ];

  const ler = (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  const guardar = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  };

  function sortear() {
    let i;
    do i = Math.floor(Math.random() * CARTAS.length);
    while (i === ultima && CARTAS.length > 1);
    ultima = i;
    guardar('natal-ultima-carta', String(i));
    return CARTAS[i];
  }
  function mostrarCarta() {
    const [a, b] = sortear();
    const nome = (dados.nome || '').trim();
    texto.replaceChildren();
    const ola = document.createElement('p');
    ola.className = 'carta-ola';
    ola.textContent = nome ? 'Olá, ' + nome + '!' : 'Olá, querida criança!';
    texto.append(ola);
    for (const par of [a, b]) {
      const p = document.createElement('p');
      p.textContent = par;
      texto.append(p);
    }
    if (dados.pontos > 0) {
      ps.textContent =
        'P.S.: ' + Math.round(dados.pontos).toLocaleString('pt-BR') + ' pontos no canhão de Belém e chegou à etapa ' +
        dados.etapa + '. Que pontaria!';
      ps.hidden = false;
    } else ps.hidden = true;
    formNome.hidden = true;
    carta.hidden = false;
    carta.classList.remove('abrindo');
    void carta.offsetWidth;
    carta.classList.add('abrindo');
    carta.scrollTop = 0;
    dialog.scrollTop = 0;
    carta.focus({ preventScroll: true });
  }
  function abrir(detalhe) {
    dados = { nome: '', pontos: 0, etapa: 1, ...detalhe };
    if (!dados.nome) dados.nome = ler('natal-nome') || '';
    ultima = Number(ler('natal-ultima-carta') ?? -1);
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open', '');
    document.body.classList.add('com-dialogo');
    if (dados.nome) mostrarCarta();
    else {
      carta.hidden = true;
      formNome.hidden = false;
      setTimeout(() => formNome.elements.nome.focus({ preventScroll: true }), 60);
    }
  }
  function fechar() {
    if (dialog.close) dialog.close();
    else dialog.removeAttribute('open');
  }
  dialog.addEventListener('close', () => document.body.classList.remove('com-dialogo'));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) fechar();
  });
  dialog.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', fechar));
  dialog.querySelector('[data-outra-carta]').addEventListener('click', mostrarCarta);
  formNome.addEventListener('submit', (e) => {
    e.preventDefault();
    dados.nome = formNome.elements.nome.value.trim().slice(0, 30);
    if (dados.nome) guardar('natal-nome', dados.nome);
    mostrarCarta();
  });
  document.addEventListener('cartinha', (e) => abrir(e.detail || {}));
})();
