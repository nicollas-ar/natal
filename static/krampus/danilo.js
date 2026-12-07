// Danilo (líder do grupo de jovens), os jovens e as gaiolas de gelo.
// O modelo do Danilo vem do repositório nicollas-ar/danilo (avatar.html), adaptado para o jogo:
// mesma forma, menos polígonos e peças fundidas por parte do corpo (poucas chamadas de desenho no celular).
import * as T from './vendor/three-0.160.0.min.js';
import {mergeParts} from './geometry.js';
import {criarFigurante} from './figurantes.js?v=20261203s';

const SPHERE = new T.SphereGeometry(1, 18, 12);
const LOW_SPHERE = new T.SphereGeometry(1, 12, 8);

function colorMat(hex) {
  return new T.MeshStandardMaterial({color: hex, roughness: .8});
}

// Funde os filhos diretos (malhas) de um grupo em uma só malha com cores por vértice.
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
    const m = new T.Mesh(mergeParts(list), new T.MeshStandardMaterial({
      vertexColors: true, roughness, side: kind === 'double' ? T.DoubleSide : T.FrontSide,
    }));
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
}

function builder() {
  const cache = new Map();
  const mat = (hex, side) => {
    const key = hex + ':' + (side || 0);
    if (!cache.has(key)) {
      const m = colorMat(hex);
      if (side) m.side = side;
      cache.set(key, m);
    }
    return cache.get(key);
  };
  function mesh(geo, hex, p, x = 0, y = 0, z = 0, side) {
    const o = new T.Mesh(geo, mat(hex, side));
    o.position.set(x, y, z);
    p.add(o);
    return o;
  }
  function ell(p, hex, x, y, z, a, b, c, geo = SPHERE) {
    const o = mesh(geo, hex, p, x, y, z);
    o.scale.set(a, b, c);
    return o;
  }
  function tube(p, hex, pts, r = .012) {
    const curve = new T.CatmullRomCurve3(pts.map(v => new T.Vector3(...v)));
    return mesh(new T.TubeGeometry(curve, Math.max(10, pts.length * 4), r, 6, false), hex, p);
  }
  function limb(p, hex, a, b, r1, r2) {
    const av = new T.Vector3(...a), bv = new T.Vector3(...b), d = bv.clone().sub(av);
    const o = mesh(new T.CylinderGeometry(r2, r1, d.length(), 14, 1), hex, p);
    o.position.copy(av.add(bv).multiplyScalar(.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return o;
  }
  function rings(p, hex, rows, n = 32, side) {
    const v = [], idx = [];
    for (const [y, rx, rz, z = 0] of rows)
      for (let j = 0; j < n; j++) {
        const a = j * 2 * Math.PI / n;
        v.push(Math.sin(a) * rx, y, Math.cos(a) * rz + z);
      }
    for (let i = 0; i < rows.length - 1; i++)
      for (let j = 0; j < n; j++) {
        const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n;
        idx.push(a, b, c, b, d, c);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return mesh(g, hex, p, 0, 0, 0, side);
  }
  return {mesh, ell, tube, limb, rings};
}

export function criarDanilo(escala = .58) {
  const {mesh, ell, tube, limb, rings} = builder();
  const SKIN = 0xba8667, WARM = 0xb57d62, LIP = 0x92584e, HAIR = 0x201a19, HAIR2 = 0x302622, BEARD = 0x332723;
  const WHITE = 0xe9e6dd, SEAM = 0xd0cdc5, PANTS = 0x303e4e, SHOE = 0x191e24, SOLE = 0xaaa9a3;
  const IRIS = 0x4c3327, PUPIL = 0x171312, SCLERA = 0xe9dfd4, GOLD = 0x9d7946, DARK = 0x211d1a, BLACK = 0x19212b;

  const root = new T.Group();
  const model = new T.Group();
  model.scale.setScalar(escala);
  root.add(model);

  // corpo: camiseta, calça jeans e tênis
  rings(model, WHITE, [[1.45, .01, .01], [1.45, .36, .21], [1.57, .38, .22], [1.78, .36, .22], [2.02, .43, .25], [2.24, .49, .25], [2.35, .42, .21], [2.43, .19, .14], [2.44, .01, .01]]);
  ell(model, PANTS, 0, 1.44, 0, .37, .18, .22);
  const collar = mesh(new T.TorusGeometry(.172, .027, 8, 28), SEAM, model, 0, 2.409, .015);
  collar.rotation.x = Math.PI / 2;
  collar.scale.y = .85;
  ell(model, SKIN, 0, 2.45, 0, .15, .22, .145);
  for (const s of [-1, 1]) {
    const x = s * .19;
    limb(model, PANTS, [x, 1.47, 0], [x * 1.12, .83, .015], .19, .15);
    ell(model, PANTS, x * 1.12, .83, .015, .15, .18, .16);
    limb(model, PANTS, [x * 1.12, .87, .015], [x * 1.22, .20, 0], .145, .107);
    tube(model, BLACK, [[x + s * .158, 1.36, .02], [x + s * .15, 1.0, .015], [x * 1.22 + s * .10, .25, .02]], .008);
    ell(model, SHOE, x * 1.22, .145, .10, .145, .125, .255);
    ell(model, SOLE, x * 1.22, .06, .105, .15, .045, .265);
  }
  // braços (grupos separados para animar)
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new T.Group();
    a.position.set(s * .435, 2.27, 0);
    model.add(a);
    a.rotation.z = s * .13;
    limb(a, WHITE, [0, .015, 0], [s * .11, -.32, 0], .185, .151);
    ell(a, WHITE, 0, -.025, 0, .18, .18, .19);
    limb(a, SEAM, [s * .10, -.29, 0], [s * .12, -.33, 0], .154, .154);
    limb(a, SKIN, [s * .12, -.31, 0], [s * .14, -.58, 0], .127, .105);
    ell(a, SKIN, s * .14, -.58, 0, .108, .12, .105);
    limb(a, SKIN, [s * .14, -.57, 0], [s * .13, -.94, .025], .102, .067);
    ell(a, SKIN, s * .13, -1.02, .026, .086, .132, .064);
    for (let j = 0; j < 4; j++)
      ell(a, SKIN, s * .13 + (j - 1.5) * .036, -1.095 - (1 - Math.abs(j - 1.5) / 2) * .018, .03, .022, .065, .026, LOW_SPHERE);
    ell(a, SKIN, s * .058, -1.0, .065, .029, .067, .032, LOW_SPHERE).rotation.z = -s * .4;
    arms.push({a, s});
  }
  // cordão com cruz
  tube(model, DARK, [[-.145, 2.42, .115], [-.20, 2.31, .24], [-.12, 2.12, .254], [0, 2.03, .26], [.12, 2.12, .254], [.20, 2.31, .24], [.145, 2.42, .115]], .012);
  mesh(new T.BoxGeometry(.025, .105, .018), GOLD, model, 0, 1.99, .278);
  mesh(new T.BoxGeometry(.070, .024, .018), GOLD, model, 0, 2.005, .28);

  // cabeça
  const head = new T.Group();
  head.position.set(0, 2.76, 0);
  model.add(head);
  const profile = [[-.32, .085, .115, .015], [-.29, .17, .17, .025], [-.22, .24, .205, .015], [-.12, .285, .234, 0], [0, .29, .245, 0], [.13, .285, .24, -.012], [.24, .265, .222, -.025], [.33, .20, .18, -.035], [.38, .075, .08, -.035], [.39, .001, .001, -.035]];
  rings(head, SKIN, profile);
  for (const s of [-1, 1]) {
    ell(head, SKIN, s * .292, -.015, -.012, .061, .11, .065, LOW_SPHERE);
    ell(head, WARM, s * .321, -.015, .019, .025, .064, .032, LOW_SPHERE);
    ell(head, SKIN, s * .14, .004, .212, .12, .09, .052);
    ell(head, WARM, s * .119, .081, .223, .115, .045, .036).rotation.z = s * .06;
    const eye = ell(head, SCLERA, s * .118, .061, .247, .079, .032, .023);
    eye.rotation.y = s * .16;
    ell(head, IRIS, s * .118, .060, .267, .029, .029, .012, LOW_SPHERE);
    ell(head, PUPIL, s * .118, .060, .277, .015, .019, .006, LOW_SPHERE);
    tube(head, DARK, [[s * .046, .064, .25], [s * .085, .086, .267], [s * .137, .087, .267], [s * .193, .063, .23]], .009);
    tube(head, HAIR, [[s * .047, .139, .244], [s * .088, .154, .258], [s * .147, .151, .25], [s * .21, .126, .215]], .021);
  }
  ell(head, SKIN, 0, .024, .245, .054, .10, .058);
  ell(head, SKIN, 0, -.058, .289, .064, .046, .053);
  for (const s of [-1, 1]) {
    ell(head, WARM, s * .045, -.072, .269, .035, .025, .035, LOW_SPHERE);
    ell(head, DARK, s * .035, -.089, .286, .014, .008, .010, LOW_SPHERE);
  }
  // barba (superfície que acompanha o rosto)
  {
    const v = [], idx = [], N = 40, M = 12;
    for (let i = 0; i <= M; i++)
      for (let j = 0; j <= N; j++) {
        const a = -Math.PI * .78 + Math.PI * 1.56 * j / N;
        const top = -.105 + .125 * Math.pow(Math.abs(Math.sin(a)), 2.5);
        const y = -.305 + (top + .305) * i / M;
        let k = 0;
        while (k < profile.length - 2 && profile[k + 1][0] < y) k++;
        const A = profile[k], B = profile[k + 1], t = (y - A[0]) / (B[0] - A[0]);
        const rx = T.MathUtils.lerp(A[1], B[1], t) + .012, rz = T.MathUtils.lerp(A[2], B[2], t) + .013, z = T.MathUtils.lerp(A[3], B[3], t);
        v.push(Math.sin(a) * rx, y, Math.cos(a) * rz + z);
      }
    for (let i = 0; i < M; i++)
      for (let j = 0; j < N; j++) {
        const a = i * (N + 1) + j, b = a + 1, c = a + N + 1;
        idx.push(a, b, c, b, c + 1, c);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    mesh(g, BEARD, head, 0, 0, 0, T.DoubleSide);
  }
  ell(head, SKIN, 0, -.154, .244, .078, .049, .026);
  tube(head, LIP, [[-.067, -.151, .251], [-.03, -.157, .27], [0, -.154, .274], [.03, -.157, .27], [.067, -.151, .251]], .012);
  for (const s of [-1, 1]) tube(head, BEARD, [[s * .006, -.108, .273], [s * .037, -.117, .266], [s * .078, -.135, .25]], .023);
  // cabelo
  ell(head, HAIR, 0, .223, -.045, .287, .186, .247);
  ell(head, HAIR, 0, .14, -.145, .28, .19, .15);
  for (const s of [-1, 1]) {
    ell(head, HAIR, s * .258, .13, -.045, .049, .154, .16);
    ell(head, BEARD, s * .265, -.028, .03, .035, .078, .085);
  }
  let seed = 2026;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 70; i++) {
    const phi = rand() * Math.PI * 2, theta = rand() * 1.14;
    const x = .275 * Math.sin(theta) * Math.cos(phi), y = .22 + .18 * Math.cos(theta), z = -.035 + .225 * Math.sin(theta) * Math.sin(phi);
    const r = .03 + rand() * .036;
    ell(head, i % 5 === 0 ? HAIR2 : HAIR, x, y, z, r, r * (1.2 + rand() * .65), r * .88, LOW_SPHERE).rotation.set(rand() * .8, rand() * 3, rand() * .8 - .4);
  }
  for (let i = 0; i < 18; i++) {
    const x = -.235 + i * .026, y = .278 + .035 * Math.cos(x * 8);
    ell(head, i % 4 ? HAIR : HAIR2, x, y, .154 + rand() * .035, .042, .075 + rand() * .025, .046, LOW_SPHERE).rotation.z = -.3;
  }

  bake(model);
  bake(head);
  for (const {a} of arms) bake(a);

  // poses: normal, acena, preocupado, aponta, comemora
  function animar(t, pose = 'normal') {
    const alvo = {
      normal: [[.13, 0], [.13, 0], 0],
      acena: [[.13, 0], [2.05 + .2 * Math.sin(t * 10), 0], 0],
      preocupado: [[.13, 0], [2.45, -.75], .14],
      aponta: [[.13, 0], [.32, -1.42], 0],
      comemora: [[2.55 + .15 * Math.sin(t * 9), 0], [2.55 + .15 * Math.sin(t * 9 + 1), 0], -.08],
    }[pose] || [[.13, 0], [.13, 0], 0];
    arms.forEach(({a, s}, i) => {
      const [z, x] = alvo[0 === i ? 0 : 1];
      const zz = s * (z + Math.sin(t * 1.3) * .014), xx = x + Math.sin(t * .9 + s) * .018;
      a.rotation.z += (zz - a.rotation.z) * .18;
      a.rotation.x += (xx - a.rotation.x) * .18;
    });
    head.rotation.y = Math.sin(t * .7) * .04;
    head.rotation.x += (alvo[2] + Math.sin(t * .8) * .012 - head.rotation.x) * .15;
    model.position.y = pose === 'comemora' ? Math.abs(Math.sin(t * 6)) * .12 : 0;
  }

  root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  // Troca pelo modelo feito no Blender (modelos/danilo.glb) assim que carregar; se falhar, fica o modelo de formas.
  carregarVisualGLB(root, model, escala).catch(() => {});
  return {root, head, arms, animar, altura: 3.2 * escala};
}

// Lê um .glb direto (sem depender de GLTFLoader): cabeçalho, JSON, buffer binário, malhas, materiais e hierarquia.
async function lerGLB(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('não é um GLB');
  let off = 12, json = null, bin = null;
  while (off < buf.byteLength) {
    const len = dv.getUint32(off, true), tipo = dv.getUint32(off + 4, true);
    const dados = buf.slice(off + 8, off + 8 + len);
    if (tipo === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(dados));
    else if (tipo === 0x004E4942) bin = dados;
    off += 8 + len;
  }
  const tamanhos = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4};
  const acessor = i => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView];
    const n = tamanhos[a.type], inicio = (v.byteOffset || 0) + (a.byteOffset || 0);
    const TA = a.componentType === 5126 ? Float32Array : a.componentType === 5125 ? Uint32Array : Uint16Array;
    return new TA(bin.slice(inicio, inicio + a.count * n * TA.BYTES_PER_ELEMENT));
  };
  const materiais = (json.materials || []).map(m => {
    const pbr = m.pbrMetallicRoughness || {};
    return new T.MeshStandardMaterial({
      color: new T.Color().fromArray(pbr.baseColorFactor || [1, 1, 1, 1]),
      roughness: pbr.roughnessFactor ?? .8, metalness: 0,
    });
  });
  const malhas = json.meshes.map(m => m.primitives.map(p => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(acessor(p.attributes.POSITION), 3));
    if (p.attributes.NORMAL !== undefined) g.setAttribute('normal', new T.BufferAttribute(acessor(p.attributes.NORMAL), 3));
    if (p.indices !== undefined) g.setIndex(new T.BufferAttribute(acessor(p.indices), 1));
    if (p.attributes.NORMAL === undefined) g.computeVertexNormals();
    return {geometria: g, material: materiais[p.material] || new T.MeshStandardMaterial({color: 0x888888})};
  }));
  const nos = json.nodes.map(n => {
    const o = new T.Group();
    if (n.matrix) o.matrix.fromArray(n.matrix).decompose(o.position, o.quaternion, o.scale);
    else {
      if (n.translation) o.position.fromArray(n.translation);
      if (n.rotation) o.quaternion.fromArray(n.rotation);
      if (n.scale) o.scale.fromArray(n.scale);
    }
    if (n.mesh !== undefined) for (const {geometria, material} of malhas[n.mesh]) {
      const m = new T.Mesh(geometria, material);
      m.castShadow = m.receiveShadow = true;
      o.add(m);
    }
    return o;
  });
  json.nodes.forEach((n, i) => (n.children || []).forEach(c => nos[i].add(nos[c])));
  const cena = new T.Group();
  for (const i of json.scenes[json.scene || 0].nodes) cena.add(nos[i]);
  return cena;
}

