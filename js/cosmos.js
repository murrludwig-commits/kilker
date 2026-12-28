// Kosmos: Galaxien, Sternsysteme und Planeten entstehen wie die Welt aus dem Startwert. Gespeichert wird nur, was der Spieler verändert.
(() => {
const { NX } = globalThis, { hash, RES, BLD } = NX;
NX.PT = {
  rock: ['Gesteinswelt', '#a08a78', { ironOre: 3, stone: 4, bauxite: 2 }, .45], metal: ['Metallwelt', '#9aa4b4', { titaniumOre: 2, ironOre: 3, goldOre: 1 }, .2],
  ocean: ['Ozeanwelt', '#4a90c8', { water: 6, food: 3, salt: 1 }, .85], jungle: ['Dschungelwelt', '#58a060', { food: 4, wood: 4, biomass: 4 }, 1],
  desert: ['Wüstenwelt', '#d0a868', { sand: 4, quartz: 3, lithium: 1.5 }, .5], ice: ['Eiswelt', '#b8d8e8', { water: 4, hydrogen: 3, deuterium: .4 }, .3],
  lava: ['Lavawelt', '#d05838', { sulfur: 3, copperOre: 3, uraniumOre: 1 }, .1], gas: ['Gasriese', '#d8a070', { hydrogen: 6, deuterium: 1, fuel: 1.5 }, 0],
  crystal: ['Kristallwelt', '#b088e0', { quantumCrystal: .8, lumen: 1, quartz: 2 }, .2], anomaly: ['Anomalie', '#5a4090', { stardust: 1.2, darkMatter: .6 }, 0],
};
const W = { rock: 5, metal: 3, ocean: 2, jungle: 1.5, desert: 3, ice: 3, lava: 3, gas: 3, crystal: 1, anomaly: 1 };
const A = ['Ve', 'Ar', 'Tau', 'Ori', 'Kel', 'Nym', 'Sol', 'Xan', 'Ely', 'Mor', 'Cas', 'Dra', 'Pyr', 'Lum'], B = ['ra', 'dos', 'nis', 'thea', 'mar', 'lion', 'via', 'kar', 'zen', 'phe'], R = ['I', 'II', 'III', 'IV', 'V'];
NX.CIV = [[0, 'Außenposten'], [50, 'Siedlung'], [400, 'Kolonie'], [2000, 'Nation'], [10000, 'Planetare Zivilisation'], [100000, 'Interstellare Zivilisation'], [1e6, 'Galaktische Zivilisation'], [1e8, 'Universelle Zivilisation']];
NX.civ = p => NX.CIV.reduce((a, c) => p >= c[0] ? c[1] : a, NX.CIV[0][1]);

const cache = {};
const cosmos = NX.cosmos = {
  SYS: 14, NEED: 6, LVL: 3,
  galaxy(seed, g) {
    const k = seed + ':' + g; if (cache[k]) return cache[k]; const h = (i, n) => hash(seed ^ 0x5bd1e995, g, i, n), nm = (i, n) => A[Math.floor(h(i, n) * A.length)] + B[Math.floor(h(i, n + 1) * B.length)];
    const sys = [];
    for (let i = 0; i < this.SYS; i++) {
      const t = i / this.SYS, a = t * 7.5 + (i % 2) * Math.PI + h(i, 3) * .5, r = .16 + t * .74, n = 2 + Math.floor(h(i, 4) * 4), pl = []; let name = nm(i, 10); for (let z = 1; sys.some(q => q.name === name); z++) name = nm(i, 200 + z * 2);
      for (let p = 0; p < n; p++) {
        let q = h(i, 20 + p) * Object.values(W).reduce((x, y) => x + y), ty = 'rock'; for (const w in W) { ty = w; if ((q -= W[w]) < 0) break; }
        if (g === 0 && i === 0) ty = ['metal', 'ice', 'jungle'][p] || ty; if (g === 0 && i === 1 && p === 0) ty = 'anomaly'; if (g === 0 && i === 2 && p === 0) ty = 'crystal';
        pl.push({ id: `${g}.${i}.${p}`, name: name + ' ' + R[p], ty, size: .6 + h(i, 40 + p) * 1.2, rich: (.7 + h(i, 60 + p) * .8) * (1 + g * .35) });
      }
      sys.push({ id: g + '.' + i, name, x: Math.cos(a) * r, y: Math.sin(a) * r * .8, hue: ['#ffd9a0', '#fff2dc', '#a8c8ff', '#ff9a78'][Math.floor(h(i, 5) * 4)], dist: Math.round((60 + i * 25) * (1 + g * .2)), pl });
    }
    return cache[k] = { name: g ? nm(99, 70) + '-Galaxie' : 'Heimatgalaxie', sys, tilt: h(98, 1) * 6 };
  },
  cur(G) { return this.galaxy(G.s.seed, G.s.cos.gal); },
  ready(G) { return G.s.b.some(b => BLD[b.k].observe && b.c >= 1 && G.powF(b, BLD[b.k]) > .5); },
  ports(G) { return G.s.b.filter(b => BLD[b.k].port && b.c >= 1 && b.on && b.ln && G.powF(b, BLD[b.k]) > .5); },
  planet(G, id) { const [g, i, p] = id.split('.').map(Number); return this.galaxy(G.s.seed, g).sys[i].pl[p]; },
  col(G, id) { const [g, i, p] = id.split('.'); return G.s.cos.sys[g + '.' + i]?.c?.[p]; },
  colonies(G, g) { const o = []; for (const k in G.s.cos.sys) if (g == null || k.startsWith(g + '.')) for (const p in G.s.cos.sys[k].c || {}) o.push([k + '.' + p, G.s.cos.sys[k].c[p]]); return o; },
  probe(G, sid) {
    const c = G.s.cos, i = +sid.split('.')[1], sy = this.cur(G).sys[i]; if (c.sys[sid] || c.fl.some(f => f.to === sid && f.k === 'probe')) return 'Schon unterwegs oder erforscht';
    if (!this.ports(G).length) return 'Kein betriebsbereiter Raumhafen'; if (!G.pay({ probe: 1 })) return 'Keine Sonde vorhanden. Baue sie in der Raumschiffwerft';
    c.fl.push({ k: 'probe', to: sid, t: sy.dist, T: sy.dist }); G.s.stat.probes++; return null;
  },
  settle(G, pid) {
    const c = G.s.cos, i = +pid.split('.')[1], sy = this.cur(G).sys[i]; if (this.col(G, pid) || c.fl.some(f => f.to === pid)) return 'Bereits kolonisiert oder unterwegs';
    if (!this.ports(G).length) return 'Kein betriebsbereiter Raumhafen'; if (!G.pay({ colonyPod: 1 })) return 'Kein Kolonieschiff vorhanden. Baue es in der Raumschiffwerft';
    c.fl.push({ k: 'colony', to: pid, t: sy.dist * 1.5, T: sy.dist * 1.5 }); return null;
  },
  upCost(l) { const f = Math.pow(1.7, l - 1), o = { beam: 40, concrete: 100, machinePart: 25, processor: 6 }; if (l > 3) o.composite = 15; if (l > 6) o.superconductor = 12; const r = {}; for (const k in o) r[k] = Math.ceil(o[k] * f); return r; },
  upgrade(G, pid) { const c = this.col(G, pid); if (!c) return 'Keine Kolonie'; const k = this.upCost(c.l); if (!this.ports(G).length) return 'Kein betriebsbereiter Raumhafen'; if (!G.pay(k)) return 'Baumaterial fehlt'; c.l++; return null; },
  terraCost(c) { const f = 1 + c.tf * 10; return { water: Math.round(300 * f), biomass: Math.round(200 * f), glass: Math.round(60 * f) }; },
  terra(G, pid) { const c = this.col(G, pid); if (!c) return 'Keine Kolonie'; if (c.tf >= 1) return 'Vollständig umgeformt'; if (this.planet(G, pid).ty === 'gas') return 'Gasriesen besitzen keine Oberfläche'; if (!this.ports(G).length) return 'Kein betriebsbereiter Raumhafen'; if (!G.pay(this.terraCost(c))) return 'Material für die Umformung fehlt'; c.tf = Math.min(1, +(c.tf + .1).toFixed(2)); return null; },
  popCap(G, pid) { const p = this.planet(G, pid), c = this.col(G, pid), hab = Math.min(1, NX.PT[p.ty][3] + c.tf); return Math.round(120 * p.size * hab * hab * Math.pow(c.l, 1.8)); },
  yield(G, pid) { const p = this.planet(G, pid), c = this.col(G, pid), o = {}, f = p.rich * p.size * Math.pow(c.l, 1.25) * .22 * (1 + .12 * G.inf('infSpace')) * (1 + G.s.cos.bonus) * (1 + Math.min(1, c.p / 5000)); for (const r in NX.PT[p.ty][2]) o[r] = NX.PT[p.ty][2][r] * f; return o; },
  cargo(G) { return this.ports(G).reduce((a, b) => a + BLD[b.k].port * 10 * (1 + .6 * (b.l - 1)), 0) * (1 + .12 * G.inf('infSpace')); },
  pop(G) { let n = 0; for (const [, c] of this.colonies(G)) n += c.p; return n; },
  goal(G) { const g = G.s.cos.gal, n = this.colonies(G, g).filter(([, c]) => c.l >= this.LVL).length, nx = G.s.b.some(b => BLD[b.k].nexus && b.c >= 1 && G.powF(b, BLD[b.k]) > .5); return { n, need: this.NEED, nexus: nx, cost: { dimCore: 5 * (g + 1), nexusSeed: g ? 1 : 0 }, ok: n >= this.NEED && nx }; },
  link(G) {
    const q = this.goal(G), c = { ...q.cost }; if (!c.nexusSeed) delete c.nexusSeed; if (!q.ok) return 'Bedingungen noch nicht erfüllt'; if (!G.pay(c)) return 'Dimensionskerne oder Nexus-Samen fehlen';
    G.s.cos.gal++; G.s.cos.bonus = +(G.s.cos.bonus + .25).toFixed(2); G.emit('big', `Galaxie vernetzt! Alle Anlagen arbeiten dauerhaft 25 % schneller. Neue Galaxie: ${this.cur(G).name}`); return null;
  },
  tick(G, dt) {
    const c = G.s.cos;
    for (const f of c.fl) f.t -= dt;
    for (const f of c.fl.filter(f => f.t <= 0)) {
      const [g, i, p] = f.to.split('.'), sid = g + '.' + i;
      if (f.k === 'probe') { c.sys[sid] = { c: {} }; const sy = this.galaxy(G.s.seed, +g).sys[+i]; G.addRp(2000 * (1 + +g)); G.emit('good', `System ${sy.name} erforscht: ${sy.pl.length} Planeten entdeckt`); }
      else { (c.sys[sid] ??= { c: {} }).c[p] = { l: 1, tf: 0, p: 10, a: {} }; G.emit('good', `Kolonie auf ${this.planet(G, f.to).name} gegründet`); }
    }
    if (c.fl.some(f => f.t <= 0)) c.fl = c.fl.filter(f => f.t > 0);
    const cs = this.colonies(G); if (!cs.length) return;
    c._t = (c._t || 0) + dt; if (c._t < 1) return; const d = c._t; c._t = 0;
    const port = this.ports(G)[0], cap = this.cargo(G); let sum = 0; const ys = cs.map(([id, q]) => { const y = this.yield(G, id); for (const r in y) sum += y[r]; return [id, q, y]; });
    const f = sum > cap ? cap / sum : 1; this.use = { sum, cap };
    for (const [id, q, y] of ys) {
      const mx = Math.max(10, this.popCap(G, id)); q.p += (mx - q.p) * Math.min(1, d * .003); G.addRp(q.p * .004 * d);
      if (port) for (const r in y) { q.a[r] = Math.min(500, (q.a[r] || 0) + y[r] * f * d); const n = Math.floor(q.a[r]); if (n > 0) { const left = G.put(port.ln, r, Math.min(n, G.room(port.ln, r))); const got = Math.min(n, n - left); q.a[r] -= got; if (got) G.count(r, got, true); } }
    }
  },
};
})();
