// Moradores da vila (Lumi, Estela, Bento, Clara, o mercador) e os jovens do grupo do Danilo.
// Estilo "boneco de inverno": cabeça grande, casaco acolchoado com barra de pelo, botas, luvas, cachecol listrado,
// rosto com olhos brilhantes, sobrancelhas e sorriso. Cada um é montado peça por peça e fundido numa malha só
// (uma chamada de desenho por personagem).
import * as T from './vendor/three-0.160.0.min.js';
import {mergeParts} from './geometry.js';

const TAU = Math.PI * 2, UP = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
export const G = {
  sphere: new T.SphereGeometry(1, 13, 9), low: new T.SphereGeometry(1, 7, 5),
  cap: new T.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI * .56),
  dome: new T.SphereGeometry(1, 14, 6, 0, TAU, 0, Math.PI / 2),
  cyl: new T.CylinderGeometry(1, 1, 1, 12, 1), cone: new T.ConeGeometry(1, 1, 12),
  ring: new T.TorusGeometry(1, .3, 6, 16), trim: new T.TorusGeometry(1, .17, 5, 18), thin: new T.TorusGeometry(1, .12, 4, 18), box: new T.BoxGeometry(1, 1, 1),
};
const col = hex => (hex?.isColor ? hex.clone() : new T.Color(hex));
const o3 = new T.Object3D();

export function kit() {
  const parts = [];
  function add(g, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    o3.position.set(x, y, z); o3.rotation.set(rx, ry, rz); o3.scale.set(sx, sy, sz); o3.updateMatrix();
    parts.push({geometry: g, matrix: o3.matrix.clone(), color: col(color)});
  }
  // Peça orientada de a até b (cilindro, cone): o eixo y da geometria vai na direção a→b.
  function along(g, color, a, b, r1, r2 = r1) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const geo = g === 'cyl' ? cylinder(r1, r2) : g;
    const m = new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(UP, d.normalize()), new T.Vector3(1, len, 1));
    parts.push({geometry: geo, matrix: m, color: col(color)});
  }
  // Anel em volta de um eixo (punho da manga, barra do casaco).
  function hoop(color, at, axis, r, thick = .3, geo = G.ring) {
    const m = new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromUnitVectors(Z, new T.Vector3(...axis).normalize()), new T.Vector3(r, r, r * thick / .3));
    parts.push({geometry: geo, matrix: m, color: col(color)});
  }
  function tube(color, pts, r, radial = 6) {
    const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
    const g = new T.TubeGeometry(curve, Math.max(4, pts.length * 2), r, radial, false);
    parts.push({geometry: g, matrix: new T.Matrix4(), color: col(color)});
  }
  function lathe(color, rows, n = 16) {
    const pos = [], idx = [];
    rows.forEach(([y, rx, rz, z = 0]) => { for (let j = 0; j < n; j++) { const a = j / n * TAU; pos.push(Math.sin(a) * rx, y, Math.cos(a) * rz + z); } });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) {
      const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, b, a + n, b, b + n, a + n);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    parts.push({geometry: g, matrix: new T.Matrix4(), color: col(color)});
  }
  return {parts, add, along, hoop, tube, lathe};
}
const cylinders = new Map();
function cylinder(r1, r2) {
  const k = r1.toFixed(3) + ':' + r2.toFixed(3);
  if (!cylinders.has(k)) cylinders.set(k, new T.CylinderGeometry(r2, r1, 1, 10, 1));
  return cylinders.get(k);
}

// Oclusão "assada": pés mais escuros que a cabeça e partes de baixo mais escuras que as de cima.
export function shade(geo, top) {
  const p = geo.attributes.position, n = geo.attributes.normal, c = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const h = Math.min(1, Math.max(0, p.getY(i) / top)), k = (.74 + .26 * h) * (.86 + .14 * (n.getY(i) * .5 + .5));
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return geo;
}

const material = new T.MeshStandardMaterial({vertexColors: true, roughness: .82});

/**
 * cfg: casaco, barra, calca, bota, pele, cabelo, penteado ('curto'|'longo'|'coque'|'cacheado'|'tranca'|'careca'),
 * chapeu ('gorro'|'elfo'|'mago'|'pele'|'boina'|'lenco'|null), chapeuCor, chapeuBarra, cachecol [c1, c2] | null,
 * luvas, avental, bolsa, barba, bigode, orelhas ('pontudas'), saia, oculos, escala, olhos, sobrancelha.
 */
