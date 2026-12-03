// Mundo aberto em volta da Vila do Limão: terreno com relevo, cinco regiões, estradas, florestas,
// construções, nós de coleta, baús e altares de viagem.
// A vila original (|x|,|z| ≤ 52) continua plana e intacta; tudo o que é novo fica em volta dela.
// `altura(x, z)` é a altura do chão onde se pisa: o jogo inteiro usa essa função (jogador, Krampus, magia).
import * as T from './vendor/three-0.160.0.min.js';
import {randomStream} from './winter-world.js?v=20261203r';
import {mergeParts} from './geometry.js';

const TAU = Math.PI * 2;
export const LIMITE = 148;          // até onde dá para andar
export const VILA = 52;             // meia-largura da vila plana
export const GELO = -.45;           // altura da superfície do lago congelado
const TAM = 172;                    // meia-largura da malha do terreno
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ ruído determinístico
function hash(i, j) { let h = Math.imul(i * 374761393 + j * 668265263 | 0, 1274126177); h = (h ^ (h >>> 13)) >>> 0; return (h % 10007) / 10007; }
export function ruido(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ------------------------------------------------------------------ geografia
export const LAGO = {x: 110, z: -4, rx: 32, rz: 25};
export const COVIL = {x: -122, z: -122, r: 22};
export const FAROIS = [{id: 'f1', x: -92, z: 72}, {id: 'f2', x: -140, z: 4}, {id: 'f3', x: -104, z: -82}];
export const LUGARES = {
  largo: {x: 0, z: 66, nome: 'Largo do Viajante', regiao: 'vila'},
  cabana: {x: 16, z: -98, nome: 'Cabana do Lenhador', regiao: 'bosque'},
  ancestral: {x: 62, z: -124, nome: 'Árvore Ancestral', regiao: 'bosque'},
  clareira: {x: -50, z: -116, nome: 'Clareira do Uivo', regiao: 'bosque'},
  pescadores: {x: 70, z: 8, nome: 'Vila dos Pescadores', regiao: 'lago'},
  toca: {x: 138, z: -38, nome: 'Toca do Yeti', regiao: 'lago'},
  acampamento: {x: -6, z: 100, nome: 'Acampamento dos Pastores', regiao: 'campos'},
  moinho: {x: 46, z: 118, nome: 'Moinho dos Campos', regiao: 'campos'},
  gruta: {x: -44, z: 124, nome: 'Gruta de Belém', regiao: 'campos'},
  observatorio: {x: -124, z: 34, nome: 'Observatório do Pico', regiao: 'montes'},
  mina: {x: -96, z: -36, nome: 'Mina de Cristal', regiao: 'montes'},
  circo: {x: -126, z: -56, nome: 'Circo de Pedra', regiao: 'montes'},
  covil: {x: COVIL.x, z: COVIL.z, nome: 'Covil do Krampus', regiao: 'covil'},
};
export const CURRAL = {x: 16, z: 104, w: 12, d: 9};
export const ALTARES = [
  {id: 'vila', x: 0, z: 70, nome: 'Largo do Viajante'},
  {id: 'bosque', x: -3, z: -84, nome: 'Bosque dos Pinheiros'},
  {id: 'campos', x: -18, z: 90, nome: 'Campos de Belém'},
  {id: 'lago', x: 60, z: -7, nome: 'Lago Espelhado'},
  {id: 'montes', x: -74, z: 16, nome: 'Montes Gelados'},
  {id: 'covil', x: -94, z: -96, nome: 'Portões do Covil'},
];
export const REGIOES = {
  vila: {id: 'vila', nome: 'Vila do Limão', nivel: [1, 3], cor: '#f4d27a', icone: '🏘'},
  bosque: {id: 'bosque', nome: 'Bosque dos Pinheiros Sussurrantes', nivel: [2, 7], cor: '#64c29a', icone: '🌲'},
  campos: {id: 'campos', nome: 'Campos de Belém', nivel: [3, 7], cor: '#f0cd7c', icone: '🐑'},
  lago: {id: 'lago', nome: 'Lago Espelhado', nivel: [6, 11], cor: '#80cdf2', icone: '🎣'},
  montes: {id: 'montes', nome: 'Montes Gelados', nivel: [9, 15], cor: '#b8c4d6', icone: '⛰'},
  covil: {id: 'covil', nome: 'Covil do Krampus', nivel: [18, 20], cor: '#c27cff', icone: '💀'},
};
export const ESTRADAS = [
  [[0, -50], [0, -72], [6, -86], [16, -98]],
  [[6, -86], [-18, -104], [-50, -116]],
  [[16, -98], [38, -110], [62, -124]],
  [[50, 0], [62, 2], [70, 6], [80, -2]],
  [[70, 6], [84, 24], [110, 30], [134, 16], [143, -12], [138, -38]],
  [[0, 50], [0, 66], [-3, 82], [-6, 100]],
  [[-6, 100], [-24, 112], [-44, 124]],
  [[0, 66], [20, 86], [38, 104], [46, 118]],
  [[-6, 100], [10, 104]],
  [[-50, 0], [-74, 10], [-96, 22], [-112, 30], [-124, 34]],
  [[-74, 10], [-86, -14], [-96, -36]],
  [[-96, -36], [-112, -46], [-126, -56]],
  [[-96, -36], [-100, -62], [-97, -90], [-104, -104]],
];
// áreas niveladas para as construções (h: altura forçada; sem h, usa a altura natural do centro)
const PADS = [
  {x: 0, z: 66, r: 16, b: 8, h: 0},
  {x: 16, z: -98, r: 10, b: 8}, {x: 62, z: -124, r: 12, b: 10}, {x: -50, z: -116, r: 15, b: 8},
  {x: 70, z: 8, r: 10, b: 7}, {x: 138, z: -38, r: 8, b: 6},
  {x: -6, z: 100, r: 9, b: 6}, {x: 16, z: 104, r: 9, b: 6}, {x: 46, z: 118, r: 7, b: 6}, {x: -44, z: 124, r: 10, b: 8},
  {x: -124, z: 34, r: 9, b: 7}, {x: -96, z: -36, r: 9, b: 6}, {x: -126, z: -56, r: 16, b: 8},
  {x: COVIL.x, z: COVIL.z, r: 30, b: 8},
  ...ALTARES.filter(a => a.id !== 'vila').map(a => ({x: a.x, z: a.z, r: 4, b: 5})),
  ...FAROIS.map(f => ({x: f.x, z: f.z, r: 3, b: 4})),
];

function hBase(x, z) {
  const r = Math.max(Math.abs(x), Math.abs(z));
  if (r <= VILA) return 0;
  const k = sstep(VILA, VILA + 14, r), d = Math.hypot(x, z) || 1, cx = x / d, cz = z / d;
  const wO = Math.max(0, -cx) ** 2, wL = Math.max(0, cx) ** 2, wN = Math.max(0, -cz) ** 2, wS = Math.max(0, cz) ** 2;
  let h = 1.1 + 2.6 * (ruido(x * .045 + 7, z * .045 + 3) - .5) + 1.3 * (ruido(x * .12, z * .12) - .5);
  h *= wS * .55 + wN + wL * .8 + wO * 1.2;
  const serra = sstep(58, 150, -x);
  h += wO * serra * (12 + 6 * ruido(x * .03, z * .03) + 3.5 * Math.abs(Math.sin(z * .07 + x * .02)));
  h += 11 * Math.exp(-((x + 124) ** 2 + (z - 34) ** 2) / 512);
  for (const f of FAROIS) h += 5 * Math.exp(-((x - f.x) ** 2 + (z - f.z) ** 2) / 162);
  h += wN * sstep(60, 150, -z) * 3;
  const e = r - 138; if (e > 0) h += Math.min(14, e * .5 + e * e * .03);
  return h * k;
}
for (const p of PADS) if (p.h === undefined) p.h = hBase(p.x, p.z);
const lagoE = (x, z) => ((x - LAGO.x) / LAGO.rx) ** 2 + ((z - LAGO.z) / LAGO.rz) ** 2;
export const noLago = (x, z) => lagoE(x, z) < 1;

/** Altura do chão em que se pisa. */
export function altura(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) <= VILA) return 0;
  let h = hBase(x, z);
  for (const p of PADS) {
    const dx = x - p.x, dz = z - p.z, lim = p.r + p.b;
    if (dx * dx + dz * dz < lim * lim) { const w = 1 - sstep(p.r, lim, Math.sqrt(dx * dx + dz * dz)); h += (p.h - h) * w; }
  }
  const e = lagoE(x, z);
  if (e < 1.5) { const t = sstep(1, 1.5, e); h = GELO + (Math.max(h, GELO + .25) - GELO) * t; }
  return h;
}

export function regiaoEm(x, z) {
  if (Math.hypot(x - COVIL.x, z - COVIL.z) < 36) return REGIOES.covil;
  if (Math.max(Math.abs(x), Math.abs(z)) <= VILA || Math.hypot(x - LUGARES.largo.x, z - LUGARES.largo.z) < 17) return REGIOES.vila;
  if (Math.abs(x) >= Math.abs(z)) return x > 0 ? REGIOES.lago : REGIOES.montes;
  return z < 0 ? REGIOES.bosque : REGIOES.campos;
}
/** Nível típico dos inimigos num ponto (cresce do limite da vila até a borda do mapa). */
export function nivelEm(x, z) {
  const reg = regiaoEm(x, z), [a, b] = reg.nivel;
  if (reg.id === 'vila' || reg.id === 'covil') return reg.id === 'covil' ? 19 : 2;
  const t = Math.min(1, Math.max(0, (Math.max(Math.abs(x), Math.abs(z)) - VILA - 4) / (LIMITE - VILA - 10)));
  return Math.round(a + (b - a) * Math.pow(t, 1.4));
}
// Clima de cada região (neblina e cor), misturado suavemente pela posição.
const AMBIENTE = {
  vila: {d: 0, cor: new T.Color(0x879eaf)}, bosque: {d: .006, cor: new T.Color(0x6f8f93)}, campos: {d: -.002, cor: new T.Color(0xa7a9a6)},
  lago: {d: -.003, cor: new T.Color(0x9cc0d4)}, montes: {d: .004, cor: new T.Color(0xc2ccd6)}, covil: {d: .012, cor: new T.Color(0x4b3a5c)},
};
const ambTmp = {d: 0, cor: new T.Color(), k: 0};
export function ambienteEm(x, z) {
  const r = Math.max(Math.abs(x), Math.abs(z)), fora = sstep(VILA - 2, VILA + 18, r);
  const reg = regiaoEm(x, z), a = AMBIENTE[reg.id];
  const cov = 1 - sstep(26, 44, Math.hypot(x - COVIL.x, z - COVIL.z));
  ambTmp.cor.copy(AMBIENTE.vila.cor).lerp(a.cor, fora * .8);
  if (cov > 0) ambTmp.cor.lerp(AMBIENTE.covil.cor, cov);
  ambTmp.d = a.d * fora + (AMBIENTE.covil.d - a.d * fora) * cov;
  ambTmp.k = Math.max(fora, cov);
  return ambTmp;
}
function distSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, l = vx * vx + vz * vz, t = l ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l)) : 0;
  return Math.hypot(px - ax - vx * t, pz - az - vz * t);
}
export function distEstrada(x, z) {
  let m = 1e9;
  for (const e of ESTRADAS) for (let i = 0; i < e.length - 1; i++) m = Math.min(m, distSeg(x, z, e[i][0], e[i][1], e[i + 1][0], e[i + 1][1]));
  return m;
}

// cor do chão de cada ponto (terreno 3D e mapa)
const C = {neve: new T.Color(0xdbe6ee), sombra: new T.Color(0xa9bdcc), rocha: new T.Color(0x77818f), rochaClara: new T.Color(0x9aa5b2),
  capim: new T.Color(0xb7a986), estrada: new T.Color(0x9b8f83), bosque: new T.Color(0xb3c8d0), covil: new T.Color(0x4e4459), covilBrasa: new T.Color(0x6b3e55),
  margem: new T.Color(0xcde6f2), fundo: new T.Color(0x587a8f)};
