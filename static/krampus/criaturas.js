// Criaturas do mundo aberto: lobo de gelo, lobo alfa, boneco de neve bravo, duende travesso, yeti, golem de gelo,
// golem ancestral e ovelha. Mesmo estilo dos moradores (peças fundidas com sombra "assada" nas cores).
// Cada parte que se mexe (pernas, braços, cauda) é uma malha própria; o desenho usa InstancedMesh, então
// dez lobos custam o mesmo número de chamadas de desenho que um só.
import * as T from './vendor/three-0.160.0.min.js';
import {mergeParts} from './geometry.js';
import {kit, G, shade} from './figurantes.js?v=20261203r';

const TAU = Math.PI * 2;
const DODE = new T.DodecahedronGeometry(1, 0), ICO = new T.IcosahedronGeometry(1, 0), OCT = new T.OctahedronGeometry(1);
const fundir = (parts, top) => shade(mergeParts(parts), top);
function semSombra(parts) {   // olhos e núcleos brilhantes: sem escurecer
  return mergeParts(parts);
}

// ------------------------------------------------------------------ modelos
function lobo(alfa = false) {
  const pelo = alfa ? 0xd3dde8 : 0x8fa1b5, claro = alfa ? 0xf6f9fc : 0xe3ebf2, escuro = alfa ? 0x8f9dae : 0x4d5b6c, olho = alfa ? 0x9fdcff : 0x8ff3ff;
  const k = kit(), {add, along, tube} = k;
  add(G.sphere, pelo, 0, .68, 0, .3, .29, .58);
  add(G.sphere, claro, 0, .62, .36, .24, .27, .24);
  add(G.sphere, claro, 0, .55, -.02, .22, .15, .45);
  add(G.sphere, pelo, 0, .7, -.4, .27, .27, .28);
  for (let i = 0; i < 8; i++) add(G.low, i % 2 ? escuro : pelo, 0, .94 - Math.abs(i - 3.5) * .012, -.48 + i * .13, .1, .08, .13, -.5, 0, 0);
  along('cyl', pelo, [0, .76, .4], [0, .93, .6], .18, .14);
  for (let i = 0; i < 9; i++) { const a = -.3 + i / 8 * (Math.PI + .6); add(G.low, i % 2 ? claro : pelo, Math.cos(a) * .19, .8 + Math.sin(a) * .14, .42, .1, .1, .12, -.6, 0, 0); }
  add(G.sphere, pelo, 0, .99, .72, .17, .16, .19);
  add(G.sphere, pelo, 0, .94, .9, .09, .08, .15);
  add(G.sphere, claro, 0, .885, .87, .08, .045, .12);
  add(G.sphere, 0x1a1d24, 0, .955, 1.035, .036, .03, .03);
  for (const s of [-1, 1]) {
    add(G.cone, escuro, s * .09, 1.16, .66, .055, .15, .045, -.15, 0, s * .28);
    add(G.cone, claro, s * .088, 1.14, .675, .03, .09, .02, -.15, 0, s * .28);
    add(G.cone, 0xffffff, s * .035, .875, .975, .012, .045, .012, Math.PI);
    add(G.box, escuro, s * .072, 1.062, .86, .085, .02, .02, 0, s * .3, s * .38);
  }
  if (alfa) for (let i = 0; i < 6; i++) add(G.cone, 0xbfefff, (i % 2 - .5) * .12, 1.0 + (i % 3) * .03, -.35 + i * .13, .05, .3 - Math.abs(i - 2.5) * .03, .05, -.35, 0, (i % 2 - .5) * .5);
  const corpo = fundir(k.parts, 1.2);
  const ok = kit(); for (const s of [-1, 1]) ok.add(G.sphere, olho, s * .078, 1.02, .855, .036, .028, .018, 0, s * .35, 0);
  const pk = kit();
  pk.along('cyl', pelo, [0, 0, 0], [0, -.32, .02], .08, .062);
  pk.along('cyl', escuro, [0, -.32, .02], [0, -.56, 0], .058, .045);
  pk.add(G.sphere, escuro, 0, -.6, .04, .068, .045, .088);
  const ck = kit();
  ck.tube(pelo, [[0, 0, 0], [0, .06, -.22], [0, -.06, -.46], [0, -.22, -.6]], .075, 7);
  ck.add(G.sphere, claro, 0, -.27, -.64, .08, .1, .08);
  return {
    corpo, olhos: semSombra(ok.parts), geos: {perna: fundir(pk.parts, .1), cauda: fundir(ck.parts, .2)},
    membros: [
      {geo: 'perna', piv: [-.15, .62, .34], fase: 0, amp: .65, tipo: 'perna'}, {geo: 'perna', piv: [.15, .62, .34], fase: Math.PI, amp: .65, tipo: 'perna'},
      {geo: 'perna', piv: [-.15, .64, -.38], fase: Math.PI, amp: .65, tipo: 'perna'}, {geo: 'perna', piv: [.15, .64, -.38], fase: 0, amp: .65, tipo: 'perna'},
      {geo: 'cauda', piv: [0, .8, -.6], tipo: 'cauda'},
    ],
    altura: 1.2, quadrupede: true, sombra: [.9, 1.5],
  };
}