export function criarFigurante(cfg) {
  const {parts, add, along, hoop, tube, lathe} = kit();
  const pele = col(cfg.pele ?? 0xf0c8a5), rosto = pele.clone().lerp(col(0xff8f8f), .08);
  const casaco = cfg.casaco ?? 0x3e7cc9, barra = cfg.barra ?? 0xf4f1ea, calca = cfg.calca ?? 0x2f3d55;
  const bota = cfg.bota ?? 0x4a3328, luvas = cfg.luvas ?? barra, cabelo = cfg.cabelo ?? 0x3b2416;
  const escuro = col(casaco).multiplyScalar(.7);

  // --- botas com dobra de pelo
  for (const s of [-1, 1]) {
    add(G.sphere, bota, s * .1, .075, .035, .095, .085, .155);
    add(G.cyl, bota, s * .1, .15, 0, .085, .14, .085);
    hoop(col(bota).lerp(col(0xffffff), .65), [s * .1, .22, 0], [0, 1, 0], .09, .5, G.trim);
    add(G.cyl, col(bota).multiplyScalar(.6), s * .1, .012, .035, .092, .024, .15);
  }
  // --- pernas (calça ou meia-calça debaixo da saia)
  for (const s of [-1, 1]) along('cyl', cfg.saia ? (cfg.meia ?? 0x2b2730) : calca, [s * .1, .2, 0], [s * .11, .62, 0], .072, .085);
  // --- casaco acolchoado (ou vestido, se tiver saia) com barra de pelo, cinto e botões
  const rows = cfg.saia
    ? [[.34, .3, .25], [.46, .28, .23], [.66, .24, .2], [.84, .2, .17], [.98, .21, .17], [1.1, .24, .19], [1.19, .23, .18], [1.25, .14, .12], [1.28, .05, .05]]
    : [[.5, .27, .22], [.6, .26, .21], [.78, .23, .19], [.96, .22, .18], [1.08, .245, .19], [1.18, .24, .18], [1.25, .14, .12], [1.28, .05, .05]];
  lathe(casaco, rows);
  hoop(barra, [0, rows[0][0] + .025, 0], [0, 1, 0], rows[0][1] * .98, .5, G.trim);
  hoop(cfg.cinto ?? escuro, [0, .84, 0], [0, 1, 0], .2, cfg.cinto ? .55 : .32, G.trim);
  add(G.box, 0xe2b354, 0, .84, .205, cfg.cinto ? .1 : .07, cfg.cinto ? .085 : .06, .02);
  for (let i = 0; i < 3; i++) add(G.low, 0xe2b354, .055, 1.08 - i * .13 - (cfg.saia ? 0 : 0), .2 - i * .006, .018, .018, .01);
  if (cfg.avental) {   // avental com bolso
    lathe(cfg.avental, [[(cfg.saia ? .38 : .52), .2, .2, .07], [.66, .17, .18, .06], [.84, .15, .16, .05]].map(([y, rx, rz, z]) => [y, rx, rz * .5, z + .1]), 14);
  }
  // --- braços: manga, punho de pelo e luva com polegar
  for (const s of [-1, 1]) {
    const ombro = [s * .225, 1.16, 0], mao = [s * .33, .74, .05];
    add(G.sphere, casaco, ombro[0], ombro[1] - .02, 0, .1, .1, .1);
    along('cyl', casaco, ombro, [s * .315, .82, .04], .085, .075);
    hoop(barra, [s * .315, .82, .04], [s * .015, -.08, .004], .075, .5, G.trim);
    add(G.sphere, luvas, mao[0], mao[1], mao[2], .065, .075, .06);
    add(G.low, luvas, mao[0] - s * .045, mao[1] + .015, mao[2] + .03, .028, .04, .028, 0, 0, s * .5);
  }
  // --- bolsa a tiracolo (mensageira)
  if (cfg.bolsa) {
    tube(col(cfg.bolsa).multiplyScalar(.75), [[-.17, 1.2, .1], [0, 1.05, .2], [.2, .82, .16], [.26, .7, .05]], .018);
    tube(col(cfg.bolsa).multiplyScalar(.75), [[-.17, 1.2, -.08], [0, 1.0, -.19], [.2, .8, -.16], [.26, .7, .0]], .018);
    add(G.box, cfg.bolsa, .27, .64, .02, .08, .18, .22);
    add(G.box, col(cfg.bolsa).multiplyScalar(.85), .315, .69, .02, .02, .1, .2);
    add(G.low, 0xe2b354, .33, .66, .02, .015, .02, .02);
  }
  // --- pescoço e cachecol listrado com ponta caída
  add(G.cyl, pele, 0, 1.28, 0, .07, .08, .07);
  if (cfg.cachecol) {
    const [c1, c2] = cfg.cachecol;
    hoop(c1, [0, 1.27, .01], [0, 1, 0], .12, .55);
    for (let i = 0; i < 4; i++) add(G.box, i % 2 ? c2 : c1, .085, 1.19 - i * .065, .175, .075, .065, .025, .1, 0, .08);
  }

  // --- cabeça
  const H = [0, 1.5, 0], R = .22;
  const at = (x, y, z) => [H[0] + x, H[1] + y, H[2] + z];
  add(G.sphere, rosto, ...H, R, R * .98, R * .95);
  add(G.sphere, rosto, ...at(0, -.08, .05), R * .82, R * .62, R * .82);            // bochechas e queixo
  // orelhas
  for (const s of [-1, 1]) {
    if (cfg.orelhas === 'pontudas') {
      along(G.cone, rosto, at(s * .19, .0, -.01), at(s * .4, .12, -.05), 1);
      parts[parts.length - 1].matrix.multiply(new T.Matrix4().makeScale(.06, 1, .03));
    } else add(G.sphere, rosto, ...at(s * .212, -.005, -.01), .04, .058, .03);
  }
  // olhos grandes e brilhantes, sobrancelhas, nariz, bochechas e sorriso
  const olho = cfg.olhos ?? 0x3a2a20;
  for (const s of [-1, 1]) {
    add(G.sphere, 0xfdfbf7, ...at(s * .078, .02, .185), .046, .054, .022, 0, s * .32, 0);
    add(G.sphere, olho, ...at(s * .081, .012, .2), .031, .039, .014, 0, s * .32, 0);
    add(G.low, 0x110c0a, ...at(s * .082, .01, .207), .017, .022, .008, 0, s * .32, 0);
    add(G.low, 0xffffff, ...at(s * .07 + .012, .03, .212), .011, .011, .005);
    tube(cfg.sobrancelha ?? cabelo, [at(s * .035, .085, .2), at(s * .075, .1, .2), at(s * .115, .09, .185)], .012, 5);
    add(G.low, 0xf08f8f, ...at(s * .125, -.06, .165), .042, .026, .012, 0, s * .45, 0);
  }
  add(G.sphere, pele.clone().lerp(col(0xd98a7a), .25), ...at(0, -.03, .215), .03, .026, .026);
  tube(0x8a3a3a, [at(-.05, -.085, .19), at(-.02, -.106, .205), at(.02, -.106, .205), at(.05, -.085, .19)], .01, 5);
  if (cfg.oculos) for (const s of [-1, 1]) hoop(cfg.oculos, at(s * .08, .015, .215), [0, 0, 1], .055, .12);
  if (cfg.oculos) tube(cfg.oculos, [at(-.028, .025, .222), at(0, .032, .226), at(.028, .025, .222)], .007, 4);
  // barba e bigode
  if (cfg.barba) {
    lathe(cfg.barba, [[-.26, .02, .02, .13], [-.22, .12, .08, .12], [-.16, .17, .11, .1], [-.09, .2, .13, .07], [-.04, .2, .12, .04]].map(([y, rx, rz, z]) => [H[1] + y, rx, rz, z]), 16);
    add(G.sphere, cfg.barba, ...at(0, -.2, .12), .13, .1, .08);
    for (const s of [-1, 1]) add(G.sphere, cfg.barba, ...at(s * .045, -.07, .205), .055, .025, .03, 0, 0, s * .3);
  } else if (cfg.bigode) for (const s of [-1, 1]) add(G.sphere, cfg.bigode, ...at(s * .04, -.068, .207), .045, .02, .022, 0, 0, s * .3);

  // --- cabelo
  const pente = cfg.penteado ?? 'curto';
  if (pente !== 'careca') {
    add(G.cap, cabelo, ...at(0, .01, -.01), R * 1.06, R * 1.05, R * 1.06, -.42, 0, 0);
    for (let i = 0; i < 7; i++) {   // franja
      const a = (i / 6 - .5) * 1.9;
      add(G.low, cabelo, ...at(Math.sin(a) * .19, .12 - Math.abs(a) * .02, Math.cos(a) * .15), .06, .045, .04, .3, a, 0);
    }
  }
  if (pente === 'longo' || pente === 'tranca') {
    add(G.sphere, cabelo, ...at(0, -.1, -.12), .21, .26, .11);
    for (const s of [-1, 1]) add(G.sphere, cabelo, ...at(s * .17, -.12, -.02), .06, .2, .09, 0, 0, s * .08);
    if (pente === 'tranca') for (let i = 0; i < 6; i++) add(G.low, cabelo, ...at(.03 * Math.sin(i * 2), -.3 - i * .075, -.18 - i * .012), .045, .05, .045);
    if (pente === 'tranca') add(G.low, cfg.laco ?? 0xd0303f, ...at(0, -.75, -.25), .04, .03, .03);
  }
  if (pente === 'coque') { add(G.sphere, cabelo, ...at(0, .16, -.17), .1, .09, .09); hoop(cfg.laco ?? 0xd0303f, at(0, .13, -.12), [0, .6, -1], .07, .4); }
  if (pente === 'cacheado') for (let i = 0; i < 26; i++) {
    const a = i * 2.4, y = .05 + (i % 5) * .035, rr = .2 - (i % 5) * .02;
    if (Math.cos(a) > .55 && y < .14) continue;
    add(G.low, cabelo, ...at(Math.sin(a) * rr, y, Math.cos(a) * rr - .02), .06, .06, .06);
  }

  // --- chapéus
  const chapeu = cfg.chapeu, cc = cfg.chapeuCor ?? 0xd0303f, cb = cfg.chapeuBarra ?? 0xf4f1ea;
  if (chapeu === 'gorro') {
    add(G.cap, cc, ...at(0, .045, -.01), R * 1.1, R * 1.12, R * 1.1, -.3, 0, 0);
    add(G.cyl, cb, ...at(0, .085, -.005), R * 1.07, .075, R * 1.07, -.3, 0, 0);
    add(G.sphere, cb, ...at(0, .27, -.07), .065, .065, .065);
    for (let k = 0; k < 6; k++) add(G.box, col(cc).multiplyScalar(.85), ...at(Math.sin(k * 1.05) * .2, .14, Math.cos(k * 1.05) * .2 - .03), .012, .1, .012, -.3, k * 1.05, 0);
  } else if (chapeu === 'elfo' || chapeu === 'mago') {
    const alto = chapeu === 'mago' ? .62 : .5, curva = chapeu === 'mago' ? .14 : .26;
    add(G.cyl, cb, ...at(0, .13, -.02), R * 1.06, .07, R * 1.06, -.18, 0, 0);
    const base = at(0, .14, -.035), pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([base[0] + Math.sin(t * 1.6) * curva * t, base[1] + t * alto, base[2] - t * t * .12]); }
    const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), steps = 10, pos = [], idx = [], n = 12;
    const frames = curve.computeFrenetFrames(steps, false), p = new T.Vector3();
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, r = R * 1.0 * Math.pow(1 - t, 1.1) + .008; curve.getPointAt(t, p);
      for (let k = 0; k < n; k++) {
        const a = k / n * TAU, N = frames.normals[j], B = frames.binormals[j];
        pos.push(p.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * r, p.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * r, p.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * r);
        if (j < steps) { const q = j * n + k, b = j * n + (k + 1) % n; idx.push(q, b, q + n, b, b + n, q + n); }
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    parts.push({geometry: g, matrix: new T.Matrix4(), color: col(cc)});
    const tip = pts[pts.length - 1];
    if (chapeu === 'elfo') { add(G.sphere, 0xf0c050, tip[0] + .02, tip[1] - .03, tip[2], .045, .045, .045); add(G.low, 0x5a4020, tip[0] + .02, tip[1] - .065, tip[2], .012, .012, .012); }
    else add(G.sphere, cb, tip[0], tip[1], tip[2], .06, .06, .06);
  } else if (chapeu === 'pele') {   // gorro de pele com abas
    add(G.cyl, cc, ...at(0, .17, -.02), R * 1.08, .16, R * 1.08, -.15, 0, 0);
    add(G.dome, cc, ...at(0, .24, -.03), R * 1.06, .08, R * 1.06, -.15, 0, 0);
    add(G.cyl, cb, ...at(0, .1, .0), R * 1.13, .08, R * 1.13, -.15, 0, 0);
    for (const s of [-1, 1]) add(G.sphere, cb, ...at(s * .21, -.04, -.02), .05, .12, .09);
  } else if (chapeu === 'boina') {
    add(G.sphere, cc, ...at(.04, .16, -.01), .25, .07, .23, -.2, 0, .18);
    add(G.low, cc, ...at(.06, .23, -.02), .015, .03, .015);
  } else if (chapeu === 'lenco') {
    add(G.cap, cc, ...at(0, .03, -.03), R * 1.09, R * 1.08, R * 1.09, -.62, 0, 0);
    add(G.sphere, cc, ...at(0, .02, -.22), .06, .05, .05);
    for (const s of [-1, 1]) add(G.sphere, cc, ...at(s * .05, -.06, -.23), .035, .09, .02, .3, 0, s * .35);
    for (let k = 0; k < 7; k++) add(G.low, cb, ...at(Math.sin(k * .9 - 2.7) * .23, .06 + Math.cos(k * .9) * .02, Math.cos(k * .9 - 2.7) * .23 - .02), .02, .02, .02);
  }

  const top = 2;
  const mesh = new T.Mesh(shade(mergeParts(parts), top), material);
  mesh.castShadow = mesh.receiveShadow = true;
  const g = new T.Group(); g.add(mesh); g.scale.setScalar(cfg.escala ?? 1);
  return g;
}

