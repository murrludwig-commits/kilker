const test = require('node:test'), assert = require('node:assert'), NX = require('./load.js');
const { RES, REC, BLD, TECH, INF, Game } = NX;
const run = (G, s, dt = .2) => { for (let t = 0; t < s; t += dt) G.tick(dt); };
const rich = G => { for (const t in TECH) G.s.tech[t] = 1; for (const r in RES) G.s.pl.bag[r] = 1e6; };
const place = (G, k, x, y) => { const b = G.build(k, x, y); assert.equal(typeof b, 'object', `${k}: ${b}`); return b; };
// Freie, geeignete Stelle suchen
const spot = (G, k, cx, cy, r = 30) => { for (let q = 0; q < r; q++) for (let y = cy - q; y <= cy + q; y++) for (let x = cx - q; x <= cx + q; x++) if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) === q && G.check(k, x, y).ok) return [x, y]; throw new Error('kein Platz für ' + k); };
const near = (G, k, cx, cy) => place(G, k, ...spot(G, k, cx, cy));

test('Daten: alle Verweise sind gültig, jede Ressource ist nutzbar', () => {
  const used = new Set();
  for (const r of Object.values(REC)) { for (const k of [...Object.keys(r.in), ...Object.keys(r.out)]) assert.ok(RES[k] || k === 'rp', `${r.id}: ${k}`); for (const b of r.at) assert.ok(BLD[b], `${r.id}: ${b}`); if (r.req) assert.ok(TECH[r.req], r.id); Object.keys(r.in).forEach(k => used.add(k)); }
  for (const b of Object.values(BLD)) { for (const k in b.cost) { assert.ok(RES[k], `${b.id}: ${k}`); assert.ok(b.cost[k] > 0); used.add(k); } if (b.req) assert.ok(TECH[b.req], b.id); for (const k in { ...b.gen?.fuel, ...b.need }) used.add(k); }
  for (const t of [...Object.values(TECH), ...Object.values(INF)]) for (const r of t.req) assert.ok(TECH[r], t.name);
  for (const m of ['modSpeed', 'modEff', 'modYield', 'probe']) used.add(m); // Module werden eingesetzt, Sonden gestartet
  assert.deepEqual(Object.keys(RES).filter(r => !used.has(r)), []);
});

test('Fortschritt: von null aus ist alles erreichbar, ohne Sackgasse', () => {
  const have = new Set(), tech = new Set(), blds = new Set(); let tool = 0, ch = true, rp = true; // Ruinen liefern die ersten Punkte
  const all = o => Object.keys(o || {}).every(k => have.has(k));
  while (ch) {
    ch = false; const add = (s, k) => { if (!s.has(k)) { s.add(k); ch = true; } };
    for (const r in RES) if (NX.DEP.includes(r) && RES[r].hard <= tool && RES[r].cls !== 'fluid') add(have, r);
    if (NX.TOOLS[tool + 1] && all(NX.TOOLS[tool + 1].cost)) { tool++; ch = true; }
    for (const t of Object.values(TECH)) if (t.req.every(r => tech.has(r)) && (!t.pop || blds.has('hut'))) add(tech, t.id);
    for (const b of Object.values(BLD)) if ((!b.req || tech.has(b.req)) && (!b.req2 || tech.has(b.req2)) && all(b.cost)) { add(blds, b.id); for (const r of b.mine?.res || []) add(have, r); }
    for (const q of Object.values(REC)) if ((!q.req || tech.has(q.req)) && q.at.some(b => blds.has(b)) && all(q.in)) for (const o in q.out) if (o !== 'rp') add(have, o);
  }
  assert.deepEqual(Object.keys(TECH).filter(t => !tech.has(t)), []); assert.deepEqual(Object.keys(BLD).filter(t => !blds.has(t)), []); assert.deepEqual(Object.keys(RES).filter(t => !have.has(t)), []);
});