function boneco() {
  const neve = 0xf4f8fb, carvao = 0x1b1b22, verm = 0xc0283a;
  const k = kit(), {add, hoop, tube} = k;
  add(G.sphere, neve, 0, .5, 0, .52, .48, .52);
  add(G.sphere, neve, 0, 1.18, 0, .38, .36, .38);
  add(G.sphere, neve, 0, 1.7, 0, .27, .26, .27);
  for (const s of [-1, 1]) add(G.box, carvao, s * .095, 1.825, .225, .11, .028, .03, .25, 0, s * .45);
  add(G.cone, 0xf08a2a, 0, 1.69, .36, .045, .24, .045, Math.PI / 2);
  for (let i = 0; i < 5; i++) add(G.low, carvao, (i - 2) * .048, 1.585 - (i - 2) ** 2 * .009, .245 - Math.abs(i - 2) * .01, .022, .022, .022);
  for (let i = 0; i < 3; i++) add(G.low, carvao, 0, 1.0 + i * .14, .365 - i * .015, .04, .04, .03);
  for (let i = 0; i < 2; i++) add(G.low, carvao, 0, .45 + i * .16, .51 - i * .02, .045, .045, .03);
  hoop(verm, [0, 1.46, 0], [0, 1, 0], .27, .6);
  for (let i = 0; i < 4; i++) add(G.box, i % 2 ? 0xf4f1ea : verm, .13, 1.36 - i * .07, .27, .08, .07, .03, .1, 0, .12);
  add(G.cyl, carvao, 0, 1.9, -.01, .27, .03, .27, -.18);
  add(G.cyl, carvao, 0, 2.06, -.04, .17, .3, .17, -.18);
  add(G.cyl, verm, 0, 1.945, -.02, .175, .05, .175, -.18);
  for (let i = 0; i < 6; i++) add(G.low, 0xdfe8ee, Math.cos(i) * .45, .08, Math.sin(i) * .45, .16, .08, .16);
  const corpo = fundir(k.parts, 2.1);
  const ok = kit(); for (const s of [-1, 1]) ok.add(G.sphere, 0xff4d3a, s * .09, 1.75, .235, .038, .038, .02);
  const braco = s => {
    const bk = kit();
    bk.tube(0x5a3a26, [[0, 0, 0], [s * .24, .1, .02], [s * .48, .22, .05]], .026, 5);
    bk.tube(0x5a3a26, [[s * .3, .13, .03], [s * .38, .28, .06]], .016, 4);
    bk.tube(0x5a3a26, [[s * .44, .2, .05], [s * .56, .3, .02]], .014, 4);
    return fundir(bk.parts, .4);
  };
  return {
    corpo, olhos: semSombra(ok.parts), geos: {bracoD: braco(1), bracoE: braco(-1)},
    membros: [{geo: 'bracoD', piv: [.33, 1.25, 0], tipo: 'braco', lado: 1}, {geo: 'bracoE', piv: [-.33, 1.25, 0], tipo: 'braco', lado: -1}],
    altura: 2, pula: true, sombra: [1.1, 1.1],
  };
}

