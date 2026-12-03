import * as T from './vendor/three-0.160.0.min.js';
import {mergeParts} from './geometry.js';

// Krampus: demônio-bode do folclore alpino. Corpo coberto de pelo desgrenhado, pernas de bode com cascos fendidos,
// chifres anelados, orelhas compridas, focinho com presas e língua, correntes e sinos na cintura,
// cesto de vime nas costas e vara de bétula na mão. Cada variante tem a sua paleta e os seus acessórios.
// Todas as peças rígidas de cada parte são fundidas numa geometria só e desenhadas com InstancedMesh
// (poucas chamadas de desenho, mesmo com muitos Krampus na tela).

const TAU = Math.PI * 2, UP = new T.Vector3(0, 1, 0);
const G = {
  sphere: new T.SphereGeometry(1, 12, 8), smooth: new T.SphereGeometry(1, 16, 11), low: new T.SphereGeometry(1, 7, 5),
  bead: new T.IcosahedronGeometry(1, 0), bead1: new T.IcosahedronGeometry(1, 1), gem: new T.OctahedronGeometry(1, 0),
  cone: new T.ConeGeometry(1, 1, 8), tuft: new T.ConeGeometry(1, 1, 5, 1, true), spike: new T.ConeGeometry(1, 1, 6),
  lock: new T.ConeGeometry(1, 1, 6, 1, true),
  link: new T.TorusGeometry(1, .32, 4, 8), ring: new T.TorusGeometry(1, .16, 5, 14),
  cyl: new T.CylinderGeometry(1, 1, 1, 10, 1), box: new T.BoxGeometry(1, 1, 1),
};
const scratch = new T.Object3D();

function randomStream(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}
const col = hex => new T.Color(hex);
function mix(a, b, t) { return col(a).lerp(col(b), t); }

function part(list, g, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  scratch.position.set(x, y, z); scratch.rotation.set(rx, ry, rz); scratch.scale.set(sx, sy, sz); scratch.updateMatrix();
  list.push({geometry: g, matrix: scratch.matrix.clone(), color: color.isColor ? color.clone() : col(color)});
}
function partQ(list, g, color, p, q, sx, sy, sz) {
  list.push({geometry: g, matrix: new T.Matrix4().compose(p, q, new T.Vector3(sx, sy, sz)), color: color.isColor ? color.clone() : col(color)});
}
const aim = d => new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
function painted(list, geometry) { list.push({geometry, matrix: new T.Matrix4(), color: col(0xffffff), useColors: true}); }

// Mecha de pelo: cone aberto que nasce na superfície e aponta para fora e para baixo.
function tuft(list, color, p, dir, len, rad) {
  const d = dir.clone().normalize();
  partQ(list, G.tuft, color, p.clone().addScaledVector(d, len * .45), aim(d), rad, len, rad * .75);
}
// Mecha achatada que deita sobre o corpo (a face larga fica paralela à superfície).
const basis = new T.Matrix4(), bx = new T.Vector3(), bz = new T.Vector3();
function lock(list, color, p, dir, normal, len, rad) {
  const d = dir.clone().normalize();
  bz.copy(normal).addScaledVector(d, -normal.dot(d)); if (bz.lengthSq() < 1e-4) bz.set(0, 0, 1); bz.normalize();
  bx.crossVectors(d, bz);
  basis.makeBasis(bx, d, bz).scale(new T.Vector3(rad, len, rad * .38));
  basis.setPosition(p.clone().addScaledVector(d, len * .42));
  list.push({geometry: G.lock, matrix: basis.clone(), color: color.isColor ? color.clone() : col(color)});
}
// Espalha mechas sobre um elipsoide (centro c, raios r). `keep` filtra pela posição e pela normal.
function furCoat(list, rand, {c, r, count, shades, len = [.1, .2], rad = [.04, .07], droop = .8, keep}) {
  const n = new T.Vector3(), p = new T.Vector3(), normal = new T.Vector3();
  for (let i = 0; i < count; i++) {
    const z = rand() * 2 - 1, a = rand() * TAU, s = Math.sqrt(1 - z * z);
    n.set(s * Math.cos(a), z, s * Math.sin(a));
    p.set(c[0] + n.x * r[0], c[1] + n.y * r[1], c[2] + n.z * r[2]);
    normal.set(n.x / r[0], n.y / r[1], n.z / r[2]).normalize();
    if (keep && !keep(p, normal)) continue;
    const dir = normal.clone().add(new T.Vector3(0, -droop, 0));
    if (dir.lengthSq() < .01) dir.set(0, -1, 0);
    lock(list, shades[Math.floor(rand() * shades.length)], p.clone().addScaledVector(normal, -.006),
      dir, normal, len[0] + rand() * (len[1] - len[0]), rad[0] + rand() * (rad[1] - rad[0]));
  }
}

