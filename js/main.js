// Steuerung: Eingaben, Drohne, Zeitablauf, Speichern, Menüs.
(() => {
const { NX } = globalThis, { RES, BLD, TECH, TOOLS, fmt, esc, time } = NX, $ = id => document.getElementById(id);
let G = null, V = null, slot = null, speed = 1, acc = 0, last = 0, saveT = 0, uiT = 0, down = false, lastHtml = '', hits = [];
const U = { panel: null, bcat: 'sammeln', wtab: 'res', q: '', sel: null, res: null, sys: null, ovl: null, snd: false, free: false, map: { x: 0, y: 0, s: .3 } };
const pl = { x: 0, y: 0, vx: 0, tgt: null, job: null, beam: null, a: 0 };
const D = { place: null, move: null };

// ───── Speicher
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del: k => { try { localStorage.removeItem(k); } catch { /* kein Speicher */ } } };
NX.storeOk = ls.set('nexus.probe', '1');
const slots = () => { try { return JSON.parse(ls.get('nexus.slots')) || []; } catch { return []; } };
const save = (say) => {
  if (!G) return; G.s.pl.x = pl.x; G.s.pl.y = pl.y; G.s.bcat = U.bcat; const ok = ls.set('nexus.save.' + slot, NX.serialize(G)); NX.storeOk = ok; saveT = 0;
  if (ok) ls.set('nexus.slots', JSON.stringify([{ id: slot, name: G.s.name, saved: Date.now(), played: G.s.played, n: G.s.b.length }, ...slots().filter(s => s.id !== slot)])); if (say || !ok) toast(ok ? 'Spielstand gespeichert' : 'Speichern nicht möglich. Sichere den Stand unter System als Text.', ok ? '' : 'err');
};
const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1e4);

// ───── Meldungen & Ton
const toast = (t, c = '') => { const d = document.createElement('div'); d.className = c; d.textContent = t; $('toasts').prepend(d); while ($('toasts').children.length > (innerWidth < 700 ? 2 : 4)) $('toasts').lastChild.remove(); setTimeout(() => d.remove(), 3000 + t.length * 35); };
let ac; const beep = (f, d = .08, v = .04) => { if (!U.snd) return; try { ac ??= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch { U.snd = false; } };
const dlg = (html, on) => { const d = $('dlg'); d.innerHTML = html; d.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k === undefined) return; if (!b.dataset.keep) d.close(); on?.(b.dataset.k); /* erst schließen: die Aktion darf selbst einen Dialog öffnen */ }; d.showModal(); };
const ask = (t, p, yes, f) => dlg(`<h2>${t}</h2><p>${p}</p><div class="acts"><button class="bad" data-k="1">${yes}</button><button data-k="">Abbrechen</button></div>`, k => { if (k) f(); });

