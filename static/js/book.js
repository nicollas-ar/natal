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
  $('#sound').onclick = () => {
    sound = !sound;
    $('#sound').setAttribute('aria-pressed', String(sound));
    $('#sound').textContent = sound ? '♫ Som ligado' : '♫ Som';
    tone();
  };
  pages.forEach((p, i) => {
    const o = document.createElement('option');
    o.value = i;
    o.textContent = (i ? i + ' · ' : '') + p.dataset.title;
    select.append(o);
  });
  const volume = $('#volume');
  const compact = matchMedia('(max-width:740px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const hint = $('#turnHint');
  let clearTurn = () => {};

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

  // cópia "impressa" de uma folha (ou do livro aberto) para a folha que vira
  function imprint(el) {
    const copy = el.cloneNode(true);
    copy.removeAttribute('id');
    copy.removeAttribute('style');
    copy.classList.remove('turn-under');
    copy.classList.add('active');
    copy.inert = true;
    copy.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    const originals = el.querySelectorAll('canvas');
    copy.querySelectorAll('canvas').forEach((c, i) => {
      try {
        c.getContext('2d').drawImage(originals[i], 0, 0);
      } catch {}
    });
    return copy;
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

  function box(el, rect, parent, cls) {
    el.className = cls;
    el.style.left = rect.left - parent.left + 'px';
    el.style.top = rect.top - parent.top + 'px';
    el.style.width = rect.width + 'px';
    el.style.height = rect.height + 'px';
    el.setAttribute('aria-hidden', 'true');
    volume.append(el);
    return el;
  }

  function turn(previous, next, direction) {
    if (reduced.matches || !volume.animate) return;
    const forward = direction > 0;
    const pair = !compact.matches && previous.children.length >= 2 && next.children.length >= 2 &&
      previous.children[1].classList.contains('paper') && next.children[1].classList.contains('paper');
    const parent = volume.getBoundingClientRect();
    previous.classList.add('turn-under');
    const leaf = document.createElement('div');
    const extras = [];
    const anims = [];
    let from = 0, to, origin, rect, frontContent, backContent, endHeight;

    if (pair) {
      // livro aberto: só a folha da direita (ou da esquerda) vira sobre a lombada
      const source = previous.children[forward ? 1 : 0];
      const dest = next.children[forward ? 0 : 1];
      rect = source.getBoundingClientRect();
      frontContent = imprint(source);
      backContent = imprint(dest);
      origin = forward ? 'left' : 'right';
      to = forward ? -180 : 180;
      endHeight = dest.getBoundingClientRect().height;
      previous.style.clipPath = forward ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)';
      // sombras sobre as páginas de baixo
      const land = { left: rect.left + (forward ? -rect.width : rect.width), top: rect.top, width: rect.width, height: rect.height };
      const cast = box(document.createElement('div'), land, parent, 'turn-cast ' + (forward ? 'to-left' : 'to-right'));
      const reveal = box(document.createElement('div'), rect, parent, 'turn-cast ' + (forward ? 'to-right' : 'to-left'));
      extras.push(cast, reveal);
      anims.push(
        cast.animate([{ opacity: 0 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: 820, easing: 'ease-in-out', fill: 'forwards' }),
        reveal.animate([{ opacity: 1 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }], { duration: 820, easing: 'ease-out', fill: 'forwards' })
      );
    } else if (forward) {
      // celular / capa: a página inteira vira para a esquerda
      rect = previous.getBoundingClientRect();
      frontContent = imprint(previous);
      origin = 'left';
      to = -104;
      previous.classList.remove('turn-under');
    } else {
      // voltando: a página anterior volta por cima da atual
      rect = next.getBoundingClientRect();
      backContent = null;
      frontContent = imprint(next);
      origin = 'left';
      from = -104;
      to = 0;
    }

    box(leaf, rect, parent, 'turn-sheet');
    leaf.style.transformOrigin = origin + ' center';
    leaf.inert = true;
    const [front, frontShade] = face('front', frontContent, origin);
    const [back, backShade] = face('back', backContent, origin === 'left' ? 'right' : 'left');
    leaf.append(front, back);

    // o olho do leitor fica no meio da tela, não no meio do livro (que no celular é bem comprido)
    volume.style.perspectiveOrigin = '50% ' + Math.round(innerHeight / 2 - parent.top) + 'px';
    const duration = pair ? 820 : 700;
    const easing = pair ? 'cubic-bezier(.42,.06,.24,1)' : 'cubic-bezier(.45,.1,.3,1)';
    const mid = (from + to) / 2;
    const frames = [
      { transform: 'rotateY(' + from + 'deg)' },
      { transform: 'rotateY(' + mid + 'deg) scale(1.012)', offset: 0.5 },
      { transform: 'rotateY(' + to + 'deg)' }
    ];
    if (pair) {
      frames[0].height = rect.height + 'px';
      frames[2].height = endHeight + 'px';
    } else {
      // página inteira: levanta pela lombada e sai (ou chega) pela esquerda
      frames[1].offset = 0.55;
      frames[0].opacity = forward ? 1 : 0;
      frames[1].opacity = 1;
      frames[2].opacity = forward ? 0 : 1;
      frames[1].transform = 'rotateY(' + (forward ? -62 : -42) + 'deg) scale(1.01)';
    }
    const flip = leaf.animate(frames, { duration, easing, fill: 'forwards' });
    anims.push(flip);
    // a face que aparece primeiro escurece ao subir; a outra clareia ao deitar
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
      previous.classList.remove('turn-under');
      previous.style.removeProperty('clip-path');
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

  function navigate(index, scroll = true) {
    const target = Math.max(0, Math.min(pages.length - 1, Number(index) || 0));
    const previous = pages[page],
      next = pages[target];
    clearTurn();
    if (target !== page) previous.dispatchEvent(new Event('bookleave'));
    pages.forEach((p) => {
      p.classList.toggle('active', p === next);
      p.inert = p !== next;
    });
    if (scroll && target !== page) turn(previous, next, Math.sign(target - page));
    if (next.id === 'mensagem' && !$('#letterScore').hidden)
      $('#letterTitle').focus({ preventScroll: true });
    page = target;
    select.value = page;
    $('#prev').disabled = page === 0;
    $('#next').disabled = page === pages.length - 1;
    volume.classList.toggle('at-end', page === pages.length - 1);
    store.set('natal-page', next.id);
    try {
      history.replaceState(null, '', '#' + next.id);
    } catch {}
    if (page) showHint();
    if (scroll && compact.matches && $('#main').getBoundingClientRect().top < 0)
      $('#main').scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  document.body.classList.add('js-ready');
  select.onchange = () => navigate(select.value);
  $('#prev').onclick = () => navigate(page - 1);
  $('#next').onclick = () => navigate(page + 1);
  $$('[data-next]').forEach((b) => (b.onclick = () => navigate(page + 1)));
  $$('[data-goto]').forEach((b) => (b.onclick = () => navigate(b.dataset.goto)));

  // virar a página tocando nela: direita avança, esquerda volta
  const INTERATIVO = 'button,a,input,select,textarea,label,summary,canvas,form,#quiz,[contenteditable]';
  volume.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.target.closest(INTERATIVO)) return;
    const spread = pages[page];
    if (!spread.contains(e.target) || spread.dataset.playing === 'true') return;
    if (String(window.getSelection?.() || '').trim()) return;
    if (page === 0) return navigate(1);
    const r = spread.getBoundingClientRect();
    const limite = compact.matches ? 0.35 : 0.5;
    navigate(page + (e.clientX - r.left < r.width * limite ? -1 : 1));
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input,select,button,canvas,dialog') || pages[page].dataset.playing === 'true' ||
      document.querySelector('dialog[open]'))
      return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      navigate(page + (e.key === 'ArrowRight' ? 1 : -1));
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
        navigate(page + (dx < 0 ? 1 : -1));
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
  window.addEventListener('hashchange', () => navigate(initial(), false));
  navigate(initial(), false);
})();
