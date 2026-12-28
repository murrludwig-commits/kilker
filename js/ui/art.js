// SVG-Grafik: Menüsymbole, erzeugte Reliktbilder, Maschinen
import { RARITIES } from '../data/relics.js';
const I = {
  star: '<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-20 12 12)"/><circle cx="21" cy="8.500" r="1.500"/>',
  bank: '<path d="M3 9l9-6 9 6zM5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>', coin: '<circle cx="12" cy="12" r="9"/><path d="M14.500 9a3.500 3.500 0 1 0 0 6"/>', ship: '<path d="M12 2c4 3 5 8 5 12l3 4h-5l-3 4-3-4H4l3-4c0-4 1-9 5-12z"/><circle cx="12" cy="10" r="2"/>', paw: '<ellipse cx="12" cy="16" rx="5" ry="4"/><circle cx="5.500" cy="10.500" r="2"/><circle cx="9.500" cy="6" r="2"/><circle cx="14.500" cy="6" r="2"/><circle cx="18.500" cy="10.500" r="2"/>', book: '<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1zM12 5v15"/>',
  home: '<circle cx="12" cy="12" r="3.5"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(35 12 12)"/>', prod: '<path d="M3 21V10l6 4v-4l6 4V5h6v16z"/>', dept: '<path d="M3 5h5v5H3zM16 5h5v5h-5zM3 13h5v6H3zM9.5 13h5v6h-5zM16 13h5v6h-5z"/>',
  up: '<path d="M12 3l7 8h-4v5H9v-5H5zM9 19.500h6"/>', mach: '<circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.600l2.8 2.800M15.6 15.600l2.8 2.800M5.6 18.400l2.8-2.800M15.6 8.400l2.8-2.8"/>', auto: '<rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 4v4M9 13v1M15 13v1M2 12v4M22 12v4"/>',
  rs: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.400a1.5 1.5 0 0 0 1.3-2L14 9V3M7.5 15h9"/>', relic: '<path d="M6 4h12l4 6-10 11L2 10zM2 10h20M9 10l3 11 3-11-3-6z"/>', goal: '<path d="M5 21V4h13l-3 4 3 4H5"/>', rb: '<path d="M20 12a8 8 0 1 1-2.5-5.800M20 3v5h-5"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', pr: '<path d="M12 3l2.6 5.8 6.4.700-4.8 4.3 1.4 6.200L12 16.8 6.4 20l1.4-6.200L3 9.500l6.4-.700z"/>', asc: '<path d="M12 21V8M6 13l6-6 6 6M4 3h16"/>', uni: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>', stat: '<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>', set: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', more: '<path d="M4 6h16M4 12h16M4 18h16"/>',
};
export const icon = n => `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${I[n]}</svg>`;

