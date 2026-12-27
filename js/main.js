// Start, Spielschleife, Eingaben
import { fmt, fmtX, fmtCfg, fmtInt, time } from './num.js';
import * as G from './engine.js';
import * as SV from './save.js';
import * as C from './ui/cosmos.js';
import * as FX from './ui/fx.js';
import * as SFX from './ui/sfx.js';
import { ui, PAGES, NAV, GROUPS, groupOf, subnav, subKey, top, topKey, nav, coreInfo, coreKey, relicInfo, oddsHtml, skHiNow, rtNodes } from './ui/pages.js';
import { $, View, toast, dialog, esc } from './ui/core.js';
import { DEPTS } from './data/departments.js';
import { MACHINES, CHAINS } from './data/upgrades.js';
import { RELICS } from './data/relics.js';
import { SECRETS } from './data/goals.js';
import { universe } from './data/universes.js';
import { describe } from './data/effects.js';

const vTop = new View($('#top')), vNav = new View($('#nav')), vCore = new View($('#coreinfo')), vPage = new View($('#page'));
let ready = false, palU = 0;

function applySettings() { const s = G.S.set; fmtCfg.mode = s.num; C.setQuality(s.q); SFX.cfg.on = s.snd; }
function applyUniverse() { // Atmosphäre des aktuellen Universums
  if (palU === G.S.u) return; palU = G.S.u;
  const p = universe(palU).pal, r = document.documentElement.style;
  for (const [k, v] of [['--bg', p.bg], ['--panel', p.panel], ['--line', p.line], ['--a', p.a], ['--b', p.b]]) r.setProperty(k, v);
  C.setPalette(p); document.querySelector('meta[name=theme-color]').content = p.bg;
}
function draw() {
  applyUniverse(); C.setStage(C.stageOf(G.S.unl)); C.setPlants(G.S.own[1]);
  vTop.render(top, topKey()); vNav.render(nav, 'n'); vCore.render(coreInfo, coreKey());
  const P = PAGES[ui.page], a = document.activeElement;
  if (a?.matches?.('#page select, #page input') && vPage.key !== null && vPage.key !== P.key() + '#' + subKey()) { if (a.id !== 'mech') return vPage.update(); }
  vPage.render(() => subnav() + P.html(), P.key() + '#' + subKey());
}
const redraw = () => { vPage.key = null; draw(); };

let tour = []; const lastTab = {}; // zuletzt offener Reiter je Menügruppe
function go(p) {
  if (!PAGES[p]) return;
  ui.page = p; lastTab[groupOf(p)[0]] = p; document.body.dataset.page = p; if ($('#dlg').open) $('#dlg').close();
  redraw(); const pe = $('#page'); pe.classList.remove('enter'); void pe.offsetWidth; pe.classList.add('enter'); setTimeout(() => pe.classList.remove('enter'), 700); pe.scrollTop = 0; scrollTo(0, 0);
  const n = Date.now(); tour = [...tour.filter(x => n - x[1] < 20000 && x[0] !== p), [p, n]]; if (tour.length === NAV.length) G.secret(7);
}
const ask = (title, html, yes, f, bad) => (G.S.set.confirm || bad ? dialog(title, html, [['Abbrechen', null], [yes, f, bad ? 'bad' : 'hot']]) : f());

const reset = (kind, f, text) => { SFX.play('reset'); FX.sequence(kind, universe(G.S.u).pal, () => { f(); G.recalc(); draw(); }, text); };