// ───── Menü
function menu() {
  G = null; $('hud').hidden = true; $('title').hidden = false; NX.poster($('poster')); const l = slots();
  $('tmenu').innerHTML = (l[0] ? `<button class="go" data-m="load" data-v="${esc(l[0].id)}">Weiterspielen<small>${esc(l[0].name)}, ${time(l[0].played)} Spielzeit</small></button><button data-m="new">Neue Welt beginnen</button>` : '<button class="go" data-m="new">Neue Welt beginnen</button>') + l.map(s => `<div class="slot"><button data-m="load" data-v="${esc(s.id)}">${esc(s.name)}<br><small>${new Date(s.saved).toLocaleString('de', { dateStyle: 'medium', timeStyle: 'short' })}, ${+s.n || 0} Gebäude</small></button><button data-m="del" data-v="${esc(s.id)}" aria-label="${esc(s.name)} löschen">✕</button></div>`).join('') + '<button data-m="imp">Spielstand aus Text laden</button>';
}
$('tmenu').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const { m, v } = b.dataset;
  if (m === 'load') { const j = ls.get('nexus.save.' + v); try { start(NX.Game.load(j), v); } catch (x) { toast('Spielstand konnte nicht geladen werden: ' + x.message, 'err'); } }
  if (m === 'del') ask('Spielstand löschen?', `„${esc(slots().find(s => s.id === v)?.name || '')}“ geht dabei verloren.`, 'Löschen', () => { ls.del('nexus.save.' + v); ls.set('nexus.slots', JSON.stringify(slots().filter(s => s.id !== v))); menu(); });
  if (m === 'new') dlg(`<h2>Neue Welt</h2><label for="nn">Name</label><input id="nn" maxlength="30" value="Welt ${slots().length + 1}"><label for="ns">Startwert</label><input id="ns" maxlength="20" value="${Math.floor(Math.random() * 1e6)}"><p><small>Gleicher Startwert ergibt dieselbe Welt.</small></p><div class="acts"><button class="go" data-k="1">Aufwachen</button><button data-k="">Abbrechen</button></div>`, k => { if (!k) return; const t = $('ns').value.trim(), seed = /^-?\d+$/.test(t) ? +t | 0 : [...t].reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0) | 0, 7); start(new NX.Game(NX.Game.fresh(seed, $('nn').value.trim() || 'Neue Welt')), newId(), true); });
  if (m === 'imp') dlg('<h2>Spielstand laden</h2><p>Füge den gesicherten Text ein oder wähle die Datei.</p><textarea id="it" aria-label="Spielstand-Text"></textarea><input type="file" id="if" aria-label="Datei wählen" accept=".json,.txt"><div class="acts"><button class="go" data-k="1">Laden</button><button data-k="">Abbrechen</button></div>', k => { if (!k) return; const go = t => { try { start(NX.Game.load(t.trim()), newId()); save(); } catch { toast('Dieser Text ist kein gültiger Spielstand.', 'err'); } }; const f = $('if').files[0]; f ? f.text().then(go) : go($('it').value); });
};
function start(game, id, fresh) {
  G = game; slot = id; G.vis = true; speed = 1; $('title').hidden = true; $('hud').hidden = false; $('dlg').close(); V ??= new NX.View($('world')); V.resize(); V.reset(); pl.x = G.s.pl.x; pl.y = G.s.pl.y; pl.tgt = pl.job = pl.beam = null; V.x = pl.x; V.y = pl.y; V.z = innerWidth < 700 ? 1 : 1.35; D.place = D.move = null; $('placer').hidden = true; U.sys = U.sel = null; if (G.s.bcat) U.bcat = G.s.bcat; close();
  const off = (Date.now() - G.s.saved) / 1000, r = !fresh && G.offline(off); if (r && r.sec > 60) { const l = Object.entries(r.got).sort((a, b) => b[1] - a[1]).slice(0, 8); dlg(`<h2>Während du weg warst</h2><p>Deine Welt hat ${time(r.sec)} weitergearbeitet und ${fmt(r.rp)} Forschungspunkte gewonnen.</p><div class="chips">${l.map(([k, n]) => `<span><img src="${NX.iconUrl(k)}" alt="">${fmt(n)} ${RES[k].name}</span>`).join('')}</div><div class="acts"><button class="go" data-k="1">Weiter</button></div>`); }
  if (fresh) dlg('<h2>Du bist wach</h2><p>Eine Drohne, eine zerstörte Welt, kein einziges Gebäude mehr. Alles, was du brauchst, liegt in deiner Nähe.</p><p>Tippe auf einen Baum, um Holz zu sammeln. Oben links steht immer dein nächstes Ziel.</p><div class="acts"><button class="go" data-k="1">Los</button></div>');
  G.events.length = 0; lastHtml = ''; hud(); save(); last = performance.now();
}