const poly = (n, r, o = 0, k = 1) => Array.from({ length: n * (k === 1 ? 1 : 2) }, (_, i) => { const m = k === 1 ? n : n * 2, a = i / m * Math.PI * 2 - Math.PI / 2 + o, q = k !== 1 && i % 2 ? r * k : r; return `${(32 + Math.cos(a) * q).toFixed(1)},${(32 + Math.sin(a) * q).toFixed(1)}`; }).join(' ');
const FORMS = [ // a hell, b mittel, c dunkel, s = Zufallswert
  (a, b, c, s) => `<polygon points="${poly(5 + s % 4, 19)}" fill="${c}"/><polygon points="${poly(5 + s % 4, 19)}" fill="none" stroke="${a}" stroke-width="2"/><polygon points="${poly(5 + s % 4, 10, .3)}" fill="${b}"/><path d="M32 13L26 30l6 21" stroke="${a}" fill="none" opacity=".6"/>`,
  (a, b, c, s) => `<circle cx="32" cy="34" r="14" fill="none" stroke="${b}" stroke-width="${4 + s % 4}"/><circle cx="32" cy="34" r="14" fill="none" stroke="${a}" stroke-width="1"/><polygon points="32,8 39,16 32,25 25,16" fill="${a}"/><polygon points="32,8 39,16 32,16" fill="${c}"/>`,
  (a, b, c, s) => `<circle cx="32" cy="32" r="17" fill="${c}"/><ellipse cx="32" cy="32" rx="${8 + s % 8}" ry="17" fill="${b}"/><circle cx="26" cy="25" r="5" fill="${a}" opacity=".8"/><path d="M18 52h28" stroke="${a}" stroke-width="3" stroke-linecap="round"/>`,
  (a, b, c, s) => `<polygon points="${poly(4 + s % 5, 22, 0, .42)}" fill="${b}"/><polygon points="${poly(4 + s % 5, 12, 0, .45)}" fill="${a}"/><circle cx="32" cy="32" r="4" fill="${c}"/>`,
  (a, b, c, s) => `<path d="M24 12h16l-3 9c9 4 12 11 9 21q-3 9-14 9t-14-9c-3-10 0-17 9-21z" fill="${c}" stroke="${a}" stroke-width="1.6"/><path d="M19 ${34 + s % 6}q13 6 26 0q3 15-13 15t-13-15" fill="${b}"/><circle cx="29" cy="42" r="2.5" fill="${a}"/>`,
  (a, b, c) => `<path d="M32 10l18 10v22L32 54 14 42V20z" fill="${c}"/><path d="M32 10l18 10-18 11-18-11z" fill="${a}"/><path d="M32 31v23L14 42V20z" fill="${b}"/><path d="M32 31v23M14 20l18 11 18-11" stroke="#0004" fill="none"/>`,
  (a, b, c, s) => `<path d="M8 32q24-26 48 0q-24 26-48 0z" fill="${c}" stroke="${a}" stroke-width="2"/><circle cx="32" cy="32" r="10" fill="${b}"/><ellipse cx="32" cy="32" rx="${2 + s % 4}" ry="8" fill="#050808"/><circle cx="35" cy="28" r="2" fill="#fff"/>`,
  (a, b, c, s) => `<path d="M46 10C24 14 16 30 18 50c14-4 30-14 28-40z" fill="${b}"/><path d="M44 13C32 24 24 36 14 56" stroke="${a}" stroke-width="2" fill="none"/><path d="M36 21l8 4M30 29l11 6M25 38l10 4" stroke="${c}" stroke-width="${1 + s % 3}"/>`,
  (a, b, c, s) => `<circle cx="32" cy="20" r="10" fill="none" stroke="${b}" stroke-width="5"/><path d="M32 30v24M32 ${42 + s % 3}h9M32 50h7" stroke="${b}" stroke-width="5"/><circle cx="32" cy="20" r="3.5" fill="${a}"/><path d="M29 31v22" stroke="${c}" stroke-width="1.5"/>`,
  (a, b, c, s) => `<path d="M12 46L16 20l9 11 7-17 7 17 9-11 4 26z" fill="${b}"/><path d="M12 46h40v6H12z" fill="${c}"/><circle cx="32" cy="38" r="${3 + s % 3}" fill="${a}"/><circle cx="21" cy="40" r="2" fill="${a}"/><circle cx="43" cy="40" r="2" fill="${a}"/>`,
  (a, b, c) => `<path d="M18 10h28M18 54h28" stroke="${a}" stroke-width="4" stroke-linecap="round"/><path d="M21 13h22q0 12-9 19q9 7 9 19H21q0-12 9-19q-9-7-9-19z" fill="${c}"/><path d="M25 21h14q-2 6-7 10q-5-4-7-10zM24 50q2-8 8-11q6 3 8 11z" fill="${b}"/>`,
  (a, b, c, s) => `<path d="M35 6l5 5-4 27h-8L24 11z" fill="${b}"/><path d="M32 6v32" stroke="${a}" stroke-width="1.5"/><path d="M20 38h24v4H20z" fill="${a}"/><path d="M29 42h6v14h-6z" fill="${c}"/><circle cx="32" cy="57" r="${3 + s % 2}" fill="${a}"/>`,
];
export function relicSvg(r, known = true) {
  const s = (r.id * 7919) % 997, h = (r.id * 47) % 360, F = FORMS[(r.id * 5 + r.r) % FORMS.length], rc = RARITIES[r.r].color;
  const body = known ? F(`hsl(${h} 85% 82%)`, `hsl(${h} 62% 55%)`, `hsl(${(h + 24) % 360} 48% 26%)`, s) : F('#ffffff22', '#ffffff14', '#ffffff0c', s);
  const halo = known && r.r >= 3 ? `<polygon points="${poly(6 + r.r, 30, s, .82)}" fill="${rc}" opacity="${.12 + r.r * .02}"/>` : '';
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${halo}${body}</svg>`;
}
export function gearSvg(hue, tier = 1) {
  const n = 7 + tier % 6, col = l => `hsl(${hue} 45% ${l}%)`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><polygon points="${poly(n, 27, 0, .78)}" fill="${col(52)}"/><circle cx="32" cy="32" r="15" fill="${col(24)}"/><polygon points="${poly(Math.min(9, 2 + tier), 11, 0, tier > 1 ? .5 : .3)}" fill="${col(82)}"/></svg>`;
}
// Emissionsspektrum: jede Abteilung hat ihr eigenes, festes Linienmuster
const specC = new Map();
export function spectrum(id) {
  if (specC.has(id)) return specC.get(id);
  let n = id * 7717 + 13; const r = () => (n = n * 16807 % 2147483647) / 2147483647, L = Array.from({ length: 5 + id % 6 }, r).sort((a, b) => a - b), s = [];
  for (const x of L) { const p = 3 + x * 94, w = .5 + r() * 1.1, c = `hsl(${Math.round(x * 285)} 95% ${62 + r() * 16}%)`; s.push(`linear-gradient(${c},${c}) ${p.toFixed(1)}% 0/${(w * 2).toFixed(1)}px 100% no-repeat`); }
  const v = s.join(','); specC.set(id, v); return v;
}
export const abbr = n => { const w = n.replace(/[^A-Za-zÄÖÜäöüß ]/g, '').split(' '); return w.length > 1 ? w[0][0] + w[w.length - 1][0].toLowerCase() : n.slice(0, 2); };

