// Telas do RPG: HUD (nível, experiência, moedas, atalhos), diário do aventureiro (personagem, talentos, mochila,
// missões, mapa e bestiário), carroça do Bartô, oficina/cozinha, mural de caçadas, pescaria, desmaio e final.
import * as T from './vendor/three-0.160.0.min.js';
import {REGIOES, LUGARES, ALTARES, LIMITE, VILA, COVIL} from './mundo.js?v=20261203r';

const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('pt-BR');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

export function criarUI(o) {
  const {D, mobile, sound, acoes, mundo} = o;
  const E = () => o.E;

  // ------------------------------------------------------------------ estilos
  const css = document.createElement('style');
  css.textContent = `
#rpgNivel{display:flex;align-items:center;gap:7px;margin:6px 0 2px}
#rpgNivel b{background:linear-gradient(135deg,#ffd77b,#e0a242);color:#2a1a08;border-radius:8px;padding:2px 7px;font:900 12px system-ui;white-space:nowrap}
#rpgNivel .xp{flex:1;min-width:70px;height:6px;border-radius:6px;background:#ffffff22;overflow:hidden}#rpgNivel .xp i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd77b,#fff2b8)}
#rpgNivel small{color:#ffe19a;font-weight:700;white-space:nowrap}
#rpgBuffs{display:flex;gap:4px;flex-wrap:wrap;margin-top:3px}#rpgBuffs span{background:#ffffff14;border-radius:6px;padding:1px 5px;font-size:11px}
#rpgMissao{margin-top:5px;padding-top:5px;border-top:1px solid #ffffff22;color:#cfe9ff;font-size:12px;line-height:1.35}#rpgMissao b{color:#9fe3ff;display:block;font-size:11px;letter-spacing:.04em}#rpgMissao:empty{display:none}
#rpgAcao{position:absolute;z-index:5;left:50%;bottom:112px;transform:translateX(-50%);font:800 14px system-ui;padding:11px 18px;border-radius:13px;background:linear-gradient(135deg,#2f7a62,#1d5a4a);border:1px solid #b8ffe066;color:#fff;box-shadow:0 6px 20px #0009;white-space:nowrap}
#rpgAcao[hidden]{display:none}
#rpgHotbar{position:absolute;z-index:3;left:12px;bottom:12px;display:flex;gap:6px;pointer-events:none}
#rpgHotbar div{width:52px;height:52px;border-radius:12px;background:#0d2238e0;border:1px solid #ffffff2a;position:relative;display:grid;place-items:center;font-size:24px;box-shadow:0 4px 14px #0007}
#rpgHotbar div small{position:absolute;left:4px;top:2px;font:800 10px system-ui;color:#9fc2e0}#rpgHotbar div em{position:absolute;right:4px;bottom:2px;font:800 11px system-ui;color:#fff;font-style:normal}
#rpgHotbar div.vazio{opacity:.35}#rpgHotbar div i{position:absolute;inset:auto 0 0 0;background:#000a;border-radius:0 0 11px 11px}
#rpgHotbar .esp{border-color:#ffd77b88}
#rpgBag{position:absolute;z-index:4;right:64px;top:12px;padding:9px 11px;font-size:18px;background:#23405a}
#rpgMob{position:absolute;z-index:3;display:none;flex-direction:column;gap:7px;right:calc(max(12px,env(safe-area-inset-right)) + 82px);bottom:max(12px,env(safe-area-inset-bottom))}
#rpgMob button{width:50px;height:50px;border-radius:50%;padding:0;font-size:20px;background:#284d6a;position:relative;overflow:hidden}
#rpgMob button i{position:absolute;inset:auto 0 0 0;background:#000b;pointer-events:none}
#rpgBanner{position:fixed;z-index:11;left:50%;top:33%;transform:translateX(-50%);text-align:center;pointer-events:none;opacity:0;width:min(90vw,640px)}
#rpgBanner.on{animation:rpgBan 3.4s ease forwards}
#rpgBanner strong{display:block;font:700 clamp(24px,4.6vw,42px)/1.1 Georgia,'Times New Roman',serif;color:#fff4d9;text-shadow:0 3px 22px #000c}
#rpgBanner small{display:block;margin-top:6px;font:700 13px system-ui;letter-spacing:.06em;text-shadow:0 2px 8px #000}
@keyframes rpgBan{0%{opacity:0;transform:translate(-50%,8px)}12%,75%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}
#rpgItens{position:fixed;z-index:9;right:max(12px,env(safe-area-inset-right));top:200px;display:flex;flex-direction:column;gap:5px;align-items:flex-end;pointer-events:none}
#rpgItens div{background:#0b1d31e8;border:1px solid #ffffff22;border-left:3px solid var(--c);border-radius:9px;padding:5px 10px;font:700 12px system-ui;color:var(--c);animation:rpgIt 3.2s ease forwards;box-shadow:0 4px 12px #0007;max-width:62vw}
@keyframes rpgIt{0%{opacity:0;transform:translateX(30px)}10%,80%{opacity:1;transform:none}100%{opacity:0}}
#rpgNums,#rpgBarras{position:fixed;inset:0;pointer-events:none;z-index:2;overflow:hidden}
.rpgNum{position:absolute;left:0;top:0;font:900 17px system-ui;color:#fff;text-shadow:0 2px 4px #000,0 0 8px #000a;white-space:nowrap;will-change:transform}
.rpgNum.crit{color:#ffd36e;font-size:23px}.rpgNum.xp{color:#c7f5ff;font-size:13px}.rpgNum.moeda{color:#ffe08a;font-size:14px}.rpgNum.cura{color:#7ee787}.rpgNum.ruim{color:#ff7a8a}.rpgNum.gelo{color:#9fe8ff}.rpgNum.escudo{color:#ffe9a8;font-size:13px}.rpgNum.tomado{color:#ff5a6a;font-size:22px}
.rpgBarra{position:absolute;left:0;top:0;width:74px;transform-origin:center;text-align:center;font:800 10px system-ui;color:#fff;text-shadow:0 1px 3px #000;will-change:transform}
.rpgBarra i{display:block;height:5px;border-radius:4px;background:#0009;overflow:hidden;margin-top:2px;border:1px solid #0006}.rpgBarra i b{display:block;height:100%;background:#e5484d}
.rpgBarra.facil{color:#b8c7d4}.rpgBarra.perigo{color:#ff9aa5}
#diario,#rpgModal,#pesca,#morte,#rpgFinal{position:fixed;inset:0;z-index:15;display:grid;place-items:center;background:#040c18cc;padding:max(8px,env(safe-area-inset-top)) 8px 8px;touch-action:pan-y}
#diario[hidden],#rpgModal[hidden],#pesca[hidden],#morte[hidden],#rpgFinal[hidden]{display:none}
.rpgPainel{width:min(880px,97vw);height:min(600px,94dvh);display:flex;flex-direction:column;background:linear-gradient(160deg,#12304a,#0a1a2c);border:1px solid #ffd77b55;border-radius:18px;box-shadow:0 20px 60px #000c;color:#e8f2f8;overflow:hidden;font:14px system-ui}
.rpgPainel header{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid #ffffff1a;flex-wrap:wrap}
.rpgPainel header h2{margin:0 8px 0 4px;font:700 18px Georgia,serif;color:#fff4d9;flex:1;min-width:120px}
.rpgPainel header button{font:700 12px system-ui;padding:7px 10px;border-radius:9px;background:#1d3d58;border:1px solid #ffffff22}
.rpgPainel header button.on{background:#ffd77b;color:#221a10}
.rpgPainel header .fechar{background:#7d2a3a}
.rpgCorpo{flex:1;overflow:auto;padding:12px 14px;-webkit-overflow-scrolling:touch}
.rpgCorpo h3{margin:4px 0 8px;font:700 15px system-ui;color:#ffd77b}
.rpgGrid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.card{background:#ffffff0b;border:1px solid #ffffff17;border-radius:12px;padding:10px}
.attr{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid #ffffff10}.attr .n{flex:1}.attr small{display:block;color:#9fb8cb;font-size:11px}
.attr button,.mini{font:800 13px system-ui;padding:5px 10px;border-radius:8px;background:#2f7a62;border:0;color:#fff}.attr button:disabled,.mini:disabled{opacity:.35}
.mini.alt{background:#3a4f66}.mini.ruim{background:#7d2a3a}.mini.ouro{background:#d9a441;color:#221a10}
.num{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dashed #ffffff12;font-size:13px}.num b{color:#fff4d9}
.xpGrande{height:10px;border-radius:8px;background:#ffffff1c;overflow:hidden;margin:6px 0}.xpGrande i{display:block;height:100%;background:linear-gradient(90deg,#ffd77b,#fff2b8)}
.ramos{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.ramo{border-radius:12px;padding:8px;background:#ffffff08;border:1px solid #ffffff15}.ramo h4{margin:2px 0 8px;font:800 14px system-ui;text-align:center}
.tal{border-radius:10px;padding:8px;margin-bottom:7px;background:#0d2238;border:1px solid #ffffff1a;cursor:pointer;position:relative}
.tal.bloq{opacity:.45}.tal.max{border-color:#ffd77b99}.tal.pode{border-color:#7ee78799;box-shadow:0 0 0 1px #7ee78744 inset}
.tal b{display:block;font-size:13px}.tal small{display:block;color:#a9c3d6;font-size:11.5px;margin-top:3px;line-height:1.35}.tal em{position:absolute;right:8px;top:7px;font-style:normal;font-size:11px;color:#ffd77b}
.tal .ultBtn{margin-top:5px}
.slots{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:10px}
.slot{min-height:64px;border-radius:10px;background:#0d2238;border:1px dashed #ffffff33;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:22px;cursor:pointer;text-align:center;padding:4px}
.slot small{font-size:10px;color:#9fb8cb;line-height:1.15;margin-top:2px}
.bolsa{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:6px}
.it{aspect-ratio:1;border-radius:10px;background:#0d2238;border:1px solid #ffffff1f;display:grid;place-items:center;font-size:24px;position:relative;cursor:pointer;padding:0}
.it em{position:absolute;right:4px;bottom:1px;font:800 11px system-ui;font-style:normal;color:#fff}.it.sel{outline:2px solid #ffd77b}
.detalhe{margin-top:10px;min-height:60px}.detalhe .stats{color:#bfe5ff;font-size:13px;margin:4px 0}.detalhe .acoes{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.cmp{font-size:12px;color:#9fb8cb}.melhor{color:#7ee787}.pior{color:#ff8a9a}
.missao{padding:9px;border-radius:10px;background:#ffffff09;border:1px solid #ffffff16;margin-bottom:8px}.missao.rast{border-color:#9fe3ff88}
.missao b{color:#fff4d9}.missao p{margin:4px 0;color:#bcd3e3;font-size:13px}.missao ul{margin:4px 0;padding-left:18px;font-size:13px;color:#d8ecfa}.missao li.ok{color:#7ee787}
.missao small{color:#9fb8cb}
#mapaCanvas{width:100%;max-width:min(560px,100%);aspect-ratio:1;border-radius:12px;border:1px solid #ffffff33;display:block;margin:0 auto;touch-action:manipulation;cursor:crosshair;background:#0a1a2c}
.mapaLado{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start}.mapaLado>div{flex:1;min-width:220px}
.legenda{font-size:12px;color:#bcd3e3;line-height:1.7}
.besta{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}.besta .card small{color:#a9c3d6;display:block;margin-top:4px;font-size:12px}
.receita{display:flex;gap:10px;align-items:center;padding:8px;border-radius:10px;background:#ffffff09;margin-bottom:6px}.receita .r{font-size:26px;width:36px;text-align:center}.receita .t{flex:1}.receita .t small{display:block;color:#a9c3d6;font-size:12px}
.ing{display:inline-block;margin-right:7px;font-size:12px}.ing.falta{color:#ff8a9a}.ing.ok{color:#7ee787}
.loja{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:7px}
.preco{color:#ffe08a;font-weight:800}
#pesca .lago{width:min(420px,94vw);background:linear-gradient(160deg,#16405e,#0b2238);border-radius:18px;border:1px solid #9fe3ff55;padding:14px;color:#e8f6ff;text-align:center;font:14px system-ui}
#pesca .area{display:flex;gap:14px;justify-content:center;align-items:stretch;margin:10px 0}
#pesca .tubo{width:58px;height:250px;border-radius:14px;background:linear-gradient(#2b6a8f,#123049);position:relative;overflow:hidden;border:2px solid #9fe3ff66}
#pesca .zona{position:absolute;left:4px;right:4px;border-radius:9px;background:#7ee78755;border:2px solid #7ee787}
#pesca .peixe{position:absolute;left:0;right:0;text-align:center;font-size:26px;line-height:30px;height:30px}
#pesca .prog{width:14px;height:250px;border-radius:8px;background:#ffffff1a;position:relative;overflow:hidden}#pesca .prog i{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#ffd77b,#7ee787)}
#pesca button{font:800 16px system-ui;padding:14px 18px;border-radius:12px;background:#2f7a62;width:100%;touch-action:none;user-select:none;-webkit-user-select:none}
#morte section,#rpgFinal section{width:min(460px,94vw);text-align:center;background:radial-gradient(ellipse at 50% 0%,#2c3f5e,#0b1424);border:1px solid #ff9aa566;border-radius:18px;padding:20px;color:#e8f2f8;font:14px system-ui;box-shadow:0 20px 60px #000c}
#morte h2,#rpgFinal h2{font:700 30px Georgia,serif;color:#fff4d9;margin:4px 0 8px}
#morte button,#rpgFinal button,#rpgFinal a{display:block;width:100%;margin-top:8px;font:800 14px system-ui;padding:12px;border-radius:11px;border:0;color:#fff;text-decoration:none}
#morte .sim{background:#2f7a62}#morte .nao{background:#5a2a3a}
#rpgFinal section{border-color:#ffd77b88;max-height:94dvh;overflow:auto}#rpgFinal .peca{background:#ffffff12;border-radius:12px;padding:12px;margin:12px 0;color:#ffe7b0}
#rpgFinal a{background:linear-gradient(120deg,#f4d99e,#deae69);color:#211b24}#rpgFinal button{background:#22605f}
body:not(.playing) :is(#rpgAcao,#rpgHotbar,#rpgMob,#rpgBag,#rpgNums,#rpgBarras),body.cinema :is(#rpgAcao,#rpgHotbar,#rpgMob,#rpgBag,#rpgNums,#rpgBarras,#rpgItens){visibility:hidden}
@media(pointer:coarse){
 #rpgHotbar{display:none}#rpgMob{display:flex}#hud #wallet,#hud #equipped{display:none}
 #rpgBag{right:calc(max(8px,env(safe-area-inset-right)) + 50px);top:max(6px,env(safe-area-inset-top));padding:8px 10px;font-size:16px}
 #rpgAcao{bottom:max(56px,env(safe-area-inset-bottom));font-size:13px;padding:10px 14px}
 #rpgNivel{margin:3px 0 1px;gap:5px}#rpgNivel b{font-size:10px;padding:1px 5px}#rpgMissao{font-size:10.5px;margin-top:3px;padding-top:3px}#rpgMissao b{font-size:10px}
 #rpgItens{top:auto;bottom:150px;right:auto;left:max(8px,env(safe-area-inset-left));align-items:flex-start}
 #rpgBanner{top:40%}#rpgBanner strong{font-size:24px}
 .rpgPainel{height:96dvh;width:98vw;border-radius:14px}.rpgPainel header{padding:5px 6px;gap:4px}.rpgPainel header h2{font-size:15px;min-width:0}.rpgPainel header button{padding:6px 8px;font-size:11px}
 .rpgCorpo{padding:8px 10px}.rpgGrid2{gap:8px}
}
@media(max-width:640px){.rpgGrid2,.ramos{grid-template-columns:1fr}.slots{grid-template-columns:repeat(5,minmax(0,1fr))}}
@media(max-height:460px){.slot{min-height:50px;font-size:18px}.tal{padding:6px}#pesca .tubo,#pesca .prog{height:190px}}
`;
  document.head.appendChild(css);

  // ------------------------------------------------------------------ elementos do HUD
  const hud = $('hud');
  const nivelEl = document.createElement('div'); nivelEl.id = 'rpgNivel'; nivelEl.innerHTML = '<b></b><span class="xp"><i></i></span><small></small>';
  const buffsEl = document.createElement('div'); buffsEl.id = 'rpgBuffs';
  const missaoEl = document.createElement('div'); missaoEl.id = 'rpgMissao';
  hud.querySelector('#bar').before(nivelEl); hud.append(buffsEl, missaoEl);
  const acaoBtn = document.createElement('button'); acaoBtn.id = 'rpgAcao'; acaoBtn.type = 'button'; acaoBtn.hidden = true;
  const hotbarEl = document.createElement('div'); hotbarEl.id = 'rpgHotbar';
  const bagBtn = document.createElement('button'); bagBtn.id = 'rpgBag'; bagBtn.type = 'button'; bagBtn.textContent = '🎒'; bagBtn.title = 'Diário do aventureiro (Tab)';
  const mob = document.createElement('div'); mob.id = 'rpgMob';
  mob.innerHTML = '<button type="button" data-a="esp">★<i></i></button><button type="button" data-a="dash">»<i></i></button><button type="button" data-a="cura">☕</button>';
  const banner = document.createElement('div'); banner.id = 'rpgBanner'; banner.innerHTML = '<strong></strong><small></small>';
  const itens = document.createElement('div'); itens.id = 'rpgItens';
  const nums = document.createElement('div'); nums.id = 'rpgNums';
  const barras = document.createElement('div'); barras.id = 'rpgBarras';
  document.body.append(acaoBtn, hotbarEl, bagBtn, mob, banner, itens, nums, barras);
  acaoBtn.onclick = () => o.interagir?.();
  bagBtn.onclick = () => abrirDiario();
  mob.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); ({esp: o.especial, dash: o.esquivar, cura: o.curaRapida})[b.dataset.a]?.(); });

  function hudUpd(h) {
    const e = E(), need = D.xpParaSubir(e.nivel);
    nivelEl.querySelector('b').textContent = `Nv ${e.nivel}`;
    nivelEl.querySelector('i').style.width = (e.nivel >= D.NIVEL_MAX ? 100 : Math.min(100, e.xp / need * 100)) + '%';
    nivelEl.querySelector('small').textContent = `🪙 ${fmt(e.moedas)}` + (e.pontos || e.ptsTal ? ' • ✦' : '');
    const b = [];
    if (h.escudo > 0) b.push(`🛡 ${Math.ceil(h.escudo)}`);
    if (h.buffs.veloz > 0) b.push(`🍪 ${Math.ceil(h.buffs.veloz)}s`);
    if (h.buffs.forte > 0) b.push(`💪 ${Math.ceil(h.buffs.forte)}s`);
    if (h.buffs.regen > 0) b.push(`🍞 ${Math.ceil(h.buffs.regen)}s`);
    if (h.seguindo) b.push(`🐑 ×${h.seguindo}`);
    if (h.farois > 0) b.push(`🗼 ${Math.ceil(h.farois)}s`);
    const bt = b.map(x => `<span>${x}</span>`).join('');
    if (buffsEl.innerHTML !== bt) buffsEl.innerHTML = bt;
    // missão rastreada
    let txt = '';
    const id = e.rastreada, m = id && o.missaoDef(id);
    if (m && e.missoes[id]?.estado === 'ativa') {
      const pronta = o.missaoPronta(m);
      const ob = pronta ? `Volte para ${D.NPCS[m.npc].nome}` : m.objetivos.map((x, i) => o.textoObjetivo(m, x, i)).filter((x, i) => o.progressoObjetivo(m, m.objetivos[i], i) < (m.objetivos[i].qtd || 1)).slice(0, 2).join(' · ');
      const alvo = o.alvoRastreado(); let dist = '';
      if (alvo) { const d = Math.hypot(alvo.x - o.cam().position.x, alvo.z - o.cam().position.z); if (d > 6) dist = ` • ${Math.round(d)} m`; }
      txt = `<b>✦ ${esc(m.titulo)}</b>${esc(ob)}${dist}`;
    } else if (!Object.keys(e.missoes).length && e.nivel <= 3) txt = '<b>✦ Mundo aberto</b>Saia pelo portão sul até o Largo do Viajante e fale com a Íris.';
    if (missaoEl.innerHTML !== txt) missaoEl.innerHTML = txt;
    // botão de interação
    acaoBtn.hidden = !h.interacao;
    if (h.interacao) { const t = h.interacao + (mobile ? '' : ' (F)'); if (acaoBtn.textContent !== t) acaoBtn.textContent = t; }
    // atalhos (PC) e botões (celular)
    if (!mobile) {
      const hb = o.hotbar(); let html = '';
      for (let i = 0; i < 4; i++) { const id2 = hb[i]; html += id2 ? `<div><small>${i + 1}</small>${D.ITENS[id2].icone}<em>${o.qtd(id2)}</em></div>` : `<div class="vazio"><small>${i + 1}</small></div>`; }
      const ultT = e.ult ? D.TALENTOS.find(t => t.id === e.ult) : null;
      html += `<div class="esp"><small>R</small>${ultT ? ({nevasca: '❄', chuva: '✦', coro: '✝'})[e.ult] : '★'}${h.ultCd > 0 ? `<i style="height:${Math.min(100, h.ultCd / h.ultMax * 100)}%"></i>` : ''}</div>`;
      html += `<div><small>⇧</small>»${h.dashCd > 0 ? `<i style="height:${Math.min(100, h.dashCd / 1.1 * 100)}%"></i>` : ''}</div>`;
      if (hotbarEl.innerHTML !== html) hotbarEl.innerHTML = html;
    } else {
      const [esp, dash] = mob.querySelectorAll('i');
      esp.style.height = h.ultCd > 0 ? Math.min(100, h.ultCd / h.ultMax * 100) + '%' : '0'; dash.style.height = h.dashCd > 0 ? Math.min(100, h.dashCd / 1.1 * 100) + '%' : '0';
      mob.children[0].style.opacity = e.ult ? 1 : .45;
    }
  }

  // ------------------------------------------------------------------ banner, avisos de item, números flutuantes e barras
  let bannerT = 0;
  function bannerFn(titulo, sub, cor = '#ffd36e') {
    banner.querySelector('strong').textContent = titulo; const s = banner.querySelector('small'); s.textContent = sub || ''; s.style.color = cor;
    banner.classList.remove('on'); void banner.offsetWidth; banner.classList.add('on'); bannerT = 3.4;
  }
  function itemToast(icone, texto, cor = '#e8f6ff') {
    const d = document.createElement('div'); d.style.setProperty('--c', cor); d.textContent = `${icone} ${texto}`;
    itens.prepend(d); setTimeout(() => d.remove(), 3300);
    while (itens.children.length > 5) itens.lastChild.remove();
  }
  const POOL = 26, numPool = [], vNum = new T.Vector3();
  for (let i = 0; i < POOL; i++) { const d = document.createElement('div'); d.className = 'rpgNum'; d.hidden = true; nums.append(d); numPool.push({d, t: 0, p: new T.Vector3(), tela: false}); }
  let numI = 0;
  function numero(pos, txt, tipo = 'dano') {
    const n = numPool[numI++ % POOL]; n.d.className = 'rpgNum ' + tipo; n.d.textContent = txt; n.d.hidden = false;
    n.p.copy(pos).add(vNum.set((Math.random() - .5) * .5, 0, (Math.random() - .5) * .5)); n.t = tipo === 'xp' || tipo === 'moeda' ? 1.3 : .95; n.tela = false; n.max = n.t;
  }
  function dano(v) {
    const n = numPool[numI++ % POOL]; n.d.className = 'rpgNum tomado'; n.d.textContent = '-' + v; n.d.hidden = false; n.t = .9; n.max = .9; n.tela = true;
    n.sx = innerWidth * (.5 + (Math.random() - .5) * .1); n.sy = innerHeight * .62;
  }
  const BAR = 10, barPool = [];
  for (let i = 0; i < BAR; i++) { const d = document.createElement('div'); d.className = 'rpgBarra'; d.innerHTML = '<span></span><i><b></b></i>'; d.hidden = true; barras.append(d); barPool.push(d); }
  function frame(cam, dt) {
    const w = innerWidth, h = innerHeight;
    for (const n of numPool) {
      if (n.d.hidden) continue;
      n.t -= dt; if (n.t <= 0) { n.d.hidden = true; continue; }
      const k = 1 - n.t / n.max;
      if (n.tela) { n.d.style.transform = `translate(${n.sx}px,${n.sy - k * 50}px) translate(-50%,-50%)`; n.d.style.opacity = Math.min(1, n.t * 3); continue; }
      vNum.copy(n.p); vNum.y += k * 1.1; vNum.project(cam);
      if (vNum.z > 1 || Math.abs(vNum.x) > 1.2 || Math.abs(vNum.y) > 1.2) { n.d.style.opacity = 0; continue; }
      n.d.style.transform = `translate(${(vNum.x * .5 + .5) * w}px,${(-vNum.y * .5 + .5) * h}px) translate(-50%,-50%) scale(${k < .15 ? .7 + k * 2 : 1})`;
      n.d.style.opacity = Math.min(1, n.t * 3);
    }
    const lista = o.barras?.() || [];
    for (let i = 0; i < BAR; i++) {
      const d = barPool[i], b = lista[i];
      if (!b) { if (!d.hidden) d.hidden = true; continue; }
      vNum.set(b.x, b.y, b.z).project(cam);
      if (vNum.z > 1 || Math.abs(vNum.x) > 1.1 || Math.abs(vNum.y) > 1.1) { d.hidden = true; continue; }
      d.hidden = false;
      d.className = 'rpgBarra' + (b.perigo >= 3 ? ' perigo' : b.perigo <= -4 ? ' facil' : '');
      const t = `Nv ${b.nivel} ${b.nome}`; const sp = d.firstChild; if (sp.textContent !== t) sp.textContent = t;
      d.lastChild.firstChild.style.width = (b.frac * 100).toFixed(1) + '%';
      d.style.transform = `translate(${(vNum.x * .5 + .5) * w}px,${(-vNum.y * .5 + .5) * h}px) translate(-50%,-100%)`;
    }
  }

  // ------------------------------------------------------------------ painéis (diário e janelas)
  let pausado = false, abertoPor = null;
  function pausar() { if (pausado) return; pausado = true; abertoPor = o.jogo.active; if (o.jogo.active) o.pausaLeve(); }
  function retomar() { if (!pausado) return; pausado = false; acoes.fecharPainel(); if (abertoPor) o.retomaLeve(); }
  const diario = document.createElement('div'); diario.id = 'diario'; diario.hidden = true;
  diario.innerHTML = `<div class="rpgPainel" role="dialog" aria-modal="true"><header><h2>Diário do aventureiro</h2>
  <button data-aba="personagem">Personagem</button><button data-aba="talentos">Talentos</button><button data-aba="mochila">Mochila</button><button data-aba="missoes">Missões</button><button data-aba="mapa">Mapa</button><button data-aba="bestiario">Bestiário</button><button class="fechar" data-x>✕</button></header><div class="rpgCorpo"></div></div>`;
  const modal = document.createElement('div'); modal.id = 'rpgModal'; modal.hidden = true;
  modal.innerHTML = '<div class="rpgPainel" role="dialog" aria-modal="true"><header><h2></h2><span class="abas"></span><button class="fechar" data-x>✕</button></header><div class="rpgCorpo"></div></div>';
  document.body.append(diario, modal);
  let aba = 'personagem', selIdx = -1;
  const corpo = diario.querySelector('.rpgCorpo');
  diario.addEventListener('click', e => {
    const b = e.target.closest('[data-aba]'); if (b) { aba = b.dataset.aba; selIdx = -1; render(); return; }
    if (e.target.closest('[data-x]') || e.target === diario) { fechar(); return; }
    const a = e.target.closest('[data-acao]'); if (!a) return;
    const [nome, arg] = a.dataset.acao.split(':');
    if (nome === 'attr') acoes.gastarAtributo(arg);
    if (nome === 'tal') acoes.aprender(arg);
    if (nome === 'ult') acoes.escolherUlt(arg);
    if (nome === 'sel') selIdx = +arg;
    if (nome === 'equipar') { acoes.equipar(+arg); selIdx = -1; }
    if (nome === 'tirar') acoes.desequipar(arg);
    if (nome === 'usar') { acoes.usar(+arg); if (!E().mochila[+arg]) selIdx = -1; }
    if (nome === 'descartar') { if (a.dataset.conf) { acoes.descartar(+arg); selIdx = -1; } else { a.dataset.conf = 1; a.textContent = 'Toque de novo'; return; } }
    if (nome === 'rastrear') acoes.rastrear(arg);
    if (nome === 'viajar') { if (acoes.viajar(arg)) { fechar(); return; } }
    if (nome === 'titulo') acoes.escolherTitulo(arg);
    if (nome === 'apagar') { if (a.dataset.conf) acoes.apagar(); else { a.dataset.conf = 1; a.textContent = 'Toque de novo para apagar TUDO'; return; } }
    render();
  });
  diario.addEventListener('change', e => { if (e.target.id === 'rpgNome') acoes.renomear(e.target.value); });
  function abrirDiario(a) {
    if (!o.jogo.active && !pausado) return;
    if (a) aba = a; selIdx = -1;
    if (modal.hidden === false) modal.hidden = true;
    diario.hidden = false; pausar(); render(); sound(660, .06);
  }
  function fechar() { diario.hidden = true; modal.hidden = true; retomar(); }
  addEventListener('keydown', e => {
    const aberto = !diario.hidden || !modal.hidden;
    if (e.target?.closest?.('input,textarea')) { if (e.code === 'Escape') e.target.blur(); return; }
    if (aberto && (e.code === 'Escape' || (e.code === 'Tab' && !diario.hidden) || (e.code === 'KeyI' && !diario.hidden))) { e.preventDefault(); e.stopImmediatePropagation(); fechar(); return; }
    if (aberto || !o.jogo.active || o.jogo.cena) return;
    if (e.code === 'Tab' || e.code === 'KeyI') { e.preventDefault(); abrirDiario(); }
    if (e.code === 'KeyM') abrirDiario('mapa');
    if (e.code === 'KeyJ') abrirDiario('missoes');
    if (e.code === 'KeyK') abrirDiario('talentos');
  }, true);

  function barraStats(it) {
    return Object.entries(it.stats).map(([k, v]) => D.STATS[k].fmt(v)).join(' · ');
  }
  function nomeItem(it) { return `<b style="color:${D.RARIDADES[it.raridade].cor}">${esc(it.icone)} ${esc(it.nome)}</b>`; }
  function render() {
    diario.querySelectorAll('[data-aba]').forEach(b => b.classList.toggle('on', b.dataset.aba === aba));
    const e = E(), n = o.numeros();
    let h = '';
    if (aba === 'personagem') {
      const need = D.xpParaSubir(e.nivel);
      h += `<div class="rpgGrid2"><div class="card"><h3>${esc(e.nome || 'Aventureiro(a)')} · Nível ${e.nivel}</h3>
        <label style="font-size:12px;color:#9fb8cb">Nome do personagem <input id="rpgNome" maxlength="20" value="${esc(e.nome)}" style="width:100%;margin-top:3px;padding:7px;border-radius:8px;border:1px solid #ffffff33;background:#071b2c;color:#fff;font:inherit;touch-action:auto"></label>
        ${e.titulo ? `<p style="margin:6px 0;color:#ffd77b">🏷 ${esc(D.TITULOS[e.titulo])}</p>` : ''}
        <div class="xpGrande"><i style="width:${e.nivel >= D.NIVEL_MAX ? 100 : Math.min(100, e.xp / need * 100)}%"></i></div>
        <small style="color:#9fb8cb">${e.nivel >= D.NIVEL_MAX ? 'Nível máximo!' : `${fmt(e.xp)} / ${fmt(need)} de experiência`}</small>
        <h3 style="margin-top:12px">Atributos <small style="color:#7ee787">${e.pontos ? `(${e.pontos} para distribuir)` : ''}</small></h3>
        ${D.ATRIBUTOS.map(a => `<div class="attr"><span style="font-size:20px">${a.icone}</span><div class="n"><b>${a.nome}: ${o.attr(a.id)}</b>${o.totalStat(a.id) ? ` <small style="display:inline;color:#7ee787">(+${o.totalStat(a.id)} dos itens)</small>` : ''}<small>${a.desc}</small></div><button data-acao="attr:${a.id}" ${e.pontos ? '' : 'disabled'}>+</button></div>`).join('')}
        </div><div class="card"><h3>Números</h3>
        <div class="num"><span>Energia máxima</span><b>${n.vidaMax}</b></div>
        <div class="num"><span>Dano por magia</span><b>${n.dano.toFixed(1)}</b></div>
        <div class="num"><span>Chance de crítico</span><b>${Math.round(n.critico * 100)}%</b></div>
        <div class="num"><span>Defesa</span><b>${n.defesa} (−${Math.round(100 - 10000 / (100 + n.defesa))}% de dano)</b></div>
        <div class="num"><span>Velocidade</span><b>${Math.round(n.velocidade * 100)}%</b></div>
        <div class="num"><span>Cadência</span><b>${Math.round(n.cadencia * 100)}%</b></div>
        <div class="num"><span>Energia por segundo</span><b>${n.regen.toFixed(1)}</b></div>
        <div class="num"><span>Recarga das magias especiais</span><b>${Math.round(n.recarga * 100)}%</b></div>
        <div class="num"><span>Bônus de experiência</span><b>+${Math.round((n.bonusXP - 1) * 100)}%</b></div>
        <div class="num"><span>Moedas</span><b>🪙 ${fmt(e.moedas)}</b></div>
        <div class="num"><span>Selos do inverno</span><b>${e.selos.length}/3</b></div>
        <div class="num"><span>Bênçãos</span><b>${e.bencaos.map(b => D.BENCAOS[b].nome).join(', ') || '—'}</b></div>
        <div class="num"><span>Krampus e criaturas vencidos</span><b>${fmt(e.stats.abates)}</b></div>
        <div class="num"><span>Tempo de aventura</span><b>${Math.floor(e.tempo / 3600)}h ${Math.floor(e.tempo / 60) % 60}min</b></div>
        ${e.titulos.length ? `<h3 style="margin-top:12px">Títulos</h3>${e.titulos.map(t => `<button class="mini ${e.titulo === t ? 'ouro' : 'alt'}" style="margin:2px" data-acao="titulo:${t}">${esc(D.TITULOS[t])}</button>`).join('')}` : ''}
        <h3 style="margin-top:14px">Controles</h3><small style="color:#a9c3d6;line-height:1.6;display:block">${mobile ? '★ especial · » esquiva · ☕ comer · 🎒 este diário · toque no botão verde para interagir' : 'F interagir · Shift esquiva · R especial · 1–4 comidas · Tab/I diário · M mapa · J missões · K talentos'}</small>
        <button class="mini ruim" style="margin-top:14px" data-acao="apagar">Apagar personagem do RPG</button></div></div>`;
    }
    if (aba === 'talentos') {
      h += `<h3>Pontos de talento: ${e.ptsTal}</h3><small style="color:#a9c3d6">Cada nível dá 1 ponto. Para abrir um nível do ramo, gaste 2 pontos no nível de cima. O último talento de cada ramo é um Especial (tecla R / botão ★).</small><div class="ramos" style="margin-top:10px">`;
      for (const [rid, r] of Object.entries(D.RAMOS)) {
        const noRamo = D.TALENTOS.filter(t => t.ramo === rid).reduce((s, t) => s + o.rank(t.id), 0);
        h += `<div class="ramo"><h4 style="color:${r.cor}">${r.icone} ${r.nome} <small style="color:#9fb8cb">(${noRamo})</small></h4>`;
        for (const t of D.TALENTOS.filter(k => k.ramo === rid)) {
          const rk = o.rank(t.id), aberto = noRamo >= (t.tier - 1) * 2, pode = aberto && e.ptsTal > 0 && rk < t.max;
          h += `<div class="tal ${!aberto ? 'bloq' : ''} ${rk >= t.max ? 'max' : ''} ${pode ? 'pode' : ''}" data-acao="tal:${t.id}"><em>${rk}/${t.max}</em><b>${t.ult ? '★ ' : ''}${t.nome}</b><small>${t.desc(rk)}</small>${!aberto ? `<small>🔒 Precisa de ${(t.tier - 1) * 2} pontos neste ramo</small>` : ''}${t.ult && rk ? `<button class="mini ${e.ult === t.id ? 'ouro' : 'alt'} ultBtn" data-acao="ult:${t.id}">${e.ult === t.id ? 'Especial em uso' : 'Usar como Especial'}</button>` : ''}</div>`;
        }
        h += '</div>';
      }
      h += '</div>';
    }
    if (aba === 'mochila') {
      h += '<h3>Equipamento</h3><div class="slots">';
      for (const s of D.SLOTS) { const it = e.equip[s.id]; h += it ? `<div class="slot" data-acao="tirar:${s.id}" title="Tirar" style="border-style:solid;border-color:${D.RARIDADES[it.raridade].cor}">${esc(it.icone)}<small style="color:${D.RARIDADES[it.raridade].cor}">${esc(it.nome)}</small></div>` : `<div class="slot">${s.icone}<small>${s.nome}</small></div>`; }
      h += `</div><small style="color:#9fb8cb">Toque num item equipado para tirar. Varinhas ficam na Loja de magia da vila.</small><h3 style="margin-top:10px">Mochila (${e.mochila.length}/30) · 🪙 ${fmt(e.moedas)}</h3><div class="bolsa">`;
      e.mochila.forEach((it, i) => {
        if (it.eq) h += `<button class="it ${selIdx === i ? 'sel' : ''}" data-acao="sel:${i}" style="border-color:${D.RARIDADES[it.eq.raridade].cor}">${esc(it.eq.icone)}</button>`;
        else h += `<button class="it ${selIdx === i ? 'sel' : ''}" data-acao="sel:${i}">${D.ITENS[it.id].icone}<em>${it.q}</em></button>`;
      });
      h += '</div><div class="detalhe card">';
      const it = e.mochila[selIdx];
      if (!it) h += '<small style="color:#9fb8cb">Toque num item para ver detalhes.</small>';
      else if (it.eq) {
        const atual = e.equip[it.eq.slot];
        h += `${nomeItem(it.eq)} <small>· ${D.RARIDADES[it.eq.raridade].nome} · nível ${it.eq.nivel}</small><div class="stats">${barraStats(it.eq)}</div>${it.eq.especial ? `<small style="color:#ffd77b">${esc(it.eq.especial)}</small>` : ''}`;
        if (atual) h += `<div class="cmp">Equipado agora: ${esc(atual.nome)} — ${barraStats(atual)}</div>`;
        h += `<div class="acoes"><button class="mini" data-acao="equipar:${selIdx}">Equipar</button><button class="mini ruim" data-acao="descartar:${selIdx}">Jogar fora</button></div>`;
      } else {
        const d = D.ITENS[it.id];
        h += `<b>${d.icone} ${esc(d.nome)}</b> <small>×${it.q}</small><p style="margin:4px 0;color:#bcd3e3;font-size:13px">${esc(d.desc)}</p><small style="color:#9fb8cb">Vale ${d.valor} moedas na carroça do Bartô.</small><div class="acoes">${d.tipo === 'consumivel' ? `<button class="mini" data-acao="usar:${selIdx}">Usar</button>` : ''}${d.tipo !== 'missao' ? `<button class="mini ruim" data-acao="descartar:${selIdx}">Jogar fora</button>` : ''}</div>`;
      }
      h += '</div>';
    }
    if (aba === 'missoes') {
      const ativas = D.MISSOES.filter(m => e.missoes[m.id]?.estado === 'ativa'), feitas = D.MISSOES.filter(m => e.missoes[m.id]?.estado === 'feita');
      h += `<h3>Em andamento (${ativas.length})</h3>`;
      if (!ativas.length) h += '<p style="color:#a9c3d6">Nenhuma missão ativa. Procure pessoas com <b style="color:#ffd36e">!</b> em cima da cabeça. Comece pela Íris, no Largo do Viajante (saindo pelo portão sul da vila).</p>';
      for (const m of ativas) {
        const pronta = o.missaoPronta(m);
        h += `<div class="missao ${e.rastreada === m.id ? 'rast' : ''}"><b>${esc(m.titulo)}</b> <small>· ${esc(D.NPCS[m.npc].nome)} · nível ${m.nivel}</small><p>${esc(m.desc)}</p><ul>${m.objetivos.map((ob, i) => `<li class="${o.progressoObjetivo(m, ob, i) >= (ob.qtd || 1) ? 'ok' : ''}">${esc(o.textoObjetivo(m, ob, i))}</li>`).join('')}</ul>${pronta ? `<p style="color:#7ee787">✓ Pronto! Volte para ${esc(D.NPCS[m.npc].nome)}.</p>` : ''}<button class="mini ${e.rastreada === m.id ? 'ouro' : 'alt'}" data-acao="rastrear:${m.id}">${e.rastreada === m.id ? '✦ Seguindo no mapa' : 'Seguir no mapa'}</button></div>`;
      }
      h += `<h3 style="margin-top:12px">Caçadas da Íris</h3>`;
      for (const b of e.cacadas) h += `<div class="missao"><b>${esc(b.texto)}</b> <small>${b.regiao ? '· ' + REGIOES[b.regiao].nome : ''}</small><p>${b.coleta ? `${o.qtd(b.coleta)}/${b.qtd}` : `${b.prog}/${b.qtd}`} · recompensa: ${fmt(b.recompensa.xp)} XP e 🪙 ${fmt(b.recompensa.moedas)}${o.cacadaPronta(b) ? ' · <b style="color:#7ee787">entregue no mural</b>' : ''}</p></div>`;
      h += `<h3 style="margin-top:12px">Concluídas (${feitas.length}/${D.MISSOES.length})</h3>${feitas.map(m => `<div class="missao" style="opacity:.7"><b>✓ ${esc(m.titulo)}</b> <small>· ${esc(D.NPCS[m.npc].nome)}</small></div>`).join('') || '<p style="color:#a9c3d6">Nenhuma ainda.</p>'}`;
    }
    if (aba === 'mapa') {
      h += `<div class="mapaLado"><canvas id="mapaCanvas" width="560" height="560"></canvas><div><h3>Altares de luz</h3><small style="color:#a9c3d6">Toque num altar aceso no mapa (ou aqui) para viajar.</small><div style="display:grid;gap:5px;margin-top:6px">${ALTARES.map(a => e.altares.includes(a.id) ? `<button class="mini" data-acao="viajar:${a.id}">✦ ${esc(a.nome)}</button>` : `<button class="mini alt" disabled>◇ ${esc(a.nome)} (apagado)</button>`).join('')}</div>
        <div class="legenda" style="margin-top:10px">◆ altar aceso · ◇ altar apagado · <b style="color:#ffd36e">!</b> missão nova · <b style="color:#7ee787">?</b> entregar · ★ missão seguida · ▣ baú · ⬤ você</div>
        <div class="legenda">${Object.values(REGIOES).map(r => `<span style="color:${r.cor}">${r.icone} ${esc(r.nome)}</span> <small>Nv ${r.nivel[0]}–${r.nivel[1]}</small>`).join('<br>')}</div></div></div>`;
    }
    if (aba === 'bestiario') {
      h += `<h3>Bestiário</h3><div class="besta">`;
      for (const [id, d] of Object.entries(D.INIMIGOS)) {
        const visto = e.bestiario[id] !== undefined;
        h += `<div class="card" style="${visto ? '' : 'opacity:.45'}"><b>${visto ? esc(d.nome) : '???'}</b>${d.chefe ? ' <small style="color:#c27cff">chefe</small>' : ''}<small>${visto ? esc(d.lore) : 'Ainda não encontrado.'}</small><small>Vencidos: ${e.bestiario[id] || 0}</small></div>`;
      }
      h += '</div>';
    }
    corpo.innerHTML = h;
    if (aba === 'mapa') desenharMapa();
  }

  // ------------------------------------------------------------------ mapa do mundo
  let base = null;
  const prepararMapa = () => { if (!base) base = mundo.mapaBase(mobile ? 256 : 320); return base; };
  setTimeout(() => { try { prepararMapa(); } catch (e) {} }, 2500);
  const S = LIMITE + 6;
  function marcadores(q, w, toPx, raioVis = Infinity, centro = null) {
    const e = E();
    const perto = (x, z) => !centro || Math.hypot(x - centro.x, z - centro.z) < raioVis;
    // baús abertos não aparecem; os fechados só onde a névoa já sumiu
    for (const b of mundo.baus) if (!b.aberto && perto(b.x, b.z) && visto(b.x, b.z)) { const [x, y] = toPx(b.x, b.z); q.fillStyle = b.tipo === 'gelo' ? '#9fe8ff' : '#d9a441'; q.fillRect(x - 3, y - 3, 6, 6); q.strokeStyle = '#000a'; q.strokeRect(x - 3, y - 3, 6, 6); }
    for (const a of ALTARES) { if (!perto(a.x, a.z)) continue; const [x, y] = toPx(a.x, a.z), on = e.altares.includes(a.id); q.save(); q.translate(x, y); q.rotate(Math.PI / 4); q.fillStyle = on ? '#ffe08a' : '#4a5c70'; q.strokeStyle = '#000b'; q.lineWidth = 1.5; q.fillRect(-5, -5, 10, 10); q.strokeRect(-5, -5, 10, 10); q.restore(); }
    for (const [id, n] of Object.entries(D.NPCS)) {
      if (!perto(n.x, n.z)) continue;
      const minhas = D.MISSOES.filter(m => m.npc === id), [x, y] = toPx(n.x, n.z);
      const pronta = minhas.some(m => e.missoes[m.id]?.estado === 'ativa' && o.missaoPronta(m)) || (id === 'iris' && e.cacadas.some(o.cacadaPronta));
      const nova = minhas.some(m => !e.missoes[m.id] && (m.requer || []).every(r => e.missoes[r]?.estado === 'feita'));
      q.fillStyle = '#0b1424'; q.beginPath(); q.arc(x, y, 6, 0, 7); q.fill();
      q.fillStyle = pronta ? '#7ee787' : nova ? '#ffd36e' : '#c9d6df'; q.font = 'bold 11px system-ui'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(pronta ? '?' : nova ? '!' : '•', x, y + 1);
    }
    const alvo = o.alvoRastreado();
    if (alvo) {
      let [x, y] = toPx(alvo.x, alvo.z);
      if (centro && Math.hypot(alvo.x - centro.x, alvo.z - centro.z) > raioVis) {   // seta na borda do minimapa
        const a = Math.atan2(alvo.z - centro.z, alvo.x - centro.x); x = w / 2 + Math.cos(a) * (w / 2 - 8); y = w / 2 + Math.sin(a) * (w / 2 - 8);
        q.save(); q.translate(x, y); q.rotate(a); q.fillStyle = '#ffd36e'; q.beginPath(); q.moveTo(7, 0); q.lineTo(-5, -5); q.lineTo(-5, 5); q.fill(); q.restore();
      } else { q.fillStyle = '#ffd36e'; q.font = 'bold 15px system-ui'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.strokeStyle = '#000'; q.lineWidth = 3; q.strokeText('★', x, y); q.fillText('★', x, y); }
    }
  }
  let nevoaCv = null;
  function visto(x, z) { const i = Math.floor((x + 150) / 10), j = Math.floor((z + 150) / 10); return E().nevoa[j * 30 + i]; }
  function desenharMapa() {
    const cv = $('mapaCanvas'); if (!cv) return;
    const q = cv.getContext('2d'), w = cv.width, b = prepararMapa(), e = E();
    q.drawImage(b.canvas, 0, 0, w, w);
    const toPx = (x, z) => [(x + S) / (2 * S) * w, (z + S) / (2 * S) * w];
    // névoa: o que ainda não foi visitado fica escuro
    nevoaCv ??= Object.assign(document.createElement('canvas'), {width: 30, height: 30});
    const nq = nevoaCv.getContext('2d'), img = nq.createImageData(30, 30);
    for (let k = 0; k < 900; k++) { const i = k % 30, j = Math.floor(k / 30), vila = Math.max(Math.abs(i * 10 - 145), Math.abs(j * 10 - 145)) <= VILA - 2; img.data.set([6, 16, 28, e.nevoa[k] || vila ? 0 : 215], k * 4); }
    nq.putImageData(img, 0, 0);
    const [fx, fy] = toPx(-150, -150), fw = 300 / (2 * S) * w;
    q.imageSmoothingEnabled = true; q.drawImage(nevoaCv, fx, fy, fw, fw);
    q.font = 'bold 13px Georgia, serif'; q.textAlign = 'center';
    const rot = {bosque: [0, -118], campos: [10, 132], lago: [112, -50], montes: [-110, 0], covil: [COVIL.x, COVIL.z - 30], vila: [0, 0]};
    for (const [id, [x, z]] of Object.entries(rot)) { if (id !== 'vila' && !e.regioes.includes(id)) continue; const [px, py] = toPx(x, z); q.strokeStyle = '#000c'; q.lineWidth = 3; q.strokeText(REGIOES[id].nome, px, py); q.fillStyle = REGIOES[id].cor; q.fillText(REGIOES[id].nome, px, py); }
    q.font = '10px system-ui'; q.fillStyle = '#fff';
    for (const id of e.descobertos) { const L = LUGARES[id]; if (!L) continue; const [px, py] = toPx(L.x, L.z); q.strokeStyle = '#000c'; q.lineWidth = 2.5; q.strokeText(L.nome, px, py + 14); q.fillText(L.nome, px, py + 14); }
    marcadores(q, w, toPx);
    const c = o.cam(), [px, py] = toPx(c.position.x, c.position.z), yaw = c.rotation.y;
    q.fillStyle = '#ff5a6a'; q.strokeStyle = '#fff'; q.lineWidth = 2; q.beginPath(); q.arc(px, py, 6, 0, 7); q.fill(); q.stroke();
    q.beginPath(); q.moveTo(px, py); q.lineTo(px - Math.sin(yaw) * 14, py - Math.cos(yaw) * 14); q.stroke();
    cv.onclick = ev => {
      const r = cv.getBoundingClientRect(), mx = (ev.clientX - r.left) / r.width * w, my = (ev.clientY - r.top) / r.height * w;
      let melhor = null, bd = 18;
      for (const a of ALTARES) { if (!e.altares.includes(a.id)) continue; const [x, y] = toPx(a.x, a.z), d = Math.hypot(x - mx, y - my); if (d < bd) { bd = d; melhor = a; } }
      if (melhor && acoes.viajar(melhor.id)) fechar();
    };
  }
  // minimapa (canto da tela): centrado no jogador, com o mapa base embaixo
  function minimapa(q, w, h, x) {
    const c = o.cam(), p = c.position, R = 44, k = w / (2 * R);
    q.clearRect(0, 0, w, h); q.fillStyle = '#102438'; q.fillRect(0, 0, w, h);
    if (base) { const bw = base.canvas.width, sc = bw / (2 * S); q.drawImage(base.canvas, (p.x - R + S) * sc, (p.z - R + S) * sc, 2 * R * sc, 2 * R * sc, 0, 0, w, h); }
    const toPx = (wx, wz) => [w / 2 + (wx - p.x) * k, h / 2 + (wz - p.z) * k];
    for (const b of x.predios || []) { const [a, bb] = toPx(b.x1, b.z1); q.fillStyle = b.cor; q.globalAlpha = .85; q.fillRect(a, bb, (b.x2 - b.x1) * k, (b.z2 - b.z1) * k); q.globalAlpha = 1; }
    marcadores(q, w, toPx, R, p);
    for (const a of x.alvos || []) { const [ax, ay] = toPx(a.x, a.z); if (Math.abs(ax - w / 2) > w / 2 || Math.abs(ay - h / 2) > h / 2) continue; q.fillStyle = a.cor; q.beginPath(); q.arc(ax, ay, 3.3, 0, 7); q.fill(); q.strokeStyle = '#0008'; q.stroke(); }
    for (const e of x.inimigos || []) {
      const [ex, ey] = toPx(e.position.x, e.position.z); if (Math.abs(ex - w / 2) > w / 2 || Math.abs(ey - h / 2) > h / 2) continue;
      const u = e.userData; q.fillStyle = u.chefe || u.boss ? '#c27cff' : u.flying ? '#b5a4ed' : u.rpg && u.estado === 'idle' ? '#c98a90' : '#ff4d5e';
      const s = u.chefe || u.boss ? 5 : 3; q.fillRect(ex - s / 2, ey - s / 2, s, s);
    }
    for (const ov of o.ovelhas) { const [ox, oy] = toPx(ov.o.position.x, ov.o.position.z); if (Math.abs(ox - w / 2) < w / 2 && Math.abs(oy - h / 2) < h / 2 && ov.estado !== 'curral') { q.fillStyle = '#fff'; q.beginPath(); q.arc(ox, oy, 2.2, 0, 7); q.fill(); } }
    q.fillStyle = '#fff'; q.beginPath(); q.arc(w / 2, h / 2, 3.2, 0, 7); q.fill();
    q.strokeStyle = '#fff'; q.lineWidth = 2; q.beginPath(); q.moveTo(w / 2, h / 2); q.lineTo(w / 2 - Math.sin(c.rotation.y) * 8, h / 2 - Math.cos(c.rotation.y) * 8); q.stroke();
    q.fillStyle = '#b7d1dd'; q.font = '10px system-ui'; q.textAlign = 'center'; q.fillText('N', w / 2, 10);
  }

  // ------------------------------------------------------------------ janelas: loja, oficina, mural
  const mCorpo = modal.querySelector('.rpgCorpo'), mTitulo = modal.querySelector('h2'), mAbas = modal.querySelector('.abas');
  let modo = null, sub = 'comprar';
  modal.addEventListener('click', e => {
    if (e.target.closest('[data-x]') || e.target === modal) { fechar(); return; }
    const s = e.target.closest('[data-sub]'); if (s) { sub = s.dataset.sub; renderModal(); return; }
    const a = e.target.closest('[data-acao]'); if (!a) return;
    const [nome, arg, arg2] = a.dataset.acao.split(':');
    if (nome === 'comprar') acoes.comprar(arg, +arg2);
    if (nome === 'comprarEq') acoes.comprarEquip(+arg);
    if (nome === 'vender') acoes.vender(+arg, a.dataset.tudo === '1');
    if (nome === 'criar') { if (acoes.criar(arg)) { a.textContent = 'Feito! ✓'; } }
    if (nome === 'entregar') acoes.entregarCacada(+arg);
    renderModal();
  });
  function abrirModal(m) { if (!o.jogo.active && !pausado) return; modo = m; sub = m === 'loja' ? 'comprar' : sub; diario.hidden = true; modal.hidden = false; pausar(); renderModal(); sound(660, .06); }
  function renderModal() {
    const e = E(); let h = '';
    mAbas.innerHTML = '';
    if (modo === 'loja') {
      mTitulo.textContent = `Carroça do Bartô · 🪙 ${fmt(e.moedas)}`;
      mAbas.innerHTML = ['comprar', 'equipamentos', 'vender'].map(s => `<button data-sub="${s}" class="${sub === s ? 'on' : ''}">${({comprar: 'Comprar', equipamentos: 'Equipamentos', vender: 'Vender'})[s]}</button>`).join('');
      if (sub === 'comprar') h += '<div class="loja">' + D.LOJA.map(([id, p]) => { const d = D.ITENS[id]; return `<div class="card"><b>${d.icone} ${esc(d.nome)}</b><small style="display:block;color:#a9c3d6;font-size:12px;margin:3px 0">${esc(d.desc)}</small><span class="preco">🪙 ${p}</span> <small style="color:#9fb8cb">(tem ${o.qtd(id)})</small> <button class="mini" style="float:right" data-acao="comprar:${id}:${p}" ${e.moedas < p ? 'disabled' : ''}>Comprar</button></div>`; }).join('') + '</div>';
      if (sub === 'equipamentos') { h += '<small style="color:#a9c3d6">A mercadoria muda a cada 10 minutos.</small><div class="loja" style="margin-top:6px">' + o.ofertas.map((of, k) => `<div class="card">${nomeItem(of.item)}<small style="display:block;color:#a9c3d6">${D.RARIDADES[of.item.raridade].nome} · nível ${of.item.nivel}</small><div class="stats" style="color:#bfe5ff;font-size:13px;margin:4px 0">${barraStats(of.item)}</div><span class="preco">🪙 ${of.preco}</span> <button class="mini" style="float:right" data-acao="comprarEq:${k}" ${e.moedas < of.preco ? 'disabled' : ''}>Comprar</button></div>`).join('') + '</div>'; if (!o.ofertas.length) h += '<p>Tudo vendido! Volte mais tarde.</p>'; }
      if (sub === 'vender') { h += '<small style="color:#a9c3d6">O Bartô paga cerca de 40% do valor.</small><div class="loja" style="margin-top:6px">'; e.mochila.forEach((it, i) => { if (it.eq) h += `<div class="card">${nomeItem(it.eq)}<div style="color:#bfe5ff;font-size:12px;margin:3px 0">${barraStats(it.eq)}</div><span class="preco">🪙 ${Math.round(it.eq.valor * .4)}</span> <button class="mini alt" style="float:right" data-acao="vender:${i}">Vender</button></div>`; else { const d = D.ITENS[it.id]; if (d.tipo === 'missao') return; const v = Math.max(1, Math.round(d.valor * .45)); h += `<div class="card"><b>${d.icone} ${esc(d.nome)}</b> ×${it.q}<br><span class="preco">🪙 ${v} cada</span> <span style="float:right"><button class="mini alt" data-acao="vender:${i}">1</button> <button class="mini alt" data-acao="vender:${i}" data-tudo="1">Todos</button></span></div>`; } }); h += '</div>'; if (!e.mochila.length) h += '<p>Sua mochila está vazia.</p>'; }
    }
    if (modo === 'oficina' || modo === 'cozinha') {
      mTitulo.textContent = modo === 'oficina' ? 'Oficina do Largo' : 'Cozinha';
      h += `<small style="color:#a9c3d6">${modo === 'oficina' ? 'Monte equipamentos e itens especiais. Equipamentos saem no seu nível, com qualidade sorteada.' : 'Comida dá energia e efeitos. Dá para cozinhar na Cozinha da Vó ou em qualquer fogueira.'}</small><div style="margin-top:8px">`;
      for (const r of D.RECEITAS.filter(k => k.local === modo)) {
        const bloq = r.requer && !(e.receitas.includes(r.requer) || e.missoes[r.requer]?.estado === 'feita');
        const res = r.resultado ? D.ITENS[r.resultado[0]] : null;
        const icone = res ? res.icone : r.lendario ? D.LENDARIOS[r.lendario].icone : D.SLOTS.find(s => s.id === r.equipamento).icone;
        const nome = res ? `${res.nome}${r.resultado[1] > 1 ? ' ×' + r.resultado[1] : ''}` : r.lendario ? D.LENDARIOS[r.lendario].nome + ' (lendário)' : `${D.SLOTS.find(s => s.id === r.equipamento).nome}: equipamento ${r.raroMin ? 'raro ou melhor' : 'aleatório'}`;
        h += `<div class="receita" style="${bloq ? 'opacity:.5' : ''}"><div class="r">${icone}</div><div class="t"><b>${esc(nome)}</b><small>${res ? esc(res.desc) : ''}</small>${r.ing.map(([i, q]) => `<span class="ing ${o.qtd(i) >= q ? 'ok' : 'falta'}">${D.ITENS[i].icone} ${o.qtd(i)}/${q}</span>`).join('')}${bloq ? '<small>🔒 Receita ainda não aprendida</small>' : ''}</div><button class="mini" data-acao="criar:${r.id}" ${o.podeCriar(r) ? '' : 'disabled'}>Fazer</button></div>`;
      }
      h += '</div>';
    }
    if (modo === 'mural') {
      mTitulo.textContent = 'Mural de caçadas da Íris';
      h += '<small style="color:#a9c3d6">Três caçadas por vez. Complete e volte aqui para receber; uma nova aparece no lugar.</small><div style="margin-top:8px">';
      for (const b of e.cacadas) {
        const pronta = o.cacadaPronta(b), prog = b.coleta ? Math.min(b.qtd, o.qtd(b.coleta)) : b.prog;
        h += `<div class="missao"><b>📜 ${esc(b.texto)}</b> <small>${b.regiao ? '· ' + REGIOES[b.regiao].nome : ''}</small><p>${prog}/${b.qtd} · recompensa: ${fmt(b.recompensa.xp)} XP e 🪙 ${fmt(b.recompensa.moedas)}</p><button class="mini ${pronta ? 'ouro' : ''}" data-acao="entregar:${b.id}" ${pronta ? '' : 'disabled'}>${pronta ? 'Entregar' : 'Em andamento'}</button></div>`;
      }
      h += '</div>';
    }
    mCorpo.innerHTML = h;
  }

  // ------------------------------------------------------------------ pescaria
  const pesca = document.createElement('div'); pesca.id = 'pesca'; pesca.hidden = true;
  pesca.innerHTML = '<div class="lago"><b style="font:700 20px Georgia,serif;color:#fff4d9">Pescaria no gelo</b><p style="margin:6px 0;color:#bfe5ff;font-size:13px">Segure o botão para subir a faixa verde e mantenha o peixe dentro dela.</p><div class="area"><div class="tubo"><div class="zona"></div><div class="peixe">🐟</div></div><div class="prog"><i></i></div></div><button type="button">Segurar a linha</button></div>';
  document.body.append(pesca);
  function pescar(fim) {
    pesca.hidden = false;
    const tubo = pesca.querySelector('.tubo'), zona = pesca.querySelector('.zona'), peixe = pesca.querySelector('.peixe'), barra = pesca.querySelector('.prog i'), btn = pesca.querySelector('button');
    const H = tubo.clientHeight || 250, ZH = H * .3;
    const sorte = Math.random(), tipo = sorte < .06 ? 'peixe_dourado' : sorte < .3 ? 'peixe_prata' : 'peixe';
    peixe.textContent = D.ITENS[tipo].icone;
    const agil = tipo === 'peixe_dourado' ? 2.1 : tipo === 'peixe_prata' ? 1.5 : 1;
    let zy = H - ZH, zv = 0, fy = H / 2, alvo = H / 2, prog = .3, segura = false, last = performance.now(), tempo = 0, acabou = false;
    const on = e => { e.preventDefault(); segura = true; }, off = () => { segura = false; };
    btn.onpointerdown = on; btn.onpointerup = btn.onpointercancel = btn.onpointerleave = off;
    const kd = e => { if (e.code === 'Space') { e.preventDefault(); segura = true; } }, ku = e => { if (e.code === 'Space') segura = false; };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    function passo(t) {
      if (acabou) return;
      const dt = Math.min(.05, (t - last) / 1000); last = t; tempo += dt;
      zv += (segura ? -900 : 650) * dt; zv *= .9; zy = Math.max(0, Math.min(H - ZH, zy + zv * dt));
      if (zy <= 0 || zy >= H - ZH) zv *= -.3;
      if (Math.random() < dt * 1.6 * agil) alvo = Math.random() * (H - 30);
      fy += (alvo - fy) * Math.min(1, dt * 2.2 * agil);
      const dentro = fy + 15 > zy && fy + 15 < zy + ZH;
      prog = Math.max(0, Math.min(1, prog + (dentro ? .32 : -.22 * agil * .8) * dt));
      zona.style.top = zy + 'px'; zona.style.height = ZH + 'px'; zona.style.background = dentro ? '#7ee78788' : '#7ee78733';
      peixe.style.top = fy + 'px'; barra.style.height = prog * 100 + '%';
      if (prog >= 1 || prog <= 0 || tempo > 25) {
        acabou = true; removeEventListener('keydown', kd); removeEventListener('keyup', ku);
        setTimeout(() => { pesca.hidden = true; fim(prog >= 1 ? tipo : null); }, prog >= 1 ? 350 : 200);
        if (prog >= 1) sound(1319, .3); else sound(220, .3);
        return;
      }
      requestAnimationFrame(passo);
    }
    requestAnimationFrame(t => { last = t; passo(t); });
  }

  // ------------------------------------------------------------------ desmaio e final
  const morte = document.createElement('div'); morte.id = 'morte'; morte.hidden = true;
  morte.innerHTML = '<section role="dialog" aria-modal="true"><small style="letter-spacing:.2em;color:#ff9aa5">✦ VOCÊ DESMAIOU ✦</small><h2>A neve ficou fria demais...</h2><p></p><button class="sim" type="button">Renascer no último altar de luz</button><button class="nao" type="button">Encerrar a partida e ir para o ranking</button></section>';
  const fin = document.createElement('div'); fin.id = 'rpgFinal'; fin.hidden = true;
  fin.innerHTML = '<section role="dialog" aria-modal="true"><small style="letter-spacing:.25em;color:#ffd77b">✦ FIM DA JORNADA ✦</small><h2>Você é a Lenda do Limão!</h2><p>O Krampus Ancião caiu de joelhos... e começou a chorar. Fazia séculos que ninguém olhava para ele sem medo. Os guardiões voltaram a cuidar da terra, as estrelas brilham de novo e até o velho Ancião ganhou um lugar na fileira da frente da peça.</p><p>Porque o Natal é isso: uma luz pequena, numa manjedoura, que chega justamente onde está mais escuro.</p><div class="peca">Agora venha viver o Natal de verdade com a gente!<br><strong id="rpgPeca">Peça de Natal da Paróquia Santo Antônio do Limão</strong></div><p id="rpgFimStats" style="color:#a9c3d6;font-size:13px"></p><a href="/#convite">Ver o convite da peça</a><button type="button">Continuar explorando</button></section>';
  document.body.append(morte, fin);
  fetch('/api/peca').then(r => r.ok ? r.json() : null).then(p => { if (p) $('rpgPeca').textContent = `${p.dia_extenso}, às ${p.hora_texto} · ${p.local}`; }).catch(() => {});
  function morrer(perda, cb) {
    morte.querySelector('p').textContent = perda ? `Você vai renascer no último altar de luz aceso e deixar ${perda} moedas para trás. Tudo o que você aprendeu e equipou continua com você.` : 'Você vai renascer no último altar de luz aceso. Tudo o que você aprendeu e equipou continua com você.';
    morte.hidden = false;
    const [sim, nao] = morte.querySelectorAll('button');
    sim.onclick = () => { morte.hidden = true; cb('renascer'); };
    nao.onclick = () => { morte.hidden = true; cb('fim'); };
    sim.focus();
  }
  function final(cb) {
    const e = E();
    $('rpgFimStats').textContent = `Nível ${e.nivel} · ${fmt(e.stats.abates)} inimigos vencidos · ${Object.values(e.missoes).filter(m => m.estado === 'feita').length} missões · ${Math.floor(e.tempo / 60)} minutos de aventura`;
    fin.hidden = false; fin.querySelector('button').onclick = () => { fin.hidden = true; cb(); };
  }

  return {
    hud: hudUpd, frame, numero, dano, banner: bannerFn, itemToast, abrirDiario, minimapa,
    loja: () => abrirModal('loja'), oficina: local => abrirModal(local), mural: () => abrirModal('mural'),
    pesca: pescar, morte: morrer, final, aberto: () => !diario.hidden || !modal.hidden,
    atualizar: () => { if (!diario.hidden) render(); if (!modal.hidden) renderModal(); },
  };
}
