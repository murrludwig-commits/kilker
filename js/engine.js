// Spiellogik ohne DOM. Alle Multiplikatoren werden als log10 gerechnet, Bestände als D.
import { D, ladd, fmt, fmtL } from './num.js';
import { apply, parse, value } from './data/effects.js';
import * as DP from './data/departments.js';
import { UPGRADES, COMBOS, CHAINS, MACHINES, M_VAL, RECIPES, ABILITIES, WEATHER, LAWS } from './data/upgrades.js';
import { RESEARCH, R_NODES, researchCost, REBIRTH_TREE, PRESTIGE_TREE, ASC_TREE, RETIRED } from './data/trees.js';
import { universe, UM_COST, UM_BASE, UM_GROW, techCost } from './data/universes.js';
import { RELICS, RARITIES, BY_RARITY, SET_FX, CHESTS } from './data/relics.js';
import { ACHS, MISSION_KINDS, MISSION_ORDER, STEPS } from './data/goals.js';
const { DEPTS } = DP;
const L2 = Math.log10(2), Z = () => new D(0, 0), arr = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const UP = Object.fromEntries(UPGRADES.map(u => [u.id, u]));

// ───────── Zustand
export const VERSION = 1;
export function fresh() {
  return {
    v: VERSION, t: 0, last: Date.now(), born: Date.now(),
    res: arr(27, Z), tot: arr(27, Z), own: arr(27, () => [0, 0, 0, 0, 0]), unl: arr(27, i => (i === 1 ? 1 : 0)),
    mgr: arr(27, () => null), du: arr(27, () => [0, 0, 0]), evo: arr(27, () => ({ p: 0, s: 0 })),
    up: {}, rs: {}, rt: {}, pt: {}, at: {}, rel: {}, dr: [0, 0, 0], pity: 0,
    rb: 0, rbt: 0, pr: 0, pp: Z(), asc: 0, ap: 0, u: 1,
    uc: {}, ut: {}, um: {}, tech: {}, mech: {}, ch: { done: {}, act: null },
    mc: arr(10, () => ({})), mb: arr(10, () => 0), rc: {}, cb: {}, chn: arr(12, () => ({ on: 0, b: 0, p: 0 })),
    auto: {}, msn: { n: 0, slots: [] }, ach: {}, sec: {}, ab: {}, buffs: [],
    ct: { click: 0, buy: 0, up: 0, draw: 0, com: 0, chain: 0, rs: 0, fuse: 0, evo: 0, rb: 0, pr: 0, ch: 0, unl: 1, orb: 0, eks: 0 }, runClicks: 0, runT: 0, prT: 0,
    rbf: 0, rbs: 0, law: -1, offer: [], reroll: 0, laws: {}, step: 0,
    best: 0, life: Z(), hist: [],
    set: { num: 'suffix', q: 2, amt: 1, custom: 25, confirm: 1, float: 1, cloud: 1, snd: 1 },
  };
}
export let S = fresh();
export const setState = s => { S = s;
  // Ältere Stände: entfernte Knoten erstatten, Seelenfunken (frühere Währung des Baums) eins zu eins in Wiedergeburten tauschen
  const back = t => { let x = Z(); for (const id in RETIRED[t]) if (S[t][id]) { const [c, f] = RETIRED[t][id]; for (let i = 0; i < S[t][id]; i++) x = x.add(D.of(Math.ceil(c * f ** i))); delete S[t][id]; } return x; };
  let sp = back('rt'); S.pp = S.pp.add(back('pt'));
  if (S.rt.r11 > 1) { for (let i = 1; i < S.rt.r11; i++) sp = sp.add(D.of(Math.ceil(15 * 1.7 ** i))); S.rt.r11 = 1; }
  if (S.seeds !== undefined) { sp = sp.add(D.of(S.seeds)); delete S.seeds; }
  S.rbt = Math.max(S.rbt, S.rb, S.rbs); if (!sp.zero) S.rb = Math.min(1e300, S.rb + Math.floor(sp.num()));
  dirty(); recalc(); fillMissions(); };
const listeners = [];
export const on = f => listeners.push(f);
const emit = (type, data) => listeners.forEach(f => f(type, data));

// ───────── Bonusrechnung
let isDirty = true, stat = {};
export const dirty = () => { isDirty = true; };
export let B = {};               // aktuelle Boni (log10 bzw. additiv)
export let SRC = [];             // Aufschlüsselung [Name, bag]
export let rate = arr(27, () => -Infinity), prodE = -Infinity, clickL = 0, speed = 1, lms = L2;
export const g = t => B[t] || 0;
const has = t => g(t) > 0;
export const rule = () => (S.ch.act ? universe(S.ch.act.u).challenges[S.ch.act.i][2] : {});
const PR_TAB = [0, L2, Math.log10(15), 2, Math.log10(15000), 6, 9];
export const prBase = n => (n <= 6 ? PR_TAB[n] : 9 + (n - 6) * 3.5 + (n - 6) ** 2 * .5);
export const prestigeLog = (n, b = B) => (n ? prBase(n) * (1 + (b.prx || 0) + .1 * S.asc) + (b.prm || 0) : 0);
export const rbShare = (b = B) => 0.01 * 10 ** (b.rbp || 0) * (1 + S.asc); // Urenergie-Bonus je Wiedergeburt
export const rebirthLog = (n, b = B) => Math.log10(1 + n * rbShare(b));
export const ascLog = (n, b = B) => (n ? 6 * n + (b.ascm || 0) : 0);
export const relCount = id => S.rel[id] || 0;
export const relDistinct = () => Object.keys(S.rel).length;
export const setDone = r => BY_RARITY[r].every(x => relCount(x.id));

function buildStatic() {
  const R = rule(), src = [], bag = {};
  const add = (name, f) => { const b = {}; f(b); for (const k in b) bag[k] = (bag[k] || 0) + b[k]; src.push([name, b]); };
  if (!R.noUp) add('Upgrades', b => { for (const u of UPGRADES) apply(b, u.fx, S.up[u.id]); });
  if (!R.noUp) add('Kombinationen', b => { for (const c of COMBOS) if (comboOn(c)) apply(b, c.fx, 1); });
  add('Forschung', b => { for (const id in S.rs) apply(b, R_NODES[id].fx, S.rs[id]); });
  if (!R.noRelic) add('Relikte', b => { for (const id in S.rel) apply(b, RELICS[id].fx, S.rel[id]); for (let r = 0; r < 13; r++) if (setDone(r)) apply(b, SET_FX[r], 1); });
  add('Wiedergeburtsbaum', b => { for (const n of REBIRTH_TREE) apply(b, n.fx, S.rt[n.id]); });
  add('Prestigebaum', b => { for (const n of PRESTIGE_TREE) apply(b, n.fx, S.pt[n.id]); });
  add('Aufstiegsbaum', b => { for (const n of ASC_TREE) apply(b, n.fx, S.at[n.id]); });
  add('Erfolge', b => { const n = Object.keys(S.ach).length; b.all = Math.log10(1 + .04 * n); b.res = Math.log10(1 + .005 * n); });
  add('Missionen', b => { b.all = Math.log10(1 + .02 * S.msn.n); });
  add('Herausforderungen', b => { const n = Object.keys(S.ch.done).length; apply(b, 'all*1000 res*1.5', n); });
  add('Universen', b => {
    for (const u in S.tech) universe(+u).techs.forEach((t, i) => t[1] !== 'mauto=1' && apply(b, t[1], S.tech[u][i]));
    for (const u in S.ut) b.all = (b.all || 0) + .18 * Math.log10(1 + S.ut[u].num());
    apply(b, 'all*1000000000000 res*3', S.u - 1);
  });
  add('Naturgesetz', b => { if (S.law >= 0) apply(b, LAWS[S.law].fx, 1); });
  add('Gesetzbuch', b => { b.all = Math.log10(1 + .15 * Object.keys(S.laws).length); });
  add('Spezialmaschinen', b => { for (const r of RECIPES) apply(b, r.fx, S.rc[r.id]); });
  stat = bag; SRC = src;
  isDirty = false;
}
export const comboOn = c => (S.up[c.a] || 0) >= c.al && (S.up[c.b] || 0) >= c.bl;
export const machVal = (id, tier) => M_VAL[MACHINES[id].t] * 3.7 ** (tier - 1);
export const synergy = d => { // [Effekttyp, log10-Bonus]
  const dep = DEPTS[d - 1], e = S.evo[d];
  if (!dep.fx || S.tot[d].zero) return [dep.fx, 0];
  return [dep.fx, dep.p * Math.log10(1 + Math.min(1e300, S.tot[d].num())) * (1 + g('syn')) * (1 + .02 * S.du[d][2]) * (1 + (e.p === 2 ? .08 * e.s : 0) + (e.s > 5 ? .25 : 0))];
};
export const active = d => S.unl[d] && !(rule().maxDept < d);
export const weather = (t = Date.now()) => WEATHER[Math.floor(t / 9e5) * 7 % WEATHER.length];
export const msCount = n => (n < 10 ? 0 : n < 25 ? 1 : n < 50 ? 2 : 2 + Math.floor(n / 50));
export const msNext = n => (n < 10 ? 10 : n < 25 ? 25 : (Math.floor(n / 50) + 1) * 50);
export const mgrLog = d => { const m = S.mgr[d]; return m ? Math.log10(1 + (.25 + .1 * m.l) * 10 ** g('mgr') * (m.s === 0 ? 2 : 1)) : 0; };

