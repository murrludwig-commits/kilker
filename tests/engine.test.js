import test from 'node:test';
import assert from 'node:assert/strict';
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { D, fmt } = await import('../js/num.js');
const G = await import('../js/engine.js');
const SV = await import('../js/save.js');
const { DEPTS } = await import('../js/data/departments.js');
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
  const s = reset(s => { give(s, 1, 5.1); s.own[1][0] = 50; s.up.e1 = 3; s.unl[2] = 1; s.mgr[1] = { l: 1, s: 0 }; s.rs.e1 = 1; s.rel[0] = 4; });
  assert.ok(G.rebirth()); assert.equal(s.rb, 1); assert.ok(Math.abs(10 ** G.rebirthLog(1, {}) - 1.01) < 1e-9);
  assert.equal(s.own[1][0], 0); assert.deepEqual(s.up, {}); assert.ok(s.res[1].zero);
  assert.ok(s.mgr[1] && s.unl[2] && s.rs.e1 && s.rel[0] === 4);
});
test('Prestige: Belohnungsstufen und vollständiger Reset', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(n => Math.round(10 ** G.prBase(n))), [2, 15, 100, 15000, 1e6, 1e9]);
  const s = reset(s => { give(s, 1, 23); s.rb = 12; s.rt = { r0: 2 }; s.rs.e1 = 1; s.mgr[1] = { l: 1, s: 0 }; s.own[1][0] = 9; s.rel[0] = 4; s.unl[2] = 1; s.auto.up = { on: 1, cfg: 0 }; });
  assert.ok(G.canPrestige()); assert.ok(G.prestige());
  assert.equal(s.pr, 1); assert.equal(s.rb, 0); assert.deepEqual([s.rt, s.rs, s.auto], [{}, {}, { up: { on: 1, cfg: 0 } }]); assert.ok(s.mgr[1], 'Zeile 1: Manager bleiben'); assert.ok(G.L() < 23 && s.own[1].every(x => !x), 'Urenergie und Anlagen zurückgesetzt'); assert.equal(s.unl[2], 0); assert.equal(s.rel[0], 4);
  give(s, 1, 14); G.dirty(); G.recalc(); G.rebirth(); assert.equal(G.g('keepmgr'), 1, 'Prestige-Liste übersteht Wiedergeburt');
  give(s, 1, 120); s.rb = 50; assert.ok(G.prestige()); assert.ok(G.g('autorb') > 0 && G.g('keepmgr') > 0, 'Prestige-Liste übersteht Prestige und wächst');
});
test('genau drei Aufstiege je Universum, dann das nächste', () => {
  const s = reset();
  for (let i = 1; i <= 7; i++) {
    s.pr = 40; s.at = { a0: 1 }; give(s, 1, 5000); s.uc[1] = D.of(77); assert.ok(G.ascend(), 'Aufstieg ' + i);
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
  const s = reset(s => { s.unl[8] = 1; s.ct.rb = 1; give(s, 8, 3); give(s, 1, 10); });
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
  const old = JSON.parse(JSON.stringify(G.S)); delete old.chn; delete old.set.q; const v = SV.revive(JSON.stringify(old)); assert.equal(v.chn.length, 12); assert.equal(v.set.q, 2, 'ältere Stände werden ergänzt');
});
test('alle 26 Abteilungen haben erfüllbare, beschriftete Bedingungen', () => {
  assert.equal(DEPTS.length, 26); reset();
  for (const d of DEPTS) { assert.equal(d.prods.length, d.id === 1 ? 12 : 8); assert.ok(d.prods.every((_, t) => Number.isFinite(G.prodCost(d.id, t).c0) && G.prodCost(d.id, t).lg > 0)); for (const c of d.need) { assert.equal(typeof G.condOk(c), 'boolean'); assert.ok(!/undefined/.test(G.condText(c))); } }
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
  reset(s => { give(s, 1, 5); s.rt = { r0: 1, x2: 1 }; }); assert.equal(G.rbGain(), 2);
  reset(s => { give(s, 1, 5 + l(3)); s.rt = { x2: 1, x5: 1, x10: 1, x100: 1 }; s.pr = 3; }); assert.equal(G.rbPaid(), 3); assert.equal(G.rbGain(), 3e6, 'alle Vervielfacher zusammen');
  const o = reset(s => { s.rt = { r2: 2 }; s.pt = { p19: 1 }; s.pp = D.of(5); s.pr = 1; }); assert.equal(o.rb, 9); assert.deepEqual(o.rt, {}, 'alte Knoten erstattet'); assert.ok(!('pt' in o) && !('pp' in o) && G.g('keepmgr') > 0, 'Prestigebaum durch Liste ersetzt');
  reset(s => { give(s, 1, 1e5); s.rb = 1e150; }); assert.ok(Number.isFinite(G.rbGain()) && Number.isFinite(G.rbPrice()));
});
test('Seelenstrom schreibt 10 % pro Sekunde ohne Reset gut, auch offline', () => {
  const s = reset(s => { give(s, 1, 10); s.rt = { r11: 1 }; s.own[1][0] = 5; }); assert.equal(Math.round(G.rbPassive()), 1e4);
  G.tick(1); assert.ok(Math.abs(s.rb - 1e4) < 200, String(s.rb)); assert.equal(s.own[1][0], 5); assert.ok(s.res[1].log10() >= 10);
  assert.ok(G.rbGain() > 2e4, 'das Gutschreiben frisst die möglichen Wiedergeburten nicht auf'); assert.ok(G.offline(60).rb > 0);
  reset(s => give(s, 1, 10)); G.tick(1); assert.equal(G.S.rb, 0, 'ohne Seelenstrom nichts');
  const o = reset(s => { s.rt = { r11: 5 }; }); assert.equal(o.rt.r11, 1); assert.ok(o.rb > 0);
});
test('Bäume: jeder Vorgänger existiert und jeder Knoten ist erreichbar', () => {
  for (const [list] of Object.values(G.TREES)) { const got = new Set(); for (let i = 0; i < 20; i++) for (const n of list) if (!n.req.length || n.req.some(r => got.has(r))) got.add(n.id); assert.equal(got.size, list.length); for (const n of list) for (const r of n.req) assert.ok(list.some(x => x.id === r), n.id + ' braucht ' + r); }
});
test('Vollendete Seele: letzter Knoten, fünf Stufen, Urenergie ×10 und Wiedergeburten ×5 je Stufe', () => {
  reset(s => { give(s, 1, 5); s.rt = { r28: 5 }; }); assert.equal(G.rbGain(), 3125); assert.ok(Math.abs(G.g('all') - 5) < .5); assert.ok(Math.abs(G.rbShare() - .01) < 1e-12);
  const list = G.TREES.rt[0], last = list.find(n => n.id === 'r28'); assert.equal(last.max, 5); assert.ok(list.every(n => n === last || n.y < last.y));
});
test('Wiedergeburtsbaum kostet aktive Wiedergeburten samt Bonus', () => {
  const s = reset(s => { s.rb = 100; s.rbs = 100; }), p = G.rbPrice(), b = 10 ** G.rebirthLog(s.rb); assert.ok(Math.abs(b - 2) < 1e-9);
  assert.ok(G.buyNode('rt', 'r0')); assert.equal(s.rb, 95); assert.ok(Math.abs(10 ** G.rebirthLog(s.rb) - 1.95) < 1e-9); assert.equal(G.rbPrice(), p, 'Preis sinkt nicht durch Ausgeben');
  s.rb = 24; assert.ok(!G.buyNode('rt', 'x2')); s.rb = 25; assert.ok(G.buyNode('rt', 'x2')); assert.equal(s.rb, 0); assert.ok(G.rbEver() >= 100, 'zählt für Prestige weiter');
  const old = G.fresh(); old.rb = 10; old.seeds = '40'; G.setState(old); assert.equal(G.S.rb, 50, 'alte Seelenfunken getauscht'); assert.ok(!('seeds' in G.S));
});
test('Prestige-Liste: jede Zeile anders, Auto-Wiedergeburt kommt mit Prestige 2', () => {
  for (let n = 1; n <= 60; n++) { const r = G.prestigeRow(n), q = G.prestigeRow(n + 1); assert.ok(r.name && r.fx !== q.fx && r.name !== q.name); assert.ok(G.prBase(n + 1) > G.prBase(n)); }
  reset(s => { s.pr = 1; s.ct.rb = 1; }); assert.ok(!G.unlockAuto('rb'));
  const s = reset(s => { s.pr = 2; s.ct.rb = 1; }); assert.ok(G.unlockAuto('rb')); give(s, 1, 9); G.runAutos(); assert.ok(s.rb >= 1e4 && s.res[1].log10() < 9, 'läuft von selbst');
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
test('Anlagen und Upgrades kaufen sich ab der ersten Wiedergeburt kostenlos von selbst', () => {
  let s = reset(s => give(s, 1, 6)); assert.ok(!G.unlockAuto('b1') && !G.unlockAuto('up')); G.runAutos(); assert.equal(s.own[1][0], 0);
  G.rebirth(); s = G.S; assert.ok(s.res[8].zero && G.unlockAuto('b1') && G.unlockAuto('up') && !G.unlockAuto('click')); give(s, 1, 8); s.best = 8; G.recalc();
  const u = s.ct.up; G.runAutos(); assert.ok(s.own[1][0] > 0 && s.ct.up > u);
  give(s, 1, 23); s.rb = s.rbt = 50; s.auto.click = { on: 1, cfg: 0 }; s.auto.up.cfg = 1; assert.ok(G.prestige()); assert.deepEqual(G.S.auto, { b1: { on: 1, cfg: 2 }, up: { on: 1, cfg: 1 } });
});
test('Prestige springt nicht: Wiedergeburtsbonus gebremst, einzigartige Relikte moderat, Naturgesetze entfernt', () => {
  const s = reset(s => { s.law = 3; s.laws = { 3: 1 }; s.offer = [1, 2, 4]; }); assert.ok(!('law' in s) && !('laws' in s) && !('offer' in s)); assert.ok(!G.breakdown('all').some(x => /gesetz/i.test(x[0])));
  assert.ok(Math.abs(10 ** G.rebirthLog(1000) - 11) < 1e-6, 'bis ×10.000 zählt jede Wiedergeburt voll'); assert.ok(G.rebirthLog(1e18) > G.rebirthLog(1e9) && G.rebirthLog(1e18) < 9);
  assert.ok(RELICS.filter(r => r.r >= 11).every(r => r.v <= 20));
});
test('Mehr Anlagen: alte Stände mit fünf Anlagen wachsen mit, neue produzieren', async () => {
  const old = G.fresh(); old.own = old.own.map(() => [7, 1, 0, 0, 0]); const s = SV.revive(JSON.stringify(old)); G.setState(s);
  assert.equal(G.S.own[1].length, 12); assert.equal(G.S.own[2].length, 8); assert.deepEqual(G.S.own[1].slice(0, 6), [7, 1, 0, 0, 0, 0]); assert.equal(new Set(DEPTS.flatMap(d => d.prods)).size, 12 + 25 * 8, 'Namen eindeutig');
  reset(s => { s.own[1] = [3]; }); assert.deepEqual(G.S.own[1], [3, ...Array(11).fill(0)]);
  for (let t = 5; t < 12; t++) { reset(s => give(s, 1, 60)); const b = G.prodE; assert.equal(G.buyProd(1, t, 1), 1); G.recalc(); assert.ok(G.prodE > b); }
});
test('Auto-Wiedergeburt: große feste Werte und mitwachsende Stufen', () => {
  const o = G.AUTO.rb.opts, at = v => o.findIndex(x => x[0] === v); assert.equal(o[at(1e15)][1], '1 Brd'); assert.equal(at(1e15), 9, 'alte Einstellungen behalten ihre Nummer'); assert.ok(at(1e200) > 0);
  const run = (v, rb, e) => { const s = reset(s => { s.pr = 2; s.ct.rb = 1; s.rb = s.rbt = rb; s.auto.rb = { on: 1, cfg: at(v) }; give(s, 1, e); }), g = G.rbGain(); G.runAutos(); return [s.rb > rb, g]; };
  assert.ok(run('x10', 1e6, 11)[0], '1e6 möglich mal 10 aus der Liste sind 9 Mio oder mehr'); assert.ok(!run('x100', 1e6, 11)[0]); assert.ok(run('x10', 0, 5)[0]); assert.ok(!run(1e18, 1e6, 20)[0]); assert.ok(run(1e18, 1e6, 23)[0]);
});
