// Kernlabor ohne DOM: Reaktionen, Ketten, Spannung, Überladung, seltene Zustände
import * as G from './engine.js';
import * as K from './extras.js';
import { apply } from './data/effects.js';
import { ELEM, PAIRS, TRIPLES, REACT, OVER, STATES, KUP } from './data/kern.js';
const S = () => G.S, k = () => G.S.k, rnd = n => Math.floor(Math.random() * n);
export const lv = i => k().up[i] || 0;
const heart = () => (lv(11) ? 2 : 1);
export const essMax = () => 10 + 3 * lv(0) + 2 * Math.min(10, S().ct.pr);
export const essRate = () => (k().ice > S().t ? 0 : .2 * (1 + .25 * lv(1)) * 10 ** G.g('ess')); // je Element und Sekunde
export const chainWin = () => 45 + 10 * lv(4);
export const chainLeft = () => Math.max(0, k().lastT + chainWin() - S().t);
export const olMax = () => Math.min(5, 1 + S().ct.pr + 2 * S().asc); // höchste Überladungsstufe wächst mit dem Fortschritt
export const found = l => l.filter(r => k().got[r.id]).length;
const power = () => (1 + .1 * lv(3)) * heart();
const buff = (name, fx, sec, l = 1, bad = 0) => { S().buffs = S().buffs.filter(b => b.name !== name); S().buffs.push({ name, fx, end: S().t + sec, dur: sec, l, bad }); };
export function react(els, auto = false) { // null: geht gerade nicht. Sonst { r, neu, chain, … }
  const q = k(), e = [...els].sort((a, b) => a - b), t = S().t; if (e.length < 2 || e.length > 3 || new Set(e).size !== e.length || q.cd > t || e.some(i => q.es[i] < 1)) return null;
  for (const i of e) { q.es[i]--; q.dom[i] += 1; } q.cd = t + 5; const r = REACT[e.join('')];
  if (!r) { q.heat = Math.min(100, q.heat + 6); q.chain = 0; const near = TRIPLES.some(x => !q.got[x.id] && x.el.filter(i => e.includes(i)).length === 2); return { r: null, near, over: check() }; }
  const linked = chainLeft() > 0 && q.last && q.last !== r.id && REACT[q.last].el.some(i => r.el.includes(i)); q.chain = linked ? q.chain + 1 : 1; q.best = Math.max(q.best, q.chain); q.last = r.id; q.lastT = t;
  const neu = !q.got[r.id], l = power() * (1 + .12 * Math.min(10, q.chain - 1)), sec = r.dur * (1 + .15 * lv(2)); q.got[r.id] = (q.got[r.id] || 0) + 1; q.n++;
  buff(r.name, r.fx, sec, l); const sp = (1 + lv(8) + (neu ? (r.secret ? 25 : 8) : 0) + Math.floor(q.chain / 3)) * heart(); q.sp += sp;
  const opp = r.el.some(i => r.el.includes(ELEM[i].opp)); q.heat = Math.min(100, q.heat + r.heat * (opp ? 1.2 : 1)); q.log = [[r.id, Math.round(t), q.chain], ...q.log].slice(0, 30);
  let extra = null; if (r.ev === 'burst') G.burst(900); if (r.ev === 'relic' && (neu || Math.random() < .15)) extra = G.draw(1, 1, true); if (r.ev === 'splitter') q.sp += 5; if (r.ev === 'material') G.emit('kernmat'); if (r.ev === 'portal') G.emit('kernportal', neu ? .25 : .05);
  let st = null; if (Math.random() < .003 * (lv(10) ? 3 : 1) * (r.secret ? 4 : 1)) st = enterState();
  G.dirty(); G.recalc(); const out = { r, neu, chain: q.chain, sp, extra, opp, st, auto, over: check() }; G.emit('react', out); return out;
}
export function enterState(i = rnd(STATES.length)) { const s = STATES[i]; buff(s.name, s.fx, 300, 1); if (!k().st.includes(i)) k().st.push(i); k().sp += 50; G.dirty(); return s; }
function check() { // Überladung ab 100 Spannung
  const q = k(); if (q.heat < 100) return null; const t = S().t; q.ol = t - q.olT < 180 ? Math.min(olMax(), q.ol + 1) : 1; q.olT = t; q.heat = 0; q.on++;
  const n = q.ol, d = q.dom.indexOf(Math.max(...q.dom)), [name, text, bad] = OVER[d], sec = 20 + 5 * n, less = 1 - .15 * lv(6);
  buff('Überladung ' + n, `all*${5 * n * n} res*${1 + n}`, sec, heart()); if (bad) buff(name, bad, sec * 1.5 * less, 1, 1); if (d === 0) q.es = q.es.map(v => Math.floor(v / 2)); if (d === 6) q.cd = t + 60 * less; if (d === 7) q.ice = t + 60 * less;
  q.sp += 3 * n * heart(); q.dom = q.dom.map(v => v * .3); let rare = null; if (Math.random() < .06 + .02 * n) { rare = rnd(3); if (rare === 0) G.burst(1800); if (rare === 1) q.sp += 20 * n; if (rare === 2) G.emit('kernportal', .1); }
  const o = { n, d, name, text, rare }; G.recalc(); G.emit('overload', o); return o;
}
export const kupCost = i => Math.ceil(KUP[i].c * KUP[i].g ** lv(i));
export const kupShown = u => !u.hid || lv(u.i) > 0 || u.hid(S());
export function buyKup(i) { const u = KUP[i], c = kupCost(i); if (!kupShown(u) || u.max && lv(i) >= u.max || k().sp < c) return false; k().sp -= c; k().up[i] = lv(i) + 1; G.dirty(); return true; }
export const allKup = () => { let n = 0; for (; n < 300; n++) { const l = KUP.filter(u => kupShown(u) && !(u.max && lv(u.i) >= u.max) && k().sp >= kupCost(u.i)).sort((a, b) => kupCost(a.i) - kupCost(b.i)); if (!l.length || !buyKup(l[0].i)) break; } return n; };
export const setAuto = id => { if (!lv(7) || !k().got[id]) return false; k().auto = { on: 1, r: id }; return true; };

