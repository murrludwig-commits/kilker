// Start, Spielschleife, Eingaben
import { fmt, fmtX, fmtCfg, fmtInt, time } from './num.js';
import * as G from './engine.js';
import * as SV from './save.js';
import * as C from './ui/cosmos.js';
import * as FX from './ui/fx.js';
import * as SFX from './ui/sfx.js';
import { ui, PAGES, NAV, GROUPS, groupOf, pageOpen, subnav, subKey, top, topKey, nav, coreInfo, coreKey, lawChoice, relicInfo, oddsHtml } from './ui/pages.js';
import { $, View, toast, dialog, esc } from './ui/core.js';
import { DEPTS } from './data/departments.js';
import { LAWS, MACHINES, CHAINS, UPGRADES } from './data/upgrades.js';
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
  const n = Date.now(); tour = [...tour.filter(x => n - x[1] < 20000 && x[0] !== p), [p, n]]; if (tour.length >= 10 && NAV.every(([id]) => !pageOpen(id) || tour.some(x => x[0] === id))) G.secret(7);
}
const ask = (title, html, yes, f, bad) => (G.S.set.confirm || bad ? dialog(title, html, [['Abbrechen', null], [yes, f, bad ? 'bad' : 'hot']]) : f());

let wantLaw = false;
const showLaws = () => { if (G.S.offer.length) dialog('Ein neues Naturgesetz', lawChoice(), [['Später', null]]); };
const reset = (kind, f, text) => { SFX.play('reset'); FX.sequence(kind, universe(G.S.u).pal, () => { f(); G.recalc(); draw(); wantLaw = true; }, text); };