// Kosmische Dämpfung: Bonus eines Durchlaufs wächst jenseits der Schwelle langsamer. Prestige, Aufstieg und Universen zählen voll.
export const DAMP = { tE: 2, aE: .67, tR: 1, aR: .62 };
const damp = (x, t, a) => (x > t ? t * (x / t) ** a : x);
export let dampL = 0;
const M_SCALE = { luck: .12, off: .12, res: .4, d7: .6, d8: .6, d16: .6 };
const FULL = ['Naturgesetz', 'Gesetzbuch', 'Universen', 'Herausforderungen', 'Wiedergeburtsbaum', 'Prestigebaum', 'Aufstiegsbaum'];
let dyn = [], UNI = 0;
export function recalc() {
  if (isDirty) buildStatic();
  B = { ...stat }; dyn = [];
  const R = rule(), add = (name, fx, l = 1, k = 1) => { const b = {}; apply(b, fx, l, k); for (const x in b) B[x] = (B[x] || 0) + b[x]; dyn.push([name, b]); };
  add('Kosmisches Wetter', weather()[1]);
  for (const b of S.buffs) add(b.name, b.fx);
  for (const c of CHAINS) if (S.chn[c.id].b) for (const e of parse(c.fx)) { const v = Math.log10(1 + e.v * S.chn[c.id].b * 10 ** g('chn')); B[e.t] = g(e.t) + v; dyn.push(['Produktionsketten', { [e.t]: v }]); }
  UNI = FULL.reduce((a, n) => a + (SRC.find(x => x[0] === n)[1].all || 0), 0);
  const syn = {};
  for (let d = 2; d <= 26; d++) if (active(d)) { const [t, v] = synergy(d); B[t] = g(t) + v; syn[t] = (syn[t] || 0) + v; }
  dyn.push(['Abteilungssynergien', syn]);
  B.fus = damp(g('fus'), 1, .6); const fus = 10 ** B.fus;
  for (const m of MACHINES) { let s = 0; for (const t in S.mc[m.id]) s += S.mc[m.id][t] * machVal(m.id, +t); if (s) { const v = damp(Math.log10(1 + s * fus), 1, .6) * (M_SCALE[m.t] || 1); B[m.t] = g(m.t) + v; dyn.push(['Maschinen', { [m.t]: v }]); } }
  const mm = mechMult(); B.all = g('all') + mm; dyn.push([universe(S.u).name + ': Mechanik', { all: mm }]);
  const rb = rebirthLog(S.rb), pr = prestigeLog(S.pr), as = ascLog(S.asc);
  dyn.push(['Wiedergeburten', { all: rb }], ['Prestige', { all: pr }], ['Aufstiege', { all: as }]);
  const ch = Math.min(1, .02 + g('crit')), cx = critX(), cr = Math.log10(1 + ch * cx * .05);
  dyn.push(['Kritische Stöße', { all: cr }]);
  B.all += rb + pr + as + cr;
  B.res = g('res') + pr * .1 + as * .05;
  B.luck = damp(g('luck'), .5, .5);
  B.speed = g('speed') > 2 ? 2 + (g('speed') - 2) * .3 : g('speed');
  speed = 10 ** B.speed; lms = L2 * (1 + g('ms'));
  for (let d = 1; d <= 26; d++) {
    rate[d] = -Infinity;
    if (!active(d)) continue;
    const base = d === 1 ? DP.E_BASE : DP.R_BASE, e = S.evo[d];
    let l = -Infinity;
    S.own[d].forEach((n, t) => { if (n) l = ladd(l, Math.log10(n * base[t]) + msCount(n) * lms); });
    if (l === -Infinity) continue;
    l += g('d' + d) + S.du[d][0] * L2 + mgrLog(d) + (e.p === 1 ? e.s * .6 : 0) + (e.s > 5 ? 2 : 0) + (d === 1 ? B.all : B.res);
    const meta = d === 1 ? pr + as + rb + UNI : pr * .1 + as * .05, x = d === 1 ? damp(l - meta, DAMP.tE, DAMP.aE) : damp(l - meta, DAMP.tR, DAMP.aR); if (d === 1) dampL = x + meta - l; l = x + meta;
    if (d === 1 && R.exp && l > 0) l *= R.exp;
    rate[d] = l + B.speed;
  }
  prodE = rate[1];
  clickL = R.noClick ? -Infinity : ladd(damp(g('click'), 1.5, .5) + Math.max(0, prodE) * .5, prodE + Math.log10(cpsShare()));
  return B;
}
export const cpsShare = () => g('cps') * (1 + g('click') * .05); // Klickkraft stärkt auch den Produktionsanteil
export const critX = () => 5 + g('critx') + Math.max(0, .02 + g('crit') - 1) * 50;
export const critC = () => Math.min(1, .02 + g('crit'));
export function breakdown(t) {
  const m = new Map();
  for (const [n, b] of [...SRC, ...dyn]) if (b[t]) m.set(n, (m.get(n) || 0) + b[t]);
  return [...m].sort((a, b) => b[1] - a[1]);
}

// ───────── Ressourcen
export const stock = c => S.res[c || 1];
export const L = () => S.tot[1].log10();
function gain(d, x) { S.res[d] = S.res[d].add(x); S.tot[d] = S.tot[d].add(x); if (d === 1) S.life = S.life.add(x); }
const pay = (d, x) => { S.res[d] = S.res[d].sub(x); };
// Geometrische Kosten: Summe von k Stufen ab n, alles in log10
export const sumCost = (c0, lg, n, k) => { const q = lg * k; return c0 + lg * n + (q > 15 ? q : Math.log10(10 ** q - 1)) - Math.log10(10 ** lg - 1); };
export function maxBuy(c0, lg, n, have) {
  const a = have - (c0 + lg * n) + Math.log10(10 ** lg - 1);
  const k = Math.floor((a > 15 ? a : Math.log10(10 ** a + 1)) / lg + 1e-9);
  return Math.max(0, Number.isFinite(k) ? k : 0);
}
const amount = (mode, max, n) => (mode === 'max' ? Math.max(1, max) : mode === 'ms' ? msNext(n) - n : mode === 'custom' ? S.set.custom : +mode || 1);