function duende() {
  const pele = 0xa9c98c, tunica = 0x2f7a4a, verm = 0xb3243a, marrom = 0x5a3a26;
  const k = kit(), {add, hoop, tube, along} = k;
  add(G.sphere, tunica, 0, .5, 0, .21, .25, .18);
  hoop(marrom, [0, .42, 0], [0, 1, 0], .2, .4);
  add(G.box, 0xe0b354, 0, .42, .19, .06, .05, .02);
  add(G.box, verm, .1, .58, .14, .08, .08, .02, 0, .5, .2); add(G.box, 0xd8a13a, -.08, .48, .16, .07, .06, .02, 0, -.4, -.3);
  add(G.sphere, pele, 0, .86, .02, .19, .17, .17);
  add(G.cone, pele, 0, .84, .26, .04, .16, .04, Math.PI / 2 - .2);
  for (const s of [-1, 1]) { add(G.cone, pele, s * .24, .9, -.01, .035, .28, .025, 0, 0, -s * 1.2); add(G.low, 0x6d8a55, s * .14, .95, .13, .03, .012, .01, 0, 0, s * .4); }
  tube(0x3a1a1a, [[-.08, .79, .15], [-.03, .765, .17], [.03, .765, .17], [.08, .79, .15]], .012, 4);
  for (let i = 0; i < 3; i++) add(G.box, 0xfaf6ea, (i - 1) * .03, .775, .168, .018, .02, .008);
  add(G.cone, verm, 0, 1.12, -.04, .17, .42, .17, -.32);
  add(G.cyl, 0xf4f1ea, 0, .98, .01, .185, .05, .185, -.2);
  add(G.sphere, 0xf1c75c, 0, 1.3, -.16, .045, .045, .045);
  add(G.sphere, 0x8a6a4a, 0, .62, -.22, .17, .2, .14);
  along('cyl', 0x6b4f35, [0, .8, -.22], [0, .86, -.2], .05, .04);
  for (let i = 0; i < 4; i++) add(G.cyl, 0xf1c75c, (i - 1.5) * .05, .83, -.2 + (i % 2) * .03, .04, .01, .04, .4);
  const corpo = fundir(k.parts, 1.3);
  const ok = kit(); for (const s of [-1, 1]) ok.add(G.sphere, 0xffe066, s * .07, .9, .155, .032, .032, .015);
  const pk = kit(); pk.along('cyl', 0x3a2a3a, [0, 0, 0], [0, -.24, 0], .045, .04); pk.add(G.sphere, marrom, 0, -.27, .04, .055, .04, .09); pk.add(G.cone, marrom, 0, -.25, .14, .025, .1, .025, Math.PI / 2 - .6);
  const braco = s => { const bk = kit(); bk.along('cyl', tunica, [0, 0, 0], [s * .04, -.2, .03], .05, .042); bk.add(G.sphere, pele, s * .045, -.24, .04, .045, .045, .045); return fundir(bk.parts, .3); };
  return {
    corpo, olhos: semSombra(ok.parts), geos: {perna: fundir(pk.parts, .1), bracoD: braco(1), bracoE: braco(-1)},
    membros: [
      {geo: 'perna', piv: [-.08, .29, 0], fase: 0, amp: .8, tipo: 'perna'}, {geo: 'perna', piv: [.08, .29, 0], fase: Math.PI, amp: .8, tipo: 'perna'},
      {geo: 'bracoD', piv: [.2, .62, 0], fase: Math.PI, tipo: 'braco', lado: 1}, {geo: 'bracoE', piv: [-.2, .62, 0], fase: 0, tipo: 'braco', lado: -1},
    ],
    altura: 1.3, sombra: [.6, .6],
  };
}

