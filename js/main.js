// Start, Spielschleife, Eingaben
import { fmt, fmtL, fmtX, fmtCfg, fmtInt, time } from './num.js';
import * as G from './engine.js';
import * as SV from './save.js';
import * as K from './extras.js';
import * as E from './data/extras.js';
import * as N from './kern.js';
import * as M from './multi.js';
import * as T from './story.js';
import { ELEM } from './data/kern.js';
import * as P2 from './ui/pages2.js';
import * as P3 from './ui/pages3.js';
import { R_NODES } from './data/trees.js';
import * as C from './ui/cosmos.js';
import * as FX from './ui/fx.js';
import { mark, closeTip, explain } from './ui/explain.js';
import * as SFX from './ui/sfx.js';
import { ui, PAGES, NAV, GROUPS, groupOf, subnav, subKey, top, topKey, nav, coreInfo, coreKey, relicInfo, oddsHtml, skHiNow, rtNodes } from './ui/pages.js';
import { $, View, toast, dialog, esc } from './ui/core.js';
import { DEPTS } from './data/departments.js';
import { petSvg } from './ui/scenes.js';
import { MACHINES, CHAINS } from './data/upgrades.js';
import { RELICS } from './data/relics.js';
import { SECRETS } from './data/goals.js';
import { TITLES } from './data/kern.js';
import { universe } from './data/universes.js';
import { describe } from './data/effects.js';
import { EVENTS } from './data/multi.js';

const vTop = new View($('#top')), vNav = new View($('#nav')), vCore = new View($('#coreinfo')), vPage = new View($('#page'));
let ready = false, palU = '';

function applySettings() { const s = G.S.set; fmtCfg.mode = s.num; C.setQuality(s.q); SFX.cfg.on = s.snd; SFX.cfg.mus = s.mus ?? 1; C.setTrail(s.trail || 0); palU = '';
  const b = document.body; b.dataset.size = s.size || 0; b.classList.toggle('simple', !!s.simple); b.classList.toggle('slim', !!s.slim); b.dataset.shape = s.shape || 0; const f = E.SKINS[s.skin || 0][1]; b.classList.toggle('rainbow', f === 'rainbow'); b.style.setProperty('--skin', f && f !== 'rainbow' ? f : 'none'); }
function applyUniverse() { // Atmosphäre des aktuellen Universums
  const th = G.S.set.theme || 0, id = G.cu() + '/' + th; if (palU === id) return; palU = id;
  const p = P2.THEMES[th]?.[1] || universe(G.cu()).pal, r = document.documentElement.style;
  for (const [k, v] of [['--bg', p.bg], ['--panel', p.panel], ['--line', p.line], ['--a', p.a], ['--b', p.b]]) r.setProperty(k, v);
  C.setPalette(p); document.querySelector('meta[name=theme-color]').content = p.bg;
}
function draw() {
  applyUniverse(); C.setStage(C.stageOf(G.stageNo())); SFX.cfg.stage = G.stageNo(); C.setPlants(G.S.own[1]);
  vTop.render(top, topKey()); vNav.render(nav, 'n'); vCore.render(coreInfo, coreKey());
  const P = PAGES[ui.page], a = document.activeElement;
  if (a?.matches?.('#page select, #page input') && vPage.key !== null && vPage.key !== P.key() + '#' + subKey()) { if (a.id !== 'mech') return vPage.update(); }
  vPage.render(() => subnav() + P.html(), P.key() + '#' + subKey()); marks();
}
let markT = 0, markKey = ''; // nach jedem Neuaufbau und sonst jede Sekunde, falls Zahlen dazukommen
function marks() { if (!(G.S.set.qm ?? 1)) return; const k = vPage.key + vCore.key + vTop.key, n = performance.now(); if (k === markKey && n - markT < 1000) return; markT = n; markKey = k; for (const x of ['#top', '#coreinfo', '#page', '#dlg[open] .dbody']) mark($(x)); }
const redraw = () => { markKey = ''; vPage.key = null; draw(); };

let tour = []; const lastTab = {}; // zuletzt offener Reiter je Menügruppe
function go(p) {
  if (!PAGES[p]) return;
  closeTip(); ui.page = p; lastTab[groupOf(p)[0]] = p; document.body.dataset.page = p; if ($('#dlg').open) $('#dlg').close();
  redraw(); const pe = $('#page'); pe.classList.remove('enter'); void pe.offsetWidth; pe.classList.add('enter'); setTimeout(() => pe.classList.remove('enter'), 700); pe.scrollTop = 0; scrollTo(0, 0);
  const it = P2.INTRO[p]; if (ready && it && !G.S.x.seen['p' + it]) { G.S.x.seen['p' + it] = 1; const h = P2.HELP[it]; dialog(h[0], `<p>${h[1]}</p>`, [['Verstanden', null, 'hot']]); }
  const n = Date.now(); tour = [...tour.filter(x => n - x[1] < 20000 && x[0] !== p), [p, n]]; if (tour.length >= NAV.length - 2) G.secret(7);
}
const ask = (title, html, yes, f, bad) => (G.S.set.confirm || bad ? dialog(title, html, [['Abbrechen', null], [yes, f, bad ? 'bad' : 'hot']]) : f());

const reset = (kind, f, text) => { const n = kind === 'prestige' ? G.S.pr + 1 : kind === 'ascend' ? G.S.asc : G.S.ct.run; SFX.play(kind === 'rebirth' ? 'reset' : kind, n); FX.sequence(kind, universe(G.cu()).pal, () => { f(); G.recalc(); draw(); }, text, n); };