test('Welt: reproduzierbar, Startgebiet enthält alle Grundstoffe', () => {
  for (const seed of [1, 77, 123456, -9]) {
    const a = new NX.World(seed), b = new NX.World(seed), found = new Set();
    b.at(500, -300);
    for (let y = -40; y < 40; y++) for (let x = -40; x < 40; x++) { assert.deepEqual(a.at(x, y), b.at(x, y)); const t = a.at(x, y); if (t.d && Math.hypot(x, y) < 24) found.add(t.d); }
    for (const r of ['wood', 'stone', 'fiber', 'scrap', 'ironOre', 'copperOre', 'coal', 'clay', 'sand', 'limestone', 'salt']) assert.ok(found.has(r), `${seed}: ${r}`);
    assert.ok(a.at(0, 0).t > 1);
    const far = new Set(); for (let y = -150; y < 150; y++) for (let x = -150; x < 150; x++) { const d = a.at(x, y).d; if (d) far.add(d); }
    for (const r of ['bauxite', 'quartz', 'oil', 'titaniumOre', 'uraniumOre', 'lithium', 'goldOre', 'sulfur']) assert.ok(far.has(r), `${seed}: ${r} fehlt im Umkreis 150`);
    const T = new Set(); for (let y = -30; y < 30; y++) for (let x = -30; x < 30; x++) T.add(a.at(x, y).t); assert.ok(T.has(1), 'Teich');
  }
});

test('Produktionskette: Sammeln → Lager → Werkstatt, Material bleibt erhalten', () => {
  const G = new Game(Game.fresh(5)); G.give('wood', 80); G.give('stone', 80);
  place(G, 'depot', 0, 0); run(G, 5); G.unload(); const w = place(G, 'workshop', 3, 0); run(G, 6);
  const before = G.total('wood') + G.total('plank') + (w.run ? 2 : 0); run(G, 40);
  assert.ok(G.total('plank') >= 8); assert.equal(G.total('wood') + G.total('plank') + (w.run ? 2 : 0), before);
});

test('Bergwerk zehrt Vorkommen auf und braucht Energie', () => {
  const G = new Game(Game.fresh(5)); rich(G); near(G, 'depot', 11, 5); run(G, 5); const m = near(G, 'mine1', 13, 6); run(G, 10);
  assert.equal(m.st, 'power'); near(G, 'windmill', 13, 9); run(G, 60); const got = G.s.stat.made[m.tgt]; assert.ok(got > 10, 'fördert');
  const sum = Object.values(G.s.dep).reduce((a, b) => a + b, 0); assert.equal(sum, Object.values(G.s.stat.made).reduce((a, b) => a + b, 0));
});

test('Energie: Prioritäten, Batterie, Brennstoffverbrauch', () => {
  const G = new Game(Game.fresh(5)); rich(G); G.world.terrain = () => 3; G.world.chunks.clear(); G.world.field = () => null; G.look(0, 0, 60);
  place(G, 'warehouse', 0, 0); run(G, 12); for (const r of ['coal', 'glass', 'wire', 'circuit', 'acid']) G.put(G.lnets[0], r, 500);
  place(G, 'burner', 4, 0); const a = place(G, 'lab', 4, 3), b = place(G, 'lab', 0, 4); a.pr = 0; b.pr = 2; run(G, 20);
  assert.ok(a.eff > b.eff, `hoch ${a.eff} vor niedrig ${b.eff}`); const coal = G.total('coal'); run(G, 40); assert.ok(G.total('coal') < coal);
  place(G, 'burner', 7, 0); const bat = place(G, 'battery', 7, 3); run(G, 60); assert.ok(bat.e.el > 0, 'lädt'); assert.equal(b.st, 'ok');
});

test('Volles Lager stoppt die Produktion; Abriss und Umzug funktionieren', () => {
  const G = new Game(Game.fresh(5)); rich(G); place(G, 'depot', 0, 0); run(G, 5); G.put(G.lnets[0], 'wood', 200); G.put(G.lnets[0], 'plank', 200);
  const w = place(G, 'workshop', 3, 0); G.setRec(w, 'plank'); run(G, 10); assert.equal(w.st, 'full'); assert.equal(G.move(w, 3, 3), null); assert.equal(w.y, 3); assert.ok(G.move(w, 0, 0));
  const t = G.total('wood'); G.demolish(G.s.b[0]); assert.ok(G.total('wood') >= t); run(G, 1); assert.equal(w.st, 'net');
});