// Personagens fixos da história.
export const FIGURANTES = {
  lumi: {casaco: 0x2f9a77, barra: 0xf4f1ea, calca: 0xb8283a, meia: 0xb8283a, bota: 0x6b4026, pele: 0xf3cfae, cabelo: 0xc0612b, penteado: 'curto',
    chapeu: 'elfo', chapeuCor: 0x2f9a77, chapeuBarra: 0xb8283a, cachecol: [0xb8283a, 0xf4f1ea], luvas: 0xb8283a, orelhas: 'pontudas', escala: .98},
  estela: {casaco: 0xc98f3e, barra: 0xf1e3c2, saia: true, meia: 0x5b3a2a, bota: 0x5b3a2a, pele: 0xe8b996, cabelo: 0x6b3a1f, penteado: 'coque',
    chapeu: 'lenco', chapeuCor: 0xa83246, chapeuBarra: 0xf3d36b, avental: 0xf3ead6, luvas: 0xa83246, oculos: 0x7a5230, escala: .96},
  bento: {casaco: 0x4f77c4, barra: 0xe9edf2, calca: 0x3b3f4a, bota: 0x3b2a22, pele: 0xd9a582, cabelo: 0xb9bcc2, penteado: 'careca',
    chapeu: 'pele', chapeuCor: 0x5a4233, chapeuBarra: 0x8a6a52, barba: 0xd8dbe0, sobrancelha: 0xd8dbe0, luvas: 0x5a4233, cachecol: [0x2c4f8f, 0xe9edf2], escala: 1.04},
  clara: {casaco: 0xa565b8, barra: 0xf4eef6, saia: true, meia: 0x3a2f4a, bota: 0x3a2a3a, pele: 0xc99273, cabelo: 0x1f1512, penteado: 'tranca',
    chapeu: 'boina', chapeuCor: 0x6f3a85, bolsa: 0x8a5a36, cachecol: [0xf4eef6, 0x6f3a85], luvas: 0xf4eef6, laco: 0xf3d36b, escala: .95},
  mercador: {casaco: 0x2f7a62, barra: 0xf4f1ea, calca: 0x3b2a22, bota: 0x3b2a22, pele: 0xf0c8a0, cabelo: 0xe8e8e8, penteado: 'careca',
    chapeu: 'mago', chapeuCor: 0x9f3049, chapeuBarra: 0xf4f1ea, barba: 0xf4f4f2, sobrancelha: 0xe8e8e8, avental: 0x7a4a2e, luvas: 0x9f3049, escala: 1.02},
};