// ───────── Aktionen (data-a="name|arg|arg")
let titleHits = 0, luck = 0; // luck: Vervielfacher der letzten Glückswiedergeburt
const A = {
  go, grp: g => { const list = GROUPS.find(x => x[0] === g)[3]; go(lastTab[g] || list[0]); },
  title: () => { if (++titleHits === 13) G.secret(1); }, amt: v => { G.S.set.amt = isNaN(v) ? v : +v; redraw(); },
  open: d => { ui.dept = +d; go('prod'); }, buy: (d, i) => G.buyProd(+d, +i, G.S.set.amt), allprod: d => { let n = 0; for (let i = DEPTS[d - 1].prods.length - 1; i >= 0; i--) n += G.buyProd(+d, i, 'max', .3); for (let i = DEPTS[d - 1].prods.length - 1; i >= 0; i--) n += G.buyProd(+d, i, 'max', .9); toast(n ? fmtInt(n) + ' Anlagen gebaut' : 'Dafür reichen die Mittel noch nicht'); },
  mgr: d => G.hireMgr(+d), spec: d => G.cycleMgr(+d), du: (d, i) => G.buyDu(+d, +i), evo: (d, p) => { const r = G.evolve(+d, +p); if (r) C.burst(); return r; },
  dinfo: d => { const x = DEPTS[d - 1]; G.S.unl[d] ? A.open(d) : dialog(x.name, `<p>${x.text}</p><h3>Freischaltung</h3><ul class="need">${x.need.map(c => `<li class="${G.condOk(c) ? 'ok' : ''}"><span>${esc(G.condText(c))}</span></li>`).join('')}</ul>`); },
  help: k => { const h = P2.HELP[k]; dialog(h[0], `<p>${h[1]}</p>`, [['Verstanden', null, 'hot']]); }, fine: () => { ui.fine = !ui.fine; },
  boss: () => { if (!K.startBoss()) return false; go('home'); }, uboss: () => { if (!K.startBoss(true)) return false; go('home'); }, nova: () => { if (K.nova()) { toast('Supernova-Stunde: eine Stunde lang alles ×2', 'gold'); C.burst(200); SFX.play('eks'); } },
  g: (k, v) => {
    if (k === 'el') { v = +v; const m = P2.u2.mix; P2.u2.mix = m.length >= 2 ? [v] : [...m, v]; return; }
    if (k === 'gal') return K.setGal(+v);
    if (k === 'coll') { const c = K.collide(); if (!c) return false; toast(`${c.neu ? 'Neu entdeckt: ' : ''}${c.p.name}`, c.neu ? 'gold' : ''); SFX.play(c.neu ? 'open' : 'orb', c.p.i); C.burst(40); return true; }
    if (k === 'mix') { const m = K.mix(...P2.u2.mix); toast(m.msg, m.neu ? 'gold' : ''); P2.u2.mix = []; SFX.play(m.neu ? 'open' : 'miss'); return !!m.neu; }
    if (k === 'over') { SFX.play('charge', 1); return K.overload(); }
    if (k === 'star') { const n = K.ignite(); if (n) { toast(`Sternzündung: ${time(n)} Produktion erhalten`, 'gold'); C.burst(180); FX.shake(9); SFX.play('eks'); } return !!n; }
    if (k === 'dig') { const d = K.dig(+v); if (!d) return false; SFX.play(d.v ? 'coin' : 'rock'); toast(['Nur Erde', 'Ein Relikt!', 'Reliktstaub', 'Eine Münze'][d.v] + (d.done ? ' Neues Feld abgesteckt.' : ''), d.v === 1 ? 'gold' : ''); gift(d.r); return true; }
  },
  pair: d => K.setPair(+d), reroll: d => { const m = K.reroll(+d); if (m) toast(`${E.MNAMES[m.n]} übernimmt: ${E.MRANK[m.r][0]}`, m.r > 1 ? 'gold' : ''); return !!m; }, choose: i => { const ok = K.choose(+i); if (ok) { C.burst(80); SFX.play('open'); toast(`Gewählt: ${E.PICKS[i].name}`, 'gold'); } return ok; },
  trial: i => ask('Prüfung beginnen?', `<p>${E.TRIALS[i][1]}. Dein aktueller Durchlauf beginnt von vorn, ohne Belohnung.</p>`, 'Beginnen', () => { SV.backup('Vor Prüfung'); K.startTrial(+i); redraw(); }), visit: u => { u = +u; if (u === G.cu() || !M.isKnown(u)) return; SFX.play('portal'); FX.sequence('portal', universe(u).pal, () => { K.visit(u); ui.uni = u; draw(); }, () => [universe(u).name, `Erkundung Stufe ${M.W(u).lv}`], u); },
  mega: () => { const ok = K.buildMega(); if (ok) toast('Der Bau hat begonnen'); return ok; }, meld: x => { const m = K.meld(+x); if (m) { m.at = Date.now(); ui.pull = m; gift(m); } return !!m; }, vit: id => { const ok = K.vitrine(+id); if (!ok) toast('Die Vitrine ist voll'); $('#dlg').close(); },
  dep: i => K.deposit(+i), wd: i => { const w = K.withdraw(+i); if (w) { toast(w.early ? 'Abgebrochen, dein Einsatz ist zurück' : `Ausgezahlt: ${fmtL(w.l)} Urenergie`, w.early ? '' : 'gold'); SFX.play('coin'); } return !!w; }, loan: i => { const ok = K.loan(+i); if (ok) toast('Kredit ausgezahlt'); return ok; }, trade: (i, n) => { const k = K.trade(+i, +n); if (k) SFX.play('coin'); return k; }, shop: k => { const x = K.shop(+k); if (x?.list) { x.at = Date.now(); ui.pull = x; gift(x); } return !!x; },
  trip: i => { P2.u2.trip = +i; }, send: s => K.send(+s, P2.u2.trip), land: s => { const l = K.land(+s); if (!l) return false; l.r.at = Date.now(); ui.pull = l.r; dialog('Expedition zurück: ' + l.name, `<p>${l.r.k} ${l.r.k === 1 ? 'Relikt' : 'Relikte'}, ${l.coins} Münzen und ein Schub Urenergie.</p><p>${l.r.list.slice(0, 8).map(x => esc(RELICS[x.id].name)).join(', ')}</p>`, [['Einpacken', null, 'hot']]); gift({ list: l.r.list.slice(0, 1) }); return true; },
  ptype: i => { P2.u2.ptype = +i; }, planet: () => { const ok = K.addPlanet(P2.u2.ptype, $('#pname')?.value.trim()); if (ok) { toast('Eine neue Welt ist entstanden', 'gold'); SFX.play('open'); } return ok; }, grow: i => K.growPlanet(+i), adopt: i => { const ok = K.adopt(+i, $('#petname')?.value.trim() || ''); if (ok) { SFX.play('pet'); toast(`${G.S.x.pet.name} gehört jetzt zu dir`, 'gold'); } return ok; }, feed: () => { const ok = K.feed(); if (ok) SFX.play('pet'); return ok; }, hug: () => { const ok = K.hug(); if (ok) { SFX.play('pet'); C.burst(20); } return ok; },
  lexc: i => { P2.u2.lex = +i; }, theme: i => { G.S.set.theme = +i; if (++G.S.x.theme >= 5) G.secret(26); applySettings(); applyUniverse(); redraw(); },
  el: i => { i = +i; const m = P3.u3.mix; P3.u3.mix = m.includes(i) ? m.filter(x => x !== i) : [...m, i].slice(-3); },
  react: () => { const r = N.react(P3.u3.mix); if (!r) return false; if (!r.r) { toast(r.near ? 'Verpufft. Aber da war etwas … zwei der drei stimmen.' : 'Verpufft. Diese drei finden nicht zusammen.'); SFX.play('miss'); } return !!r.r; },
  pickr: id => { P3.u3.mix = [...id].map(Number); $('#page').scrollTo?.({ top: 0, behavior: 'smooth' }); }, book: i => { P3.u3.book = +i; }, kup: i => N.buyKup(+i), kauto: () => N.setAuto([...P3.u3.mix].sort((a, b) => a - b).join('')), kautot: () => { G.S.k.auto.on ^= 1; },
  gather: () => { const n = M.gather(); SFX.play('orb', 3); return Math.max(1, Math.round(n)); }, wm: (u, i) => M.buyMach(+u, +i), giga: u => { const r = M.buyGiga(+u); if (r) { C.burst(200); SFX.play('win'); toast('Die Riesenmaschine wächst', 'gold'); } return r; }, wboss: () => { if (!M.fightBoss()) return false; go('home'); }, bm: () => M.buyBm(), gate: () => { const r = M.buildGate(); if (r) { C.burst(120); SFX.play('portal'); toast('Ein neues Dimensionstor steht', 'gold'); } return r; }, mat: i => M.craft(+i),
  exch: n => { const a = P3.u3.tr.a.split(',').map(Number), b = P3.u3.tr.b.split(',').map(Number), got = M.exchange(a, b, n === 'max' ? Math.floor(M.W(a[0]).r[a[1]]) : +n); if (got) toast(`${fmt(got)} erhalten`, 'gold'); return !!got; },
  ev: k => { const r = M.evAct(k); if (r) toast(r, 'gold'); if (K.boss) go('home'); SFX.play('orb', 5); return true; },
  aion: () => talk(true), advise: () => dialog('AION', `<p>${T.advice()}</p>`, [['Verstanden', null, 'hot']]), recall: () => dialog('AION', `<p>${esc(T.memory())}</p>`, [['Weiter', null, 'hot']]), title2: i => { const n = TITLES[i][0]; G.S.k.title = G.S.k.title === n ? '' : n; },
  final: () => { if (T.finStart()) { SV.backup('Vor dem letzten Kampf'); SFX.play('boss'); P3.finalView(); } }, lastq: () => P3.lastQuestion(k => { SV.backup('Vor dem Ende'); T.finish(k); }), replay: k => P3.endingView(k, false), world: k => { T.setWorld(G.S.st.world === k ? '' : k); }, rewind: () => ask('Zeitlinie neu beginnen?', '<p>AION stellt dir alle Fragen noch einmal. Dein Fortschritt, deine Welten und deine Enden bleiben vollständig erhalten.</p>', 'Neu beginnen', () => { T.rewind(); redraw(); talk(true); }),
  hq: k => { ui.hq = k; }, sk: (k, i) => { ui.sks = [+k, +i, G.S.sk.s]; const t = G.skTop(), r = G.buySk(+k, +i); if (r && G.skTop() > t) { ui.skv = null; toast(`Bahn ${G.skTop() + 1} geöffnet`, 'gold'); C.burst(24); SFX.play('mile'); } return r; },
  all: (k, v) => {
    const n = K.ALL[k](v); if (!n) { toast('Dafür reichen die Mittel noch nicht'); return false; }
    if (k === 'relic') { n.at = Date.now(); ui.pull = n; toast(`${fmtInt(n.k)} Relikte gezogen`, 'gold'); gift({ list: n.list.filter(x => x.neu).slice(0, 2) }); return n.k; }
    if (k === 'exp') { const c = n.got.reduce((a, l) => a + l.coins, 0), rl = n.got.reduce((a, l) => a + l.r.k, 0); toast(`${n.got.length ? `Beute geholt: ${rl} Relikte, ${c} Münzen. ` : ''}${n.n ? `${n.n} ${n.n === 1 ? 'Schiff' : 'Schiffe'} unterwegs` : ''}`, n.got.length ? 'gold' : ''); return n.n || n.got.length; }
    toast({ rs: `${n} Forschungen eingereiht`, auto: `${n} Automaten freigeschaltet`, bank: 'Festgeld angelegt', sol: `${n} Mal gewachsen`, rt: `${n} Stufen im Baum gekauft`, at: `${n} Stufen im Baum gekauft` }[k] || `${fmtInt(n)} Käufe erledigt`, 'gold'); C.burst(30); return n;
  },
  skall: () => { const n = G.runSk(); ui.skv = null; toast(n ? fmtInt(n) + ' Stufen gekauft' : 'Dafür reicht die Urenergie noch nicht'); return n; }, skv: v => { ui.skv = skHiNow() + +v; if (ui.skv >= G.skTop()) ui.skv = null; },
  gild: id => { const r = G.gild(id); if (r) { C.burst(60); toast('Vergoldet: Das Feld wirkt jetzt doppelt', 'gold'); } return r; }, tg: k => { G.S.tg[k] ^= 1; }, mem: id => G.setMem(id),
  fav: i => dialog(DEPTS[0].prods[i] + ' als Lieblingsanlage?', '<p>Sie produziert ab jetzt zehnfach. Du kannst nur dieses eine Mal wählen, auch nach Prestige und Aufstieg bleibt es dabei.</p>', [['Abbrechen', null], ['Für immer wählen', () => { G.setFav(+i); G.recalc(); redraw(); C.burst(80); }, 'hot']]),
  respec: () => ask('Baum zurücksetzen?', `<p>Alle Felder gehen zurück, auch vergoldete. Du bekommst ${fmtInt(G.S.rtp)} ausgegebene Wiedergeburten zurück.</p>`, 'Zurücksetzen', () => { G.respec(); redraw(); }, true),
  losave: i => { G.saveLo(+i); redraw(); toast(`Aufteilung auf Platz ${+i + 1} gespeichert`); }, loload: i => { const ok = G.loadLo(+i); redraw(); toast(ok ? 'Aufteilung geladen' : 'Geladen, so weit deine Wiedergeburten reichen'); },
  mc: id => G.buyMachine(+id, G.S.set.amt === 'max' ? 'max' : 1), fuse: id => { const n = G.fuse(+id); if (n) C.burst(20); return n; }, fuseall: () => { let n = 0; for (const m of MACHINES) n += G.fuse(m.id); toast(n ? n + ' Fusionen abgeschlossen' : 'Du brauchst drei gleiche Maschinen'); },
  pick: id => { id = +id; ui.combo = ui.combo.includes(id) ? ui.combo.filter(x => x !== id) : [...ui.combo, id].slice(-2); }, combine: () => { const r = G.combine(...ui.combo); ui.combo = []; toast(r.msg, r.ok ? 'gold' : ''); if (r.ok) C.burst(120); },
  chain: id => { G.S.chn[id].on ^= 1; }, autou: id => { const r = G.unlockAuto(id); if (r) toast(G.AUTO[id].name + ' freigeschaltet'); return r; }, autot: id => { G.S.auto[id].on ^= 1; },
  rs: id => G.buyRs(id), draw: (c, k) => { const r = G.draw(+c, k === 'max' ? k : +k); if (r) { r.at = Date.now(); ui.pull = r; const f = r.list[0], b = f && RELICS[f.id]; if (b && (b.r >= 6 || b.r >= 4 && f.neu)) { FX.relicCard(b); C.burst(60); } return r.k; } }, odds: c => dialog('Ziehungschancen', oddsHtml(+c)), rar: r => { ui.rar = +r; }, relic: id => dialog(G.relCount(id) ? RELICS[id].name : 'Unentdecktes Relikt', relicInfo(RELICS[id]) + (G.relCount(id) ? `<button class="btn" data-a="vit|${id}">${G.S.x.vit.includes(+id) ? 'Aus der Vitrine nehmen' : 'In die Vitrine stellen (wirkt dreifach)'}</button>` : '')),
  gt: k => { ui.gt = k; },
  rebirth: () => G.rbGain() && ask('Wiedergeburt vollziehen?', `<p>Du erhältst ${fmtInt(G.rbGain())} Wiedergeburten. Energie, Ressourcen, Anlagen und der Urenergie-Skilltree beginnen von vorn.</p>`, 'Wiedergeburt', () => reset('rebirth', () => G.rebirth(), () => [luck ? (luck === 10 ? 'Zehnfaches Glück!' : 'Doppeltes Glück!') : G.S.golden ? 'Goldener Durchlauf' : 'Wiedergeburt', `${fmtInt(G.S.rb)} Wiedergeburten, Urenergie ${fmtX(G.rebirthLog(G.S.rb))}`])),
  prestige: () => G.canPrestige() && ask('Prestige vollziehen?', `<p>Alles wird zurückgesetzt, auch Wiedergeburten und ihr Baum. Relikte, Erfolge und deine Prestige-Liste bleiben.</p><p>Neu dazu kommt Zeile ${G.S.pr + 1}, „${G.prestigeRow(G.S.pr + 1).name}“: ${describe(G.prestigeRow(G.S.pr + 1).fx, false)}.</p>`, 'Prestige', () => reset('prestige', () => G.prestige(), () => [`Prestige ${G.S.pr}`, `${G.prestigeRow(G.S.pr).name}, Urenergie ${fmtX(G.prestigeLog(G.S.pr))}`])),
  ascend: () => G.canAscend() && ask('Aufsteigen?', `<p>Der gesamte Fortschritt dieses Durchlaufs, alle Prestiges und ihre Belohnungen werden zurückgesetzt. Du erhältst ${G.apGain()} Aufstiegssterne.</p>`, 'Aufsteigen', () => reset('ascend', () => G.ascend(), () => [G.ascIn() ? `Aufstieg ${G.S.asc}` : universe(G.S.u).name, G.ascIn() ? 'Die Basisproduktion steigt um das Millionenfache' : `Universum ${G.S.u} beginnt`])),
  node: (k, id) => { ui.node[k] = id; }, nbuy: (k, id) => { const r = G.buyNode(k, id); if (r) C.burst(20); return r; }, uni: u => { if (+u <= G.S.u) ui.uni = +u; }, um: (u, i) => G.buyUm(+u, +i, G.S.set.amt), tech: (u, i) => G.buyTech(+u, +i),
  ch: (u, i) => ask('Herausforderung beginnen?', `<p>${G.chOf(+u, +i)[1]}. Dein aktueller Durchlauf beginnt von vorn, ohne Belohnung.</p>`, 'Beginnen', () => { SV.backup('Vor Herausforderung'); G.startCh(+u, +i); redraw(); }), chstop: () => ask('Herausforderung abbrechen?', '<p>Dein Durchlauf beginnt danach von vorn.</p>', 'Abbrechen und neu beginnen', () => { G.stopCh(); redraw(); }),
  mech: v => G.mechAct(+v), ab: id => G.useAbility(+id),
  set: (k, v) => { G.S.set[k] = isNaN(v) ? v : +v; applySettings(); vTop.key = vCore.key = null; redraw(); },
  save: () => { toast(SV.save() ? 'Gespeichert' : 'Speichern fehlgeschlagen, bitte exportieren'); SV.cloudSave(); }, bak: () => { toast(SV.backup('Von Hand') ? 'Backup angelegt' : 'Backup fehlgeschlagen'); },
  export: () => { const x = SV.exportText(); dialog('Spielstand exportieren', `<p>Kopiere den Text und bewahre ihn sicher auf. Damit kannst du auf jedem Gerät weiterspielen.</p><textarea readonly rows="6">${x}</textarea>`, [['Schließen', null], ['Kopieren', d => { navigator.clipboard?.writeText(x).then(() => toast('Kopiert'), () => { d.querySelector('textarea').select(); toast('Bitte von Hand kopieren'); }); return false; }, 'hot']]); },
  import: () => dialog('Spielstand importieren', '<p>Füge einen exportierten Text ein. Dein aktueller Stand wird vorher als Backup gesichert.</p><textarea rows="6" aria-label="Exportierter Text"></textarea>', [['Abbrechen', null], ['Importieren', d => { const o = SV.readText(d.querySelector('textarea').value); if (!o) { toast('Dieser Text ist kein gültiger Spielstand', 'bad'); return false; } adopt(o, 'Vor Import'); }, 'hot']]),
  restore: id => ask('Backup laden?', '<p>Dein aktueller Stand wird vorher gesichert.</p>', 'Laden', () => { SV.restore(id) ? (refresh(), toast('Backup geladen')) : toast('Dieses Backup ist beschädigt', 'bad'); }),
  cup: async () => toast(await SV.cloudSave() ? 'In der Cloud gesichert' : 'Cloud nicht erreichbar'), cdown: async () => { const o = await SV.cloudLoad(); o ? ask('Cloud-Stand laden?', `<p>Stand vom ${new Date(o.at).toLocaleString('de-DE')} mit ${time(o.play)} Spielzeit. Dein lokaler Stand wird vorher gesichert.</p>`, 'Laden', () => adopt(o, 'Vor Cloud-Laden'), true) : toast('Kein Cloud-Stand gefunden'); },
  wipe: () => ask('Spielstand wirklich löschen?', '<p>Du beginnst ganz von vorn. Ein Backup bleibt unter Einstellungen erhalten.</p>', 'Löschen', () => { SV.backup('Vor dem Löschen'); G.setState(G.fresh()); SV.save(); refresh(); go('home'); }, true),
};
// AION meldet sich: Symbole warten auf dich, nur große Momente öffnen sich von selbst
let talkT = 0;
function talk(force = false) { const l = T.next(); if (!l || !$('#story').hidden || $('#dlg').open || FX.playing() || K.boss || T.fin) return; if (!force && l.kind !== 'h' && l.kind !== 'x') return; SFX.play('aion'); P3.speak(l, () => { redraw(); SV.save(); }); }
const gift = r => { for (const f of (r?.list || []).slice(0, 3)) FX.relicCard(RELICS[f.id]); if (r) SFX.play('relic', 4); };
function adopt(o, label) { SV.adopt(o, label); refresh(); toast('Spielstand geladen'); }
function refresh() { palU = ''; ui.uni = 0; ui.dept = 1; ui.pull = null; clearOrb(); applySettings(); vTop.key = vCore.key = null; ui.sks = ui.skv = null; petKey = ''; last = Date.now(); redraw(); }
const HUE = { buy: 46, sk: 95, skall: 95, all: 46, du: 175, mgr: 205, rs: 200, mc: 215, um: 280, tech: 300, nbuy: 160, gild: 48, draw: 320, evo: 130, g: 20, dep: 50, loan: 5, trade: 120, shop: 48, planet: 265, grow: 265, feed: 340, hug: 340, mega: 30, pair: 60, choose: 285, react: 20, kup: 280, gather: 160, wm: 165, giga: 45, gate: 260, mat: 30, bm: 350, exch: 48, ev: 190 }; // Farbe je Kaufart
const FEEL = new Set(['react', 'kup', 'gather', 'wm', 'giga', 'gate', 'mat', 'bm', 'exch', 'ev', 'all', 'g', 'dep', 'loan', 'trade', 'shop', 'planet', 'grow', 'feed', 'hug', 'mega', 'pair', 'choose', 'land', 'send', 'buy', 'sk', 'skall', 'gild', 'du', 'mgr', 'rs', 'mc', 'um', 'tech', 'nbuy', 'autou', 'draw', 'evo', 'claim', 'fuse', 'chain']); // Käufe mit sichtbarer Rückmeldung
function act(str, el) {
  const [n, ...a] = str.split('|'), feel = FEEL.has(n) && el?.isConnected, box = feel && el.getBoundingClientRect(), v = A[n]?.(...a); G.recalc(); draw();
  if (!feel || v === false || v === 0) return;
  if (n !== 'draw') SFX.play('buy'); else SFX.play('relic', ui.pull?.list[0] ? RELICS[ui.pull.list[0].id].r : 0);
  const hu = n === 'buy' ? DEPTS[a[0] - 1].hue : HUE[n] ?? 46; if (box.width) FX.buyFx(box, typeof v === 'number' && v > 0 && n !== 'trade' ? '+' + fmtInt(v) : '', hu); C.attract(box.left + box.width / 2, box.top + box.height / 2, 5);
  if (n === 'nbuy' && a[0] === 'rt' || n === 'gild') lightTree(n === 'gild' ? a[0] : a[1]);
}

