// Töne, live erzeugt (keine Dateien). Pentatonik, damit alles zusammenpasst
let ac = null, out = null, last = 0;
export const cfg = { on: 1 };
const SC = [0, 2, 4, 7, 9], hz = n => 220 * 2 ** ((SC[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
function ctx() {
  if (!cfg.on || document.hidden) return null;
  const AC = self.AudioContext || self.webkitAudioContext; if (!AC) return null;
  if (!ac) { ac = new AC(); out = ac.createDynamicsCompressor(); const v = ac.createGain(); v.gain.value = .35; out.connect(v); v.connect(ac.destination); }
  if (ac.state !== 'running') ac.resume().catch(() => {});
  return ac;
}
function note(f, at, len, vol, type = 'sine', to = 0) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02);
}
const run = (ns, step, len, vol, type) => ns.forEach((n, i) => note(hz(n), i * step, len, vol, type));
const S = {
  tap: x => { note(hz(5 + Math.round(x * 10)), 0, .13, .16, 'triangle'); note(90, 0, .07, .3, 'sine', 45); }, crit: () => { run([12, 15], .05, .25, .22, 'triangle'); note(70, 0, .16, .5, 'sine', 35); },
  buy: () => run([6, 8], .045, .14, .16, 'triangle'), mile: () => run([5, 7, 9, 12], .06, .3, .17, 'triangle'), orb: x => { note(hz(8 + Math.min(12, x)), 0, .4, .2); note(hz(10 + Math.min(12, x)), .06, .5, .16); },
  miss: () => note(hz(3), 0, .3, .1, 'sine', hz(0)), eks: () => { run([0, 2, 4, 5, 7, 9, 10, 12, 15], .05, .6, .14, 'sawtooth'); note(55, 0, 1.2, .5, 'sine', 110); },
  open: () => run([5, 9, 10, 14], .09, .8, .16), relic: x => run([7, 9, 12, 14, 17].slice(0, 2 + Math.min(3, x >> 1)), .08, .9, .15), goal: () => run([5, 8, 10], .09, .5, .18, 'triangle'),
  reset: () => { note(60, 0, 1.1, .5, 'sine', 420); note(120, 0, 1.1, .12, 'sawtooth', 900); [0, 5, 7, 9, 12].forEach(n => note(hz(n), 1, 2, .13)); }, law: () => run([2, 5, 9, 12], .07, .9, .16),
};
export function play(k, x = 0) { const n = performance.now(); if (k === 'tap' && n - last < 45) return; if (k === 'tap') last = n; if (ctx()) try { S[k](x); } catch { /* Ton ist nie wichtig genug für einen Fehler */ } }
