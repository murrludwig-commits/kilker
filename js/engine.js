// Spiellogik ohne DOM. Alle Multiplikatoren werden als log10 gerechnet, Bestände als D.
import { D, ladd, fmt, fmtL } from './num.js';
import { apply, parse, value, ADD } from './data/effects.js';
import * as DP from './data/departments.js';
import { CHAINS, MACHINES, M_VAL, RECIPES, ABILITIES, WEATHER } from './data/upgrades.js';
import { RESEARCH, R_NODES, researchCost, rebirthNodes, LANES, LINKS, GILD_COST, prestigeRow, ASC_TREE, PR_TREE, RETIRED } from './data/trees.js';
import { universe, UM_COST, UM_BASE, UM_GROW, techCost } from './data/universes.js';
import { RELICS, RARITIES, BY_RARITY, SET_FX, CHESTS } from './data/relics.js';
import * as SK from './data/skills.js';
import { ACHS } from './data/goals.js';
import { freshX, TRIALS } from './data/extras.js';
import { freshK } from './data/kern.js';
import { freshM } from './data/multi.js';
import { freshSt } from './data/story.js';
const { DEPTS, AREAS, ORDER, ord } = DP;
const L2 = Math.log10(2), Z = () => new D(0, 0), arr = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const newSeed = () => 1 + Math.floor(Math.random() * 1e6);

// ───────── Zustand
export const VERSION = 1;
const noProds = d => arr(DEPTS[d - 1]?.prods.length ?? 0, () => 0);
export function fresh() {
  return {
    v: VERSION, t: 0, last: Date.now(), born: Date.now(),
    res: arr(27, Z), tot: arr(27, Z), own: arr(27, noProds), unl: arr(27, i => (i === 1 ? 1 : 0)),
    mgr: arr(27, () => null), du: arr(27, () => [0, 0, 0]), evo: arr(27, () => ({ p: 0, s: 0 })),
    sk: { s: newSeed(), l: [] }, deep: 0, grT: 0, rs: {}, at: {},
    rt: {}, rg: {}, rtp: 0, lo: [null, null, null], fav: -1, mem: '', tg: { aon: 0, slow: 0 }, golden: 0, rec: 0, rel: {}, dr: [0, 0, 0], pity: 0,
    rb: 0, rbt: 0, pr: 0, asc: 0, ap: 0, u: 1,
    uc: {}, ut: {}, um: {}, tech: {}, mech: {}, ch: { done: {}, act: null },
    mc: arr(10, () => ({})), mb: arr(10, () => 0), rc: {}, chn: arr(16, () => ({ on: 0, b: 0, p: 0 })),
    auto: {}, msn: { n: 0 }, ach: {}, sec: {}, ab: {}, buffs: [],
    ct: { click: 0, buy: 0, up: 0, draw: 0, com: 0, chain: 0, rs: 0, fuse: 0, evo: 0, rb: 0, pr: 0, ch: 0, unl: 1, orb: 0, eks: 0, run: 0 }, runClicks: 0, runT: 0, prT: 0,
    rbs: 0, x: freshX(), k: freshK(), m: freshM(), st: freshSt(), pb: {}, pk: 0,
    best: 0, life: Z(), hist: [],
    set: { num: 'suffix', q: 2, amt: 1, custom: 25, confirm: 1, float: 1, cloud: 1, snd: 1 },
  };
}
export let S = fresh();
export const setState = s => { S = s;
  S.own = S.own.map((o, d) => noProds(d).map((_, t) => o[t] || 0)); // Stände mit weniger Anlagen auffüllen
  // Ältere Stände: der frühere Wiedergeburtsbaum und seine alte Währung werden in Wiedergeburten erstattet
  let sp = Z(); if (Object.keys(S.rt).some(id => RETIRED[id])) { for (const id in S.rt) if (RETIRED[id]) { const [c, f] = RETIRED[id]; for (let i = 0; i < S.rt[id]; i++) sp = sp.add(D.of(Math.ceil(c * f ** i))); } S.rt = {}; S.rg = {}; S.rtp = 0; }
  if (S.seeds !== undefined) sp = sp.add(D.of(S.seeds));
  for (const k of ['pt', 'pp', 'law', 'offer', 'reroll', 'laws', 'up', 'cb', 'rbf', 'seeds']) delete S[k]; // ersetzte Systeme
  for (const d of DEPTS) if (d.gone) { S.unl[d.id] = 0; if (d.id === 8 && !S.res[8].zero) S.res[7] = S.res[7].add(S.res[8]); S.res[d.id] = Z(); S.tot[d.id] = Z(); S.mgr[d.id] = null; delete S.auto['b' + d.id]; } // aus 26 Abteilungen wurden neun Bereiche
  if (S.set.amt === 'ms') S.set.amt = 'max';
  S.pk = prPoints(); // Prestigepunkte ergeben sich aus den Prestiges, so bekommen auch ältere Stände ihre
  S.rbt = Math.max(S.rbt, S.rb, S.rbs); if (!sp.zero) S.rb = Math.min(1e300, S.rb + Math.floor(sp.num()));
  S.msn = { n: S.msn?.n || 0 }; for (let i = 0; i < 7; i++) if (S.ach['msn' + i]) { delete S.ach['msn' + i]; S.ach['orb' + i] = 1; } // Missionen gibt es nicht mehr, ihr verdienter Bonus bleibt
  dirty(); recalc(); };
// Anschlüsse für Zusatzsysteme (extras.js)
export const X = { stat: [], dyn: [], speed: [], mach: [], gate: [], click: [], tick: [], reset: [], after: [] };
const listeners = [];
export const on = f => listeners.push(f);
export const emit = (type, data) => listeners.forEach(f => f(type, data));

// ───────── Bonusrechnung
let isDirty = true, stat = {};
export const dirty = () => { isDirty = true; };
export let B = {};               // aktuelle Boni (log10 bzw. additiv)
export let SRC = [];             // Aufschlüsselung [Name, bag]
export let rate = arr(27, () => -Infinity), prodE = -Infinity, clickL = 0, speed = 1, lms = L2;
export const g = t => B[t] || 0;
export const has = t => g(t) > 0;
export const chOf = (u, i) => (u ? universe(u).challenges[i] : TRIALS[i]); // u = 0: Prestige-Prüfungen
export const rule = () => (S.ch.act ? chOf(S.ch.act.u, S.ch.act.i)[2] : {});
export const cu = () => S.x.vis || S.u; // gerade besuchtes Universum
const PR_TAB = [0, L2, Math.log10(15), 2, Math.log10(15000), 6, 9];
export { prestigeRow };
export const prBase = n => (n <= 6 ? PR_TAB[n] : 9 + (n - 6) * 3.5 + (n - 6) ** 2 * .5);
export const prestigeLog = (n, b = B) => (n ? prBase(n) * (1 + (b.prx || 0) + .1 * S.asc) + (b.prm || 0) : 0);
export const rbShare = (b = B) => 0.01 * 10 ** (b.rbp || 0) * (1 + S.asc); // Urenergie-Bonus je Wiedergeburt
// Bis ×10.000 (rund 1 Mio Wiedergeburten) zählt jede voll, darüber wächst der Bonus langsamer. Sonst füttern sich Urenergie und Wiedergeburten gegenseitig ins Endlose.
export const RB_FULL = 4;
export const rebirthLog = (n, b = B) => { const x = Math.log10(1 + n * rbShare(b)); return x <= RB_FULL ? x : RB_FULL + (x - RB_FULL) * (.25 + (b.brk || 0)); };
export const ascLog = (n, b = B) => (n ? 6 * n + (b.ascm || 0) : 0);
export const relCount = id => S.rel[id] || 0;
export const relDistinct = () => Object.keys(S.rel).length;
export const setDone = r => BY_RARITY[r].every(x => relCount(x.id));