function lightTree(id) { // Licht läuft vom gekauften Feld bis zur Wurzel
  const el = document.querySelector(`[data-a="node|rt|${id}"]`); if (!el || FX.still()) return;
  const r = document.createElement('i'); r.className = 'nova'; r.style.cssText = el.style.cssText; el.after(r); setTimeout(() => r.remove(), 900);
  const list = rtNodes(); let n = list.find(x => x.id === id), k = 0;
  while (n && k < 24) { document.querySelector(`.sap[data-e="${n.id}"]`)?.animate([{ stroke: '#fff', strokeWidth: '9px' }, {}], { duration: 700, delay: k * 55, fill: 'backwards' }); const q = n.req.find(x => G.S.rt[x]); n = list.find(x => x.id === q); k++; }
}

let hold = 0, held = false;
const stopHold = () => { clearTimeout(hold); clearInterval(hold); hold = 0; };
document.addEventListener('pointerdown', e => {
  idle = 0; held = false; stopHold();
  const b = e.target.closest('[data-h]'); if (!b || e.button) return;
  const s = b.dataset.a; hold = setTimeout(() => { held = true; hold = setInterval(() => act(s, document.querySelector(`[data-a="${s}"]:not(.off)`)), 90); }, 380);
});
for (const x of ['pointerup', 'pointercancel', 'blur']) addEventListener(x, stopHold);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (held && b.dataset.h !== undefined) { held = false; return; }
  if (b.getAttribute('aria-disabled') !== 'true') act(b.dataset.a, b);
});
document.addEventListener('keydown', e => { idle = 0; if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-a]')) { e.preventDefault(); act(e.target.dataset.a); } });
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-h],#corebtn')) e.preventDefault(); });
document.addEventListener('change', e => {
  const x = e.target;
  if (x.dataset.c) { G.S.auto[x.dataset.c].cfg = +x.value; x.blur(); }
  if (x.dataset.mod !== undefined && x.value !== '') { const ok = K.setMod(+x.dataset.mod, +x.value); toast(ok ? 'Bauteil eingesetzt' : 'Dafür reichen die Maschinenteile nicht'); x.blur(); redraw(); }
  if (x.dataset.pname !== undefined) { K.namePlanet(+x.dataset.pname, x.value.trim() || 'Namenlos'); x.blur(); redraw(); }
  if (x.dataset.tr) { P3.u3.tr[x.dataset.tr] = x.value; x.blur(); redraw(); }
  if (x.id === 'st') { ui.st = x.value; x.blur(); redraw(); }
  if (x.id === 'custom') { const n = Math.floor(Number(x.value.replace(/\D/g, ''))); G.S.set.custom = Math.min(1e9, Math.max(1, n || 1)); if (n === 1234) G.secret(6); x.value = G.S.set.custom; }
});
document.addEventListener('input', e => { if (e.target.id === 'mech') G.mechAct(0, +e.target.value); });