function yeti() {
  const pelo = 0xeef3f8, sombra = 0xc9d6e2, pele = 0x7f95b5, chifre = 0x5a6070;
  const k = kit(), {add, tube} = k;
  add(G.sphere, pelo, 0, 1.5, 0, .62, .7, .5);
  add(G.sphere, 0xdce6ef, 0, 1.36, .22, .46, .5, .32);
  add(G.sphere, pelo, 0, 1.96, -.05, .72, .38, .46);
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4, y = .95 + (i % 10) * .12, r = .58 - Math.abs(y - 1.5) * .25;
    add(G.low, i % 3 ? pelo : sombra, Math.cos(a) * r, y, Math.sin(a) * r * .8, .14, .18, .12, Math.sin(a) * .4, a, 0);
  }
  add(G.sphere, pelo, 0, 2.33, .16, .31, .3, .31);
  add(G.sphere, pele, 0, 2.28, .37, .2, .18, .1);
  add(G.box, 0x62779a, 0, 2.39, .44, .28, .065, .07, .25);
  add(G.box, 0x2a1a22, 0, 2.16, .455, .17, .06, .03);
  for (const s of [-1, 1]) {
    add(G.cone, 0xffffff, s * .065, 2.21, .468, .022, .07, .02, Math.PI);
    tube(chifre, [[s * .18, 2.5, .12], [s * .32, 2.62, .08], [s * .38, 2.8, -.02]], .05, 6);
    add(G.sphere, pelo, s * .3, 2.38, .1, .09, .12, .08);
  }
  const corpo = fundir(k.parts, 2.9);
  const ok = kit(); for (const s of [-1, 1]) ok.add(G.sphere, 0x8ff3ff, s * .085, 2.32, .465, .038, .03, .016);
  const braco = s => {
    const bk = kit();
    bk.along('cyl', pelo, [0, 0, 0], [s * .06, -.72, .06], .22, .18);
    bk.along('cyl', pelo, [s * .06, -.72, .06], [s * .05, -1.22, .18], .18, .15);
    for (let i = 0; i < 6; i++) bk.add(G.low, i % 2 ? sombra : pelo, s * (.05 + Math.cos(i) * .12), -.3 - i * .15, .05 + Math.sin(i) * .1, .12, .14, .1);
    bk.add(G.sphere, pele, s * .05, -1.35, .2, .2, .2, .21);
    for (let i = 0; i < 3; i++) bk.add(G.cone, 0xe6eef5, s * .05 + (i - 1) * .08, -1.5, .3, .025, .08, .025, 2.6);
    return fundir(bk.parts, .4);
  };
  const pk = kit(); pk.along('cyl', pelo, [0, 0, 0], [0, -.55, .05], .24, .2); pk.add(G.sphere, pele, 0, -.74, .12, .21, .11, .3);
  return {
    corpo, olhos: semSombra(ok.parts), geos: {perna: fundir(pk.parts, .2), bracoD: braco(1), bracoE: braco(-1)},
    membros: [
      {geo: 'perna', piv: [-.3, .85, 0], fase: 0, amp: .5, tipo: 'perna'}, {geo: 'perna', piv: [.3, .85, 0], fase: Math.PI, amp: .5, tipo: 'perna'},
      {geo: 'bracoD', piv: [.66, 1.95, 0], fase: Math.PI, tipo: 'braco', lado: 1}, {geo: 'bracoE', piv: [-.66, 1.95, 0], fase: 0, tipo: 'braco', lado: -1},
    ],
    altura: 2.9, sombra: [1.6, 1.4],
  };
}