// ───────── Anlagen
export function prodCost(d, t) { // {cur, c0, lg}
  const dep = DEPTS[d - 1], red = g('cost') + S.du[d][1] * Math.log10(1.15) + (S.mgr[d]?.s === 1 ? 1 : 0) - (rule().cost || 0);
  if (d === 1) return { cur: 1, c0: DP.E_COST[t] - red, lg: Math.log10(DP.E_GROW[t]) };
  const lg = Math.log10(DP.R_GROW[t]);
  if (t < 3) return { cur: 1, c0: dep.u + DP.R_COST[t] - red, lg };
  return dep.from === 1 ? { cur: 1, c0: dep.u + 1 + DP.CHAIN_COST[t - 3] - red, lg } : { cur: dep.from, c0: DP.CHAIN_COST[t - 3] - red * .1, lg };
}
export function prodOffer(d, t, mode = S.set.amt) {
  const c = prodCost(d, t), n = S.own[d][t], max = maxBuy(c.c0, c.lg, n, S.res[c.cur].log10()), k = amount(mode, max, n);
  return { ...c, k, max, cost: sumCost(c.c0, c.lg, n, k), ok: k <= max && k > 0 };
}
export function buyProd(d, t, mode, share = 1) {
  if (!active(d)) return 0;
  let o;
  if (share < 1) {
    const c = prodCost(d, t), k = maxBuy(c.c0, c.lg, S.own[d][t], S.res[c.cur].log10() + Math.log10(share));
    o = { ...c, k, cost: sumCost(c.c0, c.lg, S.own[d][t], k), ok: k > 0 };
  } else o = prodOffer(d, t, mode);
  if (!o.ok) return 0;
  pay(o.cur, D.log(o.cost)); S.own[d][t] += o.k; S.ct.buy += o.k;
  return o.k;
}

// ───────── Abteilungen
const COND = {
  E: v => L() >= v, res: (d, v) => S.tot[d].log10() >= v, own: (d, t, n) => (t < 0 ? S.own[d].reduce((x, y) => x + y, 0) : S.own[d][t]) >= n, rs: id => !!S.rs[id], rb: n => S.ct.rb >= n, pr: n => S.ct.pr >= n,
  asc: n => S.asc >= n, msn: n => S.msn.n >= n, ach: n => Object.keys(S.ach).length >= n, rel: n => relDistinct() >= n, com: n => S.ct.com >= n, sec: n => Object.keys(S.sec).length >= n,
};
export const condOk = ([k, ...a]) => COND[k](...a);
export function condText([k, ...a]) {
  switch (k) {
    case 'E': return `${fmtL(a[0])} Urenergie in diesem Durchlauf`;
    case 'res': return `${fmtL(a[1])} ${DEPTS[a[0] - 1].res} erzeugt`;
    case 'own': return a[1] < 0 ? `${a[2]} Anlagen: ${DEPTS[a[0] - 1].name}` : `${a[2]} × ${DEPTS[a[0] - 1].prods[a[1]]}`;
    case 'rs': return `Forschung „${R_NODES[a[0]].name}“`;
    case 'rb': return `${a[0]} Wiedergeburt${a[0] > 1 ? 'en' : ''}`;
    case 'pr': return `${a[0]} Prestige`;
    case 'asc': return `${a[0]} Aufstieg${a[0] > 1 ? 'e' : ''}`;
    case 'msn': return `${a[0]} Missionen erfüllt`;
    case 'ach': return `${a[0]} Erfolge`;
    case 'rel': return `${a[0]} verschiedene Relikte`;
    case 'com': return `${a[0]} gefangene Kometen`;
    default: return `${a[0]} Geheimnisse entdeckt`;
  }
}
function checkUnlocks() {
  for (const d of DEPTS) if (!S.unl[d.id] && d.need.every(condOk)) {
    S.unl[d.id] = 1; S.ct.unl = Math.max(S.ct.unl, S.unl.filter(Boolean).length); emit('unlock', d);
  }
}
export const mgrCost = d => { const m = S.mgr[d], u = DEPTS[d - 1].u; return d === 1 && !m ? 3 : u + 2.5 + (m ? (m.l + 1) * 1.6 : 0); };
export function hireMgr(d) {
  const c = mgrCost(d);
  if (!active(d) || S.res[1].log10() < c) return false;
  pay(1, D.log(c)); if (S.mgr[d]) S.mgr[d].l++; else S.mgr[d] = { l: 0, s: 0 };
  return true;
}
export const cycleMgr = d => { if (S.mgr[d]) S.mgr[d].s = (S.mgr[d].s + 1) % 3; };
export const DU_INFO = [['Ausbau', 'Produktion ×2'], ['Kostenplanung', 'Anlagenkosten ÷1,15'], ['Synergiepflege', 'Synergieeffekt +2 %']];
export const DU_MAX = [0, 40, 30];
export const duCost = (d, i) => ({ c0: (d === 1 ? [3.5, 5, 6][i] : [2, 2.5, 3][i]) - g('ucost') * .5, lg: Math.log10(d === 1 ? [3000, 60, 100][i] : [12, 9, 15][i]) });
export function buyDu(d, i, mode = 1, share = 1) {
  if (!active(d) || d === 1 && i === 2) return 0;
  const { c0, lg } = duCost(d, i), n = S.du[d][i], have = S.res[d].log10() + Math.log10(share);
  let k = Math.min(maxBuy(c0, lg, n, have), DU_MAX[i] ? DU_MAX[i] - n : Infinity);
  if (mode !== 'max') k = Math.min(k, 1);
  if (k <= 0) return 0;
  pay(d, D.log(sumCost(c0, lg, n, k))); S.du[d][i] += k; S.ct.up += k;
  return k;
}
export const ownSum = d => S.own[d].reduce((a, b) => a + b, 0);
export function evoNext(d) { // nächste Evolutionsstufe
  const s = S.evo[d].s, nb = x => x < 1 || x > 26 || S.evo[x].s >= 5;
  if (s < 5) return { s, need: DP.EVO_AT[s], cost: DP.EVO_COST[s] + (d === 1 ? 4 + s * 4 : 0), hidden: false };
  if (s === 5) return { s, need: 1000, cost: d === 1 ? 45 : 24, hidden: !(nb(d - 1) && nb(d + 1)) };
  return null;
}
export function evolve(d, path = 1) {
  const n = evoNext(d), e = S.evo[d];
  if (!n || n.hidden || !active(d) || ownSum(d) < n.need || S.res[d].log10() < n.cost) return false;
  pay(d, D.log(n.cost)); if (!e.p) e.p = d === 1 ? 1 : path; e.s++; S.ct.evo++;
  return true;
}

// ───────── Upgrades
export const upVisible = u => (!u.cur || S.unl[u.cur]) && (!u.need || condOk(u.need)) && (S.up[u.id] > 0 || (u.cur ? !S.tot[u.cur].zero : S.best >= u.c - 1.5));
export function upOffer(u, mode = S.set.amt) {
  const n = S.up[u.id] || 0, c0 = u.c - g('ucost'), lg = Math.log10(u.g), left = u.max ? u.max - n : Infinity, max = Math.min(left, maxBuy(c0, lg, n, stock(u.cur).log10()));
  const k = Math.min(left, mode === 'ms' ? 1 : amount(mode, max, 0));
  return { n, k, max, left, cost: sumCost(c0, lg, n, Math.max(1, k)), ok: k > 0 && k <= max };
}
export function buyUp(id, mode, share = 1) {
  const u = UP[id], c = u.cur || 1;
  if (rule().noUp || u.cur && !active(u.cur)) return 0;
  const o = upOffer(u, mode);
  let k = o.k;
  if (share < 1) k = Math.min(o.left, maxBuy(u.c - g('ucost'), Math.log10(u.g), o.n, stock(u.cur).log10() + Math.log10(share)));
  else if (!o.ok) return 0;
  if (k <= 0) return 0;
  pay(c, D.log(sumCost(u.c - g('ucost'), Math.log10(u.g), o.n, k)));
  S.up[id] = o.n + k; S.ct.up += k;
  for (const cb of COMBOS) if (!S.cb[cb.id] && comboOn(cb)) { S.cb[cb.id] = 1; emit('combo', cb); }
  dirty();
  return k;
}