// ───────── Aktionen (data-a="name|arg|arg")
let titleHits = 0, luck = 0; // luck: Vervielfacher der letzten Glückswiedergeburt
const A = {
  go, grp: g => { const list = GROUPS.find(x => x[0] === g)[3]; go(lastTab[g] || list[0]); },
  title: () => { if (++titleHits === 13) G.secret(1); }, amt: v => { G.S.set.amt = isNaN(v) ? v : +v; redraw(); },
  open: d => { ui.dept = +d; go('prod'); }, buy: (d, i) => G.buyProd(+d, +i, G.S.set.amt), allprod: d => { let n = 0; for (let i = DEPTS[d - 1].prods.length - 1; i >= 0; i--) n += G.buyProd(+d, i, 'max', .3); for (let i = DEPTS[d - 1].prods.length - 1; i >= 0; i--) n += G.buyProd(+d, i, 'max', .9); toast(n ? fmtInt(n) + ' Anlagen gebaut' : 'Dafür reichen die Mittel noch nicht'); },
  mgr: d => G.hireMgr(+d), spec: d => G.cycleMgr(+d), du: (d, i) => G.buyDu(+d, +i), evo: (d, p) => { const r = G.evolve(+d, +p); if (r) C.burst(); return r; },
  dinfo: d => { const x = DEPTS[d - 1]; G.S.unl[d] ? A.open(d) : dialog(x.name, `<p>${x.text}</p><h3>Freischaltung</h3><ul class="need">${x.need.map(c => `<li class="${G.condOk(c) ? 'ok' : ''}"><span>${esc(G.condText(c))}</span></li>`).join('')}</ul>`); },
  hq: k => { ui.hq = k; }, sk: (k, i) => { ui.sks = [+k, +i, G.S.sk.s]; const t = G.skTop(), r = G.buySk(+k, +i); if (r && G.skTop() > t) { ui.skv = null; toast(`Bahn ${G.skTop() + 1} geöffnet`, 'gold'); C.burst(24); SFX.play('mile'); } return r; },
  skall: () => { const n = G.runSk(); ui.skv = null; toast(n ? fmtInt(n) + ' Stufen gekauft' : 'Dafür reicht die Urenergie noch nicht'); return n; }, skv: v => { ui.skv = skHiNow() + +v; if (ui.skv >= G.skTop()) ui.skv = null; },
  gild: id => { const r = G.gild(id); if (r) { C.burst(60); toast('Vergoldet: Das Feld wirkt jetzt doppelt', 'gold'); } return r; }, tg: k => { G.S.tg[k] ^= 1; }, mem: id => G.setMem(id),
  fav: i => dialog(DEPTS[0].prods[i] + ' als Lieblingsanlage?', '<p>Sie produziert ab jetzt zehnfach. Du kannst nur dieses eine Mal wählen, auch nach Prestige und Aufstieg bleibt es dabei.</p>', [['Abbrechen', null], ['Für immer wählen', () => { G.setFav(+i); G.recalc(); redraw(); C.burst(80); }, 'hot']]),
  respec: () => ask('Baum zurücksetzen?', `<p>Alle Felder gehen zurück, auch vergoldete. Du bekommst ${fmtInt(G.S.rtp)} ausgegebene Wiedergeburten zurück.</p>`, 'Zurücksetzen', () => { G.respec(); redraw(); }, true),
  losave: i => { G.saveLo(+i); redraw(); toast(`Aufteilung auf Platz ${+i + 1} gespeichert`); }, loload: i => { const ok = G.loadLo(+i); redraw(); toast(ok ? 'Aufteilung geladen' : 'Geladen, so weit deine Wiedergeburten reichen'); },
  mc: id => G.buyMachine(+id, G.S.set.amt === 'max' ? 'max' : 1), fuse: id => { const n = G.fuse(+id); if (n) C.burst(20); return n; }, fuseall: () => { let n = 0; for (const m of MACHINES) n += G.fuse(m.id); toast(n ? n + ' Fusionen abgeschlossen' : 'Du brauchst drei gleiche Maschinen'); },
  pick: id => { id = +id; ui.combo = ui.combo.includes(id) ? ui.combo.filter(x => x !== id) : [...ui.combo, id].slice(-2); }, combine: () => { const r = G.combine(...ui.combo); ui.combo = []; toast(r.msg, r.ok ? 'gold' : ''); if (r.ok) C.burst(120); },
  chain: id => { G.S.chn[id].on ^= 1; }, autou: id => { const r = G.unlockAuto(id); if (r) toast(G.AUTO[id].name + ' freigeschaltet'); return r; }, autot: id => { G.S.auto[id].on ^= 1; },
  rs: id => G.buyRs(id), draw: (c, k) => { const r = G.draw(+c, k === 'max' ? k : +k); if (r) { r.at = Date.now(); ui.pull = r; const f = r.list[0], b = f && RELICS[f.id]; if (b && (b.r >= 6 || b.r >= 4 && f.neu)) { FX.relicCard(b); C.burst(60); } return r.k; } }, odds: c => dialog('Ziehungschancen', oddsHtml(+c)), rar: r => { ui.rar = +r; }, relic: id => dialog(G.relCount(id) ? RELICS[id].name : 'Unentdecktes Relikt', relicInfo(RELICS[id])),
  gt: k => { ui.gt = k; },
  rebirth: () => G.rbGain() && ask('Wiedergeburt vollziehen?', `<p>Du erhältst ${fmtInt(G.rbGain())} Wiedergeburten. Energie, Ressourcen, Anlagen und der Urenergie-Skilltree beginnen von vorn.</p>`, 'Wiedergeburt', () => reset('rebirth', () => G.rebirth(), () => [luck ? (luck === 10 ? 'Zehnfaches Glück!' : 'Doppeltes Glück!') : G.S.golden ? 'Goldener Durchlauf' : 'Wiedergeburt', `${fmtInt(G.S.rb)} Wiedergeburten, Urenergie ${fmtX(G.rebirthLog(G.S.rb))}`])),
  prestige: () => G.canPrestige() && ask('Prestige vollziehen?', `<p>Alles wird zurückgesetzt, auch Wiedergeburten und ihr Baum. Relikte, Erfolge und deine Prestige-Liste bleiben.</p><p>Neu dazu kommt Zeile ${G.S.pr + 1}, „${G.prestigeRow(G.S.pr + 1).name}“: ${describe(G.prestigeRow(G.S.pr + 1).fx, false)}.</p>`, 'Prestige', () => reset('prestige', () => G.prestige(), () => [`Prestige ${G.S.pr}`, `${G.prestigeRow(G.S.pr).name}, Urenergie ${fmtX(G.prestigeLog(G.S.pr))}`])),
  ascend: () => G.canAscend() && ask('Aufsteigen?', `<p>Der gesamte Fortschritt dieses Durchlaufs, alle Prestiges und ihre Belohnungen werden zurückgesetzt. Du erhältst ${G.apGain()} Aufstiegssterne.</p>`, 'Aufsteigen', () => reset('ascend', () => G.ascend(), () => [G.ascIn() ? `Aufstieg ${G.S.asc}` : universe(G.S.u).name, G.ascIn() ? 'Die Basisproduktion steigt um das Millionenfache' : `Universum ${G.S.u} beginnt`])),
  node: (k, id) => { ui.node[k] = id; }, nbuy: (k, id) => { const r = G.buyNode(k, id); if (r) C.burst(20); return r; }, uni: u => { if (+u <= G.S.u) ui.uni = +u; }, um: (u, i) => G.buyUm(+u, +i, G.S.set.amt), tech: (u, i) => G.buyTech(+u, +i),
  ch: (u, i) => ask('Herausforderung beginnen?', `<p>${universe(+u).challenges[i][1]}. Dein aktueller Durchlauf beginnt von vorn, ohne Belohnung.</p>`, 'Beginnen', () => { SV.backup('Vor Herausforderung'); G.startCh(+u, +i); redraw(); }), chstop: () => ask('Herausforderung abbrechen?', '<p>Dein Durchlauf beginnt danach von vorn.</p>', 'Abbrechen und neu beginnen', () => { G.stopCh(); redraw(); }),
  mech: v => G.mechAct(+v), ab: id => G.useAbility(+id),
  set: (k, v) => { G.S.set[k] = isNaN(v) ? v : +v; applySettings(); vTop.key = vCore.key = null; redraw(); },
  save: () => { toast(SV.save() ? 'Gespeichert' : 'Speichern fehlgeschlagen, bitte exportieren'); SV.cloudSave(); }, bak: () => { toast(SV.backup('Von Hand') ? 'Backup angelegt' : 'Backup fehlgeschlagen'); },
  export: () => { const x = SV.exportText(); dialog('Spielstand exportieren', `<p>Kopiere den Text und bewahre ihn sicher auf. Damit kannst du auf jedem Gerät weiterspielen.</p><textarea readonly rows="6">${x}</textarea>`, [['Schließen', null], ['Kopieren', d => { navigator.clipboard?.writeText(x).then(() => toast('Kopiert'), () => { d.querySelector('textarea').select(); toast('Bitte von Hand kopieren'); }); return false; }, 'hot']]); },
  import: () => dialog('Spielstand importieren', '<p>Füge einen exportierten Text ein. Dein aktueller Stand wird vorher als Backup gesichert.</p><textarea rows="6" aria-label="Exportierter Text"></textarea>', [['Abbrechen', null], ['Importieren', d => { const o = SV.readText(d.querySelector('textarea').value); if (!o) { toast('Dieser Text ist kein gültiger Spielstand', 'bad'); return false; } adopt(o, 'Vor Import'); }, 'hot']]),
  restore: id => ask('Backup laden?', '<p>Dein aktueller Stand wird vorher gesichert.</p>', 'Laden', () => { SV.restore(id) ? (refresh(), toast('Backup geladen')) : toast('Dieses Backup ist beschädigt', 'bad'); }),
  cup: async () => toast(await SV.cloudSave() ? 'In der Cloud gesichert' : 'Cloud nicht erreichbar'), cdown: async () => { const o = await SV.cloudLoad(); o ? ask('Cloud-Stand laden?', `<p>Stand vom ${new Date(o.at).toLocaleString('de-DE')} mit ${time(o.play)} Spielzeit. Dein lokaler Stand wird vorher gesichert.</p>`, 'Laden', () => adopt(o, 'Vor Cloud-Laden'), true) : toast('Kein Cloud-Stand gefunden'); },
  wipe: () => ask('Spielstand wirklich löschen?', '<p>Du beginnst ganz von vorn. Ein Backup bleibt unter Einstellungen erhalten.</p>', 'Löschen', () => { SV.backup('Vor dem Löschen'); G.setState(G.fresh()); SV.save(); refresh(); go('home'); }, true),
};
const gift = r => { for (const f of (r?.list || []).slice(0, 3)) FX.relicCard(RELICS[f.id]); if (r) SFX.play('relic', 4); };
function adopt(o, label) { SV.adopt(o, label); refresh(); toast('Spielstand geladen'); }
function refresh() { palU = 0; ui.uni = 0; ui.dept = 1; ui.pull = null; clearOrb(); applySettings(); vTop.key = vCore.key = null; ui.sks = ui.skv = null; last = Date.now(); redraw(); }
const FEEL = new Set(['buy', 'sk', 'skall', 'gild', 'du', 'mgr', 'rs', 'mc', 'um', 'tech', 'nbuy', 'autou', 'draw', 'evo', 'claim', 'fuse', 'chain']); // Käufe mit sichtbarer Rückmeldung
function act(str, el) {
  const [n, ...a] = str.split('|'), feel = FEEL.has(n) && el?.isConnected, box = feel && el.getBoundingClientRect(), v = A[n]?.(...a); G.recalc(); draw();
  if (!feel || v === false || v === 0) return;
  if (n !== 'draw') SFX.play('buy'); else SFX.play('relic', ui.pull?.list[0] ? RELICS[ui.pull.list[0].id].r : 0);
  FX.buyFx(box, typeof v === 'number' ? '+' + fmtInt(v) : ''); C.attract(box.left + box.width / 2, box.top + box.height / 2, 5);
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
  if (x.id === 'st') { ui.st = x.value; x.blur(); redraw(); }
  if (x.id === 'custom') { const n = Math.floor(Number(x.value.replace(/\D/g, ''))); G.S.set.custom = Math.min(1e9, Math.max(1, n || 1)); if (n === 1234) G.secret(6); x.value = G.S.set.custom; }
});
document.addEventListener('input', e => { if (e.target.id === 'mech') G.mechAct(0, +e.target.value); });