// ───────── Kern: Pointer-Ereignisse, damit mehrere Finger zählen
const core = $('#corebtn');
function tap(x, y, k = 1) { if (!ready) return; const r = G.click(0, k); if (r.crit && r.chain > 4 && (G.S.set.shake ?? 1)) FX.shake(4); C.hit(x, y, G.S.set.float && !r.v.zero ? (r.chain > 1 ? `Kette ${r.chain}  ` : '') + (r.two ? 'Doppelt ' : '') + '+' + fmt(r.v) : '', r.crit); SFX.play(r.crit ? 'crit' : 'tap', G.heat.v / 100); vTop.update(); }
const at = e => { const b = core.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
let press = 0, spot = [0, 0], down = 0;
const release = e => { // länger als 0,7 Sekunden gehalten: Schlag, nach 3 Sekunden voll geladen
  clearInterval(press); press = 0; const h = down ? (performance.now() - down) / 1000 : 0; down = 0; core.style.removeProperty('--chg'); core.classList.remove('charge');
  if (h > .7 && e?.type === 'pointerup') { const c = Math.min(1, (h - .4) / 2.6); tap(...spot, 5 + Math.round(55 * c)); C.burst(30 + 90 * c); if (G.S.set.shake ?? 1) FX.shake(4 + 8 * c); SFX.play('charge', c); }
};
core.addEventListener('pointerdown', e => { if (e.button) return; tap(...at(e)); hold0(e); });
function hold0(e) { spot = at(e); down = performance.now(); const h = G.g('holdc'); if (h && !press) press = setInterval(() => tap(...spot), 1000 / h); }
core.addEventListener('pointermove', e => { if (down) spot = at(e); }); for (const x of ['pointerup', 'pointercancel', 'blur']) addEventListener(x, release);
const core2 = document.createElement('button'); core2.id = 'core2'; core2.hidden = true; core2.setAttribute('aria-label', 'Zweiter Kern, zählt dreifach'); core2.innerHTML = '<i></i>'; $('#core').append(core2);
core2.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); tap(...at(e), 3); core2.firstChild.animate([{ transform: 'scale(.82)' }, { transform: 'scale(1)' }], 180); });
core2.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); tap(undefined, undefined, 3); } });
core.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); tap(); } });

