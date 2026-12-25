// Zwei Zeichenflächen: Hintergrund (Nebel, Sterne) und Kern (12 Entwicklungsstufen von Funke bis Multiversum)
const TAU = Math.PI * 2, rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let q = 2, pal = null, bg, bx, cv, cx, W = 0, H = 0, CW = 0, CH = 0, dprB = 1, dprC = 1, neb = null, stars = [], parts = [], floats = [], waves = [], pulse = 0, stage = 0, shoot = null, coreCol = '#ffcf5c', coreCol2 = '#ff6b6b';
export const STAGES = ['Urfunke', 'Teilchenwolke', 'Atom', 'Molekül', 'Kristall', 'Weltmaschine', 'Planet', 'Stern', 'Galaxie', 'Schwarzes Loch', 'Universum', 'Multiversum'];
export function stageOf(unl) { let s = 0; [[2, 1], [3, 2], [4, 3], [6, 4], [7, 5], [9, 6], [10, 7], [11, 8], [12, 9], [13, 10], [14, 11]].forEach(([d, v]) => { if (unl[d]) s = Math.max(s, v); }); return s; }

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
const dot = (x, X, Y, r, c, a = 1) => { x.globalAlpha = a; x.drawImage(sprite(c), X - r, Y - r, r * 2, r * 2); };

const seeded = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const R1 = seeded(4242);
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
  (x, R, t) => { for (const p of cloud) { const a = p.a + t * p.s * .5, r = p.r * R * (.75 + .12 * Math.sin(t + p.z)); dot(x, Math.cos(a) * r, Math.sin(a) * r * .8, R * (.05 + p.k * .09), p.k > .5 ? coreCol : coreCol2, .9); } dot(x, 0, 0, R * .42, coreCol, .9); },
  (x, R, t) => { // Atom
    for (let i = 0; i < 3; i++) { const rot = i * Math.PI / 3 + t * .08; x.globalAlpha = .6; ringP(x, R * .88, R * .32, rot, R * .014, coreCol); const a = t * (1.5 + i * .3) + i * 2, px = Math.cos(a) * R * .88, py = Math.sin(a) * R * .32; dot(x, px * Math.cos(rot) - py * Math.sin(rot), px * Math.sin(rot) + py * Math.cos(rot), R * .12, '#9fe8ff'); }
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

function makeNebula() {
  neb = document.createElement('canvas'); const w = neb.width = Math.max(2, Math.round(W / 3)), h = neb.height = Math.max(2, Math.round(H / 3)), x = neb.getContext('2d');
  x.fillStyle = pal.bg; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'screen';
  const m = Math.max(w, h), r = seeded(99);
  for (let i = 0; i < 26; i++) { const c = pal.neb[i % 3], k = r(), X = w * (.1 + k * 1.0), Y = h * (.95 - k * .85) + (r() - .5) * h * .5, s = m * (.08 + r() * .24), g = x.createRadialGradient(X, Y, 0, X, Y, s); g.addColorStop(0, c); g.addColorStop(1, 'transparent'); x.globalAlpha = .1 + r() * .14; x.fillStyle = g; x.fillRect(0, 0, w, h); }
}
function resize() {
  dprB = q > 1 ? Math.min(2, devicePixelRatio || 1) : 1; W = innerWidth; H = innerHeight; bg.width = W * dprB; bg.height = H * dprB;
  const n = Math.min(420, W * H / 3200) * [.4, .7, 1][q] | 0;
  stars = Array.from({ length: n }, () => { const d = Math.random() ** 3; return { x: Math.random(), y: Math.random(), r: .5 + d * 1.6, d: .15 + d, z: rnd(TAU), c: ['#ffffff', '#cfe4ff', '#ffe9c2', '#ffd0d0'][Math.random() * 4 | 0] }; });
  if (pal) makeNebula();
}
function sizeCore() { const b = cv.getBoundingClientRect(); if (!b.width) { CW = 0; return; } dprC = Math.min(q > 1 ? 2 : 1.5, devicePixelRatio || 1); CW = b.width; CH = b.height; cv.width = CW * dprC; cv.height = CH * dprC; }
export function init(bgEl, coreEl) { bg = bgEl; cv = coreEl; bx = bg.getContext('2d', { alpha: false }); cx = cv.getContext('2d'); addEventListener('resize', resize); new ResizeObserver(sizeCore).observe(cv); resize(); requestAnimationFrame(frame); }
export function setPalette(p) { pal = p; coreCol = p.a; coreCol2 = p.b; if (bg) makeNebula(); }
export function setQuality(v) { q = v; resize(); sizeCore(); }
export const setStage = s => { if (s !== stage) { stage = s; burst(40); } };

export function hit(px, py, text, crit) {
  pulse = 1; const x = px ?? CW / 2, y = py ?? CH / 2;
  if (q) for (let i = 0; i < (crit ? 22 : 7) * q / 2; i++) { const a = rnd(TAU), v = rnd(crit ? 260 : 150, 40); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.9, .4), m: .9, r: rnd(9, 4), c: i % 2 ? coreCol : coreCol2 }); }
  if (parts.length > 260) parts.splice(0, parts.length - 260);
  if (text) { floats.push({ x: x + rnd(18, -18), y: y - 12, l: 1, text, crit }); if (floats.length > 24) floats.shift(); }
}
export function burst(n = 60) { waves.push(0); for (let i = 0; i < n * q / 2; i++) { const a = rnd(TAU), v = rnd(420, 90); parts.push({ x: CW / 2, y: CH / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(1.5, .6), m: 1.5, r: rnd(14, 5), c: i % 2 ? coreCol : coreCol2 }); } }

