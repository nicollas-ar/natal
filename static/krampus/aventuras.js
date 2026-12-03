// Aventuras do Papai Noel vs. Krampus:
// capítulos 3 e 4 da história (com cenas), progresso salvo por capítulo, eventos aleatórios,
// enfeites escondidos, conquistas e conversas dos jovens.
// O jogo principal (jogos/krampus.html) passa em `c` tudo o que este módulo precisa.

import {criarRuan, criarHenrique, criarNicollas, criarThabata, criarMaria, criarManuela, criarRonaldo, criarDenis, criarPadreAldo, criarBola} from './amigos.js?v=20261203s';
import {mergeParts} from './geometry.js';
import {criarFigurante, FIGURANTES, criarPresepio, criarTreno, criarRena, criarSaco} from './figurantes.js?v=20261203s';

export function criarAventuras(c) {
  const {T, scene, cam, mesh, shape, glow, glowTex, particles, sound, notice, earn, spot, V3, jogo,
    D, frenteD, ladoD, jovens, quests, questHud, questButton, questNPCs, concluirMissao,
    novoKrampus, presente, blockedForEnemy, safe, sun, pausaLeve, retomaLeve} = c;
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const distXZ = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  const ler = (k, padrao) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? padrao; } catch (e) { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // ------------------------------------------------------------------ estilos e telas
  const css = document.createElement('style');
  css.textContent = `
#capitulo{position:fixed;inset:0;z-index:12;display:grid;place-content:center;text-align:center;pointer-events:none;opacity:0}
#capitulo.on{animation:capFade 3.6s ease forwards}
#capitulo small{font:800 13px system-ui;letter-spacing:.3em;text-transform:uppercase;color:#a6e4de}
#capitulo strong{display:block;font:700 clamp(30px,6vw,58px)/1.05 Georgia,'Times New Roman',serif;color:#fff4d9;text-shadow:0 4px 30px #000c;margin-top:8px}
@keyframes capFade{0%{opacity:0;transform:scale(.96)}15%,72%{opacity:1;transform:none}100%{opacity:0}}
#eventoHud{position:absolute;z-index:3;left:50%;transform:translateX(-50%);top:118px;max-width:min(360px,60vw);padding:7px 12px;border-radius:10px;background:#3a1f4ee6;border:1px solid #f0b8ff66;color:#ffe9ff;font:700 12px system-ui;text-align:center;pointer-events:none;box-shadow:0 4px 15px #0007}
#eventoHud[hidden]{display:none}
#conquistaToast{position:fixed;z-index:25;right:max(12px,env(safe-area-inset-right));top:42%;max-width:min(300px,70vw);padding:10px 14px;border-radius:12px;background:#1d3b2fee;border:1px solid #9ff0c566;color:#eafff3;font:600 13px system-ui;box-shadow:0 8px 25px #0009;transform:translateX(130%);transition:transform .45s;pointer-events:none}
#conquistaToast.on{transform:none}
#conquistaToast b{display:block;color:#ffe08a;font-size:11px;letter-spacing:.14em;text-transform:uppercase;margin-bottom:2px}
#cartaBox,#fimHistoria{position:fixed;inset:0;z-index:22;display:grid;place-items:center;padding:16px;background:#061223c4}
#cartaBox[hidden],#fimHistoria[hidden]{display:none}
#cartaBox article{width:min(430px,100%);max-height:90dvh;overflow:auto;background:#fbf3df;color:#3a2a1e;border-radius:6px;padding:22px 22px 16px;box-shadow:0 18px 50px #000b;transform:rotate(-1.2deg);font:17px/1.5 Georgia,'Times New Roman',serif}
#cartaBox article p{margin:0 0 14px;white-space:pre-line}
#cartaBox button,#fimHistoria button,#fimHistoria a{font:700 14px system-ui;padding:11px 16px;border-radius:10px;border:0;cursor:pointer;text-decoration:none;display:inline-block}
#cartaBox button{background:#a62339;color:#fff}
#fimHistoria section{width:min(520px,100%);max-height:92dvh;overflow:auto;text-align:center;background:radial-gradient(ellipse at 50% 0%,#2c5677,#0b1a2e);border:1px solid #f4d99e66;border-radius:20px;padding:22px;box-shadow:0 20px 60px #000c;color:#e8f2f8}
#fimHistoria h2{font:700 clamp(28px,6vw,44px)/1.05 Georgia,'Times New Roman',serif;color:#fff4d9;margin:6px 0 10px}
#fimHistoria .peca{background:#ffffff12;border-radius:12px;padding:12px;margin:12px 0;color:#ffe7b0}
#fimHistoria .acoes{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
#fimHistoria .ir{background:linear-gradient(120deg,#f4d99e,#deae69);color:#211b24}
#fimHistoria .seguir{background:#22605f;color:#fff}
#historiaMenu{margin:4px 0 10px;font-size:12px;color:#c3d4df}
#historiaMenu #capMenu{display:block;color:#f4dfaa;font-weight:700;margin-bottom:4px}
#historiaMenu button{font:600 12px system-ui;padding:6px 10px;border-radius:7px;background:#3b2a3f;margin:2px 0}
#menu #conquistasMenu{margin:7px 0;color:#ccdae2;font-size:13px}
#conquistasLista{list-style:none;padding:0;margin:6px 0;display:grid;gap:4px}
#conquistasLista li{padding:6px 8px;border-radius:8px;background:#ffffff0b;opacity:.55}
#conquistasLista li.ok{opacity:1;background:#1f4b3aa8}
#conquistasLista small{display:block;color:#b9d4e5}
body:not(.playing) #eventoHud,body.cinema #eventoHud{visibility:hidden}
@media(pointer:coarse){#eventoHud{top:max(6px,env(safe-area-inset-top));font-size:11px;max-width:38vw}#conquistaToast{right:auto;left:max(8px,env(safe-area-inset-left));top:38%;transform:translateX(-130%);font-size:12px}#conquistaToast.on{transform:none}}
`;
  document.head.appendChild(css);
  const capEl = document.createElement('div'); capEl.id = 'capitulo'; capEl.innerHTML = '<div><small></small><strong></strong></div>';
  const eventoHud = document.createElement('div'); eventoHud.id = 'eventoHud'; eventoHud.hidden = true;
  const conqToast = document.createElement('div'); conqToast.id = 'conquistaToast'; conqToast.innerHTML = '<b>🏆 Conquista</b><span></span>';
  const cartaBox = document.createElement('div'); cartaBox.id = 'cartaBox'; cartaBox.hidden = true;
  cartaBox.innerHTML = '<article role="dialog" aria-modal="true"><p></p><button type="button">Guardar a cartinha</button></article>';
  const fimEl = document.createElement('div'); fimEl.id = 'fimHistoria'; fimEl.hidden = true;
  fimEl.innerHTML = '<section role="dialog" aria-modal="true"><small>✦ Fim da história ✦</small><h2>Você salvou o Natal do Limão!</h2>' +
    '<p>O presépio está montado, os jovens estão juntos e a nevasca acabou. Agora a vila é sua: continue caçando Krampus no modo livre.</p>' +
    '<div class="peca">Agora é a sua vez: venha assistir à Peça de Natal da paróquia!<br><strong id="pecaInfo"></strong></div>' +
    '<p id="fimPontos"></p><div class="acoes"><button type="button" class="seguir">Continuar jogando</button><a class="ir" href="/#convite">Ver o convite da peça</a></div></section>';
  document.body.append(capEl, eventoHud, conqToast, cartaBox, fimEl);

  fetch('/api/peca').then(r => r.ok ? r.json() : null).then(p => {
    if (p) $('pecaInfo').textContent = `${p.dia_extenso}, às ${p.hora_texto} · ${p.local}`;
  }).catch(() => {});

  // ------------------------------------------------------------------ progresso salvo
  const prog = ler('natal3d-historia-v1', {capitulo: 1, zerado: false});
  if (!Number.isInteger(prog.capitulo) || prog.capitulo < 1 || prog.capitulo > 4) prog.capitulo = 1;
  const conq = ler('natal3d-conquistas-v1', {ids: [], abates: 0, cartas: 0});
  if (!Array.isArray(conq.ids)) conq.ids = [];
  conq.abates = Number.isSafeInteger(conq.abates) ? conq.abates : 0;
  conq.cartas = Number.isSafeInteger(conq.cartas) ? conq.cartas : 0;
  const enfeitesAchados = new Set(ler('natal3d-enfeites-v1', []));

  const CONQUISTAS = [
    {id: 'primeiro', nome: 'Primeira magia', desc: 'Derrote o seu primeiro Krampus.'},
    {id: 'cacador', nome: 'Caçador de Krampus', desc: 'Derrote 100 Krampus (somando todas as partidas).'},
    {id: 'chefao', nome: 'Mais forte que o gelo', desc: 'Derrote um chefão das ondas.'},
    {id: 'combo', nome: 'Combo ×5', desc: 'Derrote 5 Krampus em sequência rápida.'},
    {id: 'onda10', nome: 'Resistente', desc: 'Chegue à onda 10.'},
    {id: 'labirinto', nome: 'Mestre do labirinto', desc: 'Ache o tesouro do labirinto.'},
    {id: 'jovens', nome: 'Líder de jovens', desc: 'Liberte os 5 jovens das gaiolas.'},
    {id: 'luz', nome: 'Luzes da vila', desc: 'Termine o capítulo 2.'},
    {id: 'presepio', nome: 'Presépio completo', desc: 'Recupere as 4 peças do presépio.'},
    {id: 'rei', nome: 'Fim da nevasca', desc: 'Derrote o Rei da Nevasca e termine a história.'},
    {id: 'ladrao', nome: 'Pega ladrão!', desc: 'Alcance o Krampus ladrão antes que ele fuja.'},
    {id: 'estrelas', nome: 'Pé de estrela', desc: 'Pegue todas as estrelas de uma chuva de estrelas.'},
    {id: 'cartas', nome: 'Carteiro do Polo Norte', desc: 'Leia 3 cartinhas perdidas.'},
    {id: 'enfeites', nome: 'Árvore completa', desc: 'Encontre os 12 enfeites escondidos.'},
    {id: 'craque', nome: 'Craque do campinho', desc: 'Faça 10 gols no campinho do Henrique.'},
    {id: 'reflexo', nome: 'Reflexo de lutador', desc: 'Complete o treino de reflexo do Ronaldo.'},
    {id: 'neve', nome: 'Rei da guerra de neve', desc: 'Vença o Ronaldo na guerra de bolas de neve.'},
    {id: 'estilista', nome: 'Olho de estilista', desc: 'Ganhe 3 estrelas na prova de figurinos do Denis.'},
    {id: 'patinador', nome: 'Patins de ouro', desc: 'Pegue os 8 flocos do desafio do lago congelado.'},
    {id: 'sino', nome: 'Toque de Natal', desc: 'Toque o sino da Capela de São José.'},
    {id: 'bencao', nome: 'Abençoado', desc: 'Receba a bênção do Padre Aldo.'},
    {id: 'historias', nome: 'Bom de conversa', desc: 'Complete as histórias de todos os personagens.'},
  ];
  let toastTimer = 0;
  function conquistar(id) {
    if (conq.ids.includes(id)) return;
    const def = CONQUISTAS.find(x => x.id === id); if (!def) return;
    conq.ids.push(id); gravar('natal3d-conquistas-v1', conq);
    conqToast.querySelector('span').textContent = def.nome;
    conqToast.classList.add('on'); toastTimer = 3.2;
    [880, 1175, 1568].forEach((f, i) => setTimeout(() => sound(f, .2), i * 110));
    earn(200); atualizarMenu();
  }

  // ------------------------------------------------------------------ menu (capítulo e conquistas)
  const card = document.querySelector('#menu .menu-card');
  const histMenu = document.createElement('div'); histMenu.id = 'historiaMenu';
  histMenu.innerHTML = '<span id="capMenu"></span><span id="enfMenu"></span><br><button type="button" id="recomecar">Recomeçar a história</button>';
  const conqMenu = document.createElement('details'); conqMenu.id = 'conquistasMenu';
  conqMenu.innerHTML = '<summary></summary><ul id="conquistasLista"></ul>';
  $('record').after(histMenu); $('quality').before(conqMenu);
  let confirmar = 0;
  $('recomecar').onclick = () => {
    if (Date.now() - confirmar > 4000) { confirmar = Date.now(); $('recomecar').textContent = 'Toque de novo para confirmar'; return; }
    prog.capitulo = 1; prog.zerado = false; gravar('natal3d-historia-v1', prog);
    for (const k of Object.keys(est)) delete est[k]; salvarEst();
    $('recomecar').textContent = 'História recomeçada ✓'; atualizarMenu();
  };

  // ------------------------------------------------------------------ capítulos
  const base = quests.length; // missões já existentes (capítulos 1 e 2)
  const CAPS = [
    {n: 1, titulo: 'O grupo de jovens', inicio: 0},
    {n: 2, titulo: 'As luzes da vila', inicio: 3},
    {n: 3, titulo: 'O presépio roubado', inicio: base},
    {n: 4, titulo: 'O Rei da Nevasca', inicio: base + 3},
  ];
  let atualizarTutMenu = null;
  function atualizarMenu() {
    atualizarTutMenu?.();
    const cap = CAPS[prog.capitulo - 1];
    $('capMenu').textContent = prog.zerado ? '✓ História concluída · modo livre' : `📖 Capítulo ${cap.n} de 4 · ${cap.titulo}`;
    $('enfMenu').textContent = `Enfeites escondidos: ${enfeitesAchados.size}/${ENFEITES.length}`;
    $('recomecar').hidden = prog.capitulo === 1 && !prog.zerado;
    if (Date.now() - confirmar > 4000) $('recomecar').textContent = prog.zerado ? 'Jogar a história de novo' : 'Recomeçar a história';
    if (typeof atualizarDiario === 'function' && $('diarioLista')) atualizarDiario();
    conqMenu.querySelector('summary').textContent = `Conquistas (${conq.ids.length}/${CONQUISTAS.length})`;
    const lista = $('conquistasLista'); lista.replaceChildren();
    for (const k of CONQUISTAS) {
      const li = document.createElement('li'), s = document.createElement('small');
      li.className = conq.ids.includes(k.id) ? 'ok' : '';
      li.textContent = (conq.ids.includes(k.id) ? '🏆 ' : '🔒 ') + k.nome; s.textContent = k.desc; li.append(s); lista.append(li);
    }
  }
  function mostrarCapitulo(n) {
    const cap = CAPS[n - 1]; if (!cap) return;
    capEl.querySelector('small').textContent = 'Capítulo ' + n;
    capEl.querySelector('strong').textContent = cap.titulo;
    capEl.classList.remove('on'); void capEl.offsetWidth; capEl.classList.add('on');
    sound(660, .5); setTimeout(() => sound(990, .6), 220);
  }

  // ------------------------------------------------------------------ palco da peça (presépio)
  // Procura um lugar livre atrás do Danilo; se não houver, usa outros pontos perto do centro.
  function livre(x, z, f, w, d) {
    const l = {x: f.z, z: -f.x};
    for (let i = -1; i <= 1; i += .5) for (let j = -1; j <= 1; j += .5) {
      const px = x + l.x * i * w / 2 + f.x * j * d / 2, pz = z + l.z * i * w / 2 + f.z * j * d / 2;
      if (!safe(px, pz, .3)) return false;
    }
    return true;
  }
  let S = null, fS = null;
  for (const [dist, lado] of [[4.6, 0], [4.6, 1.5], [4.6, -1.5], [5.5, 0], [6.5, 2]]) {
    const x = D.x - frenteD.x * dist + ladoD.x * lado, z = D.z - frenteD.z * dist + ladoD.z * lado;
    if (livre(x, z, frenteD, 6, 3.4)) { S = {x, z}; fS = {x: frenteD.x, z: frenteD.z}; break; }
  }
  if (!S) { S = {x: -8, z: 3}; const l = Math.hypot(8, 3); fS = {x: 8 / l, z: -3 / l}; }
  const lS = {x: fS.z, z: -fS.x};
  const palco = new T.Group(); palco.name = 'palco'; palco.position.set(S.x, 0, S.z); palco.rotation.y = Math.atan2(fS.x, fS.z); scene.add(palco);
  const caixa = (w, h, d, cor, x, y, z, p = palco) => mesh(shape(T.BoxGeometry, w, h, d), cor, x, y, z, p);
  caixa(5.6, .32, 3.2, 0x7a5236, 0, .16, 0);
  caixa(5.7, .06, .12, 0xd9b36c, 0, .33, 1.56);
  caixa(2.2, .16, .5, 0x6a4630, 0, .08, 1.85);
  caixa(5.6, 3.7, .12, 0x1c2c52, 0, 2.17, -1.55);
  for (let i = 0; i < 26; i++) {
    const x = -2.6 + Math.random() * 5.2, y = .9 + Math.random() * 2.8;
    glow(palco, x, y, -1.47, i % 4 ? 0xfff2c4 : 0x9fd8ff, .18 + Math.random() * .2);
  }
  for (const s of [-1, 1]) {
    caixa(.5, 3.9, .3, 0x9b1f33, s * 2.95, 2.27, -1.2);
    caixa(.42, 3.9, .26, 0x7d1829, s * 2.6, 2.27, -1.15).rotation.y = s * .25;
    caixa(.16, 4.2, .16, 0x5a3c2a, s * 3.2, 2.1, -1.5);
  }
  caixa(6.4, .55, .3, 0x9b1f33, 0, 4.15, -1.3);
  caixa(6.5, .1, .34, 0xd9b36c, 0, 3.88, -1.3);
  for (let i = 0; i < 15; i++) {
    const x = -2.8 + i * .4, y = 3.72 - Math.sin(i / 14 * Math.PI) * .25, cor = [0xff575f, 0xffdd7b, 0x7aefc0, 0x7ccaff][i % 4];
    const b = mesh(shape(T.SphereGeometry, .07, 8, 6), cor, x, y, -1.1, palco); b.material = c.bossGlow(cor); glow(palco, x, y, -1.05, cor, .5);
  }
  // estábulo do presépio
  for (const s of [-1, 1]) caixa(.14, 2.1, .14, 0x6b4a33, s * 1.25, 1.37, -.95);
  for (const s of [-1, 1]) { const t = caixa(1.5, .1, 1.1, 0x8a6240, s * .68, 2.62, -.75); t.rotation.z = -s * .42; }
  caixa(2.6, .05, 1.3, 0xd7b45a, 0, .35, -.6);
  // placa
  {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
    const q = cv.getContext('2d'); q.fillStyle = '#7d1829'; q.fillRect(0, 0, 512, 96);
    q.strokeStyle = '#f1cc83'; q.lineWidth = 6; q.strokeRect(4, 4, 504, 88);
    q.fillStyle = '#ffe9b8'; q.font = 'bold 40px Georgia'; q.textAlign = 'center'; q.fillText('PEÇA DE NATAL', 256, 62);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
    const placa = new T.Mesh(new T.PlaneGeometry(3.4, .64), new T.MeshBasicMaterial({map: tx, toneMapped: false}));
    placa.position.set(0, 4.16, -1.13); palco.add(placa);
  }
  // brilho do palco aceso (sprites, sem luzes extras para não pesar no celular)
  const luzPalco = new T.Group(); palco.add(luzPalco);
  for (const [x, y, z, s] of [[-2, 3.4, .6, 3], [2, 3.4, .6, 3], [0, 1.2, .9, 4.5], [0, 2.4, -.5, 3.2]]) glow(luzPalco, x, y, z, 0xffd59a, s);
  const luzEstrela = new T.Group(); palco.add(luzEstrela); glow(luzEstrela, 0, 3.05, -.7, 0xffe08a, 5.5);
  const acender = (palcoOn, estrelaOn) => { luzPalco.visible = palcoOn; luzEstrela.visible = estrelaOn; };
  acender(false, false);
  const palcoMundo = (x, y, z) => { palco.updateMatrixWorld(true); const v = V3(x, y, z); palco.localToWorld(v); return v; };

  // ------------------------------------------------------------------ peças do presépio
  const PELE = 0xe3b48f, MADEIRA = 0x8a5a36;
  const formaEstrela = new T.Shape();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .2 : .45; i ? formaEstrela.lineTo(Math.cos(a) * r, Math.sin(a) * r) : formaEstrela.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const geoEstrela = new T.ExtrudeGeometry(formaEstrela, {depth: .1, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1});
  geoEstrela.center();
  const matEstrela = new T.MeshStandardMaterial({color: 0xffd36e, emissive: 0xffb43a, emissiveIntensity: 1.2, roughness: .35, metalness: .3});
  function estrelaMesh(esc = 1) {
    const g = new T.Group(); const m = new T.Mesh(geoEstrela, matEstrela); m.scale.setScalar(esc); m.castShadow = true; g.add(m);
    glow(g, 0, 0, 0, 0xffd36e, 2.2 * esc); return g;
  }
  const feixeGeo = new T.CylinderGeometry(.1, .32, 18, 10, 1, true);
  const feixeMat = new T.MeshBasicMaterial({color: 0xffd877, transparent: true, opacity: .3, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide});
  const PECAS = [
    {id: 'estrela', nome: 'Estrela de Belém', obj: estrelaMesh(1), slot: [0, 3.05, -.75], esc: .9},
    {id: 'manjedoura', nome: 'Manjedoura', obj: criarPresepio('manjedoura'), slot: [0, .32, -.45], esc: 1},
    {id: 'maria', nome: 'Maria', obj: criarPresepio('maria'), slot: [-.85, .32, -.5], esc: .95},
    {id: 'jose', nome: 'José', obj: criarPresepio('jose'), slot: [.85, .32, -.5], esc: 1},
  ];
  for (const p of PECAS) {
    p.feixe = new T.Mesh(feixeGeo, feixeMat); p.feixe.position.y = 9.5; p.feixe.visible = false; scene.add(p.feixe);
    p.estado = 'guardada'; scene.add(p.obj); p.obj.visible = false;
  }
  function pecaNoPalco(p) {
    palco.add(p.obj); p.obj.position.set(...p.slot); p.obj.rotation.set(0, 0, 0); p.obj.scale.setScalar(p.esc);
    p.obj.visible = true; p.feixe.visible = false; p.estado = 'palco';
  }
  const LOCAIS = [[22, -14], [-14, 24], [33, 10], [-30, 28], [14, 36], [-36, -34], [36, -30], [26, 28], [-14, -26], [0, 40], [40, 40], [-40, 18], [20, -36], [-28, -22]];
  function sortearPecas() {
    const locais = [...LOCAIS].sort(() => Math.random() - .5);
    PECAS.forEach((p, i) => {
      const [x0, z0] = locais[i], s = spot(x0, z0, 1);
      scene.add(p.obj); p.obj.position.set(s.x, .15, s.z); p.obj.scale.setScalar(p.esc * 1.15); p.obj.visible = true;
      p.feixe.position.set(s.x, 9.5, s.z); p.feixe.visible = true; p.estado = 'mundo'; p.emboscada = false; p.x = s.x; p.z = s.z;
    });
  }
  function resetPecas(noPalco) {
    for (const p of PECAS) { if (noPalco) pecaNoPalco(p); else { scene.add(p.obj); p.obj.visible = false; p.feixe.visible = false; p.estado = 'guardada'; } }
    acender(noPalco, noPalco);
  }
  const pecasNoPalco = () => PECAS.filter(p => p.estado === 'palco').length;

  // ------------------------------------------------------------------ céu e clima
  const fogBase = scene.fog.density, corBase = scene.fog.color.clone(), corEscura = new T.Color(0x3b4660), sunBase = sun.intensity;
  let escuro = 0, escuroAlvo = 0, neve = 0, neveAlvo = 0, fogos = 0, proxFogo = 0;
  const ceus = [];
  scene.traverse(o => { if (o.isMesh && o.material?.side === T.BackSide && o.material.fog === false) ceus.push({m: o.material, c: o.material.color.clone()}); });
  const hemi = scene.children.find(o => o.isHemisphereLight), hemiBase = hemi?.intensity ?? 0;
  function clima(dt) {
    escuro += (escuroAlvo - escuro) * Math.min(1, dt * .8);
    neve += (neveAlvo - neve) * Math.min(1, dt * 1.2);
    const amb = c.ambiente?.();   // clima da região do mundo aberto (bosque fechado, lago limpo, covil roxo...)
    scene.fog.density = Math.max(.006, fogBase + (amb?.d || 0) + escuro * .016 + neve * .032);
    scene.fog.color.copy(corBase); if (amb) scene.fog.color.lerp(amb.cor, amb.k * .9);
    scene.fog.color.lerp(corEscura, escuro * .85);
    sun.intensity = sunBase * (1 - escuro * .55);
    for (const k of ceus) k.m.color.copy(k.c).multiplyScalar(1 - escuro * .62);
    if (hemi) hemi.intensity = hemiBase * (1 - escuro * .4);
  }
  const fogosAtivos = [];
  function fogo() {
    const cor = pick([0xff6b7d, 0xffd36e, 0x7ff0c8, 0x8fc6ff, 0xd9a4ff]);
    const mat = new T.SpriteMaterial({map: glowTex, color: cor, transparent: true, depthWrite: false, blending: T.AdditiveBlending});
    const centro = palcoMundo(rnd(-9, 9), rnd(12, 19), rnd(-12, -3)), faiscas = [];
    for (let i = 0; i < 18; i++) {
      const s = new T.Sprite(mat); s.position.copy(centro); s.scale.setScalar(.9); scene.add(s);
      const a = i / 18 * Math.PI * 2, b = rnd(-.8, .8);
      faiscas.push({s, v: V3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)).multiplyScalar(rnd(5, 7))});
    }
    fogosAtivos.push({mat, faiscas, t: 1.7}); sound(rnd(300, 500), .4);
  }
  function tickFogos(dt) {
    if (fogos > 0) { fogos -= dt; proxFogo -= dt; if (proxFogo <= 0) { fogo(); proxFogo = rnd(.25, .6); } }
    for (let i = fogosAtivos.length - 1; i >= 0; i--) {
      const f = fogosAtivos[i]; f.t -= dt; f.mat.opacity = Math.max(0, f.t / 1.7);
      for (const p of f.faiscas) { p.s.position.addScaledVector(p.v, dt); p.v.y -= dt * 3; p.v.multiplyScalar(1 - dt * .8); }
      if (f.t <= 0) { f.faiscas.forEach(p => p.s.removeFromParent()); f.mat.dispose(); fogosAtivos.splice(i, 1); }
    }
  }

  // ------------------------------------------------------------------ cenas novas
  function vistaPalco(dist, alt, lado = 0, olharY = 1.4) {
    return {cam: V3(S.x + fS.x * dist + lS.x * lado, alt, S.z + fS.z * dist + lS.z * lado), olhar: V3(S.x, olharY, S.z)};
  }
  function vistaDe(x, z, dist, alt, olharY, dx, dz) {
    const l = Math.hypot(dx, dz) || 1; return {cam: V3(x + dx / l * dist, alt, z + dz / l * dist), olhar: V3(x, olharY, z)};
  }
  const planoD = (dist, alt, lado = 0, olhar = 1.2) => ({cam: V3(D.x, 0, D.z).addScaledVector(frenteD, dist).addScaledVector(ladoD, lado).setY(alt), olhar: V3(D.x, olhar, D.z)});
  const jovem = nome => jovens.find(j => j.nome === nome) || jovens[0];

  function cenaPresepio() {
    return [
      {...vistaPalco(9, 3.4, 3, 1.6), quem: 'Danilo', fala: 'Você voltou! Olha o nosso palco... a peça de Natal é hoje à noite e o presépio SUMIU!', pose: 'preocupado'},
      {...planoD(1.55, 1.62, .32, 1.58), quem: 'Danilo', fala: 'Enquanto a gente comemorava, os Krampus voltaram escondidos e levaram as peças que a Estela emprestou, esculpidas pelo avô dela: a estrela, a manjedoura, Maria e José.', pose: 'preocupado'},
      L('ana', 'Eu vi! Eles espalharam tudo pela vila e ficaram de guarda. Cuidado com as emboscadas!', {pose: 'preocupado'}),
      {...planoD(3.4, 1.9, -1.3, 1.35), quem: 'Danilo', fala: 'Sem presépio não tem peça. Siga as luzes douradas e traga as quatro peças de volta!', pose: 'aponta'},
    ];
  }
  function cenaMontagem() {
    return [
      {...vistaPalco(8.5, 3, -2.5, 1.5), quem: 'Danilo', fala: 'Você achou todas! Pessoal, rápido: vamos montar o presépio!', pose: 'comemora', festa: true,
        acao: () => { luzPalco.visible = true; sound(990, .3); }},
      {...vistaPalco(3.2, 1.7, .8, 1.5), quem: 'Bia', fala: 'A estrela lá em cima, a manjedoura no meio, Maria e José do lado... ficou lindo!', pose: 'comemora', festa: true,
        acao: () => { luzEstrela.visible = true; particles.ring(palcoMundo(0, .4, -.45)); sound(1400, .5); }},
      {...planoD(1.55, 1.62, -.32, 1.58), quem: 'Danilo', fala: 'Agora sim parece Natal. Jesus nasceu pobre, numa manjedoura, e mesmo assim trouxe luz para o mundo inteiro.', pose: 'normal'},
      {...L('bia', 'Ué... por que o céu ficou escuro de repente?', {pose: 'preocupado'}), acao: () => { aoCentro('Bia')(); escuroAlvo = 1; sound(220, .8); }},
      {cam: palcoMundo(0, 7, 6), olhar: V3(-30, 9, 0), quem: 'Danilo', fala: 'Isso vem lá do Castelo de Inverno! Tem alguma coisa muito grande lá... Vá ver, mas tome cuidado!', pose: 'aponta'},
    ];
  }
  let rei = null, reforco = 0, furia = false, reiPos = null, nevascoAmigo = false;
  const REI = {id: 'king', name: 'Rei da Nevasca', hp: 60, scale: 2.7, color: 0x4a2a5e, accent: 0xff8a6a, reward: 3000};
  const PORTAO = {x: -14, z: 0};
  // Depois de vencido, o Rei vira o Nevasco: o mesmo Krampus, menor e sem a coroa de gelo.
  const nevasco = new T.Object3D(); nevasco.userData = {kind: {id: 'king'}, scale: 1.3, stride: 0, phase: 0};
  const NEV_PALCO = palcoMundo(4.4, 0, 2.6);
  function nevascoNoPalco() { nevasco.position.set(NEV_PALCO.x, 0, NEV_PALCO.z); nevasco.rotation.y = Math.atan2(fS.x, fS.z) - .5; }
  // Uma cópia da Lumi que pode andar pela vila nas cenas (a original fica parada na praça).
  const lumiViva = criarFigurante(FIGURANTES.lumi); scene.add(lumiViva); lumiViva.visible = false;
  const LUMI_PALCO = palcoMundo(-4.3, 0, 2.6);
  function lumiEm(x, z, olharX, olharZ) { lumiViva.position.set(x, 0, z); lumiViva.rotation.y = Math.atan2(olharX - x, olharZ - z); lumiViva.visible = true; }
  const sem = () => [];

  function cenaRei() {
    const olharRei = () => V3(PORTAO.x, 3.6, PORTAO.z);
    const p = cam.position.clone(); let dx = p.x - PORTAO.x, dz = p.z - PORTAO.z;
    if (Math.hypot(dx, dz) < 1) { dx = 1; dz = 0; }
    const gira = (a) => [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)];
    const [ax, az] = gira(.45), [bx, bz] = gira(-.3), l = Math.hypot(dx, dz);
    const lumi = questNPCs[0].position, mostraRei = () => rei ? [rei] : [];
    return [
      {...vistaDe(PORTAO.x, PORTAO.z, 12, 3.2, 3, ax, az), quem: '???', fala: 'HA! HA! HA! Achou mesmo que ia ter Natal nesta vila?', mostrar: mostraRei,
        acao: () => {
          rei = novoKrampus(PORTAO.x, PORTAO.z, {kind: REI, hp: REI.hp, extra: {rei: true}});
          rei.rotation.y = Math.atan2(dx, dz); sound(140, 1); c.flash(.8);
        }},
      {cam: V3(PORTAO.x + dx / l * 5.5, 1.3, PORTAO.z + dz / l * 5.5), olhar: olharRei(), quem: 'Rei da Nevasca',
        fala: 'Eu sou o Rei da Nevasca! Todo ano vocês acendem luzes, cantam, fazem ceia... e eu fico lá no alto da montanha, sozinho no frio.', mostrar: mostraRei},
      {...vistaDe(PORTAO.x, PORTAO.z, 8, 2, 3.2, bx, bz), quem: 'Rei da Nevasca', fala: 'Ninguém nunca lembrou de mim. Então este ano NINGUÉM vai ter festa!', mostrar: mostraRei},
      {...vistaDe(lumi.x, lumi.z, 2.4, 1.5, 1.2, p.x - lumi.x, p.z - lumi.z), quem: 'Lumi (de longe)',
        fala: 'Essa voz... Nevasco?! Papai Noel, eu conheço ele. Isso tudo... é culpa minha. Depois eu explico. Agora proteja a vila!', mostrar: sem},
      {...vistaDe(PORTAO.x, PORTAO.z, 15, 2.2, 1.6, bx, bz), olhar: olharRei(), quem: 'Danilo (de longe)', fala: 'Não tenha medo! A luz do Natal é mais forte que qualquer nevasca. A gente está com você!', mostrar: mostraRei},
      {...vistaDe(PORTAO.x, PORTAO.z, 9, 5, 2.5, dx + dz * .6, dz - dx * .6), quem: 'Rei da Nevasca', fala: 'Venham, meus Krampus! Peguem esse Papai Noel!',
        mostrar: () => jogo.enemies, acao: () => { chamarReforcos(4); sound(180, .7); }},
    ];
  }
  function chamarReforcos(n) {
    if (!rei) return;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 20; k++) {
        const a = Math.random() * 6.28, d = rnd(3.5, 6), x = rei.position.x + Math.cos(a) * d, z = rei.position.z + Math.sin(a) * d;
        if (!blockedForEnemy(x, z, 1)) { novoKrampus(x, z, {fast: Math.random() < .4}); break; }
      }
    }
  }
  function cenaPerdao() {
    const r = reiPos || V3(PORTAO.x, 0, PORTAO.z), p = cam.position.clone();
    let dx = p.x - r.x, dz = p.z - r.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const lx = r.x + dx * 2.2 - dz * 1.4, lz = r.z + dz * 2.2 + dx * 1.4, so = () => [nevasco];
    const ambos = {cam: V3(r.x + dx * 6 + dz * 2.5, 2.4, r.z + dz * 6 - dx * 2.5), olhar: V3((r.x + lx) / 2, 1.2, (r.z + lz) / 2)};
    const closeNev = {cam: V3(r.x + dx * 2.6, 1.5, r.z + dz * 2.6), olhar: V3(r.x, 1.6, r.z)};
    const closeLumi = vistaDe(lx, lz, 2.1, 1.4, 1.15, r.x - lx + dz * 2, r.z - lz - dx * 2);
    const n = E('nevasco');
    return [
      {...ambos, quem: '', fala: 'A coroa de gelo se parte. No lugar do Rei da Nevasca, sobra só um Krampus pequeno e cansado.', mostrar: so,
        acao: () => {
          for (const e of [...jogo.enemies]) { particles.burst(e.position.clone().setY(1)); e.removeFromParent(); }
          jogo.enemies.length = 0;
          nevasco.position.set(r.x, 0, r.z); nevasco.rotation.y = Math.atan2(dx, dz);
          lumiEm(lx, lz, r.x, r.z); particles.ring(V3(r.x, .4, r.z)); sound(1500, .8);
        }},
      {...closeNev, quem: 'Nevasco', fala: 'Pode acabar comigo. É isso que todo mundo quer, não é? Que o monstro do inverno suma.', mostrar: so},
      {...closeLumi, quem: 'Lumi', fala: 'Nevasco, espera. Há muitos invernos, a gente cuidava junto das luzes desta vila. Você lembra?', mostrar: so},
      {...closeLumi, quem: 'Lumi', fala: 'Aí as crianças começaram a ter medo de você... e eu fiquei com vergonha. Parei de te chamar pra festa. Eu te deixei de fora. Me perdoa.', mostrar: so},
      {...closeNev, quem: 'Nevasco', fala: 'Eu achei que, se eu não podia estar na festa, ninguém mais podia ter festa.', mostrar: so},
      {...ambos, quem: 'O que você diz?', fala: 'O Nevasco está esperando uma resposta.', mostrar: so, escolhas: [
        {texto: '“No Natal ninguém fica de fora. Vem com a gente.”', acao: () => { n.escolha.perdao = 'convite'; salvarEst(); },
          passos: () => [{...closeNev, quem: 'Nevasco', fala: 'Com... vocês? Depois de tudo o que eu fiz? Ninguém nunca me chamou pra lugar nenhum.', mostrar: so}]},
        {texto: '“O que você fez foi errado. Mas dá pra recomeçar.”', acao: () => { n.escolha.perdao = 'recomeco'; salvarEst(); },
          passos: () => [{...closeNev, quem: 'Nevasco', fala: 'Errado... é. Eu assustei as crianças, prendi os jovens. Recomeçar... ninguém nunca me deu essa chance.', mostrar: so}]},
      ]},
      {...ambos, quem: 'Danilo (chegando, sem fôlego)', fala: 'Ei! A ceia depois da peça tem lugar pra mais um. Quem chega no Natal sempre cabe na mesa.', mostrar: so},
      {...closeNev, quem: 'Nevasco', fala: '...Eu posso tirar a neve do palco antes da peça. Gelo é comigo mesmo.', mostrar: so,
        acao: () => { n.etapa = 1; salvarEst(); }},
    ];
  }
  function cenaFinal() {
    const so = () => [nevasco];
    return [
      {...vistaPalco(10, 3.6, 3.5, 1.8), quem: 'Danilo', fala: 'Você conseguiu! A nevasca acabou! Olha o céu!', pose: 'comemora', festa: true, mostrar: so,
        acao: () => { escuroAlvo = 0; fogos = 22; proxFogo = 0; nevascoNoPalco(); lumiEm(LUMI_PALCO.x, LUMI_PALCO.z, S.x + fS.x * 5, S.z + fS.z * 5); }},
      {cam: palcoMundo(0, 1.8, 13), olhar: palcoMundo(0, 9, -6), quem: 'Os jovens', fala: 'Uhuuuu! Feliz Natal!', pose: 'comemora', festa: true},
      {...vistaDe(LUMI_PALCO.x, LUMI_PALCO.z, 2.5, 1.5, 1.2, fS.x * 3 - lS.x, fS.z * 3 - lS.z), quem: 'Lumi', fala: 'As luzes nunca brilharam tão forte. E desta vez ninguém ficou de fora.', festa: true, pose: 'comemora', mostrar: so},
      {...vistaDe(NEV_PALCO.x, NEV_PALCO.z, 4.5, 1.8, 2, fS.x * 3 + lS.x, fS.z * 3 + lS.z), quem: 'Nevasco',
        fala: E('nevasco').escolha.perdao === 'recomeco' ? 'Primeiro Natal em cem anos que eu não passo sozinho. Prometo: neve só pra fazer boneco.' : 'Primeiro Natal em cem anos que eu não passo sozinho. Alguém me ensina a cantar Noite Feliz?',
        festa: true, mostrar: so},
      ...epilogos(),
      {...vistaPalco(3, 1.6, -.6, 1.2), quem: 'Danilo', fala: 'Sabe o que é o Natal? É Deus que vem morar no meio da gente, pequenininho, numa manjedoura. E perto Dele ninguém fica de fora.', pose: 'normal', festa: true, acao: aoCentro()},
      {...L('pedro', 'E o grupo de jovens continua junto. Graças a você!', {pose: 'comemora', festa: true})},
      {...planoD(1.55, 1.62, .32, 1.58), quem: 'Danilo', fala: 'Agora é a sua vez: venha assistir à nossa Peça de Natal de verdade. A gente te espera!', pose: 'acena', festa: true, acao: aoCentro()},
    ];
  }

  // ------------------------------------------------------------------ missões dos capítulos 3 e 4
  const marcador = mesh(shape(T.OctahedronGeometry, .3), 0xffdf75, 0, 0, 0); marcador.material = c.bossGlow(0xffd272);
  const feixePortao = new T.Mesh(feixeGeo, feixeMat); scene.add(feixePortao); feixePortao.position.set(PORTAO.x, 9.5, PORTAO.z);
  marcador.visible = feixePortao.visible = false;

  function tickColeta(titulo) {
    let perto = null, dist = 1e9;
    for (const p of PECAS) { if (p.estado !== 'mundo') continue; const d = distXZ(cam.position, p.x, p.z); if (d < dist) { dist = d; perto = p; } }
    questHud.textContent = `${titulo}Ache as peças do presépio (${pecasNoPalco()}/4)` + (perto ? ` • ${perto.nome} a ${Math.round(dist)} m` : '');
    questButton.hidden = true;
  }
  function tickNevasca(titulo) {
    questHud.textContent = `${titulo}Vá até o portão do Castelo de Inverno, a oeste • ${Math.round(distXZ(cam.position, PORTAO.x, PORTAO.z))} m`;
    questButton.hidden = true;
  }
  function tickRei(titulo) {
    questHud.textContent = titulo + (rei ? `Derrote o Rei da Nevasca! (${Math.max(0, Math.ceil(rei.userData.hp))}/${rei.userData.maxHp})` : 'A nevasca está passando...');
    questButton.hidden = true;
  }
  function fimDaHistoria() {
    concluirMissao(3000, 'História concluída! +3.000 pontos');
    conquistar('rei');
    prog.zerado = true; prog.capitulo = 4; gravar('natal3d-historia-v1', prog); atualizarMenu();
    pausaLeve(); lumiViva.visible = false;
    $('fimPontos').textContent = `Pontuação até agora: ${jogo.score.toLocaleString('pt-BR')} pontos · Onda ${jogo.wave}`;
    fimEl.hidden = false; fimEl.querySelector('.seguir').focus();
  }
  fimEl.querySelector('.seguir').onclick = () => { fimEl.hidden = true; retomaLeve(); };

  const qPresepio = {titulo: 'O presépio roubado', objetivo: 'O Danilo está chamando! Fale com ele perto do palco.', x: D.x, z: D.z, danilo: true,
    cena: cenaPresepio, fim: () => { jogo.poseDanilo = 'normal'; sortearPecas(); concluirMissao(300, 'Siga as luzes douradas: 4 peças para achar!'); }};
  const qColeta = {titulo: 'As peças perdidas', tick: tickColeta};
  const qMontagem = {titulo: 'O presépio montado', objetivo: 'Volte ao palco e mostre as peças ao Danilo.', x: D.x, z: D.z, danilo: true,
    cena: cenaMontagem, fim: () => { jogo.poseDanilo = 'preocupado'; concluirMissao(800, 'Presépio completo! +800 pontos'); }};
  const qNevasca = {titulo: 'A grande nevasca', tick: tickNevasca};
  const qRei = {titulo: 'O Rei da Nevasca', tick: tickRei};
  const qFinal = {titulo: 'Noite Feliz', objetivo: 'A nevasca acabou! Volte ao palco para a festa.', x: D.x, z: D.z, danilo: true,
    cena: cenaFinal, fim: fimDaHistoria};
  quests.push(qPresepio, qColeta, qMontagem, qNevasca, qRei, qFinal);
  const missao = () => quests[jogo.questIndex];

  function tickHistoria(dt) {
    const q = missao();
    if (q === qColeta) {
      for (const p of PECAS) {
        if (p.estado !== 'mundo') continue;
        const d = distXZ(cam.position, p.x, p.z);
        if (!p.emboscada && d < 13 && !tranquilo) {
          p.emboscada = true; notice(`Emboscada! Krampus guardam ${p.id === 'jose' ? 'o' : 'a'} ${p.nome}!`); sound(300, .5);
          for (let i = 0; i < 3 + Math.min(2, Math.floor(jogo.wave / 4)); i++) {
            for (let k = 0; k < 20; k++) {
              const a = Math.random() * 6.28, r = rnd(3, 5), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
              if (!blockedForEnemy(x, z, 1) && distXZ(cam.position, x, z) > 6) { novoKrampus(x, z, {fast: i === 0}); break; }
            }
          }
        }
        if (d < 1.7) {
          pecaNoPalco(p); earn(300); sound(1300, .4); particles.ring(V3(p.x, .35, p.z));
          const n = pecasNoPalco(); notice(`${p.nome} recuperada! (${n}/4) +300`);
          if (n === 4) { conquistar('presepio'); concluirMissao(600, 'Todas as peças! Volte ao palco'); }
        }
      }
    }
    if (q === qNevasca && jogo.active && distXZ(cam.position, PORTAO.x, PORTAO.z) < 12) {
      c.iniciarCena(cenaRei(), () => { reforco = 9; furia = false; concluirMissao(0, 'Derrote o Rei da Nevasca!'); });
    }
    if (q === qRei) {
      if (!rei && !jogo.cena) {
        // partida retomada no capítulo 4 depois da cena: o Rei volta a aparecer no portão
        rei = novoKrampus(PORTAO.x, PORTAO.z, {kind: REI, hp: REI.hp, extra: {rei: true}});
      }
      if (rei && !jogo.enemies.includes(rei)) {
        reiPos = rei.position.clone(); rei = null; neveAlvo = 0; escuroAlvo = .3;
        c.iniciarCena(cenaPerdao(), () => {
          nevascoAmigo = true; nevascoNoPalco(); lumiViva.visible = false;
          concluirMissao(1000, 'A nevasca acabou! Volte ao palco para a festa');
        });
      } else if (rei) {
        reiPos = rei.position.clone();
        reforco -= dt;
        if (reforco <= 0 && jogo.enemies.length < 16) { reforco = furia ? 9 : 13; chamarReforcos(furia ? 3 : 2); notice('O Rei da Nevasca chamou reforços!'); }
        if (!furia && rei.userData.hp <= rei.userData.maxHp / 2) {
          furia = true; rei.userData.vel = 1.45; neveAlvo = .6; notice('O Rei está furioso! A nevasca piorou!'); sound(120, .9); c.flash(.6);
        }
      }
    }
    marcador.visible = q === qNevasca;
    feixePortao.visible = q === qNevasca;
    if (marcador.visible) marcador.position.set(PORTAO.x, 2.4 + Math.sin(performance.now() / 400) * .1, PORTAO.z);
  }

  // ------------------------------------------------------------------ enfeites escondidos
  const ENFEITES = [
    {id: 'lab1', x: -5.6, z: -35.6, piso: 0, cor: 0xff5d73}, {id: 'lab2', x: 5.6, z: -35.6, piso: 0, cor: 0x6fd3ff},
    {id: 'torre1', x: -29.5, z: -6.25, piso: 4, cor: 0xffd36e}, {id: 'torre2', x: -34.5, z: 6.25, piso: 8, cor: 0x9cff9a},
    {id: 'torre3', x: -36.5, z: -6.7, piso: 12, cor: 0xd9a4ff}, {id: 'loja', x: 12.8, z: -3, piso: 0, cor: 0xff9a5c},
    {id: 'praca', x: 8, z: -11.4, piso: 0, cor: 0x7ff0c8}, {id: 'patio', x: -22, z: -4.5, piso: 0, cor: 0xffe28a},
    {id: 'canto1', ...spot(40, -40, .6), piso: 0, cor: 0xff6b9d}, {id: 'canto2', ...spot(-40, 40, .6), piso: 0, cor: 0x8fc6ff},
    {id: 'canto3', ...spot(41, 38, .6), piso: 0, cor: 0xffc36e}, {id: 'canto4', ...spot(-40, -40, .6), piso: 0, cor: 0xa8ffea},
  ];
  for (const e of ENFEITES) {
    const g = new T.Group(); g.position.set(e.x, e.piso + .95, e.z);
    const bola = mesh(shape(T.SphereGeometry, .22, 14, 10), e.cor, 0, 0, 0, g);
    bola.material = new T.MeshStandardMaterial({color: e.cor, emissive: e.cor, emissiveIntensity: .45, roughness: .2, metalness: .5});
    mesh(shape(T.CylinderGeometry, .07, .07, .08, 8), 0xd9b36c, 0, .24, 0, g);
    mesh(shape(T.TorusGeometry, .05, .012, 6, 10), 0xd9b36c, 0, .31, 0, g);
    glow(g, 0, 0, 0, e.cor, 1.1); scene.add(g); e.g = g; g.visible = !enfeitesAchados.has(e.id);
  }
  function tickEnfeites() {
    for (const e of ENFEITES) {
      if (!e.g.visible) continue;
      if (distXZ(cam.position, e.x, e.z) < 1.3 && Math.abs(jogo.feet - e.piso) < .8) {
        e.g.visible = false; enfeitesAchados.add(e.id); gravar('natal3d-enfeites-v1', [...enfeitesAchados]);
        earn(150); sound(1700, .3); particles.ring(V3(e.x, e.piso + .3, e.z));
        notice(`Enfeite escondido! (${enfeitesAchados.size}/${ENFEITES.length}) +150`);
        if (enfeitesAchados.size === ENFEITES.length) { earn(2000); conquistar('enfeites'); notice('Todos os enfeites! +2.000 pontos'); }
        atualizarMenu();
      }
    }
  }

  // ------------------------------------------------------------------ eventos aleatórios
  const CARTAS = [
    'Querido Papai Noel,\neste ano eu ajudei a minha mãe a lavar a louça (quase todo dia). Posso ganhar uma bicicleta?\n\nBeijos, Miguel, 7 anos',
    'Oi, Papai Noel!\nEu vou ser um pastorzinho na peça de Natal da igreja. Vem assistir? Eu vou estar do lado da manjedoura.\n\nDavi',
    'Querido Papai Noel,\neu queria um cachorrinho. Minha mãe disse que só se o senhor convencer ela. Boa sorte!\n\nLaura',
    'Papai Noel,\no Krampus pegou a minha meia! Era a de dinossauro. Se achar, devolve?\n\nEnzo, 6 anos',
    'Querido Papai Noel,\nobrigada por este ano. Neste Natal eu só quero a minha família inteira junta na ceia.\n\nHelena',
    'Papai Noel,\neu sei que o senhor trabalha muito. Deixei biscoito na janela. Não conta pro meu irmão.\n\nGael',
    'Querido Menino Jesus e Papai Noel:\nque ninguém passe frio neste Natal. Amém.\n\nAlice, 8 anos',
    'Papai Noel,\neu queria um videogame. Mas, se não der, um abraço também serve.\n\nTheo',
    'Querido Papai Noel,\na minha catequista disse que o melhor presente do Natal é Jesus. Mas uma bola também seria legal.\n\nValentina',
    'Papai Noel,\ncura a gripe da minha vó, por favor. Ela faz o melhor panetone do bairro.\n\nArthur',
  ];
  let evento = null, proxEvento = rnd(35, 55), ultimoEvento = '';
  const geoEstrelaPeq = geoEstrela;
  function lugarPerto(dmin, dmax) {
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * 6.28, d = rnd(dmin, dmax), x = cam.position.x + Math.cos(a) * d, z = cam.position.z + Math.sin(a) * d;
      if (!blockedForEnemy(x, z, .6)) return {x, z};
    }
    return null;
  }
  function limparObjs(lista) { for (const o of lista) o.removeFromParent(); lista.length = 0; }
  const EVENTOS = {
    estrelas: {
      nome: 'Chuva de estrelas', dur: 25,
      inicio(ev) {
        ev.itens = []; ev.objs = []; ev.pegas = 0;
        for (let i = 0; i < 7; i++) {
          const l = lugarPerto(4, 16); if (!l) continue;
          const g = new T.Group(); const m = new T.Mesh(geoEstrelaPeq, matEstrela); m.scale.setScalar(.75); g.add(m); glow(g, 0, 0, 0, 0xffd36e, 1.8);
          g.position.set(l.x, 24 + i * 3, l.z); scene.add(g); ev.objs.push(g); ev.itens.push({g, x: l.x, z: l.z, ok: false});
        }
        ev.total = ev.itens.length; notice('Chuva de estrelas! Pegue as estrelas que caem'); sound(1200, .5);
      },
      tick(ev, dt, t) {
        for (const s of ev.itens) {
          if (s.ok) continue;
          if (s.g.position.y > 1.1) s.g.position.y = Math.max(1.1, s.g.position.y - dt * 11);
          s.g.rotation.y = t * 3;
          if (s.g.position.y <= 1.2 && distXZ(cam.position, s.x, s.z) < 1.5 && jogo.feet < 1) {
            s.ok = true; s.g.visible = false; ev.pegas++; earn(120); sound(1500 + ev.pegas * 80, .2); particles.burst(V3(s.x, 1.1, s.z));
            if (ev.pegas === ev.total) { conquistar('estrelas'); earn(400); notice('Todas as estrelas! +400 de bônus'); ev.t = 0; }
          }
        }
        return `✦ Chuva de estrelas · ${ev.pegas}/${ev.total}`;
      },
      fim(ev) { limparObjs(ev.objs); },
    },
    treno: {
      nome: 'Trenó do Papai Noel', dur: 10,
      inicio(ev) {
        const a = Math.random() * 6.28, dx = Math.cos(a), dz = Math.sin(a), lado = rnd(-6, 6);
        const ox = cam.position.x - dz * lado, oz = cam.position.z + dx * lado;
        ev.de = V3(ox - dx * 55, 13, oz - dz * 55); ev.ate = V3(ox + dx * 55, 15, oz + dz * 55);
        ev.g = treno(); ev.g.rotation.y = Math.atan2(dx, dz); scene.add(ev.g); ev.soltos = 0; ev.objs = [ev.g];
        notice('Ho, ho, ho! O trenó do Papai Noel está passando!');
        [659, 659, 659, 659, 659, 659, 659, 784, 523, 587, 659].forEach((f, i) => setTimeout(() => sound(f, .16), i * 170));
      },
      tick(ev) {
        const k = 1 - ev.t / this.dur; ev.g.position.lerpVectors(ev.de, ev.ate, k);
        if (ev.soltos < 3 && k > [.38, .5, .62][ev.soltos]) {
          ev.soltos++; const s = spot(ev.g.position.x, ev.g.position.z, .6); presente(s.x, s.z, 30);
          particles.burst(V3(s.x, 1.5, s.z)); sound(1000, .2);
        }
        return '🛷 O trenó está soltando presentes!';
      },
      fim(ev) { limparObjs(ev.objs); },
    },
    ladrao: {
      nome: 'Krampus ladrão', dur: 30,
      inicio(ev) {
        const l = lugarPerto(11, 16); if (!l) { ev.t = 0; return; }
        ev.k = novoKrampus(l.x, l.z, {fast: true, hp: 4, extra: {foge: true, vel: 1.45, ladrao: true}});
        ev.saco = criarSaco(); glow(ev.saco, 0, .2, 0, 0xffd36e, 1.4); scene.add(ev.saco);
        ev.objs = [ev.saco]; notice('Um Krampus roubou um saco de presentes! Pegue o ladrão!'); sound(400, .4);
      },
      tick(ev) {
        if (!ev.k) return '';
        if (!jogo.enemies.includes(ev.k)) { ev.t = 0; return ''; }
        const p = ev.k.position; ev.saco.position.set(p.x - Math.sin(ev.k.rotation.y) * .5, 1.25 + Math.abs(Math.sin(performance.now() / 120)) * .1, p.z - Math.cos(ev.k.rotation.y) * .5);
        return `💰 Pegue o Krampus ladrão! • ${Math.round(distXZ(cam.position, p.x, p.z))} m`;
      },
      fim(ev) {
        limparObjs(ev.objs);
        if (ev.k && jogo.enemies.includes(ev.k)) {
          const i = jogo.enemies.indexOf(ev.k); jogo.enemies.splice(i, 1); ev.k.removeFromParent();
          notice('O ladrão fugiu com os presentes...');
        }
      },
    },
    cartinha: {
      nome: 'Cartinha perdida', dur: 35,
      inicio(ev) {
        const l = lugarPerto(8, 15); if (!l) { ev.t = 0; return; }
        const g = new T.Group(); g.position.set(l.x, 1.3, l.z);
        const papel = mesh(shape(T.BoxGeometry, .55, .38, .02), 0xfbf3df, 0, 0, 0, g); papel.material = new T.MeshBasicMaterial({color: 0xfbf3df});
        mesh(shape(T.SphereGeometry, .06, 8, 6), 0xb3243a, 0, 0, .02, g); glow(g, 0, 0, 0, 0xfff1c9, 1.6);
        const f = new T.Mesh(feixeGeo, feixeMat); f.scale.set(.5, .6, .5); f.position.set(l.x, 5.4, l.z); scene.add(g, f);
        ev.g = g; ev.objs = [g, f]; ev.x = l.x; ev.z = l.z; notice('Uma cartinha para o Papai Noel está voando pela vila!'); sound(900, .3);
      },
      tick(ev, dt, t) {
        if (!ev.g) return '';
        ev.g.position.y = 1.3 + Math.sin(t * 2) * .25; ev.g.rotation.y = t * 1.3; ev.g.rotation.z = Math.sin(t * 3) * .3;
        if (distXZ(cam.position, ev.x, ev.z) < 1.6) { ev.t = 0; lerCarta(); }
        return `✉ Cartinha perdida • ${Math.round(distXZ(cam.position, ev.x, ev.z))} m`;
      },
      fim(ev) { limparObjs(ev.objs || []); },
    },
    nevasca: {
      nome: 'Nevasca', dur: 20,
      inicio() { neveAlvo = 1; notice('Nevasca! Os Krampus ficam lentos, mas a visão diminui'); sound(200, .8); },
      tick() { return '❄ Nevasca: Krampus mais lentos'; },
      fim() { if (!rei) neveAlvo = 0; },
    },
  };
  function treno() {
    const g = criarTreno();
    for (let i = 0; i < 2; i++) for (const sx of [-1, 1]) {
      const rudolph = i === 1 && sx === 1, r = criarRena(rudolph ? 0xff3344 : 0x2a1a14);
      r.position.set(sx * .45, .1, 2.0 + i * 1.7); g.add(r);
      if (rudolph) glow(r, 0, 1.02, .84, 0xff3344, .9);
    }
    for (const sx of [-1, 1]) {   // rédeas
      const pts = [new T.Vector3(sx * .35, .95, .6), new T.Vector3(sx * .4, .9, 1.6), new T.Vector3(sx * .45, .92, 3.4)];
      const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 10, .015, 4, false), new T.MeshStandardMaterial({color: 0x6e1525}));
      g.add(m);
    }
    for (let i = 0; i < 6; i++) glow(g, rnd(-.4, .4), rnd(0, .6), -1.2 - i * .7, 0xfff1c9, 1.4 - i * .18);
    return g;
  }
  function lerCarta() {
    const txt = pick(CARTAS);
    cartaBox.querySelector('p').textContent = txt; cartaBox.hidden = false; pausaLeve(); sound(700, .3);
    conq.cartas++; gravar('natal3d-conquistas-v1', conq); earn(200);
    if (conq.cartas >= 3) conquistar('cartas');
    cartaBox.querySelector('button').focus();
  }
  cartaBox.querySelector('button').onclick = () => { cartaBox.hidden = true; retomaLeve(); notice('Cartinha guardada! +200 pontos'); };
  function encerrarEvento() {
    if (!evento) return; const def = EVENTOS[evento.id]; def.fim(evento); evento = null;
    eventoHud.hidden = true; proxEvento = claraContando() ? rnd(20, 32) : rnd(45, 75);
  }
  function tickEventos(dt, t, protegido) {
    if (evento) {
      evento.t -= dt;
      const def = EVENTOS[evento.id], txt = evento.t > 0 ? def.tick.call(def, evento, dt, t) : '';
      if (evento && evento.t <= 0) { encerrarEvento(); return; }
      eventoHud.hidden = !txt; eventoHud.textContent = txt + ' · ' + Math.ceil(evento.t) + 's';
      return;
    }
    if (protegido || rei || mini || !tut.feito || jogo.wave < 1 || c.foraDaVila?.()) return;
    proxEvento -= dt;
    if (proxEvento > 0) return;
    const ids = Object.keys(EVENTOS).filter(id => id !== ultimoEvento);
    const id = claraContando() && Math.random() < .65 ? 'cartinha' : pick(ids); ultimoEvento = id;
    evento = {id, t: EVENTOS[id].dur}; EVENTOS[id].inicio(evento);
  }

  // ------------------------------------------------------------------ conversa dos jovens
  const FALAS = [
    'Ana: A peça é hoje à noite! Já decorou a sua fala?', 'Pedro: O Danilo canta muito mal... mas não conta pra ele!',
    'Bia: Dizem que tem um tesouro no labirinto ao norte.', 'Lucas: Eu vou ser o pastor na peça!',
    'Júlia: Danilo, posso ser a estrela? Por favooor?', 'Danilo: Juízo, pessoal! Ainda tem Krampus por aí.',
    'Ana: Vi um enfeite brilhando lá no alto da torre do castelo.', 'Pedro: Obrigado de novo por tirar a gente das gaiolas!',
    'Danilo: Grupo de jovens é isso: ninguém fica para trás.', 'Bia: Se aparecer uma cartinha voando, pega! São das crianças.',
  ];
  let falaTimer = 3;
  function tickConversa(dt) {
    if (!jovens.every(j => j.estado === 'salvo')) return;
    if (distXZ(cam.position, D.x, D.z) > 5) { falaTimer = Math.min(falaTimer, 1.5); return; }
    falaTimer -= dt; if (falaTimer <= 0) { notice(pick(FALAS)); falaTimer = 6; sound(760, .06); }
  }

  // ------------------------------------------------------------------ campinho, Ruan e Henrique
  // Para mudar a grafia do nome do Ruan no jogo inteiro, altere só aqui.
  const NOME_RUAN = 'Ruan';
  const CAMPO = {x: 0, z: 13, meiaL: 3.6, meioC: 5.5, gol: 1.2, altGol: 1.15};   // campo ao longo de z, ao sul da praça
  const campo = new T.Group(); campo.position.set(CAMPO.x, 0, CAMPO.z); scene.add(campo);
  {
    const linha = (w, d, x, z) => { const m = mesh(shape(T.BoxGeometry, w, .02, d), 0x3e6fb0, x, .035, z, campo); m.castShadow = false; };
    const L2 = CAMPO.meiaL, C2 = CAMPO.meioC;
    mesh(shape(T.BoxGeometry, L2 * 2 + .6, .02, C2 * 2 + .6), 0xdfeaf2, 0, .02, 0, campo).castShadow = false;
    linha(L2 * 2, .08, 0, -C2); linha(L2 * 2, .08, 0, C2); linha(.08, C2 * 2, -L2, 0); linha(.08, C2 * 2, L2, 0); linha(L2 * 2, .08, 0, 0);
    const circ = mesh(shape(T.TorusGeometry, 1.2, .04, 6, 40), 0x3e6fb0, 0, .04, 0, campo); circ.rotation.x = Math.PI / 2; circ.castShadow = false;
    for (const s of [-1, 1]) { linha(2.6, .06, 0, s * (C2 - 1.2)); linha(.06, 1.2, -1.3, s * (C2 - .6)); linha(.06, 1.2, 1.3, s * (C2 - .6)); }
    // tabelas de madeira em volta (a bola bate e volta)
    for (const s of [-1, 1]) {
      mesh(shape(T.BoxGeometry, .12, .32, C2 * 2 + .3), 0x8a5a3a, s * (L2 + .15), .16, 0, campo);
      for (const t of [-1, 1]) mesh(shape(T.BoxGeometry, L2 - CAMPO.gol + .1, .32, .12), 0x8a5a3a, t * (CAMPO.gol + (L2 - CAMPO.gol) / 2 + .05), .16, s * (C2 + .15), campo);
    }
    // traves e redes
    const redeC = document.createElement('canvas'); redeC.width = redeC.height = 64;
    const rq = redeC.getContext('2d'); rq.strokeStyle = 'rgba(255,255,255,.85)'; rq.lineWidth = 3;
    for (let i = 0; i <= 64; i += 16) { rq.beginPath(); rq.moveTo(i, 0); rq.lineTo(i, 64); rq.moveTo(0, i); rq.lineTo(64, i); rq.stroke(); }
    const redeTx = new T.CanvasTexture(redeC); redeTx.wrapS = redeTx.wrapT = T.RepeatWrapping; redeTx.repeat.set(5, 3);
    const redeM = new T.MeshBasicMaterial({map: redeTx, transparent: true, side: T.DoubleSide, depthWrite: false});
    for (const s of [-1, 1]) {
      const z = s * C2;
      for (const x of [-CAMPO.gol, CAMPO.gol]) mesh(shape(T.CylinderGeometry, .05, .05, CAMPO.altGol, 8), 0xffffff, x, CAMPO.altGol / 2, z, campo);
      const tr = mesh(shape(T.CylinderGeometry, .05, .05, CAMPO.gol * 2 + .1, 8), 0xffffff, 0, CAMPO.altGol, z, campo); tr.rotation.z = Math.PI / 2;
      const fundo = new T.Mesh(new T.PlaneGeometry(CAMPO.gol * 2, CAMPO.altGol), redeM); fundo.position.set(0, CAMPO.altGol / 2, z + s * .7); campo.add(fundo);
      const teto = new T.Mesh(new T.PlaneGeometry(CAMPO.gol * 2, .7), redeM); teto.rotation.x = Math.PI / 2; teto.position.set(0, CAMPO.altGol, z + s * .35); campo.add(teto);
      for (const x of [-CAMPO.gol, CAMPO.gol]) { const l = new T.Mesh(new T.PlaneGeometry(.7, CAMPO.altGol), redeM); l.rotation.y = Math.PI / 2; l.position.set(x, CAMPO.altGol / 2, z + s * .35); campo.add(l); }
    }
    // banco do Ruan
    mesh(shape(T.BoxGeometry, .5, .08, 1.8), 0x9a6a42, -L2 - 1.05, .46, -.5, campo);
    for (const t of [-1, 1]) mesh(shape(T.BoxGeometry, .4, .44, .08), 0x6b4a33, -L2 - 1.05, .22, -.5 + t * .75, campo);
  }
  const bola = criarBola(); scene.add(bola);
  const bolaV = V3(0, 0, 0); let bolaParada = 0, chuteEspera = 0, golEspera = 0, gols = Number(ler('natal3d-gols', 0)) || 0;
  const golsSalvar = () => gravar('natal3d-gols', gols);
  function bolaNoMeio() { bola.position.set(CAMPO.x + rnd(-.6, .6), .22, CAMPO.z + rnd(-.6, .6)); bolaV.set(0, 0, 0); }
  bolaNoMeio();
  const ruan = criarRuan(), henrique = criarHenrique(); scene.add(ruan.root, henrique.root);
  const BANCO = {x: CAMPO.x - CAMPO.meiaL - 1.05, z: CAMPO.z - .5};
  const LADO_H = {x: CAMPO.x + CAMPO.meiaL + 1.1, z: CAMPO.z + .6};
  let estadoRuan = 'banco', voltaRuan = 0, festaH = 0, festaJ = 0;
  const bolinha = criarBola(.15); scene.add(bolinha);   // a bola de embaixadinhas do Henrique
  function posicionarAmigos() {
    ruan.root.position.set(BANCO.x, 0, BANCO.z); ruan.root.rotation.y = Math.PI / 2;
    henrique.root.position.set(LADO_H.x, 0, LADO_H.z); henrique.root.rotation.y = -Math.PI / 2;
  }
  posicionarAmigos();
  const VOLTA = [[-CAMPO.meiaL - .7, -CAMPO.meioC - .7], [CAMPO.meiaL + .7, -CAMPO.meioC - .7], [CAMPO.meiaL + .7, CAMPO.meioC + .7], [-CAMPO.meiaL - .7, CAMPO.meioC + .7]]
    .map(([x, z]) => ({x: CAMPO.x + x, z: CAMPO.z + z}));
  const FALAS_CAMPO = [
    'Henrique: Olha a embaixadinha! Oitenta e cinco, oitenta e seis...', 'Henrique: Chuta com a parte de dentro do pé, que vai mais certo!',
    'Henrique: Depois da peça tem pelada de Natal. Todo mundo joga!', 'Henrique: Mira no canto, goleiro nenhum pega.',
  ];
  let falaCampo = 2, ultimaPos = cam.position.clone();
  function gol(lado) {
    golEspera = 1.8; particles.burst(V3(bola.position.x, 1, bola.position.z)); particles.ring(V3(bola.position.x, .3, bola.position.z));
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => sound(f, .25), i * 90));
    if (jogo.cena) return;
    gols++; golsSalvar(); earn(50); festaH = 2.2;
    notice(pick(['GOOOL! ', 'Golaço! ', 'Que chute! ']) + `(${gols} ${gols === 1 ? 'gol' : 'gols'} no campinho) +50`);
    if (gols >= 10) conquistar('craque');
    if (estadoRuan === 'banco' && Math.random() < .5) festaJ = 1.5;
  }
  function fisicaBola(dt) {
    if (golEspera > 0) { golEspera -= dt; if (golEspera <= 0) bolaNoMeio(); }
    const p = bola.position, L2 = CAMPO.meiaL - .25, C2 = CAMPO.meioC - .25;
    bolaV.y -= 9.8 * dt;
    p.addScaledVector(bolaV, dt);
    if (p.y < .22) { p.y = .22; bolaV.y = Math.abs(bolaV.y) > 1.2 ? -bolaV.y * .45 : 0; }
    const noChao = p.y <= .225, atrito = noChao ? 1.3 : .2;
    bolaV.x *= Math.max(0, 1 - atrito * dt); bolaV.z *= Math.max(0, 1 - atrito * dt);
    const lx = p.x - CAMPO.x, lz = p.z - CAMPO.z;
    if (Math.abs(lx) > L2) { p.x = CAMPO.x + Math.sign(lx) * L2; bolaV.x *= -.6; }
    if (Math.abs(lz) > C2) {
      const dentroGol = Math.abs(lx) < CAMPO.gol - .2 && p.y < CAMPO.altGol;
      if (dentroGol) { if (golEspera <= 0 && Math.abs(lz) > C2 + .45) gol(Math.sign(lz)); if (Math.abs(lz) > C2 + .9) { p.z = CAMPO.z + Math.sign(lz) * (C2 + .9); bolaV.z = 0; bolaV.x *= .5; } }
      else { p.z = CAMPO.z + Math.sign(lz) * C2; bolaV.z *= -.6; }
    }
    const v = Math.hypot(bolaV.x, bolaV.z);
    if (v > .01) { const eixo = V3(bolaV.z, 0, -bolaV.x).normalize(); bola.rotateOnWorldAxis(eixo, v * dt / .22); }
    bolaParada = v < .05 ? bolaParada + dt : 0;
  }
  function chutar(dt) {
    chuteEspera = Math.max(0, chuteEspera - dt);
    const vel = cam.position.distanceTo(ultimaPos) / Math.max(dt, .001); ultimaPos.copy(cam.position);
    if (chuteEspera > 0 || golEspera > 0 || jogo.feet > .3) return;
    const d = distXZ(cam.position, bola.position.x, bola.position.z);
    if (d < .85) {
      const f = V3(); cam.getWorldDirection(f); f.y = 0; f.normalize();
      const forca = 6 + 5 * Math.min(1, vel / 6);
      bolaV.set(f.x * forca, 2 + Math.min(2, vel * .3), f.z * forca); chuteEspera = .35; sound(220, .12);
    }
  }
  function tickCampo(dt) {
    chutar(dt);
    if (bolaParada > 25 && distXZ(cam.position, bola.position.x, bola.position.z) > 6) { bolaNoMeio(); bolaParada = 0; }
    if (estadoRuan === 'corre') {
      const alvo = VOLTA[voltaRuan], p = ruan.root.position, dx = alvo.x - p.x, dz = alvo.z - p.z, l = Math.hypot(dx, dz);
      if (l < .2) voltaRuan = (voltaRuan + 1) % VOLTA.length;
      else { const v = Math.min(l, dt * 2.2); p.x += dx / l * v; p.z += dz / l * v; ruan.root.rotation.y = Math.atan2(dx, dz); }
    }
    if (distXZ(cam.position, LADO_H.x, LADO_H.z) < 5.5) { falaCampo -= dt; if (falaCampo <= 0) { notice(pick(FALAS_CAMPO)); falaCampo = 7; } }
    else falaCampo = Math.min(falaCampo, 1.5);
  }
  function animarAmigos(dt, t) {
    festaH = Math.max(0, festaH - dt); festaJ = Math.max(0, festaJ - dt);
    const passo = jogo.cena?.passo;
    let pj = passo?.pj || (festaJ > 0 ? 'torce' : estadoRuan === 'banco' ? 'sentado' : estadoRuan === 'corre' && jogo.active ? 'correr' : 'normal');
    let ph = passo?.ph || (festaH > 0 ? 'comemora' : 'embaixadinha');
    ruan.animar(t, pj); henrique.animar(t, ph);
    const hp = henrique.root.position, r = henrique.root.rotation.y;
    bolinha.visible = ph === 'embaixadinha';
    if (bolinha.visible) bolinha.position.set(hp.x + Math.sin(r) * .35, .2 + Math.abs(Math.sin(t * 6)) * .55, hp.z + Math.cos(r) * .35);
    bolinha.rotation.x = t * 5;
  }
  // câmeras de conversa: o Ruan olha para o campo (+x) e o Henrique também (-x)
  function planoAmigo(alvo, perto, altura) {
    const p = alvo.root.position, r = alvo.root.rotation.y, f = {x: Math.sin(r), z: Math.cos(r)}, lado = {x: f.z, z: -f.x}, d = perto ? 1.5 : 2.4;
    return {cam: V3(p.x + f.x * d + lado.x * .5, altura + .1, p.z + f.z * d + lado.z * .5), olhar: V3(p.x, altura - .3, p.z)};
  }

  // ------------------------------------------------------------------ Nicollas e Thabata
  // Nicollas cuida da mesa de luz da peça (notebook ao lado do palco); Thabata enfeita a árvore da praça.
  const nicollas = criarNicollas(), thabata = criarThabata(); scene.add(nicollas.root, thabata.root);
  const NIC = palcoMundo(-4.6, 0, .55), MESA = palcoMundo(-4.6, 0, 1.25), THA_ARVORE = {x: 5.6, z: -5.6}, THA_MESA = palcoMundo(-3.75, 0, 1.75);
  const anguloPalco = Math.atan2(fS.x, fS.z);
  {
    const mesa = new T.Group(); mesa.position.copy(MESA); mesa.rotation.y = anguloPalco; scene.add(mesa);
    mesh(shape(T.BoxGeometry, 1.2, .06, .6), 0x7a5236, 0, .74, 0, mesa);
    for (const x of [-.52, .52]) for (const z of [-.24, .24]) mesh(shape(T.BoxGeometry, .06, .72, .06), 0x5a3c2a, x, .36, z, mesa);
    mesh(shape(T.BoxGeometry, .42, .02, .3), 0x2b2f36, 0, .78, -.02, mesa);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160;
    const q = cv.getContext('2d'); q.fillStyle = '#0d1420'; q.fillRect(0, 0, 256, 160);
    const cores = ['#7ee787', '#79c0ff', '#ff7eb6', '#d2a8ff', '#ffa657'];
    for (let i = 0; i < 12; i++) { q.fillStyle = cores[i % cores.length]; q.fillRect(14 + (i % 3) * 14, 12 + i * 12, 40 + ((i * 53) % 150), 6); }
    const tela = new T.Mesh(new T.PlaneGeometry(.4, .25), new T.MeshBasicMaterial({map: new T.CanvasTexture(cv), toneMapped: false}));
    tela.material.map.colorSpace = T.SRGBColorSpace;
    tela.position.set(0, .92, .14); tela.rotation.set(-.25, Math.PI, 0); mesa.add(tela);
    mesh(shape(T.BoxGeometry, .42, .27, .015), 0x2b2f36, 0, .92, .15, mesa).rotation.x = -.25;
    glow(mesa, 0, .95, .05, 0x79c0ff, .9);
  }
  // luzes rosa e telão "Feliz Natal, Thabata" (a surpresa do Nicollas)
  const rosa = new T.Group(); palco.add(rosa); rosa.visible = false;
  {
    for (let i = 0; i < 15; i++) glow(rosa, -2.8 + i * .4, 3.72 - Math.sin(i / 14 * Math.PI) * .25, -1.05, 0xff7eb6, .9);
    for (const [x, y, z, s] of [[-2.2, 2.6, .4, 3.4], [2.2, 2.6, .4, 3.4], [0, 1.4, .8, 4.6]]) glow(rosa, x, y, z, 0xff5fa8, s);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112;
    const q = cv.getContext('2d'); q.fillStyle = '#2a0f22'; q.fillRect(0, 0, 512, 112);
    q.strokeStyle = '#ff7eb6'; q.lineWidth = 6; q.strokeRect(4, 4, 504, 104);
    q.fillStyle = '#ffd1e6'; q.font = 'bold 44px Georgia'; q.textAlign = 'center'; q.fillText('Feliz Natal, Thabata ♥', 256, 72);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
    const telao = new T.Mesh(new T.PlaneGeometry(3.2, .7), new T.MeshBasicMaterial({map: tx, toneMapped: false})); telao.position.set(0, 3.05, -1.47); rosa.add(telao);
  }
  // a árvore da praça piscando em rosa (depois da surpresa)
  const arvoreRosa = new T.Group(); arvoreRosa.visible = false; scene.add(arvoreRosa);
  const matRosa = new T.SpriteMaterial({map: glowTex, color: 0xff6fb0, transparent: true, depthWrite: false, blending: T.AdditiveBlending});
  for (let i = 0; i < 22; i++) {
    const a = i * 2.1, h = 1.6 + i * .27, r = 2.15 - i * .075;
    const sp = new T.Sprite(matRosa); sp.position.set(8 + Math.sin(a) * r, h, -8 + Math.cos(a) * r); sp.scale.setScalar(1.35); arvoreRosa.add(sp);
  }
  let casalJunto = false;
  function posicionarCasal() {
    nicollas.root.position.copy(NIC); nicollas.root.rotation.y = anguloPalco;
    if (casalJunto) { thabata.root.position.copy(THA_MESA); thabata.root.rotation.y = Math.atan2(NIC.x - THA_MESA.x, NIC.z - THA_MESA.z) + .6; }
    else { thabata.root.position.set(THA_ARVORE.x, 0, THA_ARVORE.z); thabata.root.rotation.y = Math.atan2(-THA_ARVORE.x, -THA_ARVORE.z); }
  }
  posicionarCasal();
  function animarCasal(t) {
    const passo = jogo.cena?.passo;
    nicollas.animar(t, passo?.pn || (casalJunto ? 'normal' : 'digita'));
    thabata.animar(t, passo?.pt || 'normal');
    arvoreRosa.visible = casalJunto; if (casalJunto) matRosa.opacity = .55 + .45 * Math.sin(t * 3);
  }

  // ------------------------------------------------------------------ Maria e Manuela
  // Maria vende balas numa barraquinha (para as cestas de Natal); Manuela cuida do cantinho de oração de Nossa Senhora de Fátima.
  const maria = criarMaria(), manuela = criarManuela(); scene.add(maria.root, manuela.root);
  const BARRACA = spot(8.5, 8.5, 1.2), MARIA_P = {x: BARRACA.x - .9, z: BARRACA.z};
  const CANTINHO = palcoMundo(4.7, 0, .15), MANU_P = palcoMundo(4.7, 0, .95);
  const CORES_BALA = [0xff4d6d, 0xffd23f, 0x3ddc97, 0x5aa9ff, 0xff8c42, 0xc77dff];
  const geoBala = new T.CylinderGeometry(.07, .08, .1, 8);
  const matsBala = CORES_BALA.map(c => new T.MeshStandardMaterial({color: c, emissive: c, emissiveIntensity: .25, roughness: .3, transparent: true, opacity: .9}));
  function bala(i) { const m = new T.Mesh(geoBala, matsBala[i % matsBala.length]); m.castShadow = true; return m; }
  {
    const g = new T.Group(); g.position.set(BARRACA.x, 0, BARRACA.z); g.rotation.y = -Math.PI / 2; scene.add(g);
    mesh(shape(T.BoxGeometry, 1.6, .9, .7), 0xc23a4f, 0, .45, 0, g);
    mesh(shape(T.BoxGeometry, 1.7, .06, .8), 0xf3e3c4, 0, .93, 0, g);
    for (const x of [-.75, .75]) mesh(shape(T.BoxGeometry, .06, 1.5, .06), 0x7a5236, x, 1.65, -.3, g);
    const toldo = mesh(shape(T.BoxGeometry, 1.8, .06, .9), 0xff7eb6, 0, 2.4, 0, g); toldo.rotation.x = .15;
    for (let i = 0; i < 6; i++) mesh(shape(T.BoxGeometry, .3, .05, .92), i % 2 ? 0xffffff : 0xff7eb6, -.75 + i * .3, 2.43, 0, g).rotation.x = .15;
    for (let i = 0; i < 4; i++) {   // potes de balas
      const x = -.55 + i * .37, pote = new T.Mesh(shape(T.CylinderGeometry, .13, .13, .3, 12), new T.MeshStandardMaterial({color: 0xdff3ff, transparent: true, opacity: .35, roughness: .1}));
      pote.position.set(x, 1.11, 0); g.add(pote);
      for (let k = 0; k < 6; k++) { const b = bala(i + k); b.position.set(x + (k % 3 - 1) * .06, 1.0 + Math.floor(k / 3) * .08, (k % 2 - .5) * .08); b.scale.setScalar(.7); g.add(b); }
    }
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const q = cv.getContext('2d'); q.fillStyle = '#fff4dd'; q.fillRect(0, 0, 256, 64); q.fillStyle = '#c23a4f'; q.font = 'bold 26px Georgia'; q.textAlign = 'center';
    q.fillText('Balas · Cestas de Natal', 128, 42);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
    const placa = new T.Mesh(new T.PlaneGeometry(1.5, .38), new T.MeshBasicMaterial({map: tx, toneMapped: false})); placa.position.set(0, .55, .36); g.add(placa);
  }
  // cantinho de oração com a imagem de Nossa Senhora de Fátima
  const rosasCantinho = new T.Group(), velas = new T.Group();
  {
    const g = new T.Group(); g.position.copy(CANTINHO); g.rotation.y = anguloPalco; scene.add(g);
    mesh(shape(T.BoxGeometry, 1, .8, .55), 0x7a5236, 0, .4, 0, g);
    mesh(shape(T.BoxGeometry, 1.06, .04, .6), 0xffffff, 0, .82, 0, g);
    mesh(shape(T.BoxGeometry, .36, .14, .3), 0xf2efe6, 0, .91, -.05, g);
    const im = new T.Group(); im.position.set(0, .98, -.05); g.add(im);
    mesh(shape(T.ConeGeometry, .14, .55, 14), 0xf8f6f0, 0, .27, 0, im);
    mesh(shape(T.ConeGeometry, .16, .5, 14), 0xffffff, 0, .3, -.02, im).scale.z = .8;
    mesh(shape(T.TorusGeometry, .135, .008, 6, 22), 0xd9b25a, 0, .04, 0, im).rotation.x = Math.PI / 2;
    mesh(shape(T.SphereGeometry, .05, 10, 8), 0xf1d2bc, 0, .6, .01, im);
    mesh(shape(T.ConeGeometry, .07, .14, 12), 0xffffff, 0, .62, -.01, im);
    mesh(shape(T.CylinderGeometry, .045, .04, .04, 10), 0xd9b25a, 0, .69, 0, im);
    for (let i = 0; i < 5; i++) mesh(shape(T.ConeGeometry, .008, .03, 4), 0xd9b25a, Math.cos(i * 1.26) * .04, .72, Math.sin(i * 1.26) * .04, im);
    mesh(shape(T.SphereGeometry, .025, 8, 6), 0xf1d2bc, 0, .42, .07, im);
    for (let i = 0; i < 9; i++) mesh(shape(T.SphereGeometry, .008, 5, 4), 0xeaeaea, Math.sin(i / 8 * Math.PI) * .05 - .025, .4 - i * .022, .09, im);
    glow(im, 0, .45, .05, 0xfff3cf, 1.6);
    g.add(rosasCantinho, velas); rosasCantinho.visible = false; velas.visible = false;
    for (const x of [-.38, .38]) {
      mesh(shape(T.CylinderGeometry, .03, .03, .2, 8), 0xfffaf0, x, .94, .12, g);
      glow(velas, x, 1.08, .12, 0xffc46b, .6);
    }
    for (let i = 0; i < 5; i++) {
      const x = -.3 + i * .15, z = .2;
      mesh(shape(T.CylinderGeometry, .008, .008, .16, 4), 0x3f7a3a, x, .92, z, rosasCantinho);
      mesh(shape(T.SphereGeometry, .04, 8, 6), 0xffffff, x, 1.01, z, rosasCantinho);
    }
  }
  let trilha = [];
  function posicionarMM() {
    maria.root.position.set(MARIA_P.x, 0, MARIA_P.z); maria.root.rotation.y = Math.atan2(-MARIA_P.x, -MARIA_P.z);
    manuela.root.position.copy(MANU_P); manuela.root.rotation.y = anguloPalco;
  }
  posicionarMM();
  function animarMM(t) {
    const passo = jogo.cena?.passo;
    maria.animar(t, passo?.pm || 'normal');
    manuela.animar(t, passo?.pu || 'normal');
    for (const b of trilha) if (b.visible) { b.rotation.y = t * 2; b.position.y = .25 + Math.sin(t * 3 + b.position.x) * .05; }
  }
  // trilha de balas que o Krampus derrubou até a caixinha do dinheiro
  function montarTrilha(ate) {
    for (const b of trilha) b.removeFromParent(); trilha = [];
    const n = 14;
    for (let i = 1; i <= n; i++) {
      const k = i / (n + 1), p = spot(MARIA_P.x + (ate.x - MARIA_P.x) * k, MARIA_P.z + (ate.z - MARIA_P.z) * k, .3);
      const b = bala(i); b.position.set(p.x, .25, p.z); b.scale.setScalar(1.6); scene.add(b); trilha.push(b);
    }
  }
  function tickTrilha() {
    for (const b of trilha) {
      if (!b.visible || distXZ(cam.position, b.position.x, b.position.z) > 1.2) continue;
      b.visible = false; earn(10); sound(1200 + Math.random() * 600, .08);
    }
  }

  // ------------------------------------------------------------------ novas construções, Ronaldo, Denis e minigames
  // Capela de São José (sino que protege a vila), ringue do Ronaldo (treino de reflexo e guerra de neve),
  // ateliê do Denis (prova de figurinos) e lago congelado (patinação e desafio do gelo).
  const recordes = ler('natal3d-mini-v1', {});
  const salvarRec = () => gravar('natal3d-mini-v1', recordes);
  function assar(grupo) {   // funde as peças estáticas sem textura numa malha só (poucas chamadas de desenho no celular)
    grupo.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(grupo.matrixWorld).invert(), partes = [];
    grupo.traverse(o => {
      const m = o.material;
      if (o.isMesh && !o.userData.vivo && m?.isMeshStandardMaterial && !m.map && !m.transparent && !(m.emissive && m.emissive.getHex())) partes.push(o);
    });
    if (partes.length < 2) return;
    const lista = partes.map(o => ({geometry: o.geometry.index ? o.geometry : o.geometry.toNonIndexed(), matrix: new T.Matrix4().multiplyMatrices(inv, o.matrixWorld), color: o.material.color, useColors: false}));
    partes.forEach(o => o.removeFromParent());
    const malha = new T.Mesh(mergeParts(lista), new T.MeshStandardMaterial({vertexColors: true, roughness: .85}));
    malha.castShadow = malha.receiveShadow = true; grupo.add(malha);
  }
  const vivo = o => { o.userData.vivo = true; return o; };
  function placaTexto(texto, w, h, fundo = '#163447', cor = '#ffe5a6', borda = '#efca81') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w);
    const q = cv.getContext('2d'); q.fillStyle = fundo; q.fillRect(0, 0, cv.width, cv.height);
    q.strokeStyle = borda; q.lineWidth = 8; q.strokeRect(5, 5, cv.width - 10, cv.height - 10);
    q.fillStyle = cor; q.font = `bold ${Math.round(cv.height * .42)}px Georgia`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(texto, 256, cv.height / 2);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
    return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: tx, toneMapped: false}));
  }
  // lugares já ocupados (o que este arquivo construiu e não entrou na grade de colisão)
  const reservados = [];
  const reservar = (x, z, mx, mz = mx) => reservados.push({x1: x - mx, x2: x + mx, z1: z - mz, z2: z + mz});
  reservar(CAMPO.x, CAMPO.z, CAMPO.meiaL + 1.8, CAMPO.meioC + 1.2); reservar(BARRACA.x, BARRACA.z, 2.2); reservar(S.x, S.z, 6.5);
  reservar(D.x, D.z, 3.5); reservar(8, -8, 3.8); reservar(THA_ARVORE.x, THA_ARVORE.z, 1.5); reservar(0, 0, 4.5); reservar(PORTAO.x, PORTAO.z, 3);
  for (const j of jovens) reservar(j.casa.x, j.casa.z, 2.2);
  for (const n of questNPCs) reservar(n.position.x, n.position.z, 2);
  for (const e of ENFEITES) reservar(e.x, e.z, 1.5);
  function areaLivre(cx, cz, w, d) {
    if (Math.abs(cx) + w / 2 > 42.5 || Math.abs(cz) + d / 2 > 42.5) return false;
    for (const r of reservados) if (cx + w / 2 + 1.2 > r.x1 && cx - w / 2 - 1.2 < r.x2 && cz + d / 2 + 1.2 > r.z1 && cz - d / 2 - 1.2 < r.z2) return false;
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
      const x = cx - w / 2 + w * i / 6, z = cz - d / 2 + d * j / 6;
      if (!safe(x, z, .6) || blockedForEnemy(x, z, .6)) return false;
    }
    return true;
  }
  function acharLugar(cands, w, d) {
    for (const [x, z] of cands) for (const [ox, oz] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 3], [-3, -3], [3, -3], [-3, 3], [5, 0], [0, 5], [-5, 0], [0, -5]])
      if (areaLivre(x + ox, z + oz, w, d)) { reservar(x + ox, z + oz, w / 2, d / 2); return {x: x + ox, z: z + oz}; }
    return null;
  }
  const paredes = [], postes = [], predios = [];
  function parede(g, x, z, w, d, h, cor) {   // x, z relativos ao grupo (sem rotação)
    mesh(shape(T.BoxGeometry, w, h, d), cor, x, h / 2, z, g);
    paredes.push({x: g.position.x + x, z: g.position.z + z, w, d, height: h});
  }
  // casinha retangular com porta no lado virado para o centro da vila (eixo z)
  function casa(g, w, d, h, cor, porta, corTelhado, larguraPorta = 2.2) {
    const pz = porta * d / 2;
    parede(g, 0, -pz, w, .3, h, cor);
    for (const s of [-1, 1]) parede(g, s * w / 2, 0, .3, d, h, cor);
    const lado = (w - larguraPorta) / 2;
    for (const s of [-1, 1]) parede(g, s * (larguraPorta / 2 + lado / 2), pz, lado, .3, h, cor);
    mesh(shape(T.BoxGeometry, larguraPorta + .3, .5, .32), cor, 0, h - .25, pz, g);
    const t = mesh(shape(T.ConeGeometry, 1, 1, 4), corTelhado, 0, h + 1.3, 0, g); t.rotation.y = Math.PI / 4; t.scale.set(w * .76, 2.6, d * .76);
    mesh(shape(T.BoxGeometry, w + .5, .2, d + .5), 0xe9f4ff, 0, h + .05, 0, g);
    mesh(shape(T.BoxGeometry, w - .2, .05, d - .2), 0x9a7a62, 0, .03, 0, g);
  }
  const dirCentro = (p) => p.z > 0 ? -1 : 1;   // porta no lado de z que olha para a praça

  // --- Capela de São José -----------------------------------------------------
  let capela = null, sino = null, sinoBalanço = 0, sinoEspera = 0;
  const CAP = acharLugar([[31, -31], [-31, 31], [31, 31], [36, 14], [-9, 38], [12, -35], [-36, -31]], 9, 15);
  if (CAP) {
    const g = new T.Group(); g.position.set(CAP.x, 0, CAP.z); scene.add(g); capela = g;
    const porta = dirCentro(CAP), W = 8, Dd = 12, H = 5.2;
    casa(g, W, Dd, H, 0xf2eee4, porta, 0x8a3b2e, 2.4);
    // torre do sino ao lado da porta
    const tx = W / 2 - 1.3, tz = porta * (Dd / 2 + 1.4);
    parede(g, tx, tz, 2.6, 2.6, 10, 0xece6d8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(shape(T.BoxGeometry, .3, 2.4, .3), 0xece6d8, tx + sx * 1.15, 11.2, tz + sz * 1.15, g);
    const tt = mesh(shape(T.ConeGeometry, 2.1, 2.2, 4), 0x8a3b2e, tx, 13.5, tz, g); tt.rotation.y = Math.PI / 4;
    mesh(shape(T.BoxGeometry, .12, 1.1, .12), 0xd9b25a, tx, 15.1, tz, g); mesh(shape(T.BoxGeometry, .6, .12, .12), 0xd9b25a, tx, 15.3, tz, g);
    sino = new T.Group(); sino.position.set(g.position.x + tx, 11.9, g.position.z + tz); scene.add(sino);
    const bronze = new T.MeshStandardMaterial({color: 0xc99a3c, metalness: .6, roughness: .35});
    const corpo = new T.Mesh(new T.CylinderGeometry(.35, .62, .9, 16, 1, true), bronze); corpo.position.y = -.45; corpo.material.side = T.DoubleSide; sino.add(corpo);
    const topo = new T.Mesh(new T.SphereGeometry(.35, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), bronze); sino.add(topo);
    // fachada: rosácea e cruz
    const ros = vivo(mesh(shape(T.CircleGeometry, .9, 18), 0xffd27a, 0, H - 1.2, porta * (Dd / 2 + .16), g));
    ros.material = new T.MeshStandardMaterial({color: 0xffd27a, emissive: 0xd88a3a, emissiveIntensity: .9}); if (porta < 0) ros.rotation.y = Math.PI;
    glow(g, 0, H - 1.2, porta * (Dd / 2 + .3), 0xffc46b, 2.2);
    mesh(shape(T.BoxGeometry, .15, 1.2, .15), 0xd9b25a, 0, H + 3.2, porta * (Dd / 2 - .6), g); mesh(shape(T.BoxGeometry, .6, .15, .15), 0xd9b25a, 0, H + 3.4, porta * (Dd / 2 - .6), g);
    // vitrais nas laterais
    const coresVitral = [0x5aa9ff, 0xff5d73, 0xffd23f, 0x3ddc97];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const v = vivo(mesh(shape(T.BoxGeometry, .08, 1.6, .8), coresVitral[(i + (s > 0 ? 1 : 0)) % 4], s * (W / 2 + .17), 2.8, -3.5 + i * 3.5, g));
      v.material = new T.MeshStandardMaterial({color: coresVitral[(i + (s > 0 ? 1 : 0)) % 4], emissive: coresVitral[(i + (s > 0 ? 1 : 0)) % 4], emissiveIntensity: .6});
    }
    // dentro: bancos, altar e São José
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const z = porta * (Dd / 2 - 3) - porta * i * 1.4;
      mesh(shape(T.BoxGeometry, 2.4, .12, .5), 0x7a5236, s * 1.9, .5, z, g); mesh(shape(T.BoxGeometry, 2.4, .7, .08), 0x6b4a33, s * 1.9, .8, z - porta * .25, g);
      for (const x of [-1.05, 1.05]) mesh(shape(T.BoxGeometry, .08, .5, .45), 0x5a3c2a, s * 1.9 + x, .25, z, g);
    }
    const az = -porta * (Dd / 2 - 1.3);
    mesh(shape(T.BoxGeometry, 2.4, 1, 1), 0xf4efe4, 0, .5, az, g); mesh(shape(T.BoxGeometry, 2.5, .06, 1.1), 0xd9b25a, 0, 1.02, az, g);
    mesh(shape(T.BoxGeometry, .14, 2, .14), 0x7a5236, 0, 3.2, -porta * (Dd / 2 - .3), g); mesh(shape(T.BoxGeometry, 1, .14, .14), 0x7a5236, 0, 3.6, -porta * (Dd / 2 - .3), g);
    const sj = new T.Group(); sj.position.set(2.8, 0, az); sj.rotation.y = porta < 0 ? Math.PI : 0; g.add(sj);
    mesh(shape(T.BoxGeometry, .7, .6, .7), 0xe8e2d4, 0, .3, 0, sj);
    mesh(shape(T.ConeGeometry, .3, 1.1, 12), 0x6b4a33, 0, 1.15, 0, sj); mesh(shape(T.ConeGeometry, .26, 1, 12), 0x3f6b4a, 0, 1.1, .05, sj);
    mesh(shape(T.SphereGeometry, .13, 10, 8), 0xe3b48f, 0, 1.82, 0, sj); mesh(shape(T.SphereGeometry, .14, 10, 8), 0x5a3c2a, 0, 1.87, -.04, sj).scale.set(1, .8, 1);
    mesh(shape(T.SphereGeometry, .1, 8, 6), 0xf5f1e6, .08, 1.45, .2, sj); mesh(shape(T.SphereGeometry, .06, 8, 6), 0xe3b48f, .08, 1.58, .22, sj);
    mesh(shape(T.CylinderGeometry, .015, .015, .9, 5), 0x3f7a3a, -.2, 1.45, .18, sj); mesh(shape(T.SphereGeometry, .06, 8, 6), 0xffffff, -.2, 1.92, .18, sj);
    glow(g, 0, 1.4, az, 0xffd59a, 3.2); glow(g, 0, 3.5, 0, 0xfff1d6, 6);
    const placa = placaTexto('CAPELA DE SÃO JOSÉ', 4.2, .7); placa.position.set(0, H - .2, porta * (Dd / 2 + .17)); if (porta < 0) placa.rotation.y = Math.PI; g.add(placa);
    assar(g);
    predios.push({x1: CAP.x - W / 2, x2: CAP.x + W / 2, z1: CAP.z - Dd / 2, z2: CAP.z + Dd / 2, cor: '#efe6d2'});
    capela.userData = {porta, Dd, W, sjPos: () => { const v = V3(); sj.getWorldPosition(v); return v; }};
  }
  const portaCapela = () => capela && {x: CAP.x, z: CAP.z + capela.userData.porta * (capela.userData.Dd / 2 + 2)};

  // --- Ringue do Ronaldo --------------------------------------------------------
  let ringue = null; const pads = []; let saco = null;
  const RG = acharLugar([[-15, -17], [16, -20], [-16, 14], [26, 18], [-28, 20], [24, -6], [-30, -8]], 8, 9);
  if (RG) {
    const g = new T.Group(); g.position.set(RG.x, 0, RG.z); scene.add(g); ringue = g;
    mesh(shape(T.BoxGeometry, 6.4, .18, 6.4), 0x2f5d8a, 0, .09, 0, g); mesh(shape(T.BoxGeometry, 6.6, .1, 6.6), 0xe9eef2, 0, .05, 0, g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(shape(T.CylinderGeometry, .1, .1, 1.5, 8), sx * sz > 0 ? 0xc0262e : 0x2a5bd0, sx * 3, .75, sz * 3, g);
    for (const y of [.55, .9, 1.25]) for (const s of [-1, 1]) { mesh(shape(T.BoxGeometry, 6, .05, .05), 0xf4f4f4, 0, y, s * 3, g); mesh(shape(T.BoxGeometry, .05, .05, 6), 0xf4f4f4, s * 3, y, 0, g); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(shape(T.BoxGeometry, .2, 3.8, .2), 0x5a3c2a, sx * 3.9, 1.9, sz * 3.9, g);
    mesh(shape(T.BoxGeometry, 8.2, .2, 8.2), 0x7b1f2e, 0, 3.9, 0, g); mesh(shape(T.BoxGeometry, 8.4, .25, 8.4), 0xe9f4ff, 0, 4.1, 0, g);
    // quadro de alvos (fica no fundo, virado para o ringue)
    const fz = -4.2;
    mesh(shape(T.BoxGeometry, 3.4, .14, .14), 0x6b4a33, 0, 2.5, fz, g); mesh(shape(T.BoxGeometry, 3.4, .14, .14), 0x6b4a33, 0, .6, fz, g);
    for (const x of [-1.7, 1.7]) mesh(shape(T.BoxGeometry, .14, 2.6, .14), 0x6b4a33, x, 1.3, fz, g);
    for (let i = 0; i < 6; i++) {
      const x = -1.1 + (i % 3) * 1.1, y = i < 3 ? 2.0 : 1.1;
      const mat = new T.MeshStandardMaterial({color: 0xc0262e, emissive: 0xffe066, emissiveIntensity: 0, roughness: .4});
      const p = new T.Mesh(new T.CylinderGeometry(.28, .28, .08, 18), mat); p.rotation.x = Math.PI / 2; p.position.set(x, y, fz + .1); vivo(p); g.add(p);
      mesh(shape(T.CylinderGeometry, .12, .12, .09, 12), 0xf4f4f4, x, y, fz + .12, g).rotation.x = Math.PI / 2;
      pads.push(p);
    }
    saco = new T.Group(); saco.position.set(RG.x + 2.4, 3.8, RG.z + 2.4); scene.add(saco);
    mesh(shape(T.CylinderGeometry, .015, .015, 1, 4), 0x333333, 0, -.5, 0, saco);
    mesh(shape(T.CylinderGeometry, .3, .3, 1.1, 12), 0x7b1f2e, 0, -1.55, 0, saco);
    const placa = placaTexto('RINGUE DO RONALDO', 3.6, .6, '#1b1d22', '#e8c04a', '#e8c04a'); placa.position.set(0, 3.55, 4.02); g.add(placa);
    const placa2 = placa.clone(); placa2.position.z = -4.02; placa2.rotation.y = Math.PI; g.add(placa2);
    assar(g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) postes.push({x: RG.x + sx * 3.9, z: RG.z + sz * 3.9, r: .2});
    predios.push({x1: RG.x - 4, x2: RG.x + 4, z1: RG.z - 4, z2: RG.z + 4, cor: '#d9707e'});
  }

  // --- Ateliê do Denis ----------------------------------------------------------
  let atelie = null; const manequins = [];
  const AT = acharLugar([[24, 11], [-14, 10], [16, 24], [-16, -16], [24, -12], [-26, 12], [12, 30]], 7.5, 6.5);
  if (AT) {
    const g = new T.Group(); g.position.set(AT.x, 0, AT.z); scene.add(g); atelie = g;
    const porta = dirCentro(AT), W = 7, Dd = 6, H = 3.3;
    casa(g, W, Dd, H, 0xd9c2e8, porta, 0x4b2f5e);
    for (let i = 0; i < 3; i++) {   // manequins no fundo
      const m = new T.Group(); m.position.set(-2 + i * 2, 0, -porta * (Dd / 2 - .9)); m.rotation.y = porta > 0 ? 0 : Math.PI; g.add(m);
      mesh(shape(T.CylinderGeometry, .25, .3, .06, 12), 0x2b2f36, 0, .03, 0, m); mesh(shape(T.CylinderGeometry, .03, .03, .9, 6), 0x2b2f36, 0, .5, 0, m);
      const roupa = vivo(new T.Mesh(new T.ConeGeometry(.36, 1.1, 14), new T.MeshStandardMaterial({color: 0xf2efe8, roughness: .8}))); roupa.position.y = 1.35; roupa.castShadow = true; m.add(roupa);
      mesh(shape(T.SphereGeometry, .14, 10, 8), 0xe8dcc8, 0, 2.02, 0, m);
      manequins.push({g: m, roupa});
    }
    mesh(shape(T.BoxGeometry, 2.4, .06, .06), 0xb5b3ad, porta > 0 ? 2.4 : -2.4, 1.8, 0, g).rotation.y = Math.PI / 2;
    for (let i = 0; i < 6; i++) mesh(shape(T.BoxGeometry, .5, .9, .1), [0xff7eb6, 0x5aa9ff, 0xffd23f, 0x3ddc97, 0xc77dff, 0xff8c42][i], porta > 0 ? 2.4 : -2.4, 1.3, -1 + i * .4, g).rotation.y = Math.PI / 2;
    const espelho = vivo(mesh(shape(T.BoxGeometry, .06, 1.8, .9), 0xbfe3ff, porta > 0 ? -3.3 : 3.3, 1.2, 0, g)); espelho.material = new T.MeshStandardMaterial({color: 0xd6efff, metalness: .8, roughness: .05});
    mesh(shape(T.BoxGeometry, 1.2, .8, .6), 0x7a5236, porta > 0 ? -2 : 2, .4, porta * 1.2, g);
    glow(g, 0, 2.8, 0, 0xffe7f3, 4);
    const vitrine = vivo(mesh(shape(T.BoxGeometry, 1.8, 1.2, .05), 0xffe7f3, 2.3, 1.7, porta * (Dd / 2 + .17), g));
    vitrine.material = new T.MeshStandardMaterial({color: 0xffe7f3, emissive: 0xff9ccf, emissiveIntensity: .5});
    const placa = placaTexto('ATELIÊ DO DENIS', 3.4, .6, '#2b1838', '#ffd1e6', '#ff9ccf'); placa.position.set(0, H + .45, porta * (Dd / 2 + .2)); if (porta < 0) placa.rotation.y = Math.PI; g.add(placa);
    assar(g);
    atelie.userData = {porta, Dd};
    predios.push({x1: AT.x - W / 2, x2: AT.x + W / 2, z1: AT.z - Dd / 2, z2: AT.z + Dd / 2, cor: '#c9a8e0'});
  }

  // --- Lago congelado -------------------------------------------------------------
  let lago = null; const LRX = 6.5, LRZ = 4.5;
  const LG = acharLugar([[-26, 28], [26, 30], [-30, -32], [30, -28], [34, 6], [-34, 6], [6, 36]], 15, 11);
  if (LG) {
    const g = new T.Group(); g.position.set(LG.x, 0, LG.z); scene.add(g); lago = g;
    const borda = mesh(shape(T.CircleGeometry, 1, 40), 0xf2f7fb, 0, .025, 0, g); borda.rotation.x = -Math.PI / 2; borda.scale.set(LRX + .6, LRZ + .6, 1);
    const gelo = vivo(new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshStandardMaterial({color: 0xa9dcf2, roughness: .08, metalness: .25}))); gelo.rotation.x = -Math.PI / 2; gelo.position.y = .04; gelo.scale.set(LRX, LRZ, 1); gelo.receiveShadow = true; g.add(gelo);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; mesh(shape(T.ConeGeometry, .08, .9, 5), 0x7d8f5a, Math.cos(a) * (LRX + .5), .45, Math.sin(a) * (LRZ + .5), g); }
    for (const s of [-1, 1]) { mesh(shape(T.BoxGeometry, 1.8, .1, .5), 0x7a5236, s * (LRX + 1.6), .45, 0, g); for (const x of [-.7, .7]) mesh(shape(T.BoxGeometry, .1, .45, .45), 0x5a3c2a, s * (LRX + 1.6) + x, .22, 0, g); }
    mesh(shape(T.BoxGeometry, .12, 1.6, .12), 0x6b4a33, 0, .8, LRZ + 1.2, g);
    const placa = placaTexto('LAGO CONGELADO', 2.4, .5); placa.position.set(0, 1.55, LRZ + 1.28); g.add(placa);
    const placaB = placa.clone(); placaB.rotation.y = Math.PI; placaB.position.z = LRZ + 1.12; g.add(placaB);
    assar(g);
    predios.push({x1: LG.x - LRX, x2: LG.x + LRX, z1: LG.z - LRZ, z2: LG.z + LRZ, cor: '#a9dcf2'});
  }
  const noGelo = p => lago && ((p.x - LG.x) / LRX) ** 2 + ((p.z - LG.z) / LRZ) ** 2 < 1;
  if (paredes.length || postes.length) c.colisao(paredes, postes);

  // --- Ronaldo e Denis -----------------------------------------------------------
  const ronaldo = criarRonaldo(), denis = criarDenis(); scene.add(ronaldo.root, denis.root);
  const RON_P = RG ? {x: RG.x + 1.6, z: RG.z + 2.4} : spot(-12, -14, 1);
  const DEN_P = AT ? {x: AT.x, z: AT.z + atelie.userData.porta * .6} : spot(14, 14, 1);
  function posicionarRD() {
    ronaldo.root.position.set(RON_P.x, 0, RON_P.z); ronaldo.root.rotation.y = saco ? Math.atan2(saco.position.x - RON_P.x, saco.position.z - RON_P.z) : 0;
    denis.root.position.set(DEN_P.x, 0, DEN_P.z); denis.root.rotation.y = AT ? (atelie.userData.porta > 0 ? 0 : Math.PI) : 0;
  }
  posicionarRD();

  // --- Padre Aldo ----------------------------------------------------------------------
  // O pároco da Paróquia Santo Antônio do Limão fica na Capela de São José, diante do altar, de mãos juntas
  // (como na foto). Ao lado dele fica a coroa do Advento: as velas voltam e acendem na história "As velas do Advento".
  const aldo = criarPadreAldo(); aldo.root.name = 'padre-aldo'; scene.add(aldo.root);
  let ALDO_P, ALDO_ANG, bencaoT = 0, bencaoEspera = 0;
  const coroa = new T.Group(), velasCoroa = new T.Group(), chamasCoroa = new T.Group();
  if (capela) {
    const pz = capela.userData.porta;
    ALDO_P = {x: CAP.x, z: CAP.z - pz * 3.4}; ALDO_ANG = pz > 0 ? 0 : Math.PI;
    coroa.position.set(CAP.x - 1.5, 0, CAP.z - pz * 3.55);
  } else {
    const p = spot(-8.5, 8.5, 1.2); ALDO_P = {x: p.x, z: p.z}; ALDO_ANG = Math.atan2(-p.x, -p.z);
    coroa.position.set(p.x + 1.3, 0, p.z);
  }
  {
    coroa.name = 'coroa-advento'; scene.add(coroa); coroa.add(velasCoroa, chamasCoroa);
    mesh(shape(T.CylinderGeometry, .05, .08, .9, 10), 0x6b4a33, 0, .45, 0, coroa);
    mesh(shape(T.CylinderGeometry, .4, .4, .05, 20), 0x5a3c2a, 0, .92, 0, coroa);
    const ramo = mesh(shape(T.TorusGeometry, .3, .075, 8, 26), 0x2f6b3a, 0, 1.0, 0, coroa); ramo.rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .2; mesh(shape(T.SphereGeometry, .035, 6, 5), i % 3 ? 0x24552f : 0xc0262e, Math.cos(a) * .3, 1.06, Math.sin(a) * .3, coroa); }
    for (const k of [-1, 1]) mesh(shape(T.BoxGeometry, .1, .06, .025), 0x6a2a8a, k * .055, 1.02, .385, coroa).rotation.z = k * .35;   // laço roxo
    mesh(shape(T.SphereGeometry, .025, 6, 5), 0x6a2a8a, 0, 1.02, .39, coroa);
    const corVela = [0x7d4bc2, 0x7d4bc2, 0xf08cc0, 0x7d4bc2];
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * .3, z = Math.sin(a) * .3;
      mesh(shape(T.CylinderGeometry, .045, .045, .3, 10), corVela[i], x, 1.17, z, velasCoroa);
      const ch = mesh(shape(T.ConeGeometry, .022, .07, 8), 0xffd36e, x, 1.36, z, chamasCoroa); ch.material = c.bossGlow(0xffb43a); ch.castShadow = false;
      glow(chamasCoroa, x, 1.38, z, 0xffc46b, .55);
    }
  }
  function atualizarCoroa() {
    const s = E('aldo');
    velasCoroa.visible = s.feito || s.etapa >= 2; chamasCoroa.visible = s.feito || s.etapa >= 3;
  }
  function posicionarAldo() { aldo.root.position.set(ALDO_P.x, 0, ALDO_P.z); aldo.root.rotation.y = ALDO_ANG; }
  posicionarAldo();
  const planoCoroa = () => { const p = coroa.position, pz = capela ? capela.userData.porta : 1; return {cam: V3(p.x - .45, 1.9, p.z + pz * 1.0), olhar: V3(p.x, 1.08, p.z)}; };
  const BENCAOS = ['Padre Aldo: “Deus te abençoe e te guarde!”', 'Padre Aldo: “Vá em paz... e cuidado com os Krampus!”', 'Padre Aldo: “O Senhor esteja com você. Feliz Natal!”'];
  function pedirBencao() {
    bencaoEspera = 90; bencaoT = 2.6; earn(30); conquistar('bencao');
    jogo.life = jogo.vidaMax ?? 100;
    const p = aldo.root.position; particles.burst(V3(p.x, 1.7, p.z)); particles.ring(V3(cam.position.x, .3, cam.position.z));
    [523, 659, 784].forEach((f, i) => setTimeout(() => sound(f, .3), i * 180));
    notice(pick(BENCAOS) + ' Energia cheia! +30');
  }
  function animarAldo(dt, t) {
    const passo = jogo.cena?.passo;
    if (bencaoT > 0 && !jogo.cena) {
      bencaoT -= dt; const p = aldo.root.position;
      aldo.root.rotation.y = bencaoT > 0 ? Math.atan2(cam.position.x - p.x, cam.position.z - p.z) : ALDO_ANG;
    }
    aldo.animar(t, passo?.pa || (bencaoT > 0 ? 'abencoa' : 'reza'));
  }

  // --- minigames -----------------------------------------------------------------------
  const miniHud = document.createElement('div'); miniHud.id = 'miniHud'; miniHud.hidden = true; document.body.appendChild(miniHud);
  const acaoBtn = document.createElement('button'); acaoBtn.id = 'acaoBtn'; acaoBtn.type = 'button'; acaoBtn.hidden = true; document.body.appendChild(acaoBtn);
  const css3 = document.createElement('style');
  css3.textContent = `
#miniHud{position:absolute;z-index:4;left:50%;top:42px;transform:translateX(-50%);padding:9px 16px;border-radius:12px;background:#1c1630ee;border:1px solid #ffd77b88;color:#fff4d9;font:800 15px system-ui;pointer-events:none;box-shadow:0 6px 20px #0008;text-align:center}
#miniHud[hidden],#acaoBtn[hidden]{display:none}
#acaoBtn{position:absolute;z-index:5;left:50%;bottom:220px;transform:translateX(-50%);font:700 14px system-ui;padding:11px 16px;border-radius:12px;background:#6b3fa0;border:1px solid #e3c9ff88;color:#fff;box-shadow:0 5px 18px #0008}
body:not(.playing) :is(#miniHud,#acaoBtn),body.cinema :is(#miniHud,#acaoBtn){visibility:hidden}
@media(pointer:coarse){#miniHud{top:max(40px,env(safe-area-inset-top));font-size:12px;padding:6px 12px}#acaoBtn{bottom:max(104px,env(safe-area-inset-bottom));font-size:13px;padding:10px 14px}}
`;
  document.head.appendChild(css3);
  let mini = null;
  const bolasNeve = [], geoNeve = new T.SphereGeometry(.16, 10, 8), matNeve = new T.MeshStandardMaterial({color: 0xffffff, roughness: .6});
  const flocosGelo = [];
  function raioBate(o, d, cx, cy, cz, r) {
    const vx = cx - o.x, vy = cy - o.y, vz = cz - o.z, t = vx * d.x + vy * d.y + vz * d.z;
    if (t < 0 || t > 32) return false;
    return vx * vx + vy * vy + vz * vz - t * t < r * r;
  }
  function concluirDesafio(id) {
    for (const h of HIST) if (disponivel(h) && etapaAtual(h)?.tipo === 'desafio' && etapaAtual(h).mini === id) avancar(h);
  }
  function terminarMini(ok, texto) {
    const m = mini; mini = null; miniHud.hidden = true;
    for (const p of pads) p.material.emissiveIntensity = 0;
    for (const b of bolasNeve) b.m.removeFromParent(); bolasNeve.length = 0;
    for (const f of flocosGelo) f.removeFromParent(); flocosGelo.length = 0;
    if (m.tipo === 'duelo') posicionarRD();
    if (texto) { notice(texto); (ok ? [784, 988, 1319] : [392, 330]).forEach((f, i) => setTimeout(() => sound(f, .25), i * 130)); }
    if (ok) concluirDesafio(m.tipo);
  }
  function iniciarReflexo() {
    mini = {tipo: 'reflexo', t: 25, acertos: 0, aceso: -1, acesoT: 0, ultimo: -1};
    notice('Treino de reflexo: acerte os alvos que acenderem!'); sound(880, .2);
  }
  function iniciarDuelo() {
    mini = {tipo: 'duelo', meus: 0, dele: 0, lance: 1.6, alvo: {x: RG.x, z: RG.z}, troca: 0, t: 60, flinch: 0};
    ronaldo.root.position.set(RG.x, 0, RG.z - 1);
    notice('Guerra de neve! Acerte o Ronaldo 5 vezes antes de levar 3 bolas.'); sound(660, .3);
  }
  function iniciarGelo() {
    for (const f of flocosGelo) f.removeFromParent(); flocosGelo.length = 0;
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * .85;
      const f = new T.Group(); f.position.set(LG.x + Math.cos(a) * r * LRX, .7, LG.z + Math.sin(a) * r * LRZ);
      const m = new T.Mesh(geoEstrela, matEstrela); m.scale.setScalar(.45); f.add(m); glow(f, 0, 0, 0, 0xbfeaff, 1.2); scene.add(f); flocosGelo.push(f);
    }
    mini = {tipo: 'gelo', t: 35, pegos: 0, tempo: 0};
    notice('Desafio do gelo: pegue os 8 flocos dourados deslizando!'); sound(1100, .3);
  }
  function tickMini(dt, t) {
    if (!mini) return;
    mini.t -= dt;
    if (mini.tipo === 'reflexo') {
      mini.acesoT -= dt;
      if (mini.aceso < 0 || mini.acesoT <= 0) {
        if (mini.aceso >= 0) pads[mini.aceso].material.emissiveIntensity = 0;
        let i; do { i = Math.floor(Math.random() * pads.length); } while (i === mini.ultimo);
        mini.aceso = mini.ultimo = i; mini.acesoT = Math.max(.9, 1.9 - mini.acertos * .08); pads[i].material.emissiveIntensity = 1.6; sound(1500, .05);
      }
      miniHud.textContent = `🥊 Alvos: ${mini.acertos}/10 · ${Math.max(0, Math.ceil(mini.t))}s`;
      if (mini.acertos >= 10) {
        const tempo = 25 - mini.t; recordes.reflexo = Math.min(recordes.reflexo || 99, Math.round(tempo * 10) / 10); salvarRec(); earn(400); conquistar('reflexo');
        terminarMini(true, `Treino completo em ${tempo.toFixed(1)}s! +400`);
      } else if (mini.t <= 0) terminarMini(false, `Tempo esgotado: ${mini.acertos}/10 alvos. Tente de novo!`);
    } else if (mini.tipo === 'duelo') {
      const p = ronaldo.root.position;
      mini.troca -= dt; mini.flinch -= dt;
      if (mini.troca <= 0) { mini.troca = 1.2 + Math.random(); mini.alvo = {x: RG.x + (Math.random() - .5) * 4.6, z: RG.z + (Math.random() - .5) * 4.6}; }
      const dx = mini.alvo.x - p.x, dz = mini.alvo.z - p.z, l = Math.hypot(dx, dz);
      if (l > .1) { const v = Math.min(l, dt * (2 + mini.meus * .3)); p.x += dx / l * v; p.z += dz / l * v; }
      ronaldo.root.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
      mini.lance -= dt;
      if (mini.lance <= 0) {
        mini.lance = Math.max(.75, 1.6 - mini.meus * .18);
        const o = V3(p.x, 1.6, p.z), alvo = cam.position.clone(), dist = o.distanceTo(alvo), T2 = Math.max(.35, dist / 13);
        const v = V3((alvo.x - o.x) / T2, (alvo.y - o.y) / T2 + 4.9 * T2, (alvo.z - o.z) / T2);
        const m = new T.Mesh(geoNeve, matNeve); m.position.copy(o); m.castShadow = true; scene.add(m); bolasNeve.push({m, v}); sound(300, .08);
      }
      for (let i = bolasNeve.length - 1; i >= 0; i--) {
        const b = bolasNeve[i]; b.v.y -= 9.8 * dt; b.m.position.addScaledVector(b.v, dt);
        const q = b.m.position, dy = q.y - (cam.position.y - .25);
        if (Math.hypot(q.x - cam.position.x, q.z - cam.position.z) < .55 && Math.abs(dy) < .6) {
          mini.dele++; c.flash(.5); sound(200, .2); notice(`O Ronaldo te acertou! (${mini.dele}/3)`); particles.burst(q.clone()); b.m.removeFromParent(); bolasNeve.splice(i, 1); continue;
        }
        if (q.y < 0) { particles.burst(V3(q.x, .2, q.z)); b.m.removeFromParent(); bolasNeve.splice(i, 1); }
      }
      miniHud.textContent = `❄ Guerra de neve · você ${mini.meus}/5 · Ronaldo ${mini.dele}/3`;
      if (mini.meus >= 5) { recordes.duelos = (recordes.duelos || 0) + 1; salvarRec(); earn(600); conquistar('neve'); terminarMini(true, 'Você venceu a guerra de neve! +600'); }
      else if (mini.dele >= 3 || mini.t <= 0) terminarMini(false, 'O Ronaldo venceu desta vez. Revanche?');
    } else if (mini.tipo === 'gelo') {
      mini.tempo += dt;
      for (const f of flocosGelo) {
        if (!f.visible) continue;
        f.rotation.y = t * 2; f.position.y = .7 + Math.sin(t * 3 + f.position.x) * .1;
        if (distXZ(cam.position, f.position.x, f.position.z) < 1.2) { f.visible = false; mini.pegos++; earn(40); sound(1300 + mini.pegos * 90, .12); }
      }
      miniHud.textContent = `⛸ Flocos: ${mini.pegos}/8 · ${Math.max(0, Math.ceil(mini.t))}s`;
      if (mini.pegos >= 8) {
        const tempo = Math.round(mini.tempo * 10) / 10, rec = !recordes.gelo || tempo < recordes.gelo;
        if (rec) recordes.gelo = tempo; salvarRec(); earn(400); conquistar('patinador');
        terminarMini(true, `Todos os flocos em ${tempo}s!${rec ? ' Novo recorde!' : ''} +400`);
      } else if (mini.t <= 0) terminarMini(false, `Tempo esgotado: ${mini.pegos}/8 flocos.`);
    }
    if (mini) miniHud.hidden = false;
  }
  // tiros de magia (vêm do jogo principal): alvos do ringue e o Ronaldo na guerra de neve
  function disparo(o, d) {
    tutMagia();
    if (!mini) return;
    if (mini.tipo === 'reflexo' && mini.aceso >= 0) {
      const p = V3(); pads[mini.aceso].getWorldPosition(p);
      if (raioBate(o, d, p.x, p.y, p.z, .36)) {
        pads[mini.aceso].material.emissiveIntensity = 0; mini.aceso = -1; mini.acertos++; particles.burst(p); sound(1700, .1);
      }
    } else if (mini.tipo === 'duelo' && mini.flinch <= 0) {
      const p = ronaldo.root.position;
      if (raioBate(o, d, p.x, 1.05, p.z, .62)) { mini.meus++; mini.flinch = .35; particles.burst(V3(p.x, 1.3, p.z)); sound(900, .12); }
    }
  }
  // gelo: no lago o movimento escorrega (inércia)
  const velGelo = {x: 0, z: 0};
  function deslize(mx, mz, dt, p) {
    if (!noGelo(p) || dt <= 0) { velGelo.x = mx / Math.max(dt, .001); velGelo.z = mz / Math.max(dt, .001); return [mx, mz]; }
    const k = Math.min(1, dt * 1.4);
    velGelo.x += (mx / dt * 1.15 - velGelo.x) * k; velGelo.z += (mz / dt * 1.15 - velGelo.z) * k;
    return [velGelo.x * dt, velGelo.z * dt];
  }
  // sino da capela: acalma a vila (energia de volta e Krampus atordoados)
  function tocarSino() {
    sinoEspera = 60; sinoBalanço = 2.4; earn(50); conquistar('sino');
    jogo.life = Math.min(jogo.vidaMax ?? 100, jogo.life + 40);
    for (const e of jogo.enemies) if (distXZ(e.position, CAP.x, CAP.z) < 22) e.userData.stun = Math.max(e.userData.stun, 4);
    [196, 247, 294, 196].forEach((f, i) => setTimeout(() => sound(f, 1.2), i * 420));
    notice('O sino da Capela de São José tocou! +40 de energia e os Krampus ficaram tontos');
  }
  // --- moda: prova de figurinos no ateliê ---
  const MODA = [
    {quem: 'o anjo da anunciação', ops: [
      ['Túnica branca com faixa dourada e asas de penas', 2, 0xf4f1e8, 'Isso! Leve, luminoso, celestial. Parece que acabou de descer do céu.'],
      ['Jaqueta jeans com glitter prateado', 1, 0x8fb3d9, 'Ousado... o brilho combina com anjo, mas o jeans deixa ele com cara de quem pegou ônibus para Nazaré.'],
      ['Capa vermelha de super-herói', 0, 0xc0262e, 'Hahaha! O anjo Gabriel não é super-herói. Mas anotei a ideia para a peça de Páscoa.']]},
    {quem: 'Maria, a mãe de Jesus', ops: [
      ['Manto azul-celeste sobre vestido branco', 2, 0x4f7fd0, 'Clássico! O azul do céu e o branco. A Ana vai ficar linda.'],
      ['Vestido rosa de festa com paetês', 0, 0xff7eb6, 'Lindo para formatura... mas a Maria estava num estábulo, não num baile.'],
      ['Túnica bege simples com lenço azul', 1, 0xd8c8a8, 'Gostei, bem pé no chão. Só falta mais azul para a gente reconhecer de longe.']]},
    {quem: 'José, o carpinteiro', ops: [
      ['Túnica marrom, cinto de corda e cajado', 2, 0x7a5236, 'Perfeito. Simples, forte, trabalhador. O Ronaldo vai arrasar.'],
      ['Terno preto e gravata', 0, 0x1d1f26, 'Elegante, mas José era carpinteiro. Terno numa estrebaria? Nem eu tenho essa coragem.'],
      ['Túnica cinza com avental de couro', 1, 0x8a8f96, 'Boa! O avental de carpinteiro é um detalhe esperto. Só o cinza ficou meio triste.']]},
    {quem: 'um rei mago', ops: [
      ['Manto vinho com bordado dourado e coroa', 2, 0x7b1f3a, 'Majestade! Rei mago tem que entrar e todo mundo saber que veio de longe.'],
      ['Roupa de astronauta', 0, 0xdfe3ea, 'Eles seguiram uma estrela... mas não precisava ir até ela!'],
      ['Túnica verde com turbante dourado', 1, 0x2f7a52, 'Muito bom, tem cara de viajante do Oriente. Só faltou um brilho de rei.']]},
    {quem: 'um pastor de Belém', ops: [
      ['Túnica de lã crua, colete de pele e cajado', 2, 0xcbb894, 'Isso aí! Cheirinho de ovelha, no bom sentido. O Lucas vai amar.'],
      ['Roupa de mergulho', 0, 0x1f2a3a, 'Hahaha, os pastores estavam no campo, não no mar!'],
      ['Calça jeans e camisa xadrez', 1, 0x9a3b3b, 'Pastor de festa junina! Quase... mas Belém não fica no interior de Minas.']]},
    {quem: 'a estrela do coral', ops: [
      ['Bata prateada com estrelinhas bordadas', 2, 0xd9dde6, 'Brilhou! O coral vai parecer um céu inteiro.'],
      ['Camiseta de banda de rock', 0, 0x222222, 'Vai cantar Noite Feliz ou abrir show de rock?'],
      ['Bata amarela lisa', 1, 0xf2c94c, 'Bonita e alegre! Com uns bordados ficaria perfeita.']]},
  ];
  function cenaModa(historia) {
    const temas = historia ? MODA.slice(0, 3) : [...MODA].sort(() => Math.random() - .5).slice(0, 3);
    let pontos = 0;
    const vistaManequim = i => {
      const m = manequins[i]?.g; if (!m) return planoDe('denis');
      const p = V3(); m.getWorldPosition(p); const pz = atelie.userData.porta;
      return {cam: V3(p.x + .6, 1.6, p.z + pz * 2.1), olhar: V3(p.x, 1.35, p.z)};
    };
    const resultado = () => {
      const estrelas = pontos >= 6 ? 3 : pontos >= 4 ? 2 : pontos >= 2 ? 1 : 0;
      const s = E('denis'); s.estrelas = Math.max(s.estrelas || 0, estrelas); recordes.moda = Math.max(recordes.moda || 0, estrelas); salvarRec(); salvarEst();
      earn(150 * estrelas); if (estrelas === 3) conquistar('estilista');
      const txt = ['Zero estrelas... vamos fingir que isso foi um ensaio, tá?', 'Uma estrela. Tem potencial! Eu também comecei assim.', 'Duas estrelas! Você tem olho bom, só precisa de prática.', 'Três estrelas! Perfeito! Você nasceu para a moda!'][estrelas];
      return {...planoDe('denis', true), quem: 'Denis', fala: `${'★'.repeat(estrelas)}${'☆'.repeat(3 - estrelas)} ${txt}`, pd: estrelas >= 2 ? 'comemora' : 'normal'};
    };
    return temas.map((tema, i) => {
      const ops = [...tema.ops].sort(() => Math.random() - .5);
      return {...vistaManequim(i), quem: 'Denis', fala: `Look ${i + 1} de 3: ${tema.quem}. Qual figurino?`, pd: 'normal',
        escolhas: ops.map(([texto, pts, cor, reacao]) => ({texto, acao: () => { pontos += pts; manequins[i]?.roupa.material.color.setHex(cor); sound(pts === 2 ? 1300 : pts ? 900 : 400, .15); },
          passos: () => [{...vistaManequim(i), quem: 'Denis', fala: reacao, pd: pts === 2 ? 'comemora' : 'normal'}, ...(i === temas.length - 1 ? [resultado()] : [])]}))};
    });
  }

  // interações no mundo (botão ✦ e tecla G)
  const ACOES = [
    {pos: () => RG && {x: RG.x, z: RG.z + 1.5}, raio: 3.4, ok: () => !!RG, rotulo: () => `🥊 Treino de reflexo${recordes.reflexo ? ` (recorde ${recordes.reflexo}s)` : ''}`, agir: iniciarReflexo},
    {pos: () => RG && {x: RG.x, z: RG.z - .5}, raio: 3.4, ok: () => !!RG && (E('ronaldo').feito || (E('ronaldo').etapa >= 3)), rotulo: () => `❄ Guerra de neve com o Ronaldo${recordes.duelos ? ` (${recordes.duelos} vitórias)` : ''}`, agir: iniciarDuelo},
    {pos: () => lago && {x: LG.x, z: LG.z + LRZ + 1.6}, raio: 2.8, ok: () => !!lago, rotulo: () => `⛸ Desafio do gelo${recordes.gelo ? ` (recorde ${recordes.gelo}s)` : ''}`, agir: iniciarGelo},
    {pos: () => portaCapela(), raio: 3, ok: () => !!capela, rotulo: () => sinoEspera > 0 ? `🔔 O sino descansa: ${Math.ceil(sinoEspera)}s` : '🔔 Tocar o sino da capela', agir: () => { if (sinoEspera <= 0) tocarSino(); }},
    {pos: () => aldo.root.position, raio: 2.4, ok: () => E('aldo').feito, rotulo: () => bencaoEspera > 0 ? `🙏 Nova bênção em ${Math.ceil(bencaoEspera)}s` : '🙏 Pedir a bênção ao Padre Aldo', agir: () => { if (bencaoEspera <= 0) pedirBencao(); }},
    {pos: () => AT && {x: AT.x, z: AT.z}, raio: 3, ok: () => !!AT && E('denis').feito, rotulo: () => `👗 Desafio de moda${recordes.moda ? ` (melhor: ${'★'.repeat(recordes.moda)})` : ''}`,
      agir: () => { onde0 = cam.position.clone(); c.iniciarCena(cenaModa(false), () => {}); }},
  ];
  let acaoAtual = null;
  function tickAcoes(dt) {
    sinoEspera = Math.max(0, sinoEspera - dt); bencaoEspera = Math.max(0, bencaoEspera - dt);
    acaoAtual = null;
    if (!mini && jogo.active) {
      let melhor = 1e9;
      for (const a of ACOES) { if (!a.ok()) continue; const p = a.pos(); const d = distXZ(cam.position, p.x, p.z); if (d < a.raio && d < melhor) { melhor = d; acaoAtual = a; } }
    }
    acaoBtn.hidden = !acaoAtual;
    if (acaoAtual) acaoBtn.textContent = acaoAtual.rotulo() + (c.mobile ? '' : ' (G)');
  }
  function agir() { if (acaoAtual && jogo.active && !mini) acaoAtual.agir(); }
  acaoBtn.onclick = agir;
  addEventListener('keydown', e => { if (e.code === 'KeyG' && !e.repeat && !jogo.cena) agir(); });
  function animarNovos(dt, t) {
    const passo = jogo.cena?.passo;
    const poseR = passo?.pr || (mini?.tipo === 'duelo' ? (mini.lance < .3 ? 'soco' : 'guarda') : 'soco');
    ronaldo.animar(t, poseR); denis.animar(t, passo?.pd || 'normal');
    if (saco) saco.rotation.z = poseR === 'soco' && !passo ? Math.sin(t * 9) * .08 : saco.rotation.z * .9;
    if (sino) { sinoBalanço = Math.max(0, sinoBalanço - dt); sino.rotation.z = Math.sin(t * 7) * .5 * Math.min(1, sinoBalanço); }
  }

  // ------------------------------------------------------------------ histórias dos personagens
  // Cada personagem tem uma história própria, em etapas, com escolhas que mudam o final.
  // O progresso fica salvo neste navegador (natal3d-personagens-v1).
  const est = ler('natal3d-personagens-v1', {});
  for (const k of Object.keys(est)) if (typeof est[k] !== 'object' || est[k] === null) delete est[k];
  function salvarEst() { gravar('natal3d-personagens-v1', est); }
  function E(id) {
    const s = est[id] ??= {etapa: 0, feito: false, escolha: {}};
    if (!Number.isInteger(s.etapa)) s.etapa = 0; if (typeof s.escolha !== 'object' || !s.escolha) s.escolha = {};
    return s;
  }
  const npc = i => questNPCs[i].position;
  const QUEM = {
    danilo: {nome: 'Danilo', pos: () => D, alt: 2.75},
    estela: {nome: 'Estela', pos: () => npc(1), alt: 2.5}, bento: {nome: 'Bento', pos: () => npc(2), alt: 2.5}, clara: {nome: 'Clara', pos: () => npc(3), alt: 2.5},
    ana: {nome: 'Ana', jovem: 'Ana', alt: 2.05}, pedro: {nome: 'Pedro', jovem: 'Pedro', alt: 2.05}, bia: {nome: 'Bia', jovem: 'Bia', alt: 2.05},
    lucas: {nome: 'Lucas', jovem: 'Lucas', alt: 2.05}, julia: {nome: 'Júlia', jovem: 'Júlia', alt: 2.05},
  };
  for (const q of Object.values(QUEM)) if (q.jovem) q.pos = () => jovem(q.jovem).g.position;
  QUEM.ruan = {nome: NOME_RUAN, pos: () => ruan.root.position, alt: 2.2, plano: perto => planoAmigo(ruan, perto, estadoRuan === 'banco' ? 1.3 : 1.65)};
  QUEM.henrique = {nome: 'Henrique', pos: () => henrique.root.position, alt: 2.2, plano: perto => planoAmigo(henrique, perto, 1.65)};
  QUEM.nicollas = {nome: 'Nicollas', pos: () => nicollas.root.position, alt: 2.2, plano: perto => planoAmigo(nicollas, perto, 1.65)};
  QUEM.maria = {nome: 'Maria', pos: () => maria.root.position, alt: 2.0, plano: perto => planoAmigo(maria, perto, 1.48)};
  QUEM.manuela = {nome: 'Manuela', pos: () => manuela.root.position, alt: 1.95, plano: perto => planoAmigo(manuela, perto, 1.4)};
  QUEM.ronaldo = {nome: 'Ronaldo', pos: () => ronaldo.root.position, alt: 2.25, plano: perto => planoAmigo(ronaldo, perto, 1.65)};
  QUEM.denis = {nome: 'Denis', pos: () => denis.root.position, alt: 2.2, plano: perto => planoAmigo(denis, perto, 1.65)};
  QUEM.thabata = {nome: 'Thabata', pos: () => thabata.root.position, alt: 2.0, plano: perto => planoAmigo(thabata, perto, 1.45)};
  QUEM.aldo = {nome: 'Padre Aldo', pos: () => aldo.root.position, alt: 2.3, plano: perto => planoAmigo(aldo, perto, 1.78)};
  function posH() { henrique.root.position.set(LADO_H.x, 0, LADO_H.z); henrique.root.rotation.y = -Math.PI / 2; }
  let onde0 = cam.position.clone();
  // Nas conversas, o jovem dá um passo à frente do grupo (assim a câmera não fica atrás de ninguém).
  const CONV = {x: D.x + frenteD.x * 1.7, z: D.z + frenteD.z * 1.7};
  function aoCentro(...nomes) {
    return () => {
      for (const j of jovens) if (j.estado === 'salvo') { j.g.position.set(j.vaga.x, 0, j.vaga.z); j.g.rotation.y = Math.atan2(frenteD.x, frenteD.z); }
      nomes.forEach((n, i) => {
        const j = jovem(n), off = nomes.length > 1 ? (i ? -.48 : .48) : 0;
        j.g.position.set(CONV.x + ladoD.x * off, 0, CONV.z + ladoD.z * off);
        j.g.rotation.y = Math.atan2(frenteD.x, frenteD.z) + (nomes.length > 1 ? (i ? .55 : -.55) : 0);
      });
    };
  }
  const planoConv = (dist, lado = .45) => ({cam: V3(CONV.x + frenteD.x * dist + ladoD.x * lado, 1.45, CONV.z + frenteD.z * dist + ladoD.z * lado), olhar: V3(CONV.x, 1.2, CONV.z)});
  function planoDe(id, perto = false) {
    if (id === 'danilo') return perto ? planoD(1.55, 1.62, .32, 1.58) : planoD(3.2, 1.8, 1.1, 1.35);
    const q = QUEM[id];
    if (q.plano) return q.plano(perto);
    if (q.jovem) return planoConv(perto ? 1.5 : 2.3);
    // os moradores olham para o centro da vila: a câmera fica na frente deles
    const p = q.pos(), l = Math.hypot(p.x, p.z) || 1;
    return vistaDe(p.x, p.z, perto ? 1.8 : 2.6, 1.5, 1.15, -p.x / l + p.z / l * .35, -p.z / l - p.x / l * .35);
  }
  const L = (id, fala, extra = {}) => {
    const q = QUEM[id], passo = {...planoDe(id, extra.perto), quem: q.nome, fala, ...extra};
    if (q.jovem && !extra.acao) passo.acao = aoCentro(q.jovem);
    return passo;
  };
  const jovensJuntos = () => jovens.every(j => j.estado === 'salvo');
  const depoisCap = n => () => jogo.questIndex >= CAPS[n - 1].inicio;

  const HIST = [
    {id: 'pedro', titulo: 'O figurino do Pedro', libera: jovensJuntos, premio: 500, etapas: [
      {com: 'pedro', obj: 'Converse com o Pedro, perto do Danilo', cena: () => [
        L('pedro', 'E aí, herói! Sabe por que o Krampus não usa celular? Porque ele só manda mensagem GELADA! Hahaha...', {pose: 'normal'}),
        L('pedro', '...Tá, foi ruim. Olha, eu não vou fazer a peça. Falei pro Danilo que achei chato.', {perto: true}),
        L('pedro', 'Mentira. Meu pai perdeu o emprego em setembro. Não deu pra comprar o figurino de pastor. E eu não quero ninguém com pena de mim.', {perto: true, escolhas: [
          {texto: '“Deixa comigo. Eu dou um jeito no figurino.”', acao: () => { E('pedro').escolha.inicio = 'ajuda'; },
            passos: () => [L('pedro', 'Sério? ...A Estela, do mercado, mexe com tecido. Mas eu tenho vergonha de pedir. Pede você? Sem falar o meu nome.')]},
          {texto: '“Por que você não conta pro Danilo?”', acao: () => { E('pedro').escolha.inicio = 'danilo'; },
            passos: () => [L('pedro', 'Nem pensar! Todo mundo ia me olhar diferente. Se quiser ajudar, fala com a Estela, do mercado. Sem falar o meu nome, tá?')]},
        ]}),
      ]},
      {com: 'estela', obj: 'Peça ajuda à Estela, no mercado a leste', cena: () => [
        L('estela', 'Um figurino de pastor? Para um menino que não quer dizer o nome? Hum... eu sei bem como é ter orgulho.'),
        L('estela', 'Quando o meu marido morreu, eu fechei a loja por um ano inteiro. Não aceitava ajuda de ninguém. Foi o grupo de jovens que veio pintar a minha fachada, sem eu pedir.', {perto: true}),
        L('estela', 'Leve este tecido marrom e este cordão. E diga a esse menino misterioso que aceitar ajuda também é coragem.'),
      ]},
      {com: 'pedro', obj: 'Leve o tecido para o Pedro', cena: () => [
        L('pedro', 'Você conseguiu?! Esse tecido é perfeito... dá até pra fazer capuz! A Estela falou alguma coisa?', {pose: 'comemora'}),
        L('pedro', '“Aceitar ajuda também é coragem”... Ela é esperta, hein. E agora? Você vai contar pro Danilo?', {perto: true, escolhas: [
          {texto: '“Vou contar. Ele é seu amigo, não vai ter pena: vai querer ajudar.”', acao: () => { E('pedro').escolha.fim = 'contou'; },
            passos: () => [L('pedro', '...Tá bom. Mas fica do meu lado quando ele começar aquele discurso emocionado, combinado?', {perto: true})]},
          {texto: '“Fica entre a gente. Quando você quiser, você conta.”', acao: () => { E('pedro').escolha.fim = 'segredo'; },
            passos: () => [L('pedro', 'Valeu. De verdade. Um dia eu conto. Hoje eu só quero ser o pastor mais estiloso de Belém.', {perto: true})]},
        ]}),
      ]},
    ]},
    {id: 'bia', titulo: 'A medalha da vó', libera: jovensJuntos, premio: 500, etapas: [
      {com: 'bia', obj: 'Converse com a Bia, perto do Danilo', cena: () => [
        L('bia', 'Posso te fazer uma pergunta estranha? Você acredita mesmo nisso tudo? Estrela guiando reis, anjo cantando no céu...'),
        L('bia', 'Eu só entrei no grupo porque a minha vó me trazia. Ela morreu em março. Desde então eu continuo vindo... mas não sei mais por quê.', {perto: true}),
        L('bia', 'E quando o Krampus me prendeu, eu perdi a medalhinha dela, perto de onde era a minha gaiola. Você procura pra mim?', {perto: true}),
      ]},
      {tipo: 'item', nome: 'a medalha da vó da Bia', obj: 'Ache a medalha da vó da Bia, perto de onde ficava a gaiola dela',
        onde: () => { const j = jovem('Bia'); return spot(j.casa.x + 2.2, j.casa.z + 1.2, .5); }},
      {com: 'bia', obj: 'Devolva a medalha para a Bia', cena: () => [
        L('bia', 'A medalha! Ela usava desde a primeira comunhão... Obrigada.', {perto: true}),
        L('bia', 'Sabe o que mais me irrita? Às vezes eu rezo e não sinto nada. Aí eu acho que sou uma fraude aqui no grupo.', {perto: true, escolhas: [
          {texto: '“Eu também tenho dúvidas às vezes.”', acao: () => { E('bia').escolha.fim = 'duvida'; },
            passos: () => [L('bia', 'Sério? Achei que só eu... Talvez fé não seja nunca duvidar. Talvez seja continuar vindo, mesmo com dúvida.', {perto: true})]},
          {texto: '“Acho que a sua vó ia adorar te ver na peça.”', acao: () => { E('bia').escolha.fim = 'vo'; },
            passos: () => [L('bia', 'Ela ia chorar na primeira fila, com certeza. ...Tá. Eu faço a peça. Por ela. E talvez um pouquinho por mim.', {perto: true})]},
        ]}),
      ]},
    ]},
    {id: 'lucas', titulo: 'O novato', libera: jovensJuntos, premio: 400, etapas: [
      {com: 'lucas', obj: 'Converse com o Lucas, perto do Danilo', cena: () => [
        L('lucas', 'Oi... é, eu sou o Lucas. O novato. Cheguei de Belém do Pará em agosto. Engraçado, né? Saí de Belém pra fazer o pastor que vai pra Belém.'),
        L('lucas', 'Todo mundo aqui se conhece desde criança. Eu fico quieto pra não falar besteira. E agora vou ter que falar no palco, na frente de todo mundo.', {perto: true}),
        L('lucas', 'Você me ajuda a ensaiar? Lá no palco, atrás do Danilo. Te encontro lá.', {perto: true}),
      ]},
      {tipo: 'ir', obj: 'Encontre o Lucas no palco para o ensaio', onde: () => ({x: S.x + fS.x * 2.4, z: S.z + fS.z * 2.4}), raio: 2.4, cena: () => {
        const j = jovem('Lucas'), noPalco = palcoMundo(.3, .32, .9), vista = vistaPalco(3.6, 1.7, 1.3, 1.3);
        return [
          {...vista, quem: 'Lucas', fala: 'Tá. Eu sou o pastor, o anjo acabou de aparecer no céu... Qual é a minha fala mesmo?',
            acao: () => { j.g.position.copy(noPalco); j.g.rotation.y = Math.atan2(fS.x, fS.z); }, escolhas: [
              {texto: '“Vamos até Belém ver o que aconteceu!”', acao: () => { E('lucas').escolha.fim = 'certo'; },
                passos: () => [{...vista, quem: 'Lucas', fala: 'ISSO! “Vamos até Belém ver o que aconteceu!” Ufa. Você é melhor ponto que o Danilo.'}]},
              {texto: '“Não temais! Eis que vos anuncio uma grande alegria!”', acao: () => { E('lucas').escolha.fim = 'errado'; },
                passos: () => [{...vista, quem: 'Lucas', fala: 'Hahaha! Essa é a fala do ANJO! Se eu falar isso, a Júlia me mata. Mas agora eu nunca mais esqueço a minha.'}]},
            ]},
          {...vistaPalco(2.4, 1.5, .5, 1.3), quem: 'Lucas', fala: 'Sabe, na minha cidade antiga eu não tinha grupo nenhum. Aqui ainda me sinto meio de fora... mas hoje foi a primeira vez que eu ri de verdade.'},
        ];
      }, fim: () => { const j = jovem('Lucas'); j.g.position.set(j.vaga.x, 0, j.vaga.z); j.g.rotation.y = Math.atan2(frenteD.x, frenteD.z); }},
    ]},
    {id: 'julia', titulo: 'A Maria da peça', libera: jovensJuntos, premio: 500, etapas: [
      {com: 'julia', obj: 'Converse com a Júlia, perto do Danilo', cena: () => [
        L('julia', 'Se veio me dar parabéns pela peça, pode voltar. Eu nem sou a Maria.'),
        L('julia', 'A Ana ficou com o papel. E eu disse na frente de todo mundo que ela só ganhou porque o Danilo gosta mais dela. Ela chorou.', {perto: true}),
        L('julia', 'Em casa é sempre assim: minha irmã é a inteligente, a que faz tudo certo. Achei que aqui, pelo menos, eu ia ser a escolhida. ...Vai, fala com a Ana. Ela deve me odiar.', {perto: true}),
      ]},
      {com: 'ana', obj: 'Converse com a Ana', cena: () => [
        L('ana', 'A Júlia te mandou? ...Não, eu não odeio ela. Fiquei chateada, só isso.'),
        L('ana', 'Quer saber um segredo? Eu morro de medo de ser a Maria. Eu travo quando todo mundo olha pra mim. Se a Júlia quisesse, eu trocava agora.', {perto: true}),
        L('ana', 'Mas não vou falar isso pra ela. Ela ia achar que é pena. Todo mundo acha que eu sou corajosa... até eu cansar de fingir.', {perto: true}),
      ]},
      {com: 'julia', obj: 'Volte a falar com a Júlia', cena: () => {
        const duas = {...planoConv(2.6, 0), acao: aoCentro('Júlia', 'Ana')};
        return [
          L('julia', 'E aí? Ela falou de mim?', {escolhas: [
            {texto: '“A Ana está com tanto medo quanto você. Vocês deviam conversar.”', acao: () => { E('julia').escolha.fim = 'conversa'; },
              passos: () => [L('julia', 'Medo? A Ana? ...Eu nunca imaginei. Eu achava que pra ela tudo era fácil.', {perto: true})]},
            {texto: '“Você podia ser o anjo. O anjo abre a peça!”', acao: () => { E('julia').escolha.fim = 'anjo'; },
              passos: () => [L('julia', 'O anjo... é a primeira fala da peça inteira. Hum. Mas antes eu preciso fazer uma coisa.', {perto: true})]},
          ]}),
          {...duas, quem: 'Júlia', fala: 'Ana... desculpa. O que eu falei foi horrível. Você vai ser uma Maria linda.'},
          {...duas, quem: 'Ana', fala: 'Só se você ficar do meu lado no palco. Se eu travar, você me cutuca. Combinado?', festa: true},
        ];
      }},
    ]},
    {id: 'clara', titulo: 'As cartas que voaram', libera: depoisCap(3), premio: 800, etapas: [
      {com: 'clara', obj: 'Converse com a Clara, perto do castelo', cena: () => [
        L('clara', 'Trinta e dois anos entregando cartas nesta vila, e eu nunca perdi uma. Nunquinha.'),
        L('clara', 'Aí veio a tempestade e arrancou a minha bolsa. As cartinhas das crianças para o Papai Noel estão voando por aí.', {perto: true}),
        L('clara', 'Todo mundo diz que eu já estou velha demais pra isso. Talvez tenham razão... Se encontrar as cartinhas, me traz? Pelo menos três.', {perto: true}),
      ]},
      {tipo: 'contar', meta: 3, obj: 'Ache cartinhas voando pela vila', inicio: s => { s.base = conq.cartas; }, progresso: s => conq.cartas - (s.base ?? conq.cartas)},
      {com: 'clara', obj: 'Leve as cartinhas para a Clara', cena: () => [
        L('clara', 'Você achou! E olha só... esta aqui não é de criança. É do Rafael, o filho do Bento, lá da cidade.', {perto: true}),
        L('clara', 'O Bento e o Rafael brigaram feio há seis anos. O menino foi embora e nunca mais voltou no Natal. O Bento finge que não liga.', {perto: true}),
        L('clara', 'Eu sou só a mensageira... mas essa carta precisa chegar hoje. Leva pra ele, na entrada do labirinto? Eu tenho mais cartinhas pra entregar. Acho que ainda não estou velha demais.'),
      ]},
      {com: 'bento', obj: 'Entregue a carta ao Bento, na entrada do labirinto', cena: () => [
        L('bento', 'Uma carta? Pra mim? Ninguém me escreve faz anos.'),
        L('bento', 'É a letra do Rafael... Eu construí esse labirinto pra ele, sabia? Quando ele tinha sete anos. Ele dizia que eu era o guardião, e ele, o explorador.', {perto: true}),
        L('bento', 'Minha vista não anda boa. E as minhas mãos estão tremendo.', {perto: true, escolhas: [
          {texto: '“Quer que eu leia pra você?”', acao: () => { E('clara').escolha.fim = 'leu'; },
            passos: () => [
              L('bento', '“Pai, eu sei que falei coisas que não devia. Tô com saudade do senhor e do labirinto. Posso passar o Natal aí? Vou levar a sua neta. Ela quer conhecer o guardião.”', {quem: 'Carta do Rafael'}),
              L('bento', 'Neta... eu tenho uma neta. Lê de novo a parte do guardião?', {perto: true}),
            ]},
          {texto: '“Leia com calma. Eu espero aqui.”', acao: () => { E('clara').escolha.fim = 'esperou'; },
            passos: () => [L('bento', '...Ele vem. Ele vem pro Natal. E vai trazer a minha neta. Eu nem sabia que tinha uma neta.', {perto: true})]},
        ]}),
        L('bento', 'Diga à Clara que ela não pode parar de entregar cartas nunca. Esta aqui salvou o meu Natal. ...E não espalha que eu chorei.'),
      ]},
    ]},
    {id: 'campo', titulo: 'A pelada de Natal', libera: jovensJuntos, premio: 700, etapas: [
      {com: 'henrique', obj: 'Converse com o Henrique, no campinho ao sul da praça', cena: () => [
        L('henrique', 'Ô, Papai Noel! Sabe fazer embaixadinha? Eu faço cem sem deixar cair. ...Tá, oitenta e sete. Mas faço!', {ph: 'embaixadinha'}),
        L('henrique', `Depois da peça vai ter pelada de Natal aqui no campinho. O problema é o ${NOME_RUAN}: ele nunca joga. Fica ali no banco, só olhando.`, {perto: true, ph: 'normal'}),
        L('henrique', 'Ele diz que é ruim de bola, mas acho que é outra coisa. Vai lá falar com ele? Comigo ele só faz piada.', {ph: 'normal'}),
      ]},
      {com: 'ruan', obj: `Converse com o ${NOME_RUAN}, no banco do campinho`, cena: () => [
        L('ruan', 'Oi... Veio me chamar pra jogar? Não, valeu. Eu fico de goleiro do banco mesmo.', {pj: 'sentado'}),
        L('ruan', 'É que eu canso rápido, sabe? Tô querendo emagrecer, comecei a caminhar de manhã. Mas no campo todo mundo olha, e sempre sai piada.', {perto: true, pj: 'sentado'}),
        L('ruan', `O Pedro me chama de "${NOME_RUAN} Panetone". Ele acha engraçado. Eu rio junto... mas não tem graça nenhuma.`, {perto: true, pj: 'sentado', escolhas: [
          {texto: '“Cuidar da saúde é ótimo. Mas você não precisa mudar nada pra jogar com a gente.”', acao: () => { E('campo').escolha.ruan = 'aceito'; },
            passos: () => [L('ruan', 'Ninguém nunca tinha falado assim comigo. ...É, eu quero emagrecer por mim, pra ter fôlego. Não pra ser aceito.', {perto: true, pj: 'sentado'})]},
          {texto: '“Bora treinar junto? Começa devagar, no seu ritmo.”', acao: () => { E('campo').escolha.ruan = 'treino'; },
            passos: () => [L('ruan', 'No meu ritmo... É, correr do lado de alguém deve ser menos pior que correr sozinho.', {perto: true, pj: 'sentado'})]},
        ]}),
        L('ruan', 'Faz uma coisa? Mostra que esse golzinho não é bicho de sete cabeças. Faz uns gols aí que eu tô olhando.', {pj: 'normal'}),
      ]},
      {tipo: 'contar', meta: 3, obj: `Faça 3 gols no campinho (corra na bola olhando para o gol)`, inicio: s => { s.base = gols; }, progresso: s => gols - (s.base ?? gols)},
      {com: 'pedro', obj: 'Fale com o Pedro sobre o apelido', cena: () => [
        L('pedro', `O ${NOME_RUAN} falou isso? Caramba... Eu achei que ele achava graça.`, {perto: true}),
        L('pedro', 'Sabe por que eu faço piada de tudo? Porque, se eu rir primeiro, ninguém ri de mim. Não percebi que tava fazendo com ele o que eu morro de medo que façam comigo.', {perto: true, escolhas: [
          {texto: `“Então pede desculpa pro ${NOME_RUAN}.”`, acao: () => { E('campo').escolha.pedro = 'desculpa'; },
            passos: () => [L('pedro', 'Vou pedir. Agora. E chega de apelido.', {perto: true})]},
          {texto: '“Que tal chamar ele pro seu time?”', acao: () => { E('campo').escolha.pedro = 'time'; },
            passos: () => [L('pedro', 'Melhor ainda: ele vai ser meu parceiro de ataque. E sem apelido nenhum.', {perto: true})]},
        ]}),
        L('pedro', 'Me encontra no campinho?'),
      ]},
      {tipo: 'ir', obj: 'Volte ao campinho', onde: () => ({x: CAMPO.x - 2, z: CAMPO.z - 3}), raio: 3, cena: () => {
        const pedro = jovem('Pedro');
        const vista = {cam: V3(CAMPO.x - .4, 1.65, CAMPO.z - 3.5), olhar: V3(CAMPO.x - .2, 1.2, CAMPO.z - .3)};
        const golV = {cam: V3(CAMPO.x - 3, 2.4, CAMPO.z - 1.5), olhar: V3(CAMPO.x, .8, CAMPO.z + CAMPO.meioC)};
        return [
          {...vista, quem: 'Pedro', fala: `${NOME_RUAN}... desculpa pelo apelido. Foi idiota. ${E('campo').escolha.pedro === 'time' ? 'Joga no meu time? Você no ataque comigo.' : 'Não vai se repetir.'}`, pj: 'normal', ph: 'normal',
            acao: () => {
              estadoRuan = 'campo'; ruan.root.position.set(CAMPO.x - .2, 0, CAMPO.z - .3); ruan.root.rotation.y = Math.PI;
              pedro.g.position.set(CAMPO.x - 1.45, 0, CAMPO.z - .2); pedro.g.rotation.y = Math.PI - .5;
              henrique.root.position.set(CAMPO.x + 1.1, 0, CAMPO.z - .1); henrique.root.rotation.y = Math.PI + .5;
              golEspera = 0; bola.position.set(CAMPO.x - .2, .22, CAMPO.z + .35); bolaV.set(0, 0, 0);
            }},
          {...vista, quem: NOME_RUAN, fala: 'Só se você não reclamar quando eu errar.', pj: 'normal', ph: 'normal'},
          {...vista, quem: 'Henrique', fala: `Então bora! ${NOME_RUAN}, chuta aí!`, pj: 'normal', ph: 'torce'},
          {...golV, quem: NOME_RUAN, fala: 'Lá vai...', pj: 'chutar', ph: 'torce', acao: () => { ruan.root.rotation.y = 0; bolaV.set(.3, 2.2, 9.5); sound(220, .12); }},
          {...vista, quem: NOME_RUAN, fala: 'GOOOL! Eu fiz um gol! Vocês viram?! Eu fiz um gol!', pj: 'comemora', ph: 'comemora', acao: () => { ruan.root.rotation.y = Math.PI; }},
          {...vista, quem: 'Henrique', fala: E('campo').escolha.ruan === 'treino'
            ? `Pelada de Natal confirmada! E amanhã cedo tem corrida em volta do campinho: eu e o ${NOME_RUAN}, no ritmo dele.`
            : `Pelada de Natal confirmada! E ninguém fica no banco. Nem o ${NOME_RUAN}, nem ninguém.`, pj: 'torce', ph: 'comemora'},
        ];
      }, fim: () => { estadoRuan = 'corre'; voltaRuan = 0; ruan.root.position.set(VOLTA[0].x, 0, VOLTA[0].z); posH(); bolaNoMeio(); }},
    ]},
    {id: 'casal', titulo: 'Programando o Natal', libera: jovensJuntos, premio: 700, etapas: [
      {com: 'thabata', obj: 'Converse com a Thabata, perto da árvore da praça', cena: () => [
        L('thabata', 'Oi! Você viu o Nicollas por aí? Desde ontem ele não larga aquele notebook do lado do palco.'),
        L('thabata', 'Ele prometeu que ia pendurar comigo os meus enfeites da Hello Kitty na árvore. Tudo rosa, tudo combinando... e nada dele.', {perto: true}),
        L('thabata', 'Às vezes eu acho que ele gosta mais de programar do que de mim. Eu sei que é bobeira... Vai lá ver o que ele tanto faz?', {perto: true, pt: 'preocupado'}),
      ]},
      {com: 'nicollas', obj: 'Veja o que o Nicollas está programando, ao lado do palco', cena: () => [
        L('nicollas', 'Shhh! Fala baixo... Ela tá olhando pra cá?', {pn: 'digita'}),
        L('nicollas', 'Tô programando uma surpresa pra Thabata: à meia-noite, as luzes do palco ficam rosa e aparece "Feliz Natal, Thabata" no telão. Ela ama rosa.', {perto: true, pn: 'normal'}),
        L('nicollas', 'Só que a tempestade espalhou os módulos de luz pela vila, e o programa não roda sem eles. São três. Me ajuda a achar?', {pn: 'normal'}),
        L('nicollas', 'E... eu sei que sumi. Eu sou melhor com código do que com palavras. Quando gosto de alguém, eu faço alguma coisa em vez de falar.', {perto: true, pn: 'normal', escolhas: [
          {texto: '“Às vezes ela só precisa ouvir isso de você.”', acao: () => { E('casal').escolha.jeito = 'falar'; },
            passos: () => [L('nicollas', 'É... vou tentar. Falar é mais difícil que programar, mas vou tentar. Primeiro os módulos.', {perto: true, pn: 'normal'})]},
          {texto: '“Fazer também é um jeito de dizer.”', acao: () => { E('casal').escolha.jeito = 'fazer'; },
            passos: () => [L('nicollas', 'Valeu. Só espero que ela entenda o recado.', {perto: true, pn: 'normal'})]},
        ]}),
      ]},
      {tipo: 'itens', nome: 'módulo de luz', obj: 'Ache os 3 módulos de luz que caíram pela vila',
        onde: () => [spot(-22, 30, .5), spot(31, -17, .5), spot(19, 27, .5)]},
      {com: 'nicollas', obj: 'Leve os módulos de luz para o Nicollas', cena: () => [
        L('nicollas', 'Os três! Conecta aqui... compila... RODOU! De primeira! Isso NUNCA acontece!', {pn: 'comemora'}),
        L('nicollas', 'Agora ela precisa ir até o palco. Mas, se eu chamar, ela desconfia. Conto pra ela o que eu tava fazendo, ou deixo ser surpresa?', {perto: true, pn: 'normal', escolhas: [
          {texto: '“Conta. Ela está achando que você esqueceu dela.”', acao: () => { E('casal').escolha.aviso = 'contou'; },
            passos: () => [L('nicollas', 'Você tem razão. Vou mandar mensagem: "Desculpa o sumiço, era por você. Vem pro palco."', {perto: true, pn: 'digita'})]},
          {texto: '“Deixa ser surpresa. Eu levo ela até o palco.”', acao: () => { E('casal').escolha.aviso = 'surpresa'; },
            passos: () => [L('nicollas', 'Combinado. Eu fico aqui, com o dedo no Enter.', {perto: true, pn: 'digita'})]},
        ]}),
      ]},
      {com: 'thabata', obj: 'Leve a Thabata até o palco', cena: () => {
        const s = E('casal').escolha, ladoA = palcoMundo(-3.05, 0, 2.7), ladoB = palcoMundo(-2.2, 0, 2.7);
        const costas = {cam: palcoMundo(-2.6, 1.9, 6.4), olhar: palcoMundo(-.6, 2.5, -1.4)};
        const rostos = {cam: palcoMundo(-2.6, 1.55, 1.25), olhar: palcoMundo(-2.62, 1.3, 2.7)};
        const juntos = () => {
          const ang = Math.atan2(-fS.x, -fS.z);
          thabata.root.position.copy(ladoA); thabata.root.rotation.y = ang - .25;
          nicollas.root.position.copy(ladoB); nicollas.root.rotation.y = ang + .25;
        };
        return [
          L('thabata', s.aviso === 'contou'
            ? 'Ele me mandou mensagem! "Desculpa o sumiço, era por você." Era POR MIM? Vamos lá!'
            : 'O Nicollas quer que eu vá até o palco? Agora? ...Tá. Mas se for pra ver ele programando, eu volto.', {pt: s.aviso === 'contou' ? 'comemora' : 'normal'}),
          {...costas, quem: 'Nicollas', fala: 'Três, dois, um... Enter!', pn: 'normal', pt: 'normal',
            acao: () => { juntos(); rosa.visible = true; [659, 784, 988, 1319].forEach((f, i) => setTimeout(() => sound(f, .3), i * 140)); particles.ring(palcoMundo(0, .4, 0)); }},
          {...rostos, quem: 'Thabata', fala: 'Rosa... "Feliz Natal, Thabata"... Foi você que fez isso?!', pt: 'comemora', pn: 'normal'},
          {...rostos, quem: 'Nicollas', fala: s.jeito === 'falar'
            ? 'Fui eu. E desculpa ter sumido. Eu devia ter falado antes: você é mais importante pra mim do que qualquer código.'
            : 'Fui eu. Eu não sei falar bonito... então eu programei.', pn: 'normal', pt: 'normal'},
          {...rostos, quem: 'Thabata', fala: s.jeito === 'falar'
            ? 'Seu bobo. Isso foi mais bonito que o telão. ...Mas o telão também ficou lindo.'
            : 'Seu bobo... Da próxima vez, fala também, tá? Mas eu amei.', pt: 'comemora', pn: 'comemora'},
          {...rostos, quem: 'Nicollas', fala: 'Agora vamos pendurar os seus enfeites na árvore. E depois eu faço a árvore piscar em rosa também.', pn: 'acena', pt: 'comemora'},
        ];
      }, fim: () => { casalJunto = true; posicionarCasal(); }},
    ]},
    {id: 'manuela', titulo: 'As rosas de Fátima', libera: jovensJuntos, premio: 600, etapas: [
      {com: 'manuela', obj: 'Converse com a Manuela, no cantinho de oração ao lado do palco', cena: () => [
        L('manuela', 'Oi! Você conhece Nossa Senhora de Fátima? Ela apareceu para três crianças pastoras, em Portugal: Lúcia, Francisco e Jacinta. A Jacinta tinha sete anos!', {pu: 'comemora'}),
        L('manuela', 'Eu montei esse cantinho de oração. Queria puxar uma Ave-Maria com todo mundo antes da peça... mas aqui todo mundo me chama de "Manu pequena". Acham que eu sou nova demais.', {perto: true}),
        L('manuela', 'Pelo menos o cantinho tem que ficar bonito. A tempestade espalhou as rosas brancas que eu trouxe. Me ajuda a achar? São cinco.'),
      ]},
      {tipo: 'itens', nome: 'rosa branca', cor: 0xffffff, obj: 'Ache as 5 rosas brancas da Manuela',
        onde: () => [spot(-12, 14, .4), spot(14, -14, .4), spot(-18, -8, .4), spot(22, 6, .4), spot(-6, 24, .4)]},
      {com: 'manuela', obj: 'Leve as rosas para a Manuela', cena: () => [
        L('manuela', 'As cinco! Uma para cada dezena do terço. Ficou lindo.', {pu: 'comemora', acao: () => { rosasCantinho.visible = true; }}),
        L('manuela', 'Sabe por que eu gosto tanto de Fátima? Quando eu era pequena, minha mãe ficou muito doente. Eu e a minha vó rezamos o terço todo dia. Ela sarou. Desde então, Nossa Senhora é... minha amiga.', {perto: true}),
        L('manuela', 'Você acha que eu devia pedir pro Danilo para puxar a oração?', {perto: true, escolhas: [
          {texto: '“Pede. Nossa Senhora escolheu três crianças, lembra?”', acao: () => { E('manuela').escolha.fim = 'coragem'; },
            passos: () => [L('manuela', '...É verdade. Ela não achou que eles eram pequenos demais.', {perto: true})]},
          {texto: '“Eu vou com você falar com ele.”', acao: () => { E('manuela').escolha.fim = 'junto'; },
            passos: () => [L('manuela', 'Sério? Com você do lado fica mais fácil. Fala com ele primeiro?', {perto: true})]},
        ]}),
      ]},
      {com: 'danilo', obj: 'Fale com o Danilo sobre a oração da Manuela', cena: () => [
        L('danilo', 'A Manuela quer puxar a Ave-Maria antes da peça? A Manu?', {pose: 'normal'}),
        L('danilo', 'Eu sempre deixo ela de fora das coisas grandes, porque ela é a mais nova. Achava que tava protegendo... mas acho que só tava deixando ela pequena.', {perto: true, pose: 'preocupado'}),
        L('danilo', 'Diz pra ela que o grupo inteiro vai rezar com ela. Encontra a gente no cantinho de oração.', {pose: 'acena'}),
      ]},
      {tipo: 'ir', obj: 'Vá ao cantinho de oração', onde: () => ({x: MANU_P.x + fS.x * 1.2, z: MANU_P.z + fS.z * 1.2}), raio: 2.2, cena: () => {
        const perto = {cam: palcoMundo(4.2, 1.45, 2.4), olhar: palcoMundo(4.7, 1.15, .6)};
        const grupo = {cam: palcoMundo(5.6, 2.1, -.4), olhar: V3(D.x, 1.1, D.z)};
        const s = E('manuela').escolha;
        return [
          {...perto, quem: 'Manuela', fala: 'Ave Maria, cheia de graça, o Senhor é convosco. Bendita sois vós entre as mulheres, e bendito é o fruto do vosso ventre, Jesus.',
            pu: 'normal', acao: () => { velas.visible = true; rosasCantinho.visible = true; sound(523, .6); }},
          {...grupo, quem: 'Todos', fala: 'Santa Maria, Mãe de Deus, rogai por nós, pecadores, agora e na hora de nossa morte. Amém.', pose: 'normal'},
          {...planoD(1.55, 1.62, .32, 1.58), quem: 'Danilo', fala: 'Manu... a partir de hoje, você puxa a oração de todo ensaio. Combinado?', pose: 'acena'},
          {...perto, quem: 'Manuela', fala: s.fim === 'junto' ? 'Combinado! Obrigada por ter ido comigo. Sozinha eu não ia conseguir.' : 'Combinado! Viu? Nem tão pequena assim.', pu: 'comemora'},
        ];
      }},
    ]},
    {id: 'maria', titulo: 'A caixinha de balas', libera: jovensJuntos, premio: 600, etapas: [
      {com: 'maria', obj: 'Converse com a Maria, na barraquinha de balas perto do campinho', cena: () => [
        L('maria', 'Quer bala? É Fini. Dois reais o saquinho. ...Tá, pra você é de graça, mas não espalha.'),
        L('maria', 'Todo mundo acha que eu passo o dia comendo bala. E passo mesmo. Mas essa barraquinha é pra juntar dinheiro pras cestas de Natal da paróquia.', {perto: true}),
        L('maria', 'Só que um Krampus passou correndo e levou a caixinha com todo o dinheiro! Foi derrubando bala pelo caminho, olha ali. Segue a trilha pra mim?', {pm: 'preocupado'}),
      ]},
      {tipo: 'item', nome: 'a caixinha de dinheiro da Maria', obj: 'Siga a trilha de balas e recupere a caixinha da Maria', emboscada: 2,
        onde: () => spot(BARRACA.x + 20, BARRACA.z + 14, .5), inicio: () => {}},
      {com: 'maria', obj: 'Devolva a caixinha para a Maria', cena: () => [
        L('maria', 'A caixinha! Tá tudo aqui, até as moedas!', {pm: 'comemora'}),
        L('maria', 'Sabe por que eu ligo tanto pra essas cestas? No ano passado, foi a minha família que recebeu uma. Minha mãe chorou quando abriu. Nunca contei isso pra ninguém do grupo.', {perto: true, escolhas: [
          {texto: '“Isso não é vergonha nenhuma. É motivo de orgulho do que você faz agora.”', acao: () => { E('maria').escolha.fim = 'orgulho'; },
            passos: () => [L('maria', '...Orgulho. É. Acho que eu nunca tinha pensado assim. Quem recebeu sabe o quanto uma cesta vale.', {perto: true})]},
          {texto: '“Quer que eu guarde segredo?”', acao: () => { E('maria').escolha.fim = 'segredo'; },
            passos: () => [L('maria', 'Por enquanto, sim. Um dia eu conto. Hoje eu só quero bater a meta.', {perto: true})]},
        ]}),
        L('maria', 'Agora bora vender o resto! O Henrique e o Ruan já prometeram comprar uns saquinhos depois da pelada.', {pm: 'acena'}),
      ]},
    ]},
    {id: 'ronaldo', titulo: 'A força de José', libera: jovensJuntos, premio: 700, etapas: [
      {com: 'ronaldo', obj: 'Converse com o Ronaldo, no ringue', cena: () => [
        L('ronaldo', 'Chega mais. Pode vir, eu só tenho cara de bravo.', {pr: 'guarda'}),
        L('ronaldo', 'Treino luta desde os doze anos. Comecei porque apanhava na escola. Hoje ninguém mexe comigo... nem com quem tá do meu lado.', {perto: true, pr: 'normal'}),
        L('ronaldo', 'Quer treinar? Os alvos acendem e você acerta com a sua magia. Dez alvos em vinte e cinco segundos. Bora ver esse reflexo.', {pr: 'guarda'}),
      ]},
      {tipo: 'desafio', mini: 'reflexo', obj: 'Complete o treino de reflexo no ringue (acerte 10 alvos)', onde: () => ({x: RG.x, z: RG.z + 1.5})},
      {com: 'ronaldo', obj: 'Converse com o Ronaldo', cena: () => [
        L('ronaldo', 'Bom reflexo! ...Posso te contar uma coisa? Semana passada eu briguei na escola. Um cara tava zoando o meu irmão mais novo e eu perdi a cabeça.', {perto: true, pr: 'normal'}),
        L('ronaldo', 'Agora a coordenação acha que eu sou violento. E o Danilo me escolheu para fazer o São José na peça. Será que eu mereço? José era o cara mais calmo da história.', {perto: true, pr: 'normal', escolhas: [
          {texto: '“Lutar para proteger não é o mesmo que lutar para machucar. Mas dá para proteger sem brigar.”', acao: () => { E('ronaldo').escolha.fim = 'proteger'; },
            passos: () => [L('ronaldo', '...É. Eu podia ter chamado alguém. Eu sei. Na hora, o sangue subiu.', {perto: true, pr: 'normal'})]},
          {texto: '“Força de verdade é saber a hora de parar.”', acao: () => { E('ronaldo').escolha.fim = 'parar'; },
            passos: () => [L('ronaldo', 'Meu mestre fala exatamente isso. Eu nunca tinha entendido de verdade.', {perto: true, pr: 'normal'})]},
        ]}),
        L('ronaldo', 'Último teste: guerra de bolas de neve no ringue. Você me acerta cinco vezes antes de eu te acertar três. Se ganhar, eu te conto o que decidi.', {pr: 'guarda'}),
      ]},
      {tipo: 'desafio', mini: 'duelo', obj: 'Vença o Ronaldo na guerra de neve, no ringue', onde: () => ({x: RG.x, z: RG.z - .5})},
      {tipo: 'ir', obj: capela ? 'Encontre o Ronaldo na Capela de São José' : 'Volte ao ringue', onde: () => capela ? portaCapela() : {x: RG.x, z: RG.z}, raio: 2.6, cena: () => {
        const sj = capela ? capela.userData.sjPos() : V3(RG.x, 0, RG.z), pz = capela ? capela.userData.porta : 1;
        const perto = {cam: V3(sj.x - 1.1, 1.65, sj.z + pz * 3.3), olhar: V3(sj.x - .75, 1.3, sj.z + pz * .45)};
        return [
          {...perto, quem: 'Ronaldo', fala: 'Você é rápido, hein! Combinado é combinado. Olha ele aí: São José.', pr: 'normal',
            acao: () => { ronaldo.root.position.set(sj.x - 1.35, 0, sj.z + pz * .9); ronaldo.root.rotation.y = (pz > 0 ? 0 : Math.PI) + .35 * pz; }},
          {...perto, quem: 'Ronaldo', fala: 'José não fala nenhuma palavra na Bíblia. Nenhuma! Ele só protege. Acorda no meio da noite, pega a Maria e o Menino e foge para o Egito. Sem discurso, sem briga.', pr: 'normal'},
          {...perto, quem: 'Ronaldo', fala: E('ronaldo').escolha.fim === 'parar'
            ? 'Decidi: vou fazer o José. E vou dar aula de defesa pessoal para os jovens. O primeiro golpe que eu vou ensinar é o de sair andando.'
            : 'Decidi: vou pedir desculpa pro menino da escola. E amanhã eu levo meu irmão no ensaio. Quero que ele veja que dá para ser forte sem bater em ninguém.', pr: 'comemora'},
        ];
      }, fim: () => posicionarRD()},
    ]},
    {id: 'denis', titulo: 'Os figurinos do Denis', libera: jovensJuntos, premio: 700, etapas: [
      {com: 'denis', obj: 'Converse com o Denis, no ateliê', cena: () => [
        L('denis', 'Bem-vindo ao ateliê! Cuidado com os alfinetes. E com a minha camisa: é customizada.', {pd: 'acena'}),
        L('denis', 'Eu desenhei todos os figurinos da peça. O manto da Maria, a túnica do José, as asas do anjo... Mas ninguém sabe que fui eu. Falei que foi a costureira da paróquia.', {perto: true}),
        L('denis', 'Meu pai acha que moda não é coisa para mim. Essa camisa de futebol americano foi ele que me deu: eu customizei a gola e as mangas e ele nem percebeu. ...Me ajuda na prova de figurinos?', {perto: true, pd: 'normal'}),
      ]},
      {com: 'denis', obj: 'Faça a prova de figurinos com o Denis (escolha o look de cada personagem)', cena: () => cenaModa(true)},
      {tipo: 'item', nome: 'o caderno de desenhos do Denis', obj: 'O vento levou o caderno de desenhos do Denis. Ache o caderno!',
        onde: () => lago ? spot(LG.x + LRX + 2.5, LG.z - 1, .5) : spot(DEN_P.x + 18, DEN_P.z - 10, .5)},
      {com: 'denis', obj: 'Devolva o caderno para o Denis', cena: () => [
        L('denis', 'Meu caderno! Tem todos os desenhos aqui, desde os meus doze anos. Obrigado.', {pd: 'comemora'}),
        L('denis', 'Meu pai vem ver a peça. Conto para ele que os figurinos são meus?', {perto: true, escolhas: [
          {texto: '“Conta. Mostra o seu caderno para ele.”', acao: () => { E('denis').escolha.fim = 'mostrar'; },
            passos: () => [L('denis', '...Tá. Se ele não entender, pelo menos eu fui eu mesmo. E vai que ele entende, né?', {perto: true})]},
          {texto: '“Você não precisa da aprovação dele para ser bom no que faz.”', acao: () => { E('denis').escolha.fim = 'nome'; },
            passos: () => [L('denis', 'Eu sei. Mas eu queria tanto que ele visse... Vou pôr meu nome no programa da peça: "Figurinos: Denis". Se ele ler, leu.', {perto: true})]},
        ]}),
      ]},
    ]},
    {id: 'aldo', titulo: 'As velas do Advento', libera: jovensJuntos, premio: 800, etapas: [
      {com: 'aldo', obj: capela ? 'Converse com o Padre Aldo, na Capela de São José' : 'Converse com o Padre Aldo', cena: () => [
        L('aldo', 'Seja bem-vindo! Eu sou o Padre Aldo, pároco da Paróquia Santo Antônio do Limão. Pode chegar: a porta da casa de Deus fica sempre aberta.'),
        L('aldo', 'Estamos no Advento: são quatro semanas para preparar o coração para o Natal. A cada domingo, a gente acende uma vela da coroa.', {perto: true}),
        {...planoCoroa(), quem: 'Padre Aldo', fala: 'Só que os Krampus entraram aqui de madrugada e levaram as quatro velas: três roxas e uma rosa. Espalharam tudo pela vila.'},
        L('aldo', 'Coroa do Advento sem vela é como presépio sem o Menino Jesus. Você me ajuda a encontrar?', {perto: true}),
      ]},
      {tipo: 'itens', nome: 'vela do Advento', forma: 'vela', cores: [0x7d4bc2, 0x7d4bc2, 0xf08cc0, 0x7d4bc2], obj: 'Ache as 4 velas da coroa do Advento (3 roxas e 1 rosa)',
        onde: () => [spot(-20, 18, .4), spot(18, 20, .4), spot(-12, -27, .4), spot(26, -10, .4)]},
      {com: 'aldo', obj: 'Leve as velas para o Padre Aldo', cena: () => [
        L('aldo', 'As quatro! Deus lhe pague. Agora cada uma volta para o seu lugar na coroa.', {acao: () => { velasCoroa.visible = true; sound(660, .2); }}),
        {...planoCoroa(), quem: 'Padre Aldo', fala: 'A primeira é a vela da esperança, a segunda é a da paz e a última é a do amor.',
          acao: () => { velasCoroa.visible = chamasCoroa.visible = true; [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => sound(f, .25), i * 260)); }},
        L('aldo', 'E a terceira é rosa. Você sabe por quê?', {perto: true, escolhas: [
          {texto: '“É o domingo da alegria: o Natal já está chegando!”', acao: () => { E('aldo').escolha.vela = 'gaudete'; },
            passos: () => [L('aldo', 'Muito bem! É o domingo Gaudete, que quer dizer "alegrai-vos". No meio da espera, a Igreja já sorri, porque Jesus está perto.', {perto: true})]},
          {texto: '“Porque acabou a vela roxa na loja?”', acao: () => { E('aldo').escolha.vela = 'chute'; },
            passos: () => [L('aldo', 'Hahaha! Boa tentativa. É o domingo Gaudete, que quer dizer "alegrai-vos". No meio da espera, a Igreja já sorri, porque Jesus está perto.', {perto: true})]},
        ]}),
        L('aldo', 'Agora tenho um pedido: quero abençoar a peça e os jovens antes do Natal. Me encontra no palco, junto do Danilo?'),
      ]},
      {tipo: 'ir', obj: 'Encontre o Padre Aldo no palco da Peça de Natal', onde: () => ({x: S.x + fS.x * 2.4, z: S.z + fS.z * 2.4}), raio: 2.4, cena: () => {
        const noPalco = palcoMundo(0, .32, .95), frente = Math.atan2(fS.x, fS.z), onde = capela ? 'na capela' : 'na praça';
        const geral = vistaPalco(7.2, 3.1, 2.2, 1.7), rosto = {cam: palcoMundo(.5, 2.05, 2.8), olhar: palcoMundo(0, 1.9, .95)};
        return [
          {...geral, quem: 'Padre Aldo', fala: 'Graça e paz, minha gente! Danilo, chama a turma toda para perto do palco.', pa: 'acena', pose: 'normal',
            acao: () => { aldo.root.position.copy(noPalco); aldo.root.rotation.y = frente; }},
          {...planoD(1.55, 1.62, .32, 1.58), quem: 'Danilo', fala: 'Tá todo mundo aqui, padre! Os cinco jovens e o elenco inteiro.', pose: 'acena', pa: 'reza'},
          {...rosto, quem: 'Padre Aldo', fala: 'Antes de qualquer ensaio, a gente reza. Essa peça não é só teatro: é anunciar que Deus se fez menino e veio morar com a gente.', pa: 'reza', pose: 'normal'},
          {...rosto, quem: 'Padre Aldo', fala: 'Que o Senhor abençoe esta peça, estes jovens e toda a Paróquia Santo Antônio do Limão. Em nome do Pai, do Filho e do Espírito Santo.', pa: 'abencoa', pose: 'normal',
            acao: () => { particles.burst(palcoMundo(0, 1.9, 2.2)); particles.ring(V3(D.x, .4, D.z)); [392, 523, 659, 784].forEach((f, i) => setTimeout(() => sound(f, .35), i * 300)); }},
          {...geral, quem: 'Todos', fala: 'Amém!', pa: 'abencoa', pose: 'comemora', festa: true, acao: () => particles.ring(palcoMundo(0, .4, 0))},
          {...rosto, quem: 'Padre Aldo', fala: (E('aldo').escolha.vela === 'gaudete' ? 'Alegrai-vos: o Natal está perto! ' : 'E agora você já sabe por que a vela é rosa! ') +
            `Nos vemos na peça e, depois, na Missa de Natal. Quando quiser uma bênção, é só me procurar ${onde}.`, pa: 'acena'},
        ];
      }, fim: () => posicionarAldo()},
    ]},
    {id: 'danilo', titulo: 'O peso de liderar', libera: depoisCap(3), premio: 600, etapas: [
      {com: 'danilo', obj: 'O Danilo quer conversar a sós', cena: () => [
        L('danilo', 'Posso te contar uma coisa que eu não contei pra ninguém?', {pose: 'normal'}),
        L('danilo', 'Quando os jovens foram presos, eu estava distraído no celular. Se eu estivesse prestando atenção... Que líder deixa isso acontecer?', {perto: true, pose: 'preocupado'}),
        L('danilo', 'Eu estava pensando em entregar a liderança depois do Natal. Talvez alguém faça melhor do que eu.', {perto: true, pose: 'preocupado', escolhas: [
          {texto: '“O grupo precisa de você.”', acao: () => { E('danilo').escolha.inicio = 'fica'; },
            passos: () => [L('danilo', 'Você fala isso porque é gentil. Mas será que eles pensam assim?', {perto: true, pose: 'normal'})]},
          {texto: '“Você não precisa carregar tudo sozinho.”', acao: () => { E('danilo').escolha.inicio = 'divide'; },
            passos: () => [L('danilo', 'Sozinho... É, eu nunca peço ajuda. Mas será que eles iam querer dividir isso comigo?', {perto: true, pose: 'normal'})]},
        ]}),
        L('danilo', 'Faz um favor? Pergunta pro Lucas o que ele acha de mim. Ele é novo aqui, vai ser sincero.', {pose: 'aponta'}),
      ]},
      {com: 'lucas', obj: 'Pergunte ao Lucas o que ele acha do Danilo', cena: () => [
        L('lucas', 'O que eu acho do Danilo? Ele foi a primeira pessoa que falou comigo quando eu cheguei. Sentou do meu lado na missa, mesmo eu não falando nada.', {perto: true}),
        L('lucas', 'Se ele sair, eu saio também. Mas não conta pra ele que eu disse isso. Que vergonha.'),
      ]},
      {com: 'danilo', obj: 'Volte a falar com o Danilo', cena: () => [
        L('danilo', 'E aí? O Lucas falou alguma coisa?', {pose: 'normal', escolhas: [
          {texto: '“Ele disse que você foi o primeiro amigo dele aqui.”', acao: () => { E('danilo').escolha.lucas = 'contou'; },
            passos: () => [L('danilo', '...Ele disse isso? Caramba. E eu achando que ele nem gostava de vir.', {perto: true, pose: 'normal'})]},
          {texto: '“Ele pediu pra eu não contar. Mas ele precisa de você.”', acao: () => { E('danilo').escolha.lucas = 'segredo'; },
            passos: () => [L('danilo', 'Hahaha, típico do Lucas. Entendi o recado.', {perto: true, pose: 'comemora'})]},
        ]}),
        () => L('danilo', E('danilo').escolha.inicio === 'divide'
          ? 'Tá decidido: eu continuo. Mas vou chamar a Ana e o Pedro pra liderarem comigo. Líder bom não é o que faz tudo sozinho.'
          : 'Tá decidido: eu continuo. Errar não me faz um líder pior. Desistir é que faria.', {perto: true, pose: 'acena'}),
      ]},
    ]},
  ];
  const HIST_ID = Object.fromEntries(HIST.map(h => [h.id, h]));
  const etapaAtual = h => { const s = E(h.id); return s.feito ? null : h.etapas[s.etapa]; };
  const disponivel = h => !E(h.id).feito && h.libera();
  let seguida = null, alvoFala = null, alvoLado = null;
  const itensSoltos = new Map(), gruposItens = new Map();
  const resolver = passos => passos.map(p => typeof p === 'function' ? p() : p);

  // marcadores azuis sobre quem tem algo para contar
  const marcas = {};
  for (const id of Object.keys(QUEM)) {
    const m = mesh(shape(T.OctahedronGeometry, .14), 0x7fd3ff, 0, -10, 0); m.material = c.bossGlow(0x6fc8ff); m.castShadow = false; m.visible = false; marcas[id] = m;
  }
  const falarBtn = document.createElement('button'); falarBtn.id = 'falarBtn'; falarBtn.type = 'button'; falarBtn.hidden = true; document.body.appendChild(falarBtn);
  const ladoHud = document.createElement('div'); ladoHud.id = 'ladoHud'; ladoHud.hidden = true; document.body.appendChild(ladoHud);
  const css2 = document.createElement('style');
  css2.textContent = `
#falarBtn{position:absolute;z-index:5;left:50%;bottom:110px;transform:translateX(-50%);font:700 14px system-ui;padding:11px 16px;border-radius:12px;background:#2a5b8c;border:1px solid #a9dcff88;color:#fff;box-shadow:0 5px 18px #0008}
#falarBtn[hidden],#ladoHud[hidden]{display:none}
#ladoHud{position:absolute;z-index:3;left:12px;top:180px;max-width:270px;padding:7px 10px;border-radius:10px;background:#122a44e0;border:1px solid #8fc8ff55;color:#d9efff;font:600 12px/1.35 system-ui;pointer-events:none}
body:not(.playing) :is(#falarBtn,#ladoHud),body.cinema :is(#falarBtn,#ladoHud){visibility:hidden}
@media(pointer:coarse){#falarBtn{bottom:max(62px,env(safe-area-inset-bottom));font-size:13px;padding:10px 14px}#ladoHud{left:max(6px,env(safe-area-inset-left));top:108px;max-width:34vw;font-size:10px;padding:5px 8px}}
#menu #diarioMenu{margin:7px 0;color:#ccdae2;font-size:13px}
#diarioLista{list-style:none;padding:0;margin:6px 0;display:grid;gap:5px}
#diarioLista li{padding:7px 9px;border-radius:8px;background:#ffffff0b}
#diarioLista li b{color:#f4dfaa}#diarioLista li small{display:block;color:#b9d4e5;margin-top:2px;line-height:1.4}
`;
  document.head.appendChild(css2);

  function avancar(h) {
    const s = E(h.id); s.etapa++; seguida = h.id;
    if (s.etapa >= h.etapas.length) {
      s.feito = true; earn(h.premio); notice(`📜 ${h.titulo}: história concluída! +${h.premio}`);
      [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => sound(f, .22), i * 120));
      if (HIST.every(x => E(x.id).feito)) conquistar('historias');
    } else {
      const et = h.etapas[s.etapa]; et.inicio?.(s); notice(`📜 ${h.titulo}: ${et.obj}`);
    }
    salvarEst(); atualizarMenu();
  }
  function conversar() {
    if (!alvoFala || !jogo.active) return;
    const {h, et} = alvoFala; onde0 = cam.position.clone();
    c.iniciarCena(resolver(et.cena()), () => { et.fim?.(); avancar(h); });
  }
  falarBtn.onclick = conversar;
  addEventListener('keydown', e => { if (e.code === 'KeyC' && !e.repeat && !falarBtn.hidden && !jogo.cena) conversar(); });

  function objetoItem(nome, cor = 0xffd36e, forma) {
    const g = new T.Group();
    if (forma === 'vela') {   // vela de cera, com a chama acesa
      const v = mesh(shape(T.CylinderGeometry, .07, .07, .42, 12), cor, 0, 0, 0, g);
      v.material = new T.MeshStandardMaterial({color: cor, emissive: cor, emissiveIntensity: .35, roughness: .5});
      const ch = mesh(shape(T.ConeGeometry, .04, .12, 8), 0xffd36e, 0, .29, 0, g); ch.material = c.bossGlow(0xffb43a);
      glow(g, 0, .3, 0, 0xffc46b, 1.2);
    } else {
      const m = mesh(shape(T.TorusGeometry, .16, .045, 8, 18), cor, 0, 0, 0, g);
      m.material = new T.MeshStandardMaterial({color: cor, emissive: cor, emissiveIntensity: .8, metalness: .6, roughness: .3});
      mesh(shape(T.SphereGeometry, .07, 8, 6), 0x9fd8ff, 0, 0, 0, g); glow(g, 0, 0, 0, 0xffe7a0, 1.3);
    }
    const f = new T.Mesh(feixeGeo, feixeMat); f.scale.set(.45, .55, .45); f.position.y = 4.9; g.add(f); g.userData.nome = nome;
    return g;
  }
  function tickPersonagens(dt) {
    if (!jogo.cena) for (const j of jovens) if (j.estado === 'salvo' && distXZ(j.g.position, j.vaga.x, j.vaga.z) > .05) {
      j.g.position.set(j.vaga.x, 0, j.vaga.z); j.g.rotation.y = Math.atan2(frenteD.x, frenteD.z);
    }
    alvoFala = null; let dica = null;
    const vis = {};
    for (const h of HIST) {
      if (!disponivel(h)) continue;
      const et = etapaAtual(h), s = E(h.id), tipo = et.tipo || 'falar';
      if (tipo === 'falar') {
        vis[et.com] = true;
        const p = QUEM[et.com].pos(), d = distXZ(cam.position, p.x, p.z);
        if (d < 2.6 && (!alvoFala || d < alvoFala.d)) alvoFala = {h, et, d};
      } else if (tipo === 'itens') {
        s.pegos = Array.isArray(s.pegos) ? s.pegos : [];
        let grupo = gruposItens.get(h.id);
        if (!grupo) {
          grupo = et.onde().map((o, i) => { const g = objetoItem(et.nome, et.cores?.[i] ?? et.cor ?? 0x7ee787, et.forma); g.position.set(o.x, .9, o.z); g.userData.i = i; g.visible = !s.pegos.includes(i); scene.add(g); return g; });
          gruposItens.set(h.id, grupo);
        }
        for (const g of grupo) {
          if (!g.visible || jogo.feet > 1 || distXZ(cam.position, g.position.x, g.position.z) > 1.5) continue;
          g.visible = false; s.pegos.push(g.userData.i); salvarEst(); particles.ring(g.position.clone().setY(.4)); sound(1500 + s.pegos.length * 120, .3);
          notice(`Você achou: ${et.nome}! (${s.pegos.length}/${grupo.length})`);
          if (s.pegos.length >= grupo.length) { for (const o of grupo) o.removeFromParent(); gruposItens.delete(h.id); avancar(h); }
        }
      } else if (tipo === 'item') {
        let it = itensSoltos.get(h.id);
        if (!it) { const o = et.onde(); it = {obj: objetoItem(et.nome), emb: false}; it.obj.position.set(o.x, .9, o.z); scene.add(it.obj); itensSoltos.set(h.id, it); if (h.id === 'maria') montarTrilha(o); }
        const io = it.obj;
        if (et.emboscada && !it.emb && !tranquilo && distXZ(cam.position, io.position.x, io.position.z) < 12) {
          it.emb = true; notice('O Krampus ladrão está guardando a caixinha!');
          for (let i = 0; i < et.emboscada; i++) for (let k = 0; k < 20; k++) { const a = Math.random() * 6.28, x = io.position.x + Math.cos(a) * 3.5, z = io.position.z + Math.sin(a) * 3.5; if (!blockedForEnemy(x, z, 1)) { novoKrampus(x, z, {fast: i === 0}); break; } }
        }
        if (distXZ(cam.position, io.position.x, io.position.z) < 1.5 && jogo.feet < 1) {
          particles.ring(io.position.clone().setY(.4)); io.removeFromParent(); itensSoltos.delete(h.id);
          sound(1600, .4); notice(`Você achou ${et.nome}!`); if (h.id === 'maria') { for (const b of trilha) b.removeFromParent(); trilha = []; } avancar(h);
        }
      } else if (tipo === 'ir') {
        const o = et.onde();
        if (jogo.active && !jogo.cena && distXZ(cam.position, o.x, o.z) < et.raio) {
          onde0 = cam.position.clone(); c.iniciarCena(resolver(et.cena()), () => { et.fim?.(); avancar(h); });
        }
      } else if (tipo === 'contar') {
        if (s.base === undefined) { et.inicio?.(s); salvarEst(); }
        if (et.progresso(s) >= et.meta) avancar(h);
      }
      if (!dica || h.id === seguida) dica = h;
    }
    for (const [id, grupo] of gruposItens) if (!(disponivel(HIST_ID[id]) && etapaAtual(HIST_ID[id])?.tipo === 'itens')) { for (const o of grupo) o.removeFromParent(); gruposItens.delete(id); }
    for (const [id, it] of itensSoltos) if (!(disponivel(HIST_ID[id]) && etapaAtual(HIST_ID[id])?.tipo === 'item')) { it.obj.removeFromParent(); itensSoltos.delete(id); }
    for (const [id, m] of Object.entries(marcas)) {
      m.visible = !!vis[id];
      if (m.visible) { const p = QUEM[id].pos(); m.position.set(p.x, QUEM[id].alt + Math.sin(performance.now() / 300) * .05, p.z); m.rotation.y += dt * 2; }
    }
    falarBtn.hidden = !alvoFala || !jogo.active;
    if (alvoFala) falarBtn.textContent = `💬 Conversar com ${QUEM[alvoFala.et.com].nome}` + (c.mobile ? '' : ' (C)');
    alvoLado = null;
    if (!dica) { ladoHud.hidden = true; return; }
    const et = etapaAtual(dica), s = E(dica.id), tipo = et.tipo || 'falar';
    let txt = `📜 ${dica.titulo} — ${et.obj}`;
    if (s.etapa === 0 && tipo === 'falar' && dica.id !== seguida) txt = `💬 ${QUEM[et.com].nome} quer conversar com você`;
    let alvo = tipo === 'desafio' ? et.onde() : tipo === 'falar' ? QUEM[et.com].pos() : tipo === 'item' && itensSoltos.get(dica.id) ? itensSoltos.get(dica.id).obj.position : tipo === 'ir' ? et.onde() : null;
    if (tipo === 'itens') { const grupo = gruposItens.get(dica.id) || []; let d = 1e9; for (const g of grupo) if (g.visible) { const k = distXZ(cam.position, g.position.x, g.position.z); if (k < d) { d = k; alvo = g.position; } } txt += ` (${(s.pegos || []).length}/${grupo.length || '?'})`; }
    if (alvo) { alvoLado = {x: alvo.x, z: alvo.z}; txt += ` • ${Math.round(distXZ(cam.position, alvo.x, alvo.z))} m`; }
    if (tipo === 'contar') txt += ` (${Math.min(et.meta, Math.max(0, et.progresso(s)))}/${et.meta})`;
    ladoHud.textContent = txt; ladoHud.hidden = false;
  }
  const claraContando = () => { const h = HIST_ID.clara; return disponivel(h) && etapaAtual(h)?.tipo === 'contar'; };

  // falas finais de cada personagem, conforme as histórias que você viveu com eles
  function epilogos() {
    const out = [], fala = (id, txt) => out.push(L(id, txt, {festa: true, pose: 'comemora'}));
    const p = E('pedro'), b = E('bia'), l = E('lucas'), j = E('julia'), k = E('clara'), d = E('danilo');
    if (p.feito) fala('pedro', p.escolha.fim === 'contou' ? 'Meu pai vem assistir à peça! O Danilo arrumou um trabalho pra ele na quermesse. ...Valeu por ter contado.' : 'Olha o meu figurino! Ninguém sabe a história dele. Só você e eu.');
    if (b.feito) fala('bia', b.escolha.fim === 'vo' ? 'Vó, essa peça é pra você.' : 'Ainda tenho mil dúvidas. Mas hoje eu senti alguma coisa. E tá tudo bem não ter todas as respostas.');
    if (l.feito) fala('lucas', 'Vamos até Belém ver o que aconteceu! ...Acertei! Viu? Agora eu sou do grupo.');
    if (j.feito) fala('julia', j.escolha.fim === 'anjo' ? 'Eu vou ser o anjo, e a Ana vai ser a melhor Maria do mundo. A gente ensaiou junto!' : 'A Ana e eu combinamos: se uma travar, a outra cutuca. Dupla imbatível!');
    if (k.feito) out.push(L('clara', k.escolha.fim === 'leu' ? 'O Bento me contou que você leu a carta pra ele. O Rafael e a netinha chegam amanhã!' : 'O Bento me abraçou! O Bento! O Rafael e a netinha chegam amanhã.', {festa: true}));
    const cp = E('campo');
    if (cp.feito) {
      out.push(L('ruan', 'Primeiro gol da minha vida, e foi no Natal! ' + (cp.escolha.ruan === 'treino' ? 'Amanhã cedo tem treino com o Henrique.' : 'E ninguém mais me chama de panetone.'), {pj: 'comemora', festa: true}));
      out.push(L('henrique', 'Pelada de Natal depois da peça! Todo mundo joga, sem banco!', {ph: 'comemora', festa: true}));
    }
    if (E('ronaldo').feito) out.push(L('ronaldo', 'Hoje eu sou o São José. Calado, firme e do lado da família. Igualzinho.', {pr: 'comemora', festa: true}));
    if (E('denis').feito) out.push(L('denis', E('denis').escolha.fim === 'mostrar' ? 'Meu pai viu o caderno. Ele não falou nada... mas pediu para eu desenhar a roupa dele para o Ano-Novo!' : 'Olha o programa da peça: "Figurinos: Denis". Tá escrito. É real.', {pd: 'comemora', festa: true}));
    const mu = E('manuela'), ma = E('maria');
    if (mu.feito) out.push(L('manuela', 'Nossa Senhora de Fátima, abençoa a nossa peça! ...Eu puxei a oração hoje, sabia?', {pu: 'comemora', festa: true}));
    if (ma.feito) out.push(L('maria', 'Meta batida: as cestas de Natal estão garantidas! E ainda sobrou bala pra todo mundo.', {pm: 'comemora', festa: true}));
    const cs = E('casal');
    if (cs.feito) {
      out.push(L('thabata', 'A árvore da praça agora pisca em rosa. O Nicollas programou... e pendurou os enfeites comigo!', {pt: 'comemora', festa: true}));
      out.push(L('nicollas', cs.escolha.jeito === 'falar' ? 'Aprendi uma coisa hoje: tem coisa que não dá pra programar. Tem que falar.' : 'Tem gente que escreve carta. Eu escrevo código. Mas agora eu também falo.', {pn: 'acena', festa: true}));
    }
    if (E('aldo').feito) out.push(L('aldo', 'Feliz Natal, minha gente! As velas acesas, a peça abençoada e o Limão inteiro em festa. Que o Menino Jesus nasça no coração de cada um!', {pa: 'abencoa', festa: true}));
    if (d.feito) out.push(L('danilo', d.escolha.inicio === 'divide' ? 'Ano que vem o grupo tem três líderes: eu, a Ana e o Pedro. Ninguém carrega tudo sozinho.' : 'E eu continuo líder. Errei, mas aprendi: o grupo é maior do que os meus erros.', {pose: 'acena', festa: true, perto: true}));
    onde0 = cam.position.clone();
    return out;
  }

  // diário dos personagens (menu)
  const diario = document.createElement('details'); diario.id = 'diarioMenu';
  diario.innerHTML = '<summary></summary><ul id="diarioLista"></ul>';
  conqMenu.before(diario);
  function fichas() {
    const p = E('pedro'), b = E('bia'), l = E('lucas'), j = E('julia'), k = E('clara'), d = E('danilo'), n = E('nevasco');
    const passou = (s, i) => s.feito || s.etapa > i;
    return [
      ['Danilo', ['Líder do grupo de jovens da paróquia.', passou(d, 0) && 'Se culpa por ter se distraído quando os jovens foram presos. Pensou em largar a liderança.',
        passou(d, 1) && 'Foi o primeiro a acolher o Lucas quando ele chegou.',
        d.feito && (d.escolha.inicio === 'divide' ? 'Decidiu continuar, dividindo a liderança com a Ana e o Pedro.' : 'Decidiu continuar: errar não é motivo para desistir.')]],
      ['Ana', ['Parece a mais corajosa do grupo. Vai ser a Maria da peça.', passou(j, 1) && 'Tem pavor de palco: trocaria o papel com a Júlia se pudesse.', j.feito && 'Fez as pazes com a Júlia: agora são dupla.']],
      ['Pedro', ['O piadista do grupo.', passou(p, 0) && 'Disse que não faria a peça. Na verdade, o pai perdeu o emprego e não havia dinheiro para o figurino.',
        passou(E('campo'), 3) && 'Percebeu que o apelido que deu ao ' + NOME_RUAN + ' machucava, e pediu desculpas.',
        p.feito && (p.escolha.fim === 'contou' ? 'Você contou ao Danilo, e o grupo se juntou para ajudar a família dele.' : 'Você guardou o segredo. Um dia ele mesmo vai contar.')]],
      ['Bia', ['A mais desconfiada do grupo.', passou(b, 0) && 'Entrou no grupo pela avó, que morreu em março. Perdeu a medalha dela na gaiola de gelo.',
        b.feito && (b.escolha.fim === 'vo' ? 'Vai fazer a peça pela avó, e um pouco por ela mesma.' : 'Descobriu que dá para ter fé e dúvida ao mesmo tempo.')]],
      ['Lucas', ['O mais calado do grupo.', passou(l, 0) && 'Chegou de Belém do Pará em agosto e ainda se sente de fora. Tem medo de esquecer a fala do pastor.',
        l.feito && 'Ensaiou com você no palco e riu de verdade pela primeira vez.']],
      ['Júlia', ['Sonha em brilhar no palco.', passou(j, 0) && 'Ficou com ciúme quando a Ana ganhou o papel de Maria. Em casa, vive sendo comparada com a irmã.',
        j.feito && (j.escolha.fim === 'anjo' ? 'Pediu desculpas à Ana e vai ser o anjo que abre a peça.' : 'Pediu desculpas e descobriu que a Ana também tinha medo.')]],
      [NOME_RUAN, ['Do grupo de jovens. Sempre fica no banco do campinho.', passou(E('campo'), 1) && 'Quer emagrecer para ter mais fôlego e começou a caminhar de manhã. O apelido que o Pedro deu machucava.',
        E('campo').feito && (E('campo').escolha.ruan === 'treino' ? 'Fez o primeiro gol na pelada e agora corre em volta do campinho com o Henrique, no ritmo dele.' : 'Fez o primeiro gol na pelada. Entendeu que cuidar da saúde é por ele, não para ser aceito.')]],
      ['Henrique', ['Apaixonado por futebol. Diz que faz cem embaixadinhas (na verdade, oitenta e sete).', passou(E('campo'), 0) && 'Organiza a pelada de Natal e percebeu que o ' + NOME_RUAN + ' nunca jogava.',
        E('campo').feito && 'Virou parceiro de treino do ' + NOME_RUAN + '. Na pelada dele, ninguém fica no banco.']],
      ['Ronaldo', ['Treina luta desde os doze anos. Tem cara de bravo, mas é o mais calmo do grupo.', passou(E('ronaldo'), 0) && 'Começou a lutar porque apanhava na escola.',
        passou(E('ronaldo'), 2) && 'Brigou para defender o irmão mais novo e ficou com medo de não merecer fazer o São José na peça.',
        E('ronaldo').feito && (E('ronaldo').escolha.fim === 'parar' ? 'Vai fazer o José e dar aula de defesa pessoal: "o primeiro golpe é sair andando".' : 'Vai pedir desculpas na escola e levar o irmão ao ensaio, para mostrar que dá para ser forte sem bater.')]],
      ['Denis', ['Apaixonado por moda. Usa uma camisa de futebol americano customizada por ele mesmo.', passou(E('denis'), 0) && 'Desenhou todos os figurinos da peça, mas disse que foi a costureira. O pai acha que moda não é coisa para ele.',
        E('denis').estrelas !== undefined && `Na prova de figurinos com você, ganhou ${E('denis').estrelas} de 3 estrelas.`,
        E('denis').feito && (E('denis').escolha.fim === 'mostrar' ? 'Vai mostrar o caderno de desenhos para o pai.' : 'Vai assinar os figurinos no programa da peça.')]],
      ['Maria', ['Vende balas Fini numa barraquinha e jura que come metade do estoque.', passou(E('maria'), 0) && 'Junta dinheiro para as cestas de Natal da paróquia.',
        passou(E('maria'), 2) && 'No ano passado, a família dela recebeu uma cesta. Nunca tinha contado a ninguém.',
        E('maria').feito && (E('maria').escolha.fim === 'orgulho' ? 'Hoje sente orgulho de ajudar quem precisa, como um dia foi ajudada.' : 'Você guardou o segredo dela. Um dia ela mesma vai contar.')]],
      ['Manuela', ['A mais nova do grupo, chamada de "Manu pequena". Devota de Nossa Senhora de Fátima.', passou(E('manuela'), 2) && 'Rezou o terço com a avó todos os dias quando a mãe ficou doente.',
        passou(E('manuela'), 3) && 'O Danilo percebeu que a deixava de fora por ser a mais nova.', E('manuela').feito && 'Puxou a Ave-Maria antes da peça. Agora puxa a oração de todo ensaio.']],
      ['Nicollas', ['Programador do grupo: cuida da mesa de luz da peça e só larga o notebook pra comer.', passou(E('casal'), 1) && 'Sumiu por dois dias preparando uma surpresa para a namorada. Diz que é melhor com código do que com palavras.',
        E('casal').feito && (E('casal').escolha.jeito === 'falar' ? 'Acendeu o palco de rosa para a Thabata e, pela primeira vez, disse com palavras o que sente.' : 'Acendeu o palco de rosa para a Thabata: o jeito dele de dizer "eu te amo".')]],
      ['Thabata', ['Namorada do Nicollas. Ama rosa e Hello Kitty.', passou(E('casal'), 0) && 'Achou que o Nicollas gostava mais de programar do que dela.',
        E('casal').feito && (E('casal').escolha.aviso === 'contou' ? 'Recebeu a mensagem do Nicollas e correu para o palco.' : 'Foi até o palco desconfiada e ganhou a surpresa.') + ' Agora a árvore da praça pisca em rosa.']],
      ['Padre Aldo', ['Pároco da Paróquia Santo Antônio do Limão. Fica na Capela de São José, diante do altar.', passou(E('aldo'), 0) && 'Os Krampus levaram as quatro velas da coroa do Advento.',
        passou(E('aldo'), 2) && (E('aldo').escolha.vela === 'gaudete' ? 'Você sabia por que a terceira vela é rosa: é o domingo da alegria (Gaudete).' : 'Você chutou que a vela rosa era falta de vela roxa. Ele riu e explicou o domingo da alegria (Gaudete).'),
        E('aldo').feito && 'Abençoou a peça e o grupo de jovens no palco. Agora dá a bênção a quem passa por ele.']],
      ['Estela', ['Artesã do mercado. Emprestou o presépio esculpido pelo avô dela.', passou(p, 1) && 'Fechou a loja por um ano quando ficou viúva. O grupo de jovens a ajudou a reabrir.']],
      ['Clara', ['A mensageira da vila.', passou(k, 0) && 'Perdeu a bolsa de cartinhas na tempestade e pensou em parar de trabalhar.', passou(k, 2) && 'Achou uma carta do filho do Bento no meio das cartinhas.']],
      ['Bento', ['O guardião rabugento do labirinto.', passou(k, 2) && 'Brigou com o filho, Rafael, há seis anos.', k.feito && 'Construiu o labirinto para o filho. Vai passar o Natal com ele e conhecer a neta.']],
      ['Lumi', ['Elfo que cuida das luzes da vila.', n.etapa > 0 && 'Excluiu o velho amigo Nevasco da festa, por vergonha. Pediu perdão.']],
      [n.etapa > 0 ? 'Nevasco' : '???', [n.etapa > 0 ? 'Era o Rei da Nevasca. Passou anos sozinho porque ninguém o convidava para a festa.' : 'Alguém observa a vila do alto da montanha...',
        n.etapa > 0 && (n.escolha.perdao === 'recomeco' ? 'Você disse que dava para recomeçar. Ele vai ajudar a tirar a neve do palco.' : 'Você o convidou para a festa. Vai passar o Natal com a vila.')]],
    ];
  }
  function atualizarDiario() {
    const feitas = HIST.filter(h => E(h.id).feito).length;
    diario.querySelector('summary').textContent = `Personagens (${feitas}/${HIST.length} histórias)`;
    const lista = $('diarioLista'); lista.replaceChildren();
    for (const [nome, linhas] of fichas()) {
      const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('small');
      b.textContent = nome; s.textContent = linhas.filter(Boolean).join(' '); li.append(b, s); lista.append(li);
    }
  }

  // ------------------------------------------------------------------ ataques mais calmos, zonas seguras e tutorial
  // Os Krampus só atacam depois do tutorial e da primeira conversa com o Danilo; chegam em ondas anunciadas,
  // saindo da floresta, com calmaria entre uma e outra. A praça iluminada e o campinho são seguros.
  let tranquilo = ler('natal3d-tranquilo', false) === true;
  const PRACA = {x: 1, z: -2, r: 13};
  const zonasRet = [{x1: CAMPO.x - CAMPO.meiaL - 1.8, x2: CAMPO.x + CAMPO.meiaL + 1.8, z1: CAMPO.z - CAMPO.meioC - 1.2, z2: CAMPO.z + CAMPO.meioC + 1.2}];
  if (CAP) zonasRet.push({x1: CAP.x - 4, x2: CAP.x + 4, z1: CAP.z - 6, z2: CAP.z + 6});
  if (AT) zonasRet.push({x1: AT.x - 3.5, x2: AT.x + 3.5, z1: AT.z - 3, z2: AT.z + 3});
  const naPraca = (x, z, m = 0) => Math.hypot(x - PRACA.x, z - PRACA.z) < PRACA.r + m;
  const zonaSegura = p => naPraca(p.x, p.z) || zonasRet.some(r => p.x > r.x1 && p.x < r.x2 && p.z > r.z1 && p.z < r.z2);
  const bloqueia = (x, z, rad = .4) => naPraca(x, z, rad + .3) || zonasRet.some(r => x > r.x1 - rad && x < r.x2 + rad && z > r.z1 - rad && z < r.z2 + rad);
  {   // anel dourado no chão marcando a praça segura
    const anel = new T.Mesh(new T.TorusGeometry(PRACA.r, .07, 6, 96), new T.MeshStandardMaterial({color: 0xffd77b, emissive: 0xffc44d, emissiveIntensity: .9}));
    anel.rotation.x = Math.PI / 2; anel.position.set(PRACA.x, .06, PRACA.z); scene.add(anel);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; glow(scene, PRACA.x + Math.cos(a) * PRACA.r, .35, PRACA.z + Math.sin(a) * PRACA.r, 0xffd27a, .9); }
  }
  let estavaSeguro = true;
  function tickZona() {
    const s = zonaSegura(cam.position);
    if (s !== estavaSeguro && tut.feito) notice(s ? 'Zona segura: aqui os Krampus não entram' : 'Você saiu da zona segura');
    estavaSeguro = s;
  }

  const tut = {feito: ler('natal3d-tutorial-v1', false) === true, passo: -1, prog: 0, ultimaPos: null, ultimoYaw: 0, t: 0};
  const PASSOS = [
    {txt: m => m ? 'Use o joystick, no canto esquerdo, para andar pela praça.' : 'Use W A S D (ou as setas) para andar pela praça.', meta: 5},
    {txt: m => m ? 'Arraste o dedo no meio da tela para olhar em volta.' : 'Clique na tela e mexa o mouse para olhar em volta.', meta: 1.8},
    {txt: m => m ? 'Toque no botão ❄, à direita, para lançar magia. Lance 3 vezes!' : 'Clique ou aperte Espaço para lançar magia. Lance 3 vezes!', meta: 3},
    {txt: m => m ? 'Os botões ✦ Aurora e ❆ Cristal são magias especiais: a Aurora afasta os Krampus perto e o Cristal congela. Guarde para quando estiver cercado.'
      : 'Q solta a Aurora (afasta os Krampus perto) e E usa o Cristal (congela). Guarde para quando estiver cercado.', botao: true},
    {txt: () => jogo.questIndex === 0 ? 'Sua missão aparece no painel. Siga o losango dourado até o Danilo, chegue perto e toque em "Conversar".'
      : 'Sua missão aparece no painel. Losango dourado = missão; losango azul = alguém quer conversar com você.', botaoSe: () => jogo.questIndex > 0},
    {txt: () => 'A praça iluminada (o círculo dourado no chão) é segura: os Krampus não entram. Fora dela, eles atacam em ondas, com um tempo de calmaria entre elas.', botao: true},
    {txt: m => m ? 'Além da vila existe um mundo aberto: cinco regiões, missões, chefes, saques e níveis. Toque em 🎒 para abrir o diário, ★ para o Especial e » para esquivar. Comece pelo portão sul!'
      : 'Além da vila existe um mundo aberto: cinco regiões, missões, chefes, saques e níveis. F interage, Shift esquiva, R usa o Especial e Tab abre o diário. Comece pelo portão sul. Bom jogo!', botao: true},
  ];
  const tutEl = document.createElement('div'); tutEl.id = 'tutorial'; tutEl.hidden = true;
  tutEl.innerHTML = '<small></small><p></p><div class="barra"><i></i></div><div class="bts"><button type="button" class="ok">Entendi</button><button type="button" class="pula">Pular tutorial</button></div>';
  document.body.appendChild(tutEl);
  const css4 = document.createElement('style');
  css4.textContent = `
#tutorial{position:absolute;z-index:6;left:50%;top:170px;transform:translateX(-50%);width:min(470px,80vw);padding:12px 14px 10px;border-radius:14px;background:#0d2238f0;border:1px solid #ffd77b99;color:#eef6fb;box-shadow:0 10px 30px #000a;pointer-events:none}
#tutorial[hidden]{display:none}
#tutorial small{display:block;color:#ffd77b;font:800 11px system-ui;letter-spacing:.12em;text-transform:uppercase}
#tutorial p{margin:5px 0 8px;font:600 15px/1.4 system-ui}
#tutorial .barra{height:6px;border-radius:4px;background:#ffffff22;overflow:hidden}#tutorial .barra i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd77b,#7ee787);transition:width .2s}
#tutorial .bts{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}
#tutorial button{pointer-events:auto;font:700 12px system-ui;padding:7px 11px;border-radius:8px;border:0;cursor:pointer}
#tutorial .ok{background:#ffd77b;color:#221a10}#tutorial .pula{background:transparent;color:#a9c3d6;text-decoration:underline}
body:not(.playing) #tutorial,body.cinema #tutorial{visibility:hidden}
@media(pointer:coarse){#tutorial{top:max(6px,env(safe-area-inset-top));left:auto;right:calc(100px + env(safe-area-inset-right));transform:none;width:min(360px,44vw);padding:8px 10px 7px}#tutorial p{font-size:12px;margin:3px 0 6px}#tutorial .bts{margin-top:5px}}
`;
  document.head.appendChild(css4);
  function mostrarPasso() {
    const p = PASSOS[tut.passo];
    tutEl.querySelector('small').textContent = `Tutorial · ${tut.passo + 1} de ${PASSOS.length}`;
    tutEl.querySelector('p').textContent = p.txt(c.mobile);
    tutEl.querySelector('.ok').hidden = !(p.botao || p.botaoSe?.());
    tutEl.querySelector('.barra').hidden = !p.meta;
    tutEl.querySelector('.barra i').style.width = '0%';
    tutEl.hidden = false; sound(880, .1);
  }
  function proximoTut() {
    tut.passo++; tut.prog = 0; tut.t = 0;
    if (tut.passo >= PASSOS.length) return fimTut();
    mostrarPasso();
  }
  function fimTut() {
    tut.feito = true; tut.passo = -1; gravar('natal3d-tutorial-v1', true); tutEl.hidden = true; atualizarMenu();
    [659, 784, 988].forEach((f, i) => setTimeout(() => sound(f, .2), i * 120));
  }
  tutEl.querySelector('.ok').onclick = () => proximoTut();
  tutEl.querySelector('.pula').onclick = () => { fimTut(); notice('Tutorial pulado. Dá para rever pelo menu.'); };
  function tickTut(dt) {
    if (tut.feito || tut.passo < 0) return;
    const p = PASSOS[tut.passo], pos = cam.position;
    if (tut.passo === 0) { if (tut.ultimaPos) tut.prog += Math.min(.5, distXZ(tut.ultimaPos, pos.x, pos.z)); }
    if (tut.passo === 1) { let d = Math.abs(cam.rotation.y - tut.ultimoYaw); if (d > Math.PI) d = Math.PI * 2 - d; if (d < .5) tut.prog += d; }
    tut.ultimaPos = pos.clone(); tut.ultimoYaw = cam.rotation.y;
    if (tut.passo === 4) { tutEl.querySelector('.ok').hidden = !p.botaoSe(); if (jogo.questIndex > 0 && tut.t > 1 && !p.botaoSe.vista) { p.botaoSe.vista = true; tutEl.querySelector('p').textContent = p.txt(c.mobile); } }
    tut.t += dt;
    if (p.meta) {
      tutEl.querySelector('.barra i').style.width = Math.min(100, tut.prog / p.meta * 100) + '%';
      if (tut.prog >= p.meta) { notice('Muito bem!'); proximoTut(); }
    }
  }
  const tutMagia = () => { if (tut.passo === 2) tut.prog++; };
  // menu: rever tutorial e modo tranquilo
  {
    const box = document.createElement('div'); box.id = 'opcoesJogo';
    box.innerHTML = '<button type="button" id="verTutorial">Ver o tutorial de novo</button><button type="button" id="modoTranquilo"></button>';
    histMenu.after(box);
    const st = document.createElement('style');
    st.textContent = '#opcoesJogo{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}#opcoesJogo button{font:600 12px system-ui;padding:6px 10px;border-radius:7px;background:#23405a;margin:0}';
    document.head.appendChild(st);
    const rotulo = () => { $('modoTranquilo').textContent = tranquilo ? '🕊 Modo tranquilo: sem ataques' : '⚔ Ataques dos Krampus: ligados'; $('verTutorial').hidden = !tut.feito; };
    $('verTutorial').onclick = () => { tut.feito = false; gravar('natal3d-tutorial-v1', false); $('verTutorial').textContent = 'O tutorial aparece na próxima partida ✓'; };
    $('modoTranquilo').onclick = () => { tranquilo = !tranquilo; gravar('natal3d-tranquilo', tranquilo); rotulo(); };
    rotulo(); atualizarTutMenu = rotulo;
  }
  // ------------------------------------------------------------------ ciclo
  let ultimaMissao = -1;
  function verConquistas() {
    if (jogo.combo >= 5) conquistar('combo');
    if (jogo.wave >= 10) conquistar('onda10');
    if (jogo.mazeClaimed) conquistar('labirinto');
    if (jovens.every(j => j.estado !== 'preso')) conquistar('jovens');
    if (jogo.questIndex >= CAPS[2].inicio) conquistar('luz');
  }
  function salvarCapitulo() {
    const i = jogo.questIndex;
    if (i === ultimaMissao) return; ultimaMissao = i;
    const cap = CAPS.find(k => k.inicio === i);
    if (cap && cap.n > 1 && !prog.zerado) {
      if (cap.n > prog.capitulo) { prog.capitulo = cap.n; gravar('natal3d-historia-v1', prog); atualizarMenu(); }
      mostrarCapitulo(cap.n);
    }
  }

  estadoRuan = E('campo').feito ? 'corre' : 'banco';
  casalJunto = E('casal').feito; rosa.visible = casalJunto; posicionarCasal();
  rosasCantinho.visible = E('manuela').feito || E('manuela').etapa > 2; velas.visible = E('manuela').feito;
  atualizarCoroa();
  atualizarMenu();
  return {
    get extras() { return nevascoAmigo ? [nevasco] : []; },
    get ritmo() { return mini ? 0 : neve > .5 && evento?.id === 'nevasca' ? .55 : 1; },
    disparo, deslize, zonaSegura, bloqueia,
    get podeAtacar() { return !tranquilo && tut.feito && jogo.questIndex > 0 && !jogo.cena; },
    calmaria(onda) { return onda === 0 ? 20 : 40 + Math.random() * 20; },
    avisoAtaque() { notice('Os Krampus estão vindo da floresta! Volte para a praça se precisar.'); [220, 196, 165].forEach((f, i) => setTimeout(() => sound(f, .5), i * 260)); },
    predios: () => predios,
    tick(dt, t, protegido) {
      salvarCapitulo(); tickHistoria(dt); tickEnfeites(); tickCampo(dt); tickTrilha(); tickMini(dt, t); tickAcoes(dt); tickPersonagens(dt); tickTut(dt); tickZona(); tickEventos(dt, t, protegido); tickConversa(dt); verConquistas();
    },
    anima(dt, t) {
      fisicaBola(Math.min(dt, .05)); animarAmigos(dt, t); animarCasal(t); animarMM(t); animarNovos(dt, t); animarAldo(dt, t);
      clima(dt); tickFogos(dt);
      if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) conqToast.classList.remove('on'); }
      for (const p of PECAS) if (p.estado === 'mundo') { p.obj.rotation.y = t * .8; p.obj.position.y = .15 + Math.sin(t * 2 + p.slot[0]) * .08; }
      for (const e of ENFEITES) if (e.g.visible) { e.g.rotation.y = t * 1.5; e.g.position.y = e.piso + .95 + Math.sin(t * 2.2 + e.x) * .08; }
      feixeMat.opacity = .24 + Math.sin(t * 2.5) * .07;
    },
    novaPartida() {
      encerrarEvento(); proxEvento = rnd(35, 55); rei = null; furia = false; reforco = 0;
      neve = neveAlvo = 0; fogos = 0; limparFogos();
      const cap = prog.zerado ? 5 : prog.capitulo;
      if (cap >= 2) {
        for (const j of jovens) { j.estado = 'salvo'; j.gaiola.visible = false; j.g.position.set(j.vaga.x, 0, j.vaga.z); j.g.rotation.y = Math.atan2(frenteD.x, frenteD.z); }
        jogo.poseDanilo = 'acena';
      }
      resetPecas(cap >= 4);
      escuro = escuroAlvo = cap === 4 ? 1 : 0;
      jogo.questIndex = cap >= 5 ? quests.length : CAPS[cap - 1].inicio;
      ultimaMissao = jogo.questIndex;
      if (cap === 4) jogo.poseDanilo = 'preocupado';
      if (cap <= 4) mostrarCapitulo(cap);
      eventoHud.hidden = true; fimEl.hidden = true; cartaBox.hidden = true;
      nevascoAmigo = cap >= 5; if (nevascoAmigo) nevascoNoPalco(); lumiViva.visible = false;
      for (const it of itensSoltos.values()) it.obj.removeFromParent(); itensSoltos.clear(); seguida = null;
      if (mini) terminarMini(false, ''); posicionarRD(); posicionarAldo(); atualizarCoroa(); bencaoT = bencaoEspera = 0;
      tut.ultimaPos = null; if (!tut.feito) { tut.passo = -1; proximoTut(); } else tutEl.hidden = true; sinoEspera = 0; velGelo.x = velGelo.z = 0;
      casalJunto = E('casal').feito; rosa.visible = casalJunto; posicionarCasal(); posicionarMM(); for (const b of trilha) b.removeFromParent(); trilha = []; for (const g of gruposItens.values()) for (const o of g) o.removeFromParent(); gruposItens.clear();
      rosasCantinho.visible = E('manuela').feito || E('manuela').etapa > 2; velas.visible = E('manuela').feito;
      estadoRuan = E('campo').feito ? 'corre' : 'banco'; voltaRuan = 0; posicionarAmigos(); if (estadoRuan === 'corre') ruan.root.position.set(VOLTA[0].x, 0, VOLTA[0].z); bolaNoMeio();
    },
    derrotou(e) {
      const u = e.userData;
      conq.abates++; gravar('natal3d-conquistas-v1', conq);
      conquistar('primeiro'); if (conq.abates >= 100) conquistar('cacador');
      if (u.boss && !u.rei) conquistar('chefao');
      if (u.ladrao) {
        earn(600); conquistar('ladrao'); notice('Ladrão pego! Os presentes voltaram! +600');
        for (let i = 0; i < 2; i++) { const s = spot(e.position.x + i * 1.6, e.position.z, .6); presente(s.x, s.z, 25); }
      }
    },
    alvosMapa() {
      const q = missao(), out = [];
      if (q === qColeta) for (const p of PECAS) if (p.estado === 'mundo') out.push({x: p.x, z: p.z, cor: '#ffd36e'});
      if (q === qNevasca) out.push({x: PORTAO.x, z: PORTAO.z, cor: '#ffd36e'});
      if (q && q.resgate) for (const j of jovens) if (j.estado === 'preso') out.push({x: j.casa.x, z: j.casa.z, cor: '#9fe3ff'});
      if (q && q.x !== undefined && !q.tick) out.push({x: q.x, z: q.z, cor: '#ffd36e'});
      if (alvoLado) out.push({x: alvoLado.x, z: alvoLado.z, cor: '#7fd3ff'});
      if (evento?.id === 'ladrao' && evento.k) out.push({x: evento.k.position.x, z: evento.k.position.z, cor: '#ff6b9d'});
      if (evento?.id === 'cartinha' && evento.g) out.push({x: evento.x, z: evento.z, cor: '#fff1c9'});
      return out;
    },
    atualizarMenu,
    forcarEvento(id) { encerrarEvento(); evento = {id, t: EVENTOS[id].dur}; EVENTOS[id].inicio(evento); },
  };
  function limparFogos() { for (const f of fogosAtivos) { f.faiscas.forEach(p => p.s.removeFromParent()); f.mat.dispose(); } fogosAtivos.length = 0; }
}
