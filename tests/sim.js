// Simulierter Spieler: prüft Tempo und Fortschritt. Aufruf: node tests/sim.js [Stunden]
import * as G from '../js/engine.js';
import { DEPTS } from '../js/data/departments.js';
import { CHAINS } from '../js/data/upgrades.js';
import { fmtL } from '../js/num.js';
const H = +process.argv[2] || 40, t0 = Date.now(), h = () => (G.S.t / 3600).toFixed(2) + 'h';
if (process.env.D) Object.assign(G.DAMP, JSON.parse(process.env.D));
let quiet = process.argv[3] === 'q';
const log = (...a) => quiet || console.log(h(), 'E=' + G.L().toFixed(1), 'rb' + G.S.rb, 'pr' + G.S.pr, 'asc' + G.S.asc, ...a);
G.on((t, d) => { if (t === 'unlock' && !seen.has(d.id)) { seen.add(d.id); log('AUF', d.id, d.name); } if (t === "ascend" || t === "prestige") log('*****', t, JSON.stringify(d)); });
const seen = new Set(), key = [];
G.on((t, d) => { if (['unlock', 'rebirth', 'prestige', 'ascend'].includes(t)) { const k = t === 'unlock' ? 'd' + d.id : t === 'rebirth' ? 'rb' : t === 'prestige' ? 'pr' + G.S.ct.pr : 'asc' + G.S.asc; if (!key.some(x => x.startsWith(k + ' ')) && !(t === 'prestige' && G.S.ct.pr > 6)) key.push(k + ' ' + h()); } });
G.recalc();
const cal = []; let peak = 0;
let lastRb = 0, step = 0, mark = 0;
while (G.S.t < H * 3600) {
  const early = G.S.t < 3600, dt = early ? 1 : G.S.t < 36000 ? 5 : 10; step++;
  for (let i = 0; i < (early ? 3 : 6); i++) G.click(1);
  G.tick(dt);
  if (step % (early ? 2 : 3)) continue;
  G.runAutos(false, true);
  for (const c of CHAINS) if (G.chainOpen(c)) G.S.chn[c.id].on = 1;
  for (let k = 0; k < 3; k++) G.claimMission(k);
  if (G.comet && Math.random() < .3) G.catchComet();
  for (const tr of ['rt', 'pt', 'at']) for (const n of G.TREES[tr][0]) while (G.buyNode(tr, n.id));
  if (G.uniOpen()) for (let u = 1; u <= G.S.u; u++) { for (let i = 5; i >= 0; i--) G.buyTech(u, i); for (let i = 3; i >= 0; i--) G.buyUm(u, i, 'max'); }
  if (process.env.CAL) { // Zielzeiten je Prestige in Stunden: erstes Universum, danach
    G.CAL.free = true; peak = Math.max(peak, G.L());
    const first = G.S.asc === 0, T = (first ? (G.S.pr === 0 ? 3 : 2.5) : [1.6, 1.4, 1.2][Math.min(2, G.S.u - 1)]) * 3600 * (+process.env.CAL);
    if (G.S.prT > T) { cal.push(`u${G.S.u}a${G.S.asc}p${G.S.pr}:${peak.toFixed(0)}/${G.S.rb}`); peak = 0; G.S.rb = Math.max(G.S.rb, 999); G.canAscend() ? G.ascend() : G.prestige(); lastRb = G.S.t; continue; }
  }
  else if (G.canAscend()) { G.ascend(); lastRb = G.S.t; }
  else if (G.canPrestige() && !(G.S.pr >= G.ascNeedPr())) { G.prestige(); lastRb = G.S.t; }
  if (G.S.t !== lastRb) { const n = G.rbGain(), w = G.S.t - lastRb; if (n && (n >= G.bulk() && w > 120 || n >= G.S.rb * .3 && w > 600 || w > 1800)) { if (G.S.ct.rb < 6) log('WG +' + n, G.seedGain().num()); G.rebirth(); lastRb = G.S.t; } }
  if (G.S.offer.length) G.pickLaw(G.S.offer[0]); G.claimStep();
  if (G.S.t > mark) { mark += H * 3600 / 40; if (!quiet) log('…', 'sp', G.S.seeds.toString().slice(0,4)+G.S.seeds.toString().slice(-3), 'P=' + G.prodE.toFixed(1), 'spd', G.speed.toFixed(2), 'ach', Object.keys(G.S.ach).length, 'rel', G.relDistinct(), 'fp', G.S.tot[15].log10().toFixed(1), 'kern', G.S.res[8].log10().toFixed(1), 'uc', G.ucOf(G.S.u).log10().toFixed(1), 'all', G.breakdown('all').slice(0, 5).map(x => x[0].slice(0, 6) + x[1].toFixed(0)).join(' ')); }
}
if (cal.length) console.log(cal.join(' '));
console.log(key.join(', '), '| E', G.L().toFixed(0), 'best', G.S.best.toFixed(0), 'rel', G.relDistinct(), 'speed', G.speed.toFixed(1));
console.log('Laufzeit', Date.now() - t0, 'ms');
if (process.env.BD) for (const t of ['all', 'speed', 'cost', 'res', 'ucost', 'luck', 'fus', 'syn', 'uni', 'click', 'cps', 'rbp', 'prm']) console.log(t, G.breakdown(t).map(([n, v]) => n + ' ' + v.toFixed(2)).join(' | ').slice(0, 260));
if (process.env.BD) console.log('P', G.prodE.toFixed(1), 'damp', G.dampL.toFixed(1), 'click', G.clickL.toFixed(1), 'res', G.S.tot.map(x => x.log10().toFixed(0)).join(','), 'own', G.S.own.slice(1, 9).map(x => x.join('/')).join(' '));
