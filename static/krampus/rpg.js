// Sistema de RPG do Papai Noel vs. Krampus: nível e experiência, atributos, talentos, equipamento, mochila,
// saque, receitas, missões secundárias, caçadas, acampamentos de inimigos, chefes com padrões de ataque,
// projéteis inimigos, esquiva, especial, viagem rápida e renascer no altar.
// O progresso fica salvo neste navegador (natal3d-rpg-v1) e continua de uma partida para a outra.
import * as T from './vendor/three-0.160.0.min.js';
import {altura, regiaoEm, nivelEm, REGIOES, LUGARES, ALTARES, COVIL, CURRAL, VILA, LIMITE, GELO, noLago, FAROIS} from './mundo.js?v=20261203r';
import {criaturasRenderer} from './criaturas.js?v=20261203r';
import {criarFigurante} from './figurantes.js?v=20261203r';
import * as D from './rpg-dados.js?v=20261203r';
import {criarUI} from './rpg-ui.js?v=20261203r';

const CHAVE = 'natal3d-rpg-v1';
const rnd = (a, b) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

export function criarRPG(c) {
  const {scene, cam, glow, particles, sound, notice, earn, jogo, mundo, iniciarCena, pausaLeve, retomaLeve, mobile, novoKrampus, blockedForEnemy, safe, V3} = c;

  // ------------------------------------------------------------------ estado salvo
  function novo() {
    return {v: 1, nome: '', nivel: 1, xp: 0, pontos: 0, attr: {magia: 0, vigor: 0, agilidade: 0, fe: 0}, ptsTal: 0, tal: {}, ult: null,
      moedas: 0, mochila: [], equip: {gorro: null, cachecol: null, luvas: null, botas: null, amuleto: null}, missoes: {}, rastreada: null,
      descobertos: [], regioes: ['vila'], altares: ['vila'], nevoa: [], baus: [], selos: [], bencaos: [], receitas: [], bestiario: {},
      cacadas: [], titulos: [], titulo: null, ultimoAltar: 'vila', covilAberto: false, chefes: {}, uid: 1, tempo: 0,
      stats: {abates: 0, criados: 0, pescados: 0, mortes: 0, caçadas: 0}};
  }
  let E;
  try { E = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { E = null; }
  if (!E || E.v !== 1) E = novo();
  E = Object.assign(novo(), E);
  E.attr = Object.assign({magia: 0, vigor: 0, agilidade: 0, fe: 0}, E.attr);
  E.equip = Object.assign({gorro: null, cachecol: null, luvas: null, botas: null, amuleto: null}, E.equip);
  E.stats = Object.assign(novo().stats, E.stats);
  if (!E.nome) try { E.nome = (localStorage.getItem('natal3d-nick') || '').slice(0, 20); } catch (e) {}
  let sujo = false, salvarEm = 0;
  const marcar = () => { sujo = true; };
  function salvar() { sujo = false; try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch (e) {} }
  addEventListener('visibilitychange', () => { if (document.hidden && sujo) salvar(); });
  addEventListener('pagehide', () => { if (sujo) salvar(); });

  // ------------------------------------------------------------------ mochila
  const MOCHILA_MAX = 30, PILHA = 99;
  const qtd = id => E.mochila.reduce((s, it) => s + (it.id === id ? it.q : 0), 0);
  function dar(id, q = 1, silencioso = false) {
    const def = D.ITENS[id]; if (!def) return q;
    let resto = q;
    for (const it of E.mochila) if (it.id === id && it.q < PILHA && resto > 0) { const m = Math.min(PILHA - it.q, resto); it.q += m; resto -= m; }
    while (resto > 0 && E.mochila.length < MOCHILA_MAX) { const m = Math.min(PILHA, resto); E.mochila.push({id, q: m}); resto -= m; }
    if (!silencioso && q - resto > 0) ui.itemToast(def.icone, `+${q - resto} ${def.nome}`, '#e8f6ff');
    if (resto > 0) notice('Mochila cheia! Venda ou use alguns itens.');
    marcar(); progressoColeta(); return resto;
  }
  function tirar(id, q = 1) {
    if (qtd(id) < q) return false;
    for (let i = E.mochila.length - 1; i >= 0 && q > 0; i--) { const it = E.mochila[i]; if (it.id !== id) continue; const m = Math.min(it.q, q); it.q -= m; q -= m; if (it.q <= 0) E.mochila.splice(i, 1); }
    marcar(); return true;
  }
  function darEquip(item, silencioso = false) {
    if (E.mochila.length >= MOCHILA_MAX) { notice('Mochila cheia! O item ficou no chão.'); return false; }
    E.mochila.push({eq: item}); marcar();
    if (!silencioso) ui.itemToast(item.icone || '🎁', item.nome, D.RARIDADES[item.raridade].cor);
    return true;
  }
  function gerarEquip(slot, raridade, nivel) {
    const base = D.BASES[slot], rar = D.RARIDADES[raridade], stats = {};
    const orc = (2.2 + nivel * .95) * rar.mult, escolhidos = [...base.stats].sort(() => Math.random() - .5).slice(0, rar.n);
    const pesos = escolhidos.map(() => .6 + Math.random()), soma = pesos.reduce((a, b) => a + b, 0);
    escolhidos.forEach((s, i) => {
      const def = D.STATS[s], v = orc * pesos[i] / soma * def.peso;
      stats[s] = s === 'regen' ? Math.max(.1, Math.round(v * 10) / 10) : Math.max(1, Math.round(v));
    });
    const nome = pick(base.nomes) + rar.sufixo + (raridade === 3 ? ' Abençoado' : '');
    return {uid: E.uid++, slot, nome, raridade, nivel, stats, icone: D.SLOTS.find(s => s.id === slot).icone, valor: Math.round((8 + nivel * 4) * rar.mult * rar.mult)};
  }
  function lendario(id) {
    const L = D.LENDARIOS[id];
    return {uid: E.uid++, slot: L.slot, nome: L.nome, raridade: 4, nivel: L.nivel, stats: {...L.stats}, icone: L.icone, especial: L.especial, lend: id, valor: 400 + L.nivel * 30};
  }
  function sortearRaridade(bonus = 0) {
    const r = Math.random() - bonus;
    return r < .02 ? 3 : r < .12 ? 2 : r < .42 ? 1 : 0;
  }

  // ------------------------------------------------------------------ atributos e números do personagem
  function totalStat(s) {
    let v = 0;
    for (const it of Object.values(E.equip)) if (it && it.stats[s]) v += it.stats[s];
    return v;
  }
  const attr = a => E.attr[a] + totalStat(a);
  const rank = id => E.tal[id] || 0;
  const temBencao = b => E.bencaos.includes(b);
  const buffs = {veloz: 0, forte: 0, regen: 0};
  let escudo = 0, escudoT = 0, invul = 0, semDano = 0;
  const api = {};
  api.vidaMax = () => Math.round(100 + attr('vigor') * 8 + (temBencao('bosque') ? 10 : 0));
  const danoMult = () => (1 + attr('magia') * .07) * (1 + rank('afiado') * .06) * (buffs.forte > 0 ? 1.15 : 1);
  const critico = () => Math.min(.75, .03 + attr('agilidade') * .01 + rank('estrela') * .04 + totalStat('critico') / 100 + (temBencao('estrela') ? .05 : 0));
  const defesa = () => totalStat('defesa');
  api.velocidade = () => (1 + attr('agilidade') * .02 + totalStat('velocidade') / 100) * (buffs.veloz > 0 ? 1.2 : 1);
  api.cadencia = () => 1 + attr('agilidade') * .02;
  api.recarga = () => 1 / (1 + attr('fe') * .025);
  const regen = () => attr('fe') * .25 + totalStat('regen') + rank('bencao') * .6 + (buffs.regen > 0 ? 4 : 0);
  const bonusXP = () => 1 + totalStat('xp') / 100 + (temBencao('belem') ? .1 : 0);
  const bonusMoedas = () => 1 + totalStat('moedas') / 100;
  api.escalaOnda = () => 1 + (E.nivel - 1) * .12;
  const kitDano = () => c.kitDano?.() || 1;
  const danoBase = () => kitDano() * 2 * danoMult();

  // ------------------------------------------------------------------ experiência e nível
  function ganharXP(v, origem) {
    if (E.nivel >= D.NIVEL_MAX) return;
    v = Math.max(1, Math.round(v * bonusXP()));
    E.xp += v; marcar();
    if (origem) ui.numero(origem, `+${v} XP`, 'xp');
    let subiu = false;
    while (E.nivel < D.NIVEL_MAX && E.xp >= D.xpParaSubir(E.nivel)) {
      E.xp -= D.xpParaSubir(E.nivel); E.nivel++; E.pontos += 3; E.ptsTal += 1; subiu = true;
    }
    if (E.nivel >= D.NIVEL_MAX) E.xp = 0;
    if (subiu) {
      jogo.life = api.vidaMax();
      ui.banner(`Nível ${E.nivel}!`, '+3 pontos de atributo · +1 ponto de talento · energia cheia', '#ffd36e');
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => sound(f, .3), i * 110));
      particles.ring(cam.position.clone().setY(cam.position.y - 1.3)); particles.burst(cam.position.clone());
      if (E.nivel >= 5) titulo('aprendiz');
      salvar();
    }
  }
  api.xpDePontos = n => { if (n > 0) ganharXP(n * .2); };
  function titulo(id) {
    if (E.titulos.includes(id)) return;
    E.titulos.push(id); E.titulo = id; marcar();
    ui.itemToast('🏷', 'Novo título: ' + D.TITULOS[id], '#ffd36e');
  }
  function ganharMoedas(v, origem) {
    v = Math.max(1, Math.round(v * bonusMoedas())); E.moedas += v; marcar();
    if (origem) ui.numero(origem, `+${v} 🪙`, 'moeda');
  }

  // ------------------------------------------------------------------ personagens (NPCs)
  const marcaTex = new Map();
  function texMarca(txt, cor) {
    const k = txt + cor; if (marcaTex.has(k)) return marcaTex.get(k);
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const q = cv.getContext('2d');
    q.fillStyle = '#071527cc'; q.beginPath(); q.arc(32, 32, 27, 0, 7); q.fill(); q.lineWidth = 4; q.strokeStyle = cor; q.stroke();
    q.fillStyle = cor; q.font = 'bold 38px system-ui'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 32, 34);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; const m = new T.SpriteMaterial({map: tx, depthWrite: false, transparent: true});
    marcaTex.set(k, m); return m;
  }
  const npcs = {};
  for (const [id, n] of Object.entries(D.NPCS)) {
    const g = criarFigurante(n.fig), y = altura(n.x, n.z);
    g.position.set(n.x, y, n.z); scene.add(g);
    const marca = new T.Sprite(texMarca('!', '#ffd36e')); marca.scale.set(.55, .55, 1); marca.position.y = 2.25 / (n.fig.escala || 1); marca.visible = false; g.add(marca);
    // acessórios
    const ac = (geo, cor, x, yy, z, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial({color: cor, roughness: .8})); m.position.set(x, yy, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
    if (id === 'joaquim') { ac(new T.CylinderGeometry(.025, .03, 1.1, 6), 0x6b4630, .36, .75, .12, .2, 0, -.1); ac(new T.BoxGeometry(.06, .2, .26), 0x9aa4ad, .42, 1.27, .17, .2, 0, -.1); }
    if (id === 'davi') { ac(new T.CylinderGeometry(.025, .025, 1.7, 6), 0x8a6240, .38, .85, .1); ac(new T.TorusGeometry(.12, .025, 6, 12, Math.PI * 1.3), 0x8a6240, .45, 1.72, .1, 0, Math.PI / 2, 0); }
    if (id === 'tomas') { ac(new T.BoxGeometry(.2, .26, .06), 0x7d1829, .3, .85, .2, -.3, -.4, 0); ac(new T.BoxGeometry(.19, .25, .02), 0xf4ead5, .29, .85, .235, -.3, -.4, 0); }
    if (id === 'iris') { ac(new T.TorusGeometry(.45, .02, 4, 16, Math.PI), 0x6b4630, -.05, 1.0, -.22, 0, 0, Math.PI / 2 + .3); ac(new T.CylinderGeometry(.06, .06, .5, 8), 0x5a3a26, .12, 1.05, -.2, .3, 0, .2); }
    if (id === 'cida') { ac(new T.CylinderGeometry(.015, .02, 1.6, 5), 0x6b4630, -.35, 1.1, .15, .5, 0, .2); }
    npcs[id] = {id, ...n, g, y, marca, rotBase: Math.atan2(-n.x, -n.z)};
    g.rotation.y = npcs[id].rotBase;
  }

  // ------------------------------------------------------------------ missões
  const missaoDef = id => D.MISSOES.find(m => m.id === id);
  const estadoM = id => E.missoes[id]?.estado || null;
  const feita = id => estadoM(id) === 'feita';
  function disponivel(m) {
    if (E.missoes[m.id]) return false;
    return (m.requer || []).every(feita);
  }
  function progressoObjetivo(m, ob, i) {
    const st = E.missoes[m.id]; if (!st) return 0;
    if (ob.tipo === 'coletar') return Math.min(ob.qtd, qtd(ob.item));
    if (ob.tipo === 'altar') return E.altares.includes(ob.alvo) ? 1 : 0;
    if (ob.tipo === 'especial' && ob.alvo === 'selos') return E.selos.length;
    return Math.min(ob.qtd || 1, st.prog?.[i] || 0);
  }
  const metaObj = ob => ob.qtd || 1;
  function missaoPronta(m) { return m.objetivos.every((ob, i) => progressoObjetivo(m, ob, i) >= metaObj(ob)); }
  function textoObjetivo(m, ob, i) {
    const p = progressoObjetivo(m, ob, i), meta = metaObj(ob);
    if (ob.texto) return `${ob.texto}${meta > 1 ? ` (${p}/${meta})` : p >= meta ? ' ✓' : ''}`;
    if (ob.tipo === 'coletar') return `${D.ITENS[ob.item].icone} ${D.ITENS[ob.item].nome}: ${p}/${meta}`;
    if (ob.tipo === 'derrotar') return `Derrote ${D.INIMIGOS[ob.alvo]?.nome || ob.alvo}: ${p}/${meta}`;
    return `${p}/${meta}`;
  }
  function aceitar(id) {
    const m = missaoDef(id); if (!m || E.missoes[id]) return;
    E.missoes[id] = {estado: 'ativa', prog: m.objetivos.map(() => 0)}; E.rastreada = id; marcar();
    ui.banner('Nova missão', m.titulo, '#9fe3ff'); sound(880, .2);
    if (id === 'ovelhas') for (const o of ovelhas) if (o.estado !== 'curral') o.estado = 'perdida';
    salvar();
  }
  function avancar(tipo, alvo, n = 1) {
    let mudou = false;
    for (const [id, st] of Object.entries(E.missoes)) {
      if (st.estado !== 'ativa') continue;
      const m = missaoDef(id);
      m.objetivos.forEach((ob, i) => {
        if (ob.tipo !== tipo) return;
        const ok = ob.alvo === alvo || (ob.alvo === 'krampus' && String(alvo).startsWith('krampus'));
        if (!ok) return;
        const antes = st.prog[i]; st.prog[i] = Math.min(metaObj(ob), (st.prog[i] || 0) + n);
        if (st.prog[i] !== antes) mudou = true;
      });
      if (mudou && missaoPronta(m) && !st.avisada) { st.avisada = true; ui.banner('Missão completa!', `Volte para ${D.NPCS[m.npc].nome}: ${m.titulo}`, '#7ee787'); sound(1175, .3); }
    }
    for (const b of E.cacadas) {
      if (b.coleta || b.prog >= b.qtd) continue;
      if (b.alvo === alvo || (b.alvo === 'krampus' && String(alvo).startsWith('krampus') && alvo !== 'krampus_voador')) {
        if (tipo !== 'derrotar') continue;
        b.prog++; mudou = true;
        if (b.prog >= b.qtd) { ui.itemToast('📜', 'Caçada completa! Volte ao mural da Íris', '#ffd36e'); sound(988, .25); }
      }
    }
    if (mudou) marcar();
  }
  function progressoColeta() {
    for (const [id, st] of Object.entries(E.missoes)) {
      if (st.estado !== 'ativa' || st.avisada) continue;
      const m = missaoDef(id);
      if (m.objetivos.some(o => o.tipo === 'coletar') && missaoPronta(m)) { st.avisada = true; ui.banner('Missão completa!', `Volte para ${D.NPCS[m.npc].nome}: ${m.titulo}`, '#7ee787'); }
    }
  }
  function entregar(id) {
    const m = missaoDef(id), st = E.missoes[id]; if (!m || st?.estado !== 'ativa' || !missaoPronta(m)) return false;
    if (m.entregarItens) for (const ob of m.objetivos) if (ob.tipo === 'coletar') tirar(ob.item, ob.qtd);
    st.estado = 'feita'; if (E.rastreada === id) E.rastreada = proximaRastreada();
    recompensar(m.recompensa, m.titulo);
    if (id === 'ovelhas') titulo('pastor');
    if (id === 'alfa') titulo('guardiao_bosque');
    if (id === 'yeti') titulo('amigo_lago');
    if (id === 'golem') titulo('escalador');
    salvar(); return true;
  }
  function proximaRastreada() { return Object.keys(E.missoes).find(k => E.missoes[k].estado === 'ativa') || null; }
  function recompensar(r, titulo_) {
    const pos = cam.position.clone();
    if (r.moedas) ganharMoedas(r.moedas);
    if (r.itens) for (const [i, q] of r.itens) dar(i, q);
    if (r.equip) darEquip(gerarEquip(r.equip.slot, r.equip.raridade, Math.max(1, E.nivel)));
    if (r.lendario) darEquip(lendario(r.lendario));
    if (r.receita && !E.receitas.includes(r.receita)) { E.receitas.push(r.receita); ui.itemToast('📖', 'Nova receita: ' + D.ITENS[r.receita]?.nome, '#ffd36e'); }
    if (r.talento) { E.ptsTal += r.talento; ui.itemToast('✦', `+${r.talento} ponto de talento`, '#ffd36e'); }
    if (r.bencao && !E.bencaos.includes(r.bencao)) { E.bencaos.push(r.bencao); ui.itemToast('✝', D.BENCAOS[r.bencao].nome, '#ffb8d9'); }
    if (r.selo && !E.selos.includes(r.selo)) { E.selos.push(r.selo); ui.itemToast('🔷', `Selo ${({bosque: 'do Bosque', lago: 'do Lago', montes: 'das Montanhas'})[r.selo]}`, '#c27cff'); mundo.acenderSelos(E.selos.length); }
    if (r.titulo) titulo('lenda');
    if (r.xp) ganharXP(r.xp, pos);
    ui.banner('Missão concluída', titulo_, '#ffd36e');
    [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => sound(f, .25), i * 120));
    marcar();
  }
  // caçadas do mural
  function novaCacada() {
    const opcoes = D.CACADAS.filter(k => (k.nivel || 1) <= E.nivel + 1);
    const k = pick(opcoes), q = rndi(k.qtd[0], k.qtd[1]);
    const recompensa = {xp: Math.round((k.coleta ? 18 : 30) * q * (1 + E.nivel * .35)), moedas: Math.round((k.coleta ? 10 : 14) * q * (1 + E.nivel * .2))};
    return {id: E.uid++, alvo: k.alvo, coleta: k.coleta, regiao: k.regiao, qtd: q, prog: 0, texto: k.texto(q), recompensa};
  }
  while (E.cacadas.length < 3) E.cacadas.push(novaCacada());
  const cacadaPronta = b => b.coleta ? qtd(b.coleta) >= b.qtd : b.prog >= b.qtd;
  function entregarCacada(id) {
    const i = E.cacadas.findIndex(b => b.id === id), b = E.cacadas[i];
    if (!b || !cacadaPronta(b)) return false;
    if (b.coleta) tirar(b.coleta, b.qtd);
    E.stats['caçadas']++;
    ganharMoedas(b.recompensa.moedas); ganharXP(b.recompensa.xp);
    ui.banner('Caçada entregue', b.texto, '#ffd36e'); sound(988, .3);
    E.cacadas[i] = novaCacada();
    if (E.stats['caçadas'] >= 10) titulo('cacador');
    salvar(); return true;
  }

  // ------------------------------------------------------------------ inimigos do mundo aberto
  const criaturasDesenho = criaturasRenderer(scene, 18);
  const campos = D.ACAMPAMENTOS.map(([x, z, grupo], i) => ({id: i, x, z, grupo, vivos: [], ativo: false, espera: 0}));
  function criarInimigo(tipo, x, z, nivel, extra = {}) {
    const def = D.INIMIGOS[tipo], L = def.chefe ? def.nivel : nivel;
    const hp = Math.max(2, Math.round(def.hp * (1 + .38 * (L - 1))));
    const base = {rpg: true, tipoId: tipo, def, nivel: L, dano: def.dano * (1 + (def.chefe ? .11 : .16) * (L - 1)), vel: def.vel, xpBase: def.xp,
      estado: 'idle', casa: {x, z}, cd: rnd(.3, 1.2), anim: 0, animTipo: 'golpe', raio: def.raio, alvoY: def.alvoY, vagar: rnd(0, 3), chao: altura(x, z),
      alvoVagar: null, roubado: 0, fuga: 0, fase: Math.random() * 6, chefe: !!def.chefe, golpeFeito: false, ...extra};
    let e;
    if (def.render === 'krampus') {
      const kind = def.kind ? {id: def.kind, name: def.nome, accent: def.accent, color: 0x3a2048, scale: def.escala, hp, reward: 2000} : null;
      e = novoKrampus(x, z, {kind, flying: !!def.flying, fast: !!def.fast, hp, scale: def.escala ?? (def.flying ? .87 : def.fast ? .75 : 1), extra: base});
      e.position.y = base.chao + (def.flying ? 2 : 0);
    } else {
      e = new T.Object3D(); e.position.set(x, base.chao, z);
      const scale = def.escala || 1;
      e.userData = {...base, criatura: true, tipo: def.render, scale, hp, maxHp: hp, stun: 0, stride: 0, phase: Math.random() * 6, cycle: 0, phaseLabel: '',
        boss: !!def.chefe, kind: def.chefe ? {id: tipo, name: def.nome, accent: def.accent, reward: 1500} : null};
      jogo.enemies.push(e);
    }
    e.rotation.y = Math.random() * 6.28;
    if (!E.bestiario[tipo]) { E.bestiario[tipo] = 0; marcar(); }
    return e;
  }
  function ativarCampo(cp) {
    const nivel = nivelEm(cp.x, cp.z), grupo = D.GRUPOS[cp.grupo];
    const extras = nivel >= 9 && cp.grupo !== 'golem' ? [grupo[0]] : [];
    cp.vivos = [];
    for (const tipo of [...grupo, ...extras]) {
      let x = cp.x, z = cp.z;
      for (let k = 0; k < 30; k++) { const a = Math.random() * 6.28, r = rnd(1, 6.5); x = cp.x + Math.cos(a) * r; z = cp.z + Math.sin(a) * r; if (!bloqueado(x, z, .6)) break; }
      const e = criarInimigo(tipo, x, z, Math.max(1, nivel + rndi(-1, 0)), {camp: cp});
      cp.vivos.push(e);
    }
    cp.ativo = true;
  }
  function removerInimigo(e) {
    const lista = jogo.enemies, i = lista.indexOf(e);
    if (i >= 0) lista.splice(i, 1);
    e.removeFromParent();
  }
  function desativarCampo(cp) { for (const e of cp.vivos) removerInimigo(e); cp.vivos = []; cp.ativo = false; }
  let campoT = 0;
  function tickCampos(dt) {
    campoT -= dt; if (campoT > 0) return; campoT = .5;
    const p = cam.position;
    for (const cp of campos) {
      if (cp.espera > 0) cp.espera -= .5;
      const d = dist2(cp.x, cp.z, p.x, p.z);
      cp.vivos = cp.vivos.filter(e => e.userData.hp > 0 && jogo.enemies.includes(e));
      if (cp.ativo && !cp.vivos.length) { cp.ativo = false; cp.espera = rnd(120, 180); continue; }
      if (cp.ativo && d > 100) { desativarCampo(cp); continue; }
      if (!cp.ativo && cp.espera <= 0 && d < 62 && d > 24) ativarCampo(cp);
    }
  }

  // zonas seguras do mundo aberto: largo, fogueiras e a vila (os acampamentos não entram)
  const zonaLargo = (x, z, m = 0) => dist2(x, z, LUGARES.largo.x, LUGARES.largo.z) < 17 + m;
  const zonaFogueira = (x, z, m = 0) => mundo.fogueiras.some(f => dist2(x, z, f.x, f.z) < 6 + m);
  const naVilaPlana = (x, z, m = 0) => Math.max(Math.abs(x), Math.abs(z)) < VILA + m;
  function bloqueado(x, z, rad = .5) {
    if (Math.abs(x) > LIMITE - 1 || Math.abs(z) > LIMITE - 1) return true;
    return blockedForEnemy(x, z, rad) || zonaLargo(x, z, rad) || zonaFogueira(x, z, rad);
  }
  api.bloqueia = (x, z, rad) => zonaLargo(x, z, rad) || zonaFogueira(x, z, rad);
  api.zonaSegura = p => zonaLargo(p.x, p.z) || zonaFogueira(p.x, p.z);
  api.naVila = p => naVilaPlana(p.x, p.z, 2);
  api.barreira = (x, z, rad) => mundo.barreira(x, z, rad);

  // ------------------------------------------------------------------ projéteis e avisos no chão
  const projeteis = [], avisos = [];
  const geoP = {bola: new T.SphereGeometry(.2, 10, 8), pedra: new T.DodecahedronGeometry(.55, 0), estilhaco: new T.OctahedronGeometry(.18), chama: new T.IcosahedronGeometry(.32, 1), gelo: new T.ConeGeometry(.35, 1.6, 6)};
  const matP = {bola: new T.MeshStandardMaterial({color: 0xf4f8fb, roughness: .6}), pedra: new T.MeshStandardMaterial({color: 0x9fb4c4, roughness: .8, flatShading: true}),
    estilhaco: new T.MeshStandardMaterial({color: 0x9fe8ff, emissive: 0x4fc8ff, emissiveIntensity: 1.2}), chama: new T.MeshStandardMaterial({color: 0xd9a4ff, emissive: 0xb05cff, emissiveIntensity: 1.6}),
    gelo: new T.MeshStandardMaterial({color: 0xbfefff, emissive: 0x6fd8ff, emissiveIntensity: .6, roughness: .2})};
  const pool = {};
  function lancar(tipo, de, alvo, {vel = 14, dano = 5, arco = false, raio = .5, area = 0, gira = false} = {}) {
    pool[tipo] ??= [];
    let p = pool[tipo].pop();
    if (!p) { const m = new T.Mesh(geoP[tipo], matP[tipo]); m.castShadow = true; if (tipo === 'chama' || tipo === 'estilhaco') glow(m, 0, 0, 0, tipo === 'chama' ? 0xc27cff : 0x8fe3ff, tipo === 'chama' ? 2.4 : 1.2); p = {m, v: new T.Vector3(), tipo}; }
    p.m.position.copy(de); scene.add(p.m);
    const d = alvo.clone().sub(de);
    if (arco) {
      const horiz = Math.hypot(d.x, d.z), tempo = Math.max(.55, horiz / vel), g = 14;
      p.v.set(d.x / tempo, (d.y + .5 * g * tempo * tempo) / tempo, d.z / tempo); p.g = g;
    } else { p.v.copy(d.normalize().multiplyScalar(vel)); p.g = 0; }
    Object.assign(p, {dano, raio, area, t: 4, gira});
    if (tipo === 'gelo') p.m.rotation.set(Math.PI, 0, 0);
    projeteis.push(p); return p;
  }
  const geoAnel = new T.RingGeometry(.86, 1, 48), geoDisco = new T.CircleGeometry(1, 40);
  function aviso(x, z, raio, dur, cor, fim) {
    const g = new T.Group(); g.position.set(x, altura(x, z) + .06, z); g.rotation.x = -Math.PI / 2;
    const a = new T.Mesh(geoAnel, new T.MeshBasicMaterial({color: cor, transparent: true, opacity: .85, depthWrite: false}));
    const d = new T.Mesh(geoDisco, new T.MeshBasicMaterial({color: cor, transparent: true, opacity: .22, depthWrite: false}));
    a.scale.setScalar(raio); d.scale.setScalar(.01); g.add(a, d); scene.add(g);
    avisos.push({g, d, raio, dur, t: 0, fim}); return g;
  }
  function tickProjeteis(dt) {
    const alvo = cam.position;
    for (let i = projeteis.length - 1; i >= 0; i--) {
      const p = projeteis[i], m = p.m;
      p.v.y -= p.g * dt; m.position.addScaledVector(p.v, dt); p.t -= dt;
      if (p.gira) { m.rotation.x += dt * 9; m.rotation.y += dt * 7; }
      if (p.tipo === 'estilhaco') m.lookAt(m.position.x + p.v.x, m.position.y + p.v.y, m.position.z + p.v.z);
      const dx = m.position.x - alvo.x, dy = m.position.y - (alvo.y - .6), dz = m.position.z - alvo.z;
      let fim = false;
      if (dx * dx + dy * dy * .5 + dz * dz < (p.raio + .45) ** 2) { ferir(p.dano, m.position); fim = true; }
      const ch = altura(m.position.x, m.position.z);
      if (!fim && (m.position.y < ch + .05 || p.t <= 0)) {
        fim = true;
        if (p.area && Math.hypot(dx, dz) < p.area) ferir(p.dano, m.position);
        particles.burst(m.position.clone().setY(ch + .3)); if (p.area) particles.ring(m.position.clone().setY(ch + .2));
        if (p.tipo === 'pedra' || p.tipo === 'gelo') sound(140, .3);
      }
      if (fim) { m.removeFromParent(); pool[p.tipo].push(p); projeteis.splice(i, 1); }
    }
    for (let i = avisos.length - 1; i >= 0; i--) {
      const a = avisos[i]; a.t += dt; const k = Math.min(1, a.t / a.dur);
      a.d.scale.setScalar(a.raio * k); a.d.material.opacity = .15 + .25 * k;
      if (k >= 1) { a.fim?.(a); a.g.removeFromParent(); a.g.children.forEach(m => m.material.dispose()); avisos.splice(i, 1); }
    }
  }
  function limparProjeteis() {
    for (const p of projeteis) { p.m.removeFromParent(); pool[p.tipo].push(p); } projeteis.length = 0;
    for (const a of avisos) { a.g.removeFromParent(); a.g.children.forEach(m => m.material.dispose()); } avisos.length = 0;
  }
  // pingente de gelo que cai num círculo marcado
  function pingente(x, z, dano, atraso = 1.1) {
    aviso(x, z, 2, atraso, 0x8fe3ff, () => {
      const y = altura(x, z);
      const p = lancar('gelo', V3(x, y + 9, z), V3(x, y, z), {vel: 26, dano: 0, raio: .1});
      p.t = .5;
      if (dist2(cam.position.x, cam.position.z, x, z) < 2.1) ferir(dano, V3(x, y + 1, z));
    });
  }

  // ------------------------------------------------------------------ dano no jogador
  function ferir(d, origem) {
    if (invul > 0 || !jogo.active) return;
    d = d * 100 / (100 + defesa());
    if (escudo > 0) { const a = Math.min(escudo, d); escudo -= a; d -= a; if (a > 0) ui.numero(cam.position.clone().add(V3(0, -.4, 0)), `-${Math.round(a)} 🛡`, 'escudo'); }
    semDano = 0;
    if (d <= 0) return;
    jogo.life = jogo.life - d; c.flash(Math.min(.9, .35 + d / 30)); sound(170, .14);
    ui.dano(Math.round(d));
    tremor = Math.min(.25, tremor + d / 120);
  }
  api.drenar = v => {
    if (invul > 0) return;
    v = v * 100 / (100 + defesa());
    if (escudo > 0) { const a = Math.min(escudo, v); escudo -= a; v -= a; }
    semDano = 0; jogo.life = jogo.life - v;
  };
  let tremor = 0;

  // ------------------------------------------------------------------ IA das criaturas e Krampus do mundo aberto
  const dir = new T.Vector3();
  function mover(e, vx, vz, dt, rad) {
    const p = e.position, mx = vx * dt, mz = vz * dt;
    const tent = [[mx, mz], [-mz * .7 + mx * .5, mx * .7 + mz * .5], [mz * .7 + mx * .5, -mx * .7 + mz * .5]];
    for (const [ax, az] of tent) {
      const ox = p.x, oz = p.z;
      if (!bloqueado(p.x + ax, p.z, rad)) p.x += ax;
      if (!bloqueado(p.x, p.z + az, rad)) p.z += az;
      if (Math.abs(ox - p.x) + Math.abs(oz - p.z) > 1e-4) return true;
    }
    return false;
  }
  function jogadorProtegido() {
    const p = cam.position;
    return api.zonaSegura(p) || naVilaPlana(p.x, p.z, -1) || !!c.aventura?.zonaSegura?.(p);
  }
  let protegidoCache = false;
  api.ia = (e, dt, dx, dz, l) => {
    const u = e.userData, p = e.position, def = u.def, s = u.scale || 1;
    const ritmo = c.aventura?.ritmo ?? 1;
    u.stun = Math.max(0, (u.stun || 0) - dt); u.cd -= dt; u.anim = Math.max(0, u.anim - dt / (u.animDur || .45)); u.fuga = Math.max(0, u.fuga - dt);
    if (ritmo === 0) return;
    const parado = u.stun > 0, lenta = parado ? .25 : 1;
    if (u.chefe) return iaChefe(e, dt, dx, dz, l, lenta);
    // estados
    if (u.estado === 'idle' && l < (def.distancia ? 20 : 15) && !protegidoCache) acordar(u);
    if (u.estado === 'caca' && (protegidoCache || dist2(p.x, p.z, u.casa.x, u.casa.z) > 48 || l > 34)) u.estado = 'volta';
    let vx = 0, vz = 0, vel = u.vel * (def.flying ? 1 : 1) * lenta;
    if (u.estado === 'idle') {
      u.vagar -= dt;
      if (u.vagar <= 0) { u.vagar = rnd(2, 5); u.alvoVagar = Math.random() < .5 ? null : {x: u.casa.x + rnd(-5, 5), z: u.casa.z + rnd(-5, 5)}; }
      if (u.alvoVagar) { const ax = u.alvoVagar.x - p.x, az = u.alvoVagar.z - p.z, al = Math.hypot(ax, az); if (al > .4) { vx = ax / al * vel * .35; vz = az / al * vel * .35; } else u.alvoVagar = null; }
    } else if (u.estado === 'volta') {
      const ax = u.casa.x - p.x, az = u.casa.z - p.z, al = Math.hypot(ax, az);
      if (al < 2) { u.estado = 'idle'; } else { vx = ax / al * vel; vz = az / al * vel; }
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * .2 * dt);
    } else if (u.fuga > 0) {
      vx = -dx / l * vel * 1.15; vz = -dz / l * vel * 1.15;
    } else {
      const alc = def.alcance + .35 * s;
      if (def.distancia) {
        if (l > alc * .8) { vx = dx / l * vel; vz = dz / l * vel; }
        else if (l < def.recua) { vx = -dx / l * vel * .8; vz = -dz / l * vel * .8; }
        else { vx = -dz / l * vel * .5 * Math.sign(Math.sin(u.fase + performance.now() / 2000)); vz = dx / l * vel * .5 * Math.sign(Math.sin(u.fase + performance.now() / 2000)); }
        if (u.cd <= 0 && l < alc && !parado) {
          u.cd = def.cd * rnd(.8, 1.25); u.anim = 1; u.animDur = .5; u.animTipo = 'arremesso';
          setTimeout(() => { if (u.hp > 0 && jogo.active) lancar('bola', V3(p.x, p.y + 1.6 * s, p.z), V3(cam.position.x + rnd(-.6, .6), cam.position.y - .5, cam.position.z + rnd(-.6, .6)), {vel: 13, dano: u.dano, arco: true, raio: .35}); }, 260);
        }
      } else if (l > alc) { vx = dx / l * vel; vz = dz / l * vel; }
      else if (u.cd <= 0 && !parado) {
        u.cd = def.cd; u.anim = 1; u.animDur = def.pancada ? .75 : .4; u.animTipo = def.pancada ? 'pancada' : 'golpe';
        if (def.pancada) {
          aviso(p.x, p.z, 2.8 * s, .62, 0xff5a6a, () => { if (u.hp > 0 && dist2(cam.position.x, cam.position.z, p.x, p.z) < 2.8 * s) ferir(u.dano, p); particles.ring(V3(p.x, u.chao + .3, p.z)); sound(120, .3); });
        } else setTimeout(() => {
          if (u.hp <= 0 || !jogo.active) return;
          if (Math.hypot(cam.position.x - p.x, cam.position.z - p.z) < alc + .5) {
            ferir(u.dano, p);
            if (def.ladrao && E.moedas > 0) { const v = Math.min(E.moedas, 4 + u.nivel * 2); E.moedas -= v; u.roubado += v; u.fuga = 3.5; marcar(); ui.numero(cam.position.clone(), `-${v} 🪙`, 'ruim'); notice('Um duende roubou moedas! Pegue-o!'); }
          }
        }, 180);
      }
    }
    // separação entre inimigos próximos
    for (const o of jogo.enemies) {
      if (o === e || !o.userData.rpg) continue;
      const sx = p.x - o.position.x, sz = p.z - o.position.z, d2 = sx * sx + sz * sz;
      if (d2 > .0001 && d2 < .9) { const d = Math.sqrt(d2); vx += sx / d * 1.2; vz += sz / d * 1.2; }
    }
    const andou = (vx || vz) ? mover(e, vx, vz, dt, .4 * s) : false;
    const rodar = u.estado === 'caca' && u.fuga <= 0 ? Math.atan2(dx, dz) : (vx || vz) ? Math.atan2(vx, vz) : e.rotation.y;
    let dr = ((rodar - e.rotation.y + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; e.rotation.y += dr * Math.min(1, dt * 8);
    const spd = Math.hypot(vx, vz);
    u.stride = (u.stride || 0) + dt * spd * (u.criatura ? 2.6 : 3); u.parado = !andou;
    u.chao = altura(p.x, p.z);
    if (def.flying) { const alvo = u.chao + (l < 4 ? .7 : 2.2) + Math.sin(performance.now() / 330 + u.fase) * .4; p.y += (alvo - p.y) * Math.min(1, dt * 3); }
    else p.y = u.chao + (u.criatura ? 0 : Math.abs(Math.sin(u.stride)) * .06);
  };
  function acordar(u) {
    if (u.estado === 'caca') return;
    u.estado = 'caca'; u.cd = Math.max(u.cd, .4);
    if (u.camp) for (const o of u.camp.vivos) if (o.userData.estado === 'idle') o.userData.estado = 'caca';
  }

  // ------------------------------------------------------------------ chefes
  let chefeAtual = null;
  const ARENAS = {
    alfa: {x: LUGARES.clareira.x, z: LUGARES.clareira.z, perto: 22, missao: 'alfa'},
    yeti: {x: LUGARES.toca.x - 6, z: LUGARES.toca.z + 4, perto: 26, missao: 'yeti'},
    ancestral: {x: LUGARES.circo.x, z: LUGARES.circo.z, perto: 18, missao: 'golem'},
    anciao: {x: COVIL.x, z: COVIL.z, perto: 14, missao: 'anciao'},
  };
  function podeChefe(tipo) {
    const a = ARENAS[tipo], st = estadoM(a.missao);
    if (st === 'ativa') return !(E.missoes[a.missao].prog?.[0] >= 1);
    if (st === 'feita') return Date.now() - (E.chefes[tipo] || 0) > 8 * 60 * 1000;
    return false;
  }
  function tickChefes() {
    const p = cam.position;
    if (chefeAtual) {
      const u = chefeAtual.userData, a = ARENAS[u.tipoId];
      if (u.hp <= 0 || !jogo.enemies.includes(chefeAtual)) { chefeAtual = null; if (u.tipoId === 'ancestral') mundo.acenderRunas(false); return; }
      if (dist2(p.x, p.z, a.x, a.z) > 70) { removerInimigo(chefeAtual); chefeAtual = null; mundo.acenderRunas(false); notice('O chefe voltou para o covil dele.'); }
      return;
    }
    for (const [tipo, a] of Object.entries(ARENAS)) {
      if (dist2(p.x, p.z, a.x, a.z) > a.perto || !podeChefe(tipo)) continue;
      if (tipo === 'anciao' && !mundo.dentroCovil(p.x, p.z)) continue;
      chegarChefe(tipo); break;
    }
  }
  function chegarChefe(tipo) {
    const a = ARENAS[tipo], def = D.INIMIGOS[tipo];
    let x = a.x, z = a.z;
    if (tipo === 'anciao') { x = COVIL.x - Math.cos(Math.PI / 4) * 11; z = COVIL.z - Math.sin(Math.PI / 4) * 11; }
    const e = criarInimigo(tipo, x, z, def.nivel, {estado: 'caca', ciclo: 0, fase2: false, fase3: false, ataque: null, tAtaque: 3});
    chefeAtual = e;
    if (tipo === 'ancestral') mundo.acenderRunas(true);
    const nome = def.nome;
    ui.banner(nome, `Nível ${def.nivel} · chefe`, '#' + def.accent.toString(16).padStart(6, '0'));
    [196, 175, 147].forEach((f, i) => setTimeout(() => sound(f, .6), i * 300));
    if (tipo === 'alfa') for (let i = 0; i < 2; i++) criarInimigo('lobo', x + rnd(-4, 4), z + rnd(-4, 4), 5, {estado: 'caca'});
    const olhar = V3(x, altura(x, z) + (def.alvoY || 1.5) * (def.escala || 1) * .8, z);
    const dx = cam.position.x - x, dz = cam.position.z - z, l = Math.hypot(dx, dz) || 1;
    const falas = {
      alfa: 'Um uivo enorme corta a clareira... o Lobo Alfa Prateado chegou, com os olhos azuis de gelo!',
      yeti: 'O chão treme. Da toca sai o Yeti do Lago, bufando de raiva.',
      ancestral: 'As runas das pedras acendem. O Golem Ancestral acorda depois de mil invernos!',
      anciao: 'O trono de gelo range. O Krampus Ancião se levanta: "Quem ousa entrar no meu covil?"',
    };
    iniciarCena([{cam: V3(x + dx / l * 9, olhar.y + 2.2, z + dz / l * 9), olhar, quem: nome, fala: falas[tipo], mostrar: () => [e]}], () => {});
  }
  function iaChefe(e, dt, dx, dz, l, lenta) {
    const u = e.userData, p = e.position, def = u.def, s = u.scale || 1, frac = u.hp / u.maxHp;
    u.tAtaque -= dt;
    if (!u.fase2 && frac < .66) { u.fase2 = true; faseChefe(e, 2); }
    if (!u.fase3 && frac < .33) { u.fase3 = true; faseChefe(e, 3); }
    const raiva = u.fase3 ? 1.35 : u.fase2 ? 1.15 : 1;
    let vx = 0, vz = 0;
    const alc = def.alcance + .4 * s;
    u.phaseLabel = u.ataque ? ({investida: 'Investida!', pancada: 'Pancada no chão', arremesso: 'Arremesso', estilhacos: 'Estilhaços de gelo', chuva: 'Chuva de pingentes', rajada: 'Rajada de chamas frias', uivo: 'Uivo da matilha'})[u.ataque.tipo] : u.fase3 ? 'Fúria' : 'Atenção aos sinais no chão';
    if (u.ataque) {
      const a = u.ataque; a.t += dt;
      if (a.tipo === 'investida') {
        if (a.t < .7) { e.rotation.y = Math.atan2(dx, dz); a.dx = dx / l; a.dz = dz / l; }
        else if (a.t < 1.35) { vx = a.dx * 15; vz = a.dz * 15; if (!a.bateu && l < 2 * s) { a.bateu = true; ferir(u.dano * 1.2, p); } }
        else u.ataque = null;
      } else if (a.t >= a.dur) u.ataque = null;
    } else {
      if (l > alc) { vx = dx / l * u.vel * raiva * lenta; vz = dz / l * u.vel * raiva * lenta; }
      if (u.cd <= 0 && l < alc && lenta === 1) {
        u.cd = def.cd / raiva; u.anim = 1; u.animDur = .45; u.animTipo = 'golpe';
        setTimeout(() => { if (u.hp > 0 && Math.hypot(cam.position.x - p.x, cam.position.z - p.z) < alc + .6) ferir(u.dano, p); }, 200);
      }
      if (u.tAtaque <= 0 && lenta === 1) { u.tAtaque = rnd(3.2, 4.8) / raiva; especialChefe(e, l); }
    }
    for (const o of jogo.enemies) { if (o === e || !o.userData.rpg) continue; const sx = p.x - o.position.x, sz = p.z - o.position.z, d2 = sx * sx + sz * sz; if (d2 < 4 && d2 > .01) { o.position.x -= sx * .02; o.position.z -= sz * .02; } }
    const andou = (vx || vz) ? mover(e, vx, vz, dt, .45 * s) : false;
    if (!u.ataque || u.ataque.tipo !== 'investida' || u.ataque.t < .7) { const alvo = Math.atan2(dx, dz); let dr = ((alvo - e.rotation.y + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; e.rotation.y += dr * Math.min(1, dt * 5); }
    u.stride = (u.stride || 0) + dt * Math.hypot(vx, vz) * (u.criatura ? 2.2 : 3); u.parado = !andou;
    u.chao = altura(p.x, p.z); p.y = u.chao;
  }
  function especialChefe(e, l) {
    const u = e.userData, p = e.position, t = u.tipoId, s = u.scale;
    const opc = {alfa: ['investida', 'investida', l > 8 ? 'investida' : 'pancada'], yeti: ['pancada', 'arremesso', 'arremesso'], ancestral: ['estilhacos', 'pancada', 'chuva'], anciao: ['rajada', 'investida', 'chuva', 'estilhacos']}[t];
    const tipo = pick(opc);
    u.ataque = {tipo, t: 0, dur: 1.2};
    if (tipo === 'investida') { u.anim = 1; u.animDur = .7; u.animTipo = t === 'alfa' ? 'uivo' : 'golpe'; sound(330, .3); return; }
    if (tipo === 'pancada') {
      u.anim = 1; u.animDur = 1; u.animTipo = 'pancada'; const r = 3 + s * 1.4;
      aviso(p.x, p.z, r, 1.05, 0xff5a6a, () => { if (u.hp > 0 && dist2(cam.position.x, cam.position.z, p.x, p.z) < r) ferir(u.dano * 1.4, p); particles.ring(V3(p.x, u.chao + .3, p.z)); tremor = .3; sound(90, .5); });
      return;
    }
    if (tipo === 'arremesso') {
      u.anim = 1; u.animDur = .7; u.animTipo = 'arremesso';
      const n = u.fase2 ? 3 : 1;
      for (let i = 0; i < n; i++) setTimeout(() => { if (u.hp > 0 && jogo.active) lancar('pedra', V3(p.x, p.y + 2.6 * s, p.z), V3(cam.position.x + rnd(-2, 2) * (i ? 1 : 0), cam.position.y - 1.4, cam.position.z + rnd(-2, 2) * (i ? 1 : 0)), {vel: 15, dano: u.dano, arco: true, raio: .8, area: 2.2, gira: true}); }, 380 + i * 260);
      return;
    }
    if (tipo === 'estilhacos') {
      u.anim = 1; u.animDur = .8; u.animTipo = 'uivo';
      const n = u.fase3 ? 16 : 11, base = Math.random() * 6.28;
      setTimeout(() => {
        if (u.hp <= 0) return;
        for (let i = 0; i < n; i++) { const a = base + i / n * 6.28; lancar('estilhaco', V3(p.x, p.y + 1.4, p.z), V3(p.x + Math.cos(a) * 10, p.y + 1.1, p.z + Math.sin(a) * 10), {vel: 11, dano: u.dano * .7, raio: .35}); }
        sound(1400, .2);
      }, 500);
      return;
    }
    if (tipo === 'chuva') {
      u.anim = 1; u.animDur = .8; u.animTipo = 'uivo';
      const n = u.fase2 ? 6 : 4;
      for (let i = 0; i < n; i++) { const x = cam.position.x + (i ? rnd(-5, 5) : 0), z = cam.position.z + (i ? rnd(-5, 5) : 0); setTimeout(() => pingente(x, z, u.dano * 1.1, 1.2), i * 160); }
      return;
    }
    if (tipo === 'rajada') {
      u.anim = 1; u.animDur = .6; u.animTipo = 'golpe';
      const n = u.fase3 ? 5 : 3;
      for (let k = 0; k < (u.fase2 ? 2 : 1); k++) setTimeout(() => {
        if (u.hp <= 0 || !jogo.active) return;
        const ang = Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
        for (let i = 0; i < n; i++) { const a = ang + (i - (n - 1) / 2) * .22; lancar('chama', V3(p.x, p.y + 3.2, p.z), V3(p.x + Math.sin(a) * 20, cam.position.y - .6, p.z + Math.cos(a) * 20), {vel: 12, dano: u.dano * .8, raio: .5}); }
        sound(600, .2);
      }, 300 + k * 600);
    }
  }
  function faseChefe(e, f) {
    const u = e.userData, p = e.position, t = u.tipoId;
    const reforcos = {alfa: ['lobo', 'lobo'], yeti: ['boneco', 'boneco'], ancestral: ['golem'], anciao: f === 2 ? ['krampus', 'krampus_veloz', 'krampus_voador'] : ['krampus', 'krampus_voador', 'krampus_veloz', 'krampus']}[t];
    for (const tipo of reforcos) { const a = Math.random() * 6.28; criarInimigo(tipo, p.x + Math.cos(a) * 5, p.z + Math.sin(a) * 5, Math.max(1, u.nivel - 3), {estado: 'caca'}); }
    notice(f === 2 ? `${u.def.nome} chamou reforços!` : `${u.def.nome} está furioso!`);
    u.anim = 1; u.animDur = 1; u.animTipo = 'uivo'; sound(220, .6);
  }

  // ------------------------------------------------------------------ acerto das magias do jogador
  let disparos = 0;
  api.rajada = () => { const r = rank('rajada'); if (!r) return false; disparos++; return disparos % [99, 5, 4, 3][r] === 0; };
  api.acertar = (e, orbe, ponto) => {
    const u = e.userData;
    orbe.atingidos ??= new Set();
    if (orbe.atingidos.has(e)) return true;
    orbe.atingidos.add(e);
    let d = (orbe.damage || 1) * 2 * danoMult();
    const crit = Math.random() < critico(); if (crit) d *= 2;
    if (!u.rpg && u.aura?.visible && (u.kind?.id === 'golem' || u.kind?.id === 'king')) d *= .5;
    u.hp -= d;
    ui.numero(ponto, (crit ? '✦' : '') + Math.max(1, Math.round(d)), crit ? 'crit' : 'dano');
    u.stun = Math.max(u.stun || 0, u.chefe ? 0 : .22);
    if (u.rpg) {
      acordar(u);
      if (!u.chefe && Math.random() < [0, .08, .14, .2][rank('congelar')]) { u.stun = Math.max(u.stun, 2); ui.numero(ponto.clone().add(V3(0, .4, 0)), '❄', 'gelo'); }
      if (!u.chefe && u.criatura) { const dx = e.position.x - cam.position.x, dz = e.position.z - cam.position.z, l = Math.hypot(dx, dz) || 1; mover(e, dx / l * 6, dz / l * 6, .05, .4); }
    }
    return Math.random() < [0, .2, .35, .5][rank('estilhaco')];
  };
  api.danoEspecial = (e, base) => {
    const d = base * (kitDano() + 1) * danoMult() * (e.userData.rpg ? 1.6 : 1);
    ui.numero(e.position.clone().add(V3(0, 1.6 * (e.userData.scale || 1), 0)), Math.round(d), 'dano');
    if (e.userData.rpg) acordar(e.userData);
    return d;
  };

  // ------------------------------------------------------------------ derrota de inimigos: experiência, moedas e saque
  const soltos = [];
  const texItem = new Map();
  function spriteItem(icone, cor) {
    const k = icone + cor;
    if (!texItem.has(k)) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const q = cv.getContext('2d');
      const g = q.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, cor + 'ee'); g.addColorStop(.55, cor + '55'); g.addColorStop(1, cor + '00');
      q.fillStyle = g; q.fillRect(0, 0, 64, 64); q.font = '34px system-ui, "Apple Color Emoji", "Noto Color Emoji"'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(icone, 32, 35);
      const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
      texItem.set(k, new T.SpriteMaterial({map: tx, transparent: true, depthWrite: false}));
    }
    return new T.Sprite(texItem.get(k));
  }
  function soltar(x, z, conteudo) {
    const icone = conteudo.eq ? conteudo.eq.icone : D.ITENS[conteudo.id].icone, cor = conteudo.eq ? D.RARIDADES[conteudo.eq.raridade].cor : '#9fe3ff';
    const s = spriteItem(icone, cor); s.scale.set(.75, .75, 1);
    const y = altura(x, z); s.position.set(x, y + .7, z); scene.add(s);
    soltos.push({s, x, z, y, t: 90, conteudo, vy: rnd(2, 3.5), vx: rnd(-1.5, 1.5), vz: rnd(-1.5, 1.5), voo: .6});
  }
  function tickSoltos(dt, t) {
    const p = cam.position;
    for (let i = soltos.length - 1; i >= 0; i--) {
      const o = soltos[i]; o.t -= dt;
      if (o.voo > 0) { o.voo -= dt; o.x += o.vx * dt; o.z += o.vz * dt; o.vy -= 9 * dt; o.y = Math.max(altura(o.x, o.z), o.y + o.vy * dt); }
      const d = dist2(o.x, o.z, p.x, p.z);
      if (d < 5.5 && o.voo <= 0) { const k = Math.min(1, dt * 7 / Math.max(.4, d)); o.x += (p.x - o.x) * k; o.z += (p.z - o.z) * k; o.y += (p.y - 1 - o.y) * k; }
      o.s.position.set(o.x, o.y + .55 + Math.sin(t * 3 + i) * .1, o.z);
      let pego = false;
      if (d < 1.1 && o.voo <= 0) {
        if (o.conteudo.eq) pego = darEquip(o.conteudo.eq);
        else pego = dar(o.conteudo.id, o.conteudo.q) < o.conteudo.q;
        if (pego) sound(1320, .08);
      }
      if (pego || o.t <= 0) { o.s.removeFromParent(); soltos.splice(i, 1); }
    }
  }
  api.aoDerrotar = e => {
    const u = e.userData; if (!u.rpg) return false;
    const def = u.def, p = e.position.clone().add(V3(0, 1.4 * (u.scale || 1), 0));
    E.stats.abates++; E.bestiario[u.tipoId] = (E.bestiario[u.tipoId] || 0) + 1;
    let xp = u.chefe ? u.xpBase : u.xpBase * (1 + .45 * (u.nivel - 1));
    if (u.nivel < E.nivel - 5 && !u.chefe) xp *= .3;
    ganharXP(xp, p);
    const [m0, m1] = def.moedas || [1, 3];
    ganharMoedas(rnd(m0, m1) * (u.chefe ? 1 : u.nivel) + u.roubado, p.clone().add(V3(0, .45, 0)));
    for (const [id, ch] of def.loot || []) if (Math.random() < ch) soltar(e.position.x, e.position.z, {id, q: u.chefe ? rndi(3, 5) : 1});
    if (u.tipoId === 'duende' && estadoM('sinos') === 'ativa' && Math.random() < .7) soltar(e.position.x, e.position.z, {id: 'sino_pastor', q: 1});
    const chanceEq = u.chefe ? 1 : .05 + Math.min(.06, u.nivel * .004);
    if (Math.random() < chanceEq) soltar(e.position.x, e.position.z, {eq: gerarEquip(pick(D.SLOTS).id, u.chefe ? 2 + (Math.random() < .35 ? 1 : 0) : sortearRaridade(), u.nivel)});
    if (u.chefe) {
      soltar(e.position.x + 1, e.position.z, {eq: gerarEquip(pick(D.SLOTS).id, 2, u.nivel)});
      E.chefes[u.tipoId] = Date.now();
      avancar('chefe', u.tipoId);
      if (u.tipoId === 'anciao') setTimeout(vitoriaFinal, 1800);
      chefeAtual = null; if (u.tipoId === 'ancestral') mundo.acenderRunas(false);
      tremor = .4;
    }
    avancar('derrotar', u.tipoId);
    if (rank('supernova')) {
      const raio = 3.4, dano = danoBase() * [0, 1, 1.5, 2][rank('supernova')];
      particles.ring(e.position.clone().setY(u.chao + .4)); particles.burst(p);
      for (const o of [...jogo.enemies]) if (o !== e && o.userData.hp > 0 && o.position.distanceTo(e.position) < raio) { o.userData.hp -= dano; ui.numero(o.position.clone().add(V3(0, 1.5, 0)), Math.round(dano), 'dano'); if (o.userData.hp <= 0) c.derrubar(o); }
    }
    marcar();
    return true;
  };

  // ------------------------------------------------------------------ consumíveis, esquiva e especial
  let ultCd = 0, dashCd = 0, dashT = 0, segundaT = 0;
  const dashV = new T.Vector3(), velGelo = new T.Vector3(), ultimoMov = new T.Vector3(0, 0, -1);
  function usarItem(id) {
    const def = D.ITENS[id]; if (!def || def.tipo !== 'consumivel' || !tirar(id, 1)) return false;
    const f = def.efeito, vm = api.vidaMax();
    if (f.cura) { const v = Math.min(vm - jogo.life, vm * f.cura); jogo.life = Math.min(vm, jogo.life + vm * f.cura); ui.numero(cam.position.clone().add(V3(0, -.3, 0)), `+${Math.round(v)}`, 'cura'); }
    if (f.buff) buffs[f.buff] = f.dur;
    if (f.escudo) { escudo = Math.max(escudo, f.escudo); escudoT = f.dur; }
    if (f.recarga) { c.zerarRecargas?.(); ultCd = 0; }
    sound(740, .15); ui.itemToast(def.icone, def.nome, '#ffe9b8'); marcar(); return true;
  }
  const hotbar = () => D.ORDEM_CONSUMO.filter(id => qtd(id) > 0).slice(0, 4);
  api.usarAtalho = i => { const id = hotbar()[i]; if (id && jogo.active) usarItem(id); };
  api.curaRapida = () => { if (!jogo.active) return; const id = ['panetone', 'peixe_assado', 'chocolate'].find(k => qtd(k) > 0) || hotbar()[0]; if (id) usarItem(id); else notice('Sem comida na mochila. Cozinhe na fogueira ou compre do Bartô.'); };
  api.esquivar = () => {
    if (!jogo.active || dashCd > 0) return;
    dashCd = 1.1; dashT = .2; invul = .32;
    dashV.copy(ultimoMov).setY(0); if (dashV.lengthSq() < .01) { cam.getWorldDirection(dashV); dashV.y = 0; }
    dashV.normalize().multiplyScalar(21);
    sound(520, .1); particles.burst(cam.position.clone().setY(cam.position.y - 1.2));
  };
  api.movimento = (mx, mz, dt) => {
    const v = api.velocidade();
    mx *= v; mz *= v;
    if (Math.hypot(mx, mz) > 1e-4) ultimoMov.set(mx, 0, mz);
    if (noLago(cam.position.x, cam.position.z) && dt > 0) {   // gelo do lago: escorrega
      const k = Math.min(1, dt * 1.3);
      velGelo.x += (mx / dt * 1.1 - velGelo.x) * k; velGelo.z += (mz / dt * 1.1 - velGelo.z) * k;
      mx = velGelo.x * dt; mz = velGelo.z * dt;
    } else if (dt > 0) { velGelo.set(mx / dt, 0, mz / dt); }
    if (dashT > 0) { mx += dashV.x * dt; mz += dashV.z * dt; }
    return [mx, mz];
  };
  const estrelasCaindo = [];
  let nevascaT = 0, nevascaTick = 0;
  api.especial = () => {
    if (!jogo.active) return;
    if (!E.ult) { notice('Aprenda um Especial na árvore de talentos (último nível de um ramo).'); return; }
    if (ultCd > 0) return;
    ultCd = 40 * api.recarga();
    const p = cam.position.clone(), base = danoBase();
    if (E.ult === 'nevasca') { nevascaT = 6; nevascaTick = 0; notice('Nevasca!'); sound(300, .8); c.flash(.25); }
    if (E.ult === 'chuva') {
      notice('Chuva de estrelas!'); sound(1568, .5);
      const alvos = jogo.enemies.filter(e => e.position.distanceTo(p) < 18 && e.userData.hp > 0);
      for (let i = 0; i < 12; i++) {
        const a = alvos.length ? alvos[i % alvos.length].position : p.clone().add(V3(rnd(-8, 8), 0, rnd(-8, 8)));
        const x = a.x + rnd(-1, 1), z = a.z + rnd(-1, 1);
        setTimeout(() => {
          const s = new T.Mesh(geoP.estilhaco, matEstrela); s.scale.setScalar(2.2); glow(s, 0, 0, 0, 0xffd36e, 1.4);
          s.position.set(x - 4, altura(x, z) + 16, z - 2); scene.add(s); estrelasCaindo.push({s, x, z, t: 0, dano: base * 3.5});
        }, i * 180);
      }
    }
    if (E.ult === 'coro') {
      const vm = api.vidaMax(); jogo.life = Math.min(vm, jogo.life + vm * .6); escudo = Math.max(escudo, 40); escudoT = 8;
      for (const e of jogo.enemies) if (e.position.distanceTo(p) < 14) e.userData.stun = Math.max(e.userData.stun || 0, e.userData.chefe ? 1.5 : 4);
      particles.ring(p.clone().setY(p.y - 1.4)); particles.ring(p.clone().setY(p.y - .6)); particles.burst(p);
      [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => sound(f, .5), i * 90));
      notice('Coro de anjos! +60% de energia'); c.flash(.15);
    }
  };
  const matEstrela = new T.MeshStandardMaterial({color: 0xffe08a, emissive: 0xffc34e, emissiveIntensity: 2});
  function tickEspeciais(dt) {
    if (nevascaT > 0) {
      nevascaT -= dt; nevascaTick -= dt;
      if (nevascaTick <= 0) {
        nevascaTick = .35; const p = cam.position;
        particles.ring(p.clone().setY(p.y - 1.3));
        for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = rnd(2, 8); particles.burst(V3(p.x + Math.cos(a) * r, p.y - .6, p.z + Math.sin(a) * r)); }
        for (const e of [...jogo.enemies]) {
          if (e.userData.hp <= 0 || e.position.distanceTo(p) > 8.5) continue;
          const d = danoBase() * .9; e.userData.hp -= d; e.userData.stun = Math.max(e.userData.stun || 0, e.userData.chefe ? .2 : .6);
          ui.numero(e.position.clone().add(V3(0, 1.4, 0)), Math.round(d), 'gelo');
          if (e.userData.hp <= 0) c.derrubar(e);
        }
      }
    }
    for (let i = estrelasCaindo.length - 1; i >= 0; i--) {
      const s = estrelasCaindo[i]; s.t += dt; const k = Math.min(1, s.t / .45), y = altura(s.x, s.z);
      s.s.position.set(s.x - 4 * (1 - k), y + 16 * (1 - k), s.z - 2 * (1 - k)); s.s.rotation.y += dt * 10;
      if (k >= 1) {
        s.s.removeFromParent(); estrelasCaindo.splice(i, 1);
        particles.burst(V3(s.x, y + .5, s.z)); particles.ring(V3(s.x, y + .3, s.z)); sound(1200, .15);
        for (const e of [...jogo.enemies]) if (e.userData.hp > 0 && dist2(e.position.x, e.position.z, s.x, s.z) < 2.8) { e.userData.hp -= s.dano; ui.numero(e.position.clone().add(V3(0, 1.6, 0)), '✦' + Math.round(s.dano), 'crit'); if (e.userData.hp <= 0) c.derrubar(e); }
      }
    }
  }

  // ------------------------------------------------------------------ ovelhas da missão do Pastor Davi
  const OVELHAS_POS = [[30, 80], [-36, 86], [52, 128], [-64, 110], [8, 136], [-20, 70]];
  const ovelhas = OVELHAS_POS.map(([x, z], i) => {
    const o = new T.Object3D(); o.userData = {tipo: 'ovelha', scale: 1, stride: 0, fase: i}; o.position.set(x, altura(x, z), z);
    return {o, casa: {x, z}, estado: 'perdida', i, bale: rnd(2, 8)};
  });
  function noCurral(x, z) { return Math.abs(x - CURRAL.x) < CURRAL.w / 2 - .6 && Math.abs(z - CURRAL.z) < CURRAL.d / 2 - .6; }
  function posicionarOvelhas() {
    const st = estadoM('ovelhas');
    ovelhas.forEach((ov, i) => {
      const dentro = st === 'feita' || (st === 'ativa' && ov.estado === 'curral');
      if (dentro) { ov.estado = 'curral'; const x = CURRAL.x - 3 + (i % 3) * 3, z = CURRAL.z - 2 + Math.floor(i / 3) * 3.5; ov.o.position.set(x, altura(x, z), z); }
      else { ov.estado = 'perdida'; ov.o.position.set(ov.casa.x, altura(ov.casa.x, ov.casa.z), ov.casa.z); }
    });
  }
  posicionarOvelhas();
  function tickOvelhas(dt, t) {
    const p = cam.position;
    let seguindo = 0;
    for (const ov of ovelhas) {
      const o = ov.o, u = o.userData;
      let vx = 0, vz = 0;
      if (ov.estado === 'segue') {
        seguindo++;
        const tx = p.x - Math.sin(cam.rotation.y + Math.PI) * 0 - (ov.i % 3 - 1) * 1.4, tz = p.z + 2 + Math.floor(ov.i / 3) * 1.2;
        const dx = tx - o.position.x, dz = tz - o.position.z, l = Math.hypot(dx, dz);
        if (l > 38) { ov.estado = 'perdida'; ov.casa = {x: o.position.x, z: o.position.z}; notice('Uma ovelha ficou para trás! Volte para buscar.'); }
        else if (l > 2.2) { const v = Math.min(5.6, l * 1.3); vx = dx / l * v; vz = dz / l * v; }
        if (noCurral(o.position.x, o.position.z)) {
          ov.estado = 'curral'; sound(660, .2);
          const st = E.missoes.ovelhas; if (st?.estado === 'ativa') { st.prog[0] = ovelhas.filter(k => k.estado === 'curral').length; marcar(); notice(`Ovelha no curral! (${st.prog[0]}/6)`); if (st.prog[0] >= 6 && !st.avisada) { st.avisada = true; ui.banner('Missão completa!', 'Volte para o Pastor Davi', '#7ee787'); } }
        }
      } else if (ov.estado === 'curral') {
        ov.bale -= dt; if (ov.bale <= 0) { ov.bale = rnd(3, 7); ov.alvo = {x: CURRAL.x + rnd(-4, 4), z: CURRAL.z + rnd(-3, 3)}; }
        if (ov.alvo) { const dx = ov.alvo.x - o.position.x, dz = ov.alvo.z - o.position.z, l = Math.hypot(dx, dz); if (l > .3) { vx = dx / l; vz = dz / l; } else ov.alvo = null; }
      } else {
        ov.bale -= dt; if (ov.bale <= 0) { ov.bale = rnd(3, 8); ov.alvo = Math.random() < .5 ? {x: ov.casa.x + rnd(-3, 3), z: ov.casa.z + rnd(-3, 3)} : null; }
        if (ov.alvo) { const dx = ov.alvo.x - o.position.x, dz = ov.alvo.z - o.position.z, l = Math.hypot(dx, dz); if (l > .3) { vx = dx / l * .8; vz = dz / l * .8; } else ov.alvo = null; }
      }
      if (vx || vz) {
        const nx = o.position.x + vx * dt, nz = o.position.z + vz * dt;
        if (safe(nx, o.position.z, .4) || ov.estado === 'curral') o.position.x = nx;
        if (safe(o.position.x, nz, .4) || ov.estado === 'curral') o.position.z = nz;
        o.rotation.y = Math.atan2(vx, vz); u.stride += dt * Math.hypot(vx, vz) * 3; u.parado = false;
      } else u.parado = true;
      o.position.y = altura(o.position.x, o.position.z); u.chao = o.position.y;
    }
    return seguindo;
  }

  // ------------------------------------------------------------------ faróis, lanternas e covil
  let faroisT = 0;
  function sincronizarMundo() {
    for (const a of mundo.altares) a.acender(E.altares.includes(a.id));
    const g = estadoM('gruta'), stG = E.missoes.gruta;
    mundo.lanternas.forEach((l, i) => l.acender(g === 'feita' || !!stG?.lit?.[i]));
    mundo.farois.forEach(f => f.acender(feita('estrela')));
    mundo.acenderSelos(E.selos.length);
    if (E.covilAberto && !mundo.covil.aberto) { mundo.abrirCovil(); mundo.covil.abrindo = 0; mundo.covil.porta.position.y = -7.2; }
    for (const b of mundo.baus) if (E.baus.includes(b.id) && !b.aberto) b.abrir();
  }
  sincronizarMundo();

  // ------------------------------------------------------------------ interação (F)
  let alvoAtual = null;
  function candidatos() {
    const p = cam.position, L = [];
    const add = (x, z, r, rotulo, acao) => { const d = dist2(p.x, p.z, x, z); if (d < r) L.push({d, rotulo, acao}); };
    for (const n of Object.values(npcs)) add(n.x, n.z, 3.2, `Falar com ${n.nome}`, () => falarNPC(n.id));
    for (const pt of mundo.pontos) {
      if (pt.tipo === 'oficina') add(pt.x, pt.z, pt.raio, 'Usar a oficina', () => ui.oficina('oficina'));
      else if (pt.tipo === 'cozinha') add(pt.x, pt.z, pt.raio, 'Cozinhar', () => ui.oficina('cozinha'));
      else if (pt.tipo === 'fogueira') add(pt.x, pt.z, pt.raio, 'Cozinhar na fogueira', () => ui.oficina('cozinha'));
      else if (pt.tipo === 'mural') add(pt.x, pt.z, pt.raio, 'Ver o mural de caçadas', () => ui.mural());
      else if (pt.tipo === 'pesca') add(pt.x, pt.z, pt.raio, 'Pescar no gelo', pescar);
      else if (pt.tipo === 'bencao') add(pt.x, pt.z, pt.raio, temBencao('bosque') ? 'Rezar na Árvore Ancestral' : 'Rezar na Árvore Ancestral ✦', () => rezarArvore());
    }
    for (const a of mundo.altares) add(a.x, a.z, 3.3, a.aceso ? 'Viajar (altar de luz)' : 'Acender o altar de luz', () => usarAltar(a));
    for (const n of mundo.nos) if (n.ativo) add(n.x, n.z, n.tipo === 'farinha' ? 2.6 : 2.3, ({tronco: 'Pegar madeira', arbusto: 'Colher frutinhas', erva: 'Colher erva-doce', cristal: 'Minerar cristal', pedra: 'Pegar pedra estelar', farinha: 'Pegar farinha'})[n.tipo], () => coletar(n));
    for (const b of mundo.baus) if (!b.aberto) add(b.x, b.z, 2.4, b.tipo === 'gelo' ? 'Abrir baú congelado' + (qtd('chave') ? ' (usa 1 🗝)' : ' (precisa de 🗝)') : 'Abrir baú', () => abrirBau(b));
    if (estadoM('gruta') === 'ativa') mundo.lanternas.forEach((l, i) => { if (!l.acesa) add(l.x, l.z, 2.4, 'Acender a lanterna', () => acenderLanterna(i)); });
    if (estadoM('estrela') === 'ativa') mundo.farois.forEach((f, i) => { if (!f.aceso) add(f.x, f.z, 3.2, 'Acender o farol', () => acenderFarol(i)); });
    if (estadoM('ovelhas') === 'ativa') for (const ov of ovelhas) if (ov.estado === 'perdida') add(ov.o.position.x, ov.o.position.z, 2.8, 'Chamar a ovelha', () => { ov.estado = 'segue'; sound(880, .1); notice('A ovelha está seguindo você. Leve até o curral!'); });
    const pt = mundo.covil.portao;
    if (!E.covilAberto) add(pt.x, pt.z, 6, E.selos.length >= 3 ? 'Abrir o portão com os 3 selos' : `Portão selado (${E.selos.length}/3 selos)`, abrirPortao);
    L.sort((a, b) => a.d - b.d);
    return L[0] || null;
  }
  api.interagir = () => { if (!jogo.active || jogo.cena || !alvoAtual) return false; alvoAtual.acao(); return true; };

  function coletar(n) {
    const tab = {tronco: ['madeira', 2, 3], arbusto: ['frutinha', 2, 3], erva: ['erva', 1, 2], cristal: ['cristal', 1, 2], pedra: ['pedra', 1, 1], farinha: ['farinha', 2, 3]}[n.tipo];
    const q = rndi(tab[1], tab[2]);
    if (dar(tab[0], q) >= q) return;
    if (n.tipo === 'cristal' && Math.random() < .1) dar('pedra', 1);
    n.ativo = false; n.g.visible = false; n.espera = rnd(140, 240);
    particles.burst(V3(n.x, altura(n.x, n.z) + .6, n.z)); sound(n.tipo === 'cristal' || n.tipo === 'pedra' ? 1500 : 700, .12);
    ganharXP(4 + E.nivel);
  }
  function tickNos(dt) { for (const n of mundo.nos) if (!n.ativo && (n.espera -= dt) <= 0) { n.ativo = true; } }
  function abrirBau(b) {
    if (b.tipo === 'gelo') { if (!tirar('chave', 1)) { notice('Baú congelado: faça uma Chave de gelo na oficina (2 🧊 + 1 💎).'); return; } }
    b.abrir(); E.baus.push(b.id); sound(988, .3); particles.burst(V3(b.x, altura(b.x, b.z) + 1, b.z));
    const nivel = Math.max(E.nivel, nivelEm(b.x, b.z)), gelo = b.tipo === 'gelo';
    ganharMoedas(rndi(15, 30) * nivel * (gelo ? 2 : 1), V3(b.x, altura(b.x, b.z) + 1.4, b.z));
    const mats = ['madeira', 'frutinha', 'erva', 'cristal', 'gelo', 'pelo', 'sino', 'essencia', 'la', 'farinha'];
    for (let i = 0; i < (gelo ? 4 : 2); i++) soltar(b.x, b.z, {id: pick(mats), q: rndi(1, 3)});
    if (b.id === 'b-covil1') soltar(b.x, b.z, {eq: lendario('botas_leguas')});
    else if (gelo || Math.random() < .45) soltar(b.x, b.z, {eq: gerarEquip(pick(D.SLOTS).id, gelo ? 2 + (Math.random() < .3 ? 1 : 0) : sortearRaridade(.1), nivel)});
    if (gelo) soltar(b.x, b.z, {id: pick(['panetone', 'vela', 'cha']), q: 1});
    ganharXP(30 + nivel * 6); marcar();
  }
  function usarAltar(a) {
    if (!a.aceso) {
      a.acender(true); E.altares.push(a.id); E.ultimoAltar = a.id; marcar();
      ui.banner('Altar de luz aceso', `${a.nome} · agora dá para viajar até aqui`, '#ffe08a');
      particles.ring(V3(a.x, a.y + .5, a.z)); [659, 880, 1175].forEach((f, i) => setTimeout(() => sound(f, .3), i * 100));
      ganharXP(80); avancar('altar', a.id); salvar();
      return;
    }
    E.ultimoAltar = a.id; marcar();
    ui.abrirDiario('mapa');
  }
  function rezarArvore() {
    if (temBencao('bosque')) { notice('A Árvore Ancestral brilha em silêncio. Sua energia foi renovada.'); jogo.life = api.vidaMax(); return; }
    E.bencaos.push('bosque'); E.ptsTal += 1; jogo.life = api.vidaMax(); marcar();
    ui.banner('Bênção do Bosque', '+1 ponto de talento · +10 de energia máxima', '#7ee787');
    particles.ring(cam.position.clone().setY(cam.position.y - 1.3)); [523, 784, 1047].forEach((f, i) => setTimeout(() => sound(f, .5), i * 160));
    ganharXP(150); salvar();
  }
  function acenderLanterna(i) {
    const st = E.missoes.gruta; st.lit ??= [false, false, false, false];
    st.lit[i] = true; mundo.lanternas[i].acender(true); st.prog[0] = st.lit.filter(Boolean).length; marcar();
    sound(988, .25); notice(`Lanterna acesa (${st.prog[0]}/4)`);
    if (st.prog[0] >= 4 && !st.avisada) { st.avisada = true; ui.banner('A gruta está iluminada!', 'Volte para o Pastor Davi', '#7ee787'); }
  }
  function acenderFarol(i) {
    const st = E.missoes.estrela;
    if (faroisT <= 0) { faroisT = 180; mundo.farois.forEach(f => f.acender(false)); st.prog[0] = 0; notice('Primeiro farol aceso! Você tem 3 minutos para os outros dois.'); }
    mundo.farois[i].acender(true); st.prog[0] = mundo.farois.filter(f => f.aceso).length; marcar();
    sound(1319, .3); particles.ring(V3(mundo.farois[i].x, altura(mundo.farois[i].x, mundo.farois[i].z) + .4, mundo.farois[i].z));
    if (st.prog[0] >= 3) { faroisT = 0; st.avisada = true; ui.banner('Os três faróis brilham!', 'Volte para o Frei Tomás', '#7ee787'); salvar(); }
  }
  function tickFarois(dt) {
    if (faroisT <= 0) return;
    faroisT -= dt;
    if (faroisT <= 0 && estadoM('estrela') === 'ativa' && E.missoes.estrela.prog[0] < 3) { mundo.farois.forEach(f => f.acender(false)); E.missoes.estrela.prog[0] = 0; notice('O tempo acabou e os faróis se apagaram. Tente de novo!'); sound(220, .5); }
  }
  function abrirPortao() {
    if (E.selos.length < 3) { notice(`O portão tem 3 encaixes. Faltam ${3 - E.selos.length} selos (fale com o Frei Tomás).`); return; }
    const p = mundo.covil.portao;
    iniciarCena([
      {cam: V3(p.x + Math.cos(p.ang) * 13, altura(p.x, p.z) + 5, p.z + Math.sin(p.ang) * 13), olhar: V3(p.x, altura(p.x, p.z) + 4, p.z), quem: 'Os selos', fala: 'Os três selos se encaixam no portão: verde, azul e branco. A pedra treme...', acao: () => { mundo.acenderSelos(3); sound(196, 1); }},
      {cam: V3(p.x + Math.cos(p.ang) * 9, altura(p.x, p.z) + 3, p.z + Math.sin(p.ang) * 9), olhar: V3(p.x, altura(p.x, p.z) + 3, p.z), quem: 'Covil do Krampus', fala: 'O portão do Covil se abre. Lá dentro, um frio antigo espera.', acao: () => { mundo.abrirCovil(); E.covilAberto = true; salvar(); tremor = .5; }},
    ], () => {});
  }
  function pescar() {
    pausaLeve();
    ui.pesca(res => {
      retomaLeve();
      if (!res) { notice('O peixe escapou...'); return; }
      dar(res, 1); E.stats.pescados++; ganharXP(25 + E.nivel * 3);
      const st = E.missoes.pesca; if (st?.estado === 'ativa') { st.prog[0] = Math.min(3, (st.prog[0] || 0) + 1); if (st.prog[0] >= 3 && !st.avisada) { st.avisada = true; ui.banner('Missão completa!', 'Volte para a Dona Cida', '#7ee787'); } }
      if (E.stats.pescados >= 10) titulo('pescador');
      marcar();
    });
  }

  // ------------------------------------------------------------------ conversas com os personagens
  function planoNPC(n, lado = 1, perto = false) {
    const nx = n.g.position.x, nz = n.g.position.z, ny = n.g.position.y, esc = n.fig.escala || 1;
    let dx = cam.position.x - nx, dz = cam.position.z - nz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const px = -dz, pz = dx, dist = perto ? 1.7 : 2.8;
    return {cam: V3(nx + dx * dist + px * lado * (perto ? .4 : 1), ny + (perto ? 1.55 : 1.8) * esc, nz + dz * dist + pz * lado * (perto ? .4 : 1)), olhar: V3(nx, ny + (perto ? 1.5 : 1.25) * esc, nz)};
  }
  function falarNPC(id) {
    const n = npcs[id], quem = n.nome, passos = [];
    const linha = (fala, k, extra = {}) => ({...planoNPC(n, k % 2 ? -1 : 1, k % 2 === 1), quem, fala, ...extra});
    let depois = null;
    const minhas = D.MISSOES.filter(m => m.npc === id);
    const pronta = minhas.find(m => estadoM(m.id) === 'ativa' && missaoPronta(m));
    const ativa = minhas.find(m => estadoM(m.id) === 'ativa');
    const nova = minhas.find(m => disponivel(m));
    if (pronta) {
      pronta.falas.entrega.forEach((f, k) => passos.push(linha(f, k)));
      passos[passos.length - 1].acao = () => entregar(pronta.id);
    } else if (ativa) {
      passos.push(linha(ativa.falas.andamento, 0));
    } else if (nova) {
      nova.falas.oferta.forEach((f, k) => passos.push(linha(f, k)));
      const aviso = nova.nivel > E.nivel + 1 ? ` (recomendado: nível ${nova.nivel})` : '';
      passos[passos.length - 1].escolhas = [
        {texto: `✔ Aceitar: ${nova.titulo}${aviso}`, acao: () => aceitar(nova.id), passos: () => [linha('Que Deus te acompanhe! Volte quando terminar.', 1)]},
        {texto: '✖ Agora não', passos: () => [linha('Tudo bem. Estarei por aqui.', 1)]},
      ];
    } else passos.push(linha(pick(n.falas), 0));
    const servico = {vo: ['🍲 Cozinhar', () => ui.oficina('cozinha')], barto: ['🛒 Ver a carroça', () => ui.loja()], iris: ['📜 Ver o mural de caçadas', () => ui.mural()]}[id];
    if (servico && !passos.some(p => p.escolhas)) {
      passos.push(linha(id === 'barto' ? 'Quer dar uma olhada na mercadoria?' : id === 'vo' ? 'Quer usar o fogão da Vó?' : 'As caçadas de hoje estão no mural.', passos.length));
      passos[passos.length - 1].escolhas = [{texto: servico[0], acao: () => { depois = servico[1]; }}, {texto: 'Tchau!', acao: () => {}}];
    }
    sound(620, .08);
    iniciarCena(passos, () => { marcar(); if (depois) setTimeout(depois, 30); });
  }

  // ------------------------------------------------------------------ viagem rápida e renascer
  function lugarSeguro(x, z) {
    for (let k = 0; k < 40; k++) { const a = k * 2.4, r = 2.5 + k * .3, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (safe(px, pz, .5)) return [px, pz]; }
    return [x, z + 3];
  }
  function viajar(id) {
    const a = ALTARES.find(k => k.id === id); if (!a || !E.altares.includes(id)) return false;
    if (chefeAtual) { notice('Não dá para viajar no meio da luta com um chefe!'); return false; }
    if (jogo.enemies.some(e => e.userData.rpg && e.userData.estado === 'caca' && e.position.distanceTo(cam.position) < 18)) { notice('Há inimigos atrás de você. Despiste-os antes de viajar.'); return false; }
    const [x, z] = lugarSeguro(a.x, a.z + 3);
    c.teleportar(x, z, Math.atan2(x - a.x, z - a.z));
    E.ultimoAltar = id; marcar(); velGelo.set(0, 0, 0);
    for (const ov of ovelhas) if (ov.estado === 'segue') { ov.o.position.set(x + rnd(-2, 2), altura(x, z), z + 2); }
    particles.ring(V3(x, altura(x, z) + .4, z)); sound(1047, .4);
    ui.banner('Viagem pelo altar de luz', a.nome, '#ffe08a');
    return true;
  }
  let morto = false;
  api.desmaiou = () => {
    if (morto) return true;
    const r = rank('segunda');
    if (r && segundaT <= 0) {
      segundaT = 300; jogo.life = api.vidaMax() * [0, .3, .45, .6][r]; invul = 2.5;
      ui.banner('Segunda chance!', 'A fé levantou você', '#ffb8d9'); particles.ring(cam.position.clone().setY(cam.position.y - 1.3)); sound(1047, .5);
      return true;
    }
    morto = true; E.stats.mortes++;
    pausaLeve();
    const perda = Math.floor(E.moedas * .1);
    ui.morte(perda, escolha => {
      morto = false;
      if (escolha === 'fim') { c.fimDePartida(); return; }
      E.moedas -= perda; marcar();
      const a = ALTARES.find(k => k.id === E.ultimoAltar && E.altares.includes(k.id));
      for (const cp of campos) desativarCampo(cp);
      if (chefeAtual) { removerInimigo(chefeAtual); chefeAtual = null; mundo.acenderRunas(false); }
      for (const e of [...jogo.enemies]) if (!e.userData.rpg) removerInimigo(e);
      limparProjeteis();
      jogo.life = api.vidaMax(); invul = 3; escudo = 0;
      if (a && a.id !== 'vila') { const [x, z] = lugarSeguro(a.x, a.z + 3); c.teleportar(x, z, 0); }
      else { const [x, z] = lugarSeguro(0, 3); c.teleportar(x, z, 0); }
      retomaLeve();
      notice(perda ? `Você renasceu no altar de luz (-${perda} moedas).` : 'Você renasceu no altar de luz.');
    });
    return true;
  };

  // ------------------------------------------------------------------ descoberta, regiões e névoa do mapa
  const NEV = 30, CEL = 10;   // névoa: 30 x 30 células de 10 m
  if (!Array.isArray(E.nevoa) || E.nevoa.length !== NEV * NEV) E.nevoa = new Array(NEV * NEV).fill(0);
  let regiaoAtual = null, descT = 0;
  function tickDescoberta(dt) {
    descT -= dt; if (descT > 0) return; descT = .5;
    const p = cam.position;
    const ci = Math.floor((p.x + 150) / CEL), cj = Math.floor((p.z + 150) / CEL);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const i = ci + a, j = cj + b; if (i < 0 || j < 0 || i >= NEV || j >= NEV || a * a + b * b > 6) continue;
      if (!E.nevoa[j * NEV + i]) { E.nevoa[j * NEV + i] = 1; marcar(); }
    }
    const reg = regiaoEm(p.x, p.z);
    if (reg !== regiaoAtual) {
      const primeira = !E.regioes.includes(reg.id);
      if (regiaoAtual || primeira) ui.banner(reg.nome, reg.id === 'vila' ? 'Zona da história · segura no Largo do Viajante' : `Inimigos de nível ${reg.nivel[0]} a ${reg.nivel[1]}`, reg.cor);
      regiaoAtual = reg;
      if (primeira) { E.regioes.push(reg.id); ganharXP(100); marcar(); if (E.regioes.length >= 6) titulo('explorador'); }
    }
    for (const [id, L] of Object.entries(LUGARES)) {
      if (E.descobertos.includes(id) || dist2(p.x, p.z, L.x, L.z) > 18) continue;
      E.descobertos.push(id); ganharXP(60); marcar();
      ui.itemToast('🧭', 'Descoberto: ' + L.nome, '#9fe3ff');
    }
  }

  // ------------------------------------------------------------------ vitória final
  function vitoriaFinal() {
    pausaLeve();
    ui.final(() => { retomaLeve(); });
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => setTimeout(() => sound(f, .6), i * 150));
  }

  // ------------------------------------------------------------------ marcas de missão nos personagens
  function atualizarMarcas() {
    for (const n of Object.values(npcs)) {
      const minhas = D.MISSOES.filter(m => m.npc === n.id);
      let m = null;
      if (minhas.some(k => estadoM(k.id) === 'ativa' && missaoPronta(k))) m = texMarca('?', '#7ee787');
      else if (minhas.some(k => disponivel(k))) m = texMarca('!', '#ffd36e');
      else if (n.id === 'iris' && E.cacadas.some(cacadaPronta)) m = texMarca('?', '#7ee787');
      else if (minhas.some(k => estadoM(k.id) === 'ativa')) m = texMarca('…', '#9fb4c4');
      n.marca.visible = !!m && !jogo.cena; if (m) n.marca.material = m;
    }
  }

  // ------------------------------------------------------------------ alvo da missão rastreada (painel, mapa e minimapa)
  function alvoRastreado() {
    const id = E.rastreada, m = id && missaoDef(id); if (!m) return null;
    const st = E.missoes[id]; if (!st || st.estado !== 'ativa') return null;
    if (missaoPronta(m)) { const n = npcs[m.npc]; return {x: n.x, z: n.z, txt: `Volte para ${n.nome}`}; }
    const i = m.objetivos.findIndex((ob, k) => progressoObjetivo(m, ob, k) < metaObj(ob)), ob = m.objetivos[i];
    const regAlvo = {lobo: LUGARES.cabana, boneco: LUGARES.pescadores, duende: LUGARES.acampamento, golem: LUGARES.mina}[ob.alvo];
    if (ob.tipo === 'altar') { const a = ALTARES.find(k => k.id === ob.alvo); return {x: a.x, z: a.z}; }
    if (ob.tipo === 'chefe') { const a = ARENAS[ob.alvo]; return {x: a.x, z: a.z}; }
    if (ob.tipo === 'derrotar' && regAlvo) return {x: regAlvo.x, z: regAlvo.z};
    if (ob.alvo === 'pesca') return {x: 88, z: 6};
    if (ob.alvo === 'lanternas') return {x: LUGARES.gruta.x, z: LUGARES.gruta.z};
    if (ob.alvo === 'farois') { const f = mundo.farois.find(k => !k.aceso) || FAROIS[0]; return {x: f.x, z: f.z}; }
    if (ob.alvo === 'ovelhas') { const ov = ovelhas.find(k => k.estado === 'perdida'); return ov ? {x: ov.o.position.x, z: ov.o.position.z} : {x: CURRAL.x, z: CURRAL.z}; }
    if (ob.alvo === 'selos') { const falta = ['alfa', 'yeti', 'ancestral'].find(t => !E.selos.includes(D.CHEFES_SELO[t])); return falta ? {x: ARENAS[falta].x, z: ARENAS[falta].z} : null; }
    if (ob.item === 'madeira') return {x: LUGARES.cabana.x - 20, z: LUGARES.cabana.z};
    if (ob.item === 'cristal') return {x: LUGARES.mina.x, z: LUGARES.mina.z};
    if (ob.item === 'sino_pastor') return {x: -28, z: 78};
    return null;
  }

  // ------------------------------------------------------------------ interface
  const acoes = {
    gastarAtributo(a) { if (E.pontos <= 0) return; E.pontos--; E.attr[a]++; jogo.life = Math.min(api.vidaMax(), jogo.life + (a === 'vigor' ? 8 : 0)); marcar(); sound(880, .08); },
    aprender(id) {
      const t = D.TALENTOS.find(k => k.id === id); if (!t || E.ptsTal <= 0 || rank(id) >= t.max) return;
      const noRamo = D.TALENTOS.filter(k => k.ramo === t.ramo).reduce((s, k) => s + rank(k.id), 0);
      if (noRamo < (t.tier - 1) * 2) return;
      E.ptsTal--; E.tal[id] = rank(id) + 1; if (t.ult && !E.ult) E.ult = id; marcar(); sound(1047, .2);
    },
    escolherUlt(id) { if (rank(id)) { E.ult = id; marcar(); } },
    equipar(i) {
      const it = E.mochila[i]; if (!it?.eq) return;
      if (it.eq.nivel > E.nivel + 2) { notice(`Precisa de nível ${it.eq.nivel - 2} para usar.`); return; }
      const antigo = E.equip[it.eq.slot]; E.equip[it.eq.slot] = it.eq; E.mochila.splice(i, 1); if (antigo) E.mochila.push({eq: antigo});
      jogo.life = Math.min(jogo.life, api.vidaMax()); marcar(); sound(660, .1);
    },
    desequipar(slot) { const it = E.equip[slot]; if (!it || E.mochila.length >= MOCHILA_MAX) return; E.mochila.push({eq: it}); E.equip[slot] = null; jogo.life = Math.min(jogo.life, api.vidaMax()); marcar(); },
    usar(i) { const it = E.mochila[i]; if (it && !it.eq) return usarItem(it.id); },
    vender(i, tudo = false) {
      const it = E.mochila[i]; if (!it) return;
      if (it.eq) { const v = Math.round(it.eq.valor * .4); E.moedas += v; E.mochila.splice(i, 1); ui.itemToast('🪙', `+${v} moedas`, '#ffd36e'); }
      else { const def = D.ITENS[it.id]; if (def.tipo === 'missao') return; const q = tudo ? it.q : 1, v = Math.max(1, Math.round(def.valor * .45)) * q; tirar(it.id, q); E.moedas += v; ui.itemToast('🪙', `+${v} moedas`, '#ffd36e'); }
      sound(1175, .08); marcar();
    },
    descartar(i) { const it = E.mochila[i]; if (!it || (!it.eq && D.ITENS[it.id].tipo === 'missao')) return; E.mochila.splice(i, 1); marcar(); },
    comprar(id, preco) { if (E.moedas < preco) { notice('Moedas insuficientes.'); return false; } if (dar(id, 1, true) >= 1) return false; E.moedas -= preco; ui.itemToast(D.ITENS[id].icone, D.ITENS[id].nome, '#e8f6ff'); sound(988, .08); marcar(); return true; },
    comprarEquip(k) { const of = ofertas[k]; if (!of || E.moedas < of.preco) { notice('Moedas insuficientes.'); return; } if (!darEquip(of.item)) return; E.moedas -= of.preco; ofertas.splice(k, 1); marcar(); },
    criar(id) {
      const r = D.RECEITAS.find(k => k.id === id); if (!r || !podeCriar(r)) return false;
      for (const [i, q] of r.ing) tirar(i, q);
      if (r.resultado) dar(r.resultado[0], r.resultado[1]);
      if (r.equipamento) darEquip(gerarEquip(r.equipamento, Math.max(r.raroMin || 1, sortearRaridade(.2)), E.nivel));
      if (r.lendario) darEquip(lendario(r.lendario));
      E.stats.criados++; if (E.stats.criados >= 20) titulo('artesao');
      ganharXP(8 + E.nivel * 2); sound(784, .15); marcar(); return true;
    },
    entregarCacada: entregarCacada,
    rastrear(id) { E.rastreada = E.rastreada === id ? null : id; marcar(); },
    viajar(id) { const ok = viajar(id); return ok; },
    renomear(nome) { E.nome = String(nome || '').trim().slice(0, 20); marcar(); },
    escolherTitulo(id) { if (E.titulos.includes(id)) { E.titulo = id; marcar(); } },
    apagar() { localStorage.removeItem(CHAVE); E = null; location.reload(); },
    fecharPainel() { salvar(); },
  };
  // ofertas de equipamento do Bartô (trocam a cada 10 minutos)
  let ofertas = [], ofertasT = 0;
  function renovarOfertas() { ofertas = [0, 1, 2].map(() => { const item = gerarEquip(pick(D.SLOTS).id, Math.min(3, sortearRaridade(.18) + (Math.random() < .3 ? 1 : 0)), Math.max(1, E.nivel + rndi(-1, 1))); return {item, preco: Math.round(item.valor * 1.6)}; }); }
  renovarOfertas();
  function podeCriar(r) { if (r.requer && !(E.receitas.includes(r.requer) || feita(r.requer))) return false; return r.ing.every(([i, q]) => qtd(i) >= q); }

  const ui = criarUI({
    get E() { return E; }, D, mobile, sound, acoes, mundo, notice,
    jogo, qtd, rank, attr, totalStat, podeCriar, missaoPronta, progressoObjetivo, textoObjetivo, estadoM, missaoDef, cacadaPronta,
    get ofertas() { return ofertas; }, ovelhas, alvoRastreado, pausaLeve, retomaLeve,
    numeros: () => ({vidaMax: api.vidaMax(), dano: danoBase(), critico: critico(), defesa: defesa(), velocidade: api.velocidade(), regen: regen(), recarga: api.recarga(), cadencia: api.cadencia(), bonusXP: bonusXP(), bonusMoedas: bonusMoedas()}),
    hotbar, chefe: () => chefeAtual, cam: () => cam, barras: () => api.barras(),
    interagir: () => api.interagir(), especial: () => api.especial(), esquivar: () => api.esquivar(), curaRapida: () => api.curaRapida(),
  });

  // ------------------------------------------------------------------ ciclo
  let hudT = 0, marcasT = 0;
  const listaCriaturas = [];
  api.tick = (dt, t) => {
    E.tempo += dt;
    for (const k in buffs) buffs[k] = Math.max(0, buffs[k] - dt);
    ultCd = Math.max(0, ultCd - dt); dashCd = Math.max(0, dashCd - dt); dashT = Math.max(0, dashT - dt); invul = Math.max(0, invul - dt); segundaT = Math.max(0, segundaT - dt);
    escudoT -= dt; if (escudoT <= 0 && escudo > 0 && !rank('manto')) escudo = 0;
    semDano += dt;
    const manto = [0, 15, 25, 35][rank('manto')];
    if (manto && semDano > 12 && escudo < manto) escudo = manto;
    const vm = api.vidaMax();
    if (jogo.life > 0) jogo.life = Math.min(vm, jogo.life + regen() * dt + (zonaFogueira(cam.position.x, cam.position.z) ? 6 * dt : 0));
    protegidoCache = jogadorProtegido();
    tickCampos(dt); tickChefes(); tickProjeteis(dt); tickSoltos(dt, t); tickEspeciais(dt); tickNos(dt); tickFarois(dt); tickDescoberta(dt);
    const seg = tickOvelhas(dt, t);
    ofertasT += dt; if (ofertasT > 600) { ofertasT = 0; renovarOfertas(); }
    hudT -= dt;
    if (hudT <= 0) {
      hudT = mobile ? .16 : .1;
      alvoAtual = candidatos();
      ui.hud({interacao: alvoAtual?.rotulo || null, ultCd, ultMax: 40 * api.recarga(), dashCd, escudo, buffs, regiao: regiaoAtual, seguindo: seg, farois: faroisT, nivel: E.nivel});
    }
    marcasT -= dt; if (marcasT <= 0) { marcasT = .7; atualizarMarcas(); }
    if (sujo && (salvarEm -= dt) <= 0) { salvarEm = 3; salvar(); }
    if (tremor > 0) { tremor = Math.max(0, tremor - dt * .9); cam.rotation.z = Math.sin(t * 47) * tremor * .05; }
  };
  api.anima = (dt, t) => {
    for (const n of Object.values(npcs)) {
      const d = dist2(cam.position.x, cam.position.z, n.x, n.z);
      n.g.visible = d < 100; if (d > 60) continue;
      const alvo = d < 7 ? Math.atan2(cam.position.x - n.x, cam.position.z - n.z) : n.rotBase;
      let dr = ((alvo - n.g.rotation.y + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; n.g.rotation.y += dr * Math.min(1, dt * 3);
      n.g.children[0].scale.y = 1 + Math.sin(t * 2 + n.x) * .012;
      if (n.marca.visible) n.marca.position.y = 2.25 / (n.fig.escala || 1) + Math.sin(t * 3) * .06;
    }
    ui.frame(cam, dt);
  };
  // desenha as criaturas (inimigos não-Krampus e ovelhas)
  api.desenhar = (lista, t) => {
    listaCriaturas.length = 0;
    for (const e of lista) if (e.userData.criatura) listaCriaturas.push(e);
    if (!jogo.cena) for (const ov of ovelhas) listaCriaturas.push(ov.o);
    criaturasDesenho(listaCriaturas, cam, t);
  };
  api.barras = () => {
    const out = [];
    if (!jogo.active) return out;
    for (const e of jogo.enemies) {
      const u = e.userData; if (!u.rpg || u.chefe || u.hp <= 0) continue;
      const d = e.position.distanceTo(cam.position); if (d > 24) continue;
      if (u.hp >= u.maxHp && u.estado === 'idle' && d > 12) continue;
      if (d < 2.5) continue;
      out.push({x: e.position.x, y: e.position.y + ((u.alvoY || 1.2) + .6) * (u.scale || 1) + .25, z: e.position.z, frac: Math.max(0, u.hp / u.maxHp), nome: u.def.nome, nivel: u.nivel, perigo: u.nivel - E.nivel});
    }
    return out;
  };
  api.novaPartida = () => {
    for (const cp of campos) { cp.vivos = []; cp.ativo = false; cp.espera = 0; }
    chefeAtual = null; mundo.acenderRunas(false); limparProjeteis();
    for (const o of soltos) o.s.removeFromParent(); soltos.length = 0;
    for (const k in buffs) buffs[k] = 0; escudo = 0; ultCd = dashCd = invul = 0; morto = false; nevascaT = 0;
    for (const s of estrelasCaindo) s.s.removeFromParent(); estrelasCaindo.length = 0;
    for (const ov of ovelhas) if (ov.estado === 'segue') ov.estado = 'perdida';
    posicionarOvelhas(); faroisT = 0; sincronizarMundo(); regiaoAtual = null; velGelo.set(0, 0, 0);
  };
  api.minimapa = (ctx, w, h, extras) => ui.minimapa(ctx, w, h, extras);
  api.abrirDiario = aba => ui.abrirDiario(aba);
  api.estado = () => E;
  api.alvoRastreado = alvoRastreado;
  api.regiao = () => regiaoAtual;
  api.painelAberto = () => ui.aberto();
  api.dev = {dar, darEquip, gerarEquip, lendario, ganharXP, ganharMoedas, aceitar, entregar, viajar, criarInimigo, chegarChefe, E: () => E, npcs, campos, ovelhas, salvar};
  return api;
}
