// Urenergie-Skilltree: endloses Atommodell. Jede Bahn hat sechs Felder und ist teurer als die davor.
// Die ersten drei Bahnen sind fest, alle weiteren mischt jeder Durchlauf neu (seed).
export const SLOTS = 6, NEED = 3; // so viele Felder einer Bahn öffnen die nächste
export const ringCost = k => 1.1 + k + .035 * k * k; // log10 Urenergie
export const ringStep = k => ringCost(k + 1) - ringCost(k);
const num = x => (x < 100 ? +x.toPrecision(2) : Math.round(+x.toPrecision(2)));
const up = l => num(10 ** Math.min(290, l));
const MAKE = { // Art: [Name, Gewicht, ab Bahn, (Bahn, Schritt, Zufall, Verstärkung) => Wirkung]
  all: ['Urkraft', 0, 0, (k, s, r, g) => `all*${num(up(.05 + .085 * s) * g)}`],
  plant: ['Anlage', 0, 0, (k, s, r, g, t) => `p${t + 1}*${num(up(.2 + .1 * s) * g)}`],
  click: ['Klickkraft', 10, 0, (k, s, r, g) => `click*${num(up(.25 + .05 * s) * g)}`],
  cps: ['Impuls', 5, 0, (k, s, r, g) => `cps=${+(.01 * g).toFixed(2)}`],
  crit: ['Volltreffer', 6, 3, (k, s, r, g) => `crit=${+(.01 * g).toFixed(2)} critx=${2 * g}`],
  dept: ['Abteilung', 14, 4, (k, s, r, g, t, d) => `d${d}*${num(up(.2 + .1 * s) * g)}`],
  res: ['Ressourcen', 6, 6, (k, s, r, g) => `res*${num(1.25 * g)}`],
  cost: ['Billiger bauen', 8, 4, (k, s, r, g) => `cost*${num(up(.1 + .07 * s) * g)}`],
  rcost: ['Labor', 4, 9, (k, s, r, g) => `rcost*${num(1.5 * g)}`],
  syn: ['Zusammenspiel', 5, 8, (k, s, r, g) => `syn=${+(.01 * g).toFixed(2)}`],
  off: ['Nachtschicht', 3, 5, (k, s, r, g) => `off+${+(.1 * g).toFixed(1)} offh=${.5 * g}`],
  speed: ['Zeitraffer', 4, 7, (k, s, r, g) => `speed*${g > 1 ? 1.08 : 1.015}`],
  mgr: ['Führung', 4, 7, (k, s, r, g) => `mgr+${+(.2 * g).toFixed(1)}`],
  fus: ['Maschinenöl', 4, 9, (k, s, r, g) => `fus+${+(.2 * g).toFixed(1)}`],
  luck: ['Fundglück', 4, 8, (k, s, r, g) => `luck+${+(.05 * g).toFixed(2)}`],
  gp: ['Geschenk: Anlagen', 4, 3, () => ''], gt: ['Geschenk: Zeit', 4, 3, () => ''], gr: ['Geschenk: Relikt', 3, 6, () => ''],
};
export const GIFTS = { gp: 'Sofort 10 Stück deiner besten Anlage', gt: 'Sofort 10 Minuten Produktion', gr: 'Sofort ein zufälliges Relikt, höchstens alle 5 Minuten' };
const FIRST = [['click', 'all', 'p0', 'click', 'all', 'cps'], ['all', 'p0', 'click', 'p1', 'all', 'cps'], ['all', 'p1', 'click', 'cost', 'p0', 'gt']];
const rnd = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
let cacheSeed = null, cache = [];
// plants: log10-Grundpreise der Urenergie-Anlagen, depts: Größenordnung, ab der eine Abteilung sinnvoll ist
export function ring(seed, k, plants, depts) {
  if (seed !== cacheSeed) { cacheSeed = seed; cache = []; }
  if (cache[k]) return cache[k];
  const R = rnd(seed * 7919 + k * 104729 + 17), s = ringStep(k), c = ringCost(k), usable = plants.filter(x => x <= c + 1).length || 1, open = depts.map((u, i) => [i + 1, u]).filter(([d, u]) => d > 1 && u <= c), used = {};
  const list = Array.from({ length: SLOTS }, (_, i) => {
    let t, plant = Math.max(0, usable - 1 - Math.floor(R() ** 2 * Math.min(4, usable)));
    if (k < 3) { t = FIRST[k][i]; if (/^p\d/.test(t)) { plant = +t[1]; t = 'plant'; } }
    else if (i === 0) t = 'all'; else if (i === 3) t = 'plant';
    else { const pool = Object.entries(MAKE).filter(([id, m]) => m[1] && k >= m[2] && !used[id] && (id !== 'dept' || open.length)); let w = R() * pool.reduce((a, x) => a + x[1][1], 0); t = pool.find(x => (w -= x[1][1]) < 0)?.[0] || 'click'; }
    if (t !== 'dept') used[t] = 1;
    const gift = t in GIFTS, gold = !gift && k >= 3 && R() < .05, d = open.length ? open[Math.floor(R() * open.length)][0] : 2;
    return { k, i, t, gift, gold, max: gift || gold ? 1 : 3, name: MAKE[t][0], fx: MAKE[t][3](k, s, R, gold ? 5 : 1, plant, d), c: c + i * .07 * s + (gold ? .2 * s : 0), lg: s * .55, plant, dept: d };
  });
  return cache[k] = list;
}