let last = 0, skip = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || !pal) return;
  if (q === 0 && (skip ^= 1)) return;
  const dt = Math.min(.05, (now - last) / 1000 || .016), t = now / 1000 * (reduce.matches ? .15 : 1); last = now;
  // Hintergrund mit halber Bildrate
  if (q < 2 || (skip = (skip + 1) % 2) === 0) {
    const x = bx; x.setTransform(dprB, 0, 0, dprB, 0, 0); x.globalAlpha = 1; x.drawImage(neb, 0, 0, W, H);
    for (const s of stars) { x.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * .5 * s.d + s.z)); x.fillStyle = s.c; const X = ((s.x * W - t * 3 * s.d) % W + W) % W; x.fillRect(X, s.y * H, s.r, s.r); }
    if (!shoot && Math.random() < .0015 && !reduce.matches) shoot = { x: rnd(W), y: rnd(H * .5), l: 1 };
    if (shoot) { shoot.l -= dt * 2.4; shoot.x += 14; shoot.y += 6; x.globalAlpha = Math.max(0, shoot.l); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(shoot.x, shoot.y); x.lineTo(shoot.x - 70, shoot.y - 30); x.stroke(); if (shoot.l <= 0) shoot = null; }
  }
  if (!CW || !cv.offsetParent) return;
  const x = cx, R = Math.min(CW, CH) * .4; pulse = Math.max(0, pulse - dt * 6);
  x.setTransform(dprC, 0, 0, dprC, 0, 0); x.clearRect(0, 0, CW, CH); x.save(); x.translate(CW / 2, CH / 2); const k = 1 + pulse * .06 + Math.sin(t * 1.2) * .012; x.scale(k, k);
  DRAW[stage](x, R, t); x.restore(); x.globalAlpha = 1;
  waves = waves.map(w => w + dt * 1.3).filter(w => w < 1); for (const w of waves) { x.globalAlpha = 1 - w; x.strokeStyle = coreCol; x.lineWidth = 6 * (1 - w); x.beginPath(); x.arc(CW / 2, CH / 2, R * (.5 + w * 1.6), 0, TAU); x.stroke(); }
  let n = 0; for (const p of parts) { p.l -= dt; if (p.l <= 0) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96; dot(x, p.x, p.y, p.r, p.c, p.l / p.m); parts[n++] = p; } parts.length = n;
  n = 0; x.textAlign = 'center'; for (const f of floats) { f.l -= dt * 1.1; if (f.l <= 0) continue; f.y -= dt * 60; x.globalAlpha = Math.min(1, f.l * 1.6); x.font = `700 ${f.crit ? 30 : 19}px "Saira Extra Condensed","Saira",sans-serif`; x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.55)'; x.strokeText(f.text, f.x, f.y); x.fillStyle = f.crit ? coreCol2 : '#fff'; x.fillText(f.text, f.x, f.y); floats[n++] = f; } floats.length = n; x.globalAlpha = 1;
}
