// Darstellung der Karte: Boden als vorberechnete Kacheln, darüber Gebäude, Effekte, Tageslicht und Nebel.
(() => {
const { NX } = globalThis, { BLD, RES, CHUNK: C, cv, mix, hash } = NX, T = 32;
const TER = NX.TERRAIN.map(t => t.c);
class View {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.x = 0; this.y = 0; this.z = 1.2; this.tz = 1.2; this.ck = new Map(); this.parts = []; this.ships = []; this.follow = true; this.t = 0; this.overlay = null; this.ghost = null; this.sel = null; this.resize(); }
  resize() { const r = this.c.getBoundingClientRect(); this.dpr = Math.min(2, devicePixelRatio || 1); this.w = r.width; this.h = r.height; this.c.width = Math.round(r.width * this.dpr); this.c.height = Math.round(r.height * this.dpr); }
  toWorld(px, py) { const s = T * this.z; return [this.x + (px - this.w / 2) / s, this.y + (py - this.h / 2) / s]; }
  toScreen(x, y) { const s = T * this.z; return [(x - this.x) * s + this.w / 2, (y - this.y) * s + this.h / 2]; }
  zoom(f, px = this.w / 2, py = this.h / 2) { const a = this.toWorld(px, py); this.z = Math.max(.12, Math.min(3.2, this.z * f)); const b = this.toWorld(px, py); this.x += a[0] - b[0]; this.y += a[1] - b[1]; }
  invalidate(x, y) { const k = Math.floor(x / C) + ',' + Math.floor(y / C); for (const s of [':0', ':1']) this.ck.delete(k + s); }
  reset() { this.ck.clear(); this.parts = []; this.ships = []; this.sel = null; this.ghost = null; }

  tile(G, cx, cy, lo) { // Bodenbild eines Kartenabschnitts
    const key = cx + ',' + cy + (lo ? ':1' : ':0'); let c = this.ck.get(key); if (c) return c;
    const p = lo ? 4 : 32, W = G.world, s = W.seed; c = cv(C * p, C * p); const g = c.getContext('2d');
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
      const x = cx * C + i, y = cy * C + j, t = W.at(x, y).t, q = hash(s, x, y, 5), X = i * p, Y = j * p;
      const sm = NX.noise(s, x / 7, y / 7, 77) - .5 + (q - .5) * .12; g.fillStyle = mix(TER[t], sm > 0 ? '#ffe8c8' : '#1c1020', Math.abs(sm) * (t < 2 ? .1 : .26)); g.fillRect(X, Y, p, p); if (lo) continue;
      // weiche Übergänge: Nachbargelände ragt in Klecksen herein
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = W.at(x + dx, y + dy).t; if (n === t || n < t && t < 3) continue; if (t < 2 && n > 1) { g.fillStyle = 'rgba(220,235,225,.35)'; g.fillRect(X + (dx > 0 ? 29 : 0), Y + (dy > 0 ? 29 : 0), dx ? 3 : 32, dy ? 3 : 32); } g.fillStyle = TER[n]; for (let k = 0; k < 3; k++) { const h = hash(s, x * 4 + dx, y * 4 + dy, 6 + k), o = 5 + k * 11; g.beginPath(); g.arc(X + (dx ? (dx > 0 ? 32 : 0) : o), Y + (dy ? (dy > 0 ? 32 : 0) : o), 3 + h * 5, 0, 7); g.fill(); } }
      const h1 = hash(s, x, y, 9), h2 = hash(s, x, y, 10), px = X + 5 + h1 * 22, py = Y + 5 + h2 * 22;
      if (t === 6) { g.fillStyle = '#3c383e'; g.beginPath(); g.moveTo(X, Y + 32); g.lineTo(X + 10 + h1 * 12, Y + 2 + h2 * 6); g.lineTo(X + 32, Y + 32); g.fill(); g.fillStyle = '#8a848a'; g.beginPath(); g.moveTo(X, Y + 32); g.lineTo(X + 10 + h1 * 12, Y + 2 + h2 * 6); g.lineTo(X + 14 + h1 * 6, Y + 32); g.fill(); if (q > .6) { g.fillStyle = '#d8d4d0'; g.beginPath(); g.moveTo(X + 7 + h1 * 8, Y + 11 + h2 * 5); g.lineTo(X + 10 + h1 * 12, Y + 2 + h2 * 6); g.lineTo(X + 15 + h1 * 12, Y + 12); g.fill(); } }
      else if (t === 8 && q > .72) { g.strokeStyle = '#ff6a30'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X, py); g.quadraticCurveTo(px, Y + h1 * 32, X + 32, Y + h2 * 32); g.stroke(); g.strokeStyle = '#ffd070'; g.lineWidth = 1; g.stroke(); }
      else if (t === 9 && q > .75) { g.fillStyle = '#b0a4d8'; g.beginPath(); g.moveTo(px, py - 9); g.lineTo(px + 4, py); g.lineTo(px, py + 3); g.lineTo(px - 4, py); g.fill(); }
      else if (t === 10) { if (q > .6) { g.fillStyle = q > .9 ? '#f4e0ff' : '#9a78e0'; g.beginPath(); g.arc(px, py, 1 + h1 * 1.6, 0, 7); g.fill(); } }
      else if (t === 7 && q > .8) { g.fillStyle = '#463c3a'; g.fillRect(px - 5, py - 3, 6 + h1 * 9, 5); g.fillStyle = '#7e726c'; g.fillRect(px - 5, py - 3, 6 + h1 * 9, 1.5); }
      else if (t === 3 && q > .6) { g.strokeStyle = q > .8 ? '#969a62' : '#666a42'; g.lineWidth = 1.4; g.beginPath(); for (const o of [-3, 0, 3]) { g.moveTo(px + o, py + 3); g.lineTo(px + o * 1.6, py - 4); } g.stroke(); }
      else if (t === 5 && q > .6) { g.fillStyle = '#5e5854'; g.beginPath(); g.ellipse(px, py, 5, 3.5, h1, 0, 7); g.fill(); g.fillStyle = '#948c84'; g.beginPath(); g.ellipse(px - 1, py - 1, 3.6, 2, h1, 0, 7); g.fill(); }
      else if (t < 2 && q > .8) { g.strokeStyle = 'rgba(190,220,225,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px - 7, py); g.quadraticCurveTo(px, py - 4, px + 7, py); g.stroke(); }
    }
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { // Vorkommen
      const x = cx * C + i, y = cy * C + j, d = G.dep(x, y); if (!d) continue; const X = i * p, Y = j * p, q = hash(s, x, y, 14), c0 = RES[d.r].color;
      if (lo) { g.fillStyle = d.r === 'wood' ? '#3c5030' : c0; g.globalAlpha = d.r === 'wood' ? .8 : .75; g.fillRect(X, Y, p, p); g.globalAlpha = 1; continue; }
      if (d.r === 'wood') { const m = X + 12 + q * 8, n = Y + 13 + q * 6, r = 10 + q * 4, k = mix(q > .8 ? '#8a7444' : '#4c6a3c', '#2c4030', q * .5); g.fillStyle = 'rgba(16,8,18,.35)'; g.beginPath(); g.arc(m + 4, n + 6, r, 0, 7); g.fill(); g.fillStyle = NX.dim(k, .3); g.beginPath(); g.arc(m, n + 1, r, 0, 7); g.fill(); g.fillStyle = k; g.beginPath(); g.arc(m - 1, n - 1, r * .85, 0, 7); g.arc(m + 4, n - 4, r * .5, 0, 7); g.fill(); g.fillStyle = NX.lit(k, .22); g.beginPath(); g.arc(m - 3, n - 4, r * .45, 0, 7); g.fill(); }
      else if (d.r === 'fiber') { for (let k = 0; k < 5; k++) { g.strokeStyle = k % 2 ? '#b8cc68' : '#8aa048'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(X + 8 + k * 4, Y + 27); g.quadraticCurveTo(X + 8 + k * 4, Y + 14, X + 2 + k * 7, Y + 6 + q * 6); g.stroke(); } }
      else if (d.r === 'oil') { g.fillStyle = '#1e161c'; g.beginPath(); g.ellipse(X + 16, Y + 16, 14, 11 + q * 4, q * 3, 0, 7); g.fill(); g.strokeStyle = '#7868a0'; g.lineWidth = 2; g.beginPath(); g.arc(X + 14, Y + 14, 7, 3, 5); g.stroke(); }
      else if (RES[d.r].shape === 'crystal') { for (let k = 0; k < 3; k++) { const a = X + 7 + k * 8, b = Y + 26 - (k % 2) * 5, h = 13 + hash(s, x, y, 15 + k) * 9; g.fillStyle = NX.dim(c0, .3); g.beginPath(); g.moveTo(a, b); g.lineTo(a + 5, b - h * .7); g.lineTo(a, b - h); g.lineTo(a - 5, b - h * .7); g.fill(); g.fillStyle = NX.lit(c0, .3); g.beginPath(); g.moveTo(a, b); g.lineTo(a, b - h); g.lineTo(a - 5, b - h * .7); g.fill(); } }
      else { const soft = RES[d.r].shape === 'dust' || RES[d.r].shape === 'star'; for (let k = 0; k < 4; k++) { const a = X + 6 + hash(s, x, y, 16 + k) * 20, b = Y + 6 + hash(s, x, y, 20 + k) * 20, r = 4 + hash(s, x, y, 24 + k) * 4.5; g.fillStyle = 'rgba(16,8,18,.35)'; g.beginPath(); g.arc(a + 2, b + 2.5, r, 0, 7); g.fill(); const ore = RES[d.r].shape === 'ore'; g.fillStyle = ore ? NX.dim(c0, .3) : c0; g.beginPath(); if (soft) g.ellipse(a, b, r * 1.3, r * .8, 0, 0, 7); else { g.moveTo(a - r, b + r * .4); g.lineTo(a - r * .5, b - r * .8); g.lineTo(a + r * .6, b - r * .7); g.lineTo(a + r, b + r * .5); g.lineTo(a, b + r); } g.fill(); g.fillStyle = NX.lit(c0, ore ? .1 : .3); g.beginPath(); g.arc(a - r * .25, b - r * .25, r * .42, 0, 7); g.fill(); } }
    }
    this.ck.set(key, c); if (this.ck.size > (lo ? 420 : 110)) this.ck.delete(this.ck.keys().next().value); return c;
  }

  draw(G, dt, P) {
    this.t += dt; const g = this.g, t = this.t, dpr = this.dpr, s = T * this.z; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#120c18'; g.fillRect(0, 0, this.w, this.h);
    const [x0, y0] = this.toWorld(0, 0), [x1, y1] = this.toWorld(this.w, this.h), lo = this.z < .42; let made = 0;
    g.save(); g.translate(this.w / 2, this.h / 2); g.scale(s, s); g.translate(-this.x, -this.y); g.imageSmoothingEnabled = !lo;
    const e = .6 / s;
    for (let cy = Math.floor(y0 / C); cy <= Math.floor(y1 / C); cy++) for (let cx = Math.floor(x0 / C); cx <= Math.floor(x1 / C); cx++) {
      const k = cx + ',' + cy; let vis = false; for (let j = 0; j < 4 && !vis; j++) for (let i = 0; i < 4; i++) if (G.reveal.has((cx * 4 + i) + ',' + (cy * 4 + j))) { vis = true; break; } if (!vis) continue;
      const have = this.ck.has(k + (lo ? ':1' : ':0')); if (!have && ++made > (lo ? 14 : 4)) { if (this.ck.has(k + ':1')) g.drawImage(this.ck.get(k + ':1'), cx * C, cy * C, C + e, C + e); this.more = true; continue; }
      g.drawImage(this.tile(G, cx, cy, lo), cx * C, cy * C, C + e, C + e);
    }
    g.imageSmoothingEnabled = true;
    const inV = (x, y, w = 1, h = w) => x + w > x0 - 1 && x < x1 + 1 && y + h > y0 - 1 && y < y1 + 1;
    for (const r of G.world.ruinsIn(x0 - 2, y0 - 2, x1 + 2, y1 + 2)) if (G.seen(r.x, r.y)) this.ruin(g, r, !!G.s.ruins[r.key], t);
    const vb = G.s.b.filter(b => inV(b.x, b.y, BLD[b.k].w, BLD[b.k].h)).sort((a, b) => a.y + BLD[a.k].h - b.y - BLD[b.k].h);
    this.nets(g, G, P, vb);
    for (const b of vb) {
      const d = BLD[b.k], W = d.w * 64, H = d.h * 64;
      if (b.c < 1) { g.fillStyle = 'rgba(30,20,34,.75)'; g.fillRect(b.x + .06, b.y + .06, d.w - .12, d.h - .12); const q = NX.sprite(b.k); g.globalAlpha = .3; g.drawImage(q, b.x, b.y, d.w, d.h); g.globalAlpha = 1; g.drawImage(q, 0, H * (1 - b.c), W, H * b.c, b.x, b.y + d.h * (1 - b.c), d.w, d.h * b.c); g.fillStyle = '#d8f05a'; g.fillRect(b.x, b.y + d.h * (1 - b.c) - .03, d.w, .06); continue; }
      g.drawImage(NX.sprite(b.k), b.x, b.y, d.w, d.h);
      if (this.z > .3) { g.save(); g.translate(b.x, b.y); { const q = d.vr === 'k' ? BLD[d.base] : d, S = d.w / (q.w * 64), R = d.h / (q.h * 64); g.save(); g.scale(S, R); NX.anim(g, b, q, q.w * 64, q.h * 64, t); g.restore(); } g.scale(1 / 64, 1 / 64); if (b.l > 1) { g.fillStyle = '#1c1424'; g.beginPath(); g.roundRect(5, 4, 11 + String(b.l).length * 8, 17, 4); g.fill(); g.fillStyle = '#d8f05a'; g.font = '700 14px system-ui'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(b.l, 10, 13.5); } g.restore(); }
      if (b.act && NX.SMOKE[d.look] && this.z > .5 && this.parts.length < 160 && Math.random() < dt * 1.6) { const [sx, sy] = NX.SMOKE[d.look]; this.parts.push({ x: b.x + d.w * sx, y: b.y + d.h * sy, vx: .15 + Math.random() * .15, vy: -.5, l: 2.4, m: 2.4, r: .1, c: '#c8c0c0' }); }
      const st = NX.STATUS[b.st]; if (st && (st[1] === 'bad' || st[1] === 'warn') && this.z > .22) { const m = b.x + d.w - .22, n = b.y + .22, r = Math.max(.24, 6 / s) * (1 + .1 * Math.sin(t * 5)); g.fillStyle = '#1a1020'; g.beginPath(); g.arc(m, n, r * 1.25, 0, 7); g.fill(); g.fillStyle = st[1] === 'bad' ? '#ff6a4d' : '#ffc24d'; g.beginPath(); g.arc(m, n, r, 0, 7); g.fill(); g.fillStyle = '#1a1020'; g.fillRect(m - r * .14, n - r * .6, r * .28, r * .7); g.fillRect(m - r * .14, n + r * .28, r * .28, r * .28); }
    }
    // Frachtdrohnen
    for (const q of this.ships) { q.p += dt * q.v; const f = Math.min(1, q.p), X = q.x0 + (q.x1 - q.x0) * f, Y = q.y0 + (q.y1 - q.y0) * f - Math.sin(f * Math.PI) * .5; if (!inV(X, Y)) continue; g.fillStyle = 'rgba(12,6,16,.35)'; g.beginPath(); g.ellipse(X + .1, Y + .45, .2, .1, 0, 0, 7); g.fill(); if (this.z > .4) g.drawImage(NX.icon(q.r), X - .24, Y - .24, .48, .48); else { g.fillStyle = '#d8f05a'; g.fillRect(X - .15, Y - .15, .3, .3); } }
    this.ships = this.ships.filter(q => q.p < 1);
    for (const p of this.parts) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * (p.g ?? .09); g.globalAlpha = Math.max(0, p.l / p.m) * .5; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); } g.globalAlpha = 1; this.parts = this.parts.filter(p => p.l > 0);
    this.drone(g, G, P, t);
    if (this.sel) this.select(g, G, this.sel);
    if (this.ghost) this.drawGhost(g, G, this.ghost);
    // Nacht: gleichmäßiger Schleier, beleuchtete Anlagen strahlen darüber
    const sun = G.sun(), n = (1 - sun) * .5; if (n > .02) { g.fillStyle = `rgba(22,12,52,${n})`; g.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2); if (this.z > .25) { g.globalCompositeOperation = 'lighter'; for (const b of vb) if (b.c >= 1 && (b.act && BLD[b.k].look !== 'farm' || BLD[b.k].deco === 'lamp')) { const d = BLD[b.k], r = d.deco ? 3 : d.w * .9; g.globalAlpha = n * .8; g.drawImage(this.glow(), b.x + d.w / 2 - r, b.y + d.h / 2 - r, r * 2, r * 2); } g.globalAlpha = n; g.drawImage(this.glow(), P.x - 2.5, P.y - 2.5, 5, 5); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
    this.fog(g, G, x0, y0, x1, y1);
    g.restore();
  }
  glow() { if (this._g) return this._g; const c = cv(64, 64), g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,190,110,.75)'); q.addColorStop(1, 'rgba(255,150,80,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return this._g = c; }
  fog(g, G, x0, y0, x1, y1) { const a = Math.floor(x0 / 8) - 2, b = Math.floor(y0 / 8) - 2, w = Math.ceil(x1 / 8) + 2 - a, h = Math.ceil(y1 / 8) + 2 - b, k = [a, b, w, h].join(); if (k !== this.fk || G.fogDirty) { this.fk = k; G.fogDirty = false; const c = this.fc ??= cv(1, 1); c.width = w; c.height = h; const q = c.getContext('2d'), im = q.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 4; im.data[o] = 18; im.data[o + 1] = 12; im.data[o + 2] = 24; im.data[o + 3] = G.reveal.has((a + i) + ',' + (b + j)) ? 0 : 255; } q.putImageData(im, 0, 0); } g.imageSmoothingEnabled = true; g.drawImage(this.fc, a * 8, b * 8, w * 8, h * 8); }
  nets(g, G, P, vb) {
    const mode = this.overlay; if (!mode) return; const field = mode === 'logi' ? 'ln' : 'gn', col = mode === 'logi' ? '#d8f05a' : '#ffcf5a';
    g.lineWidth = Math.max(.05, 1.4 / (T * this.z));
    for (const b of G.s.b) { const d = BLD[b.k], r = d[mode]; if (!r || b.c < 1) continue; const cx = b.x + d.w / 2, cy = b.y + d.h / 2; g.fillStyle = col; g.globalAlpha = .1; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.globalAlpha = .55; g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
    g.globalAlpha = .7; for (const b of vb) { const n = b[field]; if (!n || BLD[b.k][mode] || BLD[b.k].deco) continue; const h = n.nodes.reduce((a, q) => { const e = G.dist(q, b); return e < a[0] ? [e, q] : a; }, [1e9])[1]; if (!h) continue; g.beginPath(); g.moveTo(b.x + BLD[b.k].w / 2, b.y + BLD[b.k].h / 2); g.lineTo(h.x + BLD[h.k].w / 2, h.y + BLD[h.k].h / 2); g.stroke(); } g.globalAlpha = 1;
  }
  ruin(g, r, done, t) {
    const x = r.x + .5, y = r.y + .5; g.fillStyle = 'rgba(12,6,16,.4)'; g.beginPath(); g.ellipse(x + .15, y + .3, 1, .6, 0, 0, 7); g.fill();
    const c = ['#8c7c74', '#8a7058', '#7c8c94', '#8c8458', '#78708c', '#6c58a0'][r.type]; for (const [a, b, w, h] of [[-.85, -.6, .42, 1.1], [-.3, -.85, .5, .75], [.35, -.45, .42, .95], [-.4, .2, .7, .35]]) { g.fillStyle = NX.dim(c, .4); g.fillRect(x + a, y + b, w, h); g.fillStyle = done ? NX.dim(c, .2) : c; g.fillRect(x + a, y + b, w, h * .7); g.fillStyle = NX.lit(c, done ? 0 : .3); g.fillRect(x + a, y + b, w, .08); }
    if (!done) { const q = .5 + .5 * Math.sin(t * 2.5); g.strokeStyle = '#d6c8ff'; g.globalAlpha = 1 - q; g.lineWidth = .06; g.beginPath(); g.arc(x, y, .8 + q * .7, 0, 7); g.stroke(); g.globalAlpha = 1; g.fillStyle = '#e6dcff'; g.beginPath(); g.arc(x, y - .1, .14, 0, 7); g.fill(); }
  }
  drone(g, G, P, t) {
    const b = Math.sin(t * 3) * .06; g.fillStyle = 'rgba(12,6,16,.4)'; g.beginPath(); g.ellipse(P.x + .1, P.y + .45, .38, .16, 0, 0, 7); g.fill();
    if (P.beam) { g.strokeStyle = '#d8f05a'; g.globalAlpha = .55 + .4 * Math.sin(t * 22); g.lineWidth = .1; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(P.beam[0] + .5, P.beam[1] + .5); g.stroke(); g.globalAlpha = 1; g.strokeRect(P.beam[0] + .05, P.beam[1] + .05, .9, .9); }
    g.save(); g.translate(P.x, P.y - .1 + b); g.rotate((P.vx || 0) * .04); for (const s of [-1, 1]) { g.strokeStyle = '#8a8490'; g.lineWidth = .08; g.beginPath(); g.moveTo(0, 0); g.lineTo(s * .42, -.1); g.stroke(); g.fillStyle = 'rgba(230,235,240,.55)'; g.beginPath(); g.ellipse(s * .44, -.16, .24 * (.6 + .4 * Math.abs(Math.sin(t * 30))), .05, 0, 0, 7); g.fill(); }
    g.fillStyle = '#b4aca8'; g.beginPath(); g.arc(0, .03, .27, 0, 7); g.fill(); g.fillStyle = '#f0e8dc'; g.beginPath(); g.arc(-.02, -.02, .25, 0, 7); g.fill(); g.fillStyle = '#2a2034'; g.beginPath(); g.ellipse(.02, .02, .17, .13, 0, 0, 7); g.fill(); g.fillStyle = '#d8f05a'; g.beginPath(); g.arc(.03 + (P.vx || 0) * .008, .02, .06, 0, 7); g.fill(); g.restore();
  }
  select(g, G, b) { const d = BLD[b.k]; g.strokeStyle = '#d8f05a'; g.lineWidth = Math.max(.07, 2 / (T * this.z)); g.strokeRect(b.x - .08, b.y - .08, d.w + .16, d.h + .16); const r = d.logi || d.grid || (d.mine && d.mine.r + (b.l - 1) * .5) || d.happy || d.repair; if (r) { g.setLineDash([.4, .3]); g.lineWidth *= .7; g.beginPath(); g.arc(b.x + d.w / 2, b.y + d.h / 2, r, 0, 7); g.stroke(); g.setLineDash([]); } }
  drawGhost(g, G, q) {
    const d = BLD[q.k], ok = q.res.ok; g.globalAlpha = .75; g.drawImage(NX.sprite(q.k), q.x, q.y, d.w, d.h); g.globalAlpha = .35; g.fillStyle = ok ? (q.res.warn.length ? '#ffc24d' : '#8fe060') : '#ff4a3d'; g.fillRect(q.x, q.y, d.w, d.h); g.globalAlpha = 1; g.strokeStyle = g.fillStyle; g.lineWidth = .08; g.strokeRect(q.x, q.y, d.w, d.h);
    for (const [r, c] of [[d.mine?.r, '#ffffff'], [d.logi, '#d8f05a'], [d.grid, '#ffcf5a'], [d.happy || d.repair, '#8fe0a0']]) if (r) { g.strokeStyle = c; g.setLineDash([.5, .35]); g.beginPath(); g.arc(q.x + d.w / 2, q.y + d.h / 2, r, 0, 7); g.stroke(); g.setLineDash([]); }
  }
  ship(G, b) { const n = b.ln; if (!n?.hubs.length) return; const h = n.hubs.reduce((a, q) => { const e = Math.hypot(q.x - b.x, q.y - b.y); return e < a[0] ? [e, q] : a; }, [1e9])[1], d = BLD[b.k], e = BLD[h.k], r = d.mine ? b.tgt : Object.keys(NX.REC[b.r]?.out || {})[0]; if (!r) return; const D = Math.max(1, Math.hypot(h.x - b.x, h.y - b.y)); this.ships.push({ r, p: 0, v: 3 / D, x0: b.x + d.w / 2, y0: b.y + d.h / 2, x1: h.x + e.w / 2, y1: h.y + e.h / 2 }); }

  // Übersichtskarte: 1 Bildpunkt je Feld-Schritt
  map(G, c, mx, my, step, P) {
    const w = c.width, h = c.height, g = c.getContext('2d'), im = g.createImageData(w, h), rgb = this._rgb ??= TER.map(q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = Math.floor(mx + (i - w / 2) * step), y = Math.floor(my + (j - h / 2) * step), o = (j * w + i) * 4; let q = [18, 12, 24]; if (G.seen(x, y)) { const t = G.world.at(x, y); q = rgb[t.t]; if (t.d && t.d !== 'wood' && (G.s.dep[x + ',' + y] || 0) < t.a) { const k = RES[t.d].color; q = this['_' + k] ??= [1, 3, 5].map(n => parseInt(k.slice(n, n + 2), 16)); } } im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = 255; }
    g.putImageData(im, 0, 0); const to = (x, y) => [(x - mx) / step + w / 2, (y - my) / step + h / 2];
    g.fillStyle = '#fff4dc'; for (const b of G.s.b) { const [x, y] = to(b.x, b.y), d = BLD[b.k]; g.fillRect(x, y, Math.max(2, d.w / step), Math.max(2, d.h / step)); }
    const R = Math.max(w, h) * step / 2; if (R < 700) for (const r of G.world.ruinsIn(mx - R, my - R, mx + R, my + R)) if (!G.s.ruins[r.key] && G.seen(r.x, r.y)) { const [x, y] = to(r.x, r.y); g.fillStyle = '#c8b4ff'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); g.strokeStyle = '#1a1020'; g.lineWidth = 1; g.stroke(); }
    const [px, py] = to(P.x, P.y); g.fillStyle = '#d8f05a'; g.strokeStyle = '#1a1020'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 5, 0, 7); g.fill(); g.stroke();
  }
}
NX.View = View;
})();