// ───── Bereiche
function open(p, wide) { U.panel = p; const q = NX.PANELS[p]; $('panel').hidden = false; $('panel').classList.toggle('wide', !!q.wide); $('ptitle').textContent = q.title; $('pfix').innerHTML = q.fix ? q.fix(U) : ''; $('pbody').scrollTop = 0; lastHtml = ''; cancel(); nav(); panel();
  if (p === 'kosmos') $('gal').onclick = e => { const r = e.target.getBoundingClientRect(), h = hits.map(([x, y, i]) => [Math.hypot(x - e.clientX + r.left, y - e.clientY + r.top), i]).sort((a, b) => a[0] - b[0])[0]; if (h && h[0] < 34) { U.sys = h[1]; panel(); } };
  if (p === 'karte') { U.map.x = pl.x; U.map.y = pl.y; mapUi(); } if (p === 'wissen') bindQ(); }
const bindQ = () => { if ($('q')) $('q').oninput = e => { U.q = e.target.value; panel(); }; };
function close() { U.panel = null; $('panel').hidden = true; if (V) V.sel = null; U.sel = null; nav(); }
function panel() { if (!U.panel || !G) return; const h = NX.PANELS[U.panel].dyn(G, U); if (h !== lastHtml) { lastHtml = h; $('pdyn').innerHTML = h; } if (U.panel === 'kosmos') hits = NX.drawGalaxy($('gal'), G, U.sys); if (U.panel === 'karte' && !U.map.drag) drawMap(); }
const nav = () => { const h = G && NX.NAV.map(([k, n, d]) => `<button data-a="open" data-v="${k}" class="${U.panel === k ? 'on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${n}${k === 'forschung' && !G.s.cur && Object.keys(TECH).some(t => G.techState(t) === 'open' && TECH[t].rp <= G.s.rp) ? '<i></i>' : ''}</button>`).join(''); if (h && h !== nav.h) { nav.h = h; const s = $('nav').scrollLeft; $('nav').innerHTML = h; $('nav').scrollLeft = s; } };
function drawMap() { const c = $('map'); if (!c) return; const w = Math.min(560, Math.round(c.clientWidth)), h = Math.round(w * Math.min(460, innerHeight * .42) / c.clientWidth); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.style.height = Math.min(460, innerHeight * .42) + 'px'; V.map(G, c, U.map.x, U.map.y, U.map.s, pl); }
function mapUi() { const c = $('map'); let p = null, mv = 0; c.onpointerdown = e => { p = [e.clientX, e.clientY]; mv = 0; U.map.drag = true; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (!p) return; const k = c.width / c.clientWidth * U.map.s, dx = e.clientX - p[0], dy = e.clientY - p[1]; mv += Math.abs(dx) + Math.abs(dy); U.map.x -= dx * k; U.map.y -= dy * k; p = [e.clientX, e.clientY]; drawMap(); }; c.onpointerup = e => { U.map.drag = false; if (p && mv < 8) { const r = c.getBoundingClientRect(), k = c.width / c.clientWidth * U.map.s; V.x = U.map.x + (e.clientX - r.left - r.width / 2) * k; V.y = U.map.y + (e.clientY - r.top - r.height / 2) * k; V.follow = false; close(); } p = null; }; c.onpointercancel = () => { p = null; U.map.drag = false; }; drawMap(); }
function hud() {
  if (!G) return; const s = G.s; nav();
  const keep = ['wood', 'stone', 'iron', 'copper', 'plank', 'steel', 'concrete', 'circuit', 'processor', 'titanium', 'food'].filter(r => s.seen[r]); let gen = 0, use = 0; for (const n of G.gnets) { gen += n.e.el.max || 0; use += n.e.el.use || 0; }
  const h = `<button class="st" data-a="open" data-v="forschung"><b>${fmt(s.rp)}</b><small>Forschung</small></button>${s.b.length ? `<button class="st" data-a="open" data-v="energie"><b class="${use > gen + .1 ? 'sbad' : ''}">${fmt(use)}/${fmt(gen)}</b><small>kW Strom</small></button>` : ''}${s.pop >= 1 ? `<button class="st" data-a="open" data-v="leben"><b>${fmt(Math.floor(s.pop))}</b><small>Einwohner</small></button>` : ''}` + keep.map(r => `<button data-a="res" data-v="${r}" title="${RES[r].name}" aria-label="${RES[r].name}"><img src="${NX.iconUrl(r)}" alt="">${fmt(G.total(r))}</button>`).join(''); if (h !== hud.h) { hud.h = h; const x = $('pins').scrollLeft; $('pins').innerHTML = h; $('pins').scrollLeft = x; }
  document.querySelectorAll('#clock button').forEach(b => b.classList.toggle('on', +b.dataset.v === speed));
  const m = NX.MISSIONS[s.mi], g = m ? (() => { const [a, b] = m[2](G); return `<b>${m[0]}</b><span>${m[1]}</span><div class="bar"><u style="width:${Math.min(100, a / b * 100)}%"></u></div>`; })() : s.contract ? `<b>Auftrag</b><span>${fmt(s.contract.q)} ${RES[s.contract.r].name} liefern</span>` : ''; if (g !== hud.g) { hud.g = g; $('goal').innerHTML = g; } $('goal').hidden = !g || !!U.panel || !!D.place;
  const pr = G.problems(), al = $('alarm'); al.hidden = !pr.length || !!D.place; if (pr.length) { al.textContent = pr[0].text + (pr.length > 1 ? ` und ${pr.length - 1} weitere` : ''); al.className = pr[0].sev > 2 ? '' : 'w'; }
  const bag = Object.entries(s.pl.bag).filter(e => e[1] >= 1).sort((a, b) => b[1] - a[1]), cap = G.bagCap(), bh = bag.length ? `<div class="bag">${bag.slice(0, 7).map(([r, n]) => `<span class="${n >= cap ? 'full' : ''}" title="${RES[r].name}"><img src="${NX.iconUrl(r)}" alt="${RES[r].name}">${fmt(n)}</span>`).join('')}</div>${G.near() ? '<button class="go" data-a="unload">Einlagern</button>' : ''}` : ''; if (bh !== hud.b) { hud.b = bh; $('bagbar').innerHTML = bh; } $('bagbar').hidden = !!D.place || !!U.panel; $('zoomer').hidden = innerWidth < 700 && (!!D.place || !!U.panel);
}

