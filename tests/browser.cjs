// Browserprüfung: alle Bereiche, drei Geräteklassen, echte Bedienung. Aufruf: node tests/browser.cjs [Bildordner]
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const out = process.argv[2], PORT = 8123, url = `http://localhost:${PORT}/index.html?dev`;
const pages = ['home', 'prod', 'dept', 'up', 'mach', 'auto', 'rs', 'relic', 'goal', 'rb', 'pr', 'asc', 'uni', 'stat', 'set'];
const fail = []; const ok = (c, m) => { if (!c) fail.push(m); console.log((c ? 'ok   ' : 'FEHL ') + m); };
// fortgeschrittener Spielstand für die Ansicht
const boost = () => { const { G, go } = EU, s = G.fresh(), D = s.res[0].constructor; for (let d = 1; d <= 26; d++) { if (d <= 23) s.unl[d] = 1; if (d <= 23) { s.own[d] = [220, 180, 120, 60, 30]; s.res[d] = s.tot[d] = D.log(d === 1 ? 92 : 9 + d / 3); } if (d < 12) s.mgr[d] = { l: 3, s: 0 }; }
  s.rb = 312; s.ct.rb = 340; s.pr = 2; s.ct.pr = 5; s.asc = 1; s.ap = 3; s.pp = D.log(2); s.uc = { 1: D.log(5) }; s.ut = { 1: D.log(6) }; s.um = { 1: [12, 5, 0, 0] }; s.best = 95; s.rt = { r0: 3, r1: 2, x2: 1 }; s.pt = { p0: 1 }; s.rs = { e1: 3, e2: 1, m1: 2, t1: 1, k1: 3, z1: 1, z2: 1, e3: 1 }; s.sec = { 0: 1 };
  for (let i = 0; i < 180; i++) s.rel[(i * 7) % 290] = 1 + i % 9; s.mc[0] = { 1: 4, 3: 1 }; s.mc[4] = { 2: 2 }; s.auto = { click: { on: 1, cfg: 0 }, b1: { on: 1, cfg: 2 } }; s.up = { c1: 12, e1: 20, e2: 8 }; s.hist = Array.from({ length: 90 }, (_, i) => (i % 31) * 1.6 + i / 3); s.set.confirm = 1; G.setState(s); go('home'); };
