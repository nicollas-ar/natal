(() => {
  const leaves = Array.from(document.querySelectorAll('.leaf'));
  const total = leaves.length;           // nº de folhas; "spread" = nº de folhas viradas (0..total)
  const shift = document.getElementById('bookShift');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const menu = document.getElementById('menu');
  const menuToggle = document.getElementById('menuToggle');
  const menuButtons = Array.from(menu.querySelectorAll('[data-goto]'));
  const STAGGER_MS = 140;                // atraso entre folhas ao pular várias páginas
  const FLIP_MS = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--flip-time')) * 1000 || 1200;

  let current = 0;

  // Folhas já viradas ficam empilhadas na esquerda (a última por cima); as demais, na direita (a primeira por cima)
  const restingZ = (i, flipped) => (flipped ? i + 1 : total - i);

  function flipLeaf(i, flipped) {
    const leaf = leaves[i];
    clearTimeout(leaf._timer);
    leaf.style.zIndex = 100 + restingZ(i, flipped); // acima das outras durante a animação
    leaf.classList.toggle('flipped', flipped);
    leaf._timer = setTimeout(() => { leaf.style.zIndex = restingZ(i, flipped); }, FLIP_MS);
  }

  function updateUI() {
    shift.dataset.state = current === 0 ? 'closed-front' : current === total ? 'closed-back' : 'open';
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current === total;

    const frame = document.getElementById("natalGame");
    if (current === 4) { if (!frame.getAttribute("src")) frame.src = frame.dataset.src; }
    else if (frame.getAttribute("src")) frame.removeAttribute("src");
    menuButtons.forEach((b) => b.classList.toggle('active', Number(b.dataset.goto) === current));
  }

  function goTo(target) {
    target = Math.max(0, Math.min(total, target));
    if (target === current) return;

    const from = current;
    current = target;

    if (target > from) {
      for (let i = from, n = 0; i < target; i++, n++) setTimeout(() => flipLeaf(i, true), n * STAGGER_MS);
    } else {
      for (let i = from - 1, n = 0; i >= target; i--, n++) setTimeout(() => flipLeaf(i, false), n * STAGGER_MS);
    }
    updateUI();
  }

  // Inicializa a pilha de folhas
  leaves.forEach((leaf, i) => {
    leaf.style.zIndex = restingZ(i, false);
    // Clique na página: direita avança, esquerda volta
    leaf.addEventListener('click', (e) => {
      if (e.target.closest('button, a')) return;
      goTo(leaf.classList.contains('flipped') ? i : i + 1);
    });
  });

  // Botões com data-goto (menu, índice, marca, etc.)
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-goto]');
    if (!btn) return;
    goTo(Number(btn.dataset.goto));
    closeMenu();
  });

  prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn.addEventListener('click', () => goTo(current + 1));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') goTo(current + 1);
    else if (e.key === 'ArrowLeft') goTo(current - 1);
    else if (e.key === 'Home') goTo(0);
    else if (e.key === 'End') goTo(total);
    else if (e.key === 'Escape') closeMenu();
  });

  // Gesto de arrastar (touch)
  let touchX = null;
  document.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) goTo(current + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // Menu mobile
  function closeMenu() {
    menu.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }
  menuToggle.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });

  updateUI();
})();