const frame = document.createElement('i'); frame.id = 'frame'; core.append(frame);
const petEl = document.createElement('button'); petEl.id = 'petc'; petEl.hidden = true; petEl.setAttribute('aria-label', 'Haustier streicheln'); petEl.onclick = () => { if (!A.hug()) toast(`${G.S.x.pet.name} schnurrt`); petEl.animate([{ transform: 'none' }, { transform: 'translateY(-14px) rotate(-6deg)' }, { transform: 'none' }], 420); }; $('#core').append(petEl);
let petKey = ''; function petDraw() { const p = G.S.x.pet, k = p.kind + '/' + K.petStage(); if (k === petKey) return; petKey = k; petEl.hidden = p.kind < 0; petEl.innerHTML = p.kind < 0 ? '' : petSvg(p.kind, K.petStage(), P2.PET_HUE(p.kind)); }
// Schwachstellen: leuchtende Punkte auf dem Kern, ein Treffer zählt zehnfach
let weakT = 6, weakEl = null;
function weak(dt) {
  if (weakEl) { if ((weakEl.left -= dt) <= 0) { weakEl.remove(); weakEl = null; } return; }
  if (!core.offsetParent || $('#dlg').open || FX.playing() || idle > 4 || (weakT -= dt) > 0) return; weakT = 4 + Math.random() * 5;
  const w = document.createElement('i'), a = Math.random() * 6.283, d = Math.random() * .3, m = Math.min(core.offsetWidth, core.offsetHeight); w.className = 'weak'; w.style.left = core.offsetWidth / 2 + Math.cos(a) * d * m + 'px'; w.style.top = core.offsetHeight / 2 + Math.sin(a) * d * m + 'px'; w.left = 3.2;
  w.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); const p = at(e); w.remove(); weakEl = null; tap(...p, 10); hold0(e); C.burst(16); SFX.play('crit'); if (G.S.set.shake ?? 1) FX.shake(4); }); core.append(w); weakEl = w;
}
// Meteorschauer: alle paar Minuten 20 Sekunden Meteore zum Antippen
let rainT = 240, rain = 0, rainN = 0, dropT = 0;
function meteors(dt) {
  if (rain <= 0) { if (core.offsetParent && !$('#dlg').open && (rainT -= dt) <= 0) { rainT = 420 + Math.random() * 240; rain = 20; rainN = 0; toast('Meteorschauer! Tippe die Meteore an', 'gold'); SFX.play('open'); } return; }
  if ((rain -= dt) <= 0) { if (rainN) toast(`Meteorschauer vorbei: ${rainN} getroffen`, 'gold'); if (rainN >= 15) G.secret(24); return; } if ((dropT -= dt) > 0) return; dropT = .45 + Math.random() * .4;
  const m = document.createElement('button'), h = Math.random() * 360, t = 2600 + Math.random() * 1200; m.className = 'met'; m.setAttribute('aria-label', 'Meteor'); m.style.cssText = `left:${10 + Math.random() * 85}vw;--h:${h}`; m.innerHTML = '<u></u><i></i>'; document.body.append(m);
  const an = m.animate([{ transform: 'translate(0,-90px)' }, { transform: `translate(${-innerHeight * .35}px,${innerHeight + 90}px)` }], { duration: t }); an.onfinish = () => m.remove();
  m.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const b = m.getBoundingClientRect(); m.remove(); rainN++; K.meteor(); FX.buyFx(b, '20 s', h); SFX.play('orb', rainN); });
}
const seenUnl = new Set(); // große Karte nur beim ersten Mal je Sitzung
// ───────── Meldungen aus der Spiellogik
G.on((type, d) => {
  switch (type) {
    case 'unlock': if (ready) { G.S.prT > 5 && G.S.ct.pr === 0 || !seenUnl.has(d.id) ? FX.unlockCard(d) : toast('Offen: ' + d.name); seenUnl.add(d.id); C.burst(50); SFX.play('open'); } break;
    case 'ach': toast('Erfolg: ' + d.name); break;
    case 'link': toast(`Geheime Verbindung: ${d.name}, ${describe(d.fx, false)}`, 'gold'); C.burst(80); break;
    case 'lane': toast(`Ast vollendet: ${d.name}, ${describe(d.fx, false)}`, 'gold'); C.burst(200); break;
    case 'boss': go('home'); toast(`${d.name} greift an!`, 'bad'); SFX.play('boss'); document.body.classList.add('fight'); break;
    case 'bossend': document.body.classList.remove('fight'); if (d.win) { toast(`${d.b.name} besiegt!`, 'gold'); C.burst(260); FX.shake(12); SFX.play('win'); gift(d.r); } else { toast(`${d.b.name} ist entkommen`, 'bad'); SFX.play('lose'); } break;
    case 'react': { const [a, b] = d.r.el; C.react(ELEM[a].hue, ELEM[b].hue); if (!d.auto) SFX.play('react', a + b); if (d.neu) { toast(`Neue Reaktion: ${d.r.name}`, 'gold'); if (d.r.secret) { C.burst(240); SFX.play('open'); } } else if (!d.auto) toast(`${d.r.name}${d.chain > 1 ? `, Kette ${d.chain}` : ''}`); if (d.opp && (G.S.set.shake ?? 1)) FX.shake(7); if (d.chain >= 10) G.secret(28); if (d.st) { toast(`Seltener Kernzustand: ${d.st.name}. ${d.st.text}`, 'gold'); G.secret(27); C.react(d.st.hue, d.st.hue + 40, 20000); } gift(d.extra); break; }
    case 'overload': toast(`Überladung Stufe ${d.n}! ${d.name}: ${d.text}`, 'bad'); C.react(0, 40, 6000); C.burst(300); SFX.play('over', d.n); if (G.S.set.shake ?? 1) FX.shake(10 + d.n * 3); if (d.rare !== null) toast(['Kernschmelze: eine halbe Stunde Produktion auf einmal', 'Splitterregen!', 'Ein Riss im Raum flackert …'][d.rare], 'gold'); break;
    case 'event': toast(`${EVENTS[d.t][0]} in ${universe(d.u).name}`, 'gold'); SFX.play(d.t === 4 || d.t === 0 ? 'boss' : 'open'); break;
    case 'explore': toast(`${universe(d.u).name}: Erkundung Stufe ${d.lv}`, 'gold'); C.burst(50); break;
    case 'secretuni': toast(`Geheimes Universum entdeckt: ${universe(d).name}`, 'gold'); if (d < 107) G.secret(29); C.burst(300); SFX.play('portal'); break;
    case 'giftlist': gift(d); if (G.S.m.calm >= 3) G.secret(30); break;
    case 'story': SFX.play('goal'); break;
    case 'phase': SFX.play('over', d); break; case 'finatk': SFX.play('boss'); break; case 'finhurt': SFX.play('lose'); $('#story')?.animate([{ transform: 'translate(-9px,4px)' }, { transform: 'translate(8px,-5px)' }, { transform: 'none' }], 260); break;
    case 'finlose': P3.closeLayer(); SFX.play('lose'); dialog('AION ist zu stark', '<p>Noch. Du verlierst nichts und kannst es sofort wieder versuchen. Achte darauf, wogegen er gerade verwundbar ist, und wehre seine Angriffe mit den Schilden ab.</p>', [['Später', null], ['Noch einmal', () => { setTimeout(() => A.final()); }, 'hot']]); break;
    case 'finwin': SFX.play('win'); C.burst(400); setTimeout(() => { P3.closeLayer(); A.lastq(); }, 500); break;
    case 'ending': SFX.play('ascend'); P3.endingView(d.e, d.neu, () => { go('story'); SV.save(); }); break;
    case 'research': toast(`Erforscht: ${R_NODES[d.id].name}${d.msg ? `. Zufallsfund: ${d.msg}` : d.r ? '. Zufallsfund: ein Relikt' : ''}`, d.msg || d.r ? 'gold' : ''); gift(d.r); break;
    case 'mega': toast(`Weltmaschine: ${E.MEGA[d]} ist fertig`, 'gold'); C.burst(200); break;
    case 'petup': toast(`${G.S.x.pet.name} erreicht Level ${d}`); break;
    case 'step': toast(`Zwischenziel ${d.i + 1} erreicht: ${E.STEPS[d.i][1]}`, 'gold'); C.burst(120); SFX.play('goal'); gift(d.r); break;
    case 'giftrelic': FX.relicCard(RELICS[d.id]); break;
    case 'eks2': toast(`Doppelte Ekstase! ${d} Sekunden zehnfache Produktion`, 'gold'); C.burst(260); SFX.play('eks'); break;
    case 'secret': toast('Geheimnis entdeckt: ' + SECRETS[d].name, 'gold'); C.burst(120); break;
    case 'eks': toast(`Ekstase! ${d} Sekunden vierfache Produktion`, 'gold'); C.burst(200); SFX.play('eks'); break;
    case 'relic': FX.relicCard(d); break;
    case 'challenge': toast('Herausforderung bestanden: ' + universe(d.u).challenges[d.i][0], 'gold'); C.burst(120); break;
    case 'melt': toast('Kernschmelze! Produktion für 60 Sekunden gedrosselt', 'bad'); break;
    case 'toast': toast(d); break;
    case 'fx': if (d === 'burst') C.burst(30); break;
    case 'comet': showComet(d); break;
    case 'before': SV.backup(d === 'prestige' ? 'Vor Prestige' : 'Vor Aufstieg'); break;
    case 'rebirth': luck = d.lucky; C.burst(90); if (d.auto && d.lucky) toast(d.lucky === 10 ? 'Zehnfaches Glück bei der Wiedergeburt!' : 'Doppelte Wiedergeburten durch Glück', 'gold'); if (d.golden) toast('Goldener Durchlauf: alles ×3', 'gold'); break;
    case 'prestige': C.burst(160); toast(`Prestige ${d.n} vollzogen`, 'gold'); setTimeout(SV.save); break;
    case 'ascend': C.burst(200); setTimeout(SV.save); ui.uni = 0; if (d.next) dialog(`Universum ${G.S.u}: ${universe(G.S.u).name}`, `<p>${universe(G.S.u).sub}</p><p>Neue Währung: ${universe(G.S.u).cur}. Neue Maschinen, Technologien, Herausforderungen und eine eigene Mechanik warten auf dich.</p>`, [['Eintreten', null, 'hot']]); break;
  }
});
function showComet(c) {
  const box = $('#comet'); box.innerHTML = '';
  if (!c) return;
  const b = document.createElement('button'); b.setAttribute('aria-label', 'Komet fangen'); b.style.left = 6 + c.x * 50 + '%'; b.style.top = 34 + c.y * 40 + '%'; b.innerHTML = '<u></u><i></i>';
  b.onclick = e => { e.stopPropagation(); const m = G.catchComet(), r = b.getBoundingClientRect(); FX.buyFx(r); C.attract(r.left + 38, r.top + 38, 16); box.innerHTML = ''; if (m) toast(m, 'gold'); };
  box.append(b);
}

