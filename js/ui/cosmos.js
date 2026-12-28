// Zwei Zeichenflächen: Hintergrund (Nebel, Sterne) und Kern (12 Entwicklungsstufen von Funke bis Multiversum)
import * as GLV from './gl.js';
const TAU = Math.PI * 2, rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let q = 2, pal = null, bg, bx, cv, cx, W = 0, H = 0, CW = 0, CH = 0, dprB = 1, dprC = 1, neb = null, stars = [], parts = [], floats = [], waves = [], pulse = 0, stage = 0, shoot = null, coreCol = '#ffcf5c', coreCol2 = '#ff6b6b';
export const STAGES = ['Urfunke', 'Teilchenwolke', 'Atom', 'Molekül', 'Kristall', 'Weltmaschine', 'Planet', 'Stern', 'Galaxie', 'Schwarzes Loch', 'Universum', 'Multiversum'];
export const dev = { force: null }; // nur für Bildprüfungen
export const stageOf = n => dev.force ?? n;

const glow = new Map();
function sprite(c) { // vorgerechneter Leuchtpunkt
  let s = glow.get(c);
  if (!s) {
    s = document.createElement('canvas'); s.width = s.height = 64;
    const x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(.18, c); g.addColorStop(1, 'transparent');
    x.fillStyle = g; x.globalAlpha = .95; x.fillRect(0, 0, 64, 64);
    if (glow.size > 80) glow.clear();
    glow.set(c, s);
  }
  return s;
}
const dot = (x, X, Y, r, c, a = 1) => { x.globalAlpha = a; x.globalCompositeOperation = 'lighter'; x.drawImage(sprite(c), X - r, Y - r, r * 2, r * 2); x.globalCompositeOperation = 'source-over'; };

const seeded = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const R1 = seeded(4242);
let massNow = 0; const mass = () => massNow; // Summe aller Urenergie-Anlagen, gestaucht
const cloud = Array.from({ length: 70 }, () => ({ a: R1() * TAU, r: .2 + R1() * .75, s: .3 + R1() * .9, k: R1(), z: R1() * TAU }));
const gal = Array.from({ length: 620 }, (_, i) => { const r = R1() ** .7, arm = i % 3; return { r, a: arm * TAU / 3 + r * 4.6 + (R1() - .5) * (.9 - r * .5), y: (R1() - .5) * .06, s: .012 + R1() * .035, k: R1() }; });
const web = Array.from({ length: 64 }, () => { const u = R1() * 2 - 1, t = R1() * TAU, s = Math.sqrt(1 - u * u); return [s * Math.cos(t), u, s * Math.sin(t)]; });
const links = web.flatMap((a, i) => web.map((b, j) => [i, j, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])]).filter(l => l[1] > i && l[2] < .55));
const bubbles = Array.from({ length: 11 }, (_, i) => ({ a: i / 11 * TAU, r: .55 + (i % 3) * .14, s: .13 + (i * 7 % 5) * .03, h: i * 33 }));
const craters = Array.from({ length: 9 }, () => [R1() * 2 - 1, R1() * 1.6 - .8, .06 + R1() * .13]);