// ───────── Kern: Pointer-Ereignisse, damit mehrere Finger zählen
const core = $('#corebtn');
function tap(x, y, k = 1) { if (!ready) return; const r = G.click(0, k); C.hit(x, y, G.S.set.float && !r.v.zero ? (r.chain > 1 ? `Kette ${r.chain}  ` : '') + (r.two ? 'Doppelt ' : '') + '+' + fmt(r.v) : '', r.crit); SFX.play(r.crit ? 'crit' : 'tap', G.heat.v / 100); vTop.update(); }
const at = e => { const b = core.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
let press = 0, spot = [0, 0]; const release = () => { clearInterval(press); press = 0; };
core.addEventListener('pointerdown', e => { if (e.button) return; spot = at(e); tap(...spot); const h = G.g('holdc'); if (h && !press) press = setInterval(() => tap(...spot), 1000 / h); });
core.addEventListener('pointermove', e => { if (press) spot = at(e); }); for (const x of ['pointerup', 'pointercancel', 'blur']) addEventListener(x, release);
const core2 = document.createElement('button'); core2.id = 'core2'; core2.hidden = true; core2.setAttribute('aria-label', 'Zweiter Kern, zählt dreifach'); core2.innerHTML = '<i></i>'; $('#core').append(core2);
core2.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); tap(...at(e), 3); core2.firstChild.animate([{ transform: 'scale(.82)' }, { transform: 'scale(1)' }], 180); });
core2.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); tap(undefined, undefined, 3); } });
core.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); tap(); } });

