(() => {
  // O livro é navegado por "página" (cada face): 0 = capa, 1 = verso da capa, ..., última = contracapa.
  // No computador mostramos duas páginas por vez; no celular (body.single), uma só.
  const leaves = Array.from(document.querySelectorAll('.leaf'));
  const total = leaves.length;            // nº de folhas
  const LAST = total * 2 - 1;             // índice da última página (contracapa)
  const shift = document.getElementById('bookShift');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const menu = document.getElementById('menu');
  const menuToggle = document.getElementById('menuToggle');
  const menuButtons = Array.from(menu.querySelectorAll('[data-goto]'));
  const pagerLabel = document.getElementById('pagerLabel');
  const pagerDots = document.getElementById('pagerDots');
  const swipeHint = document.getElementById('swipeHint');
  const frame = document.getElementById('natalGame');
  const GAME_PAGE = 8;
  const STAGGER_MS = 140;
  const FLIP_MS = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--flip-time')) * 1000 || 1200;
  const mq = window.SINGLE_MQ || matchMedia('(max-width: 760px)');

  const faces = leaves.flatMap((leaf) => [leaf.querySelector('.front'), leaf.querySelector('.back')]);
  const titles = faces.map((f, i) => {
    if (i === 0) return 'Capa';
    if (i === LAST) return 'Contracapa';
    const h = f.querySelector('h2');
    return h ? h.textContent.replace(/[^\p{L}\p{N}\s:?!,.-]/gu, '').trim() : `Página ${i}`;
  });

  // Número no rodapé de cada página de papel
  faces.forEach((f, i) => {
    if (!f.classList.contains('page')) return;
    const n = document.createElement('span');
    n.className = 'folio';
    n.textContent = i;
    f.appendChild(n);
  });

  // Bolinhas de progresso
  for (let i = 0; i <= LAST; i++) pagerDots.appendChild(document.createElement('i'));
  const dots = Array.from(pagerDots.children);

  let page = 0;     // página atual (no modo duplo: a da direita, ou a contracapa)
  let spread = 0;   // nº de folhas viradas

  const isSingle = () => document.body.classList.contains('single');
  const spreadOf = (p) => (p % 2 === 0 ? p / 2 : (p + 1) / 2);
  const restingZ = (i, flipped) => (flipped ? i + 1 : total - i);

  function flipLeaf(i, flipped) {
    const leaf = leaves[i];
    clearTimeout(leaf._timer);
    leaf.style.zIndex = 100 + restingZ(i, flipped);
    leaf.classList.toggle('flipped', flipped);
    leaf._timer = setTimeout(() => { leaf.style.zIndex = restingZ(i, flipped); }, FLIP_MS);
  }

  function setSpread(target) {
    const from = spread;
    if (target === from) return;
    spread = target;
    if (target > from) {
      for (let i = from, n = 0; i < target; i++, n++) setTimeout(() => flipLeaf(i, true), n * STAGGER_MS);
    } else {
      for (let i = from - 1, n = 0; i >= target; i--, n++) setTimeout(() => flipLeaf(i, false), n * STAGGER_MS);
    }
  }

  // No modo duplo, a "página atual" é sempre a da direita do par aberto
  const normalize = (p) => (isSingle() ? p : Math.min(LAST, spreadOf(p) * 2 - (spreadOf(p) === total ? 1 : 0)));

  function visiblePages() {
    if (isSingle()) return [page];
    if (spread === 0) return [0];
    if (spread === total) return [LAST];
    return [spread * 2 - 1, spread * 2];
  }

  function updateUI() {
    let state;
    if (isSingle()) state = page % 2 === 0 ? (page === 0 ? 'closed-front' : 'right') : (page === LAST ? 'closed-back' : 'left');
    else state = spread === 0 ? 'closed-front' : spread === total ? 'closed-back' : 'open';
    shift.dataset.state = state;

    const vis = visiblePages();
    prevBtn.disabled = vis[0] === 0;
    nextBtn.disabled = vis[vis.length - 1] === LAST;
    faces.forEach((f, i) => f.toggleAttribute('inert', !vis.includes(i)));

    // Jogo só carrega quando a página dele está à vista (economiza bateria no celular)
    if (vis.includes(GAME_PAGE)) { if (!frame.getAttribute('src')) frame.src = frame.dataset.src; }
    else if (frame.getAttribute('src')) frame.removeAttribute('src');

    const top = vis[vis.length - 1];
    let activeBtn = null;
    menuButtons.forEach((b) => { if (Number(b.dataset.goto) <= top) activeBtn = b; });
    menuButtons.forEach((b) => b.classList.toggle('active', b === activeBtn));

    pagerLabel.textContent = vis.length === 2 ? `Páginas ${vis[0]}–${vis[1]}` : (top === 0 || top === LAST ? titles[top] : `Página ${top} de ${LAST - 1}`);
    dots.forEach((d, i) => d.classList.toggle('on', vis.includes(i)));
  }

  // Endereço de cada página (#pagina-3, #jogo...): dá para recarregar ou mandar o link de um capítulo
  const ALIASES = { capa: 0, indice: 2, historia: 3, simbolos: 4, 'papai-noel': 5, curiosidades: 6, mundo: 7, jogo: 8, palavras: 9, mensagem: 10, fim: LAST };
  function pageFromHash() {
    const h = decodeURIComponent(location.hash.slice(1)).toLowerCase();
    if (h in ALIASES) return ALIASES[h];
    const m = /^pagina-(\d+)$/.exec(h);
    return m ? Number(m[1]) : null;
  }
  function writeHash() {
    const url = page === 0 ? location.pathname + location.search : `#pagina-${page}`;
    try { history.replaceState(null, '', url); } catch (e) { /* ignore */ }
  }

  function goTo(target, { instant = false } = {}) {
    target = normalize(Math.max(0, Math.min(LAST, target)));
    if (target === page && spreadOf(target) === spread) return;
    page = target;
    if (instant) {
      // abre direto na página pedida, sem animar todas as folhas
      document.body.classList.add('no-anim');
      spread = spreadOf(page);
      leaves.forEach((leaf, i) => { leaf.classList.toggle('flipped', i < spread); leaf.style.zIndex = restingZ(i, i < spread); });
      requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('no-anim')));
    } else {
      setSpread(spreadOf(page));
    }
    updateUI();
    writeHash();
    hideHint();
  }

  const step = (dir) => {
    if (isSingle()) return goTo(page + dir);
    // modo duplo: avança/volta um par de páginas
    goTo(Math.max(0, Math.min(total, spread + dir)) * 2);
  };

  // Clique/toque na página
  leaves.forEach((leaf, i) => {
    leaf.style.zIndex = restingZ(i, false);
    leaf.addEventListener('click', (e) => {
      if (e.target.closest('button, a, iframe, input')) return;
      if (isSingle()) {
        const r = leaf.getBoundingClientRect();
        // tocar no terço esquerdo volta; no resto, avança
        step(e.clientX - r.left < r.width * 0.3 && page > 0 ? -1 : 1);
      } else {
        goTo(leaf.classList.contains('flipped') ? i * 2 : (i + 1) * 2);
      }
    });
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-goto]');
    if (!btn) return;
    goTo(Number(btn.dataset.goto));
    closeMenu();
  });

  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Home') goTo(0);
    else if (e.key === 'End') goTo(LAST);
    else if (e.key === 'Escape') closeMenu();
  });

  // Arrastar o dedo (só gestos mais horizontais que verticais, para não atrapalhar a rolagem)
  let t0 = null;
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || (e.target.closest && e.target.closest('.menu'))) { t0 = null; return; }
    t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!t0) return;
    const dx = e.changedTouches[0].clientX - t0.x;
    const dy = e.changedTouches[0].clientY - t0.y;
    const fast = Date.now() - t0.t < 600;
    t0 = null;
    if (Math.abs(dx) > (fast ? 40 : 70) && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  // Menu
  function closeMenu() {
    menu.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }
  menuToggle.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('pointerdown', (e) => {
    if (menu.classList.contains('open') && !e.target.closest('.menu, .menu-toggle')) closeMenu();
  });

  // Dica de arrastar (só no celular, só na primeira visita)
  let hintTimer = null;
  function hideHint() { swipeHint.classList.remove('show'); clearTimeout(hintTimer); }
  try {
    if (isSingle() && !localStorage.getItem('natalDicaVista')) {
      setTimeout(() => { if (page === 0) swipeHint.classList.add('show'); }, 900);
      hintTimer = setTimeout(hideHint, 6500);
      localStorage.setItem('natalDicaVista', '1');
    }
  } catch (e) { /* armazenamento indisponível */ }

  // Girar o celular / redimensionar troca entre uma e duas páginas
  mq.addEventListener('change', () => {
    document.body.classList.toggle('single', mq.matches);
    page = normalize(page);
    setSpread(spreadOf(page));
    updateUI();
  });

  // Compartilhar
  const shareBtn = document.getElementById('shareBtn');
  const shareFeedback = document.getElementById('shareFeedback');
  if (shareBtn) shareBtn.addEventListener('click', async () => {
    const data = {
      title: 'O que é o Natal? 🎄',
      text: 'Olha que legal este livro de Natal da Paróquia Santo Antônio do Limão, com um jogo no final!',
      url: location.origin + '/',
    };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(`${data.text} ${data.url}`);
      shareFeedback.textContent = 'Link copiado! Agora é só colar no WhatsApp. 💚';
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      window.open(`https://wa.me/?text=${encodeURIComponent(`${data.text} ${data.url}`)}`, '_blank', 'noopener');
    }
  });

  window.addEventListener('hashchange', () => { const p = pageFromHash(); if (p !== null) goTo(p); });

  updateUI();
  const startPage = pageFromHash();
  if (startPage) goTo(startPage, { instant: true });
})();
