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
  let clearTurn = () => {};

  function imprint(paper) {
    const copy = paper.cloneNode(true);
    copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    copy.querySelectorAll('canvas').forEach((el, index) => {
      const original = paper.querySelectorAll('canvas')[index];
      el.getContext('2d').drawImage(original, 0, 0);
    });
    return copy;
  }

  function turn(previous, next, direction) {
    if (reduced.matches || !previous.animate) return;
    const before = [...previous.children];
    const after = [...next.children];
    const single = compact.matches || before.length !== 2 || after.length !== 2;
    previous.inert = true;
    previous.classList.add('turn-under');
    let leaf;
    let animation;
    if (single) {
      previous.style.transformOrigin = direction > 0 ? 'left center' : 'right center';
      animation = previous.animate(
        [
          { transform: 'rotateY(0)', opacity: 1 },
          { transform: 'rotateY(' + -direction * 22 + 'deg)', opacity: 0.87, offset: 0.48 },
          { transform: 'rotateY(' + -direction * 70 + 'deg)', opacity: 0 }
        ],
        { duration: 420, easing: 'cubic-bezier(.35,.05,.24,1)', fill: 'forwards' }
      );
    } else {
      const source = before[direction > 0 ? 1 : 0];
      const destination = after[direction > 0 ? 0 : 1];
      const rect = source.getBoundingClientRect();
      const parent = volume.getBoundingClientRect();
      leaf = document.createElement('div');
      leaf.className = 'turn-sheet ' + (direction > 0 ? 'forward' : 'backward');
      leaf.style.left = rect.left - parent.left + 'px';
      leaf.style.top = rect.top - parent.top + 'px';
      leaf.style.width = rect.width + 'px';
      leaf.style.height = rect.height + 'px';
      leaf.inert = true;
      leaf.setAttribute('aria-hidden', 'true');
      for (const [side, paper] of [
        ['front', source],
        ['back', destination]
      ]) {
        const face = document.createElement('div');
        face.className = 'turn-face ' + side;
        face.append(imprint(paper));
        leaf.append(face);
      }
      volume.append(leaf);
      previous.style.clipPath = direction > 0 ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)';
      const endHeight = destination.getBoundingClientRect().height;
      animation = leaf.animate(
        [
          { transform: 'rotateY(0deg)', height: rect.height + 'px' },
          { transform: 'rotateY(' + -direction * 87 + 'deg)', offset: 0.48 },
          { transform: 'rotateY(' + -direction * 180 + 'deg)', height: endHeight + 'px' }
        ],
        { duration: 620, easing: 'cubic-bezier(.4,.04,.22,1)', fill: 'forwards' }
      );
    }
    const cleanup = () => {
      animation.onfinish = null;
      animation.cancel();
      leaf?.remove();
      previous.classList.remove('turn-under');
      previous.style.removeProperty('clip-path');
      previous.style.removeProperty('transform-origin');
      clearTurn = () => {};
    };
    clearTurn = cleanup;
    animation.onfinish = cleanup;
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
    $('#pageLabel').textContent = page
      ? page + ' / ' + (pages.length - 1) + ' · ' + next.dataset.title
      : 'Capa';
    $('#progress').value = page;
    store.set('natal-page', next.id);
    try {
      history.replaceState(null, '', '#' + next.id);
    } catch {}
    if (scroll && compact.matches)
      $('#main').scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  document.body.classList.add('js-ready');
  select.onchange = () => navigate(select.value);
  $('#prev').onclick = () => navigate(page - 1);
  $('#next').onclick = () => navigate(page + 1);
  $$('[data-next]').forEach((b) => (b.onclick = () => navigate(page + 1)));
  $$('[data-goto]').forEach((b) => (b.onclick = () => navigate(b.dataset.goto)));
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input,select,button,canvas') || pages[page].dataset.playing === 'true')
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