test('Spielstand: Speichern und Laden ergeben denselben Verlauf', () => {
  const G = new Game(Game.fresh(9)); rich(G); near(G, 'depot', 11, 5); near(G, 'windmill', 11, 8); near(G, 'mine1', 13, 6); near(G, 'workshop', 9, 4); run(G, 30);
  const H = Game.load(NX.serialize(G)); run(G, 60); run(H, 60);
  assert.ok(Math.abs((G.s.stat.made.ironOre || 0) - (H.s.stat.made.ironOre || 0)) <= 1); assert.equal(H.s.b.length, 4);
  assert.throws(() => Game.load('{"a":1}')); assert.throws(() => Game.load({ ...Game.fresh(1), v: 99 }));
});

test('Maschinen mit mehreren Rezepten verbrauchen nichts ungefragt', () => {
  const G = new Game(Game.fresh(5)); rich(G); place(G, 'depot', 0, 0); run(G, 5); G.put(G.lnets[0], 'ironOre', 100); G.put(G.lnets[0], 'coal', 100);
  const f = place(G, 'furnace', 3, 0); run(G, 20); assert.equal(f.st, 'norec'); assert.equal(G.stock(f.ln, 'ironOre'), 100); G.setRec(f, 'iron'); run(G, 20); assert.ok(G.stock(f.ln, 'iron') > 0);
});

const flat = G => { G.world.terrain = () => 3; G.world.chunks.clear(); G.world.field = () => null; G.look(0, 0, 90); return G; };
test('Freies Bauen: Viertelschritte ohne Überlappung', () => {
  const G = flat(new Game(Game.fresh(5))); rich(G); const a = place(G, 'depot', 30, 30), b = place(G, 'depot', 32.25, 30.5);
  assert.ok(!G.check('depot', 33.75, 30).ok); assert.ok(G.check('depot', 34.25, 30).ok); assert.equal(G.hit(32.1, 31), undefined); assert.equal(G.hit(31.9, 31), a); assert.equal(G.hit(32.3, 31), b); assert.equal(Game.load(NX.serialize(G)).s.b[1].x, 32.25);
});
test('Zugriffsrechte und Regeln steuern Anlagen', () => {
  const G = flat(new Game(Game.fresh(5))); rich(G); const h = place(G, 'depot', 30, 30); run(G, 5); G.put(G.lnets[0], 'wood', 150); const w = place(G, 'workshop', 33, 30); G.setRec(w, 'plank');
  h.dn = ['produktion']; run(G, 15); assert.equal(w.st, 'input'); h.dn = []; run(G, 10); assert.equal(w.st, 'ok'); h.rt = 1; run(G, 10); assert.equal(w.st, 'input'); h.rt = 2; run(G, 10); assert.equal(w.st, 'full'); h.rt = 0;
  G.s.keep.wood = 1000; run(G, 10); assert.equal(w.st, 'input', 'Bauvorrat'); delete G.s.keep.wood; run(G, 6);
  w.rule = { r: 'plank', op: '<', n: 20 }; run(G, 120); assert.equal(w.st, 'rule'); const p = G.stock(w.ln, 'plank'); assert.ok(p >= 20 && p < 24, 'Bretter ' + p); G.take(w.ln, 'plank', 10); run(G, 6); assert.equal(w.st, 'ok');
});
test('Bauarten: Leistung und Kosten unterscheiden sich wirklich', () => {
  assert.ok(Object.keys(BLD).length > 200); const G = flat(new Game(Game.fresh(5))); rich(G); place(G, 'warehouse', 30, 30); run(G, 12); G.put(G.lnets[0], 'wood', 900); const o = {}; let x = 34;
  for (const k of ['workshop_k', 'workshop', 'workshop_g']) { const w = o[k] = place(G, k, x, 30); x += 4; w.c = .99; G.setRec(w, 'plank'); } run(G, 10); assert.ok(o.workshop_k.eff < o.workshop.eff && o.workshop.eff < o.workshop_g.eff);
});
test('Laugung verbraucht Säure und verdoppelt den Ertrag', () => {
  const G = new Game(Game.fresh(5)); rich(G); near(G, 'warehouse', -10, 6); run(G, 11); const m = near(G, 'leach', -14, 7); m.pick = 'copperOre'; near(G, 'burner', -10, 11); G.power = () => { for (const n of G.gnets) n.e.el.sat = [1, 1, 1]; }; for (const n of G.lnets) G.put(n, 'acid', 100); run(G, 60);
  const dug = Object.values(G.s.dep).reduce((a, b) => a + b, 0), got = G.s.stat.made.copperOre; assert.ok(got > 20 && Math.abs(got - dug * 2) <= 1, `${got} aus ${dug}`); assert.ok(G.stock(m.ln, 'acid') < 100);
});