const ball = (x, r, stops, ox = -.35, oy = -.4) => { const g = x.createRadialGradient(ox * r, oy * r, r * .05, 0, 0, r); stops.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); };
const ringP = (x, rx, ry, rot, w, c, a0 = 0, a1 = TAU) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.ellipse(0, 0, rx, ry, rot, a0, a1); x.stroke(); };
const DRAW = [
  (x, R, t) => { // Urfunke
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * .25, l = R * (.45 + .2 * Math.sin(t * 2.3 + i * 1.7)); x.globalAlpha = .55; x.strokeStyle = i % 2 ? coreCol : coreCol2; x.lineWidth = R * .018; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(Math.cos(a + .35) * l * .6, Math.sin(a + .35) * l * .6, Math.cos(a) * l, Math.sin(a) * l); x.stroke(); }
    dot(x, 0, 0, R * (.62 + .04 * Math.sin(t * 3)), coreCol); dot(x, 0, 0, R * .3, '#ffffff');
  },
  (x, R, t) => { const m = mass(), n = Math.min(70, 16 + m * 1.1), W = .62 + Math.min(.42, m * .008); for (let i = 0; i < n; i++) { const p = cloud[i], a = p.a + t * p.s * (.4 + m * .008), r = p.r * R * (W + .1 * Math.sin(t + p.z)); // wächst und wirbelt mit jeder Anlage
    dot(x, Math.cos(a) * r, Math.sin(a) * r * .8, R * (.05 + p.k * .09), p.k > .5 ? coreCol : coreCol2, .9); } dot(x, 0, 0, R * .42, coreCol, .9); },
  (x, R, t) => { // Atom
    for (let i = 0; i < 3; i++) { const rot = i * Math.PI / 3 + t * .08; x.globalAlpha = .6; ringP(x, R * .88, R * .32, rot, R * .014, coreCol); const a = t * (1.5 + i * .3) + i * 2, px = Math.cos(a) * R * .88, py = Math.sin(a) * R * .32; for (let j = 0; j < 16; j++) { const b = a - j * .055, X = Math.cos(b) * R * .88, Y = Math.sin(b) * R * .32; dot(x, X * Math.cos(rot) - Y * Math.sin(rot), X * Math.sin(rot) + Y * Math.cos(rot), R * (.13 - j * .006), '#9fe8ff', 1 - j / 16); } }
    for (let i = 0; i < 12; i++) { const a = i * 2.4 + t * .2, r = R * .15 * Math.sqrt(i) / 1.9; x.save(); x.translate(Math.cos(a) * r, Math.sin(a) * r); x.globalAlpha = 1; ball(x, R * .105, [[0, '#fff'], [.35, i % 2 ? coreCol : coreCol2], [1, i % 2 ? '#7a4a10' : '#6b1a2c']]); x.restore(); }
  },
  (x, R, t) => { // Molekül
    const pts = Array.from({ length: 6 }, (_, i) => [Math.cos(i * TAU / 6 + t * .15) * R * .48, Math.sin(i * TAU / 6 + t * .15) * R * .48]), out = pts.map(([a, b]) => [a * 1.72, b * 1.72]);
    x.globalAlpha = .8; x.strokeStyle = '#cfe9e4'; x.lineWidth = R * .05; x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.closePath(); x.stroke(); x.lineWidth = R * .03; pts.forEach((p, i) => { x.beginPath(); x.moveTo(...p); x.lineTo(...out[i]); x.stroke(); });
    x.globalAlpha = 1; pts.forEach((p, i) => { x.save(); x.translate(...p); ball(x, R * .17, [[0, '#fff'], [.4, i % 2 ? '#4cc9b0' : coreCol], [1, '#12343a']]); x.restore(); }); out.forEach(p => { x.save(); x.translate(...p); ball(x, R * .1, [[0, '#fff'], [.5, coreCol2], [1, '#5a1626']]); x.restore(); });
  },
  (x, R, t) => { // Kristall
    dot(x, 0, 0, R * .95, coreCol, .5); const n = 7, s = Math.sin(t * .5) * .12;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + s, b = (i + 1) / n * TAU + s, p = (k, r) => [Math.cos(k) * r * R * .8, Math.sin(k) * r * R]; const sh = .5 + .5 * Math.sin(a * 2 + t); x.globalAlpha = .92; x.fillStyle = `hsl(${175 + sh * 30} 60% ${28 + sh * 34}%)`; x.beginPath(); x.moveTo(0, -R * .12); x.lineTo(...p(a, .78)); x.lineTo(...p(b, .78)); x.closePath(); x.fill(); x.fillStyle = `hsl(${185 + sh * 40} 70% ${48 + sh * 35}%)`; x.beginPath(); x.moveTo(0, -R * .12); x.lineTo(...p(a, .42)); x.lineTo(...p(b, .42)); x.closePath(); x.fill(); }
    dot(x, -R * .15, -R * .3, R * .22, '#ffffff', .9);
  },
  (x, R, t) => { // Weltmaschine
    const gear = (r, n, rot, c, h) => { x.save(); x.rotate(rot); x.fillStyle = c; x.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, w = TAU / n; x.lineTo(Math.cos(a) * r * .86, Math.sin(a) * r * .86); x.lineTo(Math.cos(a + w * .2) * r, Math.sin(a + w * .2) * r); x.lineTo(Math.cos(a + w * .5) * r, Math.sin(a + w * .5) * r); x.lineTo(Math.cos(a + w * .7) * r * .86, Math.sin(a + w * .7) * r * .86); } x.closePath(); x.arc(0, 0, h, 0, TAU, true); x.fill(); x.restore(); };
    x.globalAlpha = 1; gear(R * .95, 22, t * .15, '#35626a', R * .72); gear(R * .74, 16, -t * .28, '#c08a3e', R * .52); gear(R * .54, 11, t * .5, '#7fb0ad', R * .33); dot(x, 0, 0, R * .5, coreCol);
  },
  (x, R, t) => { // Planet mit Ring und Mond
    const r = R * .6, ma = t * .5, mx = Math.cos(ma) * R * .95, my = Math.sin(ma) * R * .28, moon = () => { x.save(); x.translate(mx, my); ball(x, R * .1, [[0, '#fff'], [.5, '#b9c4c2'], [1, '#2a3a3c']]); x.restore(); };
    x.globalAlpha = .5; ringP(x, R, R * .24, -.3, R * .09, '#e8c98a', Math.PI, TAU); x.globalAlpha = 1; if (my < 0) moon();
    ball(x, r, [[0, '#d8fff0'], [.3, '#4fb89a'], [.75, '#1a6170'], [1, '#08222b']]);
    x.save(); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.clip(); x.globalAlpha = .35; for (const [a, b, s] of craters) { const X = ((a + t * .06 + 1.4) % 2.8 - 1.4) * r; x.fillStyle = '#d9b26a'; x.beginPath(); x.ellipse(X, b * r, s * r * 2.6, s * r * 1.2, .2, 0, TAU); x.fill(); } x.restore();
    x.globalAlpha = .85; ringP(x, R, R * .24, -.3, R * .09, '#e8c98a', 0, Math.PI); x.globalAlpha = 1; if (my >= 0) moon();
  },
  (x, R, t) => { // Stern
    dot(x, 0, 0, R * 1.25, '#ff9a2e', .55); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * .07, l = R * (.78 + .14 * Math.sin(t * 1.6 + i * 2.1)); x.globalAlpha = .35; x.fillStyle = '#ffc24a'; x.beginPath(); x.moveTo(Math.cos(a - .16) * R * .55, Math.sin(a - .16) * R * .55); x.lineTo(Math.cos(a) * l, Math.sin(a) * l); x.lineTo(Math.cos(a + .16) * R * .55, Math.sin(a + .16) * R * .55); x.fill(); }
    x.globalAlpha = 1; ball(x, R * .62, [[0, '#fffbe6'], [.45, '#ffdc6b'], [.85, '#ff9a2e'], [1, '#e8501e']], -.1, -.1); x.globalAlpha = .25; for (let i = 0; i < 7; i++) { const a = i * 1.7 + t * .12, r = R * .4 * ((i * .37) % 1); dot(x, Math.cos(a) * r, Math.sin(a) * r, R * .16, '#ff7a1e', .5); }
  },
  (x, R, t) => { // Galaxie
    x.save(); x.rotate(-.35); x.scale(1, .52); dot(x, 0, 0, R * .55, '#fff0c4', .9); const step = q < 2 ? 2 : 1;
    for (let i = 0; i < gal.length; i += step) { const p = gal[i], a = p.a - t * (.12 + .1 * (1 - p.r)), r = p.r * R * 1.05; dot(x, Math.cos(a) * r, Math.sin(a) * r, p.s * R * 1.25, p.k > .82 ? '#ff9ec4' : p.k > .4 ? '#a9d4ff' : '#ffe2a0', .85 - p.r * .4); } x.restore(); dot(x, 0, 0, R * .22, '#ffffff');
  },
  (x, R, t) => { // Schwarzes Loch
    const disc = (a0, a1) => { for (let i = 0; i < 16; i++) { const k = i / 16; x.globalAlpha = .75 - k * .5; ringP(x, R * (.52 + k * .5), R * (.13 + k * .13), -.18, R * .036, k < .25 ? '#fff2cc' : k < .6 ? '#ffb347' : '#e8502e', a0, a1); } };
    dot(x, 0, 0, R * .95, '#ff7a3a', .35); disc(Math.PI, TAU); x.globalAlpha = 1; x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, R * .42, 0, TAU); x.fill(); x.globalAlpha = .95; ringP(x, R * .45, R * .45, 0, R * .035, '#ffe0a0'); disc(0, Math.PI);
    for (let i = 0; i < 12; i++) { const k = (t * .13 + i / 12) % 1, a = i * 2.2 + k * 7, r = R * (1.05 - k * .62); dot(x, Math.cos(a) * r, Math.sin(a) * r * .32, R * .05, '#ffd89a', 1 - k); }
  },
  (x, R, t) => { // Universum als kosmisches Netz
    const c = Math.cos(t * .12), s = Math.sin(t * .12), P = web.map(([a, b, d]) => [(a * c - d * s) * R * .92, b * R * .92, a * s + d * c]);
    dot(x, 0, 0, R * 1.1, coreCol2, .28); x.lineWidth = R * .008; x.strokeStyle = coreCol; for (const [i, j] of links) { x.globalAlpha = .12 + .3 * (P[i][2] + 1) / 2; x.beginPath(); x.moveTo(P[i][0], P[i][1]); x.lineTo(P[j][0], P[j][1]); x.stroke(); }
    P.forEach((p, i) => dot(x, p[0], p[1], R * (.04 + .045 * (p[2] + 1)), i % 4 ? coreCol : '#a9d4ff', .4 + .3 * (p[2] + 1))); x.globalAlpha = .5; ringP(x, R * .97, R * .97, 0, R * .01, coreCol);
  },
  (x, R, t) => { // Multiversum aus Blasen
    dot(x, 0, 0, R * .7, coreCol, .6); [...bubbles, { a: 0, r: 0, s: .34, h: 45 }].forEach((b, i) => { const a = b.a + t * .1 * (i % 2 ? 1 : -1), r = b.r * R; x.save(); x.translate(Math.cos(a) * r, Math.sin(a) * r); const s = b.s * R * (1 + .06 * Math.sin(t * 1.3 + i)); x.globalAlpha = .85; const g = x.createRadialGradient(-s * .3, -s * .3, 0, 0, 0, s); g.addColorStop(0, `hsl(${b.h} 90% 88%)`); g.addColorStop(.35, `hsl(${b.h} 70% 45% / .45)`); g.addColorStop(.85, `hsl(${b.h} 70% 30% / .3)`); g.addColorStop(1, `hsl(${b.h} 95% 78%)`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, s, 0, TAU); x.fill(); x.restore(); });
  },
];