// Malha única com cores por vértice a partir de uma lista de peças.
function fundir(parts, top = 2, sombra = true) {
  const mesh = new T.Mesh(shade(mergeParts(parts), top), material);
  mesh.castShadow = sombra; mesh.receiveShadow = true;
  return mesh;
}
// Superfície de revolução com pregas (manto e túnica): o raio ondula conforme o ângulo.
function manto(parts, color, rows, folds = 9, depth = .025, n = 30) {
  const pos = [], idx = [];
  rows.forEach(([y, rx, rz, z = 0], i) => {
    for (let j = 0; j < n; j++) {
      const a = j / n * TAU, k = 1 + Math.sin(a * folds) * depth * (i / (rows.length - 1)) / Math.max(rx, .05);
      pos.push(Math.sin(a) * rx * k, y, Math.cos(a) * rz * k + z);
    }
  });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, b, a + n, b, b + n, a + n);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  parts.push({geometry: g, matrix: new T.Matrix4(), color: col(color)});
}

// Presépio da peça: Maria, José e a manjedoura com o Menino Jesus.
export function criarPresepio(tipo) {
  const {parts, add, along, hoop, tube} = kit();
  const PELE = 0xe8bb98, OURO = 0xf1c75c;
  const g = new T.Group();
  if (tipo === 'manjedoura') {
    const MAD = 0x8a5a36, MAD2 = 0x6e4529;
    for (const s of [-1, 1]) {   // pés em X
      along('cyl', MAD2, [s * .36, 0, -.2], [s * .32, .56, .17], .03); along('cyl', MAD2, [s * .36, 0, .2], [s * .32, .56, -.17], .03);
    }
    const cocho = [[.36, .3, .12], [.5, .4, .2], [.62, .44, .23]];
    for (const [y, w, d] of cocho) add(G.box, MAD, 0, y, 0, w * 2, .05, d * 2);
    for (const s of [-1, 1]) { const b = new T.Matrix4().compose(new T.Vector3(0, .5, s * .19), new T.Quaternion().setFromEuler(new T.Euler(s * .35, 0, 0)), new T.Vector3(.86, .26, .035)); parts.push({geometry: G.box, matrix: b, color: col(MAD)}); }
    for (const s of [-1, 1]) add(G.box, MAD2, s * .42, .5, 0, .04, .28, .42);
    // palha
    let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    add(G.sphere, 0xd9b14e, 0, .6, 0, .4, .07, .2);
    for (let i = 0; i < 26; i++) {
      const x = (rnd() - .5) * .78, z = (rnd() - .5) * .38, a = rnd() * TAU;
      along('cyl', i % 3 ? 0xe4c05a : 0xc99a3a, [x, .6, z], [x + Math.cos(a) * .12, .66 + rnd() * .05, z + Math.sin(a) * .08], .006);
    }
    // Menino Jesus enrolado em panos, com auréola
    add(G.sphere, 0xf6f1e4, -.04, .7, 0, .2, .085, .1);
    for (const x of [-.12, .02]) hoop(0xe2d6bc, [x, .7, 0], [1, 0, 0], .095, .25, G.trim);
    add(G.sphere, PELE, .19, .73, 0, .075, .075, .072);
    add(G.cap, 0x7a4a2a, .19, .74, -.01, .078, .07, .076, 0, 0, -1.3);
    for (const z of [-.028, .028]) add(G.low, 0x3a2418, .24, .745, z, .006, .01, .012);
    hoop(OURO, [.24, .76, 0], [1, 0, 0], .12, .15, G.thin);
    g.add(fundir(parts, 1));
    return g;
  }
  const jose = tipo === 'jose';
  const tunica = jose ? 0x8a5a3a : 0xf2ead8, capa = jose ? 0x5f6f3a : 0x3f6fc4, veu = jose ? 0x6b4a33 : 0x3f6fc4;
  // túnica e manto com pregas
  manto(parts, tunica, [[0, .34, .3], [.3, .29, .25], [.6, .23, .2], [.85, .2, .17], [1.0, .2, .16], [1.08, .12, .1], [1.1, .05, .05]], 10, .02);
  manto(parts, capa, [[.04, .38, .34, -.04], [.35, .33, .29, -.03], [.7, .27, .23, -.02], [.95, .25, .2, -.01], [1.06, .22, .18], [1.12, .12, .1]].map(([y, rx, rz, z = 0]) => [y, rx, rz * .92, z - .03]), 8, .03);
  hoop(jose ? 0x4a3520 : OURO, [0, .72, 0], [0, 1, 0], .19, .3, G.trim);   // cinto
  // braços e mãos (Maria em oração; José segura o cajado)
  for (const s of [-1, 1]) {
    const mao = jose && s > 0 ? [.3, .78, .2] : [s * .035, .86, .24];
    along('cyl', capa, [s * .2, 1.02, 0], [mao[0] * .7 + s * .05, mao[1] + .04, mao[2] * .7], .07, .06);
    add(G.sphere, PELE, ...mao, .05, .065, .045, 0, 0, s * .2);
  }
  // cabeça, cabelo, véu
  const H = [0, 1.27, 0];
  add(G.cyl, PELE, 0, 1.12, 0, .055, .08, .055);
  add(G.sphere, PELE, ...H, .15, .16, .15);
  for (const s of [-1, 1]) {
    tube(0x2a1d16, [[H[0] + s * .03, H[1] + .015, .135], [H[0] + s * .06, H[1] + .005, .14], [H[0] + s * .09, H[1] + .015, .125]], .007, 4);   // olhos fechados, serenos
    tube(jose ? 0x4a3020 : 0x4a2a1a, [[s * .03, H[1] + .055, .14], [s * .065, H[1] + .065, .138], [s * .1, H[1] + .055, .125]], .007, 4);
    add(G.low, 0xf0a0a0, s * .085, H[1] - .04, .12, .03, .018, .01);
  }
  add(G.low, 0xd89a80, 0, H[1] - .01, .155, .018, .022, .02);
  tube(0x9a4848, [[-.03, H[1] - .07, .135], [0, H[1] - .08, .145], [.03, H[1] - .07, .135]], .007, 4);
  if (jose) {
    add(G.cap, 0x4a3020, H[0], H[1] + .01, H[2] - .01, .158, .165, .158, -.5, 0, 0);
    manto(parts, 0x4a3020, [[H[1] - .2, .02, .02, .1], [H[1] - .16, .1, .07, .1], [H[1] - .1, .135, .1, .08], [H[1] - .04, .145, .11, .05]], 7, .012, 20);
    add(G.sphere, 0x4a3020, 0, H[1] - .15, .1, .08, .07, .06);
    add(G.cap, veu, H[0], H[1] + .03, H[2] - .02, .175, .18, .175, -.3, 0, 0);
    hoop(0xb8a27a, [0, H[1] + .07, 0], [0, 1, -.25], .165, .3, G.trim);
    // cajado de pastor com a curva em cima
    tube(0x7a5434, [[.3, .02, .2], [.3, .8, .2], [.3, 1.5, .2], [.31, 1.62, .2], [.24, 1.7, .2], [.18, 1.64, .2]], .022, 6);
  } else {
    add(G.cap, 0x5a3a24, H[0], H[1] + .005, H[2] - .005, .155, .165, .155, -.45, 0, 0);
    // véu azul que desce pelas costas
    manto(parts, veu, [[H[1] + .2, .02, .02, -.02], [H[1] + .17, .14, .14, -.03], [H[1] + .08, .19, .18, -.05], [H[1] - .08, .2, .17, -.08], [H[1] - .25, .22, .16, -.12], [H[1] - .45, .25, .14, -.15]]
      .map(([y, rx, rz, z]) => [y, rx, rz, z]), 7, .015, 28);
    hoop(0xf4efe0, [0, H[1] + .06, .02], [0, .9, .5], .16, .2, G.trim);
  }
  hoop(OURO, [0, H[1] + .06, -.16], [0, 0, 1], .2, .15, G.thin);   // auréola
  g.add(fundir(parts, 1.5));
  return g;
}

