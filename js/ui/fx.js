// Effekte über der Oberfläche: Kaufimpuls, Reset-Sequenz, Freischaltung, Relikt-Enthüllung
import { $, esc } from './core.js';
import { relicSvg } from './art.js';
import { RARITIES } from '../data/relics.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const still = () => calm.matches;

const SHAPE = ['50%', '2px', '50% 0', '0 60% 0 60%'];
export function buyFx(rect, label, hue = null) { // Funken und Zahl am gedrückten Knopf, Farbe und Form je Kaufart
  if (still()) return;
  const box = $('#sparks'); if (box.children.length > 60) return;
  const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
  const add = (cls, txt, frames, ms) => { const e = document.createElement('i'); e.className = cls; e.textContent = txt; e.style.left = x + 'px'; e.style.top = y + 'px'; if (hue !== null && cls === 'sp') { e.style.background = `hsl(${hue + (Math.random() - .5) * 70} 95% 64%)`; e.style.borderRadius = SHAPE[Math.round(hue / 40) % 4]; } if (hue !== null && cls === 'pl') e.style.textShadow = `0 2px 6px #000,0 0 14px hsl(${hue} 95% 60%)`; box.append(e); e.animate(frames, { duration: ms, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => e.remove(); };
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + Math.random() * .6, sx = Math.cos(a) * rect.width * .5, sy = Math.sin(a) * rect.height * .5, f = 1.45 + Math.random() * .5; add('sp', '', [{ transform: `translate(${sx}px,${sy}px) scale(1)`, opacity: 1 }, { transform: `translate(${sx * f}px,${sy * f + 8}px) scale(0)`, opacity: 0 }], 420 + Math.random() * 200); }
  if (label) add('pl', label, [{ transform: 'translate(-50%,-60%) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-150%) scale(1.1)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-260%) scale(1)', opacity: 0 }], 850);
}

// ───────── Reset-Sequenzen: jede Wiedergeburt wechselt ab, jedes Prestige hat eigene Form und Farbe, der Aufstieg ist ein kleiner Film
let busy = false, turnNo = Math.floor(Math.random() * 8);
export const playing = () => busy, force = n => { turnNo = n; }; // force: Sequenz wählen, für Bildprüfungen
const TAU = Math.PI * 2, ease = u => u * u * (3 - 2 * u);
const star = (x, r, n, k, w) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r * k : r, a = i * Math.PI / n + w; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); };
const REB = [ // u: Sammeln 0 bis 1, v: Entladen 0 bis 1. Ursprung ist die Bildmitte, M halbe Diagonale
  { name: 'Regenbogenspirale', f(x, u, v, M, P) { P.forEach((p, i) => { const k = v ? .04 + v * v * 2 * p.s : p.r * (1 - ease(u)), a = p.a + u * 7 + v * 2.5; x.strokeStyle = `hsl(${i * 2.3 + u * 200} 95% 65%)`; x.globalAlpha = v ? 1 - v : Math.min(1, u * 2); x.lineWidth = p.w * 1.6; x.beginPath(); x.arc(0, 0, k * M, a, a + .16 + u * .22); x.stroke(); }); } },
  { name: 'Phönix', f(x, u, v, M, P) { P.forEach((p, i) => { const t = (u * 1.3 + p.s + v) % 1, w = (p.r - .7) * M * (.35 + t * .5) * (1 - u * .5) * (v ? 1 + v * 2 : 1), y = M * (.8 - t * 1.7 * (v ? 1.4 : 1)); x.fillStyle = `hsl(${8 + (1 - t) * 48} 100% ${48 + (1 - t) * 26}%)`; x.globalAlpha = (1 - t) * (v ? 1 - v : u); x.beginPath(); x.ellipse(w, y, p.w * 4 * (1 - t) + 2, p.w * 10 * (1 - t) + 3, 0, 0, TAU); x.fill(); }); for (const q of [-1, 1]) { x.globalAlpha = (v ? 1 - v : u * .8); x.strokeStyle = '#ffd36a'; x.lineWidth = 5; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, M * .1); x.quadraticCurveTo(q * M * (.2 + i * .05) * (u + v), -M * (.5 - i * .06) * (u + v), q * M * (.55 - i * .02) * (u + v), M * (-.3 + i * .09)); x.stroke(); } } } },
  { name: 'Kristallbruch', f(x, u, v, M, P) { P.slice(0, 90).forEach((p, i) => { const k = v ? v * v * 1.8 * p.s : p.r * (1 - ease(u)) * .8, s = 14 + p.w * 14; x.save(); x.translate(Math.cos(p.a) * k * M, Math.sin(p.a) * k * M); x.rotate(p.a + (v || u) * 5 * p.s); x.globalAlpha = v ? 1 - v : .25 + u * .7; x.fillStyle = `hsl(${175 + i % 6 * 22} 90% ${62 + i % 4 * 8}%)`; x.beginPath(); x.moveTo(0, -s); x.lineTo(s * .7, s * .5); x.lineTo(-s * .5, s * .7); x.fill(); x.restore(); }); } },
  { name: 'Wellenkreise', f(x, u, v, M) { for (let i = 0; i < 16; i++) { const q = v ? (v * 1.7 - i * .05) : (1 - u) * (1 - i / 18); if (q <= 0) continue; x.globalAlpha = v ? Math.max(0, 1 - v) : u; x.strokeStyle = `hsl(${i * 24 + 190} 90% 66%)`; x.lineWidth = 3 + i * .7; x.beginPath(); for (let k = 0; k <= 90; k++) { const a = k / 90 * TAU, d = q * M * (1 + Math.sin(a * (5 + i % 3) + i + u * 9) * .06); x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.stroke(); } } },
  { name: 'Lebensfaden', f(x, u, v, M) { for (let i = 0; i < 64; i++) { const y = (i / 63 - .5) * M * 1.7, a = i * .28 + u * 9 + v * 5, w = M * .2 * (v ? 1 + v * v * 5 : u), c1 = Math.cos(a) * w, c2 = -c1; x.globalAlpha = v ? 1 - v : u; x.strokeStyle = '#ffffff55'; x.lineWidth = 2; x.beginPath(); x.moveTo(c1, y); x.lineTo(c2, y); x.stroke(); for (const [c, h] of [[c1, 160], [c2, 320]]) { x.fillStyle = `hsl(${h + i * 1.5} 90% 65%)`; x.beginPath(); x.arc(c, y, 6 + Math.sin(a) * 3, 0, TAU); x.fill(); } } } },
  { name: 'Kosmische Blüte', f(x, u, v, M) { for (let l = 0; l < 4; l++) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + l * .35 + u * 1.2, q = M * (.12 + l * .1) * (v ? 1 + v * 3 : ease(u)); x.save(); x.rotate(a); x.globalAlpha = (v ? 1 - v : u) * .55; x.fillStyle = `hsl(${300 + l * 30 + i * 4} 90% ${58 + l * 7}%)`; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(q * .5, -q * .55, q * 1.3, -q * .4, q * 1.6, 0); x.bezierCurveTo(q * 1.3, q * .4, q * .5, q * .55, 0, 0); x.fill(); x.restore(); } } },
  { name: 'Gewitter', f(x, u, v, M, P) { x.lineJoin = 'round'; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .3, n = 9, R = M * (v ? 1.1 : .95); x.globalAlpha = (Math.random() < .55 ? 1 : .25) * (v ? 1 - v : u); for (const [c, w] of [['#7a5cff', 9], ['#dff3ff', 2.5]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let k = 0; k <= n; k++) { const d = R * (v ? k / n * (.3 + v) : 1 - k / n * u), z = (Math.random() - .5) * M * .07; x.lineTo(Math.cos(a) * d - Math.sin(a) * z, Math.sin(a) * d + Math.cos(a) * z); } x.stroke(); } } } },
  { name: 'Sternentunnel', f(x, u, v, M, P) { P.forEach((p, i) => { const z = (p.r + (u * u + v * 1.6) * 2.2) % 1.25, k = z * z * 1.1, l = .02 + (u + v) * .16 * z; x.globalAlpha = Math.min(1, z * 1.5) * (v ? 1 - v : 1); x.strokeStyle = `hsl(${(p.a * 57 + 180) % 360} 95% 74%)`; x.lineWidth = p.w * z * 1.8; const c = Math.cos(p.a), s = Math.sin(p.a); x.beginPath(); x.moveTo(c * k * M, s * k * M); x.lineTo(c * (k + l) * M, s * (k + l) * M); x.stroke(); }); } },
];
function mandala(n) { // Prestige n: Ecken, Farbe und Zahl der Ebenen hängen von der Stufe ab
  const sides = 3 + n % 7, hue = n * 47 % 360, lay = Math.min(16, 5 + n);
  return (x, u, v, M, P) => {
    for (let l = 0; l < lay; l++) { const q = l / lay, R = M * (.08 + q * .8) * (v ? 1 + v * v * 3 : 1.6 - ease(u) * .6), w = (l % 2 ? -1 : 1) * (u * 2.2 + v * 2 + l * .2); x.globalAlpha = (v ? 1 - v : ease(u)) * (.85 - q * .4); x.strokeStyle = `hsl(${hue + l * 14} 95% ${70 - q * 14}%)`; x.lineWidth = 4 + (1 - q) * 6; star(x, R, sides + l % 3, .45 + q * .45, w); x.stroke(); }
    P.slice(0, 60 + n * 14).forEach((p, i) => { const k = v ? .05 + v * v * 2.2 * p.s : p.r * (1 - u ** 3), a = p.a + u * 1.5; x.globalAlpha = v ? 1 - v : u; x.fillStyle = `hsl(${hue + i % 80} 95% 76%)`; x.beginPath(); x.arc(Math.cos(a) * k * M, Math.sin(a) * k * M, p.w * 1.7, 0, TAU); x.fill(); });
  };
}
const portal = n => (x, u, v, M, P) => { // Weltenreise: Ringe öffnen sich, dahinter liegt die neue Welt
  const h = n * 67 % 360, k = v ? 1 + v * v * 6 : ease(u); for (let i = 0; i < 9; i++) { x.globalAlpha = (v ? 1 - v : u) * .9; x.strokeStyle = `hsl(${h + i * 13} 95% ${72 - i * 4}%)`; x.lineWidth = 9 - i * .7; x.beginPath(); for (let a = 0; a <= 60; a++) { const w = a / 60 * TAU, q = M * (.1 + i * .045) * k * (1 + Math.sin(w * (3 + i % 4) + u * 8 * (i % 2 ? 1 : -1)) * .07); x.lineTo(Math.cos(w) * q, Math.sin(w) * q * 1.15); } x.stroke(); }
  P.slice(0, 120).forEach((p, i) => { const q = (v ? p.r * v * 1.6 : p.r * (1 - u * .8)) * M, w = p.a + u * 5; x.globalAlpha = v ? 1 - v : u; x.fillStyle = `hsl(${h + i} 90% 76%)`; x.beginPath(); x.arc(Math.cos(w) * q, Math.sin(w) * q, p.w * 1.6, 0, TAU); x.fill(); });
};
function film(x, s, M, P, hues) { // s: Sekunden seit Beginn. Sterne ziehen sich zusammen, der Raum faltet sich, Stille, dann ein neues Universum
  const a = Math.min(1, s / 2.2), fold = Math.min(1, Math.max(0, (s - 1.8) / 1.7)), bang = Math.max(0, s - 4.1);
  if (!bang) {
    P.forEach((p, i) => { const k = p.r * (1 - ease(a) * .6) * (1 - ease(fold)), w = p.a + fold * fold * 5; x.globalAlpha = Math.min(1, s) * (1 - fold * .3); x.fillStyle = `hsl(${hues[0] + i % 60} 80% 82%)`; x.beginPath(); x.arc(Math.cos(w) * k * M, Math.sin(w) * k * M, p.w * (1 + a), 0, TAU); x.fill(); });
    x.globalAlpha = .5 * Math.min(1, s) * (1 - fold); x.strokeStyle = `hsl(${hues[0]} 80% 70%)`; x.lineWidth = 1.5; for (let i = -9; i <= 9; i++) for (const d of [0, 1]) { x.beginPath(); for (let k = -20; k <= 20; k++) { const q = i / 9 * M, z = k / 20 * M, f = 1 / (1 + a * 5 * Math.exp(-(q * q + z * z) / (M * M * .09))) * (1 - ease(fold) * .97); d ? x.lineTo(q * f, z * f) : x.lineTo(z * f, q * f); } x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, M * .13 * ease(a) * (1 - ease(fold) * .8), 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.globalAlpha = a; x.stroke(); return;
  }
  const v = Math.min(1, bang / 3.2);
  for (let i = 0; i < 12; i++) { x.globalAlpha = Math.max(0, .9 - v * 1.2); x.strokeStyle = `hsl(${i * 30} 95% 66%)`; x.lineWidth = 16 * (1 - v) + 2; x.beginPath(); x.arc(0, 0, M * (v * 1.7) * (1 - i * .035), 0, TAU); x.stroke(); }
  P.forEach((p, i) => { const arm = i % 3 * 2.094, q = p.r * ease(Math.min(1, v * 1.6)) * .62, w = arm + q * 7 + bang * .5 + (p.s - 1) * .55; x.globalAlpha = Math.min(1, bang * 2) * (1 - Math.max(0, v - .8) * 5); x.fillStyle = `hsl(${hues[1] + q * 130 + i % 20} 90% ${84 - q * 30}%)`; x.beginPath(); x.arc(Math.cos(w) * q * M, Math.sin(w) * q * M * .62, p.w * 1.8, 0, TAU); x.fill(); });
}
export function sequence(kind, colors, action, text, n = 0) { // action läuft im hellsten Moment
  if (still() || document.hidden) { action(); return; }
  if (busy) return; busy = true;
  const asc = kind === 'ascend', ms = asc ? 7600 : kind === 'prestige' ? 2600 + Math.min(1400, n * 120) : kind === 'portal' ? 1500 : 1900, mid = asc ? 4100 : ms * .55, box = $('#fx'); box.hidden = false; box.className = 'seq ' + kind; box.innerHTML = `<canvas></canvas><div class="white"></div><div class="say"></div>${asc ? '<button class="btn skip">Überspringen</button>' : ''}`;
  const cv = box.firstChild, x = cv.getContext('2d'), d = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight, M = Math.hypot(W, H) / 2; cv.width = W * d; cv.height = H * d; x.lineCap = 'round';
  const P = Array.from({ length: asc ? 420 : 200 }, () => ({ a: Math.random() * TAU, r: .15 + Math.random() * 1.1, w: .7 + Math.random() * 2.4, s: .5 + Math.random() })), f = kind === 'portal' ? portal(n) : kind === 'rebirth' ? REB[turnNo++ % 8].f : mandala(n), white = box.querySelector('.white'), hues = [200 + n * 40, 30 + n * 70];
  let did = false, t0 = performance.now(); const go = () => { if (did) return; did = true; action(); const s = box.querySelector('.say'), [h, p] = text(); s.innerHTML = `<b>${esc(h)}</b><span>${esc(p)}</span>`; s.classList.add('go'); };
  const end = () => { go(); box.hidden = true; box.innerHTML = ''; busy = false; clearTimeout(t1); clearTimeout(t2); }, t1 = setTimeout(go, mid), t2 = setTimeout(end, ms + 700);
  const sk = box.querySelector('.skip'); if (sk) sk.onclick = end;
  (function loop(now) {
    if (box.hidden || !cv.isConnected) return;
    const e = Math.max(0, now - t0), u = Math.min(1, e / mid), v = Math.min(1, Math.max(0, (e - mid) / (ms - mid)));
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); x.translate(W / 2, H / 2); x.globalCompositeOperation = asc && e < mid ? 'source-over' : 'lighter';
    if (asc) film(x, e / 1000, M, P, hues); else f(x, u, v, M, P);
    white.style.opacity = asc ? (e > mid - 90 ? Math.max(0, 1 - (e - mid) / 900) : 0) : v ? Math.max(0, 1 - v * 2.6) : u ** 7; box.style.setProperty('--dim', asc ? (e < mid ? Math.min(.96, u * 2) : Math.max(0, .96 - v)) : v ? Math.max(0, .88 - v * .88) : u * .88);
    if (e < ms + 700) requestAnimationFrame(loop);
  })(t0);
}

