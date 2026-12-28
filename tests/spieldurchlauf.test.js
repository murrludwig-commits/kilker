// Ein Test-Spieler beginnt bei null, zahlt alle Kosten und folgt den Missionen. Findet Sackgassen und zu lange Wartezeiten.
const test = require('node:test'), assert = require('node:assert'), NX = require('./load.js');
const { RES, REC, BLD, TECH, TOOLS, Game } = NX;
function play(seed) {
  const G = new Game(Game.fresh(seed)), s = G.s, log = [], LIMIT = 4 * 3600;
  const step = t => { for (let i = 0; i < t; i += .5) { G.tick(.5); NX.missionTick(G); G.events.length = 0; if (s.t > LIMIT) throw new Error(`zu lange bei Ziel ${s.mi}, offen: ` + G.problems().map(p => p.text).join('; ')); } };
  const nearest = (r, x0, y0, R = 30) => { let o = null, d = 1e9; for (let y = y0 - R; y <= y0 + R; y++) for (let x = x0 - R; x <= x0 + R; x++) { const q = Math.hypot(x - x0, y - y0); if (q < d && !G.occ.get(x + ',' + y) && G.dep(x, y)?.r === r) { o = [x, y]; d = q; } } return o; };
  const hand = (r, n) => { while (n > 0) { const p = nearest(r, 0, 0); assert.ok(p, r + ' nicht gefunden'); assert.ok(RES[r].hard <= s.pl.tool, `Werkzeug für ${r}`); s.pl.x = p[0]; s.pl.y = p[1]; G.look(p[0], p[1], 13); step(1); const g = G.mine(...p, Math.min(n, TOOLS[s.pl.tool].speed)); G.give(r, g, true); n -= g; } };
  const at = k => s.b.find(b => b.k === k), fail = m => { throw new Error(m); };
  let depth = 0;
  const need = (r, n) => { // beschafft n Stück: sammeln oder fertigen
    if (++depth > 12) fail('Tiefe ' + r); let guard = 0;
    while (G.total(r) < n) {
      if (guard++ > 60) fail(`${r}: ${G.total(r)}/${n} ${JSON.stringify(G.problems().map(p => p.text))}`);
      if (RES[r].hard <= s.pl.tool && nearest(r, 0, 0)) { hand(r, n - G.total(r)); continue; }
      const q = Object.values(REC).find(q => q.out[r] && G.has(q.req) && q.at.some(at)); if (!q) fail('keine Fertigung für ' + r);
      const b = q.at.map(at).find(Boolean); G.setRec(b, q.id); b.on = false; const runs = Math.min(20, Math.ceil((n - G.total(r)) / q.out[r]));
      for (const k in q.in) need(k, q.in[k] * runs); if (!b.ln) fail(b.k + ' ohne Netz'); G.setRec(b, q.id); b.on = true; // nur auf Bedarf fertigen, sonst fressen Maschinen Vorprodukte weg
      for (const k in q.in) { const m = q.in[k] * runs - G.stock(b.ln, k); if (m > 0) { for (const o of G.lnets) if (o !== b.ln) { const t = Math.min(m, G.stock(o, k)); G.take(o, k, t); s.pl.bag[k] = (s.pl.bag[k] || 0) + t; } /* aus anderem Netz hertragen */ const a = Math.min(m, s.pl.bag[k] || 0); s.pl.bag[k] = (s.pl.bag[k] || 0) - a + G.put(b.ln, k, a); } } // Drohne lagert ein
      step(Math.min(60, runs * q.t * 1.2 + 2)); b.on = false;
    } depth--;
  };
  const build = (k, cx, cy, ok = () => true) => { for (const r in BLD[k].cost) need(r, BLD[k].cost[r]); for (const r in BLD[k].cost) need(r, BLD[k].cost[r]);
    for (let q = 0; q < 26; q++) for (let y = cy - q; y <= cy + q; y++) for (let x = cx - q; x <= cx + q; x++) { if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== q) continue; const c = G.check(k, x, y); if (!c.ok || !ok(c, x, y)) continue; const b = G.build(k, x, y); if (typeof b === 'string') fail(k + ': ' + b); step(BLD[k].t + 1); log.push(`${Math.round((s.t - 100) / 60)} min ${BLD[k].name}`); return b; }
    fail('kein Platz für ' + k); };
  const tech = id => { for (const r of TECH[id].req) if (!s.tech[r]) tech(r); G.research(id); let g = 0; while (!s.tech[id]) { if (g++ > 400) fail('Forschung ' + id); const st = at('station'); if (st && G.stock(st.ln, 'scrap') < 10) { hand('scrap', 60); G.put(st.ln, 'scrap', 60); s.pl.bag.scrap = Math.max(0, s.pl.bag.scrap - 60); } step(5); } log.push(`${Math.round((s.t - 100) / 60)} min Forschung ${TECH[id].name}`); };
  const clean = c => !c.warn.length;
  hand('wood', 20); hand('stone', 15); hand('fiber', 6); step(2); assert.equal(G.upTool(), null); G.search(G.world.ruin(0, -1));
  build('depot', 2, 1); build('gatherer', -4, -1); build('station', 3, -2, clean); build('workshop', -1, 3, clean); tech('mining'); build('windmill', 5, 3);
  const o = nearest('ironOre', 0, 0); build('depot', o[0] - 5, o[1] - 2); build('mine1', o[0] - 1, o[1] - 1, (c, x, y) => !c.warn.some(w => /Trans|Vork/.test(w)));
  const m = at('mine1'); build('windmill', m.x, m.y + 3, (c, x, y) => G.dist({ k: 'windmill', x, y }, m) < 4); tech('metallurgy'); build('furnace', 5, -1, clean); need('iron', 25); step(5); tech('mechanics'); build('press', 6, 1, clean); need('plank', 15); need('iron', 20); G.upTool();
  tech('fluids'); const po = [-2, -14]; build('pump', ...po); const pu = at('pump'); build('windmill', pu.x + 3, pu.y, (c, x, y) => G.dist({ k: 'windmill', x, y }, pu) < 4.5); build('depot', pu.x + 1, pu.y + 6, (c, x, y) => G.dist({ k: 'depot', x, y }, pu) < 9 && s.b.some(b => b.k === 'depot' && G.dist(b, { k: 'depot', x, y }) < 9)); step(30);
  assert.ok(G.s.stat.made.water > 0, 'Wasser fließt: ' + pu.st); tech('electricity'); build('burner', 7, -2, clean); tech('agriculture'); build('farm', -6, 4, clean); tech('settlement'); build('hut', -4, 8, clean); build('hut', -4, 8, clean); step(200); return { G, log };
}
for (const seed of [42, 7, 2024, 999]) test('Spieldurchlauf bis zur ersten Siedlung, Startwert ' + seed, () => { const { G, log } = play(seed); const min = (G.s.t - 100) / 60; if (seed === 42) console.log(log.join('\n')); console.log(`Startwert ${seed}: ${min.toFixed(0)} min, Einwohner ${G.s.pop.toFixed(1)}, Ziel ${G.s.mi}`); assert.ok(G.s.pop > 6, 'Bewohner'); assert.ok(min > 10 && min < 120); });
