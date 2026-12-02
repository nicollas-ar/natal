(() => {
  'use strict';
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)],
    pages = $$('.spread'),
    select = $('#chapters');
  let page = 0,
    audio = null,
    sound = false;
  const store = {
    get(k) {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch {}
    }
  };
  function tone(freq = 523) {
    if (!sound) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      const o = audio.createOscillator(),
        g = audio.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.06, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.22);
      o.connect(g);
      g.connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + 0.24);
    } catch {}
  }
  $('#jogo').addEventListener('chime', (e) => tone(e.detail));
  if ($('#sound')) $('#sound').onclick = () => {
    sound = !sound;
    $('#sound').setAttribute('aria-pressed', String(sound));
    $('#sound').textContent = sound ? '♫ Som ligado' : '♫ Som';
    tone();
  };
  if (select) pages.forEach((p, i) => {
    const o = document.createElement('option');
    o.value = i;
    o.textContent = (i ? i + ' · ' : '') + p.dataset.title;
    select.append(o);
  });
  const volume = $('#volume');
  const compact = matchMedia('(max-width:740px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const hint = $('#turnHint');
  const root = document.documentElement;
  let clearTurn = () => {};
  let views = [];
  let view = 0;

  // números de página no pé de cada folha, como num livro impresso
  let folio = 0;
  pages.forEach((p, i) => {
    if (!i) return;
    p.querySelectorAll(':scope > .paper').forEach((paper) => {
      const n = document.createElement('span');
      n.className = 'folio';
      n.setAttribute('aria-hidden', 'true');
      n.textContent = ++folio;
      paper.append(n);
    });
  });

  const papers = (spread) => [...spread.children].filter((c) => c.classList.contains('paper'));

  // No computador cada "vista" é o livro aberto (duas folhas);
  // no celular cada folha é uma página própria, do tamanho da tela.
  function buildViews() {
    views = [];
    pages.forEach((spread, s) => {
      const pp = papers(spread);
      if (!compact.matches || pp.length < 2) return views.push({ s, el: spread });
      // texto (explicação) primeiro, depois o desenho/atividade
      pp.forEach((el) => views.push({ s, el }));
    });
  }

  // ---------- tamanho fixo do livro: todas as páginas iguais e dentro da tela ----------
  function medirLivro() {
    const topo = volume.getBoundingClientRect().top + window.scrollY;
    const alto = window.innerHeight;
    const folga = compact.matches ? 10 : 22;
    const h = Math.max(compact.matches ? 380 : 440, Math.min(alto - topo - folga, compact.matches ? 2000 : 780));
    root.style.setProperty('--altura-livro', Math.floor(h) + 'px');
  }

  // se o conteúdo não couber, reduz tudo um pouquinho (como um leitor de e-book)
  function ajustar(caixa, filhos) {
    if (!caixa || caixa.classList.contains('game-paper')) return;
    const kids = [...filhos.children].filter((k) => !k.classList.contains('folio'));
    kids.forEach((k) => (k.style.zoom = ''));
    let z = 1;
    while (caixa.scrollHeight > caixa.clientHeight + 1 && z > 0.66) {
      z = +(z - 0.04).toFixed(2);
      kids.forEach((k) => (k.style.zoom = z));
    }
  }
  function ajustarVisiveis() {
    const v = views[view];
    if (!v) return;
    if (v.el.classList.contains('cover-spread')) return ajustar(v.el, v.el.querySelector('.cover-inner'));
    (v.el.classList.contains('paper') ? [v.el] : papers(v.el)).forEach((p) => ajustar(p, p));
  }
  let reajuste = 0;
  const reajustar = () => {
    if (pages[page]?.dataset.playing === 'true') return;
    cancelAnimationFrame(reajuste);
    reajuste = requestAnimationFrame(ajustarVisiveis);
  };

  function show(v) {
    pages.forEach((p, i) => {
      p.classList.toggle('active', i === v.s);
      p.inert = i !== v.s;
    });
    papers(pages[v.s]).forEach((pp) => pp.classList.toggle('visivel', !compact.matches || pp === v.el));
    ajustarVisiveis();
  }

  // ---------- virada de página ----------
  function imprint(el) {
    const copy = el.cloneNode(true);
    copy.removeAttribute('id');
    copy.classList.remove('turn-under');
    copy.classList.add('active', 'visivel');
    copy.inert = true;
    copy.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    copy.querySelectorAll('.paper').forEach((x) => x.classList.add('visivel'));
    const originals = el.querySelectorAll('canvas');
    copy.querySelectorAll('canvas').forEach((c, i) => {
      try {
        c.getContext('2d').drawImage(originals[i], 0, 0);
      } catch {}
    });
    return copy;
  }
  function rectIn(el) {
    const r = el.getBoundingClientRect(),
      p = volume.getBoundingClientRect();
    return { left: r.left - p.left, top: r.top - p.top, width: r.width, height: r.height };
  }
  function layer(cls, r, content) {
    const d = document.createElement('div');
    d.className = cls;
    d.style.left = r.left + 'px';
    d.style.top = r.top + 'px';
    d.style.width = r.width + 'px';
    d.style.height = r.height + 'px';
    d.setAttribute('aria-hidden', 'true');
    d.inert = true;
    if (content) d.append(content);
    volume.append(d);
    return d;
  }
  function face(side, content, fold) {
    const f = document.createElement('div');
    f.className = 'turn-face ' + side + (content ? '' : ' blank');
    if (content) f.append(content);
    const shade = document.createElement('i');
    shade.className = 'turn-shade';
    shade.style.background =
      'linear-gradient(to ' + (fold === 'left' ? 'right' : 'left') +
      ',#2a180abb,#2a180a40 18%,#2a180a10 55%,#fff2 100%)';
    f.append(shade);
    return [f, shade];
  }

  // fotografa a página atual ANTES de trocar
  function prepararVirada(from, to, dir) {
    const fromPP = papers(from.el), toPP = papers(to.el);
    const pair = !compact.matches && from.el !== to.el && fromPP.length === 2 && toPP.length === 2;
    if (pair) {
      const src = fromPP[dir > 0 ? 1 : 0], stay = fromPP[dir > 0 ? 0 : 1];
      return { pair, rSrc: rectIn(src), rStay: rectIn(stay), front: imprint(src), stay: imprint(stay) };
    }
    return { pair, r: rectIn(from.el), img: imprint(from.el) };
  }

  function virar(prep, to, dir) {
    const forward = dir > 0;
    const anims = [];
    const extras = [];
    let rect, front, back = null, origin = 'left', from = 0, end;
    if (prep.pair) {
      rect = prep.rSrc;
      front = prep.front;
      back = imprint(papers(to.el)[forward ? 0 : 1]);
      origin = forward ? 'left' : 'right';
      end = forward ? -180 : 180;
      extras.push(layer('turn-under-layer', prep.rStay, prep.stay));
      const land = { ...rect, left: rect.left + (forward ? -rect.width : rect.width) };
      const cast = layer('turn-cast ' + (forward ? 'to-left' : 'to-right'), land);
      const reveal = layer('turn-cast ' + (forward ? 'to-right' : 'to-left'), rect);
      extras.push(cast, reveal);
      anims.push(
        cast.animate([{ opacity: 0 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: 820, easing: 'ease-in-out', fill: 'forwards' }),
        reveal.animate([{ opacity: 1 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }], { duration: 820, easing: 'ease-out', fill: 'forwards' })
      );
    } else if (forward) {
      // a página atual levanta pela lombada e sai pela esquerda, mostrando a próxima
      rect = prep.r;
      front = prep.img;
      end = -104;
    } else {
      // a página anterior volta por cima da atual
      extras.push(layer('turn-under-layer', prep.r, prep.img));
      rect = rectIn(to.el);
      front = imprint(to.el);
      from = -104;
      end = 0;
    }
    const leaf = layer('turn-sheet', rect);
    leaf.style.transformOrigin = origin + ' center';
    const [f1, frontShade] = face('front', front, origin);
    const [f2, backShade] = face('back', back, origin === 'left' ? 'right' : 'left');
    leaf.append(f1, f2);
    // ponto de vista no meio da área do livro
    volume.style.perspectiveOrigin = '50% ' + Math.round(volume.clientHeight / 2) + 'px';

    const duration = prep.pair ? 820 : 700;
    const easing = prep.pair ? 'cubic-bezier(.42,.06,.24,1)' : 'cubic-bezier(.45,.1,.3,1)';
    const frames = [
      { transform: 'rotateY(' + from + 'deg)' },
      { transform: 'rotateY(' + (from + end) / 2 + 'deg) scale(1.012)', offset: 0.5 },
      { transform: 'rotateY(' + end + 'deg)' }
    ];
    if (!prep.pair) {
      frames[1].offset = 0.55;
      frames[1].transform = 'rotateY(' + (forward ? -62 : -42) + 'deg) scale(1.01)';
      frames[0].opacity = forward ? 1 : 0;
      frames[1].opacity = 1;
      frames[2].opacity = forward ? 0 : 1;
    }
    const flip = leaf.animate(frames, { duration, easing, fill: 'forwards' });
    anims.push(flip);
    const first = from === 0 ? frontShade : backShade;
    const last = from === 0 ? backShade : frontShade;
    anims.push(
      first.animate([{ opacity: 0.05 }, { opacity: 0.9, offset: 0.5 }, { opacity: 0.9 }], { duration, easing, fill: 'forwards' }),
      last.animate([{ opacity: 0.9 }, { opacity: 0.9, offset: 0.5 }, { opacity: 0 }], { duration, easing, fill: 'forwards' })
    );
    const cleanup = () => {
      anims.forEach((a) => {
        a.onfinish = null;
        a.cancel();
      });
      leaf.remove();
      extras.forEach((x) => x.remove());
      clearTurn = () => {};
    };
    clearTurn = cleanup;
    flip.onfinish = cleanup;
  }

  function showHint() {
    if (!hint || store.get('natal-dica-virar')) return;
    store.set('natal-dica-virar', '1');
    hint.textContent = compact.matches
      ? 'Toque no lado direito da página para avançar e no esquerdo para voltar.'
      : 'Toque na página da direita para avançar e na da esquerda para voltar.';
    hint.hidden = false;
    requestAnimationFrame(() => hint.classList.add('show'));
    setTimeout(() => {
      hint.classList.remove('show');
      setTimeout(() => (hint.hidden = true), 450);
    }, 4500);
  }

  function goView(index, animate = true) {
    const i = Math.max(0, Math.min(views.length - 1, Number(index) || 0));
    const from = views[view],
      to = views[i];
    const dir = Math.sign(i - view);
    clearTurn();
    let prep = null;
    if (animate && dir && from && !reduced.matches && volume.animate) prep = prepararVirada(from, to, dir);
    if (from && from.s !== to.s) pages[from.s].dispatchEvent(new Event('bookleave'));
    view = i;
    page = to.s;
    show(to);
    if (prep) virar(prep, to, dir);
    const next = pages[page];
    if (next.id === 'mensagem' && !$('#letterScore').hidden)
      $('#letterTitle').focus({ preventScroll: true });
    if (select) select.value = page;
    $('#prev').disabled = view === 0;
    $('#next').disabled = view === views.length - 1;
    volume.classList.toggle('at-end', view === views.length - 1);
    store.set('natal-page', next.id);
    try {
      history.replaceState(null, '', '#' + next.id);
    } catch {}
    if (view) showHint();
  }

  // ir para um capítulo (índice do livro aberto)
  function goSpread(s, animate = true) {
    s = Math.max(0, Math.min(pages.length - 1, Number(s) || 0));
    let i = views.findIndex((v) => v.s === s);
    // a mensagem final do jogo fica na folha da ilustração
    if (pages[s].id === 'mensagem' && !$('#letterScore').hidden)
      i = Math.max(i, views.findIndex((v) => v.s === s && v.el.classList?.contains('final-art')));
    // voltar ao jogo depois da partida: direto para a folha do jogo
    if (pages[s].id === 'jogo' && !$('#fimJogo').hidden)
      i = Math.max(i, views.findIndex((v) => v.s === s && v.el.classList?.contains('game-paper')));
    goView(i, animate);
  }
  const navigate = goSpread;

  function relayout() {
    const s = page;
    const atual = views[view] && views[view].el;
    buildViews();
    let i = views.findIndex((v) => v.el === atual);
    if (i < 0) i = views.findIndex((v) => v.s === s);
    view = Math.max(0, i);
    medirLivro();
    show(views[view]);
    volume.classList.toggle('at-end', view === views.length - 1);
  }

  document.body.classList.add('js-ready');
  buildViews();
  medirLivro();
  compact.addEventListener('change', relayout);
  window.addEventListener('resize', () => {
    medirLivro();
    reajustar();
  });
  document.fonts?.ready.then(reajustar);
  if (select) select.onchange = () => goSpread(select.value);
  $('#prev').onclick = () => goView(view - 1);
  $('#next').onclick = () => goView(view + 1);
  $$('[data-next]').forEach((b) => (b.onclick = () => goView(view + 1)));
  $$('[data-goto]').forEach((b) => (b.onclick = () => goSpread(b.dataset.goto)));

  // virar a página tocando nela: direita avança, esquerda volta
  const INTERATIVO = 'button,a,input,select,textarea,label,summary,canvas,form,#skyPage,[contenteditable]';
  volume.addEventListener('click', (e) => {
    // conteúdo que muda (respostas, quiz...) pode precisar de novo ajuste
    setTimeout(reajustar, 30);
    if (e.defaultPrevented || e.button !== 0 || e.target.closest(INTERATIVO)) return;
    const spread = pages[page];
    if (!spread.contains(e.target) || spread.dataset.playing === 'true') return;
    if (view === 0) return goView(1);
    const r = spread.getBoundingClientRect();
    const limite = compact.matches ? 0.35 : 0.5;
    goView(view + (e.clientX - r.left < r.width * limite ? -1 : 1));
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input,select,button,canvas,dialog') || pages[page].dataset.playing === 'true' ||
      document.querySelector('dialog[open]'))
      return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      goView(view + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });
  let touch = null;
  $('#volume').addEventListener(
    'touchstart',
    (e) => {
      touch = null;
      if (e.target.closest('button,canvas,input,select,a')) return;
      touch = [e.touches[0].clientX, e.touches[0].clientY];
    },
    { passive: true }
  );
  $('#volume').addEventListener(
    'touchend',
    (e) => {
      if (!touch) return;
      let dx = e.changedTouches[0].clientX - touch[0],
        dy = e.changedTouches[0].clientY - touch[1];
      touch = null;
      if (Math.abs(dx) > 75 && Math.abs(dx) > Math.abs(dy) * 1.5)
        goView(view + (dx < 0 ? 1 : -1));
    },
    { passive: true }
  );
  $('#volume').addEventListener('touchcancel', () => (touch = null));
  const candles = [
    'Esperança: confie nas promessas de Deus.',
    'Paz: procure reconciliar-se com alguém.',
    'Alegria: agradeça pelos pequenos presentes da vida.',
    'Amor: faça um gesto concreto de caridade.'
  ];
  $$('[data-candle]').forEach(
    (b) =>
      (b.onclick = () => {
        b.setAttribute('aria-pressed', 'true');
        $('#candleText').textContent = candles[+b.dataset.candle];
        tone(440 + 100 * +b.dataset.candle);
      })
  );
  let stop = 0;
  const stops = [
    'Maria e José partem de Nazaré. Agora siga pelo caminho.',
    'A viagem continua. Procure Belém.',
    'Chegaram a Belém! A história continua na próxima página.'
  ];
  $$('[data-stop]').forEach(
    (b) =>
      (b.onclick = () => {
        if (+b.dataset.stop !== stop) {
          $('#mapText').textContent = 'Siga as pistas na ordem: ' + (stop + 1) + '.';
          return;
        }
        $('#mapText').textContent = stops[stop];
        b.disabled = true;
        stop++;
        tone();
        if (stop === 3)
          setTimeout(() => {
            stop = 0;
            $$('[data-stop]').forEach((x) => (x.disabled = false));
          }, 1500);
      })
  );
  for (const [name, target] of [
    ['figure', 'figureText'],
    ['gift', 'giftText'],
    ['orn', 'ornText'],
    ['country', 'countryText']
  ])
    $$('[data-' + name + ']').forEach(
      (b) =>
        (b.onclick = () => {
          $('#' + target).textContent = b.dataset[name];
          b.setAttribute('aria-pressed', 'true');
          tone();
        })
    );
  $$('[data-choice]').forEach((group) =>
    group.querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', 'false');
      b.onclick = () => {
        group
          .querySelectorAll('button')
          .forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        group.parentElement.querySelector('[data-feedback]').textContent =
          'Sua escolha: ' + b.dataset.answer + '.';
        store.set('natal-' + group.dataset.choice, b.dataset.answer);
        tone();
      };
      if (store.get('natal-' + group.dataset.choice) === b.dataset.answer) b.click();
    })
  );
  $('#share').onclick = async () => {
    const url = location.origin + location.pathname.replace(/\/jogo$/, '/') + '#convite';
    const text = $('#share').dataset.texto || 'O que é o Natal?';
    try {
      if (navigator.share) await navigator.share({ title: 'Convite · Peça de Natal', text, url });
      else {
        await navigator.clipboard.writeText(text + ' ' + url);
        $('#shareText').textContent = 'Convite copiado! É só colar no WhatsApp.';
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      $('#shareText').textContent = text + ' ' + url;
    }
  };
  const aliases = {
    indice: 'advento',
    'papai-noel': 'simbolos',
    curiosidades: 'simbolos',
    palavras: 'mensagem',
    fim: 'convite',
    peca: 'convite',
    teatro: 'convite',
    'pagina-8': 'jogo',
    'pagina-3': 'historia'
  };
  function initial() {
    const hash = location.hash.slice(1);
    const id = aliases[hash] || hash || (location.pathname.endsWith('/jogo') ? 'jogo' : 'capa');
    return Math.max(
      0,
      pages.findIndex((p) => p.id === id)
    );
  }
  window.addEventListener('hashchange', () => goSpread(initial(), false));
  goSpread(initial(), false);
  window.scrollTo(0, 0);
  new MutationObserver(reajustar).observe(volume, { subtree: true, childList: true, characterData: true, attributeFilter: ['hidden'] });
})();
