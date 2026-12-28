// Welterzeugung: jede Kachel ist eine reine Funktion aus (Startwert, x, y) und damit nach dem Laden identisch.
(() => {
const NX = globalThis.NX;
const C = NX.CHUNK = 32;
NX.TERRAIN = [
  { name: 'Tiefes Wasser', c: '#27485c' }, { name: 'Wasser', c: '#37687c' }, { name: 'Sand', c: '#b59d72' },
  { name: 'Ebene', c: '#7c7f51' }, { name: 'Wald', c: '#54683f' }, { name: 'Felsland', c: '#77706a' },
  { name: 'Gebirge', c: '#544f54' }, { name: 'Aschefeld', c: '#5f5450' }, { name: 'Vulkanboden', c: '#4a3231' },
  { name: 'Kristallsteppe', c: '#6b6484' }, { name: 'Kosmische Narbe', c: '#342a52' },
];
NX.DEP = [null, 'wood', 'fiber', 'scrap', 'sand', 'clay', 'stone', 'limestone', 'ironOre', 'copperOre', 'coal', 'salt', 'bauxite', 'sulfur',
  'goldOre', 'lithium', 'quartz', 'oil', 'titaniumOre', 'uraniumOre', 'lumen', 'quantumCrystal', 'stardust', 'darkMatter'];
const DI = Object.fromEntries(NX.DEP.map((k, i) => [k, i]));

const hash = (s, x, y, k = 0) => {
  let h = (s ^ Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};
NX.hash = hash;
const noise = (s, x, y, k) => {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(s, xi, yi, k), b = hash(s, xi + 1, yi, k), c = hash(s, xi, yi + 1, k), d = hash(s, xi + 1, yi + 1, k);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
NX.noise = noise;
const fbm = (s, x, y, k) => noise(s, x, y, k) * .55 + noise(s, x * 2.1, y * 2.1, k + 1) * .3 + noise(s, x * 4.3, y * 4.3, k + 2) * .15;

// Vorgegebener Startbereich: alle Grundstoffe liegen erreichbar um den Ursprung. [Vorkommen, x, y, Radius]
const START = [['wood', -9, -3, 3.4], ['wood', 3, -11, 3], ['stone', 6, 3, 2.4], ['fiber', -3, 6, 2.6], ['scrap', 9, -5, 2.6], ['ironOre', 14, 7, 2.8],
  ['copperOre', -14, 8, 2.8], ['coal', 2, 14, 2.8], ['clay', -8, 13, 2.3], ['sand', 13, 14, 2.6], ['limestone', -15, -9, 2.4], ['salt', 17, -3, 2]];

// Fundtabelle: [Vorkommen, Gewicht, Mindestentfernung, bevorzugtes Gelände]
const TAB = [['stone', 6, 0], ['ironOre', 8, 0], ['copperOre', 8, 0], ['coal', 7, 0], ['clay', 4, 0], ['limestone', 5, 0], ['salt', 4, 0], ['scrap', 4, 0],
  ['bauxite', 5, 25], ['sulfur', 3, 25], ['quartz', 5, 25], ['goldOre', 3, 35], ['lithium', 3, 35], ['oil', 4, 35], ['titaniumOre', 4, 55], ['uraniumOre', 3, 65],
  ['lumen', 1.5, 65], ['quantumCrystal', 1.2, 90]];

class World {
  constructor(seed) { this.seed = seed | 0; this.chunks = new Map(); }
  terrain(x, y) {
    const s = this.seed, d = Math.hypot(x, y);
    if (d < 23) {
      if (Math.hypot(x + 2, (y + 19) * 1.5) < 4.5) return 1;
      if (d < 19) { const n = noise(s, x / 5, y / 5, 40); return Math.hypot(x + 9, y + 3) < 5 || Math.hypot(x - 3, y + 11) < 4 ? 4 : Math.hypot(x - 9, y + 5) < 5 ? 7 : n > .72 ? 5 : n < .2 ? 7 : 3; }
    }
    const e = fbm(s, x / 46, y / 46, 1), m = fbm(s, x / 38, y / 38, 11), h = fbm(s, x / 60, y / 60, 21), c = noise(s, x / 34, y / 34, 31);
    if (e < .3) return 0; if (e < .37) return 1; if (e < .4) return 2;
    if (d > 70 && c > .86) return 10;
    if (e > .7) return 6;
    if (h > .66) return d > 30 && h > .7 ? 8 : 7;
    if (d > 45 && h < .3) return 9;
    if (e > .61) return 5;
    if (m > .54) return 4; if (m < .36) return h > .5 ? 7 : 2;
    return 3;
  }
  // Je 11×11-Region höchstens ein Vorkommen; der Mittelpunkt ist zufällig, aber fest.
  field(rx, ry) {
    const s = this.seed, x = rx * 11 + 2 + Math.floor(hash(s, rx, ry, 51) * 7), y = ry * 11 + 2 + Math.floor(hash(s, rx, ry, 52) * 7);
    const d = Math.hypot(x, y);
    if (d < 21 || hash(s, rx, ry, 53) > .62) return null;
    const t = this.terrain(x, y); let id;
    if (t === 10) id = hash(s, rx, ry, 54) < .7 ? 'stardust' : 'darkMatter';
    else {
      const tab = TAB.filter(r => d >= r[2]).map(([k, w]) => [k, w * (t === 8 && k === 'sulfur' ? 9 : t === 9 && 'quartz lumen quantumCrystal'.includes(k) ? 6 : t === 7 && k === 'scrap' ? 6 : t === 2 && 'oil lithium salt'.includes(k) ? 3 : 1)]);
      let q = hash(s, rx, ry, 54) * tab.reduce((a, r) => a + r[1], 0);
      for (const [k, w] of tab) { id = k; if ((q -= w) < 0) break; }
    }
    return { x, y, r: 1.8 + hash(s, rx, ry, 55) * 2, id };
  }
  gen(cx, cy) {
    const s = this.seed, ter = new Uint8Array(C * C), dep = new Uint8Array(C * C), amt = new Uint32Array(C * C), x0 = cx * C, y0 = cy * C, fields = [];
    for (let ry = Math.floor((y0 - 4) / 11); ry <= Math.floor((y0 + C + 4) / 11); ry++) for (let rx = Math.floor((x0 - 4) / 11); rx <= Math.floor((x0 + C + 4) / 11); rx++) { const f = this.field(rx, ry); if (f) fields.push(f); }
    for (const [id, x, y, r] of START) fields.push({ id, x, y, r });
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
      const x = x0 + i, y = y0 + j, k = j * C + i, t = ter[k] = this.terrain(x, y), q = hash(s, x, y, 60), dist = Math.hypot(x, y);
      if (t < 2) continue;
      let id = null;
      for (const f of fields) if (Math.hypot(x - f.x, y - f.y) < f.r - q * .9) { id = f.id; break; }
      if (!id) { if (t === 4 && q < .55) id = 'wood'; else if (t === 3 && q < .05) id = 'fiber'; else if (t === 2 && q < .22) id = 'sand'; else if (t === 7 && q < .05) id = 'scrap'; else if (t === 5 && q < .1) id = 'stone'; }
      if (!id) continue;
      const base = { wood: 60, fiber: 40, scrap: 80 }[id] || (NX.RES[id].rar > 6 ? 250 : 450);
      dep[k] = DI[id]; amt[k] = Math.round(base * (.7 + hash(s, x, y, 61) * .6) * (1 + dist / 60));
    }
    return { ter, dep, amt };
  }
  chunk(cx, cy) {
    const k = cx + ',' + cy; let c = this.chunks.get(k);
    if (!c) { c = this.gen(cx, cy); this.chunks.set(k, c); if (this.chunks.size > 900) this.chunks.delete(this.chunks.keys().next().value); }
    return c;
  }
  at(x, y) {
    const cx = Math.floor(x / C), cy = Math.floor(y / C), c = this.chunk(cx, cy), k = (y - cy * C) * C + x - cx * C;
    return { t: c.ter[k], d: NX.DEP[c.dep[k]], a: c.amt[k] };
  }
  // Ruinen: je 18×18-Region
  ruin(rx, ry) {
    const s = this.seed;
    if (rx === 0 && ry === -1) return { x: 7, y: -7, type: 2, key: '0,-1' };
    if (hash(s, rx, ry, 71) > .42) return null;
    const x = rx * 18 + 2 + Math.floor(hash(s, rx, ry, 72) * 14), y = ry * 18 + 2 + Math.floor(hash(s, rx, ry, 73) * 14), t = this.terrain(x, y);
    if (t < 2 || t === 6) return null;
    return { x, y, type: t === 10 ? 5 : Math.floor(hash(s, rx, ry, 74) * 5), key: rx + ',' + ry };
  }
  ruinsIn(x0, y0, x1, y1) {
    const o = [];
    for (let ry = Math.floor(y0 / 18); ry <= Math.floor(y1 / 18); ry++) for (let rx = Math.floor(x0 / 18); rx <= Math.floor(x1 / 18); rx++) { const r = this.ruin(rx, ry); if (r) o.push(r); }
    return o;
  }
}
NX.World = World;
})();