// ───────── Forschung
export const rsState = id => {
  const n = R_NODES[id], l = S.rs[id] || 0, prev = n.i ? n.branch.nodes[n.i - 1] : null;
  const open = !prev || S.rs[prev.id] > 0, full = n.max && l >= n.max, cost = researchCost(n, l) - g('rcost');
  return { l, open, full, cost, ok: S.unl[15] && open && !full && S.res[15].log10() >= cost };
};
export function buyRs(id) {
  const s = rsState(id);
  if (!s.ok) return false;
  pay(15, D.log(s.cost)); S.rs[id] = s.l + 1; S.ct.rs++; dirty();
  return true;
}

// ───────── Fertigkeitsbäume
export const TREES = { rt: [REBIRTH_TREE, 'rb'], pt: [PRESTIGE_TREE, 'pp'], at: [ASC_TREE, 'ap'] };
export function nodeState(tree, n) {
  const l = S[tree][n.id] || 0, open = !n.req.length || n.req.some(r => S[tree][r]), full = n.max && l >= n.max;
  const cost = Math.ceil(n.cost * n.inc ** l), have = S[TREES[tree][1]];
  return { l, open, full, cost, ok: open && !full && D.of(have).gte(D.of(cost)) };
}
export function buyNode(tree, id) {
  const [list, cur] = TREES[tree], n = list.find(x => x.id === id), s = nodeState(tree, n);
  if (!s.ok) return false;
  S[cur] = tree === 'pt' ? S[cur].sub(D.of(s.cost)) : Math.max(0, S[cur] - s.cost); // im Wiedergeburtsbaum schwindet damit auch der Bonus
  S[tree][id] = s.l + 1; dirty();
  return true;
}

// ───────── Relikte
export const chestOpen = c => (c === 0 ? S.unl[16] || S.ct.draw > 0 && S.best >= 8 : c === 1 ? !!S.unl[16] : S.ct.pr > 0);
export const chestCur = c => (c === 0 ? S.res[1] : c === 1 ? S.res[16] : S.uc[S.u] || Z());
const CH = [[7, .3], [1.5, .07], [1.5, .03]];
export const chestCost = (c, k) => sumCost(CH[c][0], CH[c][1], S.dr[c], k);
export const chestMax = c => maxBuy(CH[c][0], CH[c][1], S.dr[c], chestCur(c).log10());
export function chances(c) {
  const ch = CHESTS[c], luck = ch.luck * 10 ** g('luck');
  const w = RARITIES.map(r => (r.i <= ch.top ? r.w * Math.min(luck ** (r.i * .25), 1e6 / r.w) : 0)), s = w.reduce((a, b) => a + b, 0);
  return w.map(x => x / s);
}
export function giveRelic(id) {
  const r = RELICS[id];
  if (relCount(id) >= r.max) return false;
  S.rel[id] = relCount(id) + 1; dirty();
  return true;
}
export function draw(c, k, free = false) {
  if (!free && !chestOpen(c)) return null;
  if (k === 'max') k = Math.min(1000, chestMax(c));
  if (k < 1 || !free && chestMax(c) < k) return null;
  if (!free) { const cost = D.log(chestCost(c, k)); if (c === 2) S.uc[S.u] = S.uc[S.u].sub(cost); else pay(c ? 16 : 1, cost); S.dr[c] += k; }
  S.ct.draw += k;
  const p = chances(c), out = {}; let refund = 0;
  for (let i = 0; i < k; i++) {
    let x = Math.random(), r = 0;
    while (r < 10 && (x -= p[r]) > 0) r++;
    if (++S.pity >= 60 && r < 3) r = 3;
    if (r >= 3) S.pity = 0;
    // volle Seltenheiten rutschen eine Stufe nach oben, sonst Staub
    let pool = [];
    for (let q = r; q <= CHESTS[c].top && !pool.length; q++) pool = BY_RARITY[q].filter(z => relCount(z.id) < z.max);
    if (!pool.length) { refund++; continue; }
    const z = pool[Math.floor(Math.random() * pool.length)], o = out[z.id] ||= { id: z.id, k: 0, neu: !relCount(z.id) };
    o.k++; S.rel[z.id] = relCount(z.id) + 1;
  }
  if (refund) gain(16, D.of(refund * 50));
  if (c === 2 && k >= 100 && !free) secret(10);
  dirty();
  return { list: Object.values(out).sort((a, b) => RELICS[b.id].r - RELICS[a.id].r || b.id - a.id), refund, k };
}
export function unique(k) { const r = BY_RARITY[12][k]; if (giveRelic(r.id)) emit('relic', r); }
export function secret(k) { if (S.sec[k]) return; S.sec[k] = 1; giveRelic(BY_RARITY[11][k].id); emit('secret', k); }

// ───────── Maschinen
export const mcCost = id => 1.5 + S.mb[id] * .045;
export function buyMachine(id, k = 1) {
  const max = maxBuy(1.5, .045, S.mb[id], S.res[7].log10()); if (k === 'max') k = max;
  if (!S.unl[7] || k < 1 || k > max) return 0;
  pay(7, D.log(sumCost(1.5, .045, S.mb[id], k))); S.mb[id] += k; S.mc[id][1] = (S.mc[id][1] || 0) + k;
  return k;
}
export function fuse(id, tier = 0) { // 0 = alles
  let c = 0; const m = S.mc[id];
  for (let t = tier || 1; t <= (tier || 40); t++) {
    const k = tier ? (m[t] >= 3 ? 1 : 0) : Math.floor((m[t] || 0) / 3);
    if (!k) continue;
    m[t] -= 3 * k; if (!m[t]) delete m[t]; m[t + 1] = (m[t + 1] || 0) + k; c += k;
  }
  S.ct.fuse += c;
  if (MACHINES.every(x => Object.keys(S.mc[x.id]).some(t => t >= 3))) secret(9);
  return c;
}
export const topTier = id => Math.max(0, ...Object.keys(S.mc[id]).map(Number));
export function combine(a, b) { // geheime Rezepte
  const r = RECIPES.find(x => x.a === a && x.b === b || x.a === b && x.b === a), ta = topTier(a), tb = topTier(b), min = 4 + 2 * (r ? S.rc[r.id] || 0 : 0);
  if (!r) return { ok: false, msg: 'Diese beiden Maschinen reagieren nicht miteinander.' };
  if (ta < min || tb < min) return { ok: false, msg: `Etwas regt sich, aber beide Maschinen müssen Stufe ${min} erreichen.` };
  for (const [i, t] of [[a, ta], [b, tb]]) if (!--S.mc[i][t]) delete S.mc[i][t];
  S.rc[r.id] = (S.rc[r.id] || 0) + 1; S.ct.fuse++; dirty();
  return { ok: true, r, msg: `${r.name} erschaffen` };
}

// ───────── Produktionsketten
export const chainOpen = c => c.inp.every(d => S.unl[d]);
export const chainCost = (c, b = S.chn[c.id].b) => 2.5 + b * .16;
export const CHAIN_T = 10;
function tickChains(dt, off) {
  for (const c of CHAINS) {
    const s = S.chn[c.id];
    if (!s.on || !chainOpen(c) || off && !autoOn('chain')) continue;
    let left = dt * speed;
    for (let i = 0; i < 25 && left > 0; i++) {
      if (!s.p) { const k = chainCost(c); if (!c.inp.every(d => active(d) && S.res[d].log10() >= k)) break; c.inp.forEach(d => pay(d, D.log(k))); s.p = 1e-9; }
      const need = CHAIN_T - s.p;
      if (left < need) { s.p += left; break; }
      left -= need; s.p = 0; s.b++; S.ct.chain++;
    }
  }
}