// ───────── Aktionen (data-a="name|arg|arg")
let titleHits = 0;
const A = {
  go, grp: g => { const list = GROUPS.find(x => x[0] === g)[3]; go(lastTab[g] && pageOpen(lastTab[g]) ? lastTab[g] : list.find(pageOpen)); },
  title: () => { if (++titleHits === 13) G.secret(1); }, amt: v => { G.S.set.amt = isNaN(v) ? v : +v; redraw(); },
  open: d => { ui.dept = +d; go('prod'); }, buy: (d, i) => G.buyProd(+d, +i, G.S.set.amt), allprod: d => { let n = 0; for (let i = 4; i >= 0; i--) n += G.buyProd(+d, i, 'max', .3); for (let i = 4; i >= 0; i--) n += G.buyProd(+d, i, 'max', .9); toast(n ? fmtInt(n) + ' Anlagen gebaut' : 'Dafür reichen die Mittel noch nicht'); },
  mgr: d => G.hireMgr(+d), spec: d => G.cycleMgr(+d), du: (d, i) => G.buyDu(+d, +i), evo: (d, p) => { const r = G.evolve(+d, +p); if (r) C.burst(); return r; },
  dinfo: d => { const x = DEPTS[d - 1]; G.S.unl[d] ? A.open(d) : dialog(x.name, `<p>${x.text}</p><h3>Freischaltung</h3><ul class="need">${x.need.map(c => `<li class="${G.condOk(c) ? 'ok' : ''}"><span>${esc(G.condText(c))}</span></li>`).join('')}</ul>`); },
  cat: c => { ui.cat = c; redraw(); }, up: id => G.buyUp(id, G.S.set.amt), allup: () => { let n = 0; for (const u of UPGRADES) if (G.upVisible(u)) n += G.buyUp(u.id, 'max', .5); for (const u of UPGRADES) if (G.upVisible(u)) n += G.buyUp(u.id, 'max'); toast(n ? fmtInt(n) + ' Stufen gekauft' : 'Dafür reichen die Mittel noch nicht'); },
  mc: id => G.buyMachine(+id, G.S.set.amt === 'max' ? 'max' : 1), fuse: id => { const n = G.fuse(+id); if (n) C.burst(20); return n; }, fuseall: () => { let n = 0; for (const m of MACHINES) n += G.fuse(m.id); toast(n ? n + ' Fusionen abgeschlossen' : 'Du brauchst drei gleiche Maschinen'); },
  pick: id => { id = +id; ui.combo = ui.combo.includes(id) ? ui.combo.filter(x => x !== id) : [...ui.combo, id].slice(-2); }, combine: () => { const r = G.combine(...ui.combo); ui.combo = []; toast(r.msg, r.ok ? 'gold' : ''); if (r.ok) C.burst(120); },
  chain: id => { G.S.chn[id].on ^= 1; }, autou: id => { const r = G.unlockAuto(id); if (r) toast(G.AUTO[id].name + ' freigeschaltet'); return r; }, autot: id => { G.S.auto[id].on ^= 1; },
  rs: id => G.buyRs(id), draw: (c, k) => { const r = G.draw(+c, k === 'max' ? k : +k); if (r) { r.at = Date.now(); ui.pull = r; const f = r.list[0], b = f && RELICS[f.id]; if (b && (b.r >= 6 || b.r >= 4 && f.neu)) { FX.relicCard(b); C.burst(60); } return r.k; } }, odds: c => dialog('Ziehungschancen', oddsHtml(+c)), rar: r => { ui.rar = +r; }, relic: id => dialog(G.relCount(id) ? RELICS[id].name : 'Unentdecktes Relikt', relicInfo(RELICS[id])),
  gt: k => { ui.gt = k; },
  rebirth: () => G.rbGain() && ask('Wiedergeburt vollziehen?', `<p>Du erhältst ${fmtInt(G.rbGain())} Wiedergeburten. Energie, Ressourcen, Anlagen und Upgrades beginnen von vorn.</p>`, 'Wiedergeburt', () => reset('rebirth', () => G.rebirth(), () => ['Wiedergeburt', `${fmtInt(G.S.rb)} Leben, Urenergie ${fmtX(G.rebirthLog(G.S.rb))}`])),
  prestige: () => G.canPrestige() && ask('Prestige vollziehen?', `<p>Alles wird zurückgesetzt, auch Wiedergeburten und ihr Baum. Relikte, Erfolge und der Prestigebaum bleiben. Du erhältst ${fmt(G.ppGain())} Prestigepunkte.</p>`, 'Prestige', () => reset('prestige', () => G.prestige(), () => [`Prestige ${G.S.pr}`, `Urenergie ${fmtX(G.prestigeLog(G.S.pr))}`])),
  ascend: () => G.canAscend() && ask('Aufsteigen?', `<p>Der gesamte Fortschritt dieses Durchlaufs, alle Prestiges und der Prestigebaum werden zurückgesetzt. Du erhältst ${G.apGain()} Aufstiegssterne.</p>`, 'Aufsteigen', () => reset('ascend', () => G.ascend(), () => [G.ascIn() ? `Aufstieg ${G.S.asc}` : universe(G.S.u).name, G.ascIn() ? 'Die Basisproduktion steigt um das Millionenfache' : `Universum ${G.S.u} beginnt`])),
  node: (k, id) => { ui.node[k] = id; }, nbuy: (k, id) => { const r = G.buyNode(k, id); if (r) C.burst(20); return r; }, uni: u => { if (+u <= G.S.u) ui.uni = +u; }, um: (u, i) => G.buyUm(+u, +i, G.S.set.amt), tech: (u, i) => G.buyTech(+u, +i),
  ch: (u, i) => ask('Herausforderung beginnen?', `<p>${universe(+u).challenges[i][1]}. Dein aktueller Durchlauf beginnt von vorn, ohne Belohnung.</p>`, 'Beginnen', () => { SV.backup('Vor Herausforderung'); G.startCh(+u, +i); redraw(); }), chstop: () => ask('Herausforderung abbrechen?', '<p>Dein Durchlauf beginnt danach von vorn.</p>', 'Abbrechen und neu beginnen', () => { G.stopCh(); redraw(); }),
  laws: showLaws, lawre: () => { if (G.rerollLaws()) { SFX.play('miss'); showLaws(); } }, law: id => { if (G.pickLaw(+id)) { $('#dlg').close(); toast(`${LAWS[id].name}: ${LAWS[id].text}`, 'gold'); C.burst(90); SFX.play('law'); } },
  quest: () => { const s = G.step(); if (!s) return; if (!s.done) return go(s.page); const r = G.claimStep(); SFX.play('goal'); C.burst(50); toast('Ziel erreicht: ' + s.text, 'gold'); gift(r?.gift); },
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
function refresh() { palU = 0; ui.uni = 0; ui.dept = 1; ui.pull = null; wantLaw = G.S.offer.length > 0; clearOrb(); applySettings(); vTop.key = vCore.key = null; last = Date.now(); redraw(); }
const FEEL = new Set(['buy', 'up', 'du', 'mgr', 'rs', 'mc', 'um', 'tech', 'nbuy', 'autou', 'draw', 'evo', 'claim', 'fuse', 'chain']); // Käufe mit sichtbarer Rückmeldung
function act(str, el) {
  const [n, ...a] = str.split('|'), feel = FEEL.has(n) && el?.isConnected, box = feel && el.getBoundingClientRect(), o = n === 'buy' ? G.msCount(G.S.own[+a[0]][+a[1]]) : 0, v = A[n]?.(...a); G.recalc(); draw();
  if (!feel || v === false || v === 0) return;
  if (n !== 'draw') SFX.play('buy'); else SFX.play('relic', ui.pull?.list[0] ? RELICS[ui.pull.list[0].id].r : 0);
  FX.buyFx(box, typeof v === 'number' ? '+' + fmtInt(v) : ''); C.attract(box.left + box.width / 2, box.top + box.height / 2, 5);
  if (n === 'buy' && G.msCount(G.S.own[+a[0]][+a[1]]) > o) { const row = document.querySelector(`[data-a="${str}"]`)?.closest('.prod'); row?.animate?.([{ filter: 'brightness(2.4)' }, { filter: 'none' }], 700); C.burst(24); SFX.play('mile'); }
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
function tap(x, y) { if (!ready) return; const r = G.click(); C.hit(x, y, G.S.set.float && !r.v.zero ? '+' + fmt(r.v) : '', r.crit); SFX.play(r.crit ? 'crit' : 'tap', G.heat.v / 100); vTop.update(); }
core.addEventListener('pointerdown', e => { if (e.button) return; const b = core.getBoundingClientRect(); tap(e.clientX - b.left, e.clientY - b.top); });
core.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); tap(); } });