function golem(ancestral = false) {
  const rocha = ancestral ? 0x58657a : 0x6f8597, gelo = 0xbfe8ff, neve = 0xf2f8fc, brilho = ancestral ? 0xffd27a : 0x7fe8ff;
  const k = kit(), {add} = k;
  add(DODE, rocha, 0, 1.3, 0, .62, .6, .48, .2, .3, 0);
  add(ICO, gelo, 0, 1.36, .28, .42, .38, .2, 0, .2, 0);
  add(DODE, rocha, 0, .86, 0, .46, .3, .38, 0, .7, 0);
  add(DODE, rocha, 0, 1.98, .08, .26, .24, .24, .3, 0, 0);
  add(G.cap, neve, 0, 2.08, .08, .25, .13, .25);
  for (const s of [-1, 1]) {
    add(DODE, gelo, s * .64, 1.7, 0, .3, .28, .3, s, 0, 0);
    add(G.cap, neve, s * .64, 1.86, 0, .26, .12, .26);
    for (let i = 0; i < 3; i++) add(G.cone, gelo, s * (.55 + i * .07), 1.98 + i * .05, -.12 + i * .08, .07, .38 + i * .08, .07, -.2, 0, -s * (.25 + i * .15));
  }
  if (ancestral) {
    for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 2.2; add(G.cone, 0xd8f4ff, Math.sin(a) * .22, 2.3 + Math.cos(a) * .05, .08 - Math.cos(a) * .05, .05, .32 + (i % 2) * .15, .05, -.1, 0, -a * .5); }
    for (let i = 0; i < 10; i++) { const a = i * 2.1; add(DODE, 0x4a5568, Math.cos(a) * .55, .9 + (i % 4) * .3, Math.sin(a) * .42, .14, .12, .14, a, a, 0); }
    for (let i = 0; i < 5; i++) add(G.cone, gelo, (i - 2) * .2, 1.6 - Math.abs(i - 2) * .08, -.45, .09, .6, .09, -.6, 0, (i - 2) * .2);
  }
  const corpo = fundir(k.parts, 2.4);
  const ok = kit();
  for (const s of [-1, 1]) ok.add(G.box, brilho, s * .1, 2.0, .3, .07, .04, .02);
  ok.add(OCT, brilho, 0, 1.36, .44, .12, .16, .06);
  if (ancestral) for (let i = 0; i < 4; i++) ok.add(G.box, brilho, (i - 1.5) * .18, 1.05, .38, .05, .12, .02);
  const braco = s => {
    const bk = kit();
    bk.add(DODE, rocha, s * .04, -.3, 0, .22, .3, .22, 0, s, 0);
    bk.add(DODE, gelo, s * .05, -.75, .05, .25, .3, .25, .5, 0, 0);
    bk.add(DODE, rocha, s * .05, -1.12, .08, .32, .28, .32, 0, .4, 0);
    bk.add(G.cap, neve, s * .05, -.55, 0, .2, .08, .2);
    return fundir(bk.parts, .4);
  };
  const pk = kit(); pk.add(DODE, rocha, 0, -.3, 0, .22, .3, .22); pk.add(G.box, rocha, 0, -.66, .08, .3, .2, .4);
  return {
    corpo, olhos: semSombra(ok.parts), geos: {perna: fundir(pk.parts, .2), bracoD: braco(1), bracoE: braco(-1)},
    membros: [
      {geo: 'perna', piv: [-.28, .76, 0], fase: 0, amp: .4, tipo: 'perna'}, {geo: 'perna', piv: [.28, .76, 0], fase: Math.PI, amp: .4, tipo: 'perna'},
      {geo: 'bracoD', piv: [.78, 1.62, 0], fase: Math.PI, tipo: 'braco', lado: 1}, {geo: 'bracoE', piv: [-.78, 1.62, 0], fase: 0, tipo: 'braco', lado: -1},
    ],
    altura: 2.5, sombra: [1.4, 1.2],
  };
}

