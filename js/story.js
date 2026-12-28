// Geschichte ohne DOM: Meldungen, Entscheidungen, Gesinnung, finaler Kampf, Enden
import * as G from './engine.js';
import * as K from './extras.js';
import * as M from './multi.js';
import { apply } from './data/effects.js';
import { LINES, petLine, recall, ADVICE, PHASES, ENDS, LASTQ } from './data/story.js';
const S = () => G.S, st = () => G.S.st;
export const line = id => { const l = LINES.find(x => x[0] === id); return l && { id, kind: l[2], text: id === 'haustier' ? petLine(S()) : l[3], opts: l[4] }; };
export const advice = () => ADVICE.find(a => a[0](S()))[1];
let rc = 0; export const memory = () => { const r = recall(S()); return r[rc++ % r.length]; };
export const stage = () => (st().wins ? 6 : S().u < 3 ? 0 : Math.min(5, 1 + Math.max(0, S().asc - 6) + (S().u >= 4 ? 1 : 0))); // Verwandlung: 0 Hologramm bis 5 Wesen, 6 verschwunden
export const mood = () => (st().karma >= 3 ? 'gut' : st().karma <= -3 ? 'boese' : 'neutral');
export function check() { // neue Meldungen einreihen, höchstens eine je Aufruf
  for (const [id, cond, kind] of LINES) if (!st().seen[id] && !st().q.includes(id)) { let ok = false; try { ok = cond(S()); } catch { /* Bedingung noch nicht prüfbar */ } if (ok) { st().q.push(id); G.emit('story', { id, kind }); return id; } }
  return null;
}
export const next = () => (st().q.length ? line(st().q[0]) : null);
export function answer(id, k = -1) { // Meldung gelesen, k = gewählte Antwort
  const l = line(id); if (!l) return null; st().q = st().q.filter(x => x !== id); st().seen[id] = 1; let reply = null;
  if (l.opts && k >= 0) { const o = l.opts[k]; st().dec[id] = k; st().karma += o[1]; reply = o[2]; } st().log.push([id, k, Math.round(S().t)]); if (st().log.length > 60) st().log.shift();
  if (id === 'brief') { st().letter = 1; G.dirty(); } return reply;
}
// Finaler Kampf: unabhängig von der Spielstärke, es zählen Elemente, Tempo und Aufmerksamkeit
export let fin = null;
export const finOpen = () => S().u >= 4 || st().wins > 0;
const HP = [70, 85, 100, 115, 90];
export function finStart() { if (!finOpen() || fin) return false; st().tries++; fin = { p: 0, hp: HP[0], max: HP[0], life: 5, cd: Array(8).fill(0), t: 0, atk: null, next: 5, over: 0, combo: 0, msg: PHASES[0][3] }; return true; }
export const finQuit = () => { fin = null; };
const hurt = n => {
  fin.hp -= n; if (fin.hp > 0) return; if (fin.p < 4) { fin.p++; fin.hp = fin.max = HP[fin.p]; fin.cd.fill(0); fin.atk = null; fin.next = 4; fin.msg = PHASES[fin.p][3]; G.emit('phase', fin.p); return; }
  st().wins++; st().pend = 1; fin = null; G.dirty(); G.emit('finwin');
};
export function finHit() { if (!fin) return 0; const c = Math.random() < .12, n = c ? 3 : 1; hurt(n); return n; }
export function finElem(i) { // Schwäche trifft hart, Schutz heilt ihn
  if (!fin || fin.cd[i] > fin.t) return null; const [, weak, res] = PHASES[fin.p]; fin.cd[i] = fin.t + 2.6; if (res.includes(i)) { fin.hp = Math.min(fin.max, fin.hp + 6); fin.combo = 0; return 'heal'; }
  if (weak.includes(i)) { fin.combo = Math.min(5, fin.combo + 1); hurt(7 + fin.combo); return 'weak'; } fin.combo = 0; hurt(2); return 'hit';
}
export function finBlock() { if (!fin?.atk) return false; if (--fin.atk.n > 0) return true; fin.atk = null; fin.next = 5 + Math.random() * 3; hurt(8); return true; } // abgewehrter Angriff trifft ihn selbst
export function finTick(dt) {
  if (!fin) return; fin.t += dt; if (fin.atk) { if ((fin.atk.t -= dt) <= 0) { fin.atk = null; fin.next = 5 + Math.random() * 3 - fin.p * .4; fin.life--; fin.hp = Math.min(fin.max, fin.hp + 8); G.emit('finhurt'); if (fin.life <= 0) { fin = null; G.emit('finlose'); } } }
  else if ((fin.next -= dt) <= 0) { fin.atk = { n: 3 + (fin.p > 2), t: 4.2 - fin.p * .3, max: 4.2 - fin.p * .3 }; G.emit('finatk', fin.atk); }
}
// Enden: die letzte Antwort neigt die Waage, entschieden haben die Taten davor
export const preview = k => { const x = st().karma + LASTQ[k][1]; return x >= 3 ? 'gut' : x <= -3 ? 'boese' : 'neutral'; };
export function finish(k) { if (!st().pend) return null; const e = preview(k), neu = !st().ends[e]; st().pend = 0; st().ends[e] = (st().ends[e] || 0) + 1; st().world = e; if (neu) K.addCoins(50); M.openOrigin(); G.dirty(); G.recalc(); G.emit('ending', { e, neu }); return { e, neu }; }
export const setWorld = e => { if (e && !st().ends[e]) return false; st().world = e; G.dirty(); return true; };
export function rewind() { if (!st().wins) return false; for (const [id, , , , o] of LINES) if (o && st().seen[id]) { delete st().seen[id]; delete st().dec[id]; st().q.push(id); } st().karma = 0; return true; } // Zeitlinie: nur die Entscheidungen beginnen neu, der Spielstand bleibt
G.X.stat.push(add => { const s = st(); add('Enden', b => { for (const e in s.ends) apply(b, ENDS[e].fx, 1); if (s.letter) apply(b, 'all*1000000 res*10 luck*2', 1); if (s.world) apply(b, { gut: 'rbn*2', neutral: 'res*1.5', boese: 'click*10' }[s.world], 1); }); });
export { PHASES, ENDS, LASTQ };
K.LEX.push(() => [['Enden', Object.values(ENDS).map(e => [e.name, e.text[3], !!st().ends[Object.keys(ENDS).find(k => ENDS[k] === e)], { hue: e.hue }])]]);