function buildStatic() {
  const R = rule(), src = [], bag = {};
  const add = (name, f) => { const b = {}; f(b); for (const k in b) bag[k] = (bag[k] || 0) + b[k]; src.push([name, b]); };
  if (!R.noUp) add('Skilltree', b => { S.sk.l.forEach((lv, k) => { if (lv) for (const n of skRing(k)) if (lv[n.i] && n.fx) apply(b, n.fx, lv[n.i]); }); });
  add('Rekordtiefe', b => { b.all = .0414 * S.deep; });
  add('Forschung', b => { for (const id in S.rs) apply(b, R_NODES[id].fx, S.rs[id]); });
  if (!R.noRelic) add('Relikte', b => { for (const id in S.rel) apply(b, RELICS[id].fx, S.rel[id]); for (let r = 0; r < 14; r++) if (setDone(r)) apply(b, SET_FX[r], 1); });
  add('Wiedergeburtsbaum', b => {
    for (const n of rebirthNodes(S.pr)) apply(b, n.fx, (S.rt[n.id] || 0) * (S.rg[n.id] ? 2 : 1));
    for (const l of LINKS) if (linkOn(l)) apply(b, l.fx, 1);
    for (const l of LANES) if (laneDone(l.i)) apply(b, l.fx, 1);
  });
  add('Prestige-Liste', b => { for (let n = 1; n <= S.pr; n++) apply(b, prestigeRow(n).fx, 1); });
  add('Prestige-Baum', b => { for (const n of PR_TREE) apply(b, n.fx, S.pb[n.id]); });
  add('Aufstiegsbaum', b => { for (const n of ASC_TREE) apply(b, n.fx, S.at[n.id]); });
  for (const f of X.stat) f(add, R);
  add('Frühere Missionen', b => { b.all = Math.log10(1 + .02 * S.msn.n); });
  add('Herausforderungen', b => { const n = Object.keys(S.ch.done).length; apply(b, 'all*1000 res*1.5', n); });
  add('Universen', b => {
    for (const u in S.tech) universe(+u).techs.forEach((t, i) => t[1] !== 'mauto=1' && apply(b, t[1], S.tech[u][i]));
    for (const u in S.ut) b.all = (b.all || 0) + .18 * Math.log10(1 + S.ut[u].num());
    apply(b, 'all*1000000000000 res*3', S.u - 1);
  });
  add('Spezialmaschinen', b => { for (const r of RECIPES) apply(b, r.fx, S.rc[r.id]); });
  stat = bag; SRC = src;
  isDirty = false;
}
export const linkOn = l => !!(S.rt[l.a] && S.rt[l.b]);
export const laneNodes = i => rebirthNodes(0).filter(n => n.lane === i && n.max && n.y > 0);
export const laneDone = i => laneNodes(i).every(n => (S.rt[n.id] || 0) >= n.max || n.alt && S.rt[n.alt]);
export const machVal = (id, tier) => M_VAL[MACHINES[id].t] * 3.7 ** (tier - 1);
export const synergy = d => { // [Effekttyp, log10-Bonus]
  const dep = DEPTS[d - 1], e = S.evo[d];
  if (!dep.fx || S.tot[d].zero) return [dep.fx, 0];
  return [dep.fx, dep.p * Math.log10(1 + Math.min(1e300, S.tot[d].num())) * (1 + g('syn')) * (1 + .02 * S.du[d][2]) * (1 + (e.p === 2 ? .08 * e.s : 0) + (e.s > 5 ? .25 : 0))];
};
export const active = d => S.unl[d] && !(rule().maxDept < ord(d));
export const weather = (t = Date.now()) => WEATHER[Math.floor(t / 9e5) * 7 % WEATHER.length];
// Serienbonus: jede weitere Anlage macht ihre Sorte etwas stärker, ganz ohne Sprünge
export const serial = n => 2 * (1 - Math.exp(-n / 15)) + n / 50;
export const mgrLog = d => { const m = S.mgr[d]; return m ? Math.log10(1 + (.25 + .1 * m.l) * 10 ** g('mgr') * (m.s === 0 ? 2 : 1)) : 0; };

