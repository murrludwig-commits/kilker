// Effekte über der Oberfläche: Kaufimpuls, Reset-Sequenz, Freischaltung, Relikt-Enthüllung
import { $, esc } from './core.js';
import { relicSvg } from './art.js';
import { RARITIES } from '../data/relics.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const still = () => calm.matches;

export function buyFx(rect, label) { // Funken und Zahl am gedrückten Knopf
  if (still()) return;
  const box = $('#sparks'); if (box.children.length > 60) return;
  const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
  const add = (cls, txt, frames, ms) => { const e = document.createElement('i'); e.className = cls; e.textContent = txt; e.style.left = x + 'px'; e.style.top = y + 'px'; box.append(e); e.animate(frames, { duration: ms, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => e.remove(); };
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + Math.random() * .6, sx = Math.cos(a) * rect.width * .5, sy = Math.sin(a) * rect.height * .5, f = 1.45 + Math.random() * .5; add('sp', '', [{ transform: `translate(${sx}px,${sy}px) scale(1)`, opacity: 1 }, { transform: `translate(${sx * f}px,${sy * f + 8}px) scale(0)`, opacity: 0 }], 420 + Math.random() * 200); }
  if (label) add('pl', label, [{ transform: 'translate(-50%,-60%) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-150%) scale(1.1)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-260%) scale(1)', opacity: 0 }], 850);
}

let busy = false;
export const playing = () => busy;
const KINDS = { rebirth: { ms: 1500, n: 160, spin: 2.4 }, prestige: { ms: 2100, n: 280, spin: .5 }, ascend: { ms: 2700, n: 420, spin: 0 } };
export function sequence(kind, colors, action, text) { // action läuft im hellsten Moment
  if (still() || document.hidden) { action(); return; }
  if (busy) return; busy = true;
  const { ms, n, spin } = KINDS[kind], box = $('#fx'); box.hidden = false; box.className = 'seq ' + kind; box.innerHTML = '<canvas></canvas><div class="white"></div><div class="say"></div>';
  const cv = box.firstChild, x = cv.getContext('2d'), d = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight, M = Math.hypot(W, H) / 2; cv.width = W * d; cv.height = H * d; x.scale(d, d); x.lineCap = 'round';
  const P = Array.from({ length: n }, (_, i) => ({ a: Math.random() * 6.283, r: .15 + Math.random() * 1.1, w: .7 + Math.random() * 2.4, s: .5 + Math.random(), c: ['#ffffff', colors.a, colors.b][i % 3] })), mid = ms * .52, white = box.querySelector('.white');
  const t0 = performance.now();
  setTimeout(() => { action(); const s = box.querySelector('.say'), [h, p] = text(); s.innerHTML = `<b>${esc(h)}</b><span>${esc(p)}</span>`; s.classList.add('go'); }, mid);
  const end = () => { box.hidden = true; box.innerHTML = ''; busy = false; };
  setTimeout(end, ms + 700);
  (function f(now) {
    if (box.hidden || !cv.isConnected) return;
    const e = now - t0, u = Math.min(1, Math.max(0, e / mid)), v = Math.max(0, (e - mid) / (ms - mid)); x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
    for (const p of P) { // erst einsaugen, dann hinausschleudern
      const k = v ? .02 + v * v * 2.2 * p.s : p.r * (1 - u ** 3), l = v ? .05 + v * .5 : .02 + u * u * .16, a = p.a + (v ? 0 : u * u * spin * (1.4 - p.r * .5)), c = Math.cos(a), s = Math.sin(a); x.globalAlpha = v ? Math.max(0, 1 - v) : Math.min(1, u * 2); x.strokeStyle = p.c; x.lineWidth = p.w;
      x.beginPath(); x.moveTo(W / 2 + c * k * M, H / 2 + s * k * M); x.lineTo(W / 2 + c * (k + l) * M, H / 2 + s * (k + l) * M); x.stroke();
    }
    white.style.opacity = v ? Math.max(0, 1 - v * 2.2) : u ** 5; box.style.setProperty('--dim', v ? Math.max(0, .85 - v * .85) : u * .85);
    if (e < ms + 700) requestAnimationFrame(f);
  })(t0);
}

const queue = []; let showing = false;
function next() {
  const j = queue.shift(); if (!j) { showing = false; return; } showing = true;
  const e = document.createElement('div'); e.className = 'stagecard ' + j.cls; e.style.cssText = j.style; e.innerHTML = j.html; document.body.append(e);
  let done = false; const off = () => { if (done) return; done = true; e.classList.add('out'); setTimeout(() => { e.remove(); next(); }, still() ? 0 : 260); }; e.onclick = off; setTimeout(off, j.ms);
}
const push = j => { if (queue.length > 3) queue.shift(); queue.push(j); if (!showing) next(); };
export const unlockCard = d => push({ cls: 'unl', ms: 2300, style: `--h:${d.hue}`, html: `<div class="tile big"><i>${d.id}</i><b>${d.sym}</b></div><div><small>Neue Abteilung</small><strong>${esc(d.name)}</strong><span>${esc(d.text)}</span></div>` });
export const relicCard = r => push({ cls: 'rel', ms: 2600, style: `--c:${RARITIES[r.r].color}`, html: `<div class="rays"></div>${relicSvg(r)}<strong>${esc(r.name)}</strong><span>${RARITIES[r.r].name}</span>` });