// ───────── Kernfunken: erscheinen um den Kern, Serien werden wertvoller
let orbEl = null, orbWait = 8, orbSeen = false;
function clearOrb() { orbEl?.remove(); orbEl = null; }
function orbs(dt) {
  if (orbEl && orbEl.left < 4 && G.autoOn('orb') && G.g('autoorb')) return take(true);
  if (orbEl) { if ((orbEl.left -= dt) <= 0) { clearOrb(); if (G.heat.streak > 1) { SFX.play('miss'); toast(`Serie von ${G.heat.streak} beendet`); } G.missOrb(); } return; }
  if (!core.offsetParent || $('#dlg').open || FX.playing() || (orbWait -= dt) > 0) return;
  orbWait = (6 + Math.random() * 7) / (1 + G.g('orb'));
  const b = document.createElement('button'), a = Math.random() * 6.283, r = Math.min(core.offsetWidth, core.offsetHeight) * .4; b.className = 'orb'; b.setAttribute('aria-label', 'Kernfunken fangen'); b.innerHTML = '<i></i>';
  b.style.left = core.offsetLeft + core.offsetWidth / 2 + Math.cos(a) * r + 'px'; b.style.top = core.offsetTop + core.offsetHeight / 2 + Math.sin(a) * r + 'px';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); take(); }); b.onclick = take; orbEl = b; b.left = 5; $('#core').append(b);
  if (!orbSeen && !G.S.ct.orb) { orbSeen = true; toast('Ein Kernfunke! Tippe ihn an, bevor er verglüht', 'gold'); }
}
function take(auto = false) {
  if (!orbEl) return; const box = orbEl.getBoundingClientRect(); clearOrb(); const r = G.catchOrb(auto === true);
  FX.buyFx(box, `+${fmt(r.v)}`); C.attract(box.left + 32, box.top + 32, 10); SFX.play('orb', r.streak);
  if (r.streak > 1 && auto !== true) toast(`Serie ${r.streak}${r.jackpot ? ': ein Relikt als Bonus' : r.streak < 10 ? `, bei 10 gibt es ein Relikt` : ''}`, r.jackpot ? 'gold' : ''); gift(r.jackpot);
}
let ringV = -1;
function ring() { // füllt sich mit der Kombo, läuft in der Ekstase ab
  const e = G.S.buffs.find(b => b.name === 'Ekstase'), v = Math.round(e && !G.eksAgain() ? (e.end - G.S.t) / e.dur * 200 : G.heat.v * 2); if (v !== ringV) { ringV = v; core.style.setProperty('--v', v / 200); }
  document.body.classList.toggle('eks', !!e); document.body.classList.toggle('golden', !!G.S.golden); core2.hidden = !G.g('core2');
}