// Rena do trenó: corpo, pescoço, cabeça com focinho, chifres galhados, patas, rabinho branco e arreio com sinos.
export function criarRena(nariz = 0x2a1a14) {
  const {parts, add, along, hoop, tube} = kit();
  const PELO = 0x8a5a36, CLARO = 0xd8b48a, ESC = 0x4a3020, CHIFRE = 0xd9c49a;
  add(G.sphere, PELO, 0, .62, 0, .22, .22, .46);
  add(G.sphere, CLARO, 0, .55, .05, .17, .15, .38);
  add(G.sphere, CLARO, 0, .66, -.43, .07, .07, .05);
  along('cyl', PELO, [0, .72, .32], [0, 1.0, .5], .11, .085);
  add(G.sphere, PELO, 0, 1.06, .56, .1, .1, .13);
  add(G.sphere, CLARO, 0, 1.01, .7, .07, .065, .1);
  add(G.sphere, nariz, 0, 1.02, .8, .04, .036, .036);
  for (const s of [-1, 1]) {
    add(G.low, 0x120c0a, s * .065, 1.1, .64, .02, .024, .015);
    add(G.sphere, PELO, s * .1, 1.13, .5, .035, .07, .02, 0, 0, s * 1.1);
    const base = [s * .045, 1.15, .52];
    tube(CHIFRE, [base, [s * .12, 1.32, .47], [s * .2, 1.45, .4], [s * .24, 1.55, .32]], .018, 5);
    tube(CHIFRE, [[s * .12, 1.32, .47], [s * .18, 1.4, .6]], .013, 4);
    tube(CHIFRE, [[s * .2, 1.45, .4], [s * .3, 1.5, .48]], .012, 4);
    for (const z of [-.3, .3]) {
      along('cyl', PELO, [s * .12, .5, z], [s * .12, .12, z + .02], .055, .04);
      add(G.cyl, ESC, s * .12, .06, z + .03, .045, .08, .05);
    }
  }
  // arreio vermelho com sininhos dourados
  hoop(0xb3243a, [0, .82, .42], [0, .5, 1], .12, .35, G.trim);
  for (let i = 0; i < 5; i++) { const a = (i / 4 - .5) * 2.2; add(G.sphere, 0xf1c75c, Math.sin(a) * .12, .78 - Math.cos(a) * .05, .45 + Math.cos(a) * .06, .028, .028, .028); }
  hoop(0xb3243a, [0, .62, .05], [0, 0, 1], .225, .3, G.trim);
  const g = new T.Group(); g.add(fundir(parts, 1.5, true));
  return g;
}