const rgb = c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return x.getImageData(0, 0, 1, 1).data; };
const G2 = Array.from({ length: 4096 }, () => R1()), n2 = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => G2[(a & 63) * 64 + (b & 63)]; return (h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v; };
const f2 = (x, y) => { let v = 0, a = .5; for (let i = 0; i < 5; i++) { v += a * n2(x, y); x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; a *= .5; } return v; };
function makeNebula() { // Gaswolken aus verzerrtem Rauschen, einmal klein berechnet und weich vergrößert
  neb = document.createElement('canvas'); const m = Math.max(W, H, 2), k = 300 / m, w = neb.width = Math.max(2, Math.round(W * k)), h = neb.height = Math.max(2, Math.round(H * k)), x = neb.getContext('2d'), im = x.createImageData(w, h), d = im.data, c0 = rgb(pal.bg), C = pal.neb.map(rgb);
  for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) {
    const X = i / 300 * 4.6, Y = j / 300 * 4.6, wx = f2(X + 3, Y + 9), wy = f2(X + 17, Y + 1), v = f2(X + wx * 2.6, Y + wy * 2.6), dust = f2(X * 2.4 + wy * 2 + 30, Y * 2.4 + wx * 2), diag = 1 - Math.min(1, Math.abs(i / w - (1 - j / h) + (wx - .5) * .7) * 1.35);
    let e = Math.max(0, v - .34) * 3.1 * (.22 + diag * .95); e *= 1 - Math.max(0, dust - .48) * 2.1; e = Math.max(0, e); const p = Math.min(1, wx * 1.5 - .15), q = Math.max(0, wy - .52) * 2.6;
    for (let z = 0; z < 3; z++) d[o + z] = c0[z] * (.62 + v * .5) + (C[0][z] * (1 - p) + C[1][z] * p + C[2][z] * q) * e * .62 + e * e * 12;
    d[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
}
function resize() {
  dprB = q > 1 ? Math.min(2, devicePixelRatio || 1) : 1; W = innerWidth; H = innerHeight; bg.width = W * dprB; bg.height = H * dprB;
  const n = Math.min(420, W * H / 3200) * [.4, .7, 1][q] | 0;
  stars = Array.from({ length: n }, () => { const d = Math.random() ** 3; return { x: Math.random(), y: Math.random(), r: .5 + d * 1.6, d: .15 + d, z: rnd(TAU), c: ['#ffffff', '#cfe4ff', '#ffe9c2', '#ffd0d0'][Math.random() * 4 | 0] }; });
  if (pal) makeNebula();
}
function sizeCore() { const b = cv.getBoundingClientRect(); if (!b.width) { CW = 0; return; } dprC = Math.min(q > 1 ? 2 : 1.5, devicePixelRatio || 1); CW = b.width; CH = b.height; cv.width = CW * dprC; cv.height = CH * dprC; if (pc) { pc.width = cv.width; pc.height = cv.height; } }
export function init(bgEl, coreEl) { bg = bgEl; cv = coreEl; bx = bg.getContext('2d', { alpha: false }); GLV.init(document.getElementById('coregl')); cx = cv.getContext('2d'); pc = document.getElementById('coreplant'); px = pc?.getContext('2d'); addEventListener('resize', resize); new ResizeObserver(sizeCore).observe(cv); resize(); requestAnimationFrame(frame); }
export function setPalette(p) { pal = p; coreCol = p.a; coreCol2 = p.b; GLV.colors(p.a, p.b); if (bg) makeNebula(); }
export function setQuality(v) { q = v; if (!v) GLV.clear(); resize(); sizeCore(); }
// Eine Reaktion färbt den Kern um und lässt ihn aufglühen
export function react(h1, h2, ms = 2600) { const c = h => { const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (.62 - .36 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }; coreCol = c(h1); coreCol2 = c(h2); GLV.colors(coreCol, coreCol2); heat = 1; burst(70); clearTimeout(react.t); react.t = setTimeout(() => { if (!pal) return; coreCol = pal.a; coreCol2 = pal.b; GLV.colors(pal.a, pal.b); }, ms); }
export const setStage = s => { if (s !== stage) { prev = stage; stage = s; tr = CW && !reduce.matches ? 0 : 1; } };

// Klickspuren: Funken, Sterne, Ringe, Herzen, Konfetti, Blitze
let trail = 0; export const setTrail = n => { trail = n; };
const TR_COL = ['#ff5d73', '#ffcf5c', '#5ff0c0', '#5db4ff', '#c79bff', '#ff8ae2'];
function mark(x, p, a) {
  x.globalAlpha = Math.min(1, a * 1.4); x.fillStyle = x.strokeStyle = p.c; const s = p.r * 1.1; x.save(); x.translate(p.x, p.y); x.rotate(p.w + (1 - a) * p.o);
  if (p.k === 1) { x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? s * .45 : s, w = i * .628 - 1.57; x.lineTo(Math.cos(w) * q, Math.sin(w) * q); } x.fill(); }
  else if (p.k === 2) { x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, s * (2.4 - a * 1.8), 0, TAU); x.stroke(); }
  else if (p.k === 3) { x.rotate(-p.w - (1 - a) * p.o); x.beginPath(); x.moveTo(0, s); x.bezierCurveTo(-s * 1.7, -s * .2, -s * .8, -s * 1.3, 0, -s * .4); x.bezierCurveTo(s * .8, -s * 1.3, s * 1.7, -s * .2, 0, s); x.fill(); }
  else if (p.k === 4) x.fillRect(-s * .9, -s * .4, s * 1.8, s * .8);
  else { x.lineWidth = 2.5; x.beginPath(); x.moveTo(-s * 1.6, 0); x.lineTo(-s * .4, -s * .7); x.lineTo(s * .2, s * .6); x.lineTo(s * 1.7, -s * .2); x.stroke(); }
  x.restore(); x.globalAlpha = 1;
}
export function hit(px, py, text, crit) {
  pulse = 1; sprV -= crit ? 3.2 : 1.7; heat = Math.min(1, heat + .07); const x = px ?? CW / 2, y = py ?? CH / 2;
  if (q) for (let i = 0; i < (crit ? 22 : 7) * q / 2; i++) { const a = rnd(TAU), v = rnd(crit ? 260 : 150, 40); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.9, .4), m: .9, r: rnd(9, 4), k: trail, w: rnd(TAU), o: rnd(6, -6), c: trail ? TR_COL[Math.floor(rnd(6))] : i % 2 ? coreCol : coreCol2 }); }
  if (parts.length > 260) parts.splice(0, parts.length - 260);
  if (text) { floats.push({ x: x + rnd(18, -18), y: y - 12, l: 1, text, crit }); if (floats.length > 24) floats.shift(); }
}
export function burst(n = 60) { waves.push(0); for (let i = 0; i < n * q / 2; i++) { const a = rnd(TAU), v = rnd(420, 90); parts.push({ x: CW / 2, y: CH / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(1.5, .6), m: 1.5, r: rnd(14, 5), c: i % 2 ? coreCol : coreCol2 }); } }