// ───────── Spielschleife
let last = Date.now(), trackT = 0, uiT = 0, saveT = 0, bakT = 0, cloudT = 0, idle = 0;
function away(sec) {
  const r = G.offline(sec); if (sec < 60) return;
  if (r.aon) { dialog('Willkommen zurück', `<p>Du warst ${time(sec)} weg. „Alles oder nichts“ ist eingeschaltet, deshalb gab es keinen Offline-Ertrag. Du kannst es unter Neustart, Wiedergeburt ausschalten.</p>`, [['Weiter', null, 'hot']]); return; }
  dialog('Willkommen zurück', `<p>Du warst ${time(sec)} weg.${r.used < sec - 1 ? ` Gewertet werden ${time(r.used)}, mehr Offline-Dauer gibt es durch Upgrades und Forschung.` : ''}</p>${r.gains.length ? `<dl>${r.gains.map(([d, v]) => `<dt>${d.res}</dt><dd>+${fmt(v)}</dd>`).join('')}</dl>` : '<p>Kein Bereich hat einen Manager, deshalb hat die Produktion pausiert. Stelle unter Bereiche Manager ein.</p>'}${r.gains.length && r.paused.length ? `<p class="sub">Pausiert ohne Manager: ${r.paused.map(d => d.name).join(', ')}</p>` : ''}`, [['Weiter', null, 'hot']]);
}
function loop() {
  const now = Date.now(), dt = (now - last) / 1000; last = now;
  if (SV.status.blocked || dt <= 0) return;
  if (dt > 120) away(dt); else for (let r = dt; r > 0; r -= 2) G.tick(Math.min(2, r));
  if ((idle += dt) >= 300 && idle < 330 && !document.hidden) G.secret(2);
  const h = new Date(); if (h.getHours() === 0 && h.getMinutes() < 10) G.secret(3);
  if ((saveT += dt) >= 15) { saveT = 0; SV.save(); }
  if ((bakT += dt) >= 3600) { bakT = 0; SV.backup('Stündlich'); }
  if ((cloudT += dt) >= 120) { cloudT = 0; SV.cloudSave(); }
  if (document.hidden) return;
  T.finTick(dt); if ((talkT += dt) > 2 && $('#story').hidden) { talkT = 0; T.check(); talk(); } if ($('#story').hidden) { orbs(dt); weak(dt); meteors(dt); } ring(); petDraw(); if (down) { core.classList.add('charge'); core.style.setProperty('--chg', Math.min(1, Math.max(0, (performance.now() - down) / 1000 - .4) / 2.6)); } if ((trackT += dt) > 5) { trackT = 0; K.track(); }
  const nd = $('#needle'); if (nd) nd.style.left = G.resoPos() * 100 + '%';
  if ((uiT += dt) >= (G.S.set.calm ? 1 : .2)) { uiT = 0; draw(); } else if (!G.S.set.calm) vTop.update();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { SV.save(); SV.cloudSave(); } else loop(); });
