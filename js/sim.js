// Simulation: kennt weder Bildschirm noch Browser. Eine Instanz = ein Spielstand.
(() => {
const { NX } = globalThis, { RES, REC, BLD, TECH, INF, TOOLS, FORMS } = NX;
NX.VERSION = 1;
NX.DAY = 420; // Sekunden je Tag
const PRIO = ['Hoch', 'Normal', 'Niedrig'];
NX.PRIO = PRIO;

class Game {
  constructor(save) {
    this.s = save;
    this.world = new NX.World(save.seed);
    this.events = []; this.fx = [];
    this.flow = { t: 0, p: {}, c: {}, hist: [] };
    this.occ = new Map(); this.byId = new Map();
    this.reveal = new Set(save.fog); this.fogDirty = true;
    this.work = { bonus: 0, need: 0 };
    this.dirty = true; this.rebuild(); this.look(save.pl.x, save.pl.y, 13);
    for (const b of save.b) if (b.c >= 1) this.lookB(b);
  }
  static fresh(seed, name = 'Neue Welt') {
    return { v: NX.VERSION, name, seed: seed | 0, t: 100, played: 0, created: Date.now(), saved: Date.now(), uid: 1, pl: { x: .5, y: .5, bag: {}, tool: 0 }, b: [], dep: {}, fog: [], ruins: {},
      rp: 0, tech: {}, inf: {}, cur: null, prog: 0, queue: [], pop: 0, mi: 0, contract: null, contracts: 0, limit: {}, keep: {}, stat: { hand: 0, built: 0, made: {}, rp: 0, ruins: 0, probes: 0 }, seen: {}, lore: [], cos: { gal: 0, bonus: 0, sys: {}, fl: [] } };
  }
  static load(json) {
    const d = typeof json === 'string' ? JSON.parse(json) : json, f = Game.fresh(1);
    if (!d || typeof d !== 'object' || !Array.isArray(d.b) || typeof d.seed !== 'number' || !d.pl) throw new Error('Das ist kein gültiger Spielstand.');
    if (d.v > NX.VERSION) throw new Error('Dieser Spielstand stammt aus einer neueren Spielversion.');
    const s = { ...f, ...d, pl: { ...f.pl, ...d.pl }, stat: { ...f.stat, ...d.stat }, cos: { ...f.cos, ...d.cos } };
    s.b = s.b.filter(b => BLD[b.k]);
    return new Game(s);
  }
  toJSON() { this.s.fog = [...this.reveal]; this.s.saved = Date.now(); return this.s; }
  emit(type, text, data) { this.events.push({ type, text, ...data }); if (this.events.length > 60) this.events.shift(); }

  // ───── Forschung & Freischaltung
  has(t) { return !t || !!this.s.tech[t]; }
  inf(k) { return this.s.inf[k] || 0; }
  techState(id) { const t = TECH[id] || INF[id]; if (TECH[id] && this.s.tech[id]) return 'done'; if (t.req.some(r => !this.s.tech[r])) return 'locked'; if (t.pop > this.s.pop) return 'pop'; return 'open'; }
  techCost(id) { return TECH[id] ? TECH[id].rp : NX.infCost(id, this.inf(id)); }
  research(id) {
    const s = this.s, st = this.techState(id);
    if (st !== 'open' || s.cur === id) return false;
    if (s.cur) { if (!s.queue.includes(id) && s.queue.length < 6) s.queue.push(id); } else s.cur = id;
    this.stepResearch(); return true;
  }
  unqueue(id) { const s = this.s; s.queue = s.queue.filter(q => q !== id); if (s.cur === id) { s.rp += s.prog; s.prog = 0; s.cur = s.queue.shift() || null; } }
  addRp(n) { this.s.rp += n; this.s.stat.rp += n; this.stepResearch(); }
  stepResearch() {
    const s = this.s;
    for (let i = 0; i < 20; i++) {
      if (!s.cur) { s.queue = s.queue.filter(q => this.techState(q) !== 'done'); const j = s.queue.findIndex(q => this.techState(q) === 'open'); if (j < 0) return; s.cur = s.queue.splice(j, 1)[0]; }
      const need = this.techCost(s.cur) - s.prog, use = Math.min(need, s.rp); s.rp -= use; s.prog += use;
      if (s.prog < this.techCost(s.cur) - 1e-6) return;
      const id = s.cur; s.cur = null; s.prog = 0;
      if (TECH[id]) { s.tech[id] = 1; this.emit('tech', `Erforscht: ${TECH[id].name}`, { id }); }
      else { s.inf[id] = this.inf(id) + 1; if (id === 'infStore') this.dirty = true; this.emit('tech', `${INF[id].name} Stufe ${s.inf[id]}`, { id }); }
    }
  }

  // ───── Netze (räumlich): Ein Knoten verbindet alles, was sein Umkreis berührt.
  dist(n, b) {
    const cx = n.x + BLD[n.k].w / 2, cy = n.y + BLD[n.k].h / 2, d = BLD[b.k];
    return Math.hypot(Math.max(b.x - cx, 0, cx - b.x - d.w), Math.max(b.y - cy, 0, cy - b.y - d.h));
  }
  // Alle Felder, die eine Fläche berührt. Gebäude dürfen auch zwischen den Rasterlinien stehen (Viertelschritte).
  tiles(x, y, d, m = 0) { const o = []; for (let j = Math.floor(y - m); j < y + d.h + m; j++) for (let i = Math.floor(x - m); i < x + d.w + m; i++) o.push(i + ',' + j); return o; }
  over(x, y, d, m = 0) { const s = new Set(); for (const k of this.tiles(x, y, d, m)) for (const o of this.occ.get(k) || []) { const e = BLD[o.k]; if (o.x < x + d.w + m - 1e-6 && o.x + e.w > x - m + 1e-6 && o.y < y + d.h + m - 1e-6 && o.y + e.h > y - m + 1e-6) s.add(o); } return s; }
  hit(x, y) { return (this.occ.get(Math.floor(x) + ',' + Math.floor(y)) || []).find(b => x >= b.x && y >= b.y && x < b.x + BLD[b.k].w && y < b.y + BLD[b.k].h); }
  rebuild() {
    this.dirty = false; const bs = this.s.b;
    this.occ.clear(); this.byId.clear();
    for (const b of bs) { const d = BLD[b.k]; this.byId.set(b.i, b); for (const k of this.tiles(b.x, b.y, d)) { const l = this.occ.get(k); l ? l.push(b) : this.occ.set(k, [b]); } }
    const make = (key, field) => {
      const nodes = bs.filter(b => b.c >= 1 && BLD[b.k][key]), par = new Map(nodes.map(n => [n, n]));
      const find = n => { while (par.get(n) !== n) { par.set(n, par.get(par.get(n))); n = par.get(n); } return n; };
      for (const b of bs) b[field] = null;
      const cover = new Map();
      for (const n of nodes) { const r = BLD[n.k][key]; for (const b of bs) { if (b === n || b.c < 1) continue; if (Math.abs(b.x - n.x) > r + 8 || Math.abs(b.y - n.y) > r + 8) continue; if (this.dist(n, b) <= r) { if (BLD[b.k][key]) par.set(find(n), find(b)); else { if (!cover.has(b)) cover.set(b, []); cover.get(b).push(n); } } } }
      const nets = new Map();
      for (const n of nodes) { const f = find(n); if (!nets.has(f)) nets.set(f, { nodes: [], b: [] }); const net = nets.get(f); net.nodes.push(n); net.b.push(n); n[field] = net; }
      for (const [b, ns] of cover) { let best = null; for (const n of ns) { const net = n[field]; if (!best || net.nodes.length > best.nodes.length) best = net; } b[field] = best; best.b.push(b); }
      return [...nets.values()];
    };
    this.lnets = make('logi', 'ln'); this.gnets = make('grid', 'gn');
    for (const n of this.lnets) {
      n.hubs = n.nodes.filter(h => Object.keys(BLD[h.k].cap).length).sort((a, b) => (a.pr ?? 1) - (b.pr ?? 1));
      n.tp = n.nodes.reduce((a, h) => a + BLD[h.k].tp * (1 + .5 * ((h.l || 1) - 1)), 0); n.load = 0; n.f = 1;
    }
    for (const n of this.gnets) { n.e = {}; for (const f of FORMS) n.e[f] = { gen: 0, use: 0, store: 0, cap: 0, sat: [1, 1, 1], load: 0, chg: 0 }; }
    // Nachbarschaftsbonus gleicher Anlagen
    for (const b of bs) {
      const d = BLD[b.k]; b.adj = 0; if (!NX.isMachine(d)) continue;
      let n = 0; for (const o of this.over(b.x, b.y, d, .3)) if (o !== b && o.k === b.k && ((o.x < b.x + d.w && o.x + d.w > b.x) || (o.y < b.y + d.h && o.y + d.h > b.y))) n++; // Kante an Kante, nicht über Eck
      b.adj = Math.min(4, n);
    }
    for (const b of bs) { b.hap = 0; b.srv = false; }
    for (const p of bs) { if (p.c < 1) continue; const d = BLD[p.k]; if (d.happy) for (const b of bs) if (BLD[b.k].pop && this.dist(p, b) <= d.happy) b.hap = Math.min(.3, b.hap + .1); if (d.repair) for (const b of bs) if (this.dist(p, b) <= d.repair) b.srv = p; }
    this.edu = Math.min(.25, bs.reduce((a, b) => a + (b.c >= 1 && BLD[b.k].school || 0), 0));
    this.adm = bs.some(b => BLD[b.k].admin && b.c >= 1) ? .1 : 0;
  }

  // ───── Lager
  capOf(h, r) { return Math.floor((BLD[h.k].cap?.[RES[r].cls] || 0) * (1 + .5 * ((h.l || 1) - 1)) * (1 + .15 * this.inf('infStore'))); }
  // Zugriffsrechte: rt 0 = frei, 1 = nur Annahme, 2 = nur Ausgabe, 3 = gesperrt; dn = Bereiche, die nichts entnehmen dürfen. Der Spieler darf immer.
  may(h, who) { return !who || (h.rt !== 1 && h.rt !== 3 && !h.dn?.includes(who)); }
  accepts(h, r) { if (h.rt > 1) return false; return !h.flt || h.flt.includes(RES[r].cat); }
  stock(net, r, who) { let n = 0; if (net) for (const h of net.hubs) if (this.may(h, who)) n += h.inv?.[r] || 0; return who && this.s.keep[r] ? Math.max(0, n - this.s.keep[r]) : n; } // keep = Bauvorrat, den Anlagen nicht anrühren
  cap(net, r) { let n = 0; if (net) for (const h of net.hubs) if (this.accepts(h, r)) n += this.capOf(h, r); return n; }
  room(net, r) {
    let n = 0; if (net) for (const h of net.hubs) if (this.accepts(h, r)) n += Math.max(0, this.capOf(h, r) - (h.inv?.[r] || 0));
    const l = this.s.limit[r]; return l == null ? n : Math.max(0, Math.min(n, l - this.stock(net, r)));
  }
  put(net, r, n) { for (const h of net.hubs) { if (n <= 0) break; if (!this.accepts(h, r)) continue; h.inv ??= {}; const a = Math.min(n, this.capOf(h, r) - (h.inv[r] || 0)); if (a > 0) { h.inv[r] = (h.inv[r] || 0) + a; n -= a; this.s.seen[r] = 1; } } return n; }
  take(net, r, n, who) { for (let i = net.hubs.length - 1; i >= 0 && n > 0; i--) { const h = net.hubs[i]; if (!this.may(h, who)) continue; const a = Math.min(n, h.inv?.[r] || 0); if (a > 0) { h.inv[r] -= a; n -= a; } } return n; }
  total(r) { let n = this.s.pl.bag[r] || 0; for (const b of this.s.b) if (b.inv) n += b.inv[r] || 0; return n; }
  missing(cost) { const m = {}; for (const r in cost) { const d = cost[r] - this.total(r); if (d > 0) m[r] = Math.ceil(d); } return Object.keys(m).length ? m : null; }
  pay(cost) {
    if (this.missing(cost)) return false;
    for (const r in cost) { let n = cost[r]; const bag = this.s.pl.bag, a = Math.min(n, bag[r] || 0); if (a) { bag[r] -= a; n -= a; } for (const net of this.lnets) if (n > 0) n = this.take(net, r, n); if (n > 0) for (const b of this.s.b) if (b.inv?.[r] && n > 0) { const q = Math.min(n, b.inv[r]); b.inv[r] -= q; n -= q; } }
    return true;
  }
  bagCap() { return TOOLS[this.s.pl.tool].bag; }
  // Gibt zurück, wie viel nicht untergebracht werden konnte.
  give(r, n, force) { const bag = this.s.pl.bag; this.s.seen[r] = 1; const a = force ? n : Math.min(n, Math.max(0, this.bagCap() - (bag[r] || 0))); bag[r] = (bag[r] || 0) + a; return n - a; }
  near() { const p = this.s.pl; let best = null, bd = 1e9; for (const n of this.lnets) { if (!n.hubs.length) continue; for (const h of n.nodes) { const d = BLD[h.k], q = Math.hypot(h.x + d.w / 2 - p.x, h.y + d.h / 2 - p.y); if (q <= d.logi + 2 && q < bd) { bd = q; best = n; } } } return best; }
  unload() { const n = this.near(), bag = this.s.pl.bag; if (!n) return -1; let m = 0; for (const r in bag) { const v = Math.floor(bag[r]); if (v > 0) { const rest = this.put(n, r, v); bag[r] -= v - rest; m += v - rest; } } return m; }
  grab(r, n) { const net = this.near(); if (!net) return 0; const q = Math.floor(Math.min(n, this.stock(net, r), this.bagCap() - (this.s.pl.bag[r] || 0))); if (q > 0) { this.take(net, r, q); this.give(r, q); } return Math.max(0, q); }
  count(r, n, made) { const f = this.flow[made ? 'p' : 'c']; f[r] = (f[r] || 0) + n; if (made) this.s.stat.made[r] = (this.s.stat.made[r] || 0) + n; }
  rate(r) { let p = 0, c = 0, t = this.flow.t; p += this.flow.p[r] || 0; c += this.flow.c[r] || 0; for (const h of this.flow.hist) { p += h.p[r] || 0; c += h.c[r] || 0; t += h.t; } const k = t > 1 ? 60 / t : 0; return { p: p * k, c: c * k }; }

  // ───── Vorkommen
  dep(x, y) { const t = this.world.at(x, y); if (!t.d) return null; const k = x + ',' + y, u = this.s.dep[k] || 0; return u >= t.a ? null : { r: t.d, n: t.a - u, max: t.a }; }
  mine(x, y, n) { const d = this.dep(x, y); if (!d) return 0; const a = Math.min(n, d.n), k = x + ',' + y; this.s.dep[k] = (this.s.dep[k] || 0) + a; if (a >= d.n) this.fx.push({ t: 'chunk', x, y }); return a; }
  fields(b) { // Vorkommen im Einzugsgebiet, nach Rohstoff
    const m = BLD[b.k].mine, d = BLD[b.k], cx = b.x + d.w / 2, cy = b.y + d.h / 2, r = m.r + ((b.l || 1) - 1) * .5, o = {};
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x + .5 - cx, y + .5 - cy) <= r) { const q = this.dep(x, y); if (q && m.res.includes(q.r)) (o[q.r] ??= []).push([x, y]); }
    return o;
  }

  // ───── Bauen
  check(k, x, y, ign) {
    const d = BLD[k], e = [];
    if (!this.has(d.req)) e.push(`Forschung „${TECH[d.req].name}“ fehlt`);
    if (d.unique && !ign && this.s.b.some(b => b.k === k)) e.push('Kann nur einmal gebaut werden');
    let wat = 0, mt = 0, fog = 0, soil = 0, gr = 0, ruin = 0;
    const fx = Math.floor(x), fy = Math.floor(y), occ = [...this.over(x, y, d)].some(o => o !== ign); if (d.req2 && !this.has(d.req2)) e.push(`Forschung „${TECH[d.req2].name}“ fehlt`);
    for (let j = fy; j < y + d.h; j++) for (let i = fx; i < x + d.w; i++) {
      const t = this.world.at(i, j).t;
      if (t < 2) wat++; if (t === 6) mt++; if (t !== 3 && t !== 4) soil++; if (d.ground && t !== d.ground) gr++;
      if (!this.seen(i, j)) fog++;
    }
    for (const r of this.world.ruinsIn(x - 1, y - 1, x + d.w, y + d.h)) if (!this.s.ruins[r.key] && r.x >= x - 1 && r.x <= x + d.w - 1 && r.y >= y - 1 && r.y <= y + d.h - 1) ruin++;
    if (fog) e.push('Gebiet noch unerforscht'); if (wat) e.push('Steht im Wasser'); if (mt) e.push('Gebirge ist zu steil'); if (occ) e.push('Platz ist belegt'); if (ruin) e.push('Hier liegt eine Ruine. Durchsuche sie zuerst');
    if (d.soil && soil) e.push('Braucht fruchtbaren Boden (Ebene oder Wald)'); if (gr) e.push(`Nur auf ${NX.TERRAIN[d.ground].name} möglich`);
    if (d.near === 'water') { let ok = 0; for (let j = -2; j < d.h + 2 && !ok; j++) for (let i = -2; i < d.w + 2; i++) if (this.world.at(fx + i, fy + j).t < 2) { ok = 1; break; } if (!ok) e.push('Kein Wasser in Reichweite (2 Felder)'); }
    const warn = [];
    if (!e.length) {
      const g = { k, x, y }, cover = (key) => this.s.b.some(b => b !== ign && b.c >= 1 && BLD[b.k][key] && this.dist(b, g) <= BLD[b.k][key]);
      if ((NX.isMachine(d) || d.pop || d.logi || d.gen?.fuel) && !cover('logi') && !(d.logi && !this.lnets.length)) warn.push('Außerhalb des Transportnetzes');
      if (d.use && !cover('grid') && !d.logi) warn.push('Keine Energieverbindung');
      if (d.mine && !Object.keys(this.fields(g)).length) warn.push('Keine passenden Vorkommen im Umkreis');
    }
    return { ok: !e.length, err: e, warn };
  }
  build(k, x, y) {
    const c = this.check(k, x, y); if (!c.ok) return c.err[0];
    const m = this.missing(BLD[k].cost); if (m) return 'Es fehlt: ' + Object.entries(m).map(([r, n]) => `${n} ${RES[r].name}`).join(', ');
    this.pay(BLD[k].cost);
    const b = { i: this.s.uid++, k, x, y, l: 1, c: 0, co: 100, pr: 1, on: true, p: 0 };
    const rs = BLD[k].recs.filter(r => this.has(REC[r].req)); if (rs.length === 1 || BLD[k].cat !== 'produktion') b.r = rs[0]; // sonst wählt der Spieler, damit keine Maschine ungefragt Material verbraucht
    this.s.b.push(b); this.s.stat.built++; this.rebuild(); return b;
  }
  refund(cost, f) { for (const r in cost) { let n = Math.floor(cost[r] * f); for (const net of this.lnets) if (n > 0) n = this.put(net, r, n); if (n > 0) this.give(r, n, true); } }
  demolish(b) {
    const inv = b.inv; this.s.b.splice(this.s.b.indexOf(b), 1); this.rebuild();
    if (b.run && b.r && !b.out) this.refund(REC[b.r].in, 1); // begonnene Fertigung zurückgeben
    this.refund(this.invested(b), b.c < 1 ? 1 : .75); if (inv) this.refund(inv, 1);
  }
  invested(b) { const c = { ...BLD[b.k].cost }; for (let l = 1; l < b.l; l++) for (const [r, n] of Object.entries(this.upCost(b, l))) c[r] = (c[r] || 0) + n; for (const m of b.mod || []) c[m] = (c[m] || 0) + 1; return c; }
  move(b, x, y) { const c = this.check(b.k, x, y, b); if (!c.ok) return c.err[0]; b.x = x; b.y = y; b.fc = null; this.rebuild(); this.lookB(b); return null; }
  maxLvl() { return 3 + (this.has('steel') ? 2 : 0) + (this.has('nano') ? 5 : 0) + (this.has('cosmic') ? 15 : 0); }
  upCost(b, l = b.l) { const o = {}; for (const [r, n] of Object.entries(BLD[b.k].cost)) o[r] = Math.ceil(n * .8 * Math.pow(1.5, l - 1)); return o; }
  upgrade(b) { if (b.l >= this.maxLvl() || BLD[b.k].unique || b.c < 1) return 'Höchste Stufe erreicht'; const c = this.upCost(b), m = this.missing(c); if (m) return 'Es fehlt: ' + Object.entries(m).map(([r, n]) => `${n} ${RES[r].name}`).join(', '); this.pay(c); b.l++; b.fc = null; this.rebuild(); return null; }
  addMod(b, m) { b.mod ??= []; if (b.mod.length >= 2) return 'Beide Plätze belegt'; if (!this.pay({ [m]: 1 })) return `${RES[m].name} fehlt`; b.mod.push(m); return null; }
  rmMod(b, i) { const m = b.mod.splice(i, 1)[0]; if (m) this.refund({ [m]: 1 }, 1); }
  repairCost(b) { const o = {}; for (const [r, n] of Object.entries(BLD[b.k].cost)) { const q = Math.ceil(n * .25 * (100 - b.co) / 100); if (q > 0) o[r] = q; } return o; }
  repair(b) { const c = this.repairCost(b); if (!this.pay(c)) return 'Material für die Reparatur fehlt'; b.co = 100; return null; }
  setRec(b, r) { if (r === 'auto') { b.auto = true; return; } b.auto = false; if (b.r === r) return; if (b.run && !b.out) this.refund(REC[b.r].in, 1); b.r = r; b.run = false; b.p = 0; }
  upTool() { const n = TOOLS[this.s.pl.tool + 1]; if (!n) return 'Bestes Werkzeug erreicht'; const m = this.missing(n.cost); if (m) return 'Es fehlt: ' + Object.entries(m).map(([r, q]) => `${q} ${RES[r].name}`).join(', '); this.pay(n.cost); this.s.pl.tool++; this.emit('good', `${n.name} hergestellt`); return null; }

  // ───── Erkundung
  seen(x, y) { return this.reveal.has(Math.floor(x / 8) + ',' + Math.floor(y / 8)); }
  look(x, y, r) { const c = Math.ceil(r / 8), cx = Math.floor(x / 8), cy = Math.floor(y / 8); for (let j = -c; j <= c; j++) for (let i = -c; i <= c; i++) { if (Math.hypot((cx + i + .5) * 8 - x, (cy + j + .5) * 8 - y) > r + 4) continue; const k = (cx + i) + ',' + (cy + j); if (!this.reveal.has(k)) { this.reveal.add(k); this.fogDirty = true; } } }
  lookB(b) { const d = BLD[b.k]; this.look(b.x, b.y, d.observe ? 90 : Math.min(40, (d.logi || d.grid || 6) + 6)); }
  search(r) {
    const s = this.s; if (s.ruins[r.key]) return; s.ruins[r.key] = 1; s.stat.ruins++;
    const d = Math.hypot(r.x, r.y), f = 1 + d / 40, got = { scrap: Math.round(25 * f) };
    if (r.type === 1) got.gear = Math.round(6 * f); if (r.type === 0) got.plank = Math.round(12 * f); if (r.type === 3) got.wire = Math.round(15 * f); if (r.type === 2) got.glass = Math.round(5 * f);
    if (d > 60 && NX.hash(s.seed, r.x, r.y, 80) < .5) got.lumen = Math.round(2 * f); if (r.type === 5) got.stardust = Math.round(3 * f);
    for (const k in got) this.give(k, got[k], true);
    const rp = Math.round((r.type === 2 ? 15 : 5) * f * f); this.addRp(rp);
    let lore = null; if (s.lore.length < NX.LORE.length) { lore = s.lore.length; s.lore.push(lore); }
    this.emit('ruin', `${NX.RUIN[r.type]} durchsucht: ${rp} Forschungspunkte, ${Object.entries(got).map(([k, n]) => `${n} ${RES[k].name}`).join(', ')}`, { lore });
  }

  // ───── Leistungswerte eines Gebäudes
  stats(b) {
    const d = BLD[b.k], lv = b.l || 1; let sp = (d.spd || 1) * (1 + .35 * (lv - 1)), en = 1 + .25 * (lv - 1), yl = 1, wr = 1;
    for (const m of b.mod || []) { if (m === 'modSpeed') { sp *= 1.4; en *= 1.5; } if (m === 'modEff') { en *= .65; wr *= .5; } if (m === 'modYield') { yl += .2; sp *= .85; } }
    sp *= (1 + (b.adj || 0) * .05) * (1 + this.adm) * (1 + this.work.bonus) * (1 + this.s.cos.bonus);
    if (d.mine) sp *= 1 + .1 * this.inf('infMine'); else if (d.recs.length) sp *= 1 + .06 * this.inf('infSpeed');
    if (d.cat === 'forschung') yl *= (1 + .1 * this.inf('infLab')) * (1 + (this.edu || 0));
    return { sp, en, yl, wr };
  }
  wearF(b) { return b.co >= 50 ? 1 : .4 + .6 * b.co / 50; }
  genF(b) { return (1 + .35 * ((b.l || 1) - 1)) * (1 + .08 * this.inf('infEnergy')) * (1 + this.s.cos.bonus); }
  sun() { const a = (this.s.t % NX.DAY) / NX.DAY; return Math.max(0, Math.min(1, Math.sin(a * Math.PI * 2) * 1.6 + .35)); }
  wind() { const t = this.s.t; return .75 + .25 * Math.sin(t / 37) * Math.cos(t / 91 + 2) + .1 * Math.sin(t / 13); }

  // ───── Zeitschritt
  tick(dt) {
    const s = this.s; if (this.dirty) this.rebuild();
    s.t += dt; s.played += dt; const bs = s.b;
    this.flow.t += dt; if (this.flow.t >= 5) { this.flow.hist.push({ t: this.flow.t, p: this.flow.p, c: this.flow.c }); if (this.flow.hist.length > 11) this.flow.hist.shift(); this.flow.t = 0; this.flow.p = {}; this.flow.c = {}; }
    let built = false, machines = 0;
    for (const n of this.lnets) { n.f = n.load > n.tp * this.tpF() ? n.tp * this.tpF() / n.load : 1; n.last = n.load; n.load = 0; }
    // 1. Aufbau & Arbeitsbeginn
    for (const b of bs) {
      if (b.c < 1) { b.c += dt / BLD[b.k].t; if (b.c >= 1) { b.c = 1; built = true; this.lookB(b); this.emit('built', `${BLD[b.k].name} fertiggestellt`, { b: b.i }); } b.st = 'build'; continue; }
      const d = BLD[b.k]; if (NX.isMachine(d)) { machines++; this.begin(b, d); }
    }
    if (built) this.rebuild();
    // 2. Energie
    for (const n of this.gnets) this.power(n, dt);
    // 3. Fortschritt
    for (const b of bs) if (b.c >= 1 && NX.isMachine(BLD[b.k])) this.advance(b, BLD[b.k], dt);
    for (const b of bs) { const d = BLD[b.k]; if (b.c < 1 || NX.isMachine(d) || d.gen || d.pop || d.repair || d.deco) continue; if (d.use) { const f = this.powF(b, d); b.st = !b.on ? 'off' : f < .05 ? 'power' : f < .95 ? 'low' : 'ok'; b.act = f > .5; } else { b.st = 'ok'; b.act = true; } }
    // 4. Bevölkerung, Wartung, Kosmos
    this.people(dt, machines); this.service(dt); NX.cosmos?.tick(this, dt);
    this.autoResearch(); this.stepResearch();
  }
  tpF() { return (1 + .15 * this.inf('infLogi')) * (1 + this.adm); }
  powF(b, d) { // Versorgungsgrad 0…1
    if (!d.use) return 1; if (!b.gn) return 0; let f = 1; for (const k in d.use) f = Math.min(f, b.gn.e[k].sat[b.pr ?? 1]); return f;
  }
  // Automatisierungsregel je Anlage: { r: Material, op: '<' | '>', n: Menge }
  ruleOk(b) { const q = b.rule; if (!q) return true; const v = this.stock(b.ln, q.r); return q.op === '<' ? v < q.n : v > q.n; }
  autoResearch() { if (!this.s.autoR || this.s.cur) return; const o = Object.keys(TECH).filter(t => this.techState(t) === 'open').sort((a, b) => TECH[a].rp - TECH[b].rp)[0] || Object.keys(INF).filter(t => this.techState(t) === 'open').sort((a, b) => this.techCost(a) - this.techCost(b))[0]; if (o) this.research(o); }
  begin(b, d) {
    b.act = false; b.miss = null;
    if (!b.on) { b.st = 'off'; return; }
    if (!b.ln || !b.ln.hubs.length) { b.st = 'net'; return; }
    if (!b.run && !this.ruleOk(b)) { b.st = 'rule'; return; }
    if (d.mine) {
      for (const k in d.mine.con) if (this.stock(b.ln, k, d.cat) < 1) { b.st = 'input'; b.miss = k; return; }
      if (!b.fc || (b.ft = (b.ft || 0) + 1) > 150) { b.fc = this.fields(b); b.ft = 0; }
      const ks = Object.keys(b.fc); if (!ks.length) { b.st = 'nodep'; return; }
      let r = b.pick && b.fc[b.pick] ? b.pick : null;
      if (b.pick && !r) { b.st = 'nodep'; return; }
      if (!r) { let lo = 1e9; for (const k of ks) { const rm = this.room(b.ln, k); if (rm < 1) continue; const v = this.stock(b.ln, k) / Math.max(1, this.cap(b.ln, k)); if (v < lo) { lo = v; r = k; } } }
      if (!r || this.room(b.ln, r) < 1) { b.st = 'full'; b.miss = r || ks[0]; return; }
      b.tgt = r; b.act = true; return;
    }
    if (!b.run) { if (!this.start(b, d)) return; }
    if (b.out) { b.st = 'full'; b.miss = Object.keys(b.out)[0]; if (!this.flush(b)) return; if (!this.start(b, d)) return; }
    b.act = true;
  }
  start(b, d) {
    if (b.auto) { let lo = 1e9, pick = null; for (const r of d.recs) { const q = REC[r]; if (!this.has(q.req)) continue; if (Object.keys(q.in).some(k => this.stock(b.ln, k, d.cat) < q.in[k])) continue; const o = Object.keys(q.out)[0], v = o === 'rp' ? -q.out.rp : this.room(b.ln, o) < 1 ? 1e9 : this.stock(b.ln, o) / Math.max(1, this.cap(b.ln, o)); if (v < lo) { lo = v; pick = r; } } if (pick) b.r = pick; }
    const q = REC[b.r]; if (!q) { b.st = 'norec'; return false; }
    const main = Object.keys(q.out)[0];
    if (main !== 'rp' && this.room(b.ln, main) < 1) { b.st = 'full'; b.miss = main; return false; }
    for (const k in q.in) if (this.stock(b.ln, k, d.cat) < q.in[k]) { b.st = 'input'; b.miss = k; return false; }
    for (const k in q.in) { this.take(b.ln, k, q.in[k], d.cat); this.count(k, q.in[k], false); }
    b.run = true; return true;
  }
  flush(b) { // fertige Ware ausliefern; Hauptprodukt wartet auf Platz, Nebenprodukte verfallen
    let left = false, first = true;
    for (const k in b.out) { const n = Math.min(b.out[k], this.room(b.ln, k)); if (n > 0) { this.put(b.ln, k, n); b.out[k] -= n; } if (first && b.out[k] >= 1) left = true; first = false; }
    if (left) return false; b.out = null; b.run = false; return true;
  }
  advance(b, d, dt) {
    if (!b.act) { b.eff = 0; return; }
    const st = this.stats(b), pw = this.powF(b, d), tp = b.ln.f, sp = st.sp * pw * this.wearF(b) * tp; b.eff = sp;
    b.st = pw < .05 ? 'power' : b.co < 25 ? 'wear' : pw < .95 ? 'low' : tp < .9 ? 'jam' : 'ok';
    if (sp <= 0) return;
    b.co = Math.max(0, b.co - dt * st.wr * .012);
    if (d.mine) {
      const rate = d.mine.rate * sp; b.ln.load += d.mine.rate * st.sp * pw; b.p += rate * dt;
      let n = Math.floor(b.p); if (n < 1) return; b.p -= n; n = Math.min(n, Math.floor(this.room(b.ln, b.tgt)));
      let left = n; const fs = b.fc[b.tgt];
      while (left > 0 && fs?.length) { const f = fs[fs.length - 1], g = this.mine(f[0], f[1], left); if (!g) fs.pop(); left -= g; }
      if (fs && !fs.length) { delete b.fc[b.tgt]; if (!Object.keys(b.fc).length) this.emit('warn', `${d.name}: Vorkommen erschöpft`, { b: b.i }); }
      const got = n - left; if (got > 0) { b.yf = (b.yf || 0) + got * (st.yl * (d.mine.dbl || 1) - 1); for (const k in d.mine.con) { b.cn = (b.cn || 0) + got * d.mine.con[k]; const q = Math.floor(b.cn); if (q) { b.cn -= q; const left = this.take(b.ln, k, q, d.cat); this.count(k, q - left, false); } } const x = Math.floor(b.yf); b.yf -= x; this.put(b.ln, b.tgt, got + x); this.count(b.tgt, got + x, true); this.ship(b); }
      return;
    }
    let q = REC[b.r], io = 0; for (const k in q.in) io += q.in[k]; for (const k in q.out) if (k !== 'rp') io += q.out[k];
    b.ln.load += io / q.t * st.sp * pw; b.p += dt * sp / q.t;
    let guard = 0;
    while (b.p >= 1 && guard++ < 50) {
      b.p -= 1; b.out = {};
      for (const k in q.out) { let n = q.out[k] * st.yl; if (k === 'rp') { this.addRp(n); this.count('rp', n, true); continue; } b.yf = (b.yf || 0) + n - Math.floor(n); n = Math.floor(n); if (b.yf >= 1) { b.yf--; n++; } b.out[k] = n; this.count(k, n, true); }
      this.ship(b);
      if (!Object.keys(b.out).length) { b.out = null; b.run = false; } else if (!this.flush(b)) { b.p = 0; b.st = 'full'; b.miss = Object.keys(b.out)[0]; return; }
      if (b.p < 1) return; if (!this.start(b, d)) { b.p = 0; return; } q = REC[b.r];
    }
    b.p = Math.min(b.p, 1);
  }
  ship(b) { if (this.vis && this.fx.length < 200 && !b.sh) { b.sh = 8; this.fx.push({ t: 'ship', b }); } else if (b.sh) b.sh--; }

  power(net, dt) {
    const e = net.e, fuel = [];
    for (const f of FORMS) { const o = e[f]; o.ren = 0; o.fc = 0; o.d0 = 0; o.d1 = 0; o.d2 = 0; o.store = 0; o.cap = 0; }
    for (const b of net.b) {
      const d = BLD[b.k]; if (b.c < 1) continue;
      if (d.estore) for (const f in d.estore) { const c = d.estore[f] * (1 + .5 * (b.l - 1)); e[f].cap += c; e[f].store += Math.min(c, b.e?.[f] || 0); }
      if (d.gen) {
        const g = d.gen; b.gf = 0;
        if (!b.on || (b.rule && b.ln && !this.ruleOk(b))) { b.st = b.on ? 'rule' : 'off'; b.act = false; continue; }
        let f = this.genF(b) * this.wearF(b); if (g.src === 'solar') f *= this.sun(); if (g.src === 'wind') f *= this.wind();
        if (d.use) { const u = this.powF(b, d); f *= u; }
        const conv = d.use && !g.fuel;
        if (g.fuel || conv) {
          if (g.fuel && !this.fuelled(b, g)) { b.st = 'fuel'; b.act = false; continue; }
          for (const k in g.out) e[k].fc += g.out[k] * f; fuel.push([b, g, f]);
          if (d.use) { const load = conv ? Math.max(.02, b.ld || 0) : 1; for (const k in d.use) e[k]['d' + (b.pr ?? 1)] += d.use[k] * load * (conv ? this.genF(b) : 1); }
        } else { for (const k in g.out) e[k].ren += g.out[k] * f; b.gf = f; b.act = f > .02; b.st = f > .02 ? 'ok' : 'idle'; b.co = Math.max(20, b.co - dt * .004); }
        continue;
      }
      if (!d.use) continue;
      const need = NX.isMachine(d) ? b.act : b.on; if (!need) continue;
      const en = this.stats(b).en; for (const k in d.use) e[k]['d' + (b.pr ?? 1)] += d.use[k] * en;
    }
    for (const f of FORMS) {
      const o = e[f], dem = o.d0 + o.d1 + o.d2, chg = Math.min((o.cap - o.store) / dt, o.cap * .02), av = o.ren + o.fc, use = Math.min(av, dem + chg);
      o.load = o.fc > 0 ? Math.max(0, Math.min(1, (use - o.ren) / o.fc)) : 0; o.gen = o.ren + o.fc * o.load; o.max = av; o.use = dem;
      let pool = av; if (dem > av) { const t = Math.min(dem - av, o.store / dt); pool += t; o.store -= t * dt; o.chg = -t; } else { const c = Math.min(chg, av - dem); o.store += c * dt; o.chg = c; }
      for (let p = 0; p < 3; p++) { const q = o['d' + p]; const s = q <= 0 ? (pool > 0 ? 1 : 0) : Math.min(1, pool / q); pool = Math.max(0, pool - q); o.sat[p] = s; }
    }
    for (const [b, g, f] of fuel) {
      let l = 0; for (const k in g.out) l = Math.max(l, e[k].load); b.ld = l; b.gf = f * l; b.act = l > .01; b.st = l > .01 ? 'ok' : f < .02 ? 'power' : 'idle';
      if (g.fuel) b.bt = (b.bt || 0) - dt * l * (1 + .15 * (b.l - 1)); if (l > 0) b.co = Math.max(20, b.co - dt * .008 * l);
    }
    if (net.b.some(b => BLD[b.k].estore)) for (const b of net.b) { const es = BLD[b.k].estore; if (es && b.c >= 1) { b.e ??= {}; for (const f in es) b.e[f] = e[f].cap ? es[f] * (1 + .5 * (b.l - 1)) * e[f].store / e[f].cap : 0; } }
  }
  fuelled(b, g) {
    let guard = 0;
    while ((b.bt || 0) <= 0 && guard++ < 20) {
      if (!b.ln) return false; const ks = Object.keys(g.fuel), r = (b.fu ? [b.fu] : ks).find(k => this.stock(b.ln, k, 'energie') >= 1); if (!r) { b.miss = b.fu || ks[0]; return false; }
      if (g.plus) for (const k in g.plus) if (this.stock(b.ln, k, 'energie') < g.plus[k]) { b.miss = k; return false; }
      this.take(b.ln, r, 1, 'energie'); this.count(r, 1, false); if (g.plus) for (const k in g.plus) { this.take(b.ln, k, g.plus[k], 'energie'); this.count(k, g.plus[k], false); }
      b.bt = (b.bt || 0) + g.fuel[r];
    }
    return true;
  }
  people(dt, machines) {
    let pop = 0, hs = 0, cap = 0;
    for (const b of this.s.b) {
      const d = BLD[b.k]; if (!d.pop || b.c < 1) continue;
      const mx = d.pop * (1 + .4 * (b.l - 1)); cap += mx; b.po ??= Math.min(2, mx); b.nd ??= {}; let ok = 1, miss = null;
      if (!b.ln) { ok = 0; miss = 'net'; } else for (const r in d.need) {
        b.nd[r] = (b.nd[r] || 0) + d.need[r] * b.po * dt; const n = Math.floor(b.nd[r]);
        if (n >= 1) { const left = this.take(b.ln, r, n, 'leben'); this.count(r, n - left, false); b.nd[r] = Math.min(b.nd[r] - n + left, 3); }
        if (this.stock(b.ln, r, 'leben') < 1) { ok -= r === 'food' ? .7 : .35; miss = r; }
      }
      const pw = this.powF(b, d); if (d.use && pw < .9) ok -= .25 * (1 - pw);
      b.ha = Math.max(0, Math.min(1.3, ok * .9 + b.hap)); b.miss = miss; b.st = miss === 'net' ? 'net' : miss ? 'input' : pw < .5 && d.use ? 'power' : 'ok'; b.act = ok > .3;
      const tgt = mx * Math.max(.1, Math.min(1, ok)); b.po += (tgt - b.po) * Math.min(1, dt * .012); pop += b.po; hs += b.po * b.ha;
    }
    this.popCap = cap; this.happy = pop ? hs / pop : 0; const cp = NX.cosmos ? NX.cosmos.pop(this) : 0; this.s.pop = pop + cp; this.localPop = pop;
    this.work.need = machines * 5; this.work.bonus = machines ? Math.min(.5, .5 * pop * this.happy / (machines * 5)) : 0;
    if (pop > 1) { const rp = pop * this.happy * .003 * dt; this.s.rp += rp; this.s.stat.rp += rp; }
  }
  service(dt) {
    for (const p of this.s.b) {
      if (!BLD[p.k].repair || p.c < 1) continue; if (!p.on) { p.st = 'off'; continue; } if (!p.ln) { p.st = 'net'; continue; }
      p.p = (p.p || 0) + dt; if (p.p < 4) continue; p.p = 0; p.st = 'idle'; p.act = false;
      let w = null; for (const b of this.s.b) if (b.srv && b.co < 80 && this.dist(p, b) <= BLD[p.k].repair && (!w || b.co < w.co)) w = b;
      if (!w) continue; if (this.stock(p.ln, 'machinePart', 'leben') < 1) { p.st = 'input'; p.miss = 'machinePart'; continue; }
      this.take(p.ln, 'machinePart', 1, 'leben'); this.count('machinePart', 1, false); w.co = Math.min(100, w.co + 30 * p.l); p.st = 'ok'; p.act = true;
    }
  }
  // Zusammenfassung der Störungen, für Warnleiste und Wirtschaftsübersicht
  problems() {
    const o = {}; const add = (key, text, b, sev) => { (o[key] ??= { text, list: [], sev }).list.push(b.i); };
    for (const b of this.s.b) {
      const n = BLD[b.k].name, m = b.miss && RES[b.miss] ? RES[b.miss].name : '';
      if (b.st === 'input') add('i' + b.miss, `${m} fehlt`, b, 2); else if (b.st === 'fuel') add('f' + b.miss, `Brennstoff fehlt: ${m}`, b, 2); else if (b.st === 'full') add('v' + b.miss, `Lager voll: ${m}`, b, 1);
      else if (b.st === 'power' || b.st === 'low') add('p', 'Energiemangel', b, 3); else if (b.st === 'net') add('n', 'Kein Anschluss ans Transportnetz', b, 3); else if (b.st === 'norec') add('r', 'Rezept wählen', b, 2); else if (b.st === 'nodep') add('d', 'Vorkommen erschöpft', b, 2); else if (b.st === 'wear') add('w', 'Wartung nötig', b, 2); else if (b.st === 'jam') add('j', 'Transport überlastet', b, 2);
    }
    return Object.values(o).sort((a, b) => b.sev - a.sev || b.list.length - a.list.length);
  }
  offline(sec) {
    sec = Math.min(sec, 8 * 3600); if (sec < 20 || !this.s.b.length) return null;
    const before = { ...this.s.stat.made }, rp = this.s.stat.rp, dt = Math.max(.5, sec / 6000);
    const end = Date.now() + 6000; let t = 0; for (; t < sec && Date.now() < end; t += dt) this.tick(dt);
    const got = {}; for (const k in this.s.stat.made) { const d = this.s.stat.made[k] - (before[k] || 0); if (d >= 1 && k !== 'rp') got[k] = Math.floor(d); }
    this.events = this.events.slice(-5); return { sec: Math.min(t, sec), got, rp: this.s.stat.rp - rp };
  }
}
// Laufzeitfelder nicht mitspeichern (Netze enthalten Rückverweise)
const SKIP = new Set(['ln', 'gn', 'srv', 'fc', 'adj', 'hap', 'st', 'act', 'eff', 'miss', 'gf', 'sh', 'ft', 'tgt']);
NX.serialize = g => JSON.stringify(g.toJSON(), (k, v) => SKIP.has(k) ? undefined : v);
NX.STATUS = { ok: ['Läuft', 'ok'], idle: ['Bereit', 'mute'], build: ['Im Bau', 'mute'], input: ['Material fehlt', 'warn'], fuel: ['Brennstoff fehlt', 'warn'], full: ['Lager voll', 'warn'], power: ['Keine Energie', 'bad'], low: ['Zu wenig Energie', 'warn'], net: ['Kein Transportnetz', 'bad'], nodep: ['Vorkommen erschöpft', 'warn'], off: ['Abgeschaltet', 'mute'], rule: ['Wartet laut Regel', 'mute'], norec: ['Kein Rezept gewählt', 'warn'], wear: ['Verschlissen', 'bad'], jam: ['Transport überlastet', 'warn'] };
NX.Game = Game;
})();