// Die Urenergie-Anlagen leben sichtbar im Kern: mehr Stück, mehr davon. Ein Kauf lässt sie aufleuchten
let pc = null, px = null;
const N_PL = 12, plants = Array(N_PL).fill(0), flash = Array(N_PL).fill(0), vis = Array(N_PL).fill(0); let shown = false;
export function setPlants(own) { for (let i = 0; i < N_PL; i++) { if (shown && own[i] > plants[i] && flash[i] < .4) flash[i] = 1; plants[i] = own[i] || 0; } shown = true; const to = Math.min(75, plants.reduce((a, n) => a + many(n, 14), 0)); massNow += (to - massNow) * .25; }
const many = (n, max) => (n <= 0 ? 0 : Math.min(max, n <= 5 ? n : 5 + Math.floor(Math.log2(n / 5) * 2.2)));
const wave = (x, r, amp, k, ph) => { x.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, d = r + Math.sin(a * k + ph) * amp; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.closePath(); x.stroke(); };
const beam = (x, c, w, a, path) => { x.strokeStyle = c; for (const [m, b] of [[6, .1], [2.6, .24], [1, .95]]) { x.lineWidth = w * m; x.globalAlpha = Math.min(1, a * b); path(); } };
function drawPlants(x, R, t, small) { // small: Kern ist noch Funke oder Wolke
  const low = q < 1 ? .5 : 1; x.lineJoin = x.lineCap = 'round'; x.globalCompositeOperation = 'lighter';
  let room = 5; for (let i = N_PL - 1; i >= 0; i--) vis[i] = plants[i] && (room-- > 0 || flash[i] > 0) ? plants[i] : 0; // nur die fünf größten gleichzeitig, sonst wird es unübersichtlich; ein Kauf blitzt immer auf
  const [spark, field, reac, plasma, bang] = [many(vis[0], 26), many(vis[1], 14), many(vis[2], 14), many(vis[3], 14), many(vis[4], 14)];
  if (bang) { // Urknallkammer: weiche Druckwellen aus der Mitte
    for (let j = 0; j < 2; j++) { const u = (t * .3 + j / 2) % 1, r = R * (.15 + u * .85), g = x.createRadialGradient(0, 0, r * .72, 0, 0, r), a = (1 - u) ** 1.5 * (.16 + bang * .02 + flash[4] * .4); g.addColorStop(0, 'rgba(255,240,205,0)'); g.addColorStop(.85, `rgba(255,232,190,${a})`); g.addColorStop(1, 'rgba(255,220,170,0)'); x.globalAlpha = 1; x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); }
    dot(x, 0, 0, R * (small ? .3 + bang * .025 : .18 + bang * .012) * (1 + .08 * Math.sin(t * 4) + flash[4] * .8), '#ffeec2', small ? .8 : .5);
  }
  x.globalCompositeOperation = 'lighter';
  for (let j = 0, n = Math.ceil(field / 7); j < n; j++) beam(x, '#58d0ff', R * .007, .24 + field * .018 + flash[1] * .6, () => wave(x, R * (.66 + j * .12), R * (.014 + field * .0016 + flash[1] * .03), 6 + j * 3, t * (1.4 + j * .4) * (j % 2 ? -1 : 1))); // Quantenfeld: schwingende Hülle
  for (let j = 0, n = Math.ceil(reac / 7); j < n; j++) { // Nullpunktreaktor: Ring aus Leuchtzellen
    const cells = 3 + Math.min(9, reac), r = R * (.58 + j * .27), o = t * .35 * (j % 2 ? -1 : 1); for (let i = 0; i < cells; i++) { const a = o + i / cells * TAU, b = .55 + .45 * Math.sin(t * 3 - i * 1.3); x.globalCompositeOperation = 'lighter'; beam(x, coreCol, R * .02, b * (.5 + flash[2] * .6), () => { x.beginPath(); x.arc(0, 0, r, a, a + TAU / cells * .55); x.stroke(); }); }
  }
  for (let i = 0, n = Math.ceil(plasma * .6 * low); i < n; i++) { // Plasmakern: zuckende Blitze
    const f = Math.floor(t * 6 + i * 1.7), life = (t * 6 + i * 1.7) % 1, h = z => { const v = Math.sin(f * 12.9898 + i * 78.233 + z * 37.719) * 43758.5453; return v - Math.floor(v); }; if (h(0) > .6 + flash[3]) continue;
    const a = i / n * TAU + (h(1) - .5) * 1.2, P = []; let b = a; for (let k = 0; k <= 11; k++) { b += (h(k + 2) - .5) * .2; const r = R * (.12 + k * .068); P.push([Math.cos(b) * r, Math.sin(b) * r]); }
    beam(x, i % 2 ? '#ff7ad0' : '#b48cff', R * .009, (1 - life * .6) * (.7 + flash[3] * .3), () => { x.beginPath(); for (const p of P) x.lineTo(p[0], p[1]); x.stroke(); });
  }
  for (let i = 0, n = Math.ceil(spark * low); i < n; i++) { // Vakuumfunken: kreisende Lichter mit Schweif
    const r = R * (.42 + .5 * ((i * .618) % 1)), w = (.7 + (i % 4) * .16) * (i % 2 ? 1 : -1), e = .5 + .4 * ((i * .37) % 1), th = i * 1.1; // jede Bahn ist anders geneigt
    for (let k = 0; k < 7; k++) { const a = i * 2.4 + t * w - k * .065 * Math.sign(w), X = Math.cos(a) * r, Y = Math.sin(a) * r * e; dot(x, X * Math.cos(th) - Y * Math.sin(th), X * Math.sin(th) + Y * Math.cos(th), R * (.075 - k * .008) * (1 + flash[0] * .8), k ? coreCol : '#ffffff', .9 - k * .12); }
  }
  if (vis.some((n, i) => i > 4 && n)) drawLate(x, R, t);
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
}
const poly = (x, n, r, o) => { x.beginPath(); for (let i = 0; i < n; i++) x.lineTo(Math.cos(o + i / n * TAU) * r, Math.sin(o + i / n * TAU) * r); x.closePath(); x.stroke(); };
function drawLate(x, R, t) { // die sieben großen Anlagen
  const [oven, turb, fold, dyn, heart, inf, crown] = vis.slice(5).map(n => many(n, 10)), F = flash.slice(5); x.globalCompositeOperation = 'lighter';
  if (crown) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .08, l = .1 + crown * .012 + .05 * Math.sin(t * 2 + i * 2.4) + F[6] * .15; beam(x, '#ffe9a8', R * .012, .45 + F[6] * .5, () => { x.beginPath(); x.moveTo(Math.cos(a) * R * .96, Math.sin(a) * R * .96); x.lineTo(Math.cos(a) * R * (.96 + l), Math.sin(a) * R * (.96 + l)); x.stroke(); }); } // Allschöpfer: Strahlenkranz
  if (oven) { x.save(); x.rotate(-.45); x.scale(1, .3); for (let j = 0; j < 1 + (oven > 5); j++) beam(x, '#ff9a3c', R * .022, .4 + oven * .03 + F[0] * .5, () => { const o = t * (1.6 - j * .5); x.beginPath(); x.arc(0, 0, R * (.82 + j * .14), o, o + TAU * .72); x.stroke(); }); x.restore(); } // Singularitätsofen: glühende Scheibe
  if (turb) for (let i = 0, n = 2 + Math.ceil(turb / 3); i < n; i++) beam(x, '#4ff0c8', R * .009, .3 + turb * .02 + F[1] * .6, () => { x.beginPath(); for (let k = 0; k <= 14; k++) { const r = R * (.2 + k * .045), a = i / n * TAU - t * .9 + k * .11; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); }); // Zeitstromturbine: Schaufeln
  if (fold) for (let j = 0; j < 2; j++) beam(x, '#c79bff', R * .008, .3 + fold * .025 + F[2] * .6, () => poly(x, 5, R * (.8 + .06 * Math.sin(t * 1.3 + j * 2)), t * (j ? -.2 : .24))); // Raumfaltenwerk: gegenläufige Fünfecke
  if (dyn) beam(x, '#ff86b0', R * .007, .35 + dyn * .025 + F[3] * .6, () => { const o = t * .5, a = R * .5, b = R * (.26 + .05 * Math.sin(t)); poly(x, 4, a, o); poly(x, 4, b, -o); x.beginPath(); for (let i = 0; i < 4; i++) { const u = o + i / 4 * TAU, v = -o + i / 4 * TAU; x.moveTo(Math.cos(u) * a, Math.sin(u) * a); x.lineTo(Math.cos(v) * b, Math.sin(v) * b); } x.stroke(); }); // Dimensionsdynamo: Würfel im Würfel
  for (let i = 0; i < Math.min(8, heart); i++) { const a = i / Math.min(8, heart) * TAU + t * .3; dot(x, Math.cos(a) * R * .98, Math.sin(a) * R * .98, R * (.11 + .02 * Math.sin(t * 3 + i) + F[4] * .1), i % 2 ? '#ff7a6b' : '#7ad0ff', .95); } // Weltenherz: kleine Welten
  if (inf) { x.globalCompositeOperation = 'lighter'; const at = u => { const s = Math.sin(u), c = Math.cos(u), k = R * .92 / (1 + s * s); return [c * k, s * c * k]; }; beam(x, '#9dffb0', R * .008, .3 + inf * .02 + F[5] * .6, () => { x.beginPath(); for (let i = 0; i <= 60; i++) x.lineTo(...at(i / 60 * TAU)); x.stroke(); }); for (let i = 0; i < 1 + (inf >> 2); i++) { const [X, Y] = at(t * 1.4 + i * 2.1); dot(x, X, Y, R * (.09 + F[5] * .08), '#e8ffe8', 1); } } // Ewigkeitsquelle: Lichter auf der liegenden Acht
}