const corTmp = new T.Color();
function corChao(x, z, h, declive, out) {
  const reg = regiaoEm(x, z).id, n = ruido(x * .09, z * .09), n2 = ruido(x * .37 + 11, z * .37 - 5);
  out.copy(C.neve).lerp(C.sombra, .25 * n + .12 * n2);
  if (reg === 'bosque') out.lerp(C.bosque, .45 + .2 * n);
  if (reg === 'campos' && n2 > .58) out.lerp(C.capim, Math.min(.75, (n2 - .58) * 3));
  const e = lagoE(x, z); if (e < 1.6 && e >= 1) out.lerp(C.margem, 1 - sstep(1, 1.6, e));
  if (e < 1) out.copy(C.fundo);
  if (declive > .42) out.lerp(n > .5 ? C.rocha : C.rochaClara, Math.min(1, (declive - .42) * 2.4));
  const dc = Math.hypot(x - COVIL.x, z - COVIL.z);
  if (dc < 40) out.lerp(dc < 22 ? C.covilBrasa : C.covil, (1 - sstep(24, 40, dc)) * .85);
  const de = distEstrada(x, z);
  if (de < 3.4 && Math.max(Math.abs(x), Math.abs(z)) > VILA - 4) out.lerp(C.estrada, (1 - sstep(1.6, 3.4, de)) * (.75 + .15 * n2));
  return out;
}