// Kosmische Dämpfung: Bonus eines Durchlaufs wächst jenseits der Schwelle langsamer. Prestige, Aufstieg und Universen zählen voll.
export const DAMP = { tE: 2, aE: .67, tR: 1, aR: .62 };
const damp = (x, t, a) => (x > t ? t * (x / t) ** a : x);
export let dampL = 0;
const M_SCALE = { luck: .12, off: .12, res: .4, d7: .6, d8: .6, d16: .6 };
const FULL = ['Universen', 'Herausforderungen', 'Prestige-Liste', 'Prestige-Baum', 'Aufstiegsbaum'];
let dyn = [], UNI = 0;
export function recalc() {
  if (isDirty) buildStatic();
  B = { ...stat }; dyn = [];
  const R = rule(), add = (name, fx, l = 1, k = 1) => { const b = {}; apply(b, fx, l, k); for (const x in b) B[x] = (B[x] || 0) + b[x]; dyn.push([name, b]); };
  add('Kosmisches Wetter', weather()[1]);
  for (const b of S.buffs) add(b.name, b.fx, b.l || 1);
  for (const f of X.dyn) f(add, (name, b) => { for (const k in b) B[k] = (B[k] || 0) + b[k]; dyn.push([name, b]); });
  if (S.golden) add('Goldener Durchlauf', 'all*3 res*3 click*3');
  if (has('atem')) { const v = Math.log10(1 + .5 * Math.min(120, S.runT / 60)); B.all = g('all') + v; dyn.push(['Langer Atem', { all: v }]); }
  for (const c of CHAINS) if (S.chn[c.id].b) for (const e of parse(c.fx)) { const v = Math.log10(1 + e.v * S.chn[c.id].b * 10 ** g('chn')); B[e.t] = g(e.t) + v; dyn.push(['Produktionsketten', { [e.t]: v }]); }
  UNI = FULL.reduce((a, n) => a + (SRC.find(x => x[0] === n)[1].all || 0), 0);
  const syn = {};
  for (const d of ORDER) if (d > 1) if (active(d)) { const [t, v] = synergy(d); B[t] = g(t) + v; syn[t] = (syn[t] || 0) + v; }
  dyn.push(['Bereiche', syn]);
  B.fus = damp(g('fus'), 1, .6); const fus = 10 ** B.fus;
  for (const m of MACHINES) { let s = 0; for (const t in S.mc[m.id]) s += S.mc[m.id][t] * machVal(m.id, +t); if (s) { const v = damp(Math.log10(1 + s * fus), 1, .6) * (M_SCALE[m.t] || 1); B[m.t] = g(m.t) + v; dyn.push(['Maschinen', { [m.t]: v }]); for (const f of X.mach) { const e = f(m.id, v); if (e) { B[e[0]] = g(e[0]) + e[1]; dyn.push(['Bauteile', { [e[0]]: e[1] }]); } } } }
  const mm = mechMult(); B.all = g('all') + mm; dyn.push([universe(cu()).name + ': Mechanik', { all: mm }]);
  const rb = rebirthLog(S.rb), pr = prestigeLog(S.pr), as = ascLog(S.asc);
  dyn.push(['Wiedergeburten', { all: rb }], ['Prestige', { all: pr }], ['Aufstiege', { all: as }]);
  const ch = Math.min(1, .02 + g('crit')), cx = critX(), cr = Math.log10(1 + ch * cx * .05);
  const aon = tg('aon') ? Math.log10(20) : 0; if (aon) dyn.push(['Alles oder nichts', { all: aon }]);
  dyn.push(['Kritische Stöße', { all: cr }]);
  B.all += rb + pr + as + cr + aon;
  B.res = g('res') + pr * .1 + as * .05;
  B.luck = damp(g('luck'), .5, .5);
  B.speed = g('speed') > 2 ? 2 + (g('speed') - 2) * .3 : g('speed');
  B.speed += (has('blitz') && S.runT < 60 ? Math.log10(5) : 0) - (tg('slow') ? L2 : 0) + X.speed.reduce((a, f) => a + f(), 0);
  speed = 10 ** B.speed; lms = L2 * (1 + g('ms'));
  for (const d of ORDER) {
    rate[d] = -Infinity;
    if (!active(d)) continue;
    const e = S.evo[d];
    let l = -Infinity;
    S.own[d].forEach((n, t) => { if (n) l = ladd(l, plantLog(d, t, n)); });
    if (l === -Infinity) continue;
    l += g('d' + d) + S.du[d][0] * L2 + mgrLog(d) + (e.p === 1 ? e.s * .6 : 0) + (e.s > 5 ? 2 : 0) + (d === 1 ? B.all : B.res);
    const meta = d === 1 ? pr + as + rb + UNI + aon : pr * .1 + as * .05, x = d === 1 ? damp(l - meta, DAMP.tE, DAMP.aE) : damp(l - meta, DAMP.tR, DAMP.aR); if (d === 1) dampL = x + meta - l; l = x + meta;
    if (d === 1 && R.exp && l > 0) l *= R.exp;
    rate[d] = l + B.speed;
  }
  prodE = rate[1];
  clickL = R.noClick ? -Infinity : ladd(damp(g('click'), 1.5, .5) + Math.max(0, prodE) * .5, prodE + Math.log10(cpsShare()));
  return B;
}
export const plantLog = (d, t, n) => Math.log10(n * (d === 1 ? DP.E_BASE : DP.R_BASE)[t]) + serial(n) * lms + (d === 1 ? g('p' + (t + 1)) + (t === S.fav && has('fav') ? 1 : 0) : 0);
export const tg = k => !!S.tg[k] && has(k); // Schalter aus dem Wiedergeburtsbaum
export const setFav = t => { if (S.fav >= 0 || !has('fav')) return false; S.fav = t; return true; };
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
export function gain(d, x) { S.res[d] = S.res[d].add(x); S.tot[d] = S.tot[d].add(x); if (d === 1) S.life = S.life.add(x); }
export const pay = (d, x) => { S.res[d] = S.res[d].sub(x); };
// Geometrische Kosten: Summe von k Stufen ab n, alles in log10
export const sumCost = (c0, lg, n, k) => { const q = lg * k; return c0 + lg * n + (q > 15 ? q : Math.log10(10 ** q - 1)) - Math.log10(10 ** lg - 1); };
export function maxBuy(c0, lg, n, have) {
  const a = have - (c0 + lg * n) + Math.log10(10 ** lg - 1);
  const k = Math.floor((a > 15 ? a : Math.log10(10 ** a + 1)) / lg + 1e-9);
  return Math.max(0, Number.isFinite(k) ? k : 0);
}
const amount = (mode, max, n) => (mode === 'max' ? Math.max(1, max) : mode === 'custom' ? S.set.custom : +mode || 1);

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
  asc: n => S.asc >= n, ach: n => Object.keys(S.ach).length >= n, rel: n => relDistinct() >= n, com: n => S.ct.com >= n, sec: n => Object.keys(S.sec).length >= n,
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
    case 'ach': return `${a[0]} Erfolge`;
    case 'rel': return `${a[0]} verschiedene Relikte`;
    case 'com': return `${a[0]} gefangene Kometen`;
    default: return `${a[0]} Geheimnisse entdeckt`;
  }
}
function checkUnlocks() {
  for (const d of AREAS) if (!S.unl[d.id] && d.need.every(condOk)) {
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
  const s = S.evo[d].s, o = ord(d), nb = k => k < 1 || k > 9 || S.evo[ORDER[k - 1]].s >= 5;
  if (s < 5) return { s, need: DP.EVO_AT[s], cost: DP.EVO_COST[s] + (d === 1 ? 4 + s * 4 : 0), hidden: false };
  if (s === 5) return { s, need: 1000, cost: d === 1 ? 45 : 24, hidden: !(nb(o - 1) && nb(o + 1)) };
  return null;
}
export function evolve(d, path = 1) {
  const n = evoNext(d), e = S.evo[d];
  if (!n || n.hidden || !active(d) || ownSum(d) < n.need || S.res[d].log10() < n.cost) return false;
  pay(d, D.log(n.cost)); if (!e.p) e.p = d === 1 ? 1 : path; e.s++; S.ct.evo++;
  return true;
}

// ───────── Urenergie-Skilltree
const D_ORD = DEPTS.map(d => d.u);
export const skRing = k => SK.ring(S.sk.s, k, DP.E_COST, D_ORD);
const skHave = k => (S.sk.l[k] || []).reduce((a, x) => a + (x > 0), 0);
export const skOpen = k => k === 0 || skHave(k - 1) >= SK.NEED;
export const skCount = skHave;
export const skTop = () => { let k = Math.max(0, S.sk.l.length - 1); while (k > 0 && !skOpen(k)) k--; return skOpen(k + 1) ? k + 1 : k; };
export function skState(k, i) {
  const n = skRing(k)[i], l = S.sk.l[k]?.[i] || 0, full = l >= n.max, cost = n.c + n.lg * l - g('ucost') * .5;
  return { n, l, full, cost, open: skOpen(k), ok: !full && !rule().noUp && skOpen(k) && S.res[1].log10() >= cost };
}
export function buySk(k, i, share = 1) {
  const s = skState(k, i);
  if (!s.ok || share < 1 && S.res[1].log10() + Math.log10(share) < s.cost) return false;
  pay(1, D.log(s.cost)); while (S.sk.l.length <= k) S.sk.l.push(null);
  (S.sk.l[k] ||= Array(SK.SLOTS).fill(0))[i]++; S.ct.up++; S.deep = Math.max(S.deep, k); dirty();
  if (s.n.t === 'gt') burst(600);
  if (s.n.t === 'gp') { let t = S.own[1].length - 1; while (t > 0 && !S.own[1][t]) t--; S.own[1][t] += 10; }
  if (s.n.t === 'gr') { if (S.t - S.grT >= 300 || !S.grT) { S.grT = S.t; const x = draw(0, 1, true); if (x?.list[0]) emit('giftrelic', x.list[0]); } else burst(600); }
  return true;
}
let skFrom = 0, skSeed = 0;
export function runSk(share = 1, cap = 300) { // kauft Bahn für Bahn, was bezahlbar ist
  if (rule().noUp) return 0;
  if (skSeed !== S.sk.s || skFrom >= S.sk.l.length) { skSeed = S.sk.s; skFrom = 0; }
  while (S.sk.l[skFrom] && skRing(skFrom).every(n => S.sk.l[skFrom][n.i] >= n.max)) skFrom++;
  let n = 0;
  for (let k = skFrom; skOpen(k) && n < cap; k++) { let any = false; for (let i = 0; i < SK.SLOTS; i++) while (n < cap && buySk(k, i, share)) { n++; any = true; } if (!any && skHave(k) < SK.NEED) break; }
  return n;
}

// ───────── Forschung
export const RQ_MAX = 5; // laufende Forschung plus Warteschlange
export const rsTime = (id, l) => Math.min(14400, 12 * 1.7 ** R_NODES[id].i * (1 + .3 * l)) / ((S.x.rk[id] || 0) > l ? 20 : 1); // schon einmal Erforschtes geht zwanzigmal so schnell
export const rsState = id => {
  const n = R_NODES[id], q = S.x.rq.filter(z => z.id === id).length, l = (S.rs[id] || 0) + q, prev = n.i && !n.add ? n.branch.nodes[n.i - 1] : null;
  const open = !prev || S.rs[prev.id] > 0, full = n.max && l >= n.max, cost = researchCost(n, l) - g('rcost');
  return { l, q, open, full, cost, ok: S.unl[15] && S.x.rq.length < RQ_MAX && open && !full && S.res[15].log10() >= cost };
};
export function buyRs(id) {
  const s = rsState(id);
  if (!s.ok) return false;
  pay(15, D.log(s.cost)); const t = rsTime(id, s.l); S.x.rq.push({ id, t, d: t });
  return true;
}

export const prPoints = () => Math.max(0, S.pr * (S.pr + 1) / 2 - PR_TREE.reduce((a, n) => { for (let i = 0; i < (S.pb[n.id] || 0); i++) a += Math.ceil(n.cost * n.inc ** i); return a; }, 0));
// ───────── Fertigkeitsbäume
export const TREES = { get rt() { return [rebirthNodes(S.pr), 'rb']; }, at: [ASC_TREE, 'ap'], pb: [PR_TREE, 'pk'] };
export const nodeShown = n => (!n.hid || n.hid.every(x => S.rt[x])); // verborgene Felder zeigen sich erst mit den richtigen Nachbarn
export function nodeState(tree, n) {
  const l = S[tree][n.id] || 0, open = (!n.req.length || n.req.some(r => S[tree][r])) && !(n.alt && S[tree][n.alt]) && nodeShown(n), full = n.max && l >= n.max;
  const cost = Math.ceil(n.cost * n.inc ** l / (tree === 'rt' ? 10 ** g('rdis') : 1)), have = S[TREES[tree][1]];
  return { l, open, full, cost, ok: open && !full && D.of(have).gte(D.of(cost)) };
}
const payRb = c => { S.rb = Math.max(0, S.rb - c); S.rtp = Math.min(1e300, S.rtp + c); }; // damit schwindet auch der Bonus
export function buyNode(tree, id) {
  const [list, cur] = TREES[tree], n = list.find(x => x.id === id), s = n && nodeState(tree, n);
  if (!s?.ok) return false;
  if (tree === 'rt') payRb(s.cost); else S[cur] = Math.max(0, S[cur] - s.cost);
  S[tree][id] = s.l + 1; dirty();
  if (tree === 'rt') { recalc(); for (const e of parse(n.fx)) for (const a of AUTOS) if (a.flag === e.t) unlockAuto(a.id); for (const l of LINKS) if ((l.a === id || l.b === id) && s.l === 0 && linkOn(l)) emit('link', l); if (n.lane !== undefined && !n.root && laneDone(n.lane) && nodeState('rt', n).full) emit('lane', LANES[n.lane]); }
  return true;
}
// Meister-Stufe: ein voll ausgebautes Feld vergolden, es wirkt dann wie doppelt so viele Stufen
export const canGild = n => !!n.max && !n.noG && parse(n.fx).every(e => typeof ADD[e.t] !== 'string');
export const gildCost = n => Math.ceil(n.cost * n.inc ** (n.max - 1) * GILD_COST / 10 ** g('rdis'));
export function gild(id) {
  const n = rebirthNodes(S.pr).find(x => x.id === id), c = n && gildCost(n);
  if (!n || !canGild(n) || S.rg[id] || (S.rt[id] || 0) < n.max || S.rb < c) return false;
  payRb(c); S.rg[id] = 1; dirty();
  return true;
}
export function respec() { S.rb = Math.min(1e300, S.rb + S.rtp); S.rtp = 0; S.rt = {}; S.rg = {}; S.mem = ''; dirty(); recalc(); }
export const saveLo = i => { S.lo[i] = { rt: { ...S.rt }, rg: { ...S.rg } }; };
export function loadLo(i) { // kauft die gespeicherte Aufteilung nach, so weit die Wiedergeburten reichen
  const w = S.lo[i]; if (!w) return false; respec();
  for (let go = true; go;) { go = false; for (const n of rebirthNodes(S.pr)) while ((S.rt[n.id] || 0) < (w.rt[n.id] || 0) && buyNode('rt', n.id)) { go = true; recalc(); } }
  for (const id in w.rg) gild(id); recalc();
  return Object.entries(w.rt).every(([id, l]) => (S.rt[id] || 0) >= l);
}
export const setMem = id => { if (!has('mem') || !S.rt[id]) return false; S.mem = S.mem === id ? '' : id; return true; };

// ───────── Relikte
export const chestOpen = c => (c === 0 ? S.unl[16] || S.ct.draw > 0 && S.best >= 8 : c === 1 ? !!S.unl[16] : S.ct.pr > 0);
export const chestCur = c => (c === 0 ? S.res[1] : c === 1 ? S.res[16] : S.uc[cu()] || Z());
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
export const PITY = 250; // spätestens dann kommt ein mythisches Relikt
export function draw(c, k, free = false) {
  if (!free && !chestOpen(c)) return null;
  if (k === 'max') k = Math.min(1000, chestMax(c));
  if (k < 1 || !free && chestMax(c) < k) return null;
  if (!free) { const cost = D.log(chestCost(c, k)); if (c === 2) S.uc[cu()] = S.uc[cu()].sub(cost); else pay(c ? 16 : 1, cost); S.dr[c] += k; }
  S.ct.draw += k;
  const p = chances(c), out = {}; let refund = 0;
  for (let i = 0; i < k; i++) {
    let x = Math.random(), r = 0;
    while (r < 10 && (x -= p[r]) > 0) r++;
    if (++S.pity >= 60 && r < 3) r = 3;
    if (++S.x.pity >= PITY && r < 5 && CHESTS[c].top >= 5) r = 5; if (r >= 5) S.x.pity = 0;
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
export function secret(k) { if (S.sec[k]) return; S.sec[k] = 1; if (k < 12) giveRelic(BY_RARITY[11][k].id); else dirty(); emit('secret', k); }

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
  let s = .05; mach(u).forEach((n, i) => { s += n * UM_BASE[i] * 2 ** (n / 25); });
  return Math.log10(s) + g('uni') + (u === cu() ? mechUc() : 0) + g('speed') * .5 + Math.log10(1 + S.best / 60);
}
function gainUc(u, x) { S.uc[u] = ucOf(u).add(x); S.ut[u] = (S.ut[u] || Z()).add(x); }
export function buyUm(u, i, mode = S.set.amt) {
  const max = maxBuy(UM_COST[i] - (i ? 0 : 1), Math.log10(UM_GROW), mach(u)[i], ucOf(u).log10()), k = mode === 'custom' ? S.set.custom : mode === 'max' ? max : +mode;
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
export const mechKind = () => universe(cu()).mech;
export const mechAuto = () => !!S.tech[cu()]?.[3];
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
export function burst(sec) { // sofortige Produktion
  for (const d of ORDER) if (rate[d] > -Infinity) gain(d, D.log(rate[d] + Math.log10(sec)));
}
export function mechAct(a, v) {
  const m = S.mech;
  if (!uniOpen()) return;
  switch (mechKind()) {
    case 'spark': if ((m.v || 0) >= 100) { m.v = 0; m.on = S.t + 20; gainUc(cu(), D.log(ucRate(cu()) + 2)); emit('fx', 'burst'); } break;
    case 'frost': m.mode = m.mode === a ? 0 : a; break;
    case 'heat': m.goal = v; break;
    case 'reso': { const p = resoPos(), hit = p > RESO[0] && p < RESO[1]; m.v = hit ? Math.min(20, (m.v || 0) + 1) : Math.floor((m.v || 0) / 2); m.hold = S.t + 45; if (hit) gainUc(cu(), D.log(ucRate(cu()) + 1)); emit('fx', hit ? 'burst' : 'miss'); return hit; }
    case 'time': { const k = Math.min(a, Math.floor(m.v || 0)); if (k > 0) { m.v -= k; burst(k * 240); gainUc(cu(), D.log(ucRate(cu()) + Math.log10(k * 60))); emit('fx', 'burst'); } break; }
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
export const chOpen = u => u < S.u || S.m.sec.includes(u) || S.ct.pr >= 3;
export const chGoal = (u, i) => (u === 0 ? 24 + 5 * i + 22 * (S.x.tr[i] || 0) : [30, 45, 38][i] + ((u > 100 ? u - 98 : u) - 1) * 45);
export function startCh(u, i) { if (u && !chOpen(u) || u > S.u && !S.m.sec.includes(u) || S.ch.done[u + '-' + i]) return; resetRun(); S.ch.act = { u, i }; dirty(); recalc(); }
export function stopCh() { if (!S.ch.act) return; S.ch.act = null; resetRun(); dirty(); recalc(); }

// ───────── Automatisierung: [id, Name, Text, Kosten in Maschinenteilen (log10), Einstellwerte]
const SH = [[.1, '10 %'], [.25, '25 %'], [.5, '50 %'], [1, '100 %']];
export const AUTOS = [
  { id: 'click', name: 'Auto-Klicker', text: 'Klickt selbstständig auf den Kern', c: 1, cfg: 'Klicks pro Sekunde', opts: [[2, '2'], [5, '5'], [10, '10'], [20, '20']] },
  { id: 'up', name: 'Auto-Skilltree', text: 'Kauft den Urenergie-Skilltree', flag: 'autosk', cfg: 'Budget', opts: SH },
  { id: 'all', name: 'Einkauf für alles', text: 'Kauft Anlagen in allen Bereichen', flag: 'autoall', cfg: 'Budget', opts: SH },
  { id: 'orb', name: 'Funkennetz', text: 'Fängt Kernfunken, sie geben dann die Hälfte', flag: 'autoorb' },
  { id: 'rel2', name: 'Auto-Relikte', text: 'Zieht Relikte, sobald sie leicht bezahlbar sind', flag: 'autorel' },
  { id: 'du', name: 'Auto-Ausbau', text: 'Kauft Bereichs-Upgrades und Evolutionen', c: 2.7, cfg: 'Budget', opts: SH },
  { id: 'mgr', name: 'Personalbüro', text: 'Stellt Manager ein und befördert sie', c: 3, cfg: 'Budget', opts: SH },
  { id: 'chain', name: 'Kettensteuerung', text: 'Produktionsketten laufen auch offline', c: 2.3 },
  { id: 'rs', name: 'Auto-Forschung', text: 'Erforscht die günstigste offene Stufe', c: 3.3 },
  { id: 'fuse', name: 'Fusionsroboter', text: 'Baut und verschmilzt Maschinen', c: 3.6 },
  { id: 'relic', name: 'Grabungsroboter', text: 'Zieht Relikte mit Urenergie und Staub', c: 4, cfg: 'Budget', opts: SH },
  { id: 'uni', name: 'Weltenverwalter', text: 'Universumsmaschinen und -mechanik arbeiten auch offline', c: 4.5, need: ['pr', 1] },
  { id: 'com', name: 'Kometennetz', text: 'Fängt Kometen automatisch', c: 5 },
  { id: 'ab', name: 'Reflexsteuerung', text: 'Setzt bereite Fähigkeiten ein', c: 5.4 },
  { id: 'rb', name: 'Auto-Wiedergeburt', text: 'Vollzieht Wiedergeburten, sobald genug zusammenkommen', c: 3, flag: 'autorb', cfg: 'Mindestens', opts: [[1, '1'], [5, '5'], [25, '25'], [100, '100'], [500, '500'], [2500, '2.500'], [1e5, '100.000'], [1e7, '10 Mio'], [1e10, '10 Mrd'], [1e15, '1 Brd'],
    // Reihenfolge nicht ändern, der Spielstand merkt sich die Nummer. 'x10' heißt: erst wenn der Bestand dadurch mindestens zehnmal so groß wird
    ['x2', 'Gesamt ×2'], ['x10', 'Gesamt ×10'], ['x100', 'Gesamt ×100'], ['x1000', 'Gesamt ×1.000'], ['x1000000', 'Gesamt ×1 Mio'],
    [1e18, '1 Trillion'], [1e21, '1 Trilliarde'], [1e24, '1 Quadrillion'], [1e30, '1 Quintillion'], [1e36, '1 Sextillion'], [1e48, '1e48'], [1e60, '1e60'], [1e80, '1e80'], [1e100, '1e100'], [1e130, '1e130'], [1e160, '1e160'], [1e200, '1e200']] },
  { id: 'pr', name: 'Auto-Prestige', text: 'Vollzieht Prestige nach Mindestdauer des Durchlaufs', c: 4, flag: 'autopr', cfg: 'Frühestens nach', opts: [[60, '1 Min'], [600, '10 Min'], [3600, '1 Std'], [14400, '4 Std']] },
  ...AREAS.map(d => ({ id: 'b' + d.id, dept: d.id, name: `Einkauf ${d.name}`, text: 'Kauft Anlagen dieses Bereichs', ...(d.id === 1 ? { free: true } : { c: 1 + ord(d.id) * .3 }), cfg: 'Budget', opts: SH })),
];
export const AUTO = Object.fromEntries(AUTOS.map(a => [a.id, a]));
// free: kostenlos ab der ersten Wiedergeburt, übersteht jeden Reset
export const autoFree = a => a.free || !!a.flag; // Auto-Wiedergeburt und Auto-Prestige kommen aus Baum oder Liste
export const autoVisible = a => (a.free ? S.ct.rb > 0 : a.flag ? has(a.flag) : a.dept ? !!S.unl[a.dept] : !a.need || condOk(a.need));
export const autoCan = a => !S.auto[a.id] && autoVisible(a) && (autoFree(a) || S.res[7].log10() >= a.c);
export const autoOn = id => S.auto[id]?.on === 1;
export const autoCfg = id => { const a = AUTO[id]; return a.opts ? a.opts[S.auto[id]?.cfg ?? (a.opts === SH ? 2 : 0)][0] : 1; };
export const autoRbNeed = () => { const v = autoCfg('rb'); return typeof v === 'string' ? Math.max(1, S.rbt * (v.slice(1) - 1)) : v; };
export function unlockAuto(id) {
  const a = AUTO[id];
  if (!autoCan(a)) return false;
  if (!autoFree(a)) pay(7, D.log(a.c)); S.auto[id] = { on: 1, cfg: a.opts === SH ? 2 : id === 'rb' ? a.opts.findIndex(x => x[0] === 'x10') : 0 };
  return true;
}
let autoT = 0;
export function runAutos(off = false, all = false) {
  const go = id => all || autoOn(id), sh = id => (all ? .5 : autoCfg(id)), fl = id => autoOn(id) && has(AUTO[id].flag);
  for (const d of [...ORDER].reverse()) if (active(d) && (go('b' + d) || fl('all'))) for (let t = S.own[d].length - 1; t >= 0; t--) buyProd(d, t, 'max', (go('b' + d) ? sh('b' + d) : autoCfg('all')) * .999);
  if (all || fl('up')) runSk(sh('up') * .999);
  if (go('du')) for (const d of ORDER) if (active(d)) { for (let i = 0; i < 3; i++) buyDu(d, i, 'max', sh('du')); evolve(d, S.evo[d].p || (DEPTS[d - 1].fx === 'all' ? 2 : 1)); }
  if (go('mgr')) for (const d of ORDER) if (active(d) && mgrCost(d) < S.res[1].log10() + Math.log10(sh('mgr'))) hireMgr(d);
  if (go('rs') && S.unl[15]) for (let i = 0; i < 6; i++) { let b = null, c = Infinity; for (const id in R_NODES) { const s = rsState(id); if (s.ok && s.cost < c) { c = s.cost; b = id; } } if (!b) break; buyRs(b); recalc(); }
  if (go('fuse') && S.unl[7]) for (const m of MACHINES) { const k = Math.floor(maxBuy(1.5, .045, S.mb[m.id], S.res[7].log10() - 1)); if (k > 0) buyMachine(m.id, k); fuse(m.id); }
  if (fl('rel2')) for (const c of [0, 1]) if (chestOpen(c)) { const k = Math.min(20, maxBuy(CH[c][0], CH[c][1], S.dr[c], chestCur(c).log10() - 2)); if (k > 0) draw(c, k); }
  if (go('relic')) for (const c of [0, 1]) if (chestOpen(c)) { const k = Math.min(100, maxBuy(CH[c][0], CH[c][1], S.dr[c], chestCur(c).log10() + Math.log10(sh('relic') * .2))); if (k > 0) draw(c, k); }
  if (go('ab') && !off) for (const a of ABILITIES) useAbility(a.id);
  if (off || all) return;
  if (autoOn('rb') && has('autorb') && S.runT >= 20 && rbGain() >= autoRbNeed()) rebirth(true); // kurze Mindestdauer, sonst schaukelt es sich im Sekundentakt hoch
  if (autoOn('pr') && has('autopr') && S.prT > autoCfg('pr') && canPrestige() && !canAscend()) prestige();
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
  if (uniOpen()) gainUc(cu(), D.log(ucRate(cu()) + 1.8));
  emit('fx', 'burst');
  return msg;
}

// ───────── Erfolge
export const metric = k => ({ E: S.best, rel: relDistinct(), asc: S.asc, uni: S.u, sec: Object.keys(S.sec).length, hours: S.t / 3600, react: S.k.n, kinds: Object.keys(S.k.got).length, over: S.k.on, explore: Object.values(S.m.w).reduce((a, w) => a + w.lv, 0), mats: S.m.mats.reduce((a, b) => a + b, 0), secuni: S.m.sec.filter(u => u < 107).length, ends: Object.keys(S.st.ends).length }[k] ?? S.ct[k] ?? 0);
function checkAch() {
  for (const a of ACHS) if (!S.ach[a.id] && metric(a.key) >= a.v) { S.ach[a.id] = 1; dirty(); emit('ach', a); }
  if (S.ct.ch >= 9) unique(5);
  if (relDistinct() >= 200) unique(6);
  if (S.ct.rb >= 1e6) unique(7);
  if (S.t >= 86400) unique(9);
  for (const d of ORDER) { const o = S.own[d]; if (o.includes(42)) secret(4); if (o[0] >= 100 && o.slice(0, 5).every(x => x === o[0])) secret(5); }
  if (S.ct.rb && !S.runClicks && L() >= 12) secret(8);
}

// ───────── Resets
export const RB0 = 5; // erste Wiedergeburt: 100.000 Urenergie
// Fester Preis: Er steigt nie. Nur die Knoten mit „Wiedergeburtspreis geteilt durch“ senken ihn. Alle bezahlbaren gibt es sofort, ohne Obergrenze.
export const rbPrice = () => RB0 - g('rbc');
export const rbMoney = () => Math.min(S.res[1].log10(), L()); // Kontostand; geschenkte Startenergie zählt nicht
// Bis 1 Quintillion (10^30) auf einmal gilt genau Kontostand / Preis, darüber wächst die Menge langsamer (sonst sprengt sie später jede Zahl)
const RB_SOFT = 30;
const rbRaw = () => { if (S.ch.act) return 0; const y = rbMoney() - rbPrice(); return 10 ** Math.min(290, y <= RB_SOFT ? y : RB_SOFT * Math.sqrt(1 + 2 * (y - RB_SOFT) / RB_SOFT)); };
export const rbPaid = () => Math.floor(rbRaw() * (1 + 1e-9)); // so viele reicht das Geld
export const rbRecord = () => has('rek') && L() > S.rec; // besser als jeder Durchlauf dieses Prestiges
export const rbMult = () => 10 ** Math.min(300, g('rbn')) * (tg('slow') ? 3 : 1) * (rbRecord() ? 1.5 : 1); // Vervielfacher
export const rbGain = () => Math.min(1e300, Math.floor(rbPaid() * rbMult() * (1 + 1e-9)));
function resetRun(full = false) { // was eine Wiedergeburt zurücksetzt
  const keep = [7, 8, 15, 16];
  const sb = g('startb'), kd = has('keepdu') && !full; // Startanlagen: nur Sorten, die du im letzten Durchlauf hattest
  for (const d of ORDER) { if (!keep.includes(d)) S.res[d] = Z(); S.tot[d] = Z(); S.own[d] = noProds(d).map((_, t) => (sb && !full ? Math.min(sb, S.own[d][t]) : 0)); if (!kd) { S.du[d] = [0, 0, 0]; S.evo[d] = { p: 0, s: 0 }; } }
  S.sk = { s: newSeed(), l: [] }; S.golden = 0;
  S.chn.forEach(c => { c.b = 0; c.p = 0; }); S.buffs = []; S.runClicks = 0; S.runT = 0;
  const st = D.log(g('start')); if (g('start')) S.res[1] = st;
}
let rbTimes = [];
export function rebirth(auto = false) {
  let n = rbGain(), lucky = 0; if (!n) return false;
  const p = g('lrb'); if (p) { const x = Math.random(); lucky = x < p / 10 ? 10 : x < p * 1.1 ? 2 : 0; if (lucky) n = Math.min(1e300, n * lucky); }
  for (const f of X.reset) f('rb');
  S.rec = Math.max(S.rec, L()); S.ct.run++;
  S.rb = Math.min(1e300, S.rb + n); S.rbt = S.rbs = Math.min(1e300, S.rbt + n); S.ct.rb = Math.min(1e300, S.ct.rb + n);
  rbTimes = [...rbTimes, S.t].slice(-3); if (rbTimes.length === 3 && S.t - rbTimes[0] < 60) secret(11);
  resetRun(); S.golden = has('gold') && S.ct.run % 10 === 0 ? 1 : 0; dirty(); recalc(); for (const f of X.after) f('rb'); emit('rebirth', { n, lucky, auto, golden: S.golden });
  return true;
}
// Anforderungen (log10 Urenergie), mit tests/casual.mjs (CAL=1) kalibriert
const PR_REQ = [[33, 68, 81, 92, 106, 117, 139], [98, 123, 133, 144, 159, 167, 185, 204], [112, 136, 148, 161, 173, 183, 198, 218, 238]];
// Kosmische Geduld: Anforderungen sinken mit der Zeit im aktuellen Prestige-Durchlauf, damit niemand feststeckt
// Nach dem ersten Aufstieg beginnt jede Anforderung 20 % höher und sinkt in der ersten Stunde ab, so bleibt das Tempo auch bei starken Boni gleichmäßig
export const patience = () => (1 - Math.min(.3, Math.max(0, S.prT / 3600 - 2) * .015)) * (1 + (S.asc ? .2 * Math.exp(-S.prT / 1800) : 0));
const reqBase = n => {
  const t = PR_REQ[S.asc];
  if (t) return n < t.length ? t[n] : t[t.length - 1] + (n - t.length + 1) * 9;
  const u = S.u, a = S.asc - 3 * (u - 1);
  return 1.09 * (10 + 62 * u + 12 * (u - 2) * (u - 3) + (12 + u) * a + (n ? 18 + 6 * u + (n - 1) * (8 + u) : 0));
};
export const prReq = (n = S.pr) => reqBase(n) * patience() * (1 - Math.min(.3, g('prl')));
export const rbEver = () => Math.max(S.rb, S.rbt); // in diesem Prestige erhalten, auch schon ausgegebene
export const prNeedRb = () => 10 * (S.pr + 1);
export const CAL = { free: false }; // nur für die Kalibrierung im Simulator
export const canPrestige = () => !S.ch.act && (CAL.free || L() >= prReq()) && rbEver() >= prNeedRb();
function resetPrestige() {
  const k = { m: has('keepmgr'), a: has('keepauto'), r: has('keeprs'), u: has('keepunl'), c: has('keepmc') };
  const mem = has('mem') && S.rt[S.mem] ? { [S.mem]: S.rt[S.mem] } : {};
  S.rb = S.rbs = S.rbt = S.rtp = S.rec = 0; S.rt = mem; S.rg = {}; S.mem = ''; dirty();
  for (const d of [7, 8, 15, 16]) S.res[d] = Z();
  if (!k.m) S.mgr = arr(27, () => null);
  if (!k.a) S.auto = Object.fromEntries(Object.entries(S.auto).filter(([id]) => AUTO[id] && autoFree(AUTO[id])));
  if (!k.r) S.rs = {};
  if (!k.u) S.unl = arr(27, i => (i === 1 ? 1 : 0));
  if (!k.c) { S.mc = arr(10, () => ({})); S.rc = {}; } S.mb = arr(10, () => 0);
  S.chn.forEach(c => { c.on = 0; }); S.dr[0] = S.dr[1] = 0; S.prT = 0; S.ab = {};
}
const settle = () => { dirty(); recalc(); resetRun(true); dirty(); recalc(); }; // Startboni erst nach dem Reset berechnen
export function prestige() {
  if (!canPrestige()) return false;
  emit('before', 'prestige');
  for (const f of X.reset) f('pr');
  S.pr++; S.pk += S.pr; S.ct.pr++; dirty(); recalc(); // die neue Zeile der Liste gilt schon für dieses Prestige
  resetPrestige(); settle();
  if (S.ct.pr >= 1) unique(0); if (S.ct.pr >= 6) unique(1);
  for (const f of X.after) f('pr'); emit('prestige', { n: S.pr });
  return true;
}
export const ascIn = () => S.asc - 3 * (S.u - 1);
export const ascReq = () => prReq(6 + ascIn());
export const ascNeedPr = () => 6 + ascIn();
export const canAscend = () => !S.ch.act && X.gate.every(f => f()) && S.pr >= ascNeedPr() && (CAL.free || L() >= ascReq());
export const apGain = () => 2 + S.asc;
export function ascend() {
  if (!canAscend()) return false;
  emit('before', 'ascend');
  const p = apGain(); for (const f of X.reset) f('asc'); S.x.vis = 0;
  resetPrestige(); S.asc++; S.ap += p; S.pr = 0; S.pb = {}; S.pk = 0; S.mb = arr(10, () => 0);
  unique(2);
  const known = Object.keys(S.sec).filter(k => k < 12); if (known.length) giveRelic(BY_RARITY[11][known[S.asc % known.length]].id);
  const next = S.asc >= 3 * S.u;
  if (next) { S.u++; S.mech = {}; unique(4); if (S.u >= 6) unique(8); }
  settle(); for (const f of X.after) f('asc'); emit('ascend', { p, next });
  return true;
}

// ───────── Klick und Zeit
let clicks = [];
// Ekstase: schnelles Klicken und Kernfunken füllen den Ring, voll gibt es einen Produktionsschub
export const heat = { v: 0, idle: 0, lock: 0, streak: 0, chain: 0 };
export const comboX = () => 1 + heat.v / 25;
export const eksDur = () => 15 + g('eks');
const eksBuff = () => S.buffs.find(b => b.name === 'Ekstase');
export const eksAgain = () => { const b = has('eks2') && eksBuff(); return !!b && !b.two; }; // zweite Zündung möglich
function addHeat(x) {
  const again = eksAgain(); if (S.t < heat.lock && !again) return; heat.v = Math.min(100, heat.v + x); heat.idle = 0;
  if (heat.v < 100) return;
  heat.v = 0; const d = eksDur(); heat.lock = S.t + d + 30;
  if (again) { Object.assign(eksBuff(), { fx: 'all*10 res*6 click*10', end: S.t + d, dur: d, two: 1 }); recalc(); emit('eks2', d); return; }
  S.ct.eks++; S.buffs.push({ name: 'Ekstase', fx: 'all*4 res*3 click*3', end: S.t + d, dur: d }); recalc(); emit('eks', d);
}
export function catchOrb(auto = false) { // Serien werden immer wertvoller, ein verpasster Funke beendet sie
  heat.streak = Math.min(20, heat.streak + 1); S.ct.orb++; addHeat(12);
  const s = (10 + heat.streak * 4) * 10 ** g('orbx') * (auto ? .5 : 1), v = D.log((prodE > -Infinity ? ladd(prodE + Math.log10(s), clickL + 1 + g('orbx')) : clickL + 1 + g('orbx'))); gain(1, v);
  for (const d of ORDER) if (d > 1) if (rate[d] > -Infinity) gain(d, D.log(rate[d] + Math.log10(s)));
  return { v, streak: heat.streak, jackpot: heat.streak % 10 === 0 ? draw(0, 1, true) : null };
}
export const missOrb = () => { heat.streak = 0; };

export function click(auto = 0, k = 1) { // k: Stärke, der zweite Kern zählt dreifach
  if (clickL === -Infinity) return { v: Z(), crit: false };
  const crit = Math.random() < critC(), two = Math.random() < g('dbl');
  if (!auto) heat.chain = crit && has('chc') ? Math.min(19, heat.chain + 1) : 0;
  const v = D.log(clickL + Math.log10(k * (two ? 2 : 1)) + (crit ? Math.log10(critX() * (auto ? 1 : 1 + Math.max(0, heat.chain - 1) * .5)) : 0) + (auto ? 0 : Math.log10(comboX())));
  if (!auto) addHeat(1.4);
  gain(1, v); S.ct.click++;
  if (!auto) { S.runClicks++; const n = performance.now(); clicks = [...clicks, n].slice(-7); if (clicks.length === 7 && n - clicks[0] < 1000) secret(0); }
  if (mechKind() === 'spark' && uniOpen()) S.mech.v = Math.min(100, (S.mech.v || 0) + .5);
  const r = { v, crit, two, chain: heat.chain }; for (const f of X.click) f(r, auto);
  return r;
}
let clickAcc = 0, achT = 0, histT = 0;
export function tick(dt, off = false) {
  S.t += dt; S.runT += dt; S.prT += dt;
  if (S.buffs.length) S.buffs = S.buffs.filter(b => b.end > S.t);
  if ((heat.idle += dt) > 1.2) heat.v = Math.max(0, heat.v - dt * 7);
  recalc();
  const eff = off ? offEff() : 1, lt = Math.log10(dt) + Math.log10(eff);
  for (const d of ORDER) if (rate[d] > -Infinity && (!off || S.mgr[d])) gain(d, D.log(rate[d] + lt + (off && S.mgr[d]?.s === 2 ? .3 : 0)));
  const ac = (autoOn('click') ? autoCfg('click') : 0) + g('autocl');
  if (ac && clickL > -Infinity) {
    const n = ac * dt;
    gain(1, D.log(clickL + Math.log10(n * eff * (1 + critC() * (critX() - 1))))); clickAcc += n; S.ct.click += Math.floor(clickAcc); clickAcc %= 1;
  }
  if (uniOpen() && (!off || autoOn('uni'))) { tickMech(dt); for (let u = 1; u <= S.u; u++) gainUc(u, D.log(ucRate(u) + lt)); for (const u of S.m.sec) gainUc(u, D.log(ucRate(u) + lt)); }
  tickChains(dt, off); for (const f of X.tick) f(dt, off);
  if (S.ch.act && L() >= chGoal(S.ch.act.u, S.ch.act.i)) {
    const { u, i } = S.ch.act; if (u) S.ch.done[u + '-' + i] = 1; else S.x.tr[i] = (S.x.tr[i] || 0) + 1; S.ct.ch++; S.ch.act = null; dirty(); emit('challenge', { u, i });
    if ([0, 1, 2].every(x => S.ch.done['1-' + x])) unique(3);
  }
  const l = L(); if (l > S.best) S.best = l;
  if (off) runAutos(true); else {
    if ((autoT += dt) >= .5) { autoT = 0; runAutos(); checkUnlocks(); }
    if (comet && comet.end < S.t) { comet = null; emit('comet', null); }
    if (!comet && (nextComet -= dt * (1 + g('ev'))) <= 0) { nextComet = 90 + Math.random() * 90; spawnComet(); if (autoOn('com')) emit('toast', catchComet()); }
  }
  if ((achT += dt) >= 1) { achT = 0; checkUnlocks(); checkAch(); }
  if ((histT += dt) >= 60) { histT = 0; S.hist.push(Math.round(Math.max(0, l) * 100) / 100); if (S.hist.length > 240) S.hist = S.hist.filter((_, i) => i % 2); }
}
export const offEff = () => Math.min(3, .5 * 10 ** g('off'));
export const offCap = () => (8 + g('offh')) * 3600;
// Offline: nur automatisierte Abteilungen, Ketten und Automaten laufen, in Teilschritten gerechnet
export function offline(sec) {
  recalc();
  if (tg('aon')) { S.t += sec; return { sec, used: 0, gains: [], paused: [], uc: Z(), rb: 0, aon: true }; }
  const used = Math.min(sec, offCap()), before = S.res.map(x => x), ucb = ucOf(S.u), rb0 = S.rb, n = Math.max(1, Math.min(240, Math.ceil(used / 20)));
  const names = AREAS.filter(d => S.unl[d.id] && S.mgr[d.id]), paused = AREAS.filter(d => S.unl[d.id] && !S.mgr[d.id]);
  const tb = S.tot.map(x => x);
  for (let i = 0; i < n; i++) tick(used / n, true);
  S.t += sec - used;
  return { sec, used, gains: names.map(d => [d, S.tot[d.id].sub(tb[d.id])]).filter(x => !x[1].zero), paused, uc: ucOf(S.u).sub(ucb), rb: S.rb - rb0, before };
}

// Gestalt des Kerns: erst wachsen die Bereiche, später zählen Prestige und Aufstieg
export const stageNo = () => { let n = 0; [[2, 1], [3, 2], [15, 3], [16, 4], [7, 5], [9, 6], [10, 7], [11, 8]].forEach(([d, v]) => { if (S.unl[d]) n = v; }); return Math.max(n, S.asc >= 2 ? 11 : S.asc >= 1 ? 10 : S.ct.pr >= 4 ? 9 : 0); };