// ───── Bauen
function place(k, mv) { const d = BLD[k]; close(); D.place = k; D.move = mv || null; V.overlay = d.mine || d.recs.length || d.pop || d.logi ? 'logi' : 'grid'; if (d.use && G.lnets.length && G.gnets.length && !d.logi && NX.isMachine(d)) V.overlay = 'logi'; ghost(...snap(V.x, V.y)); hud(); }
// Raster: ganze Felder. Frei: Viertelschritte.
const snap = (x, y) => { const d = BLD[D.place], k = U.free ? 4 : 1; return [Math.round((x - d.w / 2) * k) / k, Math.round((y - d.h / 2) * k) / k]; };
function ghost(x, y) { V.ghost = { k: D.place, x, y, free: U.free, move: D.move, res: G.check(D.place, x, y, D.move) }; $('placer').hidden = false; $('placer').innerHTML = NX.placerHtml(G, V.ghost); }
function cancel() { D.place = D.move = null; if (V) { V.ghost = null; V.overlay = U.ovl; } $('placer').hidden = true; }
function put() { const q = V.ghost; if (!q) return; if (D.move) { const e = G.move(D.move, q.x, q.y); if (e) return toast(e, 'err'); beep(300); cancel(); hud(); return; } const r = G.build(q.k, q.x, q.y); if (typeof r === 'string') return toast(r, 'err'); beep(260, .12); if (BLD[q.k].unique || G.missing(BLD[q.k].cost)) cancel(); else ghost(q.x, q.y); hud(); }