// Tubo ao longo de uma curva, com raio e cor variáveis (chifres, cauda, língua, dedos, gravetos).
function tube(points, {radius, radial = 8, sections = 16, color, flat = 1}) {
  const curve = new T.CatmullRomCurve3(points.map(p => p.isVector3 ? p : new T.Vector3(...p)));
  const frames = curve.computeFrenetFrames(sections, false);
  const pos = [], cols = [], idx = [], c = new T.Color(), p = new T.Vector3();
  for (let j = 0; j <= sections; j++) {
    const t = j / sections, rr = radius(t, j), N = frames.normals[j], B = frames.binormals[j];
    curve.getPointAt(t, p); color(t, j, c);
    for (let k = 0; k < radial; k++) {
      const a = k / radial * TAU, cx = Math.cos(a) * rr * flat, cy = Math.sin(a) * rr;
      pos.push(p.x + N.x * cx + B.x * cy, p.y + N.y * cx + B.y * cy, p.z + N.z * cx + B.z * cy);
      cols.push(c.r, c.g, c.b);
      if (j < sections) { const q = j * radial + k, b = j * radial + (k + 1) % radial; idx.push(q, b, q + radial, b, b + radial, q + radial); }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Superfície de revolução com deslocamento em z por anel (tronco curvado) e cor por vértice.
function shell(rows, n, paint) {
  const pos = [], cols = [], idx = [], c = new T.Color();
  rows.forEach(([y, rx, rz, z = 0], i) => {
    for (let j = 0; j < n; j++) {
      const a = j / n * TAU, sx = Math.sin(a), cz = Math.cos(a);
      pos.push(sx * rx, y, cz * rz + z); paint(i, j, sx, cz, c); cols.push(c.r, c.g, c.b);
    }
  });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n;
    idx.push(a, b, a + n, b, b + n, a + n);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Oclusão ambiente "assada" nas cores: mais escuro perto do chão e embaixo das saliências.
function shade(geo, yBase = 0, top = 1.9, floor = .72) {
  const p = geo.attributes.position, n = geo.attributes.normal, c = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const h = Math.min(1, Math.max(0, (p.getY(i) + yBase) / top));
    const k = (floor + (1 - floor) * h * h * (3 - 2 * h)) * (.8 + .2 * (n.getY(i) * .5 + .5));
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  c.needsUpdate = true;
  return geo;
}

// Corrente de elos ao longo de uma curva: elos alternados a 90 graus.
function chain(list, points, color, {closed = false, links = 16, size = .05} = {}) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed);
  const p = new T.Vector3(), t = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3(), m = new T.Matrix4();
  for (let i = 0; i < links; i++) {
    const u = (i + .5) / links;
    curve.getPointAt(u, p); curve.getTangentAt(u, t);
    side.crossVectors(t, UP); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
    up.crossVectors(side, t).normalize();
    if (i % 2) m.makeBasis(t, side, up.clone().negate()); else m.makeBasis(t, up, side);
    m.scale(new T.Vector3(size * 1.45, size, size)).setPosition(p);
    list.push({geometry: G.link, matrix: m.clone(), color: col(color)});
  }
}

const bellGeo = new T.LatheGeometry([[.002, .112], [.04, .107], [.056, .085], [.06, .045], [.065, .012], [.078, -.008], [.082, -.02], [.072, -.024]]
  .map(([x, y]) => new T.Vector2(x, y)), 10);
function bell(list, color, x, y, z, s = 1, tilt = 0) {
  part(list, bellGeo, color, x, y, z, s, s, s, tilt, 0, 0);
  part(list, G.low, col(color).multiplyScalar(.35), x, y - .018 * s, z, .07 * s, .012 * s, .07 * s, tilt, 0, 0);
  part(list, G.low, 0x2c2420, x, y - .02 * s, z, .028 * s, .028 * s, .028 * s);
  part(list, G.ring, color, x, y + .115 * s, z, .022 * s, .022 * s, .022 * s, 0, Math.PI / 2, 0);
}

// Paletas: pelo, pelo claro (peito e franjas), pele escura, chifre (raiz e ponta), olhos e metal.
const palettes = {
  normal: {fur: 0x56403f, light: 0xa88a7c, skin: 0x3a2a2e, face: 0x6a4644, horn: [0x4a3c38, 0xe6d6b4], eye: 0xffb23a, metal: 0x6d6f78, gold: 0xe0a94a},
  fast: {fur: 0x2f6873, light: 0x7fb6b3, skin: 0x1f3d48, face: 0x3b6470, horn: [0x3a4a4c, 0xdfe6d2], eye: 0xfff07a, metal: 0x707a82, gold: 0xe0b24e},
  flying: {fur: 0x474b80, light: 0x9296c2, skin: 0x2c2c4e, face: 0x4a4b7a, horn: [0x3c3a52, 0xd9d4e8], eye: 0xff8f5a, metal: 0x6d6f86, gold: 0xd9a64c},
  ice: {fur: 0x6a5294, light: 0xcbb9e6, skin: 0x3a2e57, face: 0x63508a, horn: [0x5b86b8, 0xe8fbff], eye: 0x8ff4ff, metal: 0x9fc6e0, gold: 0xb8ecff},
  golem: {fur: 0x5f83a0, light: 0xb7dde8, skin: 0x3a5064, face: 0x587892, horn: [0x5d6d7a, 0xd7eef6], eye: 0xc9f6ff, metal: 0x8aa2b4, gold: 0xc4f6ff},
  phantom: {fur: 0x4f4a92, light: 0xa6c8dc, skin: 0x2f2d5c, face: 0x4d4b88, horn: [0x5a5b8c, 0xc9fff0], eye: 0x9dffdf, metal: 0x7f8fb0, gold: 0x9dffdf},
  king: {fur: 0x63396e, light: 0xc39cb7, skin: 0x3a2241, face: 0x6a3f6a, horn: [0x7a5a3a, 0xffe7a3], eye: 0xffd477, metal: 0xc9a14a, gold: 0xffd477},
};

const HIP = .8, SHOULDER = [.5, 1.47, .04], HEAD = [0, 1.79, .17];

function horn(side, pal, ridged = true) {
  const [hx, hy, hz] = HEAD;
  const pts = [[.09, .14, .02], [.17, .29, -.01], [.27, .45, -.08], [.33, .61, -.18], [.34, .75, -.3], [.29, .86, -.39], [.22, .9, -.41]]
    .map(([x, y, z]) => [hx + x * side, hy + y, hz + z]);
  const root = col(pal.horn[0]), tip = col(pal.horn[1]);
  return tube(pts, {
    sections: ridged ? 26 : 7, radial: ridged ? 9 : 5,
    radius: (t, j) => (.088 * Math.pow(1 - t, .8) + .007) * (ridged && t < .82 ? (j % 2 ? .93 : 1.07) : 1),
    color: (t, j, c) => c.copy(root).lerp(tip, Math.pow(t, .8)).multiplyScalar(ridged && t < .82 && j % 2 ? .72 : 1),
  });
}

function wingGeometry(side, pal, detailed = true) {
  // Asa de morcego: quatro "dedos" ósseos e membrana recortada entre eles.
  const tips = [[.42, .62, -.05], [1.12, .92, -.12], [1.52, .62, -.18], [1.42, .12, -.18], [1.0, -.22, -.12]];
  const elbow = [.38, .3, -.06], parts = [], pos = [], cols = [];
  const mem = col(pal.fur).lerp(col(pal.light), .35), memDark = col(pal.fur).multiplyScalar(.75);
  const sx = v => [v[0] * side, v[1], v[2]];
  for (let i = 0; i < tips.length - 1; i++) {
    const a = tips[i], b = tips[i + 1];
    const mid = [(a[0] + b[0]) / 2 * .78 + elbow[0] * .22, (a[1] + b[1]) / 2 * .78 + elbow[1] * .22, (a[2] + b[2]) / 2];
    for (const [p, q, r, shadeC] of [[elbow, a, mid, mem], [elbow, mid, b, memDark], [[0, .02, 0], elbow, b, mem]]) {
      // De longe a asa usa material de uma face só: repete o triângulo virado para o outro lado.
      for (const tri of detailed ? [[p, q, r]] : [[p, q, r], [p, r, q]])
        for (const v of tri) { pos.push(...sx(v)); cols.push(shadeC.r, shadeC.g, shadeC.b); }
    }
  }
  const membrane = new T.BufferGeometry();
  membrane.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  membrane.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  membrane.computeVertexNormals();
  painted(parts, membrane);
  const bone = col(pal.skin), claw = col(pal.horn[1]);
  painted(parts, tube([[0, .02, 0], sx(elbow)], {radius: () => .035, radial: detailed ? 6 : 4, sections: 2, color: (t, j, c) => c.copy(bone)}));
  for (const tip of tips) {
    painted(parts, tube([sx(elbow), sx(tip)], {radius: t => .028 * (1 - t) + .006, radial: detailed ? 5 : 3, sections: 3, color: (t, j, c) => c.copy(bone)}));
  }
  part(parts, G.spike, claw, ...sx([.42, .7, -.05]), .025, .1, .025, 0, 0, -side * .35);
  return mergeParts(parts);
}

const HEAD_SCALE = 1.2;
function grow(list, from) {
  const [hx, hy, hz] = HEAD;
  const m = new T.Matrix4().makeTranslation(hx, hy, hz).multiply(new T.Matrix4().makeScale(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE))
    .multiply(new T.Matrix4().makeTranslation(-hx, -hy, -hz));
  for (let i = from; i < list.length; i++) list[i] = {...list[i], matrix: m.clone().multiply(list[i].matrix)};
}

function modelParts(variant) {
  const pal = palettes[variant] || palettes.normal, rand = randomStream(variant.length * 977 + 31);
  const fur = col(pal.fur), light = col(pal.light), skin = col(pal.skin), face = col(pal.face);
  const furDark = fur.clone().multiplyScalar(.7), furMid = fur.clone().lerp(light, .3);
  const shades = [fur, furDark, furMid, fur], lightShades = [light, furMid, light.clone().multiplyScalar(.85)];
  const airborne = variant === 'flying' || variant === 'phantom';
  const basket = variant === 'normal', rod = variant === 'normal' || variant === 'fast' || variant === 'ice';
  const scepter = variant === 'king';
  const body = [], metal = [], eyes = [], arm = [], leg = [], tool = [], low = [];
  const [hx, hy, hz] = HEAD;

  // --- tronco curvado (peito para a frente), com peito e barriga mais claros
  const torsoRows = [[.72, .26, .22, 0], [.86, .36, .3, .01], [1.02, .41, .33, .03], [1.18, .45, .35, .07], [1.33, .48, .36, .1],
    [1.46, .47, .33, .11], [1.56, .4, .27, .1], [1.64, .25, .19, .12], [1.69, .1, .1, .14]];
  const torso = shell(torsoRows, 22, (i, j, sx, cz, c) => {
    const front = Math.max(0, cz) * (1 - Math.abs(sx) * .6);
    c.copy(fur).lerp(light, Math.min(1, front * front * (i > 1 && i < 7 ? 1.25 : .5)));
  });
  painted(body, torso);
  part(body, G.sphere, fur, 0, .86, 0, .37, .22, .3);                     // quadril
  // pelo desgrenhado: calças de bode, ombros, costas e juba no pescoço
  const keepBack = (p, n) => !(basket && n.z < -.25 && p.y > .95 && p.y < 1.55 && Math.abs(p.x) < .3);
  furCoat(body, rand, {c: [0, .9, .02], r: [.4, .2, .33], count: 64, shades, len: [.18, .32], rad: [.07, .11], droop: 2.2, keep: (p, n) => n.y < .55});
  furCoat(body, rand, {c: [0, 1.25, .06], r: [.46, .3, .35], count: 80, shades, len: [.12, .22], rad: [.065, .1], droop: 1.6, keep: keepBack});
  furCoat(body, rand, {c: [0, 1.52, .08], r: [.47, .14, .34], count: 54, shades: [...shades, furMid], len: [.16, .3], rad: [.08, .12], droop: 1.5, keep: keepBack});
  furCoat(body, rand, {c: [0, 1.17, .3], r: [.27, .26, .1], count: 26, shades: lightShades, len: [.1, .16], rad: [.05, .075], droop: 1.8, keep: (p, n) => n.z > .5});

  // --- cabeça de bode (montada em tamanho 1 e depois aumentada em torno do centro)
  const headFrom = body.length;
  part(body, G.smooth, face, hx, hy + .02, hz - .02, .2, .21, .2);                 // crânio
  part(body, G.smooth, face, hx, hy - .07, hz + .15, .11, .095, .17, -.25);        // focinho
  part(body, G.sphere, face.clone().lerp(light, .25), hx, hy - .13, hz + .16, .09, .045, .13, -.12); // mandíbula
  part(body, G.sphere, 0x1b1418, hx, hy - .015, hz + .31, .062, .045, .042, -.3);   // nariz
  for (const s of [-1, 1]) {
    part(body, G.low, 0x0c080a, hx + s * .024, hy - .02, hz + .345, .012, .009, .01);   // narinas
    part(body, G.sphere, furDark, hx + s * .085, hy + .085, hz + .16, .085, .03, .05, .12, 0, s * .42);   // sobrancelha franzida
    part(body, G.sphere, face, hx + s * .1, hy - .03, hz + .1, .085, .07, .08);        // bochecha
    // presas de cima e de baixo
    part(body, G.spike, 0xf1e6cc, hx + s * .045, hy - .135, hz + .28, .016, .07, .016, .25, 0, 0);
    part(body, G.spike, 0xe8dcc0, hx + s * .07, hy - .135, hz + .245, .012, .05, .012, Math.PI - .2, 0, 0);
    // orelhas compridas de bode, caídas para os lados
    part(body, G.sphere, fur, hx + s * .25, hy + .02, hz - .02, .05, .16, .035, .2, s * .3, s * 1.25);
    part(body, G.sphere, face.clone().lerp(col(0xc77b84), .45), hx + s * .255, hy + .015, hz + .005, .032, .12, .012, .2, s * .3, s * 1.25);
  }
  // boca, língua comprida (marca do Krampus) e barbicha
  part(body, G.low, 0x3a1218, hx, hy - .115, hz + .27, .06, .022, .05, -.15);
  painted(body, tube([[hx, hy - .115, hz + .28], [hx + .005, hy - .15, hz + .35], [hx + .02, hy - .22, hz + .37], [hx + .03, hy - .3, hz + .35]], {
    radius: t => .03 * (1 - t * .5), radial: 8, sections: 10, flat: 1.6,
    color: (t, j, c) => c.copy(col(0xb5303f)).lerp(col(0xe27a86), t * .7),
  }));
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - .5) * 1.4;
    tuft(body, i % 3 ? furMid : light, new T.Vector3(hx + Math.sin(a) * .07, hy - .17, hz + .2 + Math.cos(a) * .05),
      new T.Vector3(Math.sin(a) * .25, -1, .25), .16 + (i % 2) * .06, .035);
  }
  furCoat(body, rand, {c: [hx, hy + .06, hz - .04], r: [.2, .19, .2], count: 38, shades, len: [.09, .16], rad: [.05, .075], droop: .9,
    keep: (p, n) => n.z < .25 || n.y > .55});
  painted(body, horn(-1, pal)); painted(body, horn(1, pal));
  grow(body, headFrom);

  // --- cauda de bode com tufo na ponta
  painted(body, tube([[0, .95, -.26], [0, .9, -.42], [.03, .78, -.52], [.06, .66, -.55]], {
    radius: t => .04 * (1 - t * .5), radial: 7, sections: 8, color: (t, j, c) => c.copy(fur),
  }));
  for (let i = 0; i < 7; i++) tuft(body, i % 2 ? furDark : fur, new T.Vector3(.06, .66, -.55), new T.Vector3(Math.sin(i) * .4, -1, Math.cos(i) * .4), .14, .04);

  // --- correntes e sinos (metal)
  const belt = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; belt.push([Math.sin(a) * .43, .99 + .03 * Math.cos(a), Math.cos(a) * .36 + .03]); }
  chain(metal, belt, pal.metal, {closed: true, links: 26, size: .042});
  chain(metal, [[-.36, 1.52, .2], [-.2, 1.42, .36], [0, 1.26, .43], [.2, 1.1, .42], [.38, 1.0, .3]], pal.metal, {links: 15, size: .04});
  bell(metal, pal.gold, -.16, .91, .39, 1.05, .15); bell(metal, pal.gold, .02, .88, .42, 1.25, .1); bell(metal, pal.gold, .2, .92, .38, .95, .15);
  if (variant === 'king') {   // coroa do Rei dos Cristais entre os chifres
    const crownFrom = metal.length;
    part(metal, G.cyl, pal.gold, hx, hy + .21, hz - .03, .17, .07, .16);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; part(metal, G.spike, pal.gold, hx + Math.sin(a) * .16, hy + .3, hz - .03 + Math.cos(a) * .15, .035, .14, .035); }
    grow(metal, crownFrom);
  }

  // --- cesto de vime nas costas, cheio de varas
  if (basket) {
    const wick = col(0xa07445), wickDark = col(0x6c4a2b);
    const b = [];
    painted(b, shell([[-.22, .18, .15], [-.1, .21, .17], [.05, .23, .18], [.2, .25, .19], [.24, .26, .2]], 16,
      (i, j, sx, cz, c) => c.copy((i + j) % 2 ? wick : wickDark)));
    part(b, G.sphere, wickDark, 0, -.22, 0, .18, .03, .15);
    part(b, G.ring, 0x8a6038, 0, .24, 0, .26, .2, .5, Math.PI / 2, 0, 0);
    for (let i = 0; i < 6; i++) part(b, G.cyl, 0x6b5a4a, (i - 2.5) * .05, .38 + (i % 3) * .05, (i % 2 - .5) * .1, .012, .35 + (i % 3) * .08, .012, (i % 2 - .5) * .25, 0, (i - 2.5) * .08);
    const m = new T.Matrix4().compose(new T.Vector3(0, 1.22, -.5), new T.Quaternion().setFromEuler(new T.Euler(.18, 0, 0)), new T.Vector3(1, 1, 1));
    for (const q of b) body.push({...q, matrix: m.clone().multiply(q.matrix)});
    for (const s of [-1, 1]) painted(body, tube([[s * .16, 1.42, -.42], [s * .2, 1.6, -.15], [s * .22, 1.55, .2], [s * .2, 1.3, .38]], {
      radius: () => .018, radial: 5, sections: 10, color: (t, j, c) => c.copy(col(0x4a2e22)),
    }));
  }

  // --- olhos que brilham (material sem iluminação)
  const eyeC = col(pal.eye), eyeHot = col(pal.eye).lerp(col(0xffffff), .45);
  for (const s of [-1, 1]) {
    part(eyes, G.low, eyeC, hx + s * .082, hy + .035, hz + .175, .045, .03, .02, 0, s * .35, -s * .25);
    part(eyes, G.low, eyeHot, hx + s * .082, hy + .037, hz + .186, .025, .017, .012, 0, s * .35, -s * .25);
    part(eyes, G.low, 0x120a08, hx + s * .084, hy + .035, hz + .193, .007, .024, .006, 0, s * .35, 0);
  }
  grow(eyes, 0);

  // --- braço (pivô no ombro): pelo, antebraço, pulseira, mão com garras
  part(arm, G.sphere, fur, 0, -.04, 0, .17, .18, .17);
  part(arm, G.cyl, fur, 0, -.2, .015, .13, .36, .12, .08, 0, 0);
  furCoat(arm, rand, {c: [0, -.18, .01], r: [.15, .22, .14], count: 36, shades, len: [.12, .22], rad: [.06, .09], droop: 2});
  part(arm, G.cyl, furDark, 0, -.48, .06, .1, .3, .095, .25, 0, 0);
  furCoat(arm, rand, {c: [0, -.46, .06], r: [.1, .14, .1], count: 18, shades: [furDark, fur], len: [.09, .15], rad: [.05, .07], droop: 2.4});
  part(arm, G.ring, pal.gold, 0, -.6, .1, .1, .1, .12, Math.PI / 2 + .25, 0, 0);
  part(arm, G.sphere, skin, 0, -.72, .13, .095, .08, .065, .3, 0, 0);
  for (let f = 0; f < 4; f++) {
    const x = (f - 1.5) * .04, sp = (f - 1.5) * .12;
    painted(arm, tube([[x, -.74, .15], [x * 1.3, -.82, .18], [x * 1.5, -.88, .17]], {radius: t => .02 * (1 - t * .3), radial: 5, sections: 4, color: (t, j, c) => c.copy(skin)}));
    part(arm, G.spike, 0xe7dbbd, x * 1.55, -.92, .165, .014, .07, .014, Math.PI + .25, 0, sp);
  }
  painted(arm, tube([[.06, -.71, .16], [.09, -.76, .22], [.08, -.8, .25]], {radius: () => .018, radial: 5, sections: 3, color: (t, j, c) => c.copy(skin)}));
  part(arm, G.spike, 0xe7dbbd, .075, -.83, .265, .012, .055, .012, Math.PI - .4, 0, 0);

  // --- perna de bode (pivô no quadril): coxa peluda, canela para trás, jarrete, quartela e casco fendido
  const hoof = col(0x241d22);
  part(leg, G.sphere, fur, 0, -.13, .04, .17, .24, .19, -.3, 0, 0);
  furCoat(leg, rand, {c: [0, -.18, .04], r: [.17, .2, .18], count: 30, shades, len: [.14, .24], rad: [.045, .07], droop: 1.8});
  painted(leg, tube([[0, -.3, .1], [0, -.42, .04], [0, -.56, -.07]], {radius: t => .09 - t * .03, radial: 9, sections: 5, color: (t, j, c) => c.copy(furDark)}));
  part(leg, G.sphere, skin, 0, -.56, -.07, .065, .07, .065);
  painted(leg, tube([[0, -.56, -.07], [0, -.66, -.02], [0, -.73, .03]], {radius: () => .052, radial: 8, sections: 4, color: (t, j, c) => c.copy(skin)}));
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; tuft(leg, i % 2 ? fur : furDark, new T.Vector3(Math.sin(a) * .05, -.66, -.01 + Math.cos(a) * .05), new T.Vector3(Math.sin(a), -1.6, Math.cos(a)), .1, .035); }
  for (const s of [-1, 1]) part(leg, G.sphere, hoof, s * .036, -.765, .075, .042, .042, .085, 0, s * .12, 0);
  part(leg, G.cyl, hoof.clone().lerp(skin, .5), 0, -.745, .045, .072, .03, .07);

  // --- vara de bétula (mão direita) ou cetro do rei
  if (rod) {
    const birch = variant === 'ice' ? col(0xbfe7ff) : col(0x8a7a66), birchDark = variant === 'ice' ? col(0x79b6dd) : col(0x4e4034);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU, ox = Math.cos(a) * .02, oz = Math.sin(a) * .02, fan = (i - 3) * .035;
      painted(tool, tube([[ox, -.62, .06 + oz], [ox + fan * .3, -.8, .3 + oz], [ox + fan, -.92, .62], [ox + fan * 1.6, -.98, .86 + oz]], {
        radius: t => .016 * (1 - t * .65), radial: 4, sections: 7, color: (t, j, c) => c.copy(j % 3 ? birch : birchDark),
      }));
    }
    part(tool, G.cyl, 0xb3243a, 0, -.7, .16, .03, .07, .03, 1.15, 0, 0);
  }
  if (scepter) {
    painted(tool, tube([[0, -.62, .02], [0, -.75, .35], [0, -.86, .7]], {radius: () => .022, radial: 7, sections: 4, color: (t, j, c) => c.copy(col(pal.gold))}));
    part(tool, G.sphere, pal.gold, 0, -.87, .72, .045, .045, .045);
    part(tool, G.gem, 0xffe29a, 0, -.92, .8, .06, .12, .06, -.45, .4, 0);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; part(tool, G.spike, pal.gold, Math.cos(a) * .045, -.9 + Math.sin(a) * .02, .76 + Math.sin(a) * .03, .012, .07, .012, -.45, 0, Math.cos(a) * .6); }
  }

  // --- modelo de longe (poucos polígonos)
  part(low, G.bead1, fur, 0, 1.18, .06, .44, .5, .36);
  part(low, G.bead1, fur, 0, .88, 0, .36, .22, .3);
  const lowHead = low.length;
  part(low, G.bead1, face, hx, hy, hz, .2, .21, .21);
  part(low, G.bead, face, hx, hy - .07, hz + .15, .1, .09, .16, -.25);
  part(low, G.bead, furMid, 0, 1.18, .3, .2, .24, .1);
  painted(low, horn(-1, pal, false)); painted(low, horn(1, pal, false));
  for (const s of [-1, 1]) {
    part(low, G.bead, eyeHot, hx + s * .082, hy + .035, hz + .17, .045, .03, .03);
    part(low, G.bead, fur, s * .25, hy + .02, hz - .02, .05, .15, .04, 0, 0, s * 1.25);
  }
  grow(low, lowHead);
  for (const s of [-1, 1]) {
    part(low, G.bead1, fur, s * SHOULDER[0], 1.2, .06, .14, .34, .14);
    part(low, G.bead, skin, s * SHOULDER[0], .8, .14, .09, .12, .08);
    part(low, G.bead1, fur, s * .2, .64, .04, .17, .2, .18);
    part(low, G.bead, skin, s * .2, .25, -.04, .07, .22, .07, .2);
    part(low, G.bead, hoof, s * .2, .05, .06, .08, .06, .11);
  }
  part(low, G.bead, pal.gold, .02, .88, .42, .07, .07, .07);
  if (basket) part(low, G.cyl, 0x8a6038, 0, 1.22, -.5, .22, .46, .17, .18, 0, 0);

  const geometry = {
    body: shade(mergeParts(body)), metal: mergeParts(metal), eyes: mergeParts(eyes),
    arm: shade(mergeParts(arm), SHOULDER[1]), leg: shade(mergeParts(leg), HIP), far: shade(mergeParts(low)),
  };
  if (tool.length) geometry.tool = mergeParts(tool);
  if (airborne) {
    geometry.wingL = wingGeometry(-1, pal); geometry.wingR = wingGeometry(1, pal);
    const far = [];
    for (const s of [-1, 1]) far.push({geometry: wingGeometry(s, pal, false), color: col(0xffffff), useColors: true, matrix: new T.Matrix4().makeTranslation(s * .22, 1.45, -.22)});
    far.push({geometry: geometry.far, color: col(0xffffff), useColors: true, matrix: new T.Matrix4()});
    const merged = mergeParts(far); geometry.far.dispose(); geometry.far = merged;
  }
  return geometry;
}