// ───────── Universum: Maschinen, Technologien, Mechanik
const mach = u => S.um[u] ||= [0, 0, 0, 0];
export const ucOf = u => S.uc[u] || Z();
export const uniOpen = () => S.ct.pr > 0;
export const umCost = (u, i, k = 1) => sumCost(UM_COST[i] - (i ? 0 : 1), Math.log10(UM_GROW), mach(u)[i], k);
export function ucRate(u) {
  let s = .05; mach(u).forEach((n, i) => { s += n * UM_BASE[i] * 2 ** Math.floor(n / 25); });
  return Math.log10(s) + g('uni') + (u === S.u ? mechUc() : 0) + g('speed') * .5 + Math.log10(1 + S.best / 60);
}
function gainUc(u, x) { S.uc[u] = ucOf(u).add(x); S.ut[u] = (S.ut[u] || Z()).add(x); }
export function buyUm(u, i, mode = S.set.amt) {
  const max = maxBuy(UM_COST[i] - (i ? 0 : 1), Math.log10(UM_GROW), mach(u)[i], ucOf(u).log10()), k = mode === 'custom' ? S.set.custom : mode === 'max' ? max : mode === 'ms' ? 25 - mach(u)[i] % 25 : +mode;
  if (k < 1 || k > max) return 0;
  S.uc[u] = ucOf(u).sub(D.log(umCost(u, i, k))); mach(u)[i] += k;
  return k;
}
export function techState(u, i) {
  const l = S.tech[u]?.[i] || 0, max = universe(u).techs[i][2], cost = techCost(i, l, max), full = max && l >= max;
  return { l, max, cost, full, ok: !full && ucOf(u).log10() >= cost };
}
export function buyTech(u, i) {
  const s = techState(u, i); if (!s.ok) return false;
  S.uc[u] = ucOf(u).sub(D.log(s.cost)); (S.tech[u] ||= {})[i] = s.l + 1; dirty();
  return true;
}
export const mechKind = () => universe(S.u).mech;
export const mechAuto = () => !!S.tech[S.u]?.[3];
export const poleTarget = () => Math.sin(S.t / 97) * 60 + Math.sin(S.t / 41) * 35;
export const resoPos = () => .5 + .5 * Math.sin(S.t * 2.2);
export const RESO = [.42, .62];
export function mechMult() {
  if (!uniOpen()) return 0;
  const m = S.mech;
  switch (mechKind()) {
    case 'spark': return m.on > S.t ? 1 : 0;
    case 'frost': return m.mode === 1 ? -L2 : m.mode === 2 && m.v > 0 ? Math.log10(8) : 0;
    case 'heat': return m.melt > S.t ? Math.log10(.2) : Math.log10(1 + ((m.v || 0) / 100) ** 2 * 8);
    case 'reso': return Math.log10(1 + (m.v || 0) * .75);
    case 'pole': return Math.log10(1 + 11 * Math.max(0, 1 - Math.abs((m.v || 0) - poleTarget()) / 60) ** 2);
    default: return 0;
  }
}
const mechUc = () => (mechKind() === 'frost' ? (S.mech.mode === 2 && S.mech.v > 0 ? Math.log10(3) : 0) : mechKind() === 'time' ? .2 : Math.max(-.3, mechMult() * .5));
function burst(sec) { // sofortige Produktion
  for (let d = 1; d <= 26; d++) if (rate[d] > -Infinity) gain(d, D.log(rate[d] + Math.log10(sec)));
}
export function mechAct(a, v) {
  const m = S.mech;
  if (!uniOpen()) return;
  switch (mechKind()) {
    case 'spark': if ((m.v || 0) >= 100) { m.v = 0; m.on = S.t + 20; gainUc(S.u, D.log(ucRate(S.u) + 2)); emit('fx', 'burst'); } break;
    case 'frost': m.mode = m.mode === a ? 0 : a; break;
    case 'heat': m.goal = v; break;
    case 'reso': { const p = resoPos(), hit = p > RESO[0] && p < RESO[1]; m.v = hit ? Math.min(20, (m.v || 0) + 1) : Math.floor((m.v || 0) / 2); m.hold = S.t + 45; if (hit) gainUc(S.u, D.log(ucRate(S.u) + 1)); emit('fx', hit ? 'burst' : 'miss'); return hit; }
    case 'time': { const k = Math.min(a, Math.floor(m.v || 0)); if (k > 0) { m.v -= k; burst(k * 240); gainUc(S.u, D.log(ucRate(S.u) + Math.log10(k * 60))); emit('fx', 'burst'); } break; }
    case 'pole': m.v = v;
  }
}
function tickMech(dt) {
  const m = S.mech, au = mechAuto();
  switch (mechKind()) {
    case 'spark': m.v = Math.min(100, (m.v || 0) + dt * .8); if (au && m.v >= 100) mechAct(); break;
    case 'frost':
      m.v ||= 0;
      if (au) m.mode = m.mode === 2 ? (m.v <= 0 ? 1 : 2) : m.v >= 300 ? 2 : 1;
      if (m.mode === 1) m.v = Math.min(600, m.v + dt * 1.5); else if (m.mode === 2) m.v = Math.max(0, m.v - dt * 1.5);
      break;
    case 'heat': {
      if (m.melt > S.t) { m.v = 0; break; }
      const go = au ? 100 : m.goal || 0; m.v ||= 0;
      m.v += Math.sign(go - m.v) * Math.min(Math.abs(go - m.v), dt * 4);
      if (m.v > 100.5 && Math.random() < 1 - Math.exp(-dt * (m.v - 100) / 1500)) { m.melt = S.t + 60; m.v = 0; emit('melt'); }
      break;
    }
    case 'reso': if (au) m.v = Math.max(12, m.v || 0); if (m.v && !(m.hold > S.t)) { m.v = Math.max(au ? 12 : 0, m.v - 1); m.hold = S.t + 8; } break;
    case 'time': m.v = Math.min(720, (m.v || 0) + dt / 60 / 4); if (au && m.v >= 10) mechAct(10); break;
    case 'pole': if (au) m.v = poleTarget() + 12;
  }
}

// ───────── Herausforderungen
export const chOpen = u => u < S.u || S.ct.pr >= 3;
export const chGoal = (u, i) => [30, 45, 38][i] + (u - 1) * 45;
export function startCh(u, i) { if (!chOpen(u) || u > S.u || S.ch.done[u + '-' + i]) return; resetRun(); S.ch.act = { u, i }; dirty(); recalc(); }
export function stopCh() { if (!S.ch.act) return; S.ch.act = null; resetRun(); dirty(); recalc(); }