// ------------------------------------------------------------------ geometrias reutilizáveis
function geoPinheiro(estilo) {   // pinheiro baixo-poli com neve nas pontas (altura 1)
  const rnd = randomStream(911 + estilo * 131), pos = [], cor = [], cA = new T.Color(), cB = new T.Color(), cT = new T.Color();
  const push = (p, c) => { pos.push(...p); cor.push(c.r, c.g, c.b); };
  const tri = (a, b, c, ca, cb, cc) => { push(a, ca); push(b, cb); push(c, cc); };
  const tronco = new T.Color(0x6e4a34), troncoEsc = new T.Color(0x4a3122);
  for (let i = 0; i < 6; i++) {   // tronco
    const a = i / 6 * TAU, b = (i + 1) / 6 * TAU, r0 = .055, r1 = .04;
    const p0 = [Math.cos(a) * r0, 0, Math.sin(a) * r0], p1 = [Math.cos(b) * r0, 0, Math.sin(b) * r0], q0 = [Math.cos(a) * r1, .36, Math.sin(a) * r1], q1 = [Math.cos(b) * r1, .36, Math.sin(b) * r1];
    tri(p0, q0, p1, troncoEsc, tronco, troncoEsc); tri(p1, q0, q1, troncoEsc, tronco, tronco);
  }
  const camadas = 4 + estilo % 2, n = 9;
  for (let l = 0; l < camadas; l++) {
    const base = .31 + l * (.6 / camadas), raio = .38 * (1 - l / (camadas + .7)), topo = base + .3 - l * .015, rot = l * .7 + estilo;
    const anel = [];
    for (let i = 0; i < n; i++) { const a = rot + i * TAU / n, rr = raio * (.84 + rnd() * .3); anel.push([Math.cos(a) * rr, base + (rnd() - .5) * .04, Math.sin(a) * rr]); }
    const pico = [(rnd() - .5) * .02, topo, (rnd() - .5) * .02];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, k = .82 + rnd() * .22;
      cA.setHex(0x2b675d).multiplyScalar(k); cB.setHex(0x3c7c6d).multiplyScalar(k); cT.setHex(i % 3 ? 0xe9f3f6 : 0xd5e6ea);
      tri(pico, anel[j], anel[i], cT, cB, cA);
      cA.setHex(0x173f3a); tri([0, base - .05, 0], anel[i], anel[j], cA, cA, cA);
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.computeVertexNormals();
  return g;
}
function geoArvoreSeca(seed) {   // árvore sem folhas (perto do Covil)
  const rnd = randomStream(seed), parts = [], m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  const cil = new T.CylinderGeometry(.6, 1, 1, 6, 1);
  const galho = (a, b, r, cor) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), len = d.length();
    m.compose(A.clone().add(B).multiplyScalar(.5), q.setFromUnitVectors(up, d.normalize()), new T.Vector3(r, len, r));
    parts.push({geometry: cil, matrix: m.clone(), color: new T.Color(cor)});
  };
  galho([0, 0, 0], [0, .62, 0], .05, 0x3c2f36);
  for (let i = 0; i < 5; i++) {
    const a = rnd() * TAU, y = .3 + rnd() * .3, l = .18 + rnd() * .2, tip = [Math.cos(a) * l, y + .16 + rnd() * .12, Math.sin(a) * l];
    galho([0, y, 0], tip, .018, 0x463844);
    galho(tip, [tip[0] * 1.4 + (rnd() - .5) * .1, tip[1] + .12, tip[2] * 1.4], .01, 0x4e4250);
  }
  const g = mergeParts(parts); return g;
}
function geoRocha(seed, neve = true) {
  const g = new T.DodecahedronGeometry(1, 1).toNonIndexed(), p = g.attributes.position, rnd = randomStream(seed), cor = [], c = new T.Color();
  const desl = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3);
    if (!desl.has(key)) desl.set(key, .78 + rnd() * .38);
    const s = desl.get(key); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * .72, p.getZ(i) * s);
  }
  g.computeVertexNormals();
  const nrm = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    c.setHex(0x7c8796).multiplyScalar(.85 + .25 * ((i * 7) % 5) / 5);
    if (neve && nrm.getY(i) > .55) c.setHex(0xe8f1f6);
    cor.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(cor, 3));
  return g;
}
function geoTufo() {   // capim seco furando a neve
  const pos = [], cor = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU, b = a + .5, h = .35 + (i % 3) * .12, c = i % 2 ? [.72, .64, .45] : [.6, .55, .38];
    pos.push(Math.cos(a) * .08, 0, Math.sin(a) * .08, Math.cos(b) * .08, 0, Math.sin(b) * .08, Math.cos(a) * .2, h, Math.sin(a) * .2);
    cor.push(...c, ...c, .85, .8, .62);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------ construção do mundo
/**
 * c: {scene, mesh, shape, glow, obstacles, walls, anisotropy, mobile}
 * Tudo o que é estático vai para o grupo `estatico` (o jogo funde essas peças depois, por região).
 * O que muda (fogo, cristais, nós de coleta, baús, altares) fica em `vivo`, fora da fusão.
 */
export function criarMundo(c) {
  const {scene, glow, obstacles, walls, mobile} = c;
  const estatico = new T.Group(), vivo = new T.Group(); scene.add(estatico, vivo);
  const rnd = randomStream(4242);
  const mats = new Map();
  const mat = (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({color: hex, roughness: .86, ...o})); return mats.get(k); };
  const emis = (hex, i = 1.2) => mat(hex, {emissive: hex, emissiveIntensity: i, roughness: .4});
  const U = {box: new T.BoxGeometry(1, 1, 1), cil: new T.CylinderGeometry(1, 1, 1, 12, 1), cil6: new T.CylinderGeometry(1, 1, 1, 6, 1), cone: new T.ConeGeometry(1, 1, 10), cone4: new T.ConeGeometry(1, 1, 4),
    esf: new T.SphereGeometry(1, 12, 8), esfB: new T.SphereGeometry(1, 7, 5), oct: new T.OctahedronGeometry(1), dode: new T.DodecahedronGeometry(1, 0), toro: new T.TorusGeometry(1, .12, 6, 24), meia: new T.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI / 2)};
  function pe(g, geo, cor, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    const m = new T.Mesh(U[geo] || geo, typeof cor === 'number' ? mat(cor) : cor);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m;
  }
  const grupo = (x, z, ry = 0, pai = estatico, y = altura(x, z)) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; pai.add(g); return g; };
  // colisão: retângulos alinhados aos eixos (em coordenadas do mundo) e círculos
  const parede = (x, z, w, d, h = 3) => walls.push({x, z, w, d, height: h + altura(x, z)});
  const obst = (x, z, r) => obstacles.push({x, z, r});
  // retângulo local de um grupo girado em múltiplos de 90°
  function aMundo(g, lx, lz) {
    const c = Math.cos(g.rotation.y), sn = Math.sin(g.rotation.y);
    return [g.position.x + lx * c + lz * sn, g.position.z - lx * sn + lz * c];
  }
  function paredeLocal(g, lx, lz, w, d, h = 3) {
    const ang = Math.round(g.rotation.y / (Math.PI / 2)) & 3, cs = [1, 0, -1, 0][ang], sn = [0, 1, 0, -1][ang];
    const wx = g.position.x + lx * cs + lz * sn, wz = g.position.z - lx * sn + lz * cs;
    if (ang % 2) parede(wx, wz, d, w, h); else parede(wx, wz, w, d, h);
  }
  function placa(texto, w, h, fundo = '#163447', cor = '#ffe5a6', borda = '#efca81', fonte = 'Georgia') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.max(64, Math.round(512 * h / w));
    const q = cv.getContext('2d'); q.fillStyle = fundo; q.fillRect(0, 0, cv.width, cv.height);
    q.strokeStyle = borda; q.lineWidth = 8; q.strokeRect(5, 5, cv.width - 10, cv.height - 10);
    q.fillStyle = cor; let tam = Math.round(cv.height * .46); q.font = `bold ${tam}px ${fonte}`;
    while (q.measureText(texto).width > cv.width - 40 && tam > 12) { tam -= 2; q.font = `bold ${tam}px ${fonte}`; }
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(texto, 256, cv.height / 2 + 2);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: tx, toneMapped: false}));
    return m;
  }

  // ---------------------------------------------------------------- terreno
  const N = mobile ? 118 : 172, geoT = new T.PlaneGeometry(TAM * 2, TAM * 2, N, N);
  geoT.rotateX(-Math.PI / 2);
  const pos = geoT.attributes.position, cores = new Float32Array(pos.count * 3), col = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), r = Math.max(Math.abs(x), Math.abs(z));
    let h = altura(x, z);
    if (r < VILA - 1.5) h = -.08;
    if (noLago(x, z)) h = GELO - .7;
    pos.setY(i, h);
    const dec = Math.hypot(altura(x + 1, z) - altura(x - 1, z), altura(x, z + 1) - altura(x, z - 1)) / 2;
    corChao(x, z, h, dec, col).toArray(cores, i * 3);
  }
  geoT.setAttribute('color', new T.BufferAttribute(cores, 3)); geoT.computeVertexNormals();
  const grao = document.createElement('canvas'); grao.width = grao.height = 128;
  { const q = grao.getContext('2d'), img = q.createImageData(128, 128), rr = randomStream(77);
    for (let i = 0; i < 128 * 128; i++) { const v = 205 + rr() * 50; img.data.set([v, v, Math.min(255, v + 6), 255], i * 4); }
    q.putImageData(img, 0, 0); }
  const graoTx = new T.CanvasTexture(grao); graoTx.wrapS = graoTx.wrapT = T.RepeatWrapping; graoTx.repeat.set(110, 110); graoTx.colorSpace = T.SRGBColorSpace;
  const terreno = new T.Mesh(geoT, new T.MeshLambertMaterial({vertexColors: true, map: graoTx}));
  terreno.receiveShadow = true; scene.add(terreno);
  // lago congelado
  const gelo = new T.Group(); scene.add(gelo);
  {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const q = cv.getContext('2d'), rr = randomStream(31);
    const gr = q.createRadialGradient(256, 256, 40, 256, 256, 256); gr.addColorStop(0, '#6fb2d6'); gr.addColorStop(.75, '#9fd0e8'); gr.addColorStop(1, '#d8eef8');
    q.fillStyle = gr; q.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 70; i++) { q.strokeStyle = rr() < .5 ? '#ffffff70' : '#5f9ab955'; q.lineWidth = 1 + rr() * 2; q.beginPath(); let x = rr() * 512, y = rr() * 512; q.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rr() - .5) * 90; y += (rr() - .5) * 90; q.lineTo(x, y); } q.stroke(); }
    for (let i = 0; i < 40; i++) { q.fillStyle = '#f4fbff66'; q.beginPath(); q.ellipse(rr() * 512, rr() * 512, 10 + rr() * 40, 4 + rr() * 14, rr() * 3, 0, TAU); q.fill(); }
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
    const sup = new T.Mesh(new T.CircleGeometry(1, 72), new T.MeshStandardMaterial({map: tx, roughness: .12, metalness: .25, color: 0xdff3ff, emissive: 0x16384c, emissiveIntensity: .35}));
    sup.rotation.x = -Math.PI / 2; sup.scale.set(LAGO.rx, LAGO.rz, 1); sup.position.set(LAGO.x, GELO, LAGO.z); sup.receiveShadow = true; gelo.add(sup);
  }

  // ---------------------------------------------------------------- vegetação e rochas instanciadas (em blocos)
  const blocos = [];   // {mesh, x, z}
  const BLOCO = 50;
  function instanciar(geo, material, lista, sombra = true, max = 999) {
    const porBloco = new Map();
    for (const it of lista) { const k = Math.floor(it.x / BLOCO) + ':' + Math.floor(it.z / BLOCO); if (!porBloco.has(k)) porBloco.set(k, []); porBloco.get(k).push(it); }
    const o = new T.Object3D();
    for (const [k, itens] of porBloco) {
      const im = new T.InstancedMesh(geo, material, itens.length);
      itens.forEach((it, i) => { o.position.set(it.x, it.y, it.z); o.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0); o.scale.set(it.sx ?? it.s, it.sy ?? it.s, it.sz ?? it.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.castShadow = sombra; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im);
      const [bx, bz] = k.split(':').map(Number); blocos.push({mesh: im, x: (bx + .5) * BLOCO, z: (bz + .5) * BLOCO, max});
    }
  }
  // ocupação: evita árvores em cima de estradas, construções, lago e umas das outras
  const ocup = new Map(), cel = 3;
  const ocupKey = (x, z) => Math.floor(x / cel) + ',' + Math.floor(z / cel);
  function livreArvore(x, z, folga = 2.4) {
    const i = Math.floor(x / cel), j = Math.floor(z / cel);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of ocup.get((i + a) + ',' + (j + b)) || []) if ((p.x - x) ** 2 + (p.z - z) ** 2 < (folga + p.r) ** 2) return false;
    return true;
  }
  const marcar = (x, z, r = 0) => { const k = ocupKey(x, z); if (!ocup.has(k)) ocup.set(k, []); ocup.get(k).push({x, z, r}); };
  const reservas = [];   // círculos onde nada natural nasce
  const reservar = (x, z, r) => reservas.push({x, z, r});
  for (const p of PADS) reservar(p.x, p.z, p.r + 3);
  reservar(LUGARES.largo.x, LUGARES.largo.z, 20);
  function terrenoLivre(x, z, margemEstrada = 4.2) {
    if (Math.max(Math.abs(x), Math.abs(z)) < VILA + 3 || Math.max(Math.abs(x), Math.abs(z)) > LIMITE - 2) return false;
    if (lagoE(x, z) < 1.18) return false;
    for (const r of reservas) if ((r.x - x) ** 2 + (r.z - z) ** 2 < r.r * r.r) return false;
    return distEstrada(x, z) > margemEstrada;
  }
  // densidade por região: o Bosque é fechado; os Campos têm bosquezinhos; os Montes, pinheiros esparsos
  function densidade(x, z) {
    const reg = regiaoEm(x, z).id, n = ruido(x * .035 + 3, z * .035 - 9);
    if (reg === 'bosque') return .55 + .45 * n;
    if (reg === 'campos') return n > .62 ? .5 : .03;
    if (reg === 'lago') return lagoE(x, z) < 2.6 ? .22 : .32 * n;
    if (reg === 'montes') return .18 * n + (altura(x, z) > 16 ? -.1 : 0);
    if (reg === 'covil') return 0;
    return .05;
  }
  const geoPin = [geoPinheiro(0), geoPinheiro(1)], matPin = new T.MeshLambertMaterial({vertexColors: true, flatShading: true});
  const pinheiros = [[], []];
  const tent = mobile ? 2600 : 3400;
  for (let i = 0; i < tent; i++) {
    const x = (rnd() * 2 - 1) * (LIMITE + 14), z = (rnd() * 2 - 1) * (LIMITE + 14);
    const borda = Math.max(Math.abs(x), Math.abs(z)) > LIMITE - 2;
    if (!borda && (!terrenoLivre(x, z) || rnd() > densidade(x, z))) continue;
    if (borda && rnd() > .55) continue;
    if (!livreArvore(x, z)) continue;
    const s = (regiaoEm(x, z).id === 'montes' ? 5.6 : 6.2) + rnd() * 4, est = i % 2;
    pinheiros[est].push({x, y: altura(x, z) - .1, z, s, ry: rnd() * TAU});
    marcar(x, z, .4); if (!borda) obst(x, z, .6);
  }
  pinheiros.forEach((l, i) => instanciar(geoPin[i], matPin, l));
  // árvores secas perto do Covil
  const secas = [];
  for (let i = 0; i < 90; i++) {
    const a = rnd() * TAU, d = 31 + rnd() * 18, x = COVIL.x + Math.cos(a) * d, z = COVIL.z + Math.sin(a) * d;
    if (!terrenoLivre(x, z, 3.5) || !livreArvore(x, z, 3)) continue;
    secas.push({x, y: altura(x, z) - .1, z, s: 5 + rnd() * 3, ry: rnd() * TAU}); marcar(x, z, .4); obst(x, z, .45);
  }
  instanciar(geoArvoreSeca(5), new T.MeshLambertMaterial({vertexColors: true}), secas);
  // rochas
  const geoR = [geoRocha(1), geoRocha(3, false)], rochas = [[], []];
  for (let i = 0; i < 520; i++) {
    const x = (rnd() * 2 - 1) * LIMITE, z = (rnd() * 2 - 1) * LIMITE, reg = regiaoEm(x, z).id;
    const chance = reg === 'montes' ? .75 : reg === 'covil' ? .6 : reg === 'lago' ? .25 : .16;
    if (rnd() > chance || !terrenoLivre(x, z, 3.6) || !livreArvore(x, z, 2)) continue;
    const s = .5 + rnd() * (reg === 'montes' ? 2.4 : 1.3), v = reg === 'covil' ? 1 : 0;
    rochas[v].push({x, y: altura(x, z) - s * .25, z, s, sy: s * (.7 + rnd() * .5), ry: rnd() * TAU});
    marcar(x, z, s * .8); if (s > .8) obst(x, z, s * .85);
  }
  const matRocha = new T.MeshLambertMaterial({vertexColors: true, flatShading: true});
  rochas.forEach((l, i) => instanciar(geoR[i], matRocha, l, true, 90));
  // capim seco
  const tufos = [];
  for (let i = 0; i < (mobile ? 500 : 900); i++) {
    const x = (rnd() * 2 - 1) * LIMITE, z = (rnd() * 2 - 1) * LIMITE, reg = regiaoEm(x, z).id;
    if (!(reg === 'campos' || (reg === 'lago' && lagoE(x, z) > 1.25) || (reg === 'bosque' && rnd() < .3)) || !terrenoLivre(x, z, 2.2)) continue;
    tufos.push({x, y: altura(x, z) - .02, z, s: .8 + rnd() * .9, ry: rnd() * TAU});
  }
  instanciar(geoTufo(), new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}), tufos, false, 55);

  // ---------------------------------------------------------------- estradas: postes de luz e placas
  const vidroPoste = emis(0xffc977, 1.6);
  function posteEstrada(x, z) {
    const g = grupo(x, z);
    pe(g, 'cil6', 0x2b3442, 0, .12, 0, .22, .24, .22);
    pe(g, 'cil6', 0x2f3b4c, 0, 1.45, 0, .07, 2.7, .07);
    pe(g, 'box', 0x2b3442, .25, 2.75, 0, .55, .06, .06);
    pe(g, 'cil6', vidroPoste, .5, 2.48, 0, .13, .32, .13);
    pe(g, 'cone', 0x1e2733, .5, 2.73, 0, .2, .18, .2);
    pe(g, 'cone', 0xeef6fa, .5, 2.8, 0, .16, .08, .16);
    glow(g, .5, 2.48, 0, 0xffbf6b, 3.2); obst(x, z, .25);
  }
  for (const e of ESTRADAS) {
    let acum = 6;
    for (let i = 0; i < e.length - 1; i++) {
      const [ax, az] = e[i], [bx, bz] = e[i + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let d = acum; d < L; d += 26) {
        const x = ax + (bx - ax) * d / L + nx * 3.4 * ((Math.floor(d) % 2) ? 1 : -1), z = az + (bz - az) * d / L + nz * 3.4 * ((Math.floor(d) % 2) ? 1 : -1);
        if (Math.max(Math.abs(x), Math.abs(z)) > VILA + 3 && lagoE(x, z) > 1.1 && !PADS.some(p => Math.hypot(p.x - x, p.z - z) < p.r + 1.5)) posteEstrada(x, z);
        acum = d + 26 - L;
      }
      if (acum < 0) acum = 6;
    }
  }
  function placaDirecao(x, z, setas) {   // setas: [[texto, ângulo]]
    const g = grupo(x, z);
    pe(g, 'cil6', 0x6b4a33, 0, 1.4, 0, .09, 2.8, .09); obst(x, z, .2);
    setas.forEach(([txt, ang], i) => {
      const s = new T.Group(); s.position.y = 2.4 - i * .55; s.rotation.y = ang; g.add(s);
      const tab = pe(s, 'box', 0x8a5f3c, .95, 0, 0, 1.9, .42, .07);
      const p = placa(txt, 1.75, .36, '#6e4a2e', '#fff1d2', '#c89a5b'); p.position.set(.95, 0, .04); s.add(p);
      const p2 = p.clone(); p2.rotation.y = Math.PI; p2.position.z = -.04; s.add(p2);
      pe(s, 'cone4', 0x8a5f3c, 1.98, 0, 0, .21, .25, .04, 0, 0, -Math.PI / 2).rotation.y = Math.PI / 4;
      tab.castShadow = true;
    });
  }
  const angPara = (x, z, tx, tz) => Math.atan2(-(tz - z), tx - x);
  placaDirecao(4, -60, [['Cabana do Lenhador', angPara(4, -60, 16, -98)], ['Clareira do Uivo', angPara(4, -60, -50, -116)]]);
  placaDirecao(10, -81, [['Árvore Ancestral', angPara(10, -81, 62, -124)], ['Clareira do Uivo', angPara(10, -81, -50, -116)]]);
  placaDirecao(56, 6, [['Vila dos Pescadores', angPara(56, 6, 70, 8)], ['Toca do Yeti', angPara(56, 6, 138, -38)]]);
  placaDirecao(5, 80, [['Acampamento', angPara(5, 80, -6, 100)], ['Moinho', angPara(5, 80, 46, 118)]]);
  placaDirecao(-3, 106, [['Gruta de Belém', angPara(-3, 106, -44, 124)], ['Curral', angPara(-3, 106, 16, 104)]]);
  placaDirecao(-62, -3, [['Observatório', angPara(-62, -3, -124, 34)], ['Mina de Cristal', angPara(-62, -3, -96, -36)]]);
  placaDirecao(-84, -28, [['Circo de Pedra', angPara(-84, -28, -126, -56)], ['Covil do Krampus', angPara(-84, -28, -122, -122)]]);

  // ---------------------------------------------------------------- portais da vila
  function portal(x, z, ry, texto) {
    const g = grupo(x, z, ry);
    for (const s of [-1, 1]) {
      pe(g, 'cil', 0x6b4630, s * 4.2, 2.2, 0, .32, 4.4, .32); obst(x + Math.cos(ry) * s * 4.2, z - Math.sin(ry) * s * 4.2, .45);
      pe(g, 'cil', 0x8b6b4e, s * 4.2, 4.45, 0, .36, .12, .36);
      pe(g, 'esf', 0xf2f8fc, s * 4.2, 4.55, 0, .38, .16, .38);
      pe(g, 'cil', 0x2c6a4c, s * 4.2, 1.6, 0, .4, .5, .4);
    }
    pe(g, 'box', 0x5d3c28, 0, 4.15, 0, 9.4, .42, .42);
    pe(g, 'box', 0xf2f8fc, 0, 4.42, 0, 9.5, .14, .5);
    const p = placa(texto, 5.4, .8, '#7d1829', '#ffe9b8', '#f1cc83'); p.position.set(0, 3.45, .23); g.add(p);
    const p2 = placa('VILA DO LIMÃO', 5.4, .8, '#7d1829', '#ffe9b8', '#f1cc83'); p2.position.set(0, 3.45, -.23); p2.rotation.y = Math.PI; g.add(p2);
    for (let i = 0; i < 13; i++) {   // guirlanda com luzinhas
      const t = i / 12, lx = -4 + t * 8, ly = 3.95 - Math.sin(t * Math.PI) * .45;
      pe(g, 'esfB', 0x2e6b4a, lx, ly, .25, .2);
      const cor = [0xff575f, 0xffdd7b, 0x7aefc0, 0x7ccaff][i % 4]; pe(g, 'esfB', emis(cor, 1.4), lx, ly - .12, .38, .06); glow(g, lx, ly - .12, .42, cor, .55);
    }
    for (const s of [-1, 1]) { pe(g, 'box', 0x2b2a30, s * 3.6, 2.9, .35, .22, .32, .22); pe(g, 'box', vidroPoste, s * 3.6, 2.9, .36, .15, .22, .24); glow(g, s * 3.6, 2.9, .45, 0xffbe6a, 1.4); }
  }
  portal(0, -53, 0, 'BOSQUE DOS PINHEIROS');
  portal(0, 53, Math.PI, 'CAMPOS DE BELÉM');
  portal(53, 0, -Math.PI / 2, 'LAGO ESPELHADO');
  portal(-53, 0, Math.PI / 2, 'MONTES GELADOS');

  // ---------------------------------------------------------------- fogueiras (cozinhar e se aquecer)
  const fogueiras = [];
  const matFogo = [emis(0xff8a3a, 2.4), emis(0xffc35a, 2.6), emis(0xff5e3a, 2.2)];
  function fogueira(x, z, nome) {
    const g = grupo(x, z), fogo = grupo(x, z, 0, vivo);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; pe(g, 'dode', 0x6c7480, Math.cos(a) * .85, .12, Math.sin(a) * .85, .22, .16, .22); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; pe(g, 'cil6', 0x5a3a26, Math.cos(a) * .28, .22, Math.sin(a) * .28, .09, .9, .09, Math.cos(a) * .9, 0, Math.sin(a) * .9); }
    const chamas = [];
    for (let i = 0; i < 3; i++) { const m = new T.Mesh(U.cone, matFogo[i]); m.position.set((i - 1) * .14, .55, (i % 2) * .1); m.scale.set(.2, .7, .2); fogo.add(m); chamas.push(m); }
    const luz = glow(fogo, 0, .7, 0, 0xff9a4a, 4.5);
    obst(x, z, .9);
    fogueiras.push({x, z, chamas, luz, nome, y: g.position.y});
  }

  // ---------------------------------------------------------------- altares de luz (viagem rápida)
  const altares = [];
  const matAltarApagado = mat(0x5f7a8f, {emissive: 0x1c2c3a, emissiveIntensity: .4, roughness: .3}), matAltarAceso = emis(0xffe08a, 1.8);
  for (const a of ALTARES) {
    const g = grupo(a.x, a.z), v = grupo(a.x, a.z, 0, vivo);
    pe(g, 'cil', 0x8a96a5, 0, .15, 0, 1.6, .3, 1.6); pe(g, 'cil', 0x9eaab8, 0, .38, 0, 1.25, .18, 1.25);
    for (let i = 0; i < 4; i++) { const ang = i / 4 * TAU + Math.PI / 4; pe(g, 'box', 0x7d8a99, Math.cos(ang) * .9, 1.0, Math.sin(ang) * .9, .3, 1.3, .3, 0, -ang, 0); pe(g, 'cone4', 0xe8f1f6, Math.cos(ang) * .9, 1.75, Math.sin(ang) * .9, .25, .22, .25, 0, Math.PI / 4, 0); }
    pe(g, 'cil6', 0x6d7b8c, 0, 1.0, 0, .32, 1.2, .32);
    const anel = new T.Mesh(U.toro, matAltarApagado); anel.rotation.x = Math.PI / 2; anel.position.y = .5; anel.scale.setScalar(1.55); v.add(anel);
    const cristal = new T.Mesh(U.oct, matAltarApagado); cristal.position.y = 2.2; cristal.scale.set(.35, .55, .35); v.add(cristal);
    const luz = glow(v, 0, 2.2, 0, 0xffe08a, 3.4); luz.visible = false;
    const feixe = new T.Mesh(new T.CylinderGeometry(.05, .3, 24, 8, 1, true), new T.MeshBasicMaterial({color: 0xffe9a8, transparent: true, opacity: .2, depthWrite: false, blending: T.AdditiveBlending}));
    feixe.position.y = 13; feixe.visible = false; v.add(feixe);
    obst(a.x, a.z, 1.7);
    altares.push({...a, cristal, anel, luz, feixe, aceso: false, y: g.position.y,
      acender(on) { this.aceso = on; cristal.material = anel.material = on ? matAltarAceso : matAltarApagado; luz.visible = feixe.visible = on; }});
  }

  // ---------------------------------------------------------------- Largo do Viajante (oficina, cozinha, carroça, mural)
  const pontos = [];   // lugares de interação fixos
  {
    const L = LUGARES.largo;
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const q = cv.getContext('2d'), rr = randomStream(64);
    q.fillStyle = '#9aa6b2'; q.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 150 + rr() * 50; q.fillStyle = `rgb(${v},${v + 6},${v + 14})`; q.fillRect(x * 16 + (y % 2) * 8 + 1, y * 16 + 1, 14, 14); }
    const ctx = new T.CanvasTexture(cv); ctx.wrapS = ctx.wrapT = T.RepeatWrapping; ctx.repeat.set(5, 5); ctx.colorSpace = T.SRGBColorSpace;
    const chao = new T.Mesh(new T.CircleGeometry(15.5, 48), new T.MeshLambertMaterial({map: ctx}));
    chao.rotation.x = -Math.PI / 2; chao.position.set(L.x, .02, L.z); chao.receiveShadow = true; scene.add(chao);
    const anelLuz = grupo(L.x, L.z);
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU, x = Math.cos(a) * 15, z = Math.sin(a) * 15;
      if (Math.abs(x) < 4) continue;
      pe(anelLuz, 'cil6', 0x2f3b4c, x, .8, z, .06, 1.6, .06); pe(anelLuz, 'box', vidroPoste, x, 1.7, z, .2, .26, .2); glow(anelLuz, x, 1.7, z, 0xffc777, 1.7);
      obst(L.x + x, L.z + z, .2);
    }
    // oficina: bancada coberta com bigorna e ferramentas
    const of = grupo(-10, 60, Math.PI / 2);
    pe(of, 'box', 0x7a5236, 0, .9, 0, 3.2, .16, 1.2);
    for (const s of [-1, 1]) for (const t of [-1, 1]) pe(of, 'box', 0x5a3a26, s * 1.45, .45, t * .48, .14, .9, .14);
    pe(of, 'box', 0x3a3f48, -.8, 1.15, 0, .7, .28, .36); pe(of, 'box', 0x4b525c, -.8, 1.33, 0, .95, .1, .3);
    pe(of, 'cil6', 0x8a5f3c, .6, 1.05, .1, .05, .5, .05, 0, 0, 1.2); pe(of, 'box', 0x7a8592, .82, 1.18, .1, .2, .1, .14);
    for (const s of [-1, 1]) pe(of, 'cil6', 0x5a3a26, s * 1.7, 1.6, -.7, .09, 3.2, .09);
    pe(of, 'box', 0x8b3a3a, 0, 3.3, -.15, 4, .12, 2.2, -.25); pe(of, 'box', 0xf2f8fc, 0, 3.42, -.15, 4.1, .1, 2.25, -.25);
    pe(of, 'box', 0x6b4a33, 0, 1.9, -.78, 3.4, 1.4, .08);
    for (let i = 0; i < 4; i++) pe(of, 'box', [0x9aa4ad, 0x8a5f3c, 0x7a8592, 0xb88a4a][i], -1.2 + i * .8, 2.05, -.72, .12, .6, .05);
    const pOf = placa('OFICINA', 1.9, .42, '#5a3a26', '#ffe9c6', '#d9a86a'); pOf.position.set(0, 2.85, -.7); of.add(pOf);
    paredeLocal(of, 0, 0, 3.4, 1.4, 1.2);
    pontos.push({id: 'oficina', tipo: 'oficina', x: -8.2, z: 60, raio: 2.8, rotulo: 'Usar a oficina'});
    // cozinha da Vó: fogão a lenha com panelão fumegante
    const cz = grupo(-10, 72, Math.PI / 2);
    pe(cz, 'box', 0x8b4d42, 0, .55, 0, 1.8, 1.1, 1.1); pe(cz, 'box', 0x2b2a30, 0, 1.13, 0, 1.9, .08, 1.2);
    pe(cz, 'box', 0x1c1b22, .35, .45, .56, .5, .4, .02); glow(cz, .35, .45, .62, 0xff8a3a, 1.2);
    pe(cz, 'box', 0x8b4d42, -.6, 2.1, -.2, .4, 2, .4);
    pe(cz, 'cil', 0x3a3f48, .2, 1.42, 0, .42, .5, .42); pe(cz, 'cil', 0xc8893f, .2, 1.66, 0, .38, .04, .38);
    pe(cz, 'box', 0x7a5236, 1.6, .75, .1, 1.2, .1, .9); for (const s of [-1, 1]) for (const t of [-1, 1]) pe(cz, 'box', 0x5a3a26, 1.6 + s * .5, .37, .1 + t * .35, .08, .75, .08);
    for (let i = 0; i < 3; i++) pe(cz, 'cil', [0xe9dcc4, 0xc8893f, 0x8b3a3a][i], 1.3 + i * .3, .88, .1, .1, .16, .1);
    const pCz = placa('COZINHA DA VÓ', 2.1, .42, '#7d1829', '#ffe9c6', '#f1cc83'); pCz.position.set(0, 3.2, -.2); cz.add(pCz);
    pe(cz, 'cil6', 0x5a3a26, 0, 1.6, -.25, .05, 3.2, .05);
    paredeLocal(cz, .5, 0, 3, 1.2, 1.3);
    pontos.push({id: 'cozinha', tipo: 'cozinha', x: -8, z: 72, raio: 2.8, rotulo: 'Cozinhar'});
    // carroça do mercador viajante
    const cr = grupo(11, 60, -Math.PI / 2);
    pe(cr, 'box', 0x8a5f3c, 0, 1.0, 0, 3.2, .18, 1.7);
    for (const s of [-1, 1]) { pe(cr, 'box', 0x7a5236, 0, 1.35, s * .82, 3.2, .55, .08); }
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const rd = pe(cr, 'cil', 0x5a3a26, s * 1.1, .55, t * 1, .55, .1, .55, Math.PI / 2); rd.rotation.set(Math.PI / 2, 0, 0); pe(cr, 'cil', 0x3a2a1e, s * 1.1, .55, t * 1.06, .12, .12, .12, Math.PI / 2); }
    const lona = new T.Mesh(new T.CylinderGeometry(1, 1, 3.3, 16, 1, true, 0, Math.PI), mat(0x3f6aa8, {side: T.DoubleSide})); lona.rotation.set(0, 0, Math.PI / 2); lona.rotation.order = 'ZYX'; lona.position.y = 1.55; lona.scale.set(1, 1, .9); lona.castShadow = true; cr.add(lona);
    for (let i = 0; i < 5; i++) pe(cr, 'box', [0xb92d45, 0x2c8272, 0xd8a13a, 0x6c4aa8, 0x3e5fb0][i], -1.2 + i * .6, 1.32, 0, .4, .4, .4, 0, i);
    pe(cr, 'box', 0x7a5236, 2.2, .75, 0, 1.4, .08, .12);
    const pCr = placa('BARTÔ · COMPRA E VENDE', 2.8, .42, '#2f4f7a', '#ffe9c6', '#f1cc83'); pCr.position.set(0, 2.75, .9); cr.add(pCr);
    paredeLocal(cr, 0, 0, 3.4, 2.2, 2);
    // mural de caçadas
    const mu = grupo(11, 72, -Math.PI / 2);
    for (const s of [-1, 1]) pe(mu, 'cil6', 0x5a3a26, s * 1.2, 1.2, 0, .08, 2.4, .08);
    pe(mu, 'box', 0x8a5f3c, 0, 1.5, 0, 2.6, 1.5, .1);
    for (let i = 0; i < 6; i++) pe(mu, 'box', [0xf4ead5, 0xfff4dc, 0xf0e2c2][i % 3], -.9 + (i % 3) * .9, 1.85 - Math.floor(i / 3) * .65, .07, .6, .5, .02, 0, 0, (i % 2 - .5) * .1);
    pe(mu, 'box', 0x6b4a33, 0, 2.4, .05, 2.9, .18, .4);
    const pMu = placa('MURAL DE CAÇADAS', 2.4, .36, '#3a2a1e', '#ffe9c6', '#d9a86a'); pMu.position.set(0, 2.7, .1); mu.add(pMu);
    paredeLocal(mu, 0, 0, 2.6, .5, 2);
    pontos.push({id: 'mural', tipo: 'mural', x: 9.4, z: 72, raio: 2.8, rotulo: 'Ver o mural de caçadas'});
    // árvore enfeitada e bancos
    const arv = grupo(-4, 77);
    const ar = new T.InstancedMesh(geoPin[1], matPin, 1); ar.setMatrixAt(0, new T.Matrix4().makeScale(4.6, 4.6, 4.6)); arv.add(ar); obst(-4, 77, .8);
    for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = 1.2 - i * .07, y = .9 + i * .24, cor = [0xf6ca73, 0x78e5bc, 0xd94e65, 0x76b7ff][i % 4]; pe(arv, 'esfB', emis(cor, 1.1), Math.cos(a) * rr, y, Math.sin(a) * rr, .09); glow(arv, Math.cos(a) * rr, y, Math.sin(a) * rr, cor, .5); }
    pe(arv, 'oct', emis(0xffd36e, 1.6), 0, 4.8, 0, .25, .35, .25); glow(arv, 0, 4.8, 0, 0xffd36e, 2);
    for (const [bx, bz, br] of [[6, 79, 0], [-14, 66, Math.PI / 2], [14, 66, Math.PI / 2]]) { const b = grupo(bx, bz, br); pe(b, 'box', 0x7a5236, 0, .5, 0, 2, .1, .5); for (const s of [-1, 1]) pe(b, 'box', 0x3a2a1e, s * .85, .25, 0, .1, .5, .45); paredeLocal(b, 0, 0, 2, .5, .6); }
  }

  // ---------------------------------------------------------------- casinhas de madeira (usadas em vários lugares)
  function cabana(x, z, ry, w, d, h, cor, telhado, {chamine = true, janelas = true, troncos = false} = {}) {
    const g = grupo(x, z, ry);
    pe(g, 'box', 0x7d8794, 0, .2, 0, w + .3, .4, d + .3);
    if (troncos) for (let i = 0; i < Math.round(h / .34); i++) for (const [px, pz, lw, rotY] of [[0, d / 2, w + .3, 0], [0, -d / 2, w + .3, 0], [w / 2, 0, d + .3, Math.PI / 2], [-w / 2, 0, d + .3, Math.PI / 2]]) {
      const t = pe(g, 'cil6', (i % 2) ? 0x7a5236 : 0x6b4630, px, .55 + i * .34, pz, .19, lw, .19, 0, rotY, Math.PI / 2); t.castShadow = true;
    }
    else pe(g, 'box', cor, 0, .4 + h / 2, 0, w, h, d);
    const ang = Math.atan2(1.4, w / 2), L = Math.hypot(w / 2, 1.4) + .3;
    for (const s of [-1, 1]) {
      pe(g, 'box', telhado, s * w / 4, .4 + h + .7, 0, L, .16, d + .7, 0, 0, -s * ang);
      pe(g, 'box', 0xeef6fa, s * w / 4 + s * .02, .4 + h + .84, 0, L, .12, d + .75, 0, 0, -s * ang);
    }
    for (const s of [-1, 1]) { const emp = new T.Mesh(new T.BufferGeometry().setFromPoints([new T.Vector3(-w / 2, 0, 0), new T.Vector3(w / 2, 0, 0), new T.Vector3(0, 1.4, 0)]), mat(cor, {side: T.DoubleSide})); emp.geometry.computeVertexNormals(); emp.position.set(0, .4 + h, s * d / 2); g.add(emp); }
    if (chamine) { pe(g, 'box', 0x8b4d42, w * .25, .4 + h + 1.1, -d * .15, .5, 1.6, .5); pe(g, 'box', 0x6f6a72, w * .25, .4 + h + 1.95, -d * .15, .64, .12, .64); }
    pe(g, 'box', 0x4a3129, 0, 1.4, d / 2 + .05, 1.1, 1.9, .1); pe(g, 'box', 0x7d3a2b, 0, 1.35, d / 2 + .1, .9, 1.75, .06);
    pe(g, 'esfB', 0xe0b354, .3, 1.3, d / 2 + .15, .05);
    if (janelas) for (const s of [-1, 1]) { pe(g, 'box', 0x4a3129, s * w * .3, 1.75, d / 2 + .05, .8, .8, .1); pe(g, 'box', vidroPoste, s * w * .3, 1.75, d / 2 + .09, .6, .6, .05); glow(g, s * w * .3, 1.75, d / 2 + .2, 0xffb54d, 1.4); }
    paredeLocal(g, 0, 0, w + .3, d + .3, h + 1);
    return g;
  }

  // ---------------------------------------------------------------- Bosque: cabana do lenhador, árvore ancestral, clareira
  {
    const P = LUGARES.cabana;
    const g = cabana(P.x, P.z - 3, 0, 6, 4.6, 2.6, 0x7a5236, 0x4a5a3a, {troncos: true});
    const ext = grupo(P.x, P.z);
    for (let row = 0; row < 3; row++) for (let k = 0; k < 6 - row; k++) pe(ext, 'cil6', k % 2 ? 0x7a5137 : 0x8b5f40, -5.2, .25 + row * .36, -1.5 + k * .4 + row * .2, .17, 1.4, .17, Math.PI / 2);
    paredeLocal(ext, -5.2, -.5, 1.6, 2.6, 1.2);
    pe(ext, 'cil', 0x8b5f40, 3.6, .35, 1.6, .45, .7, .45); pe(ext, 'cil', 0xc49a6c, 3.6, .71, 1.6, .43, .02, .43); obst(P.x + 3.6, P.z + 1.6, .5);
    pe(ext, 'cil6', 0x6b4630, 3.6, 1.05, 1.6, .04, .8, .04, 0, 0, .3); pe(ext, 'box', 0x9aa4ad, 3.73, 1.42, 1.6, .28, .16, .04, 0, 0, .3);
    for (const s of [-1, 1]) pe(ext, 'box', 0x6b4630, 5.2, .5, 1.6 + s * .5, .1, 1, .1, 0, 0, s * .35);
    pe(ext, 'cil6', 0x8b5f40, 5.2, .95, 1.6, .14, 1.6, .14, Math.PI / 2);
    fogueira(P.x - 2.5, P.z + 4.2, 'Fogueira do lenhador');
    pontos.push({id: 'fog-cabana', tipo: 'fogueira', x: P.x - 2.5, z: P.z + 4.2, raio: 2.6, rotulo: 'Cozinhar na fogueira'});
  }
  {
    const P = LUGARES.ancestral, g = grupo(P.x, P.z);
    const arv = new T.InstancedMesh(geoPin[0], matPin, 1); arv.setMatrixAt(0, new T.Matrix4().makeScale(19, 21, 19)); arv.castShadow = true; arv.computeBoundingSphere(); g.add(arv);
    pe(g, 'cil', 0x5a3a26, 0, 2, 0, 1.2, 4, 1.2);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; pe(g, 'cil6', 0x4e3222, Math.cos(a) * 1.6, .3, Math.sin(a) * 1.6, .35, 2.4, .35, Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); }
    obst(P.x, P.z, 2.4);
    for (let i = 0; i < 40; i++) { const a = i * 2.39, y = 4 + i * .38, rr = (1 - (y - 2) / 21) * 7.2 + .4, cor = [0xf6ca73, 0x78e5bc, 0xd94e65, 0x76b7ff, 0xd8a4ff][i % 5]; pe(g, 'esfB', emis(cor, 1.3), Math.cos(a) * rr, y, Math.sin(a) * rr, .34); glow(g, Math.cos(a) * rr, y, Math.sin(a) * rr, cor, 1.6); }
    pe(g, 'oct', emis(0xffe08a, 2), 0, 22.5, 0, 1.1, 1.6, 1.1); glow(g, 0, 22.5, 0, 0xffe08a, 9);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; const x = Math.cos(a) * 9, z = Math.sin(a) * 9; if (Math.sin(a) > .85) continue; pe(g, 'cil6', 0x2f3b4c, x, .7, z, .06, 1.4, .06); pe(g, 'box', vidroPoste, x, 1.5, z, .2, .26, .2); glow(g, x, 1.5, z, 0xffc777, 1.7); obst(P.x + x, P.z + z, .2); }
    pe(g, 'box', 0x8a96a5, 0, .3, 4.2, 1.6, .6, .8); pe(g, 'box', 0x7a5236, 0, .25, 5, 1.4, .18, .5);
    obst(P.x, P.z + 4.2, .8);
    pontos.push({id: 'ancestral', tipo: 'bencao', bencao: 'bosque', x: P.x, z: P.z + 5.6, raio: 2.6, rotulo: 'Rezar na Árvore Ancestral'});
  }
  {
    const P = LUGARES.clareira, g = grupo(P.x, P.z);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = Math.cos(a) * 13, z = Math.sin(a) * 13, h = 3 + (i % 3); pe(g, 'box', 0x6f7a88, x, h / 2, z, 1.2, h, .8, 0, -a + Math.PI / 2, (i % 2 - .5) * .1); pe(g, 'box', 0xeef6fa, x, h + .05, z, 1.25, .12, .85, 0, -a + Math.PI / 2); obst(P.x + x, P.z + z, .9); }
    pe(g, 'cil', 0x7d8794, 0, .15, 0, 2.6, .3, 2.6);
    for (let i = 0; i < 3; i++) pe(g, 'box', 0x5a6472, -.6 + i * .6, .32, 0, .08, .04, 1.6, 0, .4, 0);
  }

  // ---------------------------------------------------------------- Lago: vila dos pescadores, píer, buracos de pesca, toca do yeti
  {
    const P = LUGARES.pescadores;
    cabana(64, -2, 0, 4, 3.6, 2.2, 0x4f7aa0, 0x8a3a3a);
    cabana(74.5, -7, 0, 3.6, 3.4, 2.2, 0xb36a4a, 0x3f566b, {chamine: false});
    cabana(63, 17, Math.PI, 3.6, 3.2, 2.1, 0x6d8f6b, 0x5b4836);
    for (let k = 0; k < 2; k++) { const r = grupo(74 + k * 2.4, 13); for (const s of [-1, 1]) pe(r, 'cil6', 0x5a3a26, s * .9, .9, 0, .06, 1.8, .06); pe(r, 'cil6', 0x6b4630, 0, 1.7, 0, .04, 2, .04, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) pe(r, 'esfB', 0x9fb4c0, -.6 + i * .4, 1.35, 0, .07, .26, .04); paredeLocal(r, 0, 0, 2, .3, 1.8); }
    const g = grupo(P.x, P.z);
    for (let i = 0; i < 3; i++) { pe(g, 'cil', 0x7a5236, -1 + i * .7, .45, 5, .3, .9, .3); pe(g, 'cil', 0x5a3a26, -1 + i * .7, .92, 5, .31, .04, .31); obst(P.x - 1 + i * .7, P.z + 5, .35); }
    const casco = new T.CylinderGeometry(1, 1, 1, 12, 1, true, 0, Math.PI);
    for (const [bx, bz, cor] of [[78.5, 12, 0xb3243a], [81.5, 14, 0x2f5f8a]]) { pe(estatico, casco, mat(cor, {side: T.DoubleSide}), bx, altura(bx, bz) + .05, bz, .6, 3, .9, 0, 0, Math.PI / 2); obst(bx, bz, 1.1); }
    fogueira(66, 9, 'Fogueira dos pescadores');
    pontos.push({id: 'fog-pesca', tipo: 'fogueira', x: 66, z: 9, raio: 2.6, rotulo: 'Cozinhar na fogueira'});
    // píer de madeira no gelo
    const pier = grupo(79.5, -2, 0, estatico, GELO + .12);
    for (let i = 0; i < 9; i++) pe(pier, 'box', i % 2 ? 0x8a6240 : 0x7a5236, i * 1.1, .1, 0, 1, .12, 2.2);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { pe(pier, 'cil6', 0x5a3a26, i * 2.2, .3, s * 1.05, .1, .7, .1); }
    pe(pier, 'cil6', 0x2f3b4c, 8.8, 1, 1.05, .05, 1.8, .05); pe(pier, 'box', vidroPoste, 8.8, 1.95, 1.05, .2, .26, .2); glow(pier, 8.8, 1.95, 1.05, 0xffc777, 1.6);
    // buracos de pesca no gelo, com banquinho e balde
    const furos = [[88, 6], [94, 12], [91, -6], [99, 2]];
    furos.forEach(([x, z], i) => {
      const f = grupo(x, z, i, estatico, GELO);
      pe(f, 'cil', 0x0f2a3c, 0, .015, 0, .62, .02, .62); pe(f, 'toro', 0xe4f2f9, 0, .03, 0, .66, .66, .9, Math.PI / 2);
      pe(f, 'cil', 0x7a5236, .9, .25, .4, .22, .5, .22); pe(f, 'cil', 0x7a8592, -.8, .2, .5, .18, .4, .18);
      pe(f, 'cil6', 0x6b4630, .3, .6, -.2, .02, 1.4, .02, .6, 0, .2);
      pontos.push({id: 'pesca' + i, tipo: 'pesca', x, z, raio: 1.9, rotulo: 'Pescar no gelo'});
    });
    // toca do yeti: monte de pedras com a boca escura e pegadas enormes
    const Y = LUGARES.toca, t = grupo(Y.x, Y.z, -Math.PI / 2);
    for (let i = 0; i < 14; i++) {
      const a = (i / 13) * Math.PI * 1.4 - Math.PI * .2, rr = 5 + (i % 3) * .6, lx = Math.cos(a) * rr, lz = Math.sin(a) * rr - 1;
      pe(t, 'dode', 0x76808e, lx, 1.6 + (i % 4) * .6, lz, 2 + (i % 3) * .5, 1.8 + (i % 2), 1.8);
      const [wx, wz] = aMundo(t, lx, lz); obst(wx, wz, 1.6);
    }
    pe(t, 'dode', 0x6a7482, 0, 4.4, -1.5, 4.6, 2.6, 3.8); pe(t, 'meia', 0xeef6fa, 0, 5.4, -1.5, 4.4, 1.6, 3.4);
    { const [wx, wz] = aMundo(t, 0, -1.5); obst(wx, wz, 3.4); }
    pe(t, 'cil', 0x0a0f16, 0, 1.6, .6, 2.2, .1, 1.7, Math.PI / 2);
    for (let i = 0; i < 6; i++) pe(t, 'cil', 0xaec4d2, Math.sin(i * 1.3) * 1.2, .02, 3 + i * 2.4, .45, .02, .7, 0, .2);
  }

  // ---------------------------------------------------------------- Campos de Belém: acampamento, curral, moinho, gruta
  const moinho = {pas: null};
  {
    const P = LUGARES.acampamento, g = grupo(P.x, P.z);
    const tenda = new T.Mesh(new T.ConeGeometry(2.6, 3.4, 4, 1, true), mat(0xc9b48a, {side: T.DoubleSide})); tenda.position.set(-3.5, 1.7, -2); tenda.rotation.y = Math.PI / 4; tenda.castShadow = true; g.add(tenda);
    pe(g, 'cil6', 0x5a3a26, -3.5, 3.5, -2, .06, .8, .06); pe(g, 'box', 0x2b1d14, -3.5, .8, -.2, 1, 1.5, .05);
    obst(P.x - 3.5, P.z - 2, 2.2);
    fogueira(P.x, P.z + .5, 'Fogueira dos pastores');
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .3; pe(g, 'cil6', 0x7a5236, Math.cos(a) * 2.2, .25, .5 + Math.sin(a) * 2.2, .25, 1.6, .25, Math.PI / 2, a, 0); obst(P.x + Math.cos(a) * 2.2, P.z + .5 + Math.sin(a) * 2.2, .4); }
    pe(g, 'cil6', 0x8a6240, 2.6, 1.2, -2.4, .05, 2.4, .05, 0, 0, .1); pe(g, 'toro', 0x8a6240, 2.75, 2.45, -2.4, .18, .18, .4, 0, Math.PI / 2, 0);
    for (const [x, z] of [[3.5, 2.6], [-5, 3]]) { pe(g, 'cil', 0xd8b65a, x, .55, z, .9, 1.1, .9); pe(g, 'cone', 0xe0c06a, x, 1.4, z, .95, .7, .95); obst(P.x + x, P.z + z, 1); }
    pontos.push({id: 'fog-campos', tipo: 'fogueira', x: P.x, z: P.z + .5, raio: 2.6, rotulo: 'Cozinhar na fogueira'});
    // curral: cerca retangular com porteira virada para o acampamento
    const K = CURRAL, cg = grupo(K.x, K.z);
    const cerca = (x1, z1, x2, z2) => {
      const L = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(L / 2)), ang = Math.atan2(-(z2 - z1), x2 - x1);
      for (let i = 0; i <= n; i++) pe(cg, 'box', 0x6b4630, x1 + (x2 - x1) * i / n, .55, z1 + (z2 - z1) * i / n, .14, 1.1, .14);
      for (const y of [.45, .85]) pe(cg, 'box', 0x8a6240, (x1 + x2) / 2, y, (z1 + z2) / 2, L, .1, .06, 0, ang, 0);
      parede(K.x + (x1 + x2) / 2, K.z + (z1 + z2) / 2, Math.abs(x2 - x1) + .2, Math.abs(z2 - z1) + .2, 1.1);
    };
    const hw = K.w / 2, hd = K.d / 2;
    cerca(-hw, -hd, hw, -hd); cerca(hw, -hd, hw, hd); cerca(-hw, hd, hw, hd); cerca(-hw, -hd, -hw, -1.6); cerca(-hw, 1.6, -hw, hd);
    pe(cg, 'box', 0x7a5236, 3, .3, -2.5, 2.2, .5, .7); pe(cg, 'box', 0x6fa4c8, 3, .52, -2.5, 2, .05, .55);
    const pC = placa('CURRAL', 1.6, .36, '#6e4a2e', '#fff1d2', '#c89a5b'); pC.position.set(-hw - .1, 1.6, 0); pC.rotation.y = -Math.PI / 2; cg.add(pC);
    pe(cg, 'cil6', 0x6b4630, -hw - .1, .9, -2.1, .06, 1.8, .06);
    // moinho com pás girando
    const M = LUGARES.moinho, mg = grupo(M.x, M.z);
    pe(mg, new T.CylinderGeometry(2, 2.8, 7, 12), 0xd9d2c4, 0, 3.5, 0); pe(mg, 'cone', 0x7a3a2e, 0, 8, 0, 2.6, 2.2, 2.6);
    pe(mg, 'box', 0x5a3a26, 0, 1.1, 2.6, 1, 2, .2); for (const y of [3, 5]) pe(mg, 'box', vidroPoste, 0, y, 2.35, .5, .6, .2);
    obst(M.x, M.z, 2.9);
    const pas = new T.Group(); pas.position.set(M.x, mg.position.y + 6.2, M.z + 2.6); vivo.add(pas);
    pe(pas, 'cil', 0x5a3a26, 0, 0, -.2, .25, .5, .25, Math.PI / 2);
    for (let i = 0; i < 4; i++) { const b = new T.Group(); b.rotation.z = i * Math.PI / 2; pas.add(b); pe(b, 'box', 0x6b4630, 0, 2.5, 0, .14, 5, .1); pe(b, 'box', 0xf0e8d8, .45, 3, .03, .8, 3.4, .04); }
    moinho.pas = pas;
    for (let i = 0; i < 4; i++) { const sx = M.x - 3.2 + (i % 2) * .7, sz = M.z + 2.2 + Math.floor(i / 2) * .6; pe(estatico, 'esfB', 0xe8dcc0, sx, altura(sx, sz) + .3, sz, .35, .4, .3); }
    // gruta de Belém: abrigo de pedra aberto na frente, manjedoura, estrela e quatro lanternas
    const G = LUGARES.gruta, gg = grupo(G.x, G.z, Math.PI);
    for (let i = 0; i < 13; i++) {
      const a = Math.PI * .1 + i / 12 * Math.PI * 1.25 + Math.PI * .72, rr = 6.2;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      pe(gg, 'dode', i % 2 ? 0x7d8794 : 0x6f7988, x, 1.6 + (i % 3) * .5, z, 2 + (i % 2) * .4, 2.6, 1.8, 0, i, 0);
      obst(G.x - x, G.z - z, 1.7);
    }
    pe(gg, 'meia', 0x7a8391, 0, 3.6, -1.5, 6.6, 3.2, 5.5); pe(gg, 'meia', 0xeef6fa, 0, 4.1, -1.5, 6.2, 2.9, 5.1);
    pe(gg, 'box', 0x7a5236, 0, .35, -1.5, 1.4, .3, .8); pe(gg, 'box', 0xd8b65a, 0, .55, -1.5, 1.2, .1, .6);
    for (const s of [-1, 1]) pe(gg, 'box', 0x5a3a26, s * .6, .2, -1.5, .08, .4, .9, 0, 0, s * .3);
    pe(gg, 'oct', emis(0xffe08a, 1.6), 0, 3.4, -.5, .25, .4, .25); glow(gg, 0, 3.4, -.5, 0xffe08a, 3);
    obst(G.x, G.z + 1.5, .9);
  }
  // lanternas da gruta (acendem na missão)
  const lanternas = [];
  {
    const G = LUGARES.gruta;
    [[-3, 1], [3, 1], [-2.4, -2.6], [2.4, -2.6]].forEach(([lx, lz], i) => {
      const x = G.x - lx, z = G.z - lz, v = grupo(x, z, 0, vivo), y = 0;
      pe(estatico, 'cil6', 0x2b2a30, x, altura(x, z) + .5, z, .05, 1, .05);
      const vid = new T.Mesh(U.box, matAltarApagado); vid.position.set(0, 1.15, 0); vid.scale.set(.26, .34, .26); v.add(vid);
      const l = glow(v, 0, 1.15, 0, 0xffd27a, 2.4); l.visible = false;
      lanternas.push({id: 'l' + i, x, z, vid, luz: l, acesa: false, acender(on) { this.acesa = on; vid.material = on ? matAltarAceso : matAltarApagado; l.visible = on; }});
    });
  }

  // ---------------------------------------------------------------- Montes: observatório, mina, circo de pedra, faróis
  {
    const P = LUGARES.observatorio, g = grupo(P.x, P.z);
    pe(g, new T.CylinderGeometry(3.6, 4, 6.5, 16), 0xc8c2b6, 0, 3.25, 0);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; pe(g, 'box', 0xb2ab9d, Math.cos(a) * 3.85, 6.6, Math.sin(a) * 3.85, .7, .5, .5, 0, -a, 0); }
    pe(g, 'meia', 0x6f8fb0, 0, 6.5, 0, 3.4, 3.2, 3.4); pe(g, 'box', 0x24354a, 0, 8, 2.2, 1, 3, 1.6, -.5);
    const tel = pe(g, 'cil', 0x8a6a3a, 0, 9.2, 2.6, .35, 3.6, .35, -1); pe(g, 'cil', 0x1b2430, 0, 10.6, 3.6, .4, .12, .4, -1);
    pe(g, 'box', 0x4a3129, 0, 1.2, 3.95, 1.3, 2.3, .2); pe(g, 'box', vidroPoste, -2, 3.8, 3.45, .6, .9, .2); glow(g, -2, 3.8, 3.6, 0xffb54d, 1.6);
    obst(P.x, P.z, 4.2);
    const pO = placa('OBSERVATÓRIO DO PICO', 3.6, .5, '#24354a', '#fff1d2', '#c8b07a'); pO.position.set(0, 2.9, 4.05); g.add(pO);
    for (let i = 0; i < 6; i++) { const a = Math.PI * .25 + i / 5 * Math.PI * .5; const x = Math.cos(a) * 7, z = Math.sin(a) * 7; pe(g, 'cil6', 0x2f3b4c, x, .6, z, .05, 1.2, .05); pe(g, 'box', vidroPoste, x, 1.3, z, .18, .24, .18); glow(g, x, 1.3, z, 0xffc777, 1.5); }
    tel.castShadow = true;
  }
  {
    const P = LUGARES.mina, g = grupo(P.x, P.z, 0);
    for (let i = 0; i < 9; i++) { const a = Math.PI * .15 + i / 8 * Math.PI * .7; pe(g, 'dode', 0x6f7988, Math.cos(a) * 6 - .5, 2 + (i % 3), -Math.sin(a) * 6 + 2, 3, 3.4, 2.6, 0, i, 0); }
    pe(g, 'dode', 0x76808e, 0, 4, -3, 6, 4.5, 4.5); pe(g, 'meia', 0xeef6fa, 0, 6.6, -3, 5.6, 2, 4);
    pe(g, 'box', 0x0a0f16, 0, 1.6, -.5, 2.6, 3.2, .3);
    for (const s of [-1, 1]) pe(g, 'box', 0x6b4630, s * 1.45, 1.7, .1, .3, 3.4, .3); pe(g, 'box', 0x6b4630, 0, 3.45, .1, 3.4, .35, .35);
    for (const s of [-1, 1]) pe(g, 'box', 0x7a8592, s * .55, .05, 3, .08, .06, 7);
    for (let i = 0; i < 7; i++) pe(g, 'box', 0x5a3a26, 0, .03, i - .2, 1.5, .05, .2);
    pe(g, 'box', 0x5a5f68, 0, .65, 3.6, 1.1, .7, 1.4); for (let i = 0; i < 4; i++) pe(g, 'oct', emis(0x8fe3ff, 1.3), -.3 + (i % 2) * .5, 1.15, 3.2 + Math.floor(i / 2) * .6, .22, .35, .22);
    pe(g, 'box', 0x2b2a30, 1.7, 2.5, .4, .22, .32, .22); pe(g, 'box', vidroPoste, 1.7, 2.5, .45, .15, .22, .24); glow(g, 1.7, 2.5, .55, 0xffbe6a, 1.5);
    paredeLocal(g, 0, -1.6, 9, 4, 4); paredeLocal(g, 0, -5.5, 11, 4.5, 5);
    paredeLocal(g, 0, 3.6, 1.2, 1.5, 1);
    const pM = placa('MINA DE CRISTAL', 2.6, .42, '#3a2a1e', '#e8f8ff', '#8fe3ff'); pM.position.set(0, 4, .3); g.add(pM);
    fogueira(P.x + 7, P.z + 9, 'Fogueira da mina');
    pontos.push({id: 'fog-mina', tipo: 'fogueira', x: P.x + 7, z: P.z + 9, raio: 2.6, rotulo: 'Cozinhar na fogueira'});
  }
  const runasCirco = [];
  {
    const P = LUGARES.circo, g = grupo(P.x, P.z);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, x = Math.cos(a) * 14, z = Math.sin(a) * 14, h = 4 + (i % 3) * 1.2;
      if (Math.abs(a - Math.PI * .25) < .3) continue;
      pe(g, 'box', 0x7d8794, x, h / 2, z, 1.6, h, 1, 0, -a + Math.PI / 2, 0); pe(g, 'box', 0xeef6fa, x, h + .06, z, 1.65, .14, 1.05, 0, -a + Math.PI / 2, 0);
      obst(P.x + x, P.z + z, 1.1);
      const v = grupo(P.x + x * .93, P.z + z * .93, -a + Math.PI / 2, vivo); const r = new T.Mesh(U.box, matAltarApagado); r.position.y = 2.2; r.scale.set(.6, .6, .05); v.add(r); runasCirco.push(r);
    }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; pe(g, 'dode', 0x6f7988, Math.cos(a) * 4, .3, Math.sin(a) * 4, 1, .5, 1); }
  }
  const farois = [];
  for (const f of FAROIS) {
    const g = grupo(f.x, f.z), v = grupo(f.x, f.z, 0, vivo);
    pe(g, 'cil', 0x8a96a5, 0, .3, 0, 1.1, .6, 1.1); pe(g, 'cil6', 0x5d6a7a, 0, 2.6, 0, .18, 4.2, .18);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; pe(g, 'box', 0x4a5463, Math.cos(a) * .35, 4.9, Math.sin(a) * .35, .06, 1, .06); }
    pe(g, 'cone4', 0x3a4452, 0, 5.6, 0, .55, .5, .55, 0, Math.PI / 4, 0);
    const cr = new T.Mesh(U.oct, matAltarApagado); cr.position.y = 4.9; cr.scale.set(.3, .45, .3); v.add(cr);
    const luz = glow(v, 0, 4.9, 0, 0x9fe8ff, 6); luz.visible = false;
    obst(f.x, f.z, 1.1);
    farois.push({...f, cr, luz, aceso: false, acender(on) { this.aceso = on; cr.material = on ? emis(0x9fe8ff, 2.2) : matAltarApagado; luz.visible = on; }});
  }

  // ---------------------------------------------------------------- Covil do Krampus: muralha de rochas, portão com 3 selos, braseiros e trono
  const covil = {portao: null, selos: [], braseiros: [], aberto: false, porta: null};
  {
    const g = grupo(COVIL.x, COVIL.z), ang0 = Math.PI / 4;   // o portão fica a sudeste (na direção da estrada)
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * TAU, rr = COVIL.r + (i % 2) * 1.2;
      if (Math.cos(a - ang0) > 0 && rr * Math.abs(Math.sin(a - ang0)) < 5) continue;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = 6 + (i % 4) * 1.6;
      pe(g, 'cone', 0x3b3346, x, h / 2, z, 2.6, h, 2.6, (i % 3 - 1) * .12, i, (i % 2 - .5) * .15);
      pe(g, 'dode', 0x4a4156, x * 1.04, 1, z * 1.04, 2.4, 1.6, 2.4);
      obst(COVIL.x + x, COVIL.z + z, 2.5);
    }
    const gx = Math.cos(ang0) * COVIL.r, gz = Math.sin(ang0) * COVIL.r;
    const pt = grupo(COVIL.x + gx, COVIL.z + gz, -ang0 + Math.PI / 2);
    for (const s of [-1, 1]) { pe(pt, 'box', 0x2e2838, s * 3.2, 4, 0, 1.6, 8, 1.6); pe(pt, 'cone4', 0x2e2838, s * 3.2, 8.8, 0, 1.3, 1.8, 1.3, 0, Math.PI / 4, 0); for (let k = 0; k < 3; k++) pe(pt, 'cone', 0xd8d2c8, s * 3.2 + s * .9, 6 - k * 1.8, .3, .18, .6, .18, 0, 0, -s * 1.2); }
    pe(pt, 'box', 0x2e2838, 0, 7.6, 0, 8, 1.4, 1.6);
    const pC = placa('COVIL DO KRAMPUS', 4.2, .6, '#1c1424', '#ff9ac2', '#b05cff'); pC.position.set(0, 7.6, .82); pt.add(pC);
    for (const s of [-1, 1]) obst(COVIL.x + gx + Math.cos(ang0 + Math.PI / 2) * s * 3.2, COVIL.z + gz + Math.sin(ang0 + Math.PI / 2) * s * 3.2, 1.3);
    const vp = new T.Group(); vp.position.copy(pt.position); vp.rotation.y = pt.rotation.y; vivo.add(vp);
    const porta = new T.Group(); vp.add(porta);
    pe(porta, 'box', 0x3a2f46, 0, 3.4, 0, 4.8, 6.8, .4); pe(porta, 'box', 0x5d4a6e, 0, 3.4, .22, 4.4, 6.4, .1);
    for (let k = 0; k < 4; k++) pe(porta, 'box', 0x8a7a99, 0, .9 + k * 1.6, .3, 4.6, .12, .06);
    covil.porta = porta;
    for (let k = 0; k < 3; k++) {
      const s = new T.Mesh(U.oct, matAltarApagado); s.position.set(-1.3 + k * 1.3, 4.8, .45); s.scale.set(.32, .45, .2); porta.add(s);
      const l = glow(vp, -1.3 + k * 1.3, 4.8, .7, 0xc27cff, 2); l.visible = false; covil.selos.push({s, l});
    }
    covil.portao = {x: COVIL.x + gx, z: COVIL.z + gz, ang: ang0};
    // braseiros com fogo roxo e o trono de gelo
    for (let k = 0; k < 4; k++) {
      const a = ang0 + Math.PI + (k - 1.5) * .7, x = Math.cos(a) * 13, z = Math.sin(a) * 13;
      pe(g, 'cil', 0x2b2a30, x, .7, z, .5, 1.4, .5); pe(g, 'cil', 0x3a3842, x, 1.45, z, .75, .2, .75);
      const v = grupo(COVIL.x + x, COVIL.z + z, 0, vivo); v.position.y = g.position.y;
      const ch = []; for (let i = 0; i < 3; i++) { const m = new T.Mesh(U.cone, emis([0xb05cff, 0xff6bd5, 0x7a4cff][i], 2.4)); m.position.set((i - 1) * .2, 1.9, 0); m.scale.set(.25, .8, .25); v.add(m); ch.push(m); }
      glow(v, 0, 2, 0, 0xc27cff, 5); covil.braseiros.push(ch); obst(COVIL.x + x, COVIL.z + z, .8);
    }
    const tr = grupo(COVIL.x - Math.cos(ang0) * 15, COVIL.z - Math.sin(ang0) * 15, -ang0 - Math.PI / 2);
    pe(tr, 'box', 0x9fd0e8, 0, .8, 0, 4, 1.6, 2.4); pe(tr, 'box', 0xa9dcf2, 0, 3.4, -1, 3.6, 4, .6);
    for (let i = 0; i < 5; i++) pe(tr, 'oct', emis(0x9fe8ff, .9), -1.6 + i * .8, 5.8 + (i % 2) * .7, -1, .3, 1.2, .3);
    for (const s of [-1, 1]) pe(tr, 'box', 0x8cc6e0, s * 1.9, 1.9, 0, .4, 1.4, 2.2);
    obst(tr.position.x, tr.position.z, 2.4);
  }
  // barreira do portão do Covil (até juntar os 3 selos)
  const barreiraCovil = (x, z, rad) => {
    if (covil.aberto) return false;
    const p = covil.portao, dx = x - p.x, dz = z - p.z, fx = Math.cos(p.ang), fz = Math.sin(p.ang);
    const ao = dx * fx + dz * fz, lado = Math.abs(-dx * fz + dz * fx);
    return Math.abs(ao) < .8 + rad && lado < 2.6 + rad;
  };
  const dentroCovil = (x, z) => Math.hypot(x - COVIL.x, z - COVIL.z) < COVIL.r - 1.5;

  // ---------------------------------------------------------------- nós de coleta e baús
  const nos = [];
  const geoNo = new Map();
  function malhaNo(tipo) {   // cada tipo de nó vira uma única malha (uma chamada de desenho)
    if (geoNo.has(tipo)) return geoNo.get(tipo);
    const parts = [], o = new T.Object3D(), add = (geo, cor, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); parts.push({geometry: geo, matrix: o.matrix.clone(), color: new T.Color(cor)}); };
    const brilho = [];
    if (tipo === 'tronco') { add(U.cil6, 0x6b4630, 0, .3, 0, .3, 2.4, .3, 0, 0, Math.PI / 2); add(U.cil6, 0xc49a6c, 1.21, .3, 0, .28, .02, .28, 0, 0, Math.PI / 2); add(U.box, 0xeef6fa, 0, .58, 0, 2.2, .08, .32); add(U.cil6, 0x5a3a26, .4, .62, .1, .05, .6, .05, .5, 0, .3); }
    if (tipo === 'arbusto') { for (let i = 0; i < 6; i++) add(U.esfB, i % 2 ? 0x2d5a45 : 0x356b52, Math.cos(i) * .35, .35 + (i % 3) * .12, Math.sin(i * 1.7) * .3, .4, .35, .4); add(U.esfB, 0xeef6fa, 0, .72, 0, .45, .14, .4); for (let i = 0; i < 10; i++) add(U.esfB, 0xd0303f, Math.cos(i * 2.3) * .5, .35 + (i % 4) * .1, Math.sin(i * 2.3) * .45, .07, .07, .07); }
    if (tipo === 'erva') { for (let i = 0; i < 7; i++) add(U.cone, 0x4f8a5a, Math.cos(i * 2.1) * .18, .22, Math.sin(i * 2.1) * .18, .05, .45, .05, Math.cos(i) * .3, 0, Math.sin(i) * .3); for (let i = 0; i < 5; i++) add(U.esfB, 0xf4f1ea, Math.cos(i * 2.6) * .16, .47, Math.sin(i * 2.6) * .16, .045, .045, .045); }
    if (tipo === 'cristal' || tipo === 'pedra') { add(U.dode, 0x6f7988, 0, .25, 0, .7, .45, .6); }
    if (tipo === 'farinha') { for (let i = 0; i < 3; i++) add(U.esfB, 0xe8dcc0, (i - 1) * .45, .3, (i % 2) * .2, .3, .36, .28); add(U.box, 0x8a6240, 0, .05, 0, 1.6, .1, .8); }
    if (tipo === 'cristal') for (let i = 0; i < 5; i++) brilho.push([Math.cos(i * 1.3) * .25, .55 + (i % 2) * .15, Math.sin(i * 1.3) * .2, .14 + (i % 3) * .04, .4 + (i % 2) * .2, (i - 2) * .25]);
    if (tipo === 'pedra') brilho.push([0, .6, 0, .3, .3, 0]);
    const r = {geo: mergeParts(parts), brilho}; geoNo.set(tipo, r); return r;
  }
  const matNo = new T.MeshStandardMaterial({vertexColors: true, roughness: .85}), matCristalNo = emis(0x8fe3ff, 1.1), matPedraNo = emis(0xffd77c, 1.6);
  function criarNo(tipo, x, z, id) {
    const y = tipo === 'pesca' ? GELO : altura(x, z), g = new T.Group(); g.position.set(x, y, z); g.rotation.y = (x * 13 + z * 7) % TAU; vivo.add(g);
    const {geo, brilho} = malhaNo(tipo);
    const m = new T.Mesh(geo, matNo); m.castShadow = m.receiveShadow = true; g.add(m);
    for (const [bx, by, bz, s, h, rz] of brilho) { const b = new T.Mesh(U.oct, tipo === 'pedra' ? matPedraNo : matCristalNo); b.position.set(bx, by, bz); b.scale.set(s, h, s); b.rotation.z = rz; g.add(b); }
    if (tipo === 'cristal') glow(g, 0, .7, 0, 0x8fe3ff, 1.6); if (tipo === 'pedra') glow(g, 0, .6, 0, 0xffd77c, 2.2);
    if (tipo === 'tronco') obst(x, z, .6);
    const no = {id, tipo, x, z, g, ativo: true, espera: 0}; nos.push(no); return no;
  }
  function espalhar(tipo, qtd, filtro, semente) {
    const rr = randomStream(semente); let feitos = 0;
    for (let i = 0; i < qtd * 30 && feitos < qtd; i++) {
      const x = (rr() * 2 - 1) * (LIMITE - 6), z = (rr() * 2 - 1) * (LIMITE - 6);
      if (!filtro(x, z) || !terrenoLivre(x, z, 3) || !livreArvore(x, z, 2.2)) continue;
      marcar(x, z, 1); criarNo(tipo, x, z, tipo + feitos); feitos++;
    }
  }
  const reg = (id) => (x, z) => regiaoEm(x, z).id === id;
  espalhar('tronco', 14, reg('bosque'), 101);
  espalhar('arbusto', 10, reg('bosque'), 102); espalhar('arbusto', 12, reg('campos'), 103);
  espalhar('erva', 12, reg('campos'), 104); espalhar('erva', 8, (x, z) => regiaoEm(x, z).id === 'lago' && lagoE(x, z) > 1.4, 105); espalhar('erva', 5, reg('bosque'), 106);
  espalhar('cristal', 14, reg('montes'), 107);
  espalhar('pedra', 5, (x, z) => reg('montes')(x, z) && altura(x, z) > 9, 108); espalhar('pedra', 2, (x, z) => Math.hypot(x - COVIL.x, z - COVIL.z) > 34 && Math.hypot(x - COVIL.x, z - COVIL.z) < 50, 109);
  [[-6, 5], [-5, 8.5], [4.5, 4.5]].forEach(([dx, dz], i) => criarNo('cristal', LUGARES.mina.x + dx, LUGARES.mina.z + dz, 'cristal-mina' + i));
  criarNo('farinha', LUGARES.moinho.x - 3.5, LUGARES.moinho.z - 3, 'farinha0'); criarNo('farinha', LUGARES.moinho.x + 3.5, LUGARES.moinho.z - 2.5, 'farinha1');

  const baus = [];
  const matBauGelo = new T.MeshStandardMaterial({color: 0xbfe8ff, transparent: true, opacity: .55, roughness: .1, metalness: .1, depthWrite: false});
  function bau(id, x, z, tipo = 'madeira') {
    const g = new T.Group(); g.position.set(x, altura(x, z), z); g.rotation.y = (x + z) % TAU; vivo.add(g);
    const corpo = new T.Group(); g.add(corpo);
    const p = (geo, cor, px, py, pz, sx, sy, sz, pai = corpo) => { const m = new T.Mesh(U[geo], mat(cor)); m.position.set(px, py, pz); m.scale.set(sx, sy, sz); m.castShadow = true; pai.add(m); return m; };
    p('box', 0x7a4a2a, 0, .3, 0, 1, .6, .66); for (const s of [-1, 1]) p('box', 0xc9a24a, s * .38, .3, 0, .08, .62, .68);
    const tampa = new T.Group(); tampa.position.set(0, .6, -.33); g.add(tampa);
    const tp = p('cil', 0x8a5a32, 0, 0, .33, .33, 1, .33, tampa); tp.rotation.z = Math.PI / 2; tp.scale.set(.33, 1, .33);
    for (const s of [-1, 1]) { const f = p('cil', 0xc9a24a, s * .38, 0, .33, .34, .08, .34, tampa); f.rotation.z = Math.PI / 2; }
    p('box', 0xe0b354, 0, .5, .34, .14, .18, .05);
    let capa = null;
    if (tipo === 'gelo') { capa = new T.Mesh(U.box, matBauGelo); capa.position.y = .55; capa.scale.set(1.4, 1.2, 1.05); g.add(capa); for (let i = 0; i < 4; i++) { const c = new T.Mesh(U.oct, matCristalNo); c.position.set(Math.cos(i * 1.6) * .7, .9 + (i % 2) * .3, Math.sin(i * 1.6) * .5); c.scale.set(.12, .3, .12); g.add(c); } glow(g, 0, .7, 0, 0x8fe3ff, 2); }
    else glow(g, 0, .8, 0, 0xffd27a, 1.4);
    obst(x, z, .6);
    const b = {id, tipo, x, z, g, tampa, capa, aberto: false, abrir() { this.aberto = true; tampa.rotation.x = -1.9; if (capa) capa.visible = false; }};
    baus.push(b); return b;
  }
  const BAUS = [
    ['b-bosque1', -30, -78], ['b-bosque2', 40, -88], ['b-bosque3', -84, -132, 'gelo'], ['b-bosque4', 28, -140], ['b-bosque5', -12, -132],
    ['b-campos1', 34, 74], ['b-campos2', -58, 90], ['b-campos3', 70, 132, 'gelo'], ['b-campos4', -26, 144],
    ['b-lago1', 84, -30], ['b-lago2', 132, 30], ['b-lago3', 110, -4, 'gelo'], ['b-lago4', 126, -60],
    ['b-montes1', -80, 50], ['b-montes2', -138, 60, 'gelo'], ['b-montes3', -118, -16], ['b-montes4', -140, -86, 'gelo'], ['b-montes5', -70, -56],
    ['b-covil1', -134, -110, 'gelo'], ['b-covil2', -110, -134],
  ];
  for (const [id, x0, z0, tipo] of BAUS) {
    let x = x0, z = z0;
    const ok = (x, z) => dentroCovil(x, z) || (noLago(x, z) ? id === 'b-lago3' : terrenoLivre(x, z, 2.5) && livreArvore(x, z, 1.8));
    for (let k = 0; k < 24 && !ok(x, z); k++) { x = x0 + Math.cos(k * 2.4) * (2 + k); z = z0 + Math.sin(k * 2.4) * (2 + k); }
    marcar(x, z, 1);
    bau(id, x, z, tipo);
  }

  // ---------------------------------------------------------------- mapa do mundo (imagem base)
  function mapaBase(px = 320) {
    const cv = document.createElement('canvas'); cv.width = cv.height = px;
    const q = cv.getContext('2d'), img = q.createImageData(px, px), cc = new T.Color(), S = LIMITE + 6;
    for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) {
      const x = -S + (i + .5) / px * 2 * S, z = -S + (j + .5) / px * 2 * S, h = altura(x, z);
      const gx = altura(x + 1.5, z) - altura(x - 1.5, z), gz = altura(x, z + 1.5) - altura(x, z - 1.5);
      corChao(x, z, h, Math.hypot(gx, gz) / 3, cc);
      if (noLago(x, z)) cc.setHex(0x9fd2ea);
      const sombra = 1 - Math.max(-.25, Math.min(.35, (gx + gz) * .06)) + Math.min(.12, h * .006);
      const k = (j * px + i) * 4;
      img.data[k] = Math.min(255, cc.r * 255 * sombra); img.data[k + 1] = Math.min(255, cc.g * 255 * sombra); img.data[k + 2] = Math.min(255, cc.b * 255 * sombra); img.data[k + 3] = 255;
    }
    q.putImageData(img, 0, 0);
    // árvores (pontinhos), estradas e a vila
    const p = (x, z) => [(x + S) / (2 * S) * px, (z + S) / (2 * S) * px];
    q.fillStyle = '#2f6b5f88';
    for (const l of pinheiros) for (const t of l) if (Math.max(Math.abs(t.x), Math.abs(t.z)) < S) { const [a, b] = p(t.x, t.z); q.fillRect(a - .8, b - .8, 1.6, 1.6); }
    q.strokeStyle = '#8a6f55'; q.lineWidth = px / 180; q.lineCap = 'round';
    for (const e of ESTRADAS) { q.beginPath(); e.forEach(([x, z], i) => { const [a, b] = p(x, z); i ? q.lineTo(a, b) : q.moveTo(a, b); }); q.stroke(); }
    const [vx, vz] = p(-VILA, -VILA); q.fillStyle = '#41576b'; q.fillRect(vx, vz, VILA * 2 / (2 * S) * px, VILA * 2 / (2 * S) * px);
    q.strokeStyle = '#b08a5a'; q.lineWidth = 1.5; q.strokeRect(vx, vz, VILA * 2 / (2 * S) * px, VILA * 2 / (2 * S) * px);
    return {canvas: cv, escala: S};
  }

  // ---------------------------------------------------------------- animação e corte por distância
  const tmp = new T.Vector3();
  let corteT = 0;
  const lotes = [];   // malhas fundidas pelo jogo (registrarLotes): somem quando a neblina já as esconde
  const grupoVivo = [];
  for (const g of vivo.children) grupoVivo.push({g, x: g.position.x, z: g.position.z, alc: 95});
  for (const a of altares) { const v = grupoVivo.find(k => k.x === a.x && k.z === a.z); if (v) v.alc = 170; }
  function tick(dt, t, olho, alcance) {
    corteT -= dt;
    if (corteT <= 0) {
      corteT = .25;
      for (const b of blocos) b.mesh.visible = Math.hypot(b.x - olho.x, b.z - olho.z) < Math.min(b.max, alcance) + BLOCO * .45;
      for (const l of lotes) l.m.visible = Math.hypot(l.x - olho.x, l.z - olho.z) - l.r < alcance;
      for (const v of grupoVivo) v.g.visible = Math.hypot(v.x - olho.x, v.z - olho.z) < Math.min(v.alc, alcance + 30);
      for (const n of nos) n.g.visible = n.ativo && Math.abs(n.x - olho.x) < 70 && Math.abs(n.z - olho.z) < 70;
      for (const b of baus) b.g.visible = Math.abs(b.x - olho.x) < 80 && Math.abs(b.z - olho.z) < 80;
    }
    for (const f of fogueiras) {
      if (Math.abs(f.x - olho.x) > 60 || Math.abs(f.z - olho.z) > 60) continue;
      f.chamas.forEach((m, i) => { m.scale.y = .55 + .25 * Math.sin(t * (9 + i * 3) + i) + .1 * Math.sin(t * 23 + i); m.rotation.y = t * (1 + i); });
      f.luz.scale.setScalar(4.2 + Math.sin(t * 11) * .5);
    }
    for (const a of altares) { a.cristal.rotation.y = t * (a.aceso ? 1.6 : .4); a.cristal.position.y = 2.2 + Math.sin(t * 2 + a.x) * .12; a.anel.rotation.z = t * .3; }
    if (moinho.pas) moinho.pas.rotation.z = t * .45;
    for (const b of covil.braseiros) b.forEach((m, i) => { m.scale.y = .7 + .3 * Math.sin(t * (8 + i * 2) + i); });
    for (const f of farois) if (f.aceso) f.cr.rotation.y = t * 2;
    for (const n of nos) if (n.g.visible && (n.tipo === 'cristal' || n.tipo === 'pedra')) n.g.children[1] && (n.g.children[1].rotation.y = t);
    if (covil.abrindo > 0) {
      covil.abrindo = Math.max(0, covil.abrindo - dt);
      covil.porta.position.y = -7.2 * (1 - covil.abrindo / 3);
    }
    void tmp;
  }

  return {
    terreno, gelo, estatico, vivo, altares, fogueiras, pontos, nos, baus, lanternas, farois, covil, runasCirco,
    excluidos: [terreno, gelo, vivo, ...blocos.map(b => b.mesh)],
    largoChao: null,
    barreira: barreiraCovil, dentroCovil, mapaBase, tick,
    registrarLotes(malhas) {
      for (const g of estatico.children) if (g.children.length) grupoVivo.push({g, x: g.position.x, z: g.position.z, alc: 115});
      for (const m of malhas) {
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
        const c = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld);
        if (Math.max(Math.abs(c.x), Math.abs(c.z)) < VILA - 12) continue;   // a vila fica sempre
        lotes.push({m, x: c.x, z: c.z, r: m.geometry.boundingSphere.radius});
      }
    },
    abrirCovil() { covil.aberto = true; covil.abrindo = 3; },
    acenderSelos(n) { covil.selos.forEach((s, i) => { s.s.material = i < n ? emis(0xc27cff, 2) : matAltarApagado; s.l.visible = i < n; }); },
    acenderRunas(on) { for (const r of runasCirco) r.material = on ? emis(0x9fe8ff, 1.8) : matAltarApagado; },
  };
}