const seenUnl = new Set(); // große Karte nur beim ersten Mal je Sitzung
// ───────── Meldungen aus der Spiellogik
G.on((type, d) => {
  switch (type) {
    case 'unlock': if (ready) { G.S.prT > 5 && G.S.ct.pr === 0 || !seenUnl.has(d.id) ? FX.unlockCard(d) : toast('Offen: ' + d.name); seenUnl.add(d.id); C.burst(50); SFX.play('open'); } break;
    case 'ach': toast('Erfolg: ' + d.name); break;
    case 'combo': toast(`Kombination entdeckt: ${d.name}, ${describe(d.fx, false)}`, 'gold'); break;
    case 'secret': toast('Geheimnis entdeckt: ' + SECRETS[d].name, 'gold'); C.burst(120); break;
    case 'eks': toast(`Ekstase! ${d} Sekunden vierfache Produktion`, 'gold'); C.burst(200); SFX.play('eks'); break;
    case 'relic': FX.relicCard(d); break;
    case 'challenge': toast('Herausforderung bestanden: ' + universe(d.u).challenges[d.i][0], 'gold'); C.burst(120); break;
    case 'melt': toast('Kernschmelze! Produktion für 60 Sekunden gedrosselt', 'bad'); break;
    case 'toast': toast(d); break;
    case 'fx': if (d === 'burst') C.burst(30); break;
    case 'comet': showComet(d); break;
    case 'before': SV.backup(d === 'prestige' ? 'Vor Prestige' : 'Vor Aufstieg'); break;
    case 'rebirth': C.burst(90); break;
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
  if (orbEl) { if ((orbEl.left -= dt) <= 0) { clearOrb(); if (G.heat.streak > 1) { SFX.play('miss'); toast(`Serie von ${G.heat.streak} beendet`); } G.missOrb(); } return; }
  if (!core.offsetParent || $('#dlg').open || FX.playing() || (orbWait -= dt) > 0) return;
  orbWait = (6 + Math.random() * 7) / (1 + G.g('orb'));
  const b = document.createElement('button'), a = Math.random() * 6.283, r = Math.min(core.offsetWidth, core.offsetHeight) * .4; b.className = 'orb'; b.setAttribute('aria-label', 'Kernfunken fangen'); b.innerHTML = '<i></i>';
  b.style.left = core.offsetLeft + core.offsetWidth / 2 + Math.cos(a) * r + 'px'; b.style.top = core.offsetTop + core.offsetHeight / 2 + Math.sin(a) * r + 'px';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); take(); }); b.onclick = take; orbEl = b; b.left = 5; $('#core').append(b);
  if (!orbSeen && !G.S.ct.orb) { orbSeen = true; toast('Ein Kernfunke! Tippe ihn an, bevor er verglüht', 'gold'); }
}
function take() {
  if (!orbEl) return; const box = orbEl.getBoundingClientRect(); clearOrb(); const r = G.catchOrb();
  FX.buyFx(box, `+${fmt(r.v)}`); C.attract(box.left + 32, box.top + 32, 10); SFX.play('orb', r.streak);
  if (r.streak > 1) toast(`Serie ${r.streak}${r.jackpot ? ': ein Relikt als Bonus' : r.streak < 10 ? `, bei 10 gibt es ein Relikt` : ''}`, r.jackpot ? 'gold' : ''); gift(r.jackpot);
}
let ringV = -1;
function ring() { // füllt sich mit der Kombo, läuft in der Ekstase ab
  const e = G.S.buffs.find(b => b.name === 'Ekstase'), v = Math.round(e ? (e.end - G.S.t) / e.dur * 200 : G.heat.v * 2); if (v !== ringV) { ringV = v; core.style.setProperty('--v', v / 200); }
  document.body.classList.toggle('eks', !!e);
}