function ovelha() {
  const la = 0xf3f1ea, cara = 0x3a3432;
  const k = kit(), {add, hoop} = k;
  add(G.sphere, la, 0, .62, 0, .36, .3, .48);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, y = .55 + (i % 4) * .08; add(G.low, i % 3 ? la : 0xe2ded2, Math.cos(a) * .32, y, Math.sin(a) * .42, .16, .15, .16); }
  add(G.sphere, cara, 0, .74, .5, .12, .14, .16, -.3);
  add(G.low, la, 0, .88, .45, .12, .08, .12);
  for (const s of [-1, 1]) { add(G.sphere, cara, s * .13, .78, .45, .08, .03, .05, 0, 0, s * .5); add(G.low, 0xffffff, s * .06, .79, .6, .025, .025, .015); add(G.low, 0x111111, s * .062, .79, .615, .014, .014, .01); }
  hoop(0xb3243a, [0, .63, .42], [0, .5, 1], .13, .35);
  add(G.sphere, 0xf1c75c, 0, .52, .5, .045, .05, .045);
  const corpo = fundir(k.parts, 1);
  const pk = kit(); pk.along('cyl', cara, [0, 0, 0], [0, -.36, 0], .045, .04);
  return {
    corpo, olhos: null, geos: {perna: fundir(pk.parts, .05)},
    membros: [
      {geo: 'perna', piv: [-.14, .37, .26], fase: 0, amp: .5, tipo: 'perna'}, {geo: 'perna', piv: [.14, .37, .26], fase: Math.PI, amp: .5, tipo: 'perna'},
      {geo: 'perna', piv: [-.14, .37, -.26], fase: Math.PI, amp: .5, tipo: 'perna'}, {geo: 'perna', piv: [.14, .37, -.26], fase: 0, amp: .5, tipo: 'perna'},
    ],
    altura: 1, quadrupede: true, sombra: [.8, 1],
  };
}

export const MODELOS = {lobo: () => lobo(false), alfa: () => lobo(true), boneco, duende, yeti, golem: () => golem(false), ancestral: () => golem(true), ovelha};

// ------------------------------------------------------------------ desenho instanciado
function sombraContato() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const q = c.getContext('2d'), g = q.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(22,32,50,.7)'); g.addColorStop(.5, 'rgba(30,44,64,.38)'); g.addColorStop(1, 'rgba(35,48,68,0)');
  q.fillStyle = g; q.fillRect(0, 0, 64, 64);
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map: tx, transparent: true, depthWrite: false});
}

/**
 * Cada objeto desenhado é um Object3D com position, rotation.y e userData:
 * {tipo, scale, stride (passada), anim (0..1 do golpe), animTipo ('golpe'|'arremesso'|'pancada'|'uivo'), chao (altura do chão)}
 */
