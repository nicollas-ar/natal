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
  let phase = 'idle',
    wave = 0,
    score = 0,
    lives = 3,
    hits = 0,
    answers = [];
  let targets = [],
    shots = [],
    sparks = [],
    angle = 0,
    aim = 0,
    cooldown = 0,
    spawn = 0;
  let pointer = null,
    frameId = 0,
    last = 0,
    clock = 0,
    session = 0,
    ticket = null;
  const keys = new Set(),
    letterKey = 'natal-canhao-carta-1';
  const goal = () => 5 + wave;
  const MAX_TIROS = 2; // luzes no ar ao mesmo tempo
  const MAX_VIDAS = 4;
  const tone = (hz) => bookPage.dispatchEvent(new CustomEvent('chime', { detail: hz }));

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

  function cloud(o) {
    const palette = {
      cloud: ['#859697', '#495d60'],
      gold: ['#edc876', '#8a6631'],
      green: ['#98b99a', '#486b55'],
      storm: ['#5f6b7a', '#2c3540'],
      cracked: ['#7d8996', '#3a4652']
    };
    const [fill, outline] = palette[o.kind];
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.beginPath();
    ctx.moveTo(-17, 9);
    ctx.bezierCurveTo(-35, 6, -27, -12, -15, -9);
    ctx.bezierCurveTo(-11, -27, 10, -24, 15, -10);
    ctx.bezierCurveTo(33, -12, 35, 10, 18, 10);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = outline;
    ctx.stroke();
    if (o.kind === 'green') {
      ctx.fillStyle = '#fff5da';
      ctx.fillRect(-2, -10, 4, 12);
      ctx.fillRect(-6, -6, 12, 4);
    }
    if (o.kind === 'gold') star(ctx, 0, -4, 8, '#fff6cb');
    if (o.kind === 'storm' || o.kind === 'cracked') {
      // raio desenhado na nuvem de tempestade
      ctx.beginPath();
      ctx.moveTo(2, -14);
      ctx.lineTo(-5, -1);
      ctx.lineTo(1, -1);
      ctx.lineTo(-4, 10);
      ctx.lineTo(6, -4);
      ctx.lineTo(0, -4);
      ctx.closePath();
      ctx.fillStyle = o.kind === 'storm' ? '#f4c542' : '#f7e2a0';
      ctx.fill();
    }
    ctx.restore();
  }
  function paint() {
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(background, 0, 0, W, H);
    if (phase === 'idle') cloud({ x: 208, y: 125, kind: 'cloud' });
    targets.forEach(cloud);
    ctx.lineCap = 'round';
    for (const s of shots) {
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 0.021, s.y - s.vy * 0.021);
      ctx.lineTo(s.x, s.y);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#c48238';
      ctx.stroke();
      star(ctx, s.x, s.y, 7, '#fff5bd');
    }
    for (const p of sparks) {
      ctx.globalAlpha = Math.min(1, p.life * 3);
      star(ctx, p.x, p.y, 3.8, p.color);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(base.x, base.y);
    ctx.rotate(angle);
    ctx.translate(0, Math.max(0, cooldown - 0.06) * 55);
    ctx.fillStyle = '#346756';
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
    if (cooldown > 0.11) star(ctx, 0, -38, (9 * (cooldown - 0.11)) / 0.05, '#ecc264');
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
  function hud() {
    $('#wave').textContent = wave + 1 + '/' + questions.length;
    $('#score').textContent = score;
    $('#lives').textContent = lives;
    $('#waveProgress').max = goal();
    $('#waveProgress').value = hits;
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
  function shoot() {
    if (cooldown > 0 || shots.length >= MAX_TIROS) return;
    const dx = Math.sin(angle),
      dy = -Math.cos(angle);
    shots.push({ x: base.x + dx * 33, y: base.y + dy * 33, vx: dx * 540, vy: dy * 540 });
    cooldown = 0.3;
  }
  function newCloud(first = false) {
    const r = Math.random();
    let kind = 'cloud';
    if (!first) {
      if (r < 0.06 && lives < MAX_VIDAS) kind = 'green';
      else if (r < 0.2) kind = 'gold';
      else if (wave >= 2 && r < 0.2 + Math.min(0.3, wave * 0.05)) kind = 'storm';
    }
    const speed = 38 + wave * 7.5 + Math.random() * 14;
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
  function burst(o, color) {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      sparks.push({
        x: o.x,
        y: o.y,
        vx: Math.cos(a) * 65,
        vy: Math.sin(a) * 65,
        life: 0.42,
        color
      });
    }
  }
  function step(dt) {
    clock += dt;
    cooldown = Math.max(0, cooldown - dt);
    aim = clamp(
      aim + (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * 2 * dt,
      -1.37,
      1.37
    );
    angle += (aim - angle) * (1 - Math.exp(-22 * dt));
    if (pointer !== null || keys.has(' ')) shoot();
    spawn -= dt;
    if (spawn <= 0) {
      newCloud();
      spawn = Math.max(0.62, 1.3 - wave * 0.1) * (0.8 + Math.random() * 0.4);
    }
    for (const o of targets) {
      o.y += o.speed * dt;
      o.x = clamp(o.x + Math.sin(clock * 1.7 * o.sway + o.drift) * dt * (14 + wave * 6), 28, W - 28);
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const index = targets.findIndex(
        (o) => ((s.x - o.x) / 25) ** 2 + ((s.y - o.y + 4) / 18) ** 2 <= 1
      );
      if (index >= 0 && targets[index].hp > 1) {
        // primeira luz só racha a nuvem de tempestade
        const o = targets[index];
        o.hp--;
        o.kind = 'cracked';
        o.speed *= 1.15;
        shots.splice(i, 1);
        burst(o, '#7d8996');
        tone(420);
      } else if (index >= 0) {
        const [o] = targets.splice(index, 1);
        shots.splice(i, 1);
        hits++;
        score += o.kind === 'gold' ? 30 : o.kind === 'cracked' ? 25 : 10;
        if (o.kind === 'green') lives = Math.min(MAX_VIDAS, lives + 1);
        burst(o, '#aa7428');
        tone(580 + hits * 46);
        hud();
        if (hits >= goal()) {
          showQuiz();
          return;
        }
      } else if (s.y < -10 || s.x < -10 || s.x > W + 10) shots.splice(i, 1);
    }
    for (let i = targets.length - 1; i >= 0; i--) {
      if (targets[i].y < skyline) continue;
      const [o] = targets.splice(i, 1);
      burst(o, '#8f4438');
      lives--;
      hud();
      if (!lives) {
        finish();
        return;
      }
    }
    for (const p of sparks) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    sparks = sparks.filter((p) => p.life > 0);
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
  function play() {
    setPhase('playing');
    last = performance.now();
    $('#begin').textContent = 'Pausar';
    $('#gameStatus').textContent =
      'Ilumine ' + goal() + ' nuvens para abrir a pergunta ' + (wave + 1) + '.';
    canvas.focus({ preventScroll: true });
    if (matchMedia('(max-width:740px)').matches)
      canvas.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    frameId = requestAnimationFrame(frame);
  }
  function pause() {
    if (phase !== 'playing') return;
    setPhase('paused');
    $('#begin').textContent = 'Continuar partida';
    $('#gameStatus').textContent = 'Partida pausada.';
  }
  function nextWave() {
    targets = [];
    shots = [];
    sparks = [];
    hits = 0;
    spawn = 1.1;
    cooldown = 0;
    angle = aim = 0;
    newCloud(true);
    hud();
    play();
  }
  function showQuiz() {
    setPhase('quiz');
    canvas.hidden = true;
    $('#begin').hidden = true;
    $('#quiz').hidden = false;
    $('#gameStatus').textContent = '';
    $('#answerFeedback').textContent = '';
    $('#continueWave').hidden = true;
    $('#questionNumber').textContent = 'Pergunta ' + (wave + 1) + ' de ' + questions.length;
    const [q, opts, correct] = questions[wave];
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
        answers.push(right);
        if (right) score += 50;
        else lives = Math.max(1, lives - 1);
        tone(right ? 880 : 330);
        hud();
        for (const [i, b] of [...$('#answers').children].entries()) {
          b.disabled = true;
          if (i === correct) b.classList.add('correct');
          else if (i === index) b.classList.add('missed');
        }
        $('#answerFeedback').textContent = right
          ? 'Acertou! +50 pontos.'
          : 'A resposta é ' + opts[correct] + '. Você perdeu uma vida.';
        $('#continueWave').hidden = false;
        $('#continueWave').textContent =
          wave === questions.length - 1 ? 'Abrir minha mensagem de Natal →' : 'Próxima etapa →';
        $('#continueWave').focus({ preventScroll: true });
      };
      $('#answers').append(button);
    });
    $('#question').focus({ preventScroll: true });
  }
  $('#continueWave').onclick = () => {
    if (phase !== 'answered') return;
    $('#quiz').hidden = true;
    $('#begin').hidden = false;
    canvas.hidden = false;
    if (wave === questions.length - 1) {
      finish();
      $('#readLetter').click();
    } else {
      wave++;
      nextWave();
    }
  };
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
      ? 'Você acertou ' +
        count +
        ' de ' +
        result.length +
        ' ' +
        (result.length === 1 ? 'pergunta respondida.' : 'perguntas respondidas.')
      : 'Sua caminhada está começando.';
    $('#letterScore').hidden = false;
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(letterKey));
    if (
      Array.isArray(saved) &&
      saved.length <= questions.length &&
      saved.every((v) => typeof v === 'boolean')
    )
      letter(saved);
  } catch {}
  function finish() {
    setPhase('ended');
    targets = [];
    shots = [];
    sparks = [];
    paint();
    letter(answers);
    try {
      sessionStorage.setItem(letterKey, JSON.stringify(answers));
    } catch {}
    $('#backToScore').hidden = false;
    $('#begin').hidden = false;
    $('#begin').textContent = 'Jogar novamente';
    $('#gameStatus').textContent =
      (lives ? 'O caminho até Belém está iluminado!' : 'A partida terminou.') +
      ' Você fez ' +
      score +
      ' pontos.';
    $('#readLetter').hidden = false;
    $('#saveform').hidden = !ticket;
    $('#readLetter').focus({ preventScroll: true });
  }
  async function start() {
    const current = ++session;
    ticket = null;
    wave = 0;
    score = 0;
    lives = 3;
    answers = [];
    clock = 0;
    $('#backToScore').hidden = true;
    $('#readLetter').hidden = true;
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
      if (phase === 'ended') $('#saveform').hidden = !ticket;
    } catch {
      if (current === session)
        $('#savefeedback').textContent = 'O ranking está indisponível. A aventura continua.';
    }
  }
  $('#begin').onclick = () => {
    if (phase === 'playing') pause();
    else if (phase === 'paused') play();
    else start();
  };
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
  $('#saveform').onsubmit = async (e) => {
    e.preventDefault();
    if (!ticket || phase !== 'ended') return;
    const btn = $('#saveform button'),
      s = session;
    btn.disabled = true;
    try {
      const r = await fetch('/api/ranking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: $('#playername').value, pontos: score, bilhete: ticket })
      });
      const d = await r.json();
      if (s !== session) return;
      if (!r.ok) throw Error(d.erro || 'Não foi possível salvar.');
      $('#savefeedback').textContent = 'Pontuação salva! Posição: ' + d.posicao;
      $('#saveform').hidden = true;
      ticket = null;
    } catch (err) {
      if (s === session) {
        $('#savefeedback').textContent = err.message;
        btn.disabled = false;
      }
    }
  };
  paint();
  hud();
})();