addEventListener('pagehide', () => SV.save());

async function start() {
  C.init($('#bg'), $('#corecv'));
  const r = await SV.load(); applySettings();
  const gap = r.found ? (Date.now() - G.S.last) / 1000 : 0;
  last = Date.now(); G.recalc(); applyUniverse(); draw(); ready = true;
  if (gap > 10) away(gap);
  if (r.damaged) toast(r.found ? 'Ein beschädigter Stand wurde durch eine Sicherung ersetzt' : 'Der Spielstand war beschädigt und keine Sicherung lesbar', 'bad');
  if (!r.found) dialog('Elemental Universe', '<p>Am Anfang ist nur ein Funke. Klicke ihn schnell an, bis der Ring voll ist: Dann beginnt die Ekstase. Fange die Kernfunken, die um ihn erscheinen.</p><p>Unter „Bereiche“ siehst du, was du als Nächstes bauen kannst. Stelle früh einen Manager ein: Nur automatisierte Bereiche arbeiten weiter, wenn du das Spiel schließt.</p>', [['Funken entzünden', null, 'hot']]);
  SV.guardTabs(() => dialog('In einem anderen Tab geöffnet', '<p>Damit kein Fortschritt verloren geht, läuft das Spiel nur im zuletzt geöffneten Tab.</p>', [['Hier weiterspielen', () => location.reload(), 'hot']]));
  setInterval(loop, 100);
  SV.save();
  SV.initCloud(o => dialog('Weiterer Fortschritt in der Cloud', `<p>In deinem Konto liegt ein Stand vom ${new Date(o.at).toLocaleString('de-DE')} mit ${time(o.play)} Spielzeit. Hier sind es ${time(G.S.t)}.</p>`, [['Lokalen Stand behalten', () => { SV.cloudDecided(); }], ['Cloud-Stand laden', () => { SV.cloudDecided(); adopt(o, 'Vor Cloud-Laden'); }, 'hot']]));
  self.claude?.hot?.snapshot?.(() => { SV.save(); return {}; });
}
start();
if (/[?&]dev\b/.test(location.search)) self.EU = { G, SV, C, K, N, M, T, FX, P2, P3, go, draw, act, explain }; // nur zum Testen: index.html?dev