// Trenó do Papai Noel: casco curvado vermelho com friso dourado, esquis com ponta enrolada, saco de presentes e o Papai Noel.
export function criarTreno() {
  const {parts, add, along, tube} = kit();
  const VERM = 0xb3243a, OURO = 0xf1c75c;
  // esquis com a ponta enrolada para a frente
  for (const s of [-1, 1]) {
    tube(OURO, [[s * .5, .12, -1.0], [s * .5, .02, -.6], [s * .5, .02, .7], [s * .5, .12, 1.05], [s * .5, .38, 1.2], [s * .5, .5, 1.05], [s * .5, .42, .92]], .04, 6);
    for (const z of [-.6, .1, .7]) along('cyl', OURO, [s * .5, .04, z], [s * .45, .32, z], .025);
  }
  // casco
  add(G.box, VERM, 0, .52, -.1, 1.08, .42, 1.55);
  add(G.box, VERM, 0, .82, -.75, 1.08, .65, .3);
  const frente = new T.Matrix4().compose(new T.Vector3(0, .58, .68), new T.Quaternion().setFromEuler(new T.Euler(-.5, 0, 0)), new T.Vector3(1.08, .5, .14));
  parts.push({geometry: G.box, matrix: frente, color: col(VERM)});
  for (const s of [-1, 1]) {
    tube(OURO, [[s * .55, .75, -.9], [s * .55, .74, -.3], [s * .55, .72, .3], [s * .55, .8, .72]], .03, 5);
    tube(OURO, [[s * .55, .4, -.85], [s * .56, .48, -.2], [s * .58, .55, .2], [s * .56, .5, .5], [s * .54, .42, .2]], .022, 5);   // arabesco
  }
  add(G.box, 0x6e1525, 0, .78, -.1, 1.0, .08, 1.0);   // assento
  add(G.box, 0x6e1525, 0, 1.0, -.62, 1.0, .5, .1);
  // saco de presentes
  add(G.sphere, 0x6b8f3a, -.12, 1.05, -.55, .32, .34, .28);
  add(G.cyl, 0x4f6c2a, -.12, 1.38, -.55, .08, .1, .08);
  for (const [x, y, c] of [[-.25, 1.36, 0xd0303f], [.0, 1.4, 0x3e5fb0], [-.1, 1.44, 0xf1c75c]]) add(G.box, c, x, y, -.6, .16, .16, .16, .3, x * 3, .2);
  const g = new T.Group(); g.add(fundir(parts, 1.5));
  const noel = criarFigurante({casaco: 0xc8223a, barra: 0xf4f1ea, calca: 0xc8223a, bota: 0x1b1b1e, pele: 0xf0c8a0, cabelo: 0xf4f4f2, penteado: 'careca',
    chapeu: 'mago', chapeuCor: 0xc8223a, chapeuBarra: 0xf4f1ea, barba: 0xf8f8f6, sobrancelha: 0xf4f4f2, luvas: 0x1b1b1e, cinto: 0x1b1b1e, oculos: 0xd9b45a, escala: 1.15});
  noel.position.set(0, -.02, -.12); g.add(noel);
  return g;
}

// Saco de presentes roubado: tecido de juta com remendo, boca amarrada com corda e presentes aparecendo.
export function criarSaco() {
  const {parts, add, hoop, tube} = kit();
  const JUTA = 0x9a7448;
  manto(parts, JUTA, [[-.42, .02, .02], [-.38, .3, .28], [-.2, .42, .38], [.05, .42, .38], [.28, .32, .3], [.4, .16, .15], [.44, .1, .1], [.5, .14, .14], [.56, .17, .16]], 6, .035, 24);
  hoop(0xd8c49a, [0, .45, 0], [0, 1, 0], .11, .6, G.trim);
  tube(0xd8c49a, [[.1, .45, .05], [.2, .35, .15], [.22, .2, .22]], .015, 5);
  add(G.box, 0x7d5a35, .2, .05, .33, .18, .16, .03, 0, -.5, .2);
  for (const [x, z, c] of [[-.05, .05, 0xd0303f], [.06, -.06, 0x3e5fb0]]) add(G.box, c, x, .6, z, .13, .13, .13, .3, x * 9, .3);
  const g = new T.Group(); g.add(fundir(parts, .6));
  return g;
}