G.X.stat.push(add => { const q = k(); add('Kern-Entdeckungen', b => { b.all = .08 * found(PAIRS) + .4 * found(TRIPLES) + .5 * q.st.length; }); if (lv(9)) add('Dauerhafte Glut', b => apply(b, 'all*3', lv(9))); });
G.X.tick.push((dt, off) => {
  const q = k(), m = essMax(), r = essRate() * dt; for (let i = 0; i < 8; i++) if (q.es[i] < m) q.es[i] = Math.min(m, q.es[i] + r / 2);
  if (off) return; q.heat = Math.max(0, q.heat - dt * (.35 + .25 * lv(5)));
  // Hohe Energie heizt den Kern: in der Ekstase und nahe am eigenen Rekord
  if (S().buffs.some(b => b.name === 'Ekstase')) q.heat = Math.min(100, q.heat + dt * 1.6); else if (S().ct.rb && G.L() > S().best - .3 && q.heat < 60) q.heat += dt * .5;
  if (q.heat >= 100) check();
  if (q.auto.on && lv(7) && q.cd <= S().t && q.auto.r && !S().buffs.some(b => b.name === REACT[q.auto.r].name)) react(REACT[q.auto.r].el, true);
});
G.X.click.push((r, auto) => { if (!auto && Math.random() < .12) { const q = k(), i = rnd(8); q.es[i] = Math.min(essMax(), q.es[i] + 1); } });
export const reactionPower = id => { const b = S().buffs.find(x => x.name === REACT[id].name); return b ? Math.ceil(b.end - S().t) : 0; };
K.LEX.push(() => [['Reaktionen', [...PAIRS, ...TRIPLES].map(r => [r.name, `${r.el.map(i => ELEM[i].name).join(' + ')}. ${r.text || r.hint}`, !!k().got[r.id], { hue: ELEM[r.el[0]].hue }])], ['Kernzustände', STATES.map(s => [s.name, s.text, k().st.includes(s.i), { hue: s.hue }])]]);
K.ALL.kern = allKup;