// ───────── Automatisierung: [id, Name, Text, Kosten in Steuerkernen (log10), Einstellwerte]
const SH = [[.1, '10 %'], [.25, '25 %'], [.5, '50 %'], [1, '100 %']];
export const AUTOS = [
  { id: 'click', name: 'Auto-Klicker', text: 'Klickt selbstständig auf den Kern', c: 1, cfg: 'Klicks pro Sekunde', opts: [[2, '2'], [5, '5'], [10, '10'], [20, '20']] },
  { id: 'up', name: 'Auto-Upgrades', text: 'Kauft allgemeine Upgrades', c: 2, cfg: 'Budget', opts: SH },
  { id: 'du', name: 'Auto-Ausbau', text: 'Kauft Abteilungs-Upgrades und Evolutionen', c: 2.7, cfg: 'Budget', opts: SH },
  { id: 'mgr', name: 'Personalbüro', text: 'Stellt Manager ein und befördert sie', c: 3, cfg: 'Budget', opts: SH },
  { id: 'chain', name: 'Kettensteuerung', text: 'Produktionsketten laufen auch offline', c: 2.3 },
  { id: 'rs', name: 'Auto-Forschung', text: 'Erforscht die günstigste offene Stufe', c: 3.3 },
  { id: 'fuse', name: 'Fusionsroboter', text: 'Baut und verschmilzt Maschinen', c: 3.6 },
  { id: 'relic', name: 'Grabungsroboter', text: 'Zieht Relikte mit Urenergie und Staub', c: 4, cfg: 'Budget', opts: SH },
  { id: 'uni', name: 'Weltenverwalter', text: 'Universumsmaschinen und -mechanik arbeiten auch offline', c: 4.5, need: ['pr', 1] },
  { id: 'com', name: 'Kometennetz', text: 'Fängt Kometen automatisch', c: 5 },
  { id: 'ab', name: 'Reflexsteuerung', text: 'Setzt bereite Fähigkeiten ein', c: 5.4 },
  { id: 'rb', name: 'Auto-Wiedergeburt', text: 'Vollzieht Wiedergeburten ab der eingestellten Mindestzahl', c: 3, flag: 'autorb', cfg: 'Mindestens', opts: [[1, '1'], [5, '5'], [25, '25'], [100, '100'], [500, '500'], [2500, '2.500'], [1e5, '100.000'], [1e7, '10 Mio'], [1e10, '10 Mrd'], [1e15, '1 Brd']] },
  { id: 'pr', name: 'Auto-Prestige', text: 'Vollzieht Prestige nach Mindestdauer des Durchlaufs', c: 4, flag: 'autopr', cfg: 'Frühestens nach', opts: [[60, '1 Min'], [600, '10 Min'], [3600, '1 Std'], [14400, '4 Std']] },
  ...DEPTS.map(d => ({ id: 'b' + d.id, dept: d.id, name: `Einkauf ${d.name}`, text: 'Kauft Anlagen dieser Abteilung', c: 1 + d.id * .17, cfg: 'Budget', opts: SH })),
];
export const AUTO = Object.fromEntries(AUTOS.map(a => [a.id, a]));
export const autoVisible = a => (a.flag ? has(a.flag) : a.dept ? !!S.unl[a.dept] : !a.need || condOk(a.need));
export const autoOn = id => S.auto[id]?.on === 1;
export const autoCfg = id => { const a = AUTO[id]; return a.opts ? a.opts[S.auto[id]?.cfg ?? (a.opts === SH ? 2 : 0)][0] : 1; };
export function unlockAuto(id) {
  const a = AUTO[id];
  if (S.auto[id] || !autoVisible(a) || S.res[8].log10() < a.c) return false;
  pay(8, D.log(a.c)); S.auto[id] = { on: 1, cfg: a.opts === SH ? 2 : 0 };
  return true;
}
let autoT = 0;
export function runAutos(off = false, all = false) {
  const go = id => all || autoOn(id), sh = id => (all ? .5 : autoCfg(id));
  for (let d = 26; d >= 1; d--) if (active(d) && go('b' + d)) for (let t = 4; t >= 0; t--) buyProd(d, t, 'max', sh('b' + d) * .999);
  if (go('up')) for (const u of UPGRADES) if (upVisible(u)) buyUp(u.id, 'max', sh('up') * .999);
  if (go('du')) for (let d = 1; d <= 26; d++) if (active(d)) { for (let i = 0; i < 3; i++) buyDu(d, i, 'max', sh('du')); evolve(d, S.evo[d].p || (DEPTS[d - 1].fx === 'all' ? 2 : 1)); }
  if (go('mgr')) for (let d = 1; d <= 26; d++) if (active(d) && mgrCost(d) < S.res[1].log10() + Math.log10(sh('mgr'))) hireMgr(d);
  if (go('rs') && S.unl[15]) for (let i = 0; i < 6; i++) { let b = null, c = Infinity; for (const id in R_NODES) { const s = rsState(id); if (s.ok && s.cost < c) { c = s.cost; b = id; } } if (!b) break; buyRs(b); recalc(); }
  if (go('fuse') && S.unl[7]) for (const m of MACHINES) { const k = Math.floor(maxBuy(1.5, .045, S.mb[m.id], S.res[7].log10() - 1)); if (k > 0) buyMachine(m.id, k); fuse(m.id); }
  if (go('relic')) for (const c of [0, 1]) if (chestOpen(c)) { const k = Math.min(100, maxBuy(CH[c][0], CH[c][1], S.dr[c], chestCur(c).log10() + Math.log10(sh('relic') * .2))); if (k > 0) draw(c, k); }
  if (go('ab') && !off) for (const a of ABILITIES) useAbility(a.id);
  if (off || all) return;
  if (autoOn('rb') && has('autorb') && rbGain() >= autoCfg('rb')) rebirth(true);
  if (autoOn('pr') && has('autopr') && S.prT > autoCfg('pr') && canPrestige() && !canAscend()) { prestige(); pickLaw(S.offer[0]); }
}

// ───────── Fähigkeiten, Kometen
export const abOpen = id => has('ab' + id);
export const abCd = a => a.cd * Math.max(.3, 1 - g('cool'));
export function useAbility(id) {
  const a = ABILITIES[id - 1];
  if (!abOpen(id) || (S.ab[id] || 0) > S.t) return false;
  if (id === 5 && comet) return false;
  S.ab[id] = S.t + abCd(a);
  if (a.fx) S.buffs.push({ name: a.name, fx: a.fx, end: S.t + a.dur, dur: a.dur }); else if (id === 2) burst(300); else spawnComet();
  emit('ability', a);
  return true;
}
export let comet = null; let nextComet = 60;
export function spawnComet() { comet = { x: Math.random(), y: Math.random(), end: S.t + 14, id: Math.random() }; emit('comet', comet); }
export function catchComet() {
  if (!comet) return null;
  comet = null; S.ct.com++;
  const p = 10 ** g('evp'), r = Math.random(); let msg;
  if (r < .4) { const s = Math.round(600 * p); burst(s); msg = `Kometenkern: Produktion von ${Math.round(s / 60)} Minuten erhalten`; }
  else if (r < .65) { const f = Math.round(7 * p); S.buffs.push({ name: 'Kometenrausch', fx: `all*${f}`, end: S.t + 30, dur: 30 }); msg = `Kometenrausch: Produktion ×${fmt(f)} für 30 Sekunden`; }
  else if (r < .85) { const f = Math.round(20 * p); S.buffs.push({ name: 'Klickgewitter', fx: `click*${f} cps=0.2`, end: S.t + 20, dur: 20 }); msg = `Klickgewitter: Klickkraft ×${fmt(f)} für 20 Sekunden`; }
  else { S.buffs.push({ name: 'Materialregen', fx: `res*${Math.round(5 * p)}`, end: S.t + 40, dur: 40 }); msg = `Materialregen: Ressourcen ×${fmt(Math.round(5 * p))} für 40 Sekunden`; }
  if (uniOpen()) gainUc(S.u, D.log(ucRate(S.u) + 1.8));
  emit('fx', 'burst');
  return msg;
}

// ───────── Missionen und Erfolge
export const metric = k => ({ E: S.best, rel: relDistinct(), asc: S.asc, uni: S.u, msn: S.msn.n, sec: Object.keys(S.sec).length, hours: S.t / 3600 }[k] ?? S.ct[k] ?? 0);
function newMission(i) {
  let kind = MISSION_ORDER[i % MISSION_ORDER.length];
  if (kind === 'draw' && !chestOpen(0) || kind === 'rs' && !S.unl[15] || kind === 'chain' && !S.chn.some(c => c.on) || kind === 'fuse' && !S.unl[7] || kind === 'rb' && !S.ct.rb) kind = i % 2 ? 'buy' : 'up';
  const goal = kind === 'earn' ? D.log(Math.max(3, (prodE > -Infinity ? prodE : 1) + 2.95)) : MISSION_KINDS[kind][1](i);
  return { i, kind, goal, base: kind === 'earn' ? S.life : S.ct[kind] };
}
export function missionProgress(m) {
  if (m.kind === 'earn') { const x = S.life.sub(m.base); return { v: x, f: x.zero ? 0 : Math.min(1, 10 ** (x.log10() - m.goal.log10())) }; }
  const v = Math.max(0, S.ct[m.kind] - m.base); return { v, f: Math.min(1, v / m.goal) };
}
function fillMissions() { const s = S.msn; s.next ??= 0; while (s.slots.length < 3) s.slots.push(newMission(s.next++)); }
export const missionReward = () => 300 * 10 ** g('msn');
export function claimMission(k) {
  const m = S.msn.slots[k];
  if (!m || missionProgress(m).f < 1) return false;
  S.msn.n++; burst(missionReward());
  if (S.unl[15]) gain(15, D.of(5 + m.i)); if (S.unl[16]) gain(16, D.of(20 + 5 * m.i));
  S.msn.slots[k] = newMission(S.msn.next++); dirty();
  return true;
}
function checkAch() {
  for (const a of ACHS) if (!S.ach[a.id] && metric(a.key) >= a.v) { S.ach[a.id] = 1; dirty(); emit('ach', a); }
  if (S.ct.ch >= 9) unique(5);
  if (relDistinct() >= 200) unique(6);
  if (S.ct.rb >= 1e6) unique(7);
  if (S.t >= 86400) unique(9);
  for (let d = 1; d <= 26; d++) { const o = S.own[d]; if (o.includes(42)) secret(4); if (o[0] >= 100 && o.every(x => x === o[0])) secret(5); }
  if (S.ct.rb && !S.runClicks && L() >= 12) secret(8);
}