export function criaturasRenderer(scene, capacidade = 24) {
  const material = new T.MeshStandardMaterial({vertexColors: true, roughness: .85});
  const brilho = new T.MeshBasicMaterial({vertexColors: true, toneMapped: false});
  const tipos = new Map(), todas = [];
  const raiz = new T.Object3D(), junta = new T.Object3D(), m = new T.Matrix4();
  const frustum = new T.Frustum(), proj = new T.Matrix4(), esfera = new T.Sphere();
  function inst(geo, mat, n, sombra = true) {
    const im = new T.InstancedMesh(geo, mat, n); im.count = 0; im.frustumCulled = false; im.matrixAutoUpdate = false;
    im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.castShadow = sombra; im.receiveShadow = sombra; scene.add(im); todas.push(im); return im;
  }
  const contato = inst(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sombraContato(), capacidade * 2, false);
  function lotes(tipo) {
    if (!tipos.has(tipo)) {
      const d = MODELOS[tipo]();
      const l = {d, corpo: inst(d.corpo, material, capacidade), olhos: d.olhos ? inst(d.olhos, brilho, capacidade, false) : null, membros: {}};
      for (const [nome, geo] of Object.entries(d.geos)) l.membros[nome] = inst(geo, material, capacidade * d.membros.filter(x => x.geo === nome).length);
      tipos.set(tipo, l);
    }
    return tipos.get(tipo);
  }
  function colocar(im, px, py, pz, rx, ry, rz) {
    junta.position.set(px, py, pz); junta.rotation.set(rx, ry, rz); junta.updateMatrix();
    m.multiplyMatrices(raiz.matrix, junta.matrix);
    if (im.count < im.instanceMatrix.count) im.setMatrixAt(im.count++, m);
  }
  return function desenhar(lista, cam, t) {
    cam.updateWorldMatrix(true, false);
    proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(proj);
    for (const im of todas) im.count = 0;
    for (const o of lista) {
      const u = o.userData, l = lotes(u.tipo), d = l.d, p = o.position, s = u.scale || 1;
      esfera.center.set(p.x, p.y + d.altura * s * .5, p.z); esfera.radius = d.altura * s + .6;
      if (!frustum.intersectsSphere(esfera) || l.corpo.count >= capacidade) continue;
      const passo = u.stride || 0, chao = u.chao ?? p.y;
      raiz.position.set(p.x, chao + .03, p.z); raiz.rotation.set(0, o.rotation.y, 0); raiz.scale.set(d.sombra[0] * s, 1, d.sombra[1] * s); raiz.updateMatrix();
      contato.setMatrixAt(contato.count++, raiz.matrix);
      let bob = d.quadrupede ? Math.abs(Math.sin(passo)) * .04 : Math.abs(Math.sin(passo)) * .05;
      if (d.pula) bob = Math.abs(Math.sin(passo * .5)) * .22;
      const golpe = u.anim > 0 ? Math.sin(Math.min(1, u.anim) * Math.PI) : 0;
      let incl = 0;
      if (u.animTipo === 'uivo') incl = -.45 * golpe;
      if (u.animTipo === 'pancada') incl = .25 * golpe;
      if (u.animTipo === 'salto') bob += golpe * .8;
      raiz.position.set(p.x, p.y + bob * s, p.z); raiz.rotation.set(incl + (d.pula ? Math.sin(passo * .5) * .05 : 0), o.rotation.y, Math.sin(passo) * .03);
      raiz.scale.setScalar(s); raiz.updateMatrix();
      l.corpo.setMatrixAt(l.corpo.count++, raiz.matrix);
      if (l.olhos) l.olhos.setMatrixAt(l.olhos.count++, raiz.matrix);
      for (const mb of d.membros) {
        const im = l.membros[mb.geo], [x, y, z] = mb.piv;
        if (mb.tipo === 'perna') colocar(im, x, y, z, Math.sin(passo + mb.fase) * mb.amp * (u.parado ? .15 : 1), 0, 0);
        else if (mb.tipo === 'cauda') colocar(im, x, y, z, .2, Math.sin(t * 7 + (u.fase || 0)) * .45, 0);
        else {
          let rx = Math.sin(passo + (mb.fase || 0)) * .35, rz = -mb.lado * .12;
          if (golpe > 0) {
            if (u.animTipo === 'arremesso' && mb.lado > 0) rx = -2.6 * golpe;
            else if (u.animTipo === 'pancada') { rx = -2.4 * golpe; rz = -mb.lado * .35 * golpe; }
            else if (u.animTipo === 'golpe') rx = (mb.lado > 0 ? -1.9 : -.6) * golpe;
            else if (u.animTipo === 'uivo') rz = -mb.lado * 1.2 * golpe;
          }
          colocar(im, x, y, z, rx, 0, rz);
        }
      }
    }
    for (const im of todas) { im.visible = im.count > 0; if (im.visible) im.instanceMatrix.needsUpdate = true; }
  };
}