(async () => {
  const srv = spawn('node', [__dirname + '/serve.js'], { env: { ...process.env, PORT } }); await new Promise(r => srv.stdout.once('data', r));
  const b = await chromium.launch();
  try {
    await Promise.all([['iphone', 390, 844, true], ['ipad', 820, 1180, true], ['pc', 1440, 900, false]].map(async ([n, w, h, touch]) => {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }), p = await ctx.newPage(), errs = [];
      p.on('pageerror', e => errs.push(e.message + (e.stack || '').split('\n')[1])); p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errs.push(m.text()));
      await p.goto(url); await p.waitForSelector('#dlg[open]'); if (out) await p.screenshot({ path: `${out}/${n}-start.png` }); await p.click('#dlg .hot');
      const c = await (await p.$('#corebtn')).boundingBox();
      for (let i = 0; i < 14; i++) touch ? await p.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2) : await p.mouse.click(c.x + c.width / 2, c.y + c.height / 2);
      ok(await p.evaluate(() => EU.G.S.ct.click) === 14, `${n}: 14 Berührungen zählen genau 14 Klicks`);
      await p.waitForSelector('.orb', { timeout: 15000 }); if (out) await p.screenshot({ path: `${out}/${n}-orb.png` }); { const o = await (await p.$('.orb')).boundingBox(); touch ? await p.touchscreen.tap(o.x + 32, o.y + 32) : await p.mouse.click(o.x + 32, o.y + 32); } ok(await p.evaluate(() => EU.G.S.ct.orb) === 1, `${n}: Kernfunke gefangen, zählt einmal`);
      await p.click('.quest'); ok(await p.evaluate(() => EU.G.S.step) === 1, `${n}: Chronikziel abgeholt`);
      await p.click('#nav [data-a="go|prod"]'); await p.click('[data-a="buy|1|0"]'); ok(await p.evaluate(() => EU.G.S.own[1][0]) === 1, `${n}: erste Anlage gekauft`);
      await p.waitForTimeout(1300); ok(await p.evaluate(() => EU.G.prodE > -5), `${n}: passive Produktion läuft`);
      await p.evaluate(() => EU.SV.save()); await p.reload(); await p.waitForFunction(() => self.EU?.G.S.own[1][0] === 1); ok(true, `${n}: Spielstand nach Neuladen vorhanden`);
      await p.evaluate(boost); await p.evaluate(() => { for (const x of document.querySelectorAll('.toast')) x.remove(); });
      for (const pg of pages) {
        await p.evaluate(x => { EU.go(x); }, pg); await p.waitForTimeout(260);
        const o = await p.evaluate(() => { const W = innerWidth, bad = []; if (document.documentElement.scrollWidth > W + 1) bad.push('Seite breiter: ' + document.documentElement.scrollWidth); const pe = document.querySelector('#page'); if (pe.scrollWidth > pe.clientWidth + 1) bad.push('Inhalt breiter: ' + pe.scrollWidth + '>' + pe.clientWidth + ' ' + [...pe.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > pe.getBoundingClientRect().right + 1 && !e.closest('.tabs,svg')).slice(0, 2).map(e => e.className).join()); if (/undefined|NaN|\[object|Infinity/.test(pe.innerText)) bad.push('Text: ' + pe.innerText.match(/.{0,40}(undefined|NaN|\[object|Infinity).{0,20}/)[0]); return bad; });
        ok(!o.length, `${n}: ${pg} ${o.join('; ')}`); if (out) await p.screenshot({ path: `${out}/${n}-${pg}.png` });
      }
      ok(!errs.length, `${n}: keine Skriptfehler ${errs.slice(0, 3).join(' | ')}`);
      if (n === 'pc') { const f = await p.evaluate(() => new Promise(r => { EU.go('prod'); let k = 0; const t = performance.now(), g = () => (++k, performance.now() - t < 2000 ? requestAnimationFrame(g) : r(k / 2)); g(); })); console.log('Bildrate (Software-Rendering):', f); const u = await p.evaluate(() => { const t = performance.now(); for (let i = 0; i < 500; i++) EU.G.tick(.1); const a = (performance.now() - t) / 500; EU.go('up'); const t2 = performance.now(); for (let i = 0; i < 100; i++) EU.draw(); return [a, (performance.now() - t2) / 100]; }); console.log(`Rechentakt ${u[0].toFixed(2)} ms, Oberfläche ${u[1].toFixed(2)} ms`); ok(u[0] < 8 && u[1] < 25, 'Leistung im Rahmen'); }
      await ctx.close();
    }));
    // Cloud (nachgebildet), Abwesenheit, zwei Tabs, Gedrückthalten
    const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } }); const cloud = {};
    await ctx.exposeFunction('cGet', () => cloud.v || null); await ctx.exposeFunction('cSet', v => { cloud.v = v; });
    await ctx.addInitScript(() => { self.claude = { use: async n => (n === 'user' ? { id: async () => 'u1' } : n === 'db' ? { doc: () => ({ get: async () => { const v = await cGet(); return { exists: !!v, data: () => v, metadata: { fromCache: false } }; }, set: v => cSet(v) }) } : null) }; });
    const p = await ctx.newPage(); await p.goto(url); await p.click('#dlg .hot'); await p.waitForFunction(() => EU.SV.status.cloud === 'ready');
    await p.evaluate(boost); await p.evaluate(() => { EU.G.S.t = 5000; }); ok(await p.evaluate(() => EU.SV.cloudSave()) && cloud.v.play >= 5000, 'Cloud: Stand gesichert');
    await p.evaluate(() => { EU.G.setState(EU.G.fresh()); EU.SV.save(); }); await p.reload(); await p.waitForSelector('text=Weiterer Fortschritt in der Cloud'); await p.click('text=Cloud-Stand laden'); ok(await p.evaluate(() => EU.G.S.rb) === 312, 'Cloud: weiter fortgeschrittener Stand wird angeboten und geladen');
    await p.evaluate(() => { EU.go('prod'); EU.G.S.set.amt = 1; EU.G.S.auto = {}; }); await p.waitForTimeout(400); const n0 = await p.evaluate(() => EU.G.S.own[1][0]); await p.hover('[data-a="buy|1|0"]'); await p.mouse.down(); await p.waitForTimeout(1000); await p.mouse.up(); const n1 = await p.evaluate(() => EU.G.S.own[1][0]); await p.waitForTimeout(300); ok(n1 - n0 >= 3 && n1 === await p.evaluate(() => EU.G.S.own[1][0]), `Gedrückthalten kauft fortlaufend und stoppt (+${n1 - n0})`);
    await p.evaluate(() => { const d = Date.now; const off = 7200e3; Date.now = () => d() + off; }); await p.waitForSelector('text=Willkommen zurück'); ok(/2 Std/.test(await p.innerText('#dlg')), 'Rückkehr nach zwei Stunden zeigt den Offline-Ertrag'); if (out) await p.screenshot({ path: out + '/away.png' }); await p.click('#dlg .hot');
    const S0 = await p.evaluate(() => { const s = EU.G.S; s.res[1] = s.tot[1] = s.res[0].constructor.log(400); s.rb = s.rbs = 90; EU.go('pr'); return s.pr; }); await p.waitForTimeout(400); await p.click('[data-a=prestige]'); await p.click('#dlg .hot'); await p.waitForTimeout(700); if (out) await p.screenshot({ path: out + '/seq1.png' }); await p.waitForTimeout(800); if (out) await p.screenshot({ path: out + '/seq2.png' }); await p.waitForTimeout(1700); ok(await p.evaluate(() => EU.G.S.pr) === S0 + 1 && await p.isHidden('#fx'), 'Prestige-Sequenz führt genau einen Reset aus und gibt die Oberfläche frei');
    if (out && process.env.CORES) { await p.evaluate(boost); for (let i = 0; i < 12; i++) { const el = await p.$('#corebtn'); await p.evaluate(i => { EU.C.dev.force = i; EU.draw(); }, i); await p.waitForTimeout(2300); await el.screenshot({ path: `${out}/core${i}.png` }); } }
    await p.waitForSelector('#dlg .law'); await p.waitForTimeout(700); if (out) { await p.screenshot({ path: out + '/law.png' }); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300); await p.screenshot({ path: out + '/law-m.png' }); await p.setViewportSize({ width: 1200, height: 800 }); } await p.click('#dlg .law'); ok(await p.evaluate(() => EU.G.S.law >= 0 && !document.querySelector('#dlg').open), 'Naturgesetz nach dem Reset gewählt');
    await p.evaluate(() => { EU.go('home'); EU.G.heat.lock = 0; EU.G.heat.v = 99; EU.G.click(); }); await p.waitForTimeout(500); if (out) await p.screenshot({ path: out + '/eks.png' }); ok(await p.evaluate(() => document.body.classList.contains('eks')), 'Ekstase sichtbar');
    { const lit = own => p.evaluate(async o => { EU.G.S.own[1] = o; EU.C.dev.force = 1; EU.draw(); await new Promise(r => setTimeout(r, 400)); const c = document.querySelector('#coreplant'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 12; EU.C.dev.force = null; return n; }, own);
      const v = []; for (const o of [[0, 0, 0, 0, 0], [1, 0, 0, 0, 0], [15, 0, 0, 0, 0], [15, 10, 0, 0, 0], [15, 10, 10, 0, 0], [15, 10, 10, 10, 10]]) v.push(await lit(o)); ok(v[0] === 0 && v[1] > 0 && v[2] > v[1] && v[3] > v[2] && v[5] > v[3], `Anlagen verändern den Kern sichtbar (${v.join(', ')})`); }
    await p.evaluate(boost); for (const w of [660, 744]) { await p.setViewportSize({ width: w, height: 1000 }); const bad = []; for (const pg of pages) { await p.evaluate(x => { EU.go(x); }, pg); await p.waitForTimeout(120); const o = await p.evaluate(() => { const e = document.querySelector('#page'); return e.scrollWidth - e.clientWidth; }); if (o > 1) bad.push(pg + ' +' + o); if (out && w === 744) { await p.waitForTimeout(500); await p.screenshot({ path: `${out}/t-${pg}.png` }); } } ok(!bad.length, `Breite ${w}: alle Bereiche passen ${bad.join()}`); }
    for (const [w, h] of [[744, 1133], [678, 1000], [1180, 820]]) { // iPad mini, geteilter Bildschirm, iPad quer
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => { document.querySelector('#dlg').close(); const s = EU.G.fresh(), D = s.res[0].constructor; s.res[1] = s.tot[1] = D.log(5); s.best = 5; EU.G.setState(s); EU.go('home'); }); await p.waitForTimeout(500);
      const r = await p.evaluate(() => { const c = document.querySelector('#corebtn').getBoundingClientRect(), q = document.querySelector('.qb').getBoundingClientRect(); return { beside: q.left >= c.right - 2 && q.top < innerHeight * .6, over: document.querySelector('#page').scrollWidth - document.querySelector('#page').clientWidth }; });
      ok(r.beside && r.over < 2, `iPad ${w}: Upgrades stehen neben dem Kern`); const n0 = await p.evaluate(() => EU.G.S.ct.up); await p.click('.qb[data-a^="up|"]:not(.off)'); ok(await p.evaluate(() => EU.G.S.ct.up) > n0, `iPad ${w}: Upgrade direkt gekauft`); if (out) await p.screenshot({ path: `${out}/quick-${w}.png` });
    }
    const p2 = await ctx.newPage(); await p2.goto(url); await p.waitForSelector('text=In einem anderen Tab geöffnet'); ok(await p.evaluate(() => EU.SV.status.blocked), 'Zweiter Tab: der erste pausiert und speichert nicht mehr');
  } finally { await b.close(); srv.kill(); }
  console.log(fail.length ? fail.length + ' Fehler' : 'Alles bestanden'); process.exit(fail.length ? 1 : 0);
})();