// ───────── Resets
export const RB0 = 5; // erste Wiedergeburt: 100.000 Urenergie
// Eine Wiedergeburt hat einen Preis (log10 Urenergie). Alle bezahlbaren gibt es sofort, ohne Obergrenze.
// Der Preis richtet sich nach allen in diesem Prestige erhaltenen Wiedergeburten beim letzten Reset, auch ausgegebenen. Der Seelenstrom hebt ihn im Durchlauf erst ab dem Hundertfachen an,
// sonst würde das Gutschreiben die übrigen möglichen Wiedergeburten sofort auffressen.
export const rbPrice = () => { const x = Math.log10(1 + Math.max(S.rbs, S.rbt / 100) / 100); return RB0 + 2 * x + x * x / 60 + x ** 3 / 8000 - g('rbc'); };
export const rbMoney = () => Math.min(S.res[1].log10(), L()); // Kontostand; geschenkte Startenergie zählt nicht
// Bis 1 Milliarde auf einmal gilt genau Kontostand / Preis, darüber wächst die Menge langsamer (sonst sprengt sie später jede Zahl)
const RB_SOFT = 9;
const rbRaw = () => { if (S.ch.act) return 0; const y = rbMoney() - rbPrice(); return 10 ** Math.min(290, y <= RB_SOFT ? y : RB_SOFT * Math.sqrt(1 + 2 * (y - RB_SOFT) / RB_SOFT)); };
export const rbPaid = () => Math.floor(rbRaw() * (1 + 1e-9)); // so viele reicht das Geld
export const rbMult = () => 10 ** g('rbn'); // Vervielfacher aus den Bäumen
export const rbGain = () => Math.floor(rbPaid() * rbMult() * (1 + 1e-9));
export const rbPassive = () => (S.ch.act ? 0 : Math.min(1, g('rbpas')) * rbGain()); // pro Sekunde
function flowRb(dt) { // Seelenstrom: schreibt laufend einen Anteil gut, Energie und Durchlauf bleiben
  const p = Math.min(.99, g('rbpas')), n = p ? rbGain() : 0; if (!n) return;
  S.rbf += n * (1 - (1 - p) ** dt); const k = Math.floor(S.rbf); if (k >= 1) { S.rbf = k < 1e15 ? S.rbf - k : 0; S.rb = Math.min(1e300, S.rb + k); S.rbt = Math.min(1e300, S.rbt + k); S.ct.rb = Math.min(1e300, S.ct.rb + k); dirty(); }
}
function resetRun() { // was eine Wiedergeburt zurücksetzt
  const keep = [7, 8, 15, 16];
  for (let d = 1; d <= 26; d++) { if (!keep.includes(d)) S.res[d] = Z(); S.tot[d] = Z(); S.own[d] = [0, 0, 0, 0, 0]; S.du[d] = [0, 0, 0]; S.evo[d] = { p: 0, s: 0 }; }
  if (!has('keepup')) S.up = {};
  S.chn.forEach(c => { c.b = 0; c.p = 0; }); S.buffs = []; S.runClicks = 0; S.runT = 0;
  const st = D.log(g('start')); if (g('start')) S.res[1] = st;
}
let rbTimes = [];
export function rebirth(auto = false) {
  const n = rbGain(); if (!n) return false;
  S.rb = Math.min(1e300, S.rb + n); S.rbt = S.rbs = Math.min(1e300, S.rbt + n); S.ct.rb = Math.min(1e300, S.ct.rb + n);
  rbTimes = [...rbTimes, S.t].slice(-3); if (rbTimes.length === 3 && S.t - rbTimes[0] < 60) secret(11);
  resetRun(); if (!auto) offerLaws(); dirty(); recalc(); emit('rebirth', { n });
  return true;
}
// Anforderungen (log10 Urenergie), mit tests/sim.js kalibriert
const PR_REQ = [[22, 82, 112, 128, 144, 160, 178], [168, 210, 224, 234, 241, 248, 255, 262], [212, 268, 276, 282, 289, 296, 304, 312, 320]];
// Kosmische Geduld: Anforderungen sinken mit der Zeit im aktuellen Prestige-Durchlauf, damit niemand feststeckt
export const patience = () => 1 - Math.min(.3, Math.max(0, S.prT / 3600 - 2) * .015);
const reqBase = n => {
  const t = PR_REQ[S.asc];
  if (t) return n < t.length ? t[n] : t[t.length - 1] + (n - t.length + 1) * 9;
  const u = S.u, a = S.asc - 3 * (u - 1);
  return .97 * (200 + 15 * u + 16 * u * u + .12 * u ** 3 + (9 + 2 * u) * a + (n ? 50 + 4 * u + n * (6.5 + .4 * u) : 0));
};
export const prReq = (n = S.pr) => reqBase(n) * patience();
export const rbEver = () => Math.max(S.rb, S.rbt); // in diesem Prestige erhalten, auch schon ausgegebene
export const prNeedRb = () => 10 * (S.pr + 1);
export const CAL = { free: false }; // nur für die Kalibrierung im Simulator
export const canPrestige = () => !S.ch.act && (CAL.free || L() >= prReq()) && rbEver() >= prNeedRb();
export const ppGain = () => D.of(Math.floor((3 + 2 * S.pr + Math.max(0, L() - prReq()) / 12) * 10 ** g('pp')));
function resetPrestige() {
  const k = { m: has('keepmgr'), a: has('keepauto'), r: has('keeprs'), u: has('keepunl'), c: has('keepmc') };
  S.rb = S.rbs = S.rbt = 0; S.rbf = 0; S.rt = {}; S.up = {}; dirty();
  for (const d of [7, 8, 15, 16]) S.res[d] = Z();
  if (!k.m) S.mgr = arr(27, () => null);
  if (!k.a) S.auto = {};
  if (!k.r) S.rs = {};
  if (!k.u) S.unl = arr(27, i => (i === 1 ? 1 : 0));
  if (!k.c) { S.mc = arr(10, () => ({})); S.rc = {}; } S.mb = arr(10, () => 0);
  S.chn.forEach(c => { c.on = 0; }); S.dr[0] = S.dr[1] = 0; S.prT = 0; S.ab = {};
}
// Naturgesetze: Angebot aus drei Karten, bevorzugt noch unbekannte
export function offerLaws() {
  const w = LAWS.filter(l => l.id !== S.law && (l.id !== 6 || S.unl[4]) && (l.id !== 12 || S.unl[7])).map(l => [Math.random() * (S.laws[l.id] ? 1 : 1.7), l.id]).sort((a, b) => b[0] - a[0]);
  S.offer = w.slice(0, 3).map(x => x[1]); S.law = -1; S.reroll = 1;
}
export function pickLaw(id) { if (!S.offer.includes(id)) return false; S.law = id; S.laws[id] = (S.laws[id] || 0) + 1; S.offer = []; dirty(); recalc(); return true; }
export function rerollLaws() { if (!S.reroll || !S.offer.length) return false; const old = S.offer; offerLaws(); for (let i = 0; i < 8 && S.offer.some(x => old.includes(x)); i++) offerLaws(); S.reroll = 0; return true; }
const settle = () => { offerLaws(); dirty(); recalc(); resetRun(); dirty(); recalc(); }; // Startboni erst nach dem Reset berechnen
export function prestige() {
  if (!canPrestige()) return false;
  emit('before', 'prestige');
  const p = ppGain();
  S.pr++; S.ct.pr++; S.pp = S.pp.add(p); resetPrestige(); settle();
  if (S.ct.pr >= 1) unique(0); if (S.ct.pr >= 6) unique(1);
  emit('prestige', { n: S.pr, p });
  return true;
}
export const ascIn = () => S.asc - 3 * (S.u - 1);
export const ascReq = () => prReq(6 + ascIn());
export const ascNeedPr = () => 6 + ascIn();
export const canAscend = () => !S.ch.act && S.pr >= ascNeedPr() && (CAL.free || L() >= ascReq());
export const apGain = () => 2 + S.asc;
export function ascend() {
  if (!canAscend()) return false;
  emit('before', 'ascend');
  const p = apGain();
  resetPrestige(); S.asc++; S.ap += p; S.pr = 0; S.pp = Z(); S.pt = {}; S.mb = arr(10, () => 0);
  unique(2);
  const known = Object.keys(S.sec); if (known.length) giveRelic(BY_RARITY[11][known[S.asc % known.length]].id);
  const next = S.asc >= 3 * S.u;
  if (next) { S.u++; S.mech = {}; unique(4); if (S.u >= 6) unique(8); }
  settle(); emit('ascend', { p, next });
  return true;
}