// ───── Aktionen
const sel = () => G.byId.get(U.sel), say = e => { if (e) toast(e, 'err'); else beep(520); };
const A = {
  open: v => U.panel === v ? close() : open(v), close, speed: v => { speed = +v; }, zoom: v => V.zoom(+v), center: () => { V.follow = true; V.x = pl.x; V.y = pl.y; },
  bcat: v => { U.bcat = v; open('bauen'); }, wtab: v => { U.wtab = v; U.q = ''; open('wissen'); }, place: v => place(v), put, cancel: () => { cancel(); hud(); }, res: v => { U.res = v; open('res'); }, tech: () => open('forschung'),
  tool: () => say(G.upTool()), unload: () => { const n = G.unload(); n < 0 ? toast('Kein Lager in der Nähe', 'err') : n ? toast(`${fmt(n)} Waren eingelagert`) : toast('Das Lager ist voll', 'err'); beep(420); },
  grab: v => toast(`${fmt(G.grab(v, 1e9))} ${RES[v].name} entnommen`), drop: v => { delete G.s.pl.bag[v]; }, limit: v => { if (v === '') delete G.s.limit[U.res]; else G.s.limit[U.res] = +v; },
  keep: v => { if (v === '') delete G.s.keep[U.res]; else G.s.keep[U.res] = +v; },
  goto: v => { const b = G.byId.get(+v); if (!b) return; V.follow = false; V.x = b.x + BLD[b.k].w / 2; V.y = b.y + BLD[b.k].h / 2; if (innerWidth < 700) V.y += 5; pick(b); }, jump: v => { if (BLD[v]) { if (G.has(BLD[v].req)) { U.bcat = BLD[v].cat; open('bauen'); } else open('forschung'); } else open(TECH[v] ? 'forschung' : v); },
  variant: v => { const q = V.ghost, a = BLD[q.k], cx = q.x + a.w / 2, cy = q.y + a.h / 2; D.place = v; ghost(...snap(cx, cy)); }, grid: () => { U.free = !U.free; const q = V.ghost, a = BLD[q.k]; ghost(...snap(q.x + a.w / 2, q.y + a.h / 2)); },
  autor: () => { G.s.autoR = !G.s.autoR; }, right: v => { sel().rt = +v; }, deny: v => { const b = sel(), f = new Set(b.dn || []); f.has(v) ? f.delete(v) : f.add(v); b.dn = [...f]; },
  rule: v => { const b = sel(); b.rule = v ? { op: '<', n: 100, ...b.rule, r: v } : null; }, rop: v => { sel().rule.op = v; }, rn: v => { sel().rule.n = +v; },
  research: v => { if (G.research(v)) beep(660); }, unq: v => G.unqueue(v), rec: v => G.setRec(sel(), v), pick: v => { const b = sel(); b.pick = v || null; }, fuel: v => { sel().fu = v || null; }, prio: v => { sel().pr = +v; G.dirty = true; },
  flt: v => { const b = sel(); if (!v) b.flt = null; else { const f = new Set(b.flt || []); f.has(v) ? f.delete(v) : f.add(v); b.flt = f.size ? [...f] : null; } }, mod: v => say(G.addMod(sel(), v)), rmmod: v => G.rmMod(sel(), +v), up: () => say(G.upgrade(sel())), onoff: () => { const b = sel(); b.on = !b.on; }, fix: () => say(G.repair(sel())), move: () => { const b = sel(); place(b.k, b); ghost(b.x, b.y); },
  demo: () => { const b = sel(); ask(`${BLD[b.k].name} abreißen?`, b.c < 1 ? 'Du erhältst das gesamte Material zurück.' : 'Du erhältst drei Viertel des Materials und den Lagerinhalt zurück.', 'Abreißen', () => { G.demolish(b); close(); }); },
  probe: v => say(NX.cosmos.probe(G, v)), settle: v => say(NX.cosmos.settle(G, v)), colup: v => say(NX.cosmos.upgrade(G, v)), terra: v => say(NX.cosmos.terra(G, v)), link: () => { say(NX.cosmos.link(G)); U.sys = null; }, deliver: () => NX.deliver(G), skipc: () => { G.s.contracts++; G.s.contract = NX.contract(G); },
  mzoom: v => { if (+v) U.map.s = Math.max(.25, Math.min(4, U.map.s * +v)); else { U.map.x = pl.x; U.map.y = pl.y; } drawMap(); }, save: () => save(true), copy: () => { save(); slot = newId(); G.s.name = (G.s.name + ' Kopie').slice(0, 30); save(); toast('Kopie angelegt. Du spielst jetzt in der Kopie.'); }, quit: () => { save(); close(); cancel(); menu(); }, snd: () => { U.snd = !U.snd; beep(500); }, ovl: v => { U.ovl = U.ovl === v ? null : v; V.overlay = U.ovl; },
  export: () => { save(); const j = NX.serialize(G); dlg(`<h2>Spielstand sichern</h2><p>Kopiere den Text und bewahre ihn auf. So überträgst du die Welt auch auf ein anderes Gerät.</p><textarea id="xt" readonly aria-label="Spielstand-Text"></textarea><div class="acts"><button class="go" data-keep="1" data-k="c">Kopieren</button>${self === top ? '<button data-keep="1" data-k="f">Als Datei</button>' : ''}<button data-k="">Schließen</button></div>`, k => { if (k === 'c') { navigator.clipboard?.writeText(j).then(() => toast('Kopiert')).catch(() => { $('xt').select(); toast('Bitte den markierten Text von Hand kopieren', 'err'); }); } if (k === 'f') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([j], { type: 'application/json' })); a.download = 'nexus-infinity.json'; a.click(); } }); $('xt').value = j; },
};
$('hud').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || !G || b.disabled) return; A[b.dataset.a](b.dataset.v); if (U.panel) panel(); hud(); });
$('hud').addEventListener('pointerdown', () => { down = true; }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => { down = false; }, 60));
function pick(b) { cancel(); U.sel = b.i; V.sel = b; open('geb'); U.sel = b.i; V.sel = b; panel(); }

