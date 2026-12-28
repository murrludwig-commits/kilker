import test from 'node:test';
import assert from 'node:assert/strict';
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { D, fmt } = await import('../js/num.js');
const G = await import('../js/engine.js');
const SV = await import('../js/save.js');
const K = await import('../js/extras.js');
const E = await import('../js/data/extras.js');
const N = await import('../js/kern.js');
const M = await import('../js/multi.js');
const T = await import('../js/story.js');
const KD = await import('../js/data/kern.js');
const MD = await import('../js/data/multi.js');
const SD = await import('../js/data/story.js');
const { DEPTS, AREAS } = await import('../js/data/departments.js');
const { RELICS } = await import('../js/data/relics.js');
const { universe } = await import('../js/data/universes.js');
const reset = f => { const s = G.fresh(); f?.(s); G.setState(s); return G.S; };
const give = (s, d, l) => { s.res[d] = D.log(l); s.tot[d] = D.log(l); };

test('große Zahlen', () => {
  assert.ok(Math.abs(D.of(1e3).add(D.of(5)).num() - 1005) < 1e-9);
  assert.equal(D.log(500000).add(D.log(3)).log10(), 500000);
  assert.ok(D.of(5).sub(D.of(9)).zero);
  assert.ok(D.of(1000).sub(D.of(999)).num() - 1 < 1e-9);
  assert.equal(D.parse(D.log(12345.5).toString()).log10().toFixed(6), '12345.500000');
  assert.equal(fmt(1234), '1.234'); assert.equal(fmt(1.5e6), '1,50 Mio'); assert.equal(fmt(D.log(100)), '1,00e100');
});
test('Mengenkauf kostet so viel wie Einzelkäufe', () => {
  let s = reset(s => give(s, 1, 8)); for (let i = 0; i < 10; i++) G.buyProd(1, 0, 1); const a = s.res[1].num();
  s = reset(s => give(s, 1, 8)); assert.equal(G.buyProd(1, 0, 10), 10); assert.ok(Math.abs(a - s.res[1].num()) < 1);
  s = reset(s => give(s, 1, 8)); G.buyProd(1, 0, 'max'); assert.ok(!G.prodOffer(1, 0, 1).ok); assert.ok(!s.res[1].zero);
  s = reset(s => give(s, 1, 2)); assert.equal(G.buyProd(1, 0, 1000), 0); assert.equal(s.own[1][0], 0);
});
test('Offline läuft nur, was automatisiert ist', () => {
  const s = reset(s => { s.unl[2] = 1; s.own[1][0] = 20; s.own[2][0] = 20; s.mgr[2] = { l: 0, s: 0 }; });
  const r = G.offline(3600);
  assert.ok(s.res[1].zero, 'Energie ohne Manager pausiert'); assert.ok(s.res[2].num() > 0, 'Teilchen mit Manager laufen');
  assert.deepEqual(r.paused.map(d => d.id), [1]);
  const before = s.res[2]; G.offline(400 * 3600); assert.ok(s.res[2].gt(before)); assert.equal(G.offline(1e6).used, 8 * 3600);
});
test('Wiedergeburt: +1 % und richtige Behalte-Regeln', () => {
  const s = reset(s => { give(s, 1, 5.1); s.own[1][0] = 50; s.sk.l = [[3, 3, 3, 0, 0, 0]]; s.unl[2] = 1; s.mgr[1] = { l: 1, s: 0 }; s.rs.e1 = 1; s.rel[0] = 4; });
  assert.ok(G.rebirth()); assert.equal(s.rb, 1); assert.ok(Math.abs(10 ** G.rebirthLog(1, {}) - 1.01) < 1e-9);
  assert.equal(s.own[1][0], 0); assert.deepEqual(s.sk.l, []); assert.ok(s.res[1].zero);
  assert.ok(s.mgr[1] && s.unl[2] && s.rs.e1 && s.rel[0] === 4);
});
test('Prestige: Belohnungsstufen und vollständiger Reset', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(n => Math.round(10 ** G.prBase(n))), [2, 15, 100, 15000, 1e6, 1e9]);
  const s = reset(s => { give(s, 1, 40); s.rb = 12; s.rt = { w0: 2, a1: 1 }; s.rs.e1 = 1; s.mgr[1] = { l: 1, s: 0 }; s.own[1][0] = 9; s.rel[0] = 4; s.unl[2] = 1; s.auto.up = { on: 1, cfg: 0 }; });
  assert.ok(G.canPrestige()); assert.ok(G.prestige());
  assert.equal(s.pr, 1); assert.equal(s.rb, 0); assert.deepEqual([s.rt, s.rs, s.auto], [{}, {}, { up: { on: 1, cfg: 0 } }]); assert.ok(s.mgr[1], 'Zeile 1: Manager bleiben'); assert.ok(G.L() < 40 && s.own[1].every(x => !x), 'Urenergie und Anlagen zurückgesetzt'); assert.equal(s.unl[2], 0); assert.equal(s.rel[0], 4);
  give(s, 1, 12); G.dirty(); G.recalc(); G.rebirth(); assert.equal(G.g('keepmgr'), 1, 'Prestige-Liste übersteht Wiedergeburt');
  give(s, 1, 120); s.rb = 50; assert.ok(G.prestige()); assert.ok(G.g('autorb') > 0 && G.g('keepmgr') > 0, 'Prestige-Liste übersteht Prestige und wächst');
});
test('genau drei Aufstiege je Universum, dann das nächste', () => {
  const s = reset();
  for (let i = 1; i <= 7; i++) {
    s.pr = 40; s.at = { a0: 1 }; give(s, 1, 5000); s.uc[1] = D.of(77); if (i % 3 === 0) { assert.ok(!G.canAscend(), 'der Hüter versperrt den dritten Aufstieg'); s.x.boss.ub[s.u] = 1; } assert.ok(G.ascend(), 'Aufstieg ' + i);
    assert.equal(s.asc, i); assert.equal(s.u, 1 + Math.floor(i / 3)); assert.equal(s.pr, 0); assert.equal(G.g('keepmgr') > 0, false, 'Liste beginnt nach dem Aufstieg von vorn'); assert.equal(s.at.a0, 1); assert.equal(s.uc[1].num(), 77);
  }
  assert.ok(G.ascLog(2, {}) > G.ascLog(1, {}));
  for (let u = 1; u < 60; u++) assert.equal(universe(u).techs.length, 6);
});
test('Relikte: Anzahl, Höchstmengen, Duplikate erhöhen den Bonus', () => {
  assert.ok(RELICS.length >= 250 && RELICS.length <= 500); assert.equal(new Set(RELICS.map(r => r.name)).size, RELICS.length);
  const s = reset(s => { s.unl[16] = 1; give(s, 16, 60); give(s, 1, 200); });
  for (let i = 0; i < 25; i++) { G.draw(1, 'max'); s.dr[1] = 0; give(s, 16, 60); }
  for (const id in s.rel) assert.ok(s.rel[id] <= RELICS[id].max);
  const r = RELICS.find(x => x.t === 'all'); reset(s => { s.rel[r.id] = 1; }); const a = G.g('all'); reset(s => { s.rel[r.id] = 5; }); assert.ok(G.g('all') > a);
});
test('Automatisierung einzeln freischalten und einstellen', () => {
  const s = reset(s => { s.unl[7] = 1; s.ct.rb = 1; give(s, 7, 3); give(s, 1, 10); });
  G.runAutos(); assert.equal(s.own[1][0], 0); assert.ok(G.unlockAuto('b1')); assert.ok(!G.unlockAuto('b1')); G.runAutos(); assert.ok(s.own[1][0] > 0);
  s.auto.b1.on = 0; const n = s.own[1][0]; give(s, 1, 20); G.runAutos(); assert.equal(s.own[1][0], n);
});
test('Fusion: 3 zu 1, geheime Rezepte', () => {
  const s = reset(s => { s.mc[0] = { 1: 10 }; }); assert.equal(G.fuse(0), 4); assert.deepEqual(s.mc[0], { 1: 1, 3: 1 });
  s.mc[0] = { 4: 1 }; s.mc[1] = { 4: 1 }; assert.ok(G.combine(0, 1).ok); assert.equal(s.rc[0], 1); assert.ok(!G.combine(0, 5).ok);
});
test('Herausforderung: Regeln greifen und Abschluss zählt', () => {
  const s = reset(s => { s.ct.pr = 5; s.pr = 3; }); G.startCh(1, 0); assert.ok(G.click().v.zero); assert.equal(G.rbGain(), 0);
  give(s, 1, 31); G.tick(1); assert.ok(s.ch.done['1-0']); assert.equal(s.ch.act, null);
});
test('Speichern, Laden, Beschädigung, Export', async () => {
  let s = reset(s => { give(s, 1, 4321.5); s.own[1][2] = 7; s.mgr[3] = { l: 2, s: 1 }; s.uc = { 1: D.of(5) }; s.set.amt = 'max'; });
  assert.ok(SV.save()); reset(); assert.ok((await SV.load()).found);
  assert.equal(G.S.res[1].log10().toFixed(3), '4321.500'); assert.equal(G.S.own[1][2], 7); assert.deepEqual(G.S.mgr[3], { l: 2, s: 1 }); assert.equal(G.S.set.amt, 'max'); assert.ok(G.S.uc[1] instanceof D);
  const x = SV.exportText(); assert.equal(SV.peek(JSON.stringify(SV.readText(x))).play, 0); assert.equal(SV.readText(x.slice(0, -40)), null); assert.equal(SV.readText('Unsinn'), null);
  SV.backup('Test'); { const w = JSON.parse(mem.get('eu.save')); w.data = w.data.replace('4', '5'); mem.set('eu.save', JSON.stringify(w)); } reset();
  const r = await SV.load(); assert.ok(r.found && r.damaged); assert.equal(G.S.own[1][2], 7, 'Backup springt ein');
  for (let i = 0; i < 12; i++) SV.backup('n' + i); assert.ok(SV.backups().length <= 6);
  const old = JSON.parse(JSON.stringify(G.S)); delete old.chn; delete old.set.q; const v = SV.revive(JSON.stringify(old)); assert.equal(v.chn.length, 16); assert.equal(v.set.q, 2, 'ältere Stände werden ergänzt');
});
test('neun Bereiche mit erfüllbaren, beschrifteten Bedingungen; alte Stände mit 26 Abteilungen werden übernommen', () => {
  assert.equal(AREAS.length, 9); reset();
  for (const d of AREAS) { assert.equal(d.prods.length, d.id === 1 ? 12 : 8); assert.ok(d.prods.every((_, t) => Number.isFinite(G.prodCost(d.id, t).c0) && G.prodCost(d.id, t).lg > 0)); for (const c of d.need) { assert.equal(typeof G.condOk(c), 'boolean'); assert.ok(!/undefined/.test(G.condText(c))); assert.ok(!['res', 'own'].includes(c[0]) || AREAS.some(a => a.id === c[1])); } if (d.from > 1) assert.ok(!DEPTS[d.from - 1].gone); }
  const s = reset(s => { for (let i = 1; i < 27; i++) s.unl[i] = 1; s.res[8] = D.of(500); s.own[5] = [9, 9]; s.mgr[14] = { l: 1, s: 0 }; s.auto.b5 = { on: 1, cfg: 2 }; }); assert.equal(s.unl.filter(Boolean).length, 9); assert.ok(s.res[7].num() >= 499); assert.equal(s.mgr[14], null); assert.ok(!s.auto.b5); G.tick(1); assert.ok(Number.isFinite(G.L()) || s.tot[1].zero);
});

