// Juan e Henrique, do grupo de jovens, modelados a partir das fotos (mesmo estilo e proporções do Danilo).
// Juan: camisa social rosa de manga comprida, cabelo liso escuro, bigode e cavanhaque, corpo mais cheinho.
// Henrique: cabelo cacheado com as laterais baixas, bigode fino e cavanhaque, camisa polo preta com estampa
// branca e alças de mochila; está sempre com uma bola.
import * as T from './vendor/three-0.160.0.min.js';
import {mergeParts} from './geometry.js';

const SPHERE = new T.SphereGeometry(1, 18, 12);
const LOW = new T.SphereGeometry(1, 10, 7);

function bake(group, roughness = .8) {
  const parts = {front: [], double: []};
  for (const child of [...group.children]) {
    if (!child.isMesh) continue;
    child.updateMatrix();
    const geometry = child.geometry.index ? child.geometry : child.geometry.toNonIndexed();
    (child.material.side === T.DoubleSide ? parts.double : parts.front)
      .push({geometry, matrix: child.matrix.clone(), color: child.material.color, useColors: false});
    group.remove(child);
  }
  for (const [kind, list] of Object.entries(parts)) {
    if (!list.length) continue;
    const m = new T.Mesh(mergeParts(list), new T.MeshStandardMaterial({vertexColors: true, roughness, side: kind === 'double' ? T.DoubleSide : T.FrontSide}));
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
}

function builder() {
  const cache = new Map();
  const mat = (hex, side) => {
    const key = hex + ':' + (side || 0);
    if (!cache.has(key)) { const m = new T.MeshStandardMaterial({color: hex, roughness: .8}); if (side) m.side = side; cache.set(key, m); }
    return cache.get(key);
  };
  function mesh(geo, hex, p, x = 0, y = 0, z = 0, side) { const o = new T.Mesh(geo, mat(hex, side)); o.position.set(x, y, z); p.add(o); return o; }
  function ell(p, hex, x, y, z, a, b, c, geo = SPHERE) { const o = mesh(geo, hex, p, x, y, z); o.scale.set(a, b, c); return o; }
  function tube(p, hex, pts, r = .012) {
    const curve = new T.CatmullRomCurve3(pts.map(v => new T.Vector3(...v)));
    return mesh(new T.TubeGeometry(curve, Math.max(10, pts.length * 4), r, 6, false), hex, p);
  }
  function limb(p, hex, a, b, r1, r2) {
    const av = new T.Vector3(...a), bv = new T.Vector3(...b), d = bv.clone().sub(av);
    const o = mesh(new T.CylinderGeometry(r2, r1, d.length(), 12, 1), hex, p);
    o.position.copy(av.add(bv).multiplyScalar(.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return o;
  }
  function rings(p, hex, rows, n = 30, side) {
    const v = [], idx = [];
    for (const [y, rx, rz, z = 0] of rows) for (let j = 0; j < n; j++) { const a = j * 2 * Math.PI / n; v.push(Math.sin(a) * rx, y, Math.cos(a) * rz + z); }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) {
      const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
    return mesh(g, hex, p, 0, 0, 0, side);
  }
  return {mesh, ell, tube, limb, rings};
}

// Barba que acompanha o rosto: bigode + cavanhaque (sem costeletas grossas).
function cavanhaque(head, ell, tube, cor, profile, cheio) {
  const bigode = [[-.075, -.112, .262], [-.04, -.104, .279], [0, -.101, .283], [.04, -.104, .279], [.075, -.112, .262]];
  tube(head, cor, bigode, cheio ? .015 : .011);
  for (const s of [-1, 1]) tube(head, cor, [[s * .075, -.112, .262], [s * .08, -.14, .252], [s * .065, -.185, .24]], .008);
  // cavanhaque no queixo
  const fz = profile[0][3];
  ell(head, cor, 0, -.25, .19 + fz, cheio ? .095 : .075, cheio ? .06 : .05, .065);
  ell(head, cor, 0, -.205, .236, cheio ? .055 : .04, .035, .025, LOW);
}

function criarRapaz(cfg, escala = .58) {
  const {mesh, ell, tube, limb, rings} = builder();
  const {SKIN, WARM, LIP, HAIR, HAIR2, BEARD, SHIRT, SHIRT2, PANTS, SHOE, SOLE} = cfg.cores;
  const IRIS = 0x3a271d, PUPIL = 0x141110, SCLERA = 0xe9dfd4, DARK = 0x1d1916;
  const G = cfg.gordo ? 1 : 0;                         // 1 = corpo mais cheinho
  const root = new T.Group(), model = new T.Group(); model.scale.setScalar(escala); root.add(model);

  // tronco
  const W = 1 + G * .22, B = 1 + G * .45;              // largura geral e barriga
  rings(model, SHIRT, [[1.38, .01, .01], [1.38, .37 * W, .22 * B], [1.52, .41 * W, .27 * B], [1.72, .42 * W, .30 * B], [1.95, .45 * W, .29 * B * .95], [2.18, .5 * W, .27 * (1 + G * .2)],
    [2.32, .45 * W, .22 * (1 + G * .1)], [2.42, .2, .15], [2.43, .01, .01]]);
  ell(model, SKIN, 0, 2.47, 0, .155 + G * .02, .2, .15);
  // gola
  if (cfg.camisa === 'social') {
    for (const s of [-1, 1]) { const g = mesh(new T.BoxGeometry(.2, .1, .03), SHIRT2, model, s * .1, 2.4, .15 + G * .02); g.rotation.set(-.5, s * .35, s * .55); }
    for (let i = 0; i < 6; i++) ell(model, 0xf4efe6, 0, 2.28 - i * .16, .235 * (1 + G * (i > 1 && i < 5 ? .42 : .15)) + .005, .018, .018, .008, LOW);
    tube(model, SHIRT2, [[0, 2.36, .19], [0, 1.95, .27 * B + .005], [0, 1.45, .25 * B]], .006);
  } else {
    for (const s of [-1, 1]) { const g = mesh(new T.BoxGeometry(.22, .09, .03), SHIRT, model, s * .11, 2.405, .14); g.rotation.set(-.6, s * .3, s * .5); }
    mesh(new T.BoxGeometry(.07, .26, .02), SHIRT2, model, 0, 2.29, .2);
    ell(model, 0xdddddd, 0, 2.3, .215, .016, .016, .008, LOW);
  }
  // estampa da polo do Henrique (logo pequeno no peito e desenho grande embaixo)
  let estampa = null;
  if (cfg.estampa) estampa = criarEstampa();
  // alças da mochila
  if (cfg.mochila) {
    for (const s of [-1, 1]) tube(model, 0x111418, [[s * .2, 2.42, .05], [s * .26, 2.3, .22], [s * .3, 1.95, .26], [s * .32, 1.62, .2]], .022);
    ell(model, 0x16191e, 0, 1.95, -.3, .33, .38, .14);
  }
  // pernas (grupos para animar corrida e chute)
  const legs = [];
  for (const s of [-1, 1]) {
    const l = new T.Group(); l.position.set(s * (.19 + G * .04), 1.45, 0); model.add(l);
    const x = 0, k = 1 + G * .18;
    ell(l, PANTS, 0, 0, 0, .22 * k, .18, .23 * k);
    limb(l, PANTS, [x, 0, 0], [s * .02, -.62, .015], .19 * k, .15 * k);
    ell(l, PANTS, s * .02, -.62, .015, .15 * k, .17, .16 * k);
    limb(l, PANTS, [s * .02, -.58, .015], [s * .03, -1.25, 0], .145 * k, .11);
    ell(l, SHOE, s * .03, -1.3, .1, .145, .12, .26);
    ell(l, SOLE, s * .03, -1.385, .105, .15, .045, .27);
    legs.push({l, s});
  }
  ell(model, PANTS, 0, 1.44, 0, .38 * W, .17, .23 * B);
  // braços
  const arms = [];
  const longa = cfg.camisa === 'social';
  for (const s of [-1, 1]) {
    const a = new T.Group(); a.position.set(s * (.44 + G * .1), 2.27, 0); model.add(a); a.rotation.z = s * .13;
    const k = 1 + G * .1;
    ell(a, SHIRT, 0, -.02, 0, .18 * k, .18 * k, .19 * k);
    limb(a, SHIRT, [0, .015, 0], [s * .11, -.34, 0], .19 * k, .155 * k);
    if (longa) {
      limb(a, SHIRT, [s * .11, -.32, 0], [s * .13, -.9, .025], .15 * k, .11 * k);
      limb(a, 0xf4d9d6, [s * .13, -.86, .025], [s * .13, -.93, .025], .112 * k, .112 * k);
    } else {
      limb(a, SHIRT2, [s * .1, -.3, 0], [s * .12, -.35, 0], .158 * k, .158 * k);
      limb(a, SKIN, [s * .12, -.33, 0], [s * .14, -.58, 0], .125 * k, .105 * k);
      ell(a, SKIN, s * .14, -.58, 0, .105 * k, .12, .105 * k);
      limb(a, SKIN, [s * .14, -.57, 0], [s * .13, -.94, .025], .1 * k, .068);
    }
    ell(a, SKIN, s * .13, -1.02, .026, .086, .132, .064);
    for (let j = 0; j < 4; j++) ell(a, SKIN, s * .13 + (j - 1.5) * .036, -1.095 - (1 - Math.abs(j - 1.5) / 2) * .018, .03, .022, .065, .026, LOW);
    ell(a, SKIN, s * .058, -1.0, .065, .029, .067, .032, LOW).rotation.z = -s * .4;
    arms.push({a, s});
  }

  // cabeça
  const head = new T.Group(); head.position.set(0, 2.76, 0); model.add(head);
  const fw = 1 + G * .1;
  const profile = [[-.32, .095 * fw, .12, .015], [-.29, .18 * fw, .175, .025], [-.22, .25 * fw, .21, .015], [-.12, .29 * fw, .236, 0], [0, .29, .245, 0], [.13, .285, .24, -.012], [.24, .265, .222, -.025], [.33, .2, .18, -.035], [.38, .075, .08, -.035], [.39, .001, .001, -.035]];
  rings(head, SKIN, profile);
  for (const s of [-1, 1]) {
    ell(head, SKIN, s * .292, -.015, -.012, .061, .11, .065, LOW);
    ell(head, WARM, s * .321, -.015, .019, .025, .064, .032, LOW);
    ell(head, SKIN, s * .14 * fw, -.01, .212, .12, .09, .052);
    const eye = ell(head, SCLERA, s * .118, .061, .247, .077, cfg.olhoFino ? .03 : .034, .023); eye.rotation.y = s * .16;
    ell(head, IRIS, s * .118, .059, .267, .03, .03, .012, LOW);
    ell(head, PUPIL, s * .118, .059, .277, .016, .02, .006, LOW);
    tube(head, DARK, [[s * .05, .072, .252], [s * .09, .09, .268], [s * .14, .09, .266], [s * .19, .068, .232]], .007);   // cílios
    tube(head, HAIR, [[s * .045, .14, .247], [s * .09, .158, .26], [s * .15, .152, .25], [s * .215, .124, .213]], cfg.sobrancelha || .022);
  }
  ell(head, SKIN, 0, .024, .248, .056, .10, .058);
  ell(head, SKIN, 0, -.058, .292, .068, .048, .055);
  for (const s of [-1, 1]) { ell(head, WARM, s * .047, -.072, .27, .036, .026, .035, LOW); ell(head, DARK, s * .036, -.089, .288, .014, .008, .01, LOW); }
  ell(head, SKIN, 0, -.165, .244, .08, .05, .028);
  tube(head, LIP, [[-.068, -.152, .253], [-.03, -.158, .272], [0, -.155, .276], [.03, -.158, .272], [.068, -.152, .253]], .014);
  ell(head, LIP, 0, -.176, .258, .05, .016, .02, LOW);
  cavanhaque(head, ell, tube, BEARD, profile, cfg.barbaCheia);
  // cabelo
  let seed = cfg.seed || 7;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  if (cfg.cabelo === 'liso') {
    // Juan: curto e liso, volume em cima jogado para o lado, laterais mais curtas
    ell(head, HAIR, 0, .23, -.04, .295, .19, .255);
    ell(head, HAIR, 0, .15, -.15, .285, .2, .15);
    ell(head, HAIR, .02, .31, .06, .26, .1, .2).rotation.z = -.12;
    for (const s of [-1, 1]) ell(head, HAIR2, s * .262, .1, -.04, .045, .13, .17);
    for (let i = 0; i < 12; i++) {
      const x = -.22 + i * .04, y = .3 + .03 * Math.cos(x * 6);
      ell(head, i % 3 ? HAIR : HAIR2, x, y, .17 + rand() * .03, .05, .06, .05, LOW).rotation.z = -.5;
    }
  } else {
    // Henrique: cachos volumosos em cima, laterais baixas (degradê)
    ell(head, HAIR2, 0, .2, -.05, .292, .16, .25);
    for (const s of [-1, 1]) ell(head, HAIR2, s * .27, .07, -.04, .035, .12, .16);
    ell(head, HAIR, 0, .14, -.16, .27, .17, .14);
    for (let i = 0; i < 95; i++) {
      const phi = rand() * Math.PI * 2, theta = rand() * 1.05;
      const x = .29 * Math.sin(theta) * Math.cos(phi), y = .27 + .17 * Math.cos(theta), z = -.02 + .26 * Math.sin(theta) * Math.sin(phi);
      const r = .045 + rand() * .035;
      ell(head, i % 4 ? HAIR : HAIR2, x, y, z, r, r * 1.05, r, LOW);
    }
    for (let i = 0; i < 14; i++) {                    // franja de cachos caindo na testa
      const x = -.24 + i * .037;
      ell(head, HAIR, x, .24 + rand() * .03, .19 + rand() * .03, .052, .06, .045, LOW);
    }
  }

  bake(model); bake(head);
  if (estampa) { estampa.logo.position.set(-.2, 2.12, .262); estampa.desenho.position.set(.05, 1.68, .292); model.add(estampa.logo, estampa.desenho); }
  for (const {a} of arms) bake(a);
  for (const {l} of legs) bake(l);

  // poses: normal, acena, preocupado, comemora, torce, correr, chutar, embaixadinha, sentado
  function animar(t, pose = 'normal') {
    const alvo = {
      normal: [[.13, 0], [.13, 0], 0], acena: [[.13, 0], [2.05 + .2 * Math.sin(t * 10), 0], 0],
      preocupado: [[.13, 0], [2.45, -.75], .16], comemora: [[2.55 + .15 * Math.sin(t * 9), 0], [2.55 + .15 * Math.sin(t * 9 + 1), 0], -.08],
      torce: [[1.9 + .3 * Math.sin(t * 8), 0], [1.9 + .3 * Math.sin(t * 8 + 2), 0], -.06],
      correr: [[.35, .7 * Math.sin(t * 9)], [.35, -.7 * Math.sin(t * 9)], .05],
      chutar: [[.6, -.3], [.6, .3], .08], embaixadinha: [[.45, .1], [.45, -.1], .22],
      sentado: [[.2, -.45], [.2, -.45], .1],
    }[pose] || [[.13, 0], [.13, 0], 0];
    arms.forEach(({a, s}, i) => {
      const [z, x] = alvo[i ? 1 : 0];
      a.rotation.z += (s * (z + Math.sin(t * 1.3) * .014) - a.rotation.z) * .2;
      a.rotation.x += (x + Math.sin(t * .9 + s) * .018 - a.rotation.x) * .2;
    });
    legs.forEach(({l, s}) => {
      let x = 0;
      if (pose === 'correr') x = s * .75 * Math.sin(t * 9);
      else if (pose === 'chutar' && s > 0) x = -1.1 * Math.max(0, Math.sin(t * 5));
      else if (pose === 'embaixadinha') x = -.7 * Math.max(0, Math.sin(t * 6 + (s > 0 ? 0 : Math.PI)));
      else if (pose === 'sentado') x = -1.45;
      l.rotation.x += (x - l.rotation.x) * .25;
    });
    head.rotation.y = Math.sin(t * .7) * .05;
    head.rotation.x += (alvo[2] + Math.sin(t * .8) * .012 - head.rotation.x) * .15;
    model.position.y = pose === 'comemora' || pose === 'torce' ? Math.abs(Math.sin(t * 6)) * .1 : pose === 'correr' ? Math.abs(Math.sin(t * 9)) * .06 : pose === 'sentado' ? -.62 : 0;
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return {root, head, animar, altura: 3.2 * escala};
}

export function criarJuan() {
  return criarRapaz({
    gordo: true, camisa: 'social', cabelo: 'liso', barbaCheia: true, seed: 31,
    cores: {SKIN: 0xc9967a, WARM: 0xbb8268, LIP: 0xb8676a, HAIR: 0x1c1714, HAIR2: 0x2a211c, BEARD: 0x211a16,
      SHIRT: 0xe8b9b4, SHIRT2: 0xd9a6a1, PANTS: 0x2d3340, SHOE: 0x1b1d22, SOLE: 0xb5b3ad},
  });
}
export function criarHenrique() {
  return criarRapaz({
    gordo: false, camisa: 'polo', cabelo: 'cacheado', barbaCheia: false, estampa: true, mochila: true, olhoFino: true, sobrancelha: .024, seed: 77,
    cores: {SKIN: 0xa9714f, WARM: 0x9a6346, LIP: 0xa35f5a, HAIR: 0x120f0e, HAIR2: 0x221a16, BEARD: 0x17120f,
      SHIRT: 0x16181c, SHIRT2: 0x22252b, PANTS: 0x3a4250, SHOE: 0xeeeeee, SOLE: 0x9a9a9a},
  });
}

// Estampa da polo do Henrique: logo pequeno no peito e um desenho grande (rapaz de boné e óculos).
function criarEstampa() {
  const tela = (w, h, desenhar) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; desenhar(c.getContext('2d'));
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; return tx;
  };
  const logoTx = tela(128, 64, q => {
    q.strokeStyle = '#f4f4f4'; q.lineWidth = 7; q.lineCap = 'round';
    q.beginPath(); q.moveTo(18, 40); q.bezierCurveTo(30, 6, 50, 58, 64, 22); q.bezierCurveTo(74, 4, 92, 56, 110, 24); q.stroke();
    q.lineWidth = 4; q.beginPath(); q.moveTo(26, 48); q.lineTo(104, 46); q.stroke();
  });
  const desenhoTx = tela(160, 200, q => {
    q.fillStyle = '#f2f2f2';
    q.beginPath(); q.ellipse(80, 78, 36, 44, 0, 0, Math.PI * 2); q.fill();          // rosto
    q.fillRect(30, 30, 100, 26); q.beginPath(); q.ellipse(80, 34, 46, 22, 0, Math.PI, 0); q.fill(); // boné
    q.fillStyle = '#16181c'; q.fillRect(48, 64, 26, 14); q.fillRect(86, 64, 26, 14); q.fillRect(72, 68, 16, 4); // óculos
    q.fillRect(40, 44, 80, 5); q.fillRect(70, 100, 22, 5);
    q.fillStyle = '#f2f2f2'; q.beginPath(); q.moveTo(20, 200); q.lineTo(42, 128); q.lineTo(118, 128); q.lineTo(140, 200); q.fill();   // ombros
    q.fillStyle = '#16181c'; for (let i = 0; i < 5; i++) q.fillRect(50 + i * 14, 140, 6, 60);
  });
  const mat = tx => new T.MeshStandardMaterial({map: tx, transparent: true, roughness: .8, alphaTest: .05});
  const logo = new T.Mesh(new T.PlaneGeometry(.15, .075), mat(logoTx)); logo.rotation.y = -.25;
  const desenho = new T.Mesh(new T.PlaneGeometry(.34, .42), mat(desenhoTx));
  return {logo, desenho};
}

// Bola de futebol com gomos (textura desenhada no canvas).
export function criarBola(raio = .22) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const q = c.getContext('2d'); q.fillStyle = '#f7f7f4'; q.fillRect(0, 0, 256, 128);
  q.fillStyle = '#1b1d22';
  const gomo = (x, y, r) => { q.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; q.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } q.closePath(); q.fill(); };
  for (const [x, y] of [[32, 64], [96, 30], [96, 98], [160, 64], [224, 30], [224, 98], [0, 20], [256, 20], [64, 4], [128, 124], [192, 4]]) gomo(x, y, 16);
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
  const bola = new T.Mesh(new T.SphereGeometry(raio, 20, 14), new T.MeshStandardMaterial({map: tx, roughness: .55}));
  bola.castShadow = true; bola.receiveShadow = true;
  return bola;
}