// ───── Eingabe in der Welt
const pts = new Map(); let mvd = 0, pin = 0; const W = $('world');
W.addEventListener('pointerdown', e => { if (!G) return; W.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) mvd = 0; pin = 0; });
W.addEventListener('pointermove', e => {
  if (!G) return; const p = pts.get(e.pointerId);
  if (!p) { if (D.place && e.pointerType === 'mouse') { const [gx, gy] = snap(...V.toWorld(e.clientX, e.clientY)); if (gx !== V.ghost.x || gy !== V.ghost.y) ghost(gx, gy); } return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) V.zoom(d / pin, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pin = d; mvd = 99; V.x -= dx / 2 / (32 * V.z); V.y -= dy / 2 / (32 * V.z); V.follow = false; return; }
  mvd += Math.abs(dx) + Math.abs(dy); if (mvd > 9) { V.x -= dx / (32 * V.z); V.y -= dy / (32 * V.z); V.follow = false; }
});
W.addEventListener('pointerup', e => { if (!pts.delete(e.pointerId) || !G) return; pin = 0; if (mvd <= 9 && !pts.size) tap(...V.toWorld(e.clientX, e.clientY), e.pointerType === 'mouse'); }); W.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pin = 0; });
W.addEventListener('wheel', e => { e.preventDefault(); if (G) V.zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .004), e.clientX, e.clientY); }, { passive: false });
W.addEventListener('contextmenu', e => { e.preventDefault(); if (D.place) { cancel(); hud(); } });
function tap(x, y, mouse) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (D.place) { ghost(...snap(x, y)); if (mouse) put(); return; }
  const b = G.hit(x, y); if (b) return pick(b); if (U.panel) close();
  if (!G.seen(tx, ty)) { pl.job = null; pl.tgt = [x, y]; V.follow = true; return; }
  const r = G.world.ruinsIn(tx - 1, ty - 1, tx + 1, ty + 1).find(q => !G.s.ruins[q.key] && Math.abs(q.x - tx) <= 1 && Math.abs(q.y - ty) <= 1); if (r) { pl.job = { ruin: r, p: 0 }; pl.tgt = [r.x + .5, r.y + 1.6]; return; }
  let q = G.dep(tx, ty), qx = tx, qy = ty; if (!q) for (const [i, j] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) { if (Math.hypot(x - tx - i - .5, y - ty - j - .5) < .85 && G.dep(tx + i, ty + j) && !G.occ.get((tx + i) + ',' + (ty + j))) { q = G.dep(tx + i, ty + j); qx += i; qy += j; break; } }
  if (q) mineAt(qx, qy, q); else { pl.job = null; pl.tgt = [x, y]; if (G.world.at(tx, ty).t < 2) toast('Wasser förderst du mit einer Wasserpumpe'); }
}
function mineAt(x, y, d) { const h = RES[d.r].hard ?? 9; if (h > G.s.pl.tool) { toast(h > 5 ? `${RES[d.r].name} lässt sich nur mit einer Förderanlage gewinnen` : `${RES[d.r].name} (${fmt(d.n)}) braucht mindestens ${TOOLS[h].name}`, 'err'); pl.job = null; pl.tgt = [x + .5, y + 1.5]; return; } pl.job = { x, y, r: d.r }; if (Math.hypot(pl.x - x - .5, pl.y - y - .5) > 1.8) { const a = Math.atan2(pl.y - y - .5, pl.x - x - .5); pl.tgt = [x + .5 + Math.cos(a) * 1.3, y + .5 + Math.sin(a) * 1.3]; } }
const keys = new Set(); addEventListener('keydown', e => { if (!G || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('dlg').open || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); keys.add(k); if (k === 'escape') { D.place ? cancel() : close(); hud(); } if (k === 'b') A.open('bauen'); if (k === 'm') A.open('karte'); if (k === ' ' && !/BUTTON/.test(e.target.tagName)) { e.preventDefault(); speed = speed ? 0 : 1; hud(); } if (k === '+') V.zoom(1.2); if (k === '-') V.zoom(.83); }); addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());