const queue = []; let showing = false;
function next() {
  const j = queue.shift(); if (!j) { showing = false; return; } showing = true;
  const e = document.createElement('div'); e.className = 'stagecard ' + j.cls; e.style.cssText = j.style; e.innerHTML = j.html; document.body.append(e);
  let done = false; const off = () => { if (done) return; done = true; e.classList.add('out'); setTimeout(() => { e.remove(); next(); }, still() ? 0 : 260); }; e.onclick = off; setTimeout(off, j.ms);
}
const push = j => { if (queue.length > 3) queue.shift(); queue.push(j); if (!showing) next(); };
export const unlockCard = d => push({ cls: 'unl', ms: 2300, style: `--h:${d.hue}`, html: `<div class="tile big"><i>${d.id}</i><b>${d.sym}</b></div><div><small>Neuer Bereich</small><strong>${esc(d.name)}</strong><span>${esc(d.text)}</span></div>` });
export const relicCard = r => push({ cls: 'rel', ms: 2600, style: `--c:${RARITIES[r.r].color}`, html: `<div class="rays"></div>${relicSvg(r)}<strong>${esc(r.name)}</strong><span>${RARITIES[r.r].name}</span>` });
export const shake = (px = 6) => { if (!still()) document.querySelector('#core')?.animate([0, 1, -1, .7, -.6, .3, 0].map((k, i) => ({ transform: `translate(${k * px}px,${(i % 2 ? -k : k) * px * .6}px)` })), { duration: 340 }); };