// ───────── Spielschleife
let last = Date.now(), uiT = 0, saveT = 0, bakT = 0, cloudT = 0, idle = 0;
function away(sec) {
  const r = G.offline(sec); if (sec < 60) return;
  dialog('Willkommen zurück', `<p>Du warst ${time(sec)} weg.${r.used < sec - 1 ? ` Gewertet werden ${time(r.used)}, mehr Offline-Dauer gibt es durch Upgrades und Forschung.` : ''}</p>${r.gains.length ? `<dl>${r.gains.map(([d, v]) => `<dt>${d.res}</dt><dd>+${fmt(v)}</dd>`).join('')}</dl>` : '<p>Keine Abteilung hat einen Manager, deshalb hat die Produktion pausiert. Stelle unter Produktion Manager ein.</p>'}${r.rb ? `<p>Seelenstrom: +${fmtInt(r.rb)} Wiedergeburten</p>` : ''}${r.gains.length && r.paused.length ? `<p class="sub">Pausiert ohne Manager: ${r.paused.map(d => d.name).join(', ')}</p>` : ''}`, [['Weiter', null, 'hot']]);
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
  orbs(dt); ring(); if (wantLaw && !FX.playing() && !$('#dlg').open) { wantLaw = false; showLaws(); }
  const nd = $('#needle'); if (nd) nd.style.left = G.resoPos() * 100 + '%';
  if ((uiT += dt) >= .2) { uiT = 0; draw(); } else vTop.update();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { SV.save(); SV.cloudSave(); } else loop(); });
addEventListener('pagehide', () => SV.save());

async function start() {
  C.init($('#bg'), $('#corecv'));
  const r = await SV.load(); applySettings();
  const gap = r.found ? (Date.now() - G.S.last) / 1000 : 0;
  last = Date.now(); G.recalc(); applyUniverse(); draw(); ready = true; wantLaw = G.S.offer.length > 0;
  if (gap > 10) away(gap);
  if (r.damaged) toast(r.found ? 'Ein beschädigter Stand wurde durch eine Sicherung ersetzt' : 'Der Spielstand war beschädigt und keine Sicherung lesbar', 'bad');
  if (!r.found) dialog('Elemental Universe', '<p>Am Anfang ist nur ein Funke. Klicke ihn schnell an, bis der Ring voll ist: Dann beginnt die Ekstase. Fange die Kernfunken, die um ihn erscheinen.</p><p>Die Chronik unter dem Kern zeigt dir immer das nächste Ziel.</p><p>Stelle früh einen Manager ein: Nur automatisierte Bereiche arbeiten weiter, wenn du das Spiel schließt.</p>', [['Funken entzünden', null, 'hot']]);
  SV.guardTabs(() => dialog('In einem anderen Tab geöffnet', '<p>Damit kein Fortschritt verloren geht, läuft das Spiel nur im zuletzt geöffneten Tab.</p>', [['Hier weiterspielen', () => location.reload(), 'hot']]));
  setInterval(loop, 100);
  SV.save();
  SV.initCloud(o => dialog('Weiterer Fortschritt in der Cloud', `<p>In deinem Konto liegt ein Stand vom ${new Date(o.at).toLocaleString('de-DE')} mit ${time(o.play)} Spielzeit. Hier sind es ${time(G.S.t)}.</p>`, [['Lokalen Stand behalten', () => { SV.cloudDecided(); }], ['Cloud-Stand laden', () => { SV.cloudDecided(); adopt(o, 'Vor Cloud-Laden'); }, 'hot']]));
  self.claude?.hot?.snapshot?.(() => { SV.save(); return {}; });
}
start();
if (/[?&]dev\b/.test(location.search)) self.EU = { G, SV, C, go, draw }; // nur zum Testen: index.html?dev