const seenUnl = new Set(); // große Karte nur beim ersten Mal je Sitzung
// ───────── Meldungen aus der Spiellogik
G.on((type, d) => {
  switch (type) {
    case 'unlock': if (ready) { G.S.prT > 5 && G.S.ct.pr === 0 || !seenUnl.has(d.id) ? FX.unlockCard(d) : toast('Offen: ' + d.name); seenUnl.add(d.id); C.burst(50); SFX.play('open'); } break;
    case 'ach': toast('Erfolg: ' + d.name); break;
    case 'link': toast(`Geheime Verbindung: ${d.name}, ${describe(d.fx, false)}`, 'gold'); C.burst(80); break;
    case 'lane': toast(`Ast vollendet: ${d.name}, ${describe(d.fx, false)}`, 'gold'); C.burst(200); break;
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
let last = Date.now(), uiT = 0, saveT = 0, bakT = 0, cloudT = 0, idle = 0;
function away(sec) {
  const r = G.offline(sec); if (sec < 60) return;
  if (r.aon) { dialog('Willkommen zurück', `<p>Du warst ${time(sec)} weg. „Alles oder nichts“ ist eingeschaltet, deshalb gab es keinen Offline-Ertrag. Du kannst es unter Neustart, Wiedergeburt ausschalten.</p>`, [['Weiter', null, 'hot']]); return; }
  dialog('Willkommen zurück', `<p>Du warst ${time(sec)} weg.${r.used < sec - 1 ? ` Gewertet werden ${time(r.used)}, mehr Offline-Dauer gibt es durch Upgrades und Forschung.` : ''}</p>${r.gains.length ? `<dl>${r.gains.map(([d, v]) => `<dt>${d.res}</dt><dd>+${fmt(v)}</dd>`).join('')}</dl>` : '<p>Keine Abteilung hat einen Manager, deshalb hat die Produktion pausiert. Stelle unter Produktion Manager ein.</p>'}${r.gains.length && r.paused.length ? `<p class="sub">Pausiert ohne Manager: ${r.paused.map(d => d.name).join(', ')}</p>` : ''}`, [['Weiter', null, 'hot']]);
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
  orbs(dt); ring();
  const nd = $('#needle'); if (nd) nd.style.left = G.resoPos() * 100 + '%';
  if ((uiT += dt) >= .2) { uiT = 0; draw(); } else vTop.update();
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
  if (!r.found) dialog('Elemental Universe', '<p>Am Anfang ist nur ein Funke. Klicke ihn schnell an, bis der Ring voll ist: Dann beginnt die Ekstase. Fange die Kernfunken, die um ihn erscheinen.</p><p>Stelle früh einen Manager ein: Nur automatisierte Bereiche arbeiten weiter, wenn du das Spiel schließt.</p>', [['Funken entzünden', null, 'hot']]);
  SV.guardTabs(() => dialog('In einem anderen Tab geöffnet', '<p>Damit kein Fortschritt verloren geht, läuft das Spiel nur im zuletzt geöffneten Tab.</p>', [['Hier weiterspielen', () => location.reload(), 'hot']]));
  setInterval(loop, 100);
  SV.save();
  SV.initCloud(o => dialog('Weiterer Fortschritt in der Cloud', `<p>In deinem Konto liegt ein Stand vom ${new Date(o.at).toLocaleString('de-DE')} mit ${time(o.play)} Spielzeit. Hier sind es ${time(G.S.t)}.</p>`, [['Lokalen Stand behalten', () => { SV.cloudDecided(); }], ['Cloud-Stand laden', () => { SV.cloudDecided(); adopt(o, 'Vor Cloud-Laden'); }, 'hot']]));
  self.claude?.hot?.snapshot?.(() => { SV.save(); return {}; });
}
start();
if (/[?&]dev\b/.test(location.search)) self.EU = { G, SV, C, go, draw }; // nur zum Testen: index.html?dev