// ───── Drohne
function drone(dt) {
  const s = G.s, v = s.pl.tool > 3 ? 16 : 8; let kx = (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft')), ky = (keys.has('s') || keys.has('arrowdown')) - (keys.has('w') || keys.has('arrowup')); pl.beam = null; pl.vx *= .85;
  if (kx || ky) { const l = Math.hypot(kx, ky); pl.x += kx / l * v * dt; pl.y += ky / l * v * dt; pl.vx = kx * v; pl.tgt = null; pl.job = null; V.follow = true; } else if (pl.tgt) { const dx = pl.tgt[0] - pl.x, dy = pl.tgt[1] - pl.y, d = Math.hypot(dx, dy), m = v * dt; if (d <= m) { [pl.x, pl.y] = pl.tgt; pl.tgt = null; } else { pl.x += dx / d * m; pl.y += dy / d * m; pl.vx = dx / d * v; } }
  const c = Math.floor(pl.x / 4) + ',' + Math.floor(pl.y / 4); if (c !== pl.c) { pl.c = c; G.look(pl.x, pl.y, 13); }
  if (V.follow) { const f = Math.min(1, dt * 5); V.x += (pl.x - V.x) * f; V.y += (pl.y - V.y) * f; }
  const j = pl.job; if (!j || pl.tgt) return;
  if (j.ruin) { j.p += dt / 2.5; pl.beam = [j.ruin.x, j.ruin.y]; if (j.p >= 1) { G.search(j.ruin); pl.job = null; } return; }
  const d = G.dep(j.x, j.y); if (!d || G.occ.get(j.x + ',' + j.y)) { let b = null, bd = 9; for (let y = j.y - 6; y <= j.y + 6; y++) for (let x = j.x - 6; x <= j.x + 6; x++) { const q = Math.hypot(x - j.x, y - j.y); if (q < bd && G.dep(x, y)?.r === j.r && !G.occ.get(x + ',' + y)) { b = [x, y]; bd = q; } } pl.job = null; if (b) mineAt(...b, G.dep(...b)); return; }
  if ((s.pl.bag[d.r] || 0) >= G.bagCap()) { if (!(G.unload() > 0)) { toast(`Rucksack voll: ${RES[d.r].name}. Bau ein Lager oder nutze das Material.`, 'err'); pl.job = null; return; } }
  pl.beam = [j.x, j.y]; pl.a += dt * TOOLS[s.pl.tool].speed; const n = Math.floor(pl.a); if (n < 1) return; pl.a -= n; const g = G.mine(j.x, j.y, Math.min(n, G.bagCap() - (s.pl.bag[d.r] || 0))); G.give(d.r, g); s.stat.hand += g; beep(180 + Math.random() * 60, .05, .025); for (let i = 0; i < 3; i++) V.parts.push({ x: j.x + .5, y: j.y + .5, vx: (Math.random() - .5) * 2, vy: -1 - Math.random(), l: .5, m: .5, r: .07, g: 0, c: RES[d.r].color });
}

// ───── Hauptschleife: feste Zeitschritte, begrenztes Nachholen
const STEP = .2;
function frame(now) {
  requestAnimationFrame(frame); if (!G) return; const dt = Math.min(.1, (now - last) / 1000), gap = (now - last) / 1000; last = now;
  if (gap > 5 && speed) G.offline(gap); // Tab war im Hintergrund
  acc += dt * speed; let n = 0; while (acc >= STEP && n++ < 6) { G.tick(STEP); acc -= STEP; } if (acc > STEP * 3) acc = 0;
  drone(dt); for (const f of G.fx.splice(0)) { if (f.t === 'chunk') V.invalidate(f.x, f.y); else if (f.t === 'ship' && V.ships.length < 120) V.ship(G, f.b); }
  for (const e of G.events.splice(0)) { toast(e.text, e.type === 'big' ? 'big2' : e.type); if (e.type === 'tech' || e.type === 'mission' || e.type === 'big') { beep(660, .15); beep(880, .25); } if (e.type === 'ruin') { beep(330, .4); if (e.lore != null) dlg(`<h2>${NX.LORE[e.lore][0]}</h2><p>${NX.LORE[e.lore][1]}</p><p><small>${esc(e.text)}</small></p><div class="acts"><button class="go" data-k="1">Weiter</button></div>`); } }
  V.draw(G, dt, pl); uiT += dt; if (uiT > .4 && !down) { uiT = 0; NX.missionTick(G); hud(); panel(); if (V.ghost) { const b = $('placer').querySelector('.go'); if (b) b.disabled = !V.ghost.res.ok || !D.move && !!G.missing(BLD[D.place].cost); } } saveT += dt; if (saveT > 20) save();
}
addEventListener('resize', () => { if (V) V.resize(); if (!$('title').hidden) NX.poster($('poster')); }); addEventListener('pagehide', () => save()); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
if ('serviceWorker' in navigator && self === top && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
NX.debug = () => ({ G, V, pl, U, A, start, tap });
requestAnimationFrame(frame);
const hot = self.claude?.hot, boot = d => { menu(); if (d?.save) try { start(NX.Game.load(d.save), d.slot); } catch { menu(); } };
hot?.snapshot?.(() => G ? (save(), { slot, save: NX.serialize(G) }) : {}); hot?.ready ? hot.ready(boot) : boot(hot?.data);
})();