test('Forschung: Warteschlange und unbegrenzte Stufen', () => {
  const G = new Game(Game.fresh(1)); assert.ok(!G.research('mechanics')); G.research('mining'); G.research('metallurgy'); G.addRp(16); assert.ok(G.s.tech.mining && G.s.tech.metallurgy);
  rich(G); G.research('infMine'); G.addRp(1e5); assert.equal(G.inf('infMine'), 1); G.research('infMine'); assert.equal(G.inf('infMine'), 2);
});

test('Kosmos: Sonde → Kolonie → Fracht → Galaxie vernetzen', () => {
  const G = new Game(Game.fresh(3)); rich(G); G.world.terrain = () => 3; G.world.chunks.clear(); G.world.field = () => null; G.look(0, 0, 90);
  const pw = () => { for (const n of G.gnets) for (const f of NX.FORMS) { n.e[f].sat = [1, 1, 1]; } }; G.power = pw;
  place(G, 'hitech', 0, 0); place(G, 'spaceport', 5, 0); place(G, 'nexus', 5, 6); place(G, 'gridrelay', 0, 6); run(G, 310, 1);
  const C = NX.cosmos; assert.equal(C.probe(G, '0.0'), null); run(G, 100, 1); assert.ok(G.s.cos.sys['0.0']);
  assert.equal(C.settle(G, '0.0.0'), null); run(G, 200, 1); assert.equal(C.colonies(G).length, 1); const t = G.s.stat.made.titaniumOre || 0; run(G, 120, 1); assert.ok(G.s.stat.made.titaniumOre > t);
  for (let i = 0; i < 6; i++) G.s.cos.sys['0.' + i] = { c: { 0: { l: 3, tf: 0, p: 10, a: {} } } };
  assert.equal(C.link(G), null); assert.equal(G.s.cos.gal, 1); assert.equal(C.cur(G).sys.length, C.SYS); run(G, 5, 1);
});

test('Leistung: 600 Gebäude', () => {
  const G = new Game(Game.fresh(3)); rich(G); G.world.terrain = () => 3; G.world.chunks.clear(); G.look(0, 0, 120); let n = 0;
  G.rebuild = () => {}; for (let y = -40; y < 40 && n < 600; y += 3) for (let x = -40; x < 40 && n < 600; x += 3) { G.build(['depot', 'workshop', 'windmill', 'press', 'mine1', 'furnace'][n % 6], x, y); n++; }
  delete G.rebuild; for (const b of G.s.b) b.c = 1; let t = performance.now(); G.rebuild(); const rb = performance.now() - t; t = performance.now(); run(G, 40); const per = (performance.now() - t) / 200;
  console.log(`  Netzaufbau ${rb.toFixed(1)} ms, Zeitschritt ${per.toFixed(2)} ms`); assert.ok(per < 12);
});

test('Offline-Zeit wird nachgerechnet', () => { const G = new Game(Game.fresh(5)); rich(G); near(G, 'depot', -8, 0); near(G, 'gatherer', -7, -3); run(G, 6); const r = G.offline(1800); assert.ok(r.sec >= 1799); assert.ok(Object.keys(r.got).length); });