async function carregarVisualGLB(root, model, escala) {
  const cena = await lerGLB(new URL('./modelos/danilo.glb', import.meta.url));
  // O modelo do Blender tem ~1,75 m de altura; o de formas tinha 3,2 unidades x escala.
  cena.scale.setScalar(3.2 * escala / 1.75);
  model.visible = false;
  root.add(cena);
}

// Jovem do grupo: roupa de inverno (casaco com barra de pelo, gorro com pompom e cachecol), no estilo dos moradores.
export function criarJovem({cor, pele, cabelo, longo = false, calca = 0x2f3d55}) {
  const escuro = new T.Color(cor).multiplyScalar(.72).getHex();
  return criarFigurante({
    casaco: cor, barra: 0xf4f1ea, calca, bota: 0x3a2c26, pele, cabelo, penteado: longo ? 'longo' : 'curto',
    chapeu: 'gorro', chapeuCor: escuro, chapeuBarra: 0xf4f1ea, cachecol: [0xf4f1ea, escuro], luvas: escuro, escala: .9,
  });
}

// Gaiola de gelo: base de gelo sextavada com blocos quebrados, barras cristalinas tortas, coroa de pontas de gelo
// e um feixe de luz para ser vista de longe.
export function criarGaiola() {
  const g = new T.Group();
  const gelo = new T.MeshStandardMaterial({color: 0xbfe8ff, roughness: .2, metalness: .1, transparent: true, opacity: .62, emissive: 0x3b7ea8, emissiveIntensity: .4});
  const geloFirme = new T.MeshStandardMaterial({color: 0xd9f3ff, roughness: .3, metalness: .05, emissive: 0x2f6f9a, emissiveIntensity: .3, flatShading: true});
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); g.add(m); return m;
  };
  const hex = new T.CylinderGeometry(1, 1, 1, 6), lasca = new T.OctahedronGeometry(1, 0), ponta = new T.ConeGeometry(1, 1, 5);
  add(hex, geloFirme, 0, .1, 0, .86, .2, .86, 0, .26, 0);
  add(hex, geloFirme, 0, .22, 0, .76, .08, .76, 0, .26, 0);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) {   // blocos de gelo em volta da base
    const a = i / 9 * Math.PI * 2 + rnd() * .3, r = .85 + rnd() * .15;
    add(lasca, geloFirme, Math.cos(a) * r, .12, Math.sin(a) * r, .16 + rnd() * .1, .22 + rnd() * .2, .14 + rnd() * .1, rnd(), rnd() * 3, rnd() * .6);
  }
  const barra = new T.CylinderGeometry(.05, .065, 1, 6);
  for (let i = 0; i < 9; i++) {   // barras cristalinas, cada uma levemente torta
    const a = i / 9 * Math.PI * 2, x = Math.cos(a) * .64, z = Math.sin(a) * .64;
    const b = add(barra, gelo, x, 1.13, z, 1, 1.86, 1, Math.sin(i * 2.1) * .05, a, Math.cos(i * 1.7) * .05);
    add(ponta, geloFirme, x * 1.04, .55 + (i % 3) * .35, z * 1.04, .035, .14, .035, 0, 0, Math.PI);
    b.castShadow = true;
  }
  for (const y of [.3, 2.05]) add(new T.TorusGeometry(.66, .07, 6, 18), geloFirme, 0, y, 0, 1, 1, 1, Math.PI / 2, 0, 0);
  add(hex, geloFirme, 0, 2.12, 0, .74, .1, .74, 0, .26, 0);
  for (let i = 0; i < 7; i++) {   // coroa de pontas de gelo
    const a = i / 7 * Math.PI * 2, x = Math.cos(a) * .55, z = Math.sin(a) * .55;
    add(ponta, gelo, x, 2.36 + (i % 2) * .08, z, .09, .42 + (i % 2) * .16, .09, Math.sin(a) * .25, 0, -Math.cos(a) * .25);
  }
  add(lasca, geloFirme, 0, 2.55, 0, .2, .42, .2, 0, .4, 0);
  for (let i = 0; i < 12; i++) {   // pingentes por baixo do teto
    const a = i / 12 * Math.PI * 2;
    add(ponta, gelo, Math.cos(a) * .58, 1.95, Math.sin(a) * .58, .03, .16 + (i % 3) * .07, .03, Math.PI, 0, 0);
  }
  const feixe = new T.Mesh(new T.CylinderGeometry(.12, .3, 16, 10, 1, true), new T.MeshBasicMaterial({
    color: 0x9fe3ff, transparent: true, opacity: .28, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
  }));
  feixe.position.y = 9.5;
  g.add(feixe);
  g.userData.feixe = feixe;
  // Funde as peças por material (duas malhas em vez de dezenas: menos chamadas de desenho no celular).
  for (const mat of [gelo, geloFirme]) {
    const pecas = g.children.filter(o => o.isMesh && o.material === mat);
    const parts = pecas.map(o => { o.updateMatrix(); return {geometry: o.geometry, matrix: o.matrix.clone(), color: new T.Color(0xffffff)}; });
    pecas.forEach(o => g.remove(o));
    const m = new T.Mesh(mergeParts(parts), mat); m.castShadow = true; g.add(m);
  }
  return g;
}
