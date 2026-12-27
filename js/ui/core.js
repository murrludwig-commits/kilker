// Kleine Oberflächenschicht: HTML-Vorlagen mit Bindungen, die pro Takt nur geänderte Texte anfassen
export const $ = s => document.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let cur = null;
export const t = f => { cur.push([f, undefined, null]); return `<span data-b="${cur.length - 1}"></span>`; };        // Text
export const dis = f => { cur.push([f, undefined, (el, v) => { el.setAttribute('aria-disabled', v); el.classList.toggle('off', v); }]); return ` data-b="${cur.length - 1}"`; }; // gesperrt
export const css = (k, f) => { cur.push([f, undefined, (el, v) => el.style.setProperty(k, v)]); return ` data-b="${cur.length - 1}"`; };
export const on = (cls, f) => { cur.push([f, undefined, (el, v) => el.classList.toggle(cls, !!v)]); return ` data-b="${cur.length - 1}"`; };
export const attr = (k, f) => { cur.push([f, undefined, (el, v) => { el[k] = v; }]); return ` data-b="${cur.length - 1}"`; };
export const bar = (f, c = '') => `<i class="bar ${c}"><b${css('--p', () => Math.max(0, Math.min(1, f() || 0)).toFixed(3))}></b></i>`;
export class View {
  constructor(el) { this.el = el; this.b = []; this.key = null; }
  render(fn, key) {
    if (key !== undefined && key === this.key) return this.update();
    this.key = key; cur = []; const html = fn(); this.b = cur; cur = null;
    // mehrere Bindungen je Element: Attribute zusammenfassen
    const map = []; let n = 0;
    this.el.innerHTML = html.replace(/<([a-z]+)([^>]*\sdata-b="\d+"[^>]*)>/g, (m, tag, a) => { const ids = [...a.matchAll(/\sdata-b="(\d+)"/g)].map(x => +x[1]); map.push(ids); return `<${tag}${a.replace(/\sdata-b="\d+"/g, '')} data-n="${n++}">`; });
    for (const el of this.el.querySelectorAll('[data-n]')) for (const i of map[+el.dataset.n]) this.b[i].push(el);
    this.update();
  }
  update() {
    for (const b of this.b) { const v = b[0](); if (v !== b[1]) { b[1] = v; b[2] ? b[2](b[3], v) : (b[3].textContent = v); } }
  }
}
export function toast(msg, cls = '') {
  const box = $('#toasts'), d = document.createElement('div'); d.className = 'toast ' + cls; d.textContent = msg; box.append(d);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => d.remove(), 3200);
}
export function dialog(title, html, btns = [['Schließen', null]]) {
  const d = $('#dlg'); d.innerHTML = `<h2>${esc(title)}</h2><div class="dbody">${html}</div><div class="row end">${btns.map((b, i) => `<button class="btn ${b[2] || ''}" data-i="${i}">${esc(b[0])}</button>`).join('')}</div>`;
  d.onclick = e => { const b = e.target.closest('button[data-i]'); if (b) { const f = btns[b.dataset.i][1]; if (f?.(d) !== false) d.close(); } else if (e.target === d) d.close(); };
  if (!d.open) d.showModal();
  return d;
}
