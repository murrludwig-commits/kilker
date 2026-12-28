// Töne, live erzeugt (keine Dateien). Pentatonik, damit alles zusammenpasst
let ac = null, out = null, last = 0;
export const cfg = { on: 1, mus: 1, stage: 0 };
const SC = [0, 2, 4, 7, 9], hz = n => 220 * 2 ** ((SC[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
function ctx() {
  if (!cfg.on && !cfg.mus || document.hidden) return null;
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
// Schnelles Klicken spielt eine Melodie, jede Kernstufe hat eigenen Klang und eigene Tonfolge
const WAVE = ['triangle', 'sine', 'square', 'triangle'], MEL = [[5, 7, 9, 10, 9, 7, 5, 7, 8, 10, 12, 10, 8, 7, 5, 3], [5, 5, 8, 8, 10, 10, 8, 5, 6, 6, 9, 9, 11, 11, 9, 6], [10, 8, 7, 5, 7, 8, 10, 12, 13, 12, 10, 8, 10, 8, 7, 5], [5, 9, 7, 10, 8, 12, 10, 13, 12, 9, 10, 7, 8, 5, 6, 3]]; let step = 0, beat = 0;
const S = {
  tap: x => { const n = performance.now(); step = n - beat < 420 ? step + 1 : 0; beat = n; note(hz(MEL[cfg.stage % 4][step % 16] + Math.floor(cfg.stage / 4) + (x > .7 ? 5 : 0)), 0, .16, .16, WAVE[cfg.stage % 4]); note(90, 0, .07, .3, 'sine', 45); }, crit: () => { run([12, 15], .05, .25, .22, 'triangle'); note(70, 0, .16, .5, 'sine', 35); },
  buy: () => run([6, 8], .045, .14, .16, 'triangle'), mile: () => run([5, 7, 9, 12], .06, .3, .17, 'triangle'), orb: x => { note(hz(8 + Math.min(12, x)), 0, .4, .2); note(hz(10 + Math.min(12, x)), .06, .5, .16); },
  miss: () => note(hz(3), 0, .3, .1, 'sine', hz(0)), eks: () => { run([0, 2, 4, 5, 7, 9, 10, 12, 15], .05, .6, .14, 'sawtooth'); note(55, 0, 1.2, .5, 'sine', 110); },
  open: () => run([5, 9, 10, 14], .09, .8, .16), relic: x => run([7, 9, 12, 14, 17].slice(0, 2 + Math.min(3, x >> 1)), .08, .9, .15), goal: () => run([5, 8, 10], .09, .5, .18, 'triangle'),
  reset: (k = 0) => { note(60, 0, 1.1, .5, 'sine', 420); note(120, 0, 1.1, .12, 'sawtooth', 900); [0, 5, 7, 9, 12].forEach(n => note(hz(n + k % 5), 1, 2, .13)); },
  prestige: (n = 1) => { note(45, 0, 1.6, .55, 'sine', 300); run([0, 2, 4, 5, 7, 9, 10, 12, 14].map(q => q + n % 5), .14, .7, .13, 'triangle'); [0, 5, 9, 12, 14].forEach(q => note(hz(q + n % 5), 1.5, 2.6, .13)); },
  ascend: () => { note(40, 0, 4, .5, 'sine', 160); run([12, 10, 9, 7, 5, 4, 2, 0], .42, 1.1, .1); note(50, 4.1, 2.6, .6, 'sine', 30); [0, 5, 7, 10, 12, 15, 17].forEach((q, i) => note(hz(q), 4.1 + i * .16, 3.4, .13)); },
  react: x => { run([x % 5 + 3, x % 5 + 7, x % 5 + 10], .05, .7, .16, 'triangle'); note(80 + x * 14, 0, .5, .35, 'sine', 200 + x * 30); }, over: n => { note(50, 0, 1.6, .6, 'sawtooth', 200 + n * 90); run([12, 10, 7, 5, 3], .09, .5, .14, 'square'); note(38, .5, 1.4, .6, 'sine', 24); }, aion: () => { [0, 4, 9].forEach((q, i) => note(hz(q) / 2, i * .12, 1.6, .13)); }, portal: () => { note(120, 0, 1.3, .3, 'sine', 900); run([0, 4, 7, 11, 14], .11, 1, .1); }, boss: () => { [0, .22, .44].forEach(t => note(70, t, .2, .5, 'square', 45)); }, win: () => run([5, 7, 9, 10, 12, 15], .08, .5, .18, 'triangle'), lose: () => run([7, 5, 3, 0], .16, .5, .14, 'triangle'), charge: x => note(110 + x * 300, 0, .3, .3, 'sawtooth', 60), coin: () => run([12, 16], .06, .2, .14, 'square'), rock: () => note(140, 0, .1, .3, 'square', 60), pet: () => run([10, 12, 10, 13], .07, .18, .12),
};
export function play(k, x = 0) { const n = performance.now(); if (k === 'tap' && n - last < 45) return; if (k === 'tap') last = n; if (cfg.on && ctx()) try { S[k](x); } catch { /* Ton ist nie wichtig genug für einen Fehler */ } }

// Musik: ruhige, live erzeugte Akkorde. Je weiter der Kern, desto voller der Klang
let next = 0, bar = 0; const CH = [[0, 5, 9], [2, 7, 10], [-1, 4, 8], [1, 5, 10]];
function pad(f, at, len, vol, type) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; o.detune.value = Math.random() * 10 - 5; l.type = 'lowpass'; l.frequency.value = 500 + cfg.stage * 70; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .4); g.gain.linearRampToValueAtTime(0, t + len); o.connect(l); l.connect(g); g.connect(out); o.start(t); o.stop(t + len + .1); }
setInterval(() => {
  if (!cfg.mus || !ac || document.hidden || ac.state !== 'running' || ac.currentTime < next) return;
  const c = CH[bar++ % 4], len = 9; next = ac.currentTime + len * .72;
  c.forEach((n, i) => pad(hz(n) / 2, i * .3, len, .07, i % 2 ? 'sine' : 'triangle')); pad(hz(c[0]) / 4, 0, len, .12, 'sine');
  for (let i = 0; i < 2 + cfg.stage / 3; i++) note(hz(c[i % 3] + 10), 1 + Math.random() * 6, 1.8, .025 + Math.random() * .02);
}, 400);
addEventListener('pointerdown', () => { if (cfg.mus) ctx(); }, { passive: true });