function contactMaterial() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const q = c.getContext('2d'), grad = q.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(22,32,50,.72)'); grad.addColorStop(.45, 'rgba(30,44,64,.42)');
  grad.addColorStop(1, 'rgba(35,48,68,0)'); q.fillStyle = grad; q.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false});
}

export function krampusRenderer(scene, capacity) {
  const common = new T.MeshStandardMaterial({vertexColors: true, roughness: .9});
  const shiny = new T.MeshStandardMaterial({vertexColors: true, roughness: .38, metalness: .45});
  const membrane = new T.MeshStandardMaterial({vertexColors: true, roughness: .72, side: T.DoubleSide});
  const eyeMaterial = new T.MeshBasicMaterial({vertexColors: true});
  const sets = new Map(), all = [], root = new T.Object3D(), joint = new T.Object3D(), combined = new T.Matrix4();
  const frustum = new T.Frustum(), projection = new T.Matrix4(), bound = new T.Sphere();
  function instances(g, material, slots, shadows) {
    const mesh = new T.InstancedMesh(g, material, slots);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false;
    mesh.castShadow = shadows; mesh.receiveShadow = shadows; mesh.matrixAutoUpdate = false;
    all.push(mesh); scene.add(mesh); return mesh;
  }
  const contact = instances(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), contactMaterial(), capacity, false);
  function forVariant(type) {
    if (!sets.has(type)) {
      const batches = {};
      for (const [name, geo] of Object.entries(modelParts(type))) {
        const material = name.startsWith('wing') ? membrane : name === 'eyes' ? eyeMaterial : name === 'metal' ? shiny : common;
        batches[name] = instances(geo, material, name === 'arm' || name === 'leg' ? capacity * 2 : capacity, name !== 'eyes');
      }
      sets.set(type, batches);
    }
    return sets.get(type);
  }
  function place(batch, x, y, z, rx = 0, ry = 0, rz = 0) {
    joint.position.set(x, y, z); joint.rotation.set(rx, ry, rz); joint.scale.setScalar(1); joint.updateMatrix();
    combined.multiplyMatrices(root.matrix, joint.matrix);
    batch.setMatrixAt(batch.count++, combined);
  }
  return function drawEnemies(enemies, cam, time, detailDistance) {
    cam.updateWorldMatrix(true, false);
    projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    for (const mesh of all) mesh.count = 0;
    for (const e of enemies) {
      const u = e.userData, p = e.position, size = u.scale;
      bound.center.set(p.x, p.y + 1.3 * size, p.z); bound.radius = 2 * size + 1;
      if (!frustum.intersectsSphere(bound)) continue;
      const type = u.kind?.id || (u.flying ? 'flying' : u.fast ? 'fast' : 'normal'), batches = forVariant(type);
      const sway = u.stride || 0;
      root.position.set(p.x, (u.chao ?? 0) + .045, p.z); root.rotation.set(0, e.rotation.y, 0);
      const footprint = size * (u.flying ? 1.16 : 1.42);
      root.scale.set(footprint, 1, footprint * .77); root.updateMatrix();
      contact.setMatrixAt(contact.count++, root.matrix);
      // Passada: o corpo sobe e desce e balança um pouco; quem voa paira.
      const bob = u.flying ? Math.sin(time * 3 + (u.phase || 0)) * .08 : Math.abs(Math.sin(sway)) * .045;
      root.position.set(p.x, p.y + bob * size, p.z);
      root.rotation.set(u.flying ? .12 : .04, e.rotation.y, u.flying ? 0 : Math.sin(sway) * .035);
      root.scale.setScalar(size); root.updateMatrix();
      const cutoff = detailDistance + (u.nearModel ? 1.1 : 0);
      u.nearModel = !!u.boss || cam.position.distanceToSquared(p) <= cutoff * cutoff;
      if (!u.nearModel) {
        batches.far.setMatrixAt(batches.far.count++, root.matrix); continue;
      }
      for (const name of ['body', 'metal', 'eyes']) batches[name].setMatrixAt(batches[name].count++, root.matrix);
      const [ax, ay, az] = SHOULDER;
      for (const s of [-1, 1]) {
        const swing = Math.sin(sway) * s * .55;
        place(batches.arm, s * ax, ay, az, swing - .08, 0, s * .1);
        if (s > 0 && batches.tool) place(batches.tool, s * ax, ay, az, swing - .08, 0, s * .1);
        place(batches.leg, s * .2, HIP, .02, u.flying ? .35 + s * Math.sin(time * 2) * .1 : -Math.sin(sway) * s * .6);
        if (batches.wingL) place(s < 0 ? batches.wingL : batches.wingR, s * .22, 1.45, -.22, 0, s * (Math.sin(time * 8 + (u.phase || 0)) * .65 - .2));
      }
    }
    for (const mesh of all) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

// Varinha mágica em primeira pessoa: cabo torneado de madeira escura com filete dourado em espiral,
// anéis e pomo dourados, raminho de azevinho e quatro garras que seguram o cristal lapidado.
export function winterWand(camera) {
  const wand = new T.Group(), mount = new T.Group(), shell = [];
  camera.add(wand); wand.add(mount);
  // O cabo sai do canto inferior direito em direção à mira.
  mount.position.set(.32, -.30, -.60);
  mount.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-.27, .32, -.91).normalize());
  const gold = 0xe4b65e, wood = 0x5b2f2c;
  const profile = [[.0, -.34], [.045, -.335], [.06, -.31], [.05, -.285], [.038, -.27], [.044, -.24], [.04, -.2], [.036, -.1],
    [.04, 0], [.044, .1], [.05, .2], [.056, .245], [.046, .26]].map(([x, y]) => new T.Vector2(x, y));
  const handle = new T.LatheGeometry(profile, 18);
  shell.push({geometry: handle, matrix: new T.Matrix4(), color: col(wood)});
  // filete em espiral
  const helix = [];
  const radiusAt = y => {   // raio do cabo nesta altura (interpolado no perfil torneado)
    for (let i = 1; i < profile.length; i++) if (profile[i].y >= y) {
      const a = profile[i - 1], b = profile[i], t = (y - a.y) / (b.y - a.y || 1); return a.x + (b.x - a.x) * t;
    }
    return profile[profile.length - 1].x;
  };
  for (let i = 0; i <= 48; i++) { const t = i / 48, y = -.23 + t * .42, a = t * TAU * 2.5, rr = radiusAt(y) + .0015; helix.push([Math.cos(a) * rr, y, Math.sin(a) * rr]); }
  painted(shell, tube(helix, {radius: () => .004, radial: 5, sections: 96, color: (t, j, c) => c.copy(col(gold))}));
  for (const y of [-.285, -.24, .2]) { const r = radiusAt(y); part(shell, G.ring, gold, 0, y, 0, r, r, r * 1.2, Math.PI / 2); }
  part(shell, G.smooth, gold, 0, -.345, 0, .034, .034, .034);
  // copa dourada e garras
  const cup = new T.LatheGeometry([[.03, .24], [.06, .27], [.085, .3], [.095, .32], [.088, .335]].map(([x, y]) => new T.Vector2(x, y)), 18);
  shell.push({geometry: cup, matrix: new T.Matrix4(), color: col(gold)});
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .3, ca = Math.cos(a), sa = Math.sin(a);
    painted(shell, tube([[ca * .085, .32, sa * .085], [ca * .11, .4, sa * .11], [ca * .095, .48, sa * .095], [ca * .045, .55, sa * .045]], {
      radius: t => .013 * (1 - t * .6), radial: 6, sections: 10, color: (t, j, c) => c.copy(col(0xf0cd80)),
    }));
    part(shell, G.low, 0xfff0c2, ca * .045, .553, sa * .045, .012, .012, .012);
  }
  // azevinho no colar do cabo
  for (const [a, tilt] of [[.4, .9], [1.6, -.8]]) part(shell, G.sphere, 0x2e7a4d, Math.cos(a) * .07, .215, Math.sin(a) * .07, .05, .012, .022, 0, -a, tilt);
  for (let i = 0; i < 3; i++) part(shell, G.low, 0xd32b3c, .055 + i * .012, .232 + (i % 2) * .012, .045 - i * .015, .014, .014, .014);
  const mesh = new T.Mesh(mergeParts(shell), new T.MeshStandardMaterial({vertexColors: true, roughness: .42, metalness: .35}));
  mount.add(mesh);
  const crystalGroup = new T.Group(); mount.add(crystalGroup); crystalGroup.position.y = .433;
  const gem = new T.LatheGeometry([[0, -.16], [.07, -.05], [.09, -.01], [.085, .03], [.055, .1], [.022, .16], [0, .18]].map(([x, y]) => new T.Vector2(x, y)), 8);
  const crystal = new T.Mesh(gem, new T.MeshStandardMaterial({color: 0x9eeaff, flatShading: true}));
  crystal.rotation.y = .4; crystalGroup.add(crystal);
  return {wand, crystal};
}