test('Ekstase und Kernfunken', () => {
  reset(s => { s.own[1][0] = 10; }); G.heat.v = 0; G.heat.lock = 0; for (let i = 0; i < 80; i++) G.click(); assert.equal(G.S.ct.eks, 1); assert.ok(G.S.buffs.some(b => b.name === 'Ekstase'));
  G.missOrb(); let r; for (let i = 0; i < 10; i++) r = G.catchOrb(); assert.equal(r.streak, 10); assert.equal(r.jackpot.list.length, 1); G.missOrb(); assert.equal(G.catchOrb().streak, 1);
});
test('Wiedergeburten: Kontostand geteilt durch Preis, ohne Obergrenze', () => {
  const l = Math.log10; reset(s => give(s, 1, 5 + l(8))); assert.equal(G.rbGain(), 8); G.rebirth(); assert.equal(G.S.rb, 8); assert.equal(G.rbPrice(), 5, 'der Preis bleibt gleich');
  reset(s => give(s, 1, 5 + l(7.9))); assert.equal(G.rbGain(), 7);
  reset(s => give(s, 1, 10)); assert.equal(G.rbGain(), 1e5); G.S.res[1] = D.log(6); assert.equal(G.rbGain(), 10, 'ausgegebene Energie zählt nicht');
  reset(s => { s.res[1] = D.log(12); }); assert.equal(G.rbGain(), 0, 'Startenergie zählt nicht');
  reset(s => { give(s, 1, 5); s.rt = { w0: 1, w1: 1 }; }); assert.equal(G.rbGain(), 2);
  reset(s => { give(s, 1, 5 + l(3)); s.rt = { w1: 1, w3: 1, w5: 1, w7: 1 }; }); assert.equal(G.rbPaid(), 3); assert.equal(G.rbGain(), 3e4, 'alle Vervielfacher zusammen');
  const o = reset(s => { s.rt = { r2: 2 }; s.pt = { p19: 1 }; s.pp = D.of(5); s.pr = 1; }); assert.equal(o.rb, 9); assert.deepEqual(o.rt, {}, 'alte Knoten erstattet'); assert.ok(!('pt' in o) && !('pp' in o) && G.g('keepmgr') > 0, 'Prestigebaum durch Liste ersetzt');
  reset(s => { give(s, 1, 1e5); s.rb = 1e150; }); assert.ok(Number.isFinite(G.rbGain()) && Number.isFinite(G.rbPrice()));
});
test('Seelen und Seelenstrom sind vollständig entfernt', () => {
  const s = reset(s => { give(s, 1, 10); s.pr = 12; }); G.tick(1); assert.equal(s.rb, 0, 'ohne Reset gibt es keine Wiedergeburten');
  assert.ok(!RELICS.some(r => /seele/i.test(r.name))); for (const [l] of [G.TREES.rt, G.TREES.at]) assert.ok(!l.some(n => /seele|rbpas/i.test(n.name + n.fx))); for (let n = 1; n < 40; n++) assert.ok(!/seele|rbpas/i.test(JSON.stringify(G.prestigeRow(n))));
});
test('Bäume: jeder Vorgänger existiert und jeder Knoten ist erreichbar', () => {
  reset(s => { s.pr = 12; });
  for (const [list] of [G.TREES.rt, G.TREES.at]) { assert.equal(new Set(list.map(n => n.id)).size, list.length); const got = new Set(); for (let i = 0; i < 40; i++) for (const n of list) if ((!n.req.length || n.req.some(r => got.has(r))) && (!n.hid || n.hid.every(r => got.has(r)))) got.add(n.id); assert.equal(got.size, list.length); for (const n of list) for (const r of [...n.req, ...(n.hid || []), ...(n.alt ? [n.alt] : [])]) assert.ok(list.some(x => x.id === r), n.id + ' braucht ' + r); }
});
test('Wiedergeburtsbaum: Entweder-oder, verborgene Felder, Vergolden, Rabatt, Zurücksetzen, Aufteilungen', () => {
  const s = reset(s => { s.pr = 1; s.rb = s.rbt = 1e90; s.rt = { w0: 1, b1: 1, b2: 1, b3: 1, b4: 1 }; }), N = id => G.TREES.rt[0].find(n => n.id === id);
  assert.ok(G.buyNode('rt', 'b5')); assert.ok(!G.buyNode('rt', 'b6'), 'nur einer von zwei Wegen'); assert.ok(!G.nodeShown(N('b11'))); assert.ok(G.buyNode('rt', 'b7')); s.rt.b9 = 1; assert.ok(G.nodeShown(N('b11')));
  assert.ok(G.buyNode('rt', 'w1')); G.recalc(); const g0 = G.g('rbn'); assert.ok(G.gild('w1')); G.recalc(); assert.ok(Math.abs(G.g('rbn') - g0 - Math.log10(2)) < 1e-9); assert.ok(!G.canGild(N('b7')) && !G.gild('w1'));
  s.rt = { w1: 1 }; G.dirty(); G.recalc(); const c = G.nodeState('rt', N('b4')).cost; assert.ok(G.buyNode('rt', 'w2')); G.recalc(); assert.equal(G.nodeState('rt', N('b4')).cost, c / 2);
  const q = reset(s => { s.rb = s.rbt = 1e5; }); for (const id of ['w0', 'w1', 'k1', 'k1', 'k2', 'g1']) { assert.ok(G.buyNode('rt', id), id); G.recalc(); } const rt = { ...q.rt }; assert.ok(q.rb < 1e5); G.saveLo(1); G.respec(); assert.equal(q.rb, 1e5); assert.deepEqual(q.rt, {}); assert.ok(G.loadLo(1)); assert.deepEqual(q.rt, rt); assert.equal(q.rb + q.rtp, 1e5);
  assert.equal(reset().pr, 0); assert.ok(!N('z1a')); reset(s => { s.pr = 2; }); assert.ok(N('z2e') && !N('z3a'), 'je Prestige eine neue Wurzelreihe');
});
test('Schlüsselfelder: Schalter, Lieblingsanlage nur einmal, Startanlagen, Erinnerung, Glück und Rekord', () => {
  let s = reset(s => { s.own[1][0] = 10; s.rt = { b9: 1, v5: 1 }; }); const p0 = G.prodE, sp = G.speed; s.tg.aon = 1; G.recalc(); assert.ok(Math.abs(G.prodE - p0 - Math.log10(20)) < 1e-6); s.mgr[1] = { l: 0, s: 0 }; assert.ok(G.offline(3600).aon && s.tot[1].zero, 'kein Offline-Ertrag'); s.tg.slow = 1; G.recalc(); assert.ok(Math.abs(G.speed - sp / 2) < 1e-9);
  s = reset(s => { s.own[1] = [10, 10]; s.rt = { b7: 1 }; }); const a = G.prodE; assert.ok(G.setFav(1)); G.recalc(); assert.ok(G.prodE > a); assert.ok(!G.setFav(0)); assert.equal(s.fav, 1);
  s = reset(s => { give(s, 1, 6); s.own[1] = [80, 7]; s.rt = { b2: 3 }; }); G.rebirth(); assert.deepEqual(s.own[1].slice(0, 3), [30, 7, 0]);
  s = reset(s => { give(s, 1, 200); s.rb = s.rbt = 500; s.rt = { v9: 1, w1: 1, k1: 2 }; }); assert.ok(G.setMem('k1')); assert.ok(G.prestige()); assert.deepEqual(s.rt, { k1: 2 });
  s = reset(s => { give(s, 1, 7); s.rt = { w4: 1 }; }); assert.equal(G.rbGain(), 150); G.rebirth(); give(s, 1, 6.5); G.recalc(); assert.ok(!G.rbRecord());
  s = reset(s => { s.rt = { g8: 1 }; s.ct.run = 9; give(s, 1, 6); }); G.rebirth(); assert.equal(s.golden, 1);
  s = reset(s => { s.own[1][0] = 10; s.rt = { k9: 1 }; }); G.heat.v = 0; G.heat.lock = 0; for (let i = 0; i < 160; i++) G.click(); assert.ok(s.buffs.some(b => b.two), 'Ekstase zündet zweimal');
});
test('Urenergie-Skilltree: endlos, öffnet Bahn für Bahn, jeder Durchlauf anders, beginnt bei jedem Reset neu', () => {
  const s = reset(s => give(s, 1, 12)); assert.ok(G.skOpen(0) && !G.skOpen(1)); assert.ok(!G.buySk(1, 0)); for (const i of [0, 1, 2]) assert.ok(G.buySk(0, i)); assert.ok(G.skOpen(1)); assert.equal(G.skTop(), 1);
  const n = G.runSk(); assert.ok(n > 20 && s.deep >= 5); const p = JSON.stringify(G.skRing(8)); give(s, 1, 8); G.rebirth(); assert.deepEqual(s.sk.l, []); assert.ok(s.deep >= 5, 'Rekordtiefe bleibt'); s.sk.s++; assert.notEqual(JSON.stringify(G.skRing(8)), p);
  let gold = 0, gift = 0; for (let k = 0; k < 400; k++) { const r = G.skRing(k); assert.equal(r.length, 6); for (const x of r) { assert.ok(Number.isFinite(x.c) && x.max > 0); gold += x.gold; gift += x.gift; } if (k) assert.ok(r[0].c > G.skRing(k - 1)[0].c); } assert.ok(gold > 10 && gift > 10);
  reset(s => { give(s, 1, 3000); s.ch.act = null; }); G.runSk(1, 5000); G.recalc(); assert.ok(Number.isFinite(G.L()));
});
test('Wiedergeburtsbaum kostet aktive Wiedergeburten samt Bonus', () => {
  const s = reset(s => { s.rb = 100; s.rbs = 100; }), p = G.rbPrice(), b = 10 ** G.rebirthLog(s.rb); assert.ok(Math.abs(b - 2) < 1e-9);
  assert.ok(G.buyNode('rt', 'w0')); assert.equal(s.rb, 95); assert.ok(Math.abs(10 ** G.rebirthLog(s.rb) - 1.95) < 1e-9); assert.equal(G.rbPrice(), p, 'Preis sinkt nicht durch Ausgeben');
  s.rb = 24; assert.ok(!G.buyNode('rt', 'w1')); s.rb = 25; assert.ok(G.buyNode('rt', 'w1')); assert.equal(s.rb, 0); assert.ok(G.rbEver() >= 100, 'zählt für Prestige weiter');
  const old = G.fresh(); old.rb = 10; old.seeds = '40'; G.setState(old); assert.equal(G.S.rb, 50, 'frühere Baumwährung getauscht'); assert.ok(!('seeds' in G.S));
});
test('Prestige-Liste: jede Zeile anders, Auto-Wiedergeburt kommt mit Prestige 2', () => {
  for (let n = 1; n <= 60; n++) { const r = G.prestigeRow(n), q = G.prestigeRow(n + 1); assert.ok(r.name && r.fx !== q.fx && r.name !== q.name); assert.ok(G.prBase(n + 1) > G.prBase(n)); }
  reset(s => { s.pr = 1; s.ct.rb = 1; }); assert.ok(!G.unlockAuto('rb'));
  const s = reset(s => { s.pr = 2; s.ct.rb = 1; }); assert.ok(G.unlockAuto('rb')); give(s, 1, 9); G.runAutos(); assert.equal(s.rb, 0, 'nicht im Sekundentakt'); s.runT = 30; G.runAutos(); assert.ok(s.rb >= 1e4 && s.res[1].log10() < 9, 'läuft von selbst');
  reset(s => { s.pr = 60; }); assert.ok(Number.isFinite(G.prodE) || G.prodE === -Infinity);
});
test('Alte Stände mit Missionen: Bonus und Erfolge bleiben, die Missionen verschwinden', () => {
  const s = reset(s => { s.msn = { n: 40, next: 43, slots: [{ i: 40, kind: 'buy', goal: 5, base: 0 }] }; s.ach = { msn0: 1, msn1: 1, buy0: 1 }; });
  assert.deepEqual(s.msn, { n: 40 }); assert.deepEqual(Object.keys(s.ach).sort(), ['buy0', 'orb0', 'orb1']);
  assert.ok(![...DEPTS].some(d => d.need.some(c => c[0] === 'msn')));
});
test('Eine Wiedergeburt kostet immer 100.000, egal wie viele man schon hat', () => {
  const s = reset(s => { s.rb = s.rbs = s.rbt = 5e8; s.ct.rb = 5e8; give(s, 1, Math.log10(164e9)); });
  assert.equal(G.rbPrice(), 5); assert.equal(G.rbGain(), 1640000);
  G.S.res[1] = G.S.tot[1] = D.log(30); assert.ok(Math.abs(Math.log10(G.rbGain()) - 25) < 1e-6, 'auch große Mengen genau Kontostand durch Preis');
});
test('Anlagen kaufen sich ab der ersten Wiedergeburt kostenlos, der Skilltree mit dem Feld Baumpfleger', () => {
  let s = reset(s => give(s, 1, 6)); assert.ok(!G.unlockAuto('b1') && !G.unlockAuto('up')); G.runAutos(); assert.equal(s.own[1][0], 0);
  G.rebirth(); s = G.S; assert.ok(G.unlockAuto('b1') && !G.unlockAuto('up') && !G.unlockAuto('click')); s.rt.w0 = 1; s.rb = 20; assert.ok(G.buyNode('rt', 'a1')); assert.equal(s.auto.up.on, 1, 'läuft sofort'); give(s, 1, 8); G.recalc();
  const u = s.ct.up; G.runAutos(); assert.ok(s.own[1][0] > 0 && s.ct.up > u);
  give(s, 1, 40); s.rb = s.rbt = 50; s.auto.click = { on: 1, cfg: 0 }; s.auto.up.cfg = 1; assert.ok(G.prestige()); assert.deepEqual(G.S.auto, { b1: { on: 1, cfg: 2 }, up: { on: 1, cfg: 1 } });
  s = reset(s => { s.rb = 1e6; s.rt = { a4: 1 }; }); assert.ok(G.buyNode('rt', 'a5')); assert.equal(G.autoCfg('rb'), 'x10', 'setzt nicht ständig zurück');
});
test('Prestige springt nicht: Wiedergeburtsbonus gebremst, einzigartige Relikte moderat, Naturgesetze entfernt', () => {
  const s = reset(s => { s.law = 3; s.laws = { 3: 1 }; s.offer = [1, 2, 4]; }); assert.ok(!('law' in s) && !('laws' in s) && !('offer' in s)); assert.ok(!G.breakdown('all').some(x => /gesetz/i.test(x[0])));
  assert.ok(Math.abs(10 ** G.rebirthLog(1000) - 11) < 1e-6, 'bis ×10.000 zählt jede Wiedergeburt voll'); assert.ok(G.rebirthLog(1e18) > G.rebirthLog(1e9) && G.rebirthLog(1e18) < 9);
  assert.ok(RELICS.filter(r => r.r >= 11).every(r => r.v <= 20));
});
test('Mehr Anlagen: alte Stände mit fünf Anlagen wachsen mit, neue produzieren', async () => {
  const old = G.fresh(); old.own = old.own.map(() => [7, 1, 0, 0, 0]); const s = SV.revive(JSON.stringify(old)); G.setState(s);
  assert.equal(G.S.own[1].length, 12); assert.equal(G.S.own[2].length, 8); assert.deepEqual(G.S.own[1].slice(0, 6), [7, 1, 0, 0, 0, 0]); assert.equal(new Set(DEPTS.flatMap(d => d.prods)).size, 12 + 8 * 8, 'Namen eindeutig');
  reset(s => { s.own[1] = [3]; }); assert.deepEqual(G.S.own[1], [3, ...Array(11).fill(0)]);
  for (let t = 5; t < 12; t++) { reset(s => give(s, 1, 60)); const b = G.prodE; assert.equal(G.buyProd(1, t, 1), 1); G.recalc(); assert.ok(G.prodE > b); }
});
test('Auto-Wiedergeburt: große feste Werte und mitwachsende Stufen', () => {
  const o = G.AUTO.rb.opts, at = v => o.findIndex(x => x[0] === v); assert.equal(o[at(1e15)][1], '1 Brd'); assert.equal(at(1e15), 9, 'alte Einstellungen behalten ihre Nummer'); assert.ok(at(1e200) > 0);
  const run = (v, rb, e) => { const s = reset(s => { s.pr = 2; s.ct.rb = 1; s.rb = s.rbt = rb; s.auto.rb = { on: 1, cfg: at(v) }; s.runT = 30; give(s, 1, e); }), g = G.rbGain(); G.runAutos(); return [s.rb > rb, g]; };
  assert.ok(run('x10', 1e6, 11)[0], '1e6 möglich mal 10 aus der Liste sind 9 Mio oder mehr'); assert.ok(!run('x100', 1e6, 11)[0]); assert.ok(run('x10', 0, 5)[0]); assert.ok(!run(1e18, 1e6, 20)[0]); assert.ok(run(1e18, 1e6, 23)[0]);
});
const wait = (s, x) => { s.t += x; };
test('Forschung läuft mit Zeit und Warteschlange, Bekanntes geht schneller', () => {
  const s = reset(s => { s.unl[15] = 1; give(s, 15, 30); }); for (let i = 0; i < 3; i++) assert.ok(G.buyRs('e1')); assert.ok(!G.buyRs('e1'), 'höchstens drei Stufen'); assert.ok(!G.rsState('e2').open); assert.equal(s.rs.e1, undefined);
  G.tick(13); assert.equal(s.rs.e1, 1); assert.ok(G.buyRs('e2')); G.tick(120); assert.equal(s.rs.e1, 3); assert.equal(s.rs.e2, 1); assert.ok(G.rsTime('e1', 0) < 1); for (let i = 0; i < 9; i++) G.buyRs('m1'); assert.ok(s.x.rq.length <= G.RQ_MAX);
});
test('Bereiche: Level, Partner, kleine Spiele', () => {
  const s = reset(s => { for (const a of AREAS) { s.unl[a.id] = 1; s.own[a.id][0] = 10; } }); const p = G.rate[2]; assert.ok(K.setPair(2) && K.setPair(3) && !K.setPair(7)); G.recalc(); assert.ok(G.rate[2] > p + .5); assert.ok(!K.setPair(1));
  for (let i = 0; i < 40; i++) G.tick(10); assert.ok(K.levelOf(2) > 0); assert.ok(K.collide() && !K.collide()); give(s, 3, 20); assert.equal(K.mix(0, 2).neu, 5); assert.ok(!K.mix(0, 2).neu);
  assert.ok(K.setGal(1) && !K.setGal(2)); s.x.star = 600; assert.ok(K.ignite() > 600); assert.equal(s.x.star, 0); s.x.dig.e = 30; let n = 0; for (let i = 0; i < 25 && !n; i++) n = K.dig(i)?.done ? 1 : 0; assert.ok(n, 'beide Relikte gefunden, neues Feld');
  const got = new Set(E.MIX.map(m => m[2])); for (let i = 4; i < E.ELEMENTS.length; i++) assert.ok(got.has(i), E.ELEMENTS[i] + ' ist herstellbar'); const have = new Set([0, 1, 2, 3]); for (let k = 0; k < 30; k++) for (const [a, b, c] of E.MIX) if (have.has(a) && have.has(b)) have.add(c); assert.equal(have.size, E.ELEMENTS.length);
});
test('Bank: Festgeld, Kredit, Börse, Prestige schließt die Konten', () => {
  const s = reset(s => { give(s, 1, 8); s.own[1][0] = 50; }); assert.ok(!K.deposit(0), 'erst nach der ersten Wiedergeburt'); s.ct.rb = 1; assert.ok(K.deposit(0) && !K.deposit(0)); assert.ok(Math.abs(s.res[1].num() - 5e7) < 10); assert.ok(K.withdraw(0).early); assert.ok(Math.abs(s.res[1].num() - 1e8) < 100);
  K.deposit(0); wait(s, 601); const w = K.withdraw(0); assert.ok(!w.early && 10 ** w.l >= 7.4e7); assert.equal(s.x.bank.coins, 11); const p = G.prodE; assert.ok(K.loan(0) && !K.loan(0)); assert.ok(G.prodE < p, 'Rate geht ab'); for (let i = 0; i < 170; i++) G.tick(10); assert.equal(s.x.bank.debt, 0); assert.equal(s.x.bank.coins, 13);
  const st = s.x.bank.st[0]; st.p = 5; assert.equal(K.trade(0, 2), 2); st.p = 11; assert.equal(K.trade(0, -99), -2); assert.ok(Math.abs(s.x.bank.coins - 25) < 1e-9 && s.sec[22]); K.deposit(1); give(s, 1, 60); s.rb = s.rbt = 90; assert.ok(G.prestige()); assert.deepEqual(s.x.bank.dep, []); assert.ok(s.x.bank.coins > 20);
});
test('Riese: Klicks schaden, Belohnung, Ablauf', () => {
  const s = reset(s => { s.ct.click = 200; s.best = 9; s.own[1][0] = 5; }); assert.ok(K.startBoss() && !K.startBoss()); for (let i = 0; i < 400 && K.boss; i++) G.click(); assert.equal(s.x.boss.n, 1); assert.ok(!K.bossReady()); wait(s, 700); assert.ok(K.startBoss()); wait(s, 40); G.tick(1); assert.equal(K.boss, null); assert.equal(s.x.boss.n, 1);
});
test('Prestige: Auswahl, Zwischenziele, Ränge, Prüfungen', () => {
  const s = reset(s => { give(s, 1, 40); s.rb = s.rbt = 90; s.own[1][0] = 1; }); G.tick(1); assert.equal(s.x.steps, 4); assert.ok(G.prestige()); assert.equal(s.x.steps, 0); assert.equal(s.x.pick.off.length, 3); assert.ok(K.choose(s.x.pick.off[1])); assert.equal(s.x.pick.off, null); assert.equal(K.rankOf(), 0);
  assert.ok(K.startTrial(0)); assert.ok(G.click().v.zero); give(s, 1, 60); G.tick(1); assert.equal(K.trialTier(0), 1); assert.equal(s.ch.act, null); assert.equal(G.chGoal(0, 0), 46);
});
test('Relikte: Sets, Vitrine, Verschmelzen, garantierter Fund', () => {
  for (const q of E.RSETS) assert.ok(q.ids.length >= 3, q.name); const s = reset(s => { s.rel[0] = 9; s.rel[1] = 5; s.unl[16] = 1; }); assert.equal(K.spare(0), 12); const m = K.meld(0); assert.equal(RELICS[m.list[0].id].r, 1); assert.equal(K.spare(0), 2); assert.ok(s.rel[0] >= 1 && s.rel[1] >= 1); assert.equal(K.meld(0), null);
  assert.ok(K.vitrine(0)); assert.ok(!K.vitrine(99)); assert.ok(K.vitrine(0)); assert.deepEqual(s.x.vit, []); s.x.pity = G.PITY - 1; const r = G.draw(1, 1, true); assert.ok(RELICS[r.list[0].id].r >= 5);
});
test('Kosmos: Haustier, Expeditionen, Sonnensystem, Weltmaschine, Manager, Bauteile', () => {
  const s = reset(s => { s.ct.rb = 1; for (const d of [3, 7, 9, 10]) { s.unl[d] = 1; give(s, d, 30); } s.mc[0] = { 2: 5 }; s.mgr[1] = { l: 0, s: 0 }; });
  assert.ok(K.adopt(1, 'Lumi') && !K.adopt(0, 'x')); assert.ok(K.feed() && !K.feed()); assert.ok(K.petLevel() >= 1); assert.ok(K.send(0, 0) && !K.send(0, 1) && !K.send(1, 0)); assert.equal(K.land(0), null); wait(s, 1801); assert.equal(K.land(0).coins, 2);
  assert.ok(K.addPlanet(3, 'Erde')); assert.ok(s.sec[12]); assert.ok(K.growPlanet(0)); assert.equal(s.x.sol[0].l, 2); assert.ok(K.buildMega() && !K.buildMega()); G.tick(601); assert.equal(s.x.mega.i, 1); assert.ok(K.setMod(0, 1)); assert.ok(G.breakdown('click').some(x => x[0] === 'Bauteile')); assert.ok(K.mgrOf(1)); assert.ok(K.reroll(1) && !K.reroll(1)); assert.ok(K.overload() && !K.overload());
});
test('Universen: Zurückreisen und eigene Regel, Aufholen nach Reset, Speichern der Zusatzsysteme', () => {
  const s = reset(s => { s.u = 2; s.asc = 3; s.ct.pr = 9; s.own[1][0] = 9; }); assert.ok(K.visit(1)); assert.equal(G.mechKind(), 'spark'); assert.ok(!K.visit(3)); G.tick(5); assert.ok(G.ucOf(1).num() > 0); K.visit(2); assert.equal(G.cu(), 2);
  s.ct.run = 1; s.x.pk = 9999; G.recalc(); const a = G.speed; s.x.pk = 0; G.recalc(); assert.ok(Math.abs(a / G.speed - 3) < 1e-6);
  s.x.sol = [{ t: 1, l: 3, n: 'Test' }]; s.x.el.push(5); s.x.pick.off = [1, 2, 3]; s.x.exp[1] = { i: 2, end: 99 }; const v = SV.revive(JSON.stringify(s)); assert.deepEqual([v.x.sol, v.x.el, v.x.pick.off, v.x.exp], [s.x.sol, s.x.el, s.x.pick.off, s.x.exp]); const o = JSON.parse(JSON.stringify(G.fresh())); delete o.x; assert.ok(SV.revive(JSON.stringify(o)).x.bank);
});
test('Alles kaufen: jede Seite kauft, was geht, und lässt Entscheidungen offen', () => {
  const s = reset(s => { s.ct.rb = 5; s.ct.pr = 3; s.pr = 1; s.rb = s.rbt = 1e7; s.ap = 9; s.x.bank.coins = 200; s.uc = { 1: D.log(9) }; for (const a of AREAS) { s.unl[a.id] = 1; s.own[a.id][0] = 5; give(s, a.id, a.id === 1 ? 40 : 12); } s.x.sol = [{ t: 0, l: 1, n: 'A' }, { t: 1, l: 4, n: 'B' }]; }); s.asc = 1;
  for (const [k, v] of [['relic'], ['bank'], ['home'], ['rs'], ['mach'], ['auto'], ['sol'], ['exp', 1], ['borse'], ['rt'], ['at'], ['uni', 1]]) { assert.ok(K.ALL[k](v), k); G.recalc(); } for (const a of AREAS) give(s, a.id, a.id === 1 ? 60 : 14); assert.ok(K.ALL.prod(2)); assert.ok(K.ALL.dept()); s.x.bank.coins = 200; assert.ok(K.ALL.shop() > 3);
  assert.ok(!s.rt.b5 && !s.rt.b6 && !s.rt.k6 && !s.rt.k7, 'Entweder-oder bleibt frei'); assert.ok(s.rb >= 0 && s.x.bank.coins >= 0 && AREAS.every(a => s.res[a.id].log10() >= -Infinity && !Number.isNaN(s.res[a.id].log10()))); assert.equal(s.x.sol[0].l >= 4, true); assert.equal(s.x.rq.length, G.RQ_MAX); assert.equal(K.ALL.rt(), 0);
});
const uni = f => reset(s => { s.ct.pr = 1; s.pr = 1; s.ct.rb = 1; s.own[1][0] = 9; f?.(s); });
test('Relikte: die ersten 312 behalten ihre Nummern, Universumsrelikte hängen hinten an', () => {
  assert.equal(RELICS.length, 330); assert.ok(RELICS.every((r, i) => r.id === i)); assert.equal(RELICS[0].name, 'Rostiger Kompass'); assert.equal(RELICS[311].name, 'Ich war hier'); assert.ok(RELICS.slice(312).every(r => r.r === 13 && r.u >= 1 && r.u <= 6)); reset(s => { s.unl[16] = 1; }); for (let i = 0; i < 400; i++) for (const x of G.draw(2, 1, true).list) assert.ok(RELICS[x.id].r < 11);
});
test('Kernlabor: 28 Zweifach- und 10 Geheimreaktionen, Ketten, Essenz, Splitter', () => {
  assert.equal(KD.PAIRS.length, 28); assert.equal(new Set(KD.PAIRS.map(p => p.id)).size, 28); assert.equal(KD.TRIPLES.length, 10); for (const r of [...KD.PAIRS, ...KD.TRIPLES]) assert.ok(r.el.every((e, i) => !i || e > r.el[i - 1]) && r.name && r.fx);
  const s = uni(); assert.equal(N.react([0]), null); assert.equal(N.react([0, 0]), null); const a = N.react([3, 0]); assert.equal(a.r.name, 'Feuersturm'); assert.ok(a.neu && a.chain === 1 && s.k.es[0] === 4 && s.k.sp > 0); assert.equal(N.react([0, 1]), null, 'kurze Pause'); wait(s, 6); const b = N.react([0, 2]); assert.equal(b.chain, 2); wait(s, 6); assert.equal(N.react([4, 5]).chain, 1, 'kein gemeinsames Element');
  wait(s, 6); const c = N.react([0, 1, 2]); assert.equal(c.r, null); assert.ok(c.near); s.k.es.fill(9); wait(s, 6); const d = N.react([1, 2, 4]); assert.equal(d.r.name, 'Genesis'); assert.ok(d.extra); s.k.sp = 9999; assert.ok(N.buyKup(0)); assert.ok(N.essMax() >= 13); assert.ok(!N.buyKup(10), 'geheime Verbesserung verborgen'); assert.ok(N.buyKup(7) && N.setAuto('03')); wait(s, 99); s.buffs = []; s.k.es.fill(5); G.tick(.1); assert.ok(s.buffs.some(b => b.name === 'Feuersturm'), 'automatische Mischung');
});
test('Überladung: Stufen, Nachteil nach Element, höhere Stufen erst mit Fortschritt', () => {
  let s = uni(); s.k.heat = 99; const o = N.react([1, 2]).over; assert.equal(o.n, 1); assert.equal(s.k.heat, 0); assert.ok(s.buffs.some(b => b.bad) || o.d === 0); for (let i = 0; i < 6; i++) { wait(s, 6); s.k.es.fill(9); s.k.heat = 99; N.react([1, 3]); } assert.equal(s.k.ol, N.olMax()); assert.ok(N.olMax() < 5);
  s = uni(); s.k.dom[1] = 50; s.k.heat = 99; const c = G.clickL; N.react([1, 7]); assert.ok(s.buffs.some(b => b.name === 'Flutwelle')); s = uni(); s.k.dom[0] = 50; s.k.es.fill(8); s.k.heat = 99; N.react([0, 2]); assert.ok(s.k.es[4] === 4); assert.ok(Number.isFinite(c)); assert.ok(N.enterState(0).name); assert.deepEqual(s.k.st, [0]);
});
test('Welten: getrennter Fortschritt, Ketten, Riesenmaschine, Material, Handel, Tore', () => {
  const s = uni(s => { s.u = 2; s.asc = 3; }); const a = M.W(1), b = M.W(2); K.visit(1); for (let i = 0; i < 80; i++) M.gather(); assert.ok(a.lv > 0 && b.lv === 0 && b.r[0] === 0, 'Universum 2 bleibt unberührt'); const snap = JSON.stringify(a); K.visit(2); M.gather(); assert.equal(JSON.stringify(a), snap); assert.ok(b.r[0] > 0);
  s.uc = { 1: D.log(9), 2: D.log(9) }; assert.ok(M.buyMach(1, 0)); assert.ok(!M.buyMach(1, 2), 'erst ab Stufe 5'); a.lv = 8; a.r = [1e4, 1e4, 1e4]; assert.ok(M.buyMach(1, 1) && M.buyMach(1, 2) && M.buyGiga(1)); a.r = [0, 0, 0]; a.k = [0, 5, 0]; G.tick(10); assert.equal(a.r[1], 0, 'ohne Vorstufe keine Veredelung'); a.r[0] = 1e3; G.tick(10); assert.ok(a.r[0] < 1e3 && a.r[1] > 0);
  a.r = [500, 500, 500]; assert.ok(M.craft(0)); assert.ok(a.r[0] < 500 && s.m.mats[0] === 1); assert.ok(!M.craft(10), 'geheime Welt fehlt'); const r = a.r[0]; const got = M.exchange([1, 0], [2, 0], 100); assert.ok(got > 0 && Math.abs(a.r[0] - (r - 100)) < 1e-9); assert.equal(M.exchange([1, 0], [1, 0], 10), 0); assert.equal(M.exchange([1, 0], [2, 0], 1e9), 0); assert.ok(M.rateOf([1, 0], [2, 0]) * M.rateOf([2, 0], [1, 0]) < 1, 'kein Gewinn durch Hin- und Hertauschen'); assert.ok(M.buildGate()); assert.equal(s.m.gates, 1);
});
test('Geheime Universen: nur durch Zufall oder Portal, eigene Gesetze, Ereignisse und Weltboss', () => {
  const s = uni(); assert.deepEqual(M.known(), [1]); assert.ok(!K.visit(103)); assert.equal(M.openSecret(0), null); const u = M.openSecret(1); assert.ok(u > 100 && u < 107 && K.visit(u)); assert.equal(G.cu(), u); G.tick(5); assert.ok(G.ucOf(u).num() > 0); assert.notEqual(K.lawOf(u)[0], K.lawOf(1)[0]); assert.ok(Number.isFinite(G.chGoal(u, 0)) && G.chGoal(u, 0) < 400);
  for (let t = 0; t < 8; t++) { M.startEvent(t); s.m.w[u].r = [1e6, 1e6, 1e6]; for (let i = 0; i < 15 && s.m.ev; i++) assert.equal(typeof M.evAct('ok'), 'string'); if (t === 4) { assert.ok(K.boss); for (let i = 0; i < 3000 && K.boss; i++) G.click(); assert.ok(!K.boss); } } assert.equal(s.m.calm, 1); assert.ok(s.m.core >= 1);
  s.m.ev = null; s.m.w[u].lv = 5; assert.ok(M.fightBoss()); K.boss.mech = 0; for (let i = 0; i < 5000 && K.boss; i++) G.click(); assert.equal(s.m.w[u].b, 1); assert.ok(!M.bossReady(u)); for (const x of [...MD.MATS.flatMap(m => m.in), [9, 2]]) assert.ok(MD.world(x[0]).res[x[1]]); for (let v = 1; v < 40; v++) assert.equal(MD.world(v).res.length, 3);
});
test('Prestige-Baum: Punkte je Prestige, übersteht Wiedergeburt und Prestige, Aufstieg setzt zurück', () => {
  const s = reset(s => { s.pr = 3; s.ct.pr = 3; }); assert.equal(s.pk, 6, 'ältere Stände bekommen ihre Punkte'); assert.ok(G.buyNode('pb', 'p0') && G.buyNode('pb', 'p2')); assert.equal(s.pk, 3); G.setState(s); assert.equal(s.pk, 3, 'nichts doppelt gutgeschrieben'); give(s, 1, 9); G.rebirth(); assert.equal(s.pb.p0, 1); give(s, 1, 300); s.rb = s.rbt = 500; assert.ok(G.prestige()); assert.equal(s.pk, 7); assert.equal(s.pb.p2, 1);
  s.pr = 9; give(s, 1, 5000); assert.ok(G.ascend()); assert.deepEqual(s.pb, {}); assert.equal(s.pk, 0);
});
test('Geschichte: Entscheidungen, Enthüllung nach der zweiten Welt, Kampf, drei Enden, nichts wird überschrieben', () => {
  assert.equal(new Set(SD.LINES.map(l => l[0])).size, SD.LINES.length); let s = uni(); const all = () => { for (let i = 0; i < 40 && T.check(); i++); }; all(); assert.ok(s.st.q.includes('nachrb') && !s.st.q.includes('enthullung')); T.answer('nachrb', 0); assert.equal(s.st.karma, 1); assert.ok(!s.st.q.includes('nachrb')); assert.ok(T.memory() && T.advice()); assert.ok(!T.finOpen()); s.u = 3; s.asc = 6; all(); assert.ok(s.st.q.includes('enthullung')); assert.ok(T.stage() >= 1);
  const win = () => { assert.ok(T.finStart()); for (let i = 0; i < 9000 && T.fin; i++) { const w = SD.PHASES[T.fin.p][1]; for (const e of w) if (T.fin) T.finElem(e); while (T.fin?.atk) T.finBlock(); T.finTick(.1); } assert.equal(s.st.pend, 1); }; s.u = 4; s.asc = 9; win(); const rb = s.rb, u = s.u; s.st.karma = 4; assert.deepEqual(T.finish(0), { e: 'gut', neu: true }); assert.ok(s.m.sec.includes(107)); assert.equal(s.rb, rb); assert.equal(s.u, u); assert.equal(s.st.world, 'gut');
  assert.ok(T.rewind()); assert.equal(s.st.karma, 0); assert.ok(s.st.q.length > 0 && s.st.ends.gut); win(); s.st.karma = -3; T.finish(2); win(); s.st.karma = 0; T.finish(1); assert.equal(Object.keys(s.st.ends).length, 3); assert.ok(T.setWorld('neutral')); s.m.w[107] = { lv: 10, xp: 0, r: [0, 0, 0], k: [0, 0, 0], g: 0, b: 0, ch: 0 }; for (let i = 0; i < 15; i++) s.sec[i] = 1; all(); assert.ok(s.st.q.includes('brief')); T.answer('brief'); assert.equal(s.st.letter, 1);
  T.finStart(); for (let i = 0; i < 2000 && T.fin; i++) T.finTick(.1); assert.equal(T.fin, null, 'ohne Abwehr verliert man, sonst passiert nichts'); assert.equal(s.st.wins, 3);
});
test('Alte Spielstände ohne die neuen Systeme laden vollständig, neue bleiben beim Speichern erhalten', () => {
  const o = JSON.parse(JSON.stringify(uni(s => { s.rel[5] = 3; s.rt = { w0: 2 }; s.pr = 2; }))); for (const k of ['k', 'm', 'st', 'pb', 'pk']) delete o[k]; o.chn.length = 12; const v = SV.revive(JSON.stringify(o)); G.setState(v); assert.equal(v.rel[5], 3); assert.equal(v.rt.w0, 2); assert.equal(v.pk, 3); assert.equal(v.k.es.length, 8); assert.equal(v.chn.length, 16); G.tick(5);
  M.gather(); N.react([1, 4]); T.check(); const w = SV.revive(JSON.stringify(G.S)); assert.deepEqual(JSON.parse(JSON.stringify([w.k, w.m, w.st])), JSON.parse(JSON.stringify([G.S.k, G.S.m, G.S.st])));
});