const GLS = new Set([0, 4, 5, 6, 7, 8, 9, 10, 11]); // diese Stufen zeichnet der Shader vollständig
let last = 0, skip = 0, spr = 1, sprV = 0, heat = 0, prev = 0, tr = 1, mx = 0, my = 0, tx = 0, ty = 0, orbit = [];
addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
export const attract = (px, py, n = 6) => { // Funken fliegen aus der Oberfläche in den Kern
  if (!CW || !cv.offsetParent || !q || reduce.matches) return; const b = cv.getBoundingClientRect(); for (let i = 0; i < n; i++) orbit.push({ x: px - b.left, y: py - b.top, sx: rnd(120, -120), sy: rnd(120, -120), l: 0, d: rnd(.9, .5) }); if (orbit.length > 80) orbit.splice(0, orbit.length - 80);
};
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !pal) return;
  if (q === 0 && (skip ^= 1)) return;
  const dt = Math.min(.05, (now - last) / 1000 || .016), t = now / 1000 * (reduce.matches ? .15 : 1); last = now;
  // Hintergrund mit halber Bildrate
  if (q < 2 || (skip = (skip + 1) % 2) === 0) {
    const x = bx; x.setTransform(dprB, 0, 0, dprB, 0, 0); x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; const sw = 1.06 + .02 * Math.sin(t * .05); x.drawImage(neb, -W * (sw - 1) / 2 - mx * 12, -H * (sw - 1) / 2 - my * 12, W * sw, H * sw);
    for (const s of stars) { x.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * .5 * s.d + s.z)); x.fillStyle = s.c; const X = ((s.x * W - t * 3 * s.d) % W + W) % W; const Y = s.y * H - my * 16 * s.d, X2 = X - mx * 16 * s.d; if (s.r > 1.9) { dot(x, X2, Y, s.r * 3.4, s.c, x.globalAlpha); } else x.fillRect(X2, Y, s.r, s.r); }
    if (!shoot && Math.random() < .0015 && !reduce.matches) shoot = { x: rnd(W), y: rnd(H * .5), l: 1 };
    if (shoot) { shoot.l -= dt * 2.4; shoot.x += 14; shoot.y += 6; x.globalAlpha = Math.max(0, shoot.l); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(shoot.x, shoot.y); x.lineTo(shoot.x - 70, shoot.y - 30); x.stroke(); if (shoot.l <= 0) shoot = null; }
  }
  mx += (tx - mx) * dt * 3; my += (ty - my) * dt * 3;
  if (!CW || !cv.offsetParent) return;
  // Feder für den Klick, Übergang zwischen den Stufen
  const x = cx, R = Math.min(CW, CH) * .4; pulse = Math.max(0, pulse - dt * 5); heat = Math.max(0, heat - dt * .22); sprV += ((1 - spr) * 260 - sprV * 13) * dt; spr = Math.max(.8, Math.min(1.25, spr + sprV * dt));
  let show = stage, ts = 1, white = 0;
  if (tr < 1) { const was = tr; tr = Math.min(1, tr + dt / 1.5); if (tr < .4) { show = prev; const u = tr / .4; ts = 1 - u * u * u * .97; white = u * u; } else { if (was < .4) burst(120); const u = (tr - .4) / .6; ts = 1 - 2 ** (-9 * u) * Math.cos(u * 11); white = Math.max(0, 1 - u * 2.2); } }
  const k = spr * ts * (1 + Math.sin(t * 1.2) * .012), gl = q > 0 && GLV.ok;
  if (gl) GLV.draw(CW, CH, Math.min(1.6, dprC), { t, scale: k, heat, pulse, stage: show, mx, my }, dt);
  x.setTransform(dprC, 0, 0, dprC, 0, 0); x.clearRect(0, 0, CW, CH);
  if (!gl || !GLS.has(show)) { x.save(); x.translate(CW / 2 + mx * R * .05, CH / 2 + my * R * .05); x.scale(k, k); DRAW[show](x, R, t); x.restore(); x.globalAlpha = 1; }
  for (let i = 0; i < N_PL; i++) flash[i] = Math.max(0, flash[i] - dt * 1.3);
  if (px) { px.setTransform(dprC, 0, 0, dprC, 0, 0); px.clearRect(0, 0, CW, CH); if (plants.some(Boolean) && ts > .2) { px.save(); px.translate(CW / 2 + mx * R * .05, CH / 2 + my * R * .05); px.scale(k, k); drawPlants(px, R, t, show < 2); px.restore(); } }
  if (white) dot(x, CW / 2, CH / 2, R * (.5 + white * 1.3), '#ffffff', white);
  let o = 0; for (const p of orbit) { p.l += dt / p.d; if (p.l >= 1) { pulse = Math.max(pulse, .5); continue; } const u = p.l, e = u * u, w = Math.sin(u * Math.PI); for (let j = 0; j < 3; j++) { const f = Math.max(0, e - j * .03); dot(x, p.x + (CW / 2 - p.x) * f + p.sx * w, p.y + (CH / 2 - p.y) * f + p.sy * w, 8 - j * 2, coreCol, .9 - j * .25); } orbit[o++] = p; } orbit.length = o;
  waves = waves.map(w => w + dt * 1.3).filter(w => w < 1); for (const w of waves) { x.globalAlpha = 1 - w; x.strokeStyle = coreCol; x.lineWidth = 6 * (1 - w); x.beginPath(); x.arc(CW / 2, CH / 2, R * (.5 + w * 1.6), 0, TAU); x.stroke(); }
  let n = 0; for (const p of parts) { p.l -= dt; if (p.l <= 0) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96; p.k ? mark(x, p, p.l / p.m) : dot(x, p.x, p.y, p.r, p.c, p.l / p.m); parts[n++] = p; } parts.length = n;
  n = 0; x.textAlign = 'center'; for (const f of floats) { f.l -= dt * 1.1; if (f.l <= 0) continue; f.y -= dt * 60; x.globalAlpha = Math.min(1, f.l * 1.6); x.font = `700 ${f.crit ? 30 : 19}px "Saira Extra Condensed","Saira",sans-serif`; x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.55)'; x.strokeText(f.text, f.x, f.y); x.fillStyle = f.crit ? coreCol2 : '#fff'; x.fillText(f.text, f.x, f.y); floats[n++] = f; } floats.length = n; x.globalAlpha = 1;
}