// ───────── Klick und Zeit
let clicks = [];
// Ekstase: schnelles Klicken und Kernfunken füllen den Ring, voll gibt es einen Produktionsschub
export const heat = { v: 0, idle: 0, lock: 0, streak: 0 };
export const comboX = () => 1 + heat.v / 25;
export const eksDur = () => 15 + g('eks');
function addHeat(x) {
  if (S.t < heat.lock) return; heat.v = Math.min(100, heat.v + x); heat.idle = 0;
  if (heat.v >= 100) { heat.v = 0; const d = eksDur(); heat.lock = S.t + d + 30; S.ct.eks++; S.buffs.push({ name: 'Ekstase', fx: 'all*4 res*3 click*3', end: S.t + d, dur: d }); recalc(); emit('eks', d); }
}
export function catchOrb() { // Serien werden immer wertvoller, ein verpasster Funke beendet sie
  heat.streak = Math.min(20, heat.streak + 1); S.ct.orb++; addHeat(12);
  const s = 10 + heat.streak * 4, v = D.log((prodE > -Infinity ? ladd(prodE + Math.log10(s), clickL + 1) : clickL + 1)); gain(1, v);
  for (let d = 2; d <= 26; d++) if (rate[d] > -Infinity) gain(d, D.log(rate[d] + Math.log10(s)));
  return { v, streak: heat.streak, jackpot: heat.streak % 10 === 0 ? draw(0, 1, true) : null };
}
export const missOrb = () => { heat.streak = 0; };

// Chronik
const stepVal = ([k, a, b]) => (k === 'open' ? +!!S.unl[a] : k === 'mgr' ? S.mgr.filter(Boolean).length : k === 'law' ? Object.keys(S.laws).length : k === 'auto' ? Object.keys(S.auto).length : k === 'um' ? Object.values(S.um).flat().reduce((x, y) => x + y, 0) : metric(k));
export const step = () => { const s = STEPS[S.step]; if (!s) return null; const c = s[2], goal = c[0] === 'open' ? 1 : c[1], v = stepVal(c); return { text: s[0], page: s[1], c, v, goal, gift: s[3] || 0, done: v >= goal, f: Math.min(1, c[0] === 'open' && v < goal ? Math.max(0, L()) / (DEPTS[c[1] - 1].need.find(x => x[0] === 'E')?.[1] || 1) * .99 : v / goal) }; };
export function claimStep() { const s = step(); if (!s?.done) return null; S.step++; burst(240); return { gift: s.gift ? draw(0, s.gift, true) : null }; }
export function click(auto = 0) {
  if (clickL === -Infinity) return { v: Z(), crit: false };
  const crit = Math.random() < critC(), v = D.log(clickL + (crit ? Math.log10(critX()) : 0) + (auto ? 0 : Math.log10(comboX())));
  if (!auto) addHeat(1.4);
  gain(1, v); S.ct.click++;
  if (!auto) { S.runClicks++; const n = performance.now(); clicks = [...clicks, n].slice(-7); if (clicks.length === 7 && n - clicks[0] < 1000) secret(0); }
  if (mechKind() === 'spark' && uniOpen()) S.mech.v = Math.min(100, (S.mech.v || 0) + .5);
  return { v, crit };
}
let clickAcc = 0, achT = 0, histT = 0;
export function tick(dt, off = false) {
  S.t += dt; S.runT += dt; S.prT += dt;
  if (S.buffs.length) S.buffs = S.buffs.filter(b => b.end > S.t);
  flowRb(dt);
  if ((heat.idle += dt) > 1.2) heat.v = Math.max(0, heat.v - dt * 7);
  recalc();
  const eff = off ? offEff() : 1, lt = Math.log10(dt) + Math.log10(eff);
  for (let d = 1; d <= 26; d++) if (rate[d] > -Infinity && (!off || S.mgr[d])) gain(d, D.log(rate[d] + lt + (off && S.mgr[d]?.s === 2 ? .3 : 0)));
  if (autoOn('click') && clickL > -Infinity) {
    const n = autoCfg('click') * dt;
    gain(1, D.log(clickL + Math.log10(n * eff * (1 + critC() * (critX() - 1))))); clickAcc += n; S.ct.click += Math.floor(clickAcc); clickAcc %= 1;
  }
  if (uniOpen() && (!off || autoOn('uni'))) { tickMech(dt); for (let u = 1; u <= S.u; u++) gainUc(u, D.log(ucRate(u) + lt)); }
  tickChains(dt, off);
  if (S.ch.act && L() >= chGoal(S.ch.act.u, S.ch.act.i)) {
    const { u, i } = S.ch.act; S.ch.done[u + '-' + i] = 1; S.ct.ch++; S.ch.act = null; dirty(); emit('challenge', { u, i });
    if ([0, 1, 2].every(x => S.ch.done['1-' + x])) unique(3);
  }
  if (S.step === 0 && S.t > 300) while (step()?.done) S.step++; // ältere Spielstände
  const l = L(); if (l > S.best) S.best = l;
  if (off) runAutos(true); else {
    if ((autoT += dt) >= .5) { autoT = 0; runAutos(); checkUnlocks(); }
    if (comet && comet.end < S.t) { comet = null; emit('comet', null); }
    if (!comet && (nextComet -= dt * (1 + g('ev'))) <= 0) { nextComet = 90 + Math.random() * 90; spawnComet(); if (autoOn('com')) emit('toast', catchComet()); }
  }
  if ((achT += dt) >= 1) { achT = 0; checkUnlocks(); checkAch(); fillMissions(); }
  if ((histT += dt) >= 60) { histT = 0; S.hist.push(Math.round(Math.max(0, l) * 100) / 100); if (S.hist.length > 240) S.hist = S.hist.filter((_, i) => i % 2); }
}
export const offEff = () => Math.min(3, .5 * 10 ** g('off'));
export const offCap = () => (8 + g('offh')) * 3600;
// Offline: nur automatisierte Abteilungen, Ketten und Automaten laufen, in Teilschritten gerechnet
export function offline(sec) {
  recalc();
  const used = Math.min(sec, offCap()), before = S.res.map(x => x), ucb = ucOf(S.u), rb0 = S.rb, n = Math.max(1, Math.min(240, Math.ceil(used / 20)));
  const names = DEPTS.filter(d => S.unl[d.id] && S.mgr[d.id]), paused = DEPTS.filter(d => S.unl[d.id] && !S.mgr[d.id]);
  const tb = S.tot.map(x => x);
  for (let i = 0; i < n; i++) tick(used / n, true);
  S.t += sec - used;
  return { sec, used, gains: names.map(d => [d, S.tot[d.id].sub(tb[d.id])]).filter(x => !x[1].zero), paused, uc: ucOf(S.u).sub(ucb), rb: S.rb - rb0, before };
}
