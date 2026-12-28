// Multiversum ohne DOM: Erkundung, Weltressourcen, Maschinen, Material, Handel, Ereignisse, Portale
import { D } from './num.js';
import * as G from './engine.js';
import * as K from './extras.js';
import { apply } from './data/effects.js';
import { universe } from './data/universes.js';
import { world, MATS, EVENTS, GATES } from './data/multi.js';
import { RELICS } from './data/relics.js';
const S = () => G.S, m = () => G.S.m, lg = Math.log10, rnd = n => Math.floor(Math.random() * n);
export const W = u => m().w[u] ||= { lv: 0, xp: 0, r: [0, 0, 0], k: [0, 0, 0], g: 0, b: 0, ch: 0 }; // eigener Fortschritt je Universum
export const here = () => W(G.cu());
export const known = () => [...Array.from({ length: S().u }, (_, i) => i + 1), ...[...m().sec].sort((a, b) => a - b)];
export const isKnown = u => u <= S().u || m().sec.includes(u);
export const matMul = () => 10 ** Math.min(12, G.g('mat'));
export const xpNeed = l => 90 * 1.45 ** l;
export const LV_MAX = 20;
const addXp = (w, n, u) => { if (w.lv >= LV_MAX) return; w.xp += n; while (w.lv < LV_MAX && w.xp >= xpNeed(w.lv)) { w.xp -= xpNeed(w.lv); w.lv++; G.dirty(); G.emit('explore', { u, lv: w.lv }); } };
const cap = x => Math.min(1e290, x);
const give = (u, i, n) => { const w = W(u); w.r[i] = cap(w.r[i] + n); };
export function gather() { const u = G.cu(), w = W(u), n = (1 + w.lv * .5) * matMul(); give(u, 0, n); addXp(w, 1.5, u); return n; }
export const machOpen = (w, i) => w.lv >= [0, 2, 5][i];
export const machCost = (u, i) => ({ uc: 1 + 1.4 * i + .13 * W(u).k[i], r: i ? 10 * 1.35 ** W(u).k[i] : 0 }); // Universumswährung (log10) und Vorstufe
export const machRate = (u, i) => { const n = W(u).k[i]; return n ? n * 1.05 ** n * [.4, .12, .04][i] * world(u).speed * matMul() * (1 + .1 * W(u).lv) : 0; };
export function buyMach(u, i) { const w = W(u), c = machCost(u, i); if (!isKnown(u) || !machOpen(w, i) || G.ucOf(u).log10() < c.uc || i && w.r[i - 1] < c.r) return false; S().uc[u] = G.ucOf(u).sub(D.log(c.uc)); if (i) w.r[i - 1] -= c.r; w.k[i]++; return true; }
export const gigaCost = w => [60, 25, 8].map(x => x * 5 ** w.g);
export function buyGiga(u) { const w = W(u), c = gigaCost(w); if (w.lv < 7 || w.g >= 5 || c.some((x, i) => w.r[i] < x)) return false; c.forEach((x, i) => { w.r[i] -= x; }); w.g++; G.dirty(); return true; }
export const allMach = u => { let n = 0; for (let go = true; go && n < 400;) { go = false; for (const i of [2, 1, 0]) if (buyMach(u, i)) { n++; go = true; } } if (buyGiga(u)) n++; return n; };
// Material
export const matCost = i => 15 * 1.3 ** m().mats[i];
export const matKnown = x => x.in.every(([u]) => isKnown(u));
export function craft(i) { const x = MATS[i], c = matCost(i); if (!matKnown(x) || x.in.some(([u, r]) => W(u).r[r] < c)) return false; for (const [u, r] of x.in) W(u).r[r] -= c; m().mats[i]++; G.dirty(); return true; }
export const allMat = () => { let n = 0; for (let go = true; go && n < 300;) { go = false; for (const x of MATS) if (craft(x.i)) { n++; go = true; } } return n; };
// Handel: Kurse wechseln stündlich, ein Fünftel behält der Händler
const VAL = [1, 7, 45], wob = (u, r) => .75 + .5 * Math.abs(Math.sin(u * 12.9 + r * 78.2 + Math.floor(S().t / 3600) * 4.3));
export const rateOf = (a, b) => VAL[a[1]] * wob(...a) / (VAL[b[1]] * wob(...b)) * .8;
export function exchange(a, b, n) { if (!isKnown(a[0]) || !isKnown(b[0]) || a.join() === b.join() || !(n > 0) || W(a[0]).r[a[1]] < n) return 0; W(a[0]).r[a[1]] -= n; const got = n * rateOf(a, b); give(b[0], b[1], got); m().trades++; return got; }
// Dimensionstore: verbinden Universen, jedes Tor stärkt alle
export const gateCost = () => 3 + 1.1 * m().gates;
export const gateMax = () => Math.min(GATES, 2 * known().length);
export function buildGate() { const u = G.cu(); if (!G.uniOpen() || m().gates >= gateMax() || G.ucOf(u).log10() < gateCost()) return false; S().uc[u] = G.ucOf(u).sub(D.log(gateCost())); m().gates++; G.dirty(); return true; }
// Geheime Universen: nur durch seltene Zufälle und geheime Portale
export function openSecret(chance = 1) { const left = [101, 102, 103, 104, 105, 106].filter(u => !m().sec.includes(u)); if (!G.uniOpen() || !left.length || Math.random() > chance) return null; const u = left[rnd(left.length)]; m().sec.push(u); G.dirty(); G.emit('secretuni', u); return u; }
export const openOrigin = () => { if (!m().sec.includes(107)) { m().sec.push(107); G.dirty(); G.emit('secretuni', 107); } };
// Bosse
export const bossReady = u => W(u).lv >= 4 && W(u).ch <= S().t && !K.boss;
export const bossMul = () => 10 ** Math.min(3, G.g('bos')) * 1.5 ** m().bm;
export const bmCost = () => 3 * 2 ** m().bm;
export function buyBm() { if (m().core < bmCost() || m().bm >= 8) return false; m().core -= bmCost(); m().bm++; return true; }
export function fightBoss() {
  const u = G.cu(), w = W(u), d = world(u); if (!bossReady(u)) return false;
  return K.fight({ name: d.boss[0], i: (u * 3) % 8, mech: d.boss[1], hp: 160 + 40 * Math.min(10, w.b), sec: 40, world: 1, lose: () => { w.ch = S().t + 120; }, win: () => {
    w.b++; w.ch = S().t + 900; m().core += 1 + Math.floor(w.b / 3); give(u, 2, (3 + w.b) * matMul()); give(u, 1, (12 + 3 * w.b) * matMul()); addXp(w, xpNeed(w.lv) * .4, u); G.burst(900);
    const pool = RELICS.filter(r => r.r === 13 && r.u === (u > 100 ? 1 + u % 6 : 1 + (u - 1) % 6) && G.relCount(r.id) < r.max), r = pool[(w.b - 1) % Math.max(1, pool.length)]; if (r) G.giveRelic(r.id); return r ? { list: [{ id: r.id, k: 1, neu: G.relCount(r.id) === 1 }] } : null; } });
}
// Ereignisse
export function startEvent(t = null) { if (t === null) { const p = Math.random(); t = p < .06 ? 6 : [0, 1, 1, 2, 2, 3, 4, 5, 5, 7][rnd(10)]; } m().ev = { t, end: S().t + EVENTS[t][2], n: 0, u: G.cu() }; if (t === 7) S().buffs.push({ name: 'Sternenstille', fx: 'speed*1.3', end: S().t + 100, dur: 100 }); G.emit('event', m().ev); }
export const shieldCost = () => 10 * 1.5 ** here().lv;
export function evAct(k) { // k: Knopf. Rückgabe: Text für die Meldung oder null
  const e = m().ev; if (!e) return null; const u = e.u, w = W(u), M = matMul(), done = x => { m().ev = null; G.recalc(); return x; };
  if (e.t === 0) { if (k === 'ok') { if (w.r[0] < shieldCost()) return 'Dafür reichen die Ressourcen nicht'; w.r[0] -= shieldCost(); addXp(w, xpNeed(w.lv) * .25, u); give(u, 1, 4 * M); G.burst(400); return done('Die Welt ist gerettet. Aus den Trümmern bergen wir Seltenes.'); } S().buffs.push({ name: 'Katastrophe', fx: 'all*0.3 res*0.5', end: S().t + 60, dur: 60, bad: 1 }); addXp(w, xpNeed(w.lv) * .1, u); return done('Es wird eine Minute lang ungemütlich. Aber wir lernen daraus.'); }
  if (e.t === 1) { S().buffs.push({ name: 'Energieanomalie', fx: 'all*10 uni*5', end: S().t + 60, dur: 60 }); return done('Anomalie eingefangen: eine Minute lang Urenergie ×10'); }
  if (e.t === 2) { give(u, 0, (2 + w.lv) * M); if (Math.random() < .25) give(u, 1, M); if (Math.random() < .04) give(u, 2, M); e.n++; return ''; }
  if (e.t === 3) { if (++e.n < 15) return ''; m().calm++; const r = G.draw(1, 3, true); G.emit('giftlist', r); addXp(w, xpNeed(w.lv) * .3, u); return done('Es singt ein Lied, das nur du hörst, und lässt Geschenke zurück.'); }
  if (e.t === 4) { const ok = K.fight({ name: 'Invasionsflotte', i: 6, mech: 0, hp: 110, sec: 30, world: 1, win: () => { m().core++; give(u, 1, 10 * M); G.burst(600); return null; }, lose: () => { w.r = w.r.map(x => x * .8); } }); if (!ok) return 'Du kämpfst gerade schon'; m().ev = null; return 'Zu den Waffen!'; }
  if (e.t === 5) { if (w.r[0] < 10 * M) return 'Dafür reichen die Ressourcen nicht'; w.r[0] -= 10 * M; if (Math.random() < .3) { give(u, 2, 2 * M); return done('Er gibt dir etwas Legendäres und zwinkert.'); } give(u, 1, 5 * M); return done('Ein fairer Tausch.'); }
  if (e.t === 6) { const s = openSecret(.35); if (s) return done(`Das Portal hält! Dahinter liegt: ${universe(s).name}`); give(u, 2, M); return done('Das Portal bricht zusammen. Etwas Glitzerndes fällt heraus.'); }
  return done('Danke für die Ruhe.');
}
G.X.stat.push(add => {
  const s = m(); add('Erkundung', b => { for (const u in s.w) b.all = (b.all || 0) + s.w[u].lv * .1; }); add('Riesenmaschinen', b => { for (const u in s.w) apply(b, 'all*30 mat*1.3', s.w[u].g); });
  add('Materialien', b => { s.mats.forEach((n, i) => { if (n) apply(b, MATS[i].fx, Math.min(n, 5) + Math.log2(1 + Math.max(0, n - 5))); }); }); add('Dimensionstore', b => apply(b, 'all*4 uni*1.3', s.gates));
});
G.X.tick.push((dt, off) => {
  if (!G.uniOpen()) return; const s = m(), eff = off ? G.offEff() : 1; if (off && !G.autoOn('uni')) return;
  for (const u of known()) { const w = W(u); // Kette: Stufe 2 und 3 verbrauchen zwei Einheiten der Vorstufe
    for (let i = 0; i < 3; i++) { let n = machRate(u, i) * dt * eff; if (i) { n = Math.min(n, w.r[i - 1] / 2); w.r[i - 1] -= n * 2; } w.r[i] = cap(w.r[i] + n); } }
  if (!off) { addXp(here(), dt * (1 + .2 * s.gates), G.cu()); if (s.ev) { if (s.ev.end <= S().t) { if (s.ev.t === 0) evAct('no'); s.ev = null; } } else if ((s.next -= dt) <= 0) { s.next = 420 + Math.random() * 300; if (!K.boss) startEvent(); } if (Math.random() < dt / 180000) openSecret(); }
});
G.on((t, d) => { if (t === 'kernmat' && G.uniOpen()) for (let i = 0; i < 3; i++) give(G.cu(), i, [40, 15, 5][i] * matMul()); if (t === 'kernportal') openSecret(d); });
K.hooks.dmg = bossMul;
K.LEX.push(() => [['Welten', known().map(u => [universe(u).name, `${world(u).res.join(', ')}. Boss: ${world(u).boss[0]}.`, true, { uni: u }]).concat([101, 102, 103, 104, 105, 106].filter(u => !m().sec.includes(u)).map(() => ['?', '', false, {}]))], ['Materialien', MATS.map(x => [x.name, x.text, m().mats[x.i] > 0, { hue: x.i * 41, hex: 1 }])]]);
K.ALL.multi = () => known().reduce((n, u) => n + allMach(u), 0); K.ALL.mats = allMat;