// Symbole für Skillfelder: das Bild zeigt, was ein Feld tut
const F = {
  all: '<path d="M13 2L5 13h6l-1 9 9-12h-6z"/>', click: '<path d="M9 11V5a2 2 0 0 1 4 0v5l5 1.500c1.500.5 2 1.500 1.700 3L18.500 21H10L5.500 15.500c-1-1.500.8-3 2-2z"/><path d="M5 5L3.500 3.500M11 1.500V.5M17 5l1.500-1.500"/>', cps: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  crit: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/>', plant: '<path d="M4 21V9l5 3V9l5 3V4h5v17z"/><path d="M8 17h2M14 17h2"/>', dept: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>', res: '<path d="M12 2l8 5v10l-8 5-8-5V7z"/><path d="M4 7l8 5 8-5M12 12v10"/>',
  cost: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="8" cy="9" r="1.500"/>', rcost: '<path d="M9 3h6M10 3v6L4.500 19a1.500 1.500 0 0 0 1.300 2h12.400a1.500 1.500 0 0 0 1.300-2L14 9V3"/>', syn: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="8" r="3"/><circle cx="10" cy="18" r="3"/><path d="M8.800 7l6.300.600M7 9l2.200 6M16 10.400l-4 5.200"/>',
  off: '<path d="M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10z"/>', speed: '<path d="M4 5l8 7-8 7zM12 5l8 7-8 7z"/>', mgr: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>', fus: '<circle cx="12" cy="12" r="4"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.500 3.500M15.500 15.500L19 19M5 19l3.500-3.500M15.500 8.500L19 5"/>', luck: '<path d="M12 12c-6 1-8-3-6-5.500S12 6 12 12zM12 12c-1-6 3-8 5.500-6S18 12 12 12zM12 12c6-1 8 3 6 5.500S12 18 12 12zM12 12c1 6-3 8-5.500 6S6 12 12 12z"/>',
  gift: '<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C8 7 6 5 7.500 3.500S12 4 12 7zM12 7c4 0 6-2 4.500-3.500S12 4 12 7z"/>', rbn: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5"/>', start: '<path d="M6 22V3M6 4h12l-3 4 3 4H6"/>', auto: '<rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 4v4M9 13v1M15 13v1M2 12v4M22 12v4"/>',
  orb: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1.200 1.200M16.800 16.800L18 18M6 18l1.200-1.200M16.800 7.200L18 6"/>', time: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>', star: '<path d="M12 3l2.600 5.800 6.400.700-4.800 4.300 1.400 6.200L12 16.800 6.400 20l1.400-6.200L3 9.500l6.400-.700z"/>', two: '<circle cx="9" cy="13" r="6"/><circle cx="18" cy="6" r="3.500"/>', key: '<circle cx="8" cy="15" r="4.500"/><path d="M11.500 11.500L20 3M16 7l3 3M13.500 9.500l2 2"/>', lock: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
};
const FXI = { rbp: 'rbn', rek: 'star', lrb: 'luck', rdis: 'cost', prl: 'star', brk: 'speed', slow: 'time', mem: 'key', dbl: 'click', holdc: 'click', chc: 'crit', critx: 'crit', core2: 'two', eks2: 'orb', orbx: 'orb', eks: 'orb', startb: 'plant', blitz: 'speed', atem: 'time', fav: 'star', aon: 'two', gold: 'star', keepdu: 'lock', autosk: 'auto', autocl: 'auto', autorb: 'auto', autoall: 'auto', autorel: 'auto', autoorb: 'auto', ev: 'star', d15: 'rcost', d16: 'luck' };
export const fxKey = fx => { const k = /^[a-z]+\d*/.exec(fx)?.[0] || 'gift'; return FXI[k] || (F[k] ? k : /^p\d/.test(k) ? 'plant' : /^d\d/.test(k) ? 'dept' : 'all'); };
export const fxIcon = fx => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${F[fxKey(fx)]}</svg>`;
