// Zusatzsysteme ohne DOM. Hängen sich über X (engine.js) in Boni, Takt, Klicks und Resets ein.
import { D, ladd } from './num.js';
import * as G from './engine.js';
import { apply } from './data/effects.js';
import { AREAS } from './data/departments.js';
import { RELICS, RARITIES, BY_RARITY } from './data/relics.js';
import { MACHINES } from './data/upgrades.js';
import { universe } from './data/universes.js';
import { R_NODES } from './data/trees.js';
import { ACHS, MEDALS } from './data/goals.js';
import * as E from './data/extras.js';
import { world } from './data/multi.js';
const S = () => G.S, x = () => G.S.x, now = () => G.S.t, rnd = n => Math.floor(Math.random() * n), lg = Math.log10;
const emit = (t, d) => G.emit(t, d);
export const wait = end => Math.max(0, end - now());

// ───────── Bereiche: Level, Partner, kleine Spiele
export const levelOf = d => Math.floor(lg(1 + (x().lv[d] || 0) / 60) / lg(1.3));
export const levelProg = d => { const l = levelOf(d), a = 60 * (1.3 ** l - 1), b = 60 * (1.3 ** (l + 1) - 1); return ((x().lv[d] || 0) - a) / (b - a); };
export function setPair(d) { // zwei Bereiche verbinden, beide laufen zehnfach
  const p = x().pair; if (d === 1 || !S().unl[d]) return false;
  if (p.includes(d)) x().pair = p.map(q => (q === d ? 0 : q)); else if (!p[0]) p[0] = d; else if (!p[1]) p[1] = d; else return false;
  if ([15, 16].every(q => x().pair.includes(q))) G.secret(20);
  G.recalc(); return true;
}
export function collide() { // Teilchen: Kollision
  const c = x().coll; if (!S().unl[2] || c.cd > now()) return null; c.cd = now() + 45;
  let w = Math.random() * E.PARTICLES.reduce((a, p) => a + p.w, 0); const p = E.PARTICLES.find(q => (w -= q.w) < 0) || E.PARTICLES[0], neu = !c.got[p.i];
  c.got[p.i] = (c.got[p.i] || 0) + 1; G.dirty(); G.burst(60); return { p, neu };
}
export const mixCost = () => 1.5 + .25 * (x().el.length - 4);
export function mix(a, b) { // Atome: Elemente mischen
  if (!S().unl[3] || S().res[3].log10() < mixCost()) return { msg: 'Dafür reichen die Atome noch nicht' };
  G.pay(3, D.log(mixCost())); const r = E.MIX.find(m => m[0] === a && m[1] === b || m[0] === b && m[1] === a);
  if (!r) return { msg: `${E.ELEMENTS[a]} und ${E.ELEMENTS[b]} verbinden sich nicht` };
  if (x().el.includes(r[2])) return { msg: `${E.ELEMENTS[r[2]]} kennst du schon` };
  x().el.push(r[2]); G.dirty(); return { neu: r[2], msg: `Neu entdeckt: ${E.ELEMENTS[r[2]]}` };
}
export const STAR_MAX = 1800;
export function ignite() { // Sterne: je älter, desto größer der Knall, zu alt fällt er zusammen
  const t = x().star; if (!S().unl[10] || t < 30) return 0;
  const sec = t > STAR_MAX ? 200 : t ** 1.12; if (t >= STAR_MAX - 15 && t <= STAR_MAX) G.secret(19); G.burst(sec); x().star = 0; return Math.round(sec);
}
export function setGal(i) { if (!S().unl[11] || x().galT > now()) return false; x().gal = i; x().galT = now() + 120; G.recalc(); return true; }
export const newDig = () => { const g = Array(25).fill(0); for (const [v, n] of [[1, 2], [2, 6], [3, 3]]) for (let i = 0; i < n;) { const k = rnd(25); if (!g[k]) { g[k] = v; i++; } } return g; };
export function dig(k) { // Ausgrabung: 1 Relikt, 2 Staub, 3 Münze, Zehner = schon offen
  const d = x().dig; if (!S().unl[16]) return null; d.g ||= newDig(); if (d.g[k] >= 10 || d.e < 1) return null;
  const v = d.g[k]; d.g[k] += 10; d.e--; d.open++; let r = null;
  if (v === 1) r = G.draw(1, 1, true); if (v === 2 && G.rate[16] > -Infinity) G.gain(16, D.log(G.rate[16] + lg(120))); if (v === 3) coin(1);
  const done = !d.g.includes(1); if (done) { d.g = null; coin(1); } return { v, r, done };
}
export const addCoins = n => { x().bank.coins += n; };
const coin = n => { x().bank.coins += n; };

// ───────── Klicken, Boss, Ereignisse
export const clickLevel = () => E.clickLevel(S());
export let boss = null;
export const bossReady = () => S().ct.click >= 100 && !boss && x().boss.cd <= now() && S().best >= 6;
export const uBossOpen = () => G.ascIn() === 2 && !x().boss.ub[S().u];
export function startBoss(uni = false) {
  if (boss || (uni ? !uBossOpen() : !bossReady()) || G.clickL === -Infinity) return false;
  boss = { uni, u: S().u, mech: uni ? (S().u - 1) % 6 : 0, i: uni ? (S().u - 1) % 6 : x().boss.n % 8, name: uni ? E.UBOSS[(S().u - 1) % 6] : E.BOSSES[x().boss.n % 8], hp: 1, max: G.clickL + lg(uni ? 260 : 130 + Math.min(120, x().boss.n * 6)), end: now() + (uni ? 45 : 30), start: now() };
  emit('boss', boss); return true;
}
export function fight(o) { // Kampf mit eigener Belohnung (Weltbosse, Invasionen)
  if (boss || G.clickL === -Infinity) return false; boss = { ...o, uni: false, u: G.cu(), hp: 1, max: G.clickL + lg(o.hp), end: now() + o.sec, start: now() }; emit('boss', boss); return true;
}
export const hooks = { dmg: () => 1 };
export const mechState = (b = boss) => { // [Schadensfaktor, Hinweis] je nach Eigenheit des Gegners
  if (!b) return [1, '']; const t = now() - b.start, d = b.end - b.start;
  switch (b.mech) { case 1: return t % 8 < 2.6 && t > 3 ? [.08, 'Eispanzer! Warte kurz.'] : [1.4, 'Der Panzer ist offen!']; case 2: return [1.1, 'Er heilt sich. Nicht nachlassen!']; case 3: return Math.sin(t * 2.6) > 0 ? [2, 'Jetzt!'] : [.4, 'Warte auf den Takt …']; case 4: return t > d * .66 ? [3, 'Verwundbar! Alles geben!'] : [.6, 'Noch ist er zäh.']; case 5: return Math.floor(t / 4) % 2 ? [.15, 'Schatten: Er ist geschützt.'] : [2, 'Licht: Jetzt treffen!']; default: return [1, '']; }
};
function endBoss(win) {
  const b = boss; boss = null; if (b.win) { let r = null; if (win) { r = b.win(); G.dirty(); } else b.lose?.(); emit('bossend', { win, b, r }); return; } if (!b.uni) x().boss.cd = now() + (win ? 600 : 240);
  if (!win) { emit('bossend', { win, b }); return; }
  let r = null; G.burst(b.uni ? 3600 : 900); if (now() - b.start < 8) G.secret(18);
  if (b.uni) { x().boss.ub[b.u] = 1; coin(20); r = G.draw(2, 3, true); } else { x().boss.n++; coin(3); r = G.draw(0, 1, true); }
  G.dirty(); emit('bossend', { win, b, r });
}
export const meteor = () => { G.burst(20); x().met++; if (Math.random() < .08) coin(1); };
const day = () => new Date().toISOString().slice(0, 10);
export const novaReady = () => S().ct.rb > 0 && x().nova.day !== day() && x().nova.end <= now();
export function nova() { if (!novaReady()) return false; x().nova = { day: day(), end: now() + 3600 }; G.recalc(); return true; }

// ───────── Bank
export const bankOpen = () => S().ct.rb > 0;
export const bankLevel = () => Math.floor(Math.sqrt(x().bank.xp / 2));
export const depFactor = i => 1 + (E.TERMS[i][2] - 1) * (1 + .1 * bankLevel());
export function deposit(i) { // legt die Hälfte des Guthabens fest an
  const b = x().bank, l = S().res[1].log10(); if (!bankOpen() || b.dep.some(d => d.i === i) || l < 2) return false;
  G.pay(1, D.log(l - lg(2))); b.dep.push({ i, a: l - lg(2), end: now() + E.TERMS[i][0], f: depFactor(i) }); if (b.debt > 0) G.secret(14); return true;
}
export const depPay = d => { const plain = d.a + lg(d.f); return G.prodE > -Infinity ? Math.max(plain, G.prodE + lg(E.TERMS[d.i][0] * .25)) : plain; };
export function withdraw(i) {
  const b = x().bank, d = b.dep.find(q => q.i === i); if (!d) return false; const early = d.end > now(), l = early ? d.a : depPay(d);
  G.gain(1, D.log(l)); b.dep = b.dep.filter(q => q !== d); if (!early) { b.xp += E.TERMS[i][3]; coin(E.TERMS[i][3]); } return { early, l };
}
export const loanSec = i => E.LOANS[i][0] * (1 + .25 * bankLevel()), loanRate = () => Math.max(.05, .25 - .02 * bankLevel());
export function loan(i) { // Schulden zählen in Sekunden deiner Produktion, die Hälfte der Einnahmen tilgt sie
  const b = x().bank; if (!bankOpen() || b.debt > 0 || G.prodE === -Infinity) return false;
  G.gain(1, D.log(G.prodE + lg(loanSec(i)))); b.debt = loanSec(i) * (1 + loanRate()); b.loan = i; if (b.dep.length) G.secret(14); G.recalc(); return true;
}
export function trade(i, n) { // n > 0 kauft, n < 0 verkauft
  const b = x().bank, s = b.st[i]; n = n < 0 ? -Math.min(-n, s.n) : Math.min(n, Math.floor(b.coins / s.p)); if (!n) return 0;
  if (n < 0) { if (s.n && s.p >= 2 * s.c / s.n) G.secret(22); s.c *= 1 + n / s.n; } else s.c += n * s.p;
  b.coins = Math.max(0, b.coins - n * s.p); s.n += n; return n;
}
export const shopCost = () => Math.ceil(10 * 1.35 ** x().bank.shop);
export function shop(k) {
  const b = x().bank, c = [shopCost(), 15, 5][k]; if (b.coins < c) return false; b.coins -= c;
  if (k === 0) { b.shop++; G.dirty(); } if (k === 1) return G.draw(1, 3, true); if (k === 2) x().dig.e = Math.min(30, x().dig.e + 10); return true;
}

// ───────── Relikte
export const setFull = s => s.ids.every(i => G.relCount(i));
export function vitrine(id) { const v = x().vit; if (v.includes(id)) x().vit = v.filter(q => q !== id); else { if (v.length >= 5 || !G.relCount(id)) return false; v.push(id); if (v.length === 5 && new Set(v.map(q => RELICS[q].r)).size === 1) G.secret(21); } G.dirty(); return true; }
export const spare = r => BY_RARITY[r].reduce((a, q) => a + Math.max(0, G.relCount(q.id) - 1), 0);
export function meld(r) { // zehn doppelte Exemplare werden zu einem der nächsthöheren Seltenheit
  if (r > 9 || spare(r) < 10) return null; const pool = BY_RARITY[r + 1].filter(q => G.relCount(q.id) < q.max); if (!pool.length) return null;
  for (let i = 0; i < 10; i++) { const m = BY_RARITY[r].reduce((a, q) => (G.relCount(q.id) > G.relCount(a.id) ? q : a)); S().rel[m.id]--; }
  const z = pool[rnd(pool.length)], neu = !G.relCount(z.id); G.giveRelic(z.id); return { list: [{ id: z.id, k: 1, neu }], k: 1, refund: 0 };
}

// ───────── Prestige: Auswahl, Prüfungen, Ränge
export function offer() { const p = x().pick; if (p.n > 0 && !p.off) p.off = [...E.PICKS].sort(() => Math.random() - .5).slice(0, 3).map(q => q.i); return p.off; }
export function choose(i) { const p = x().pick; if (!p.off?.includes(i)) return false; p.got[i] = (p.got[i] || 0) + 1; p.off = null; p.n--; G.dirty(); offer(); return true; }
export const rankOf = () => E.RANKS.reduce((a, r, i) => (S().ct.pr >= r[0] ? i : a), -1);
export const trialTier = i => x().tr[i] || 0;
export function startTrial(i) { if (!S().ct.pr || S().ch.act || trialTier(i) >= 5) return false; G.startCh(0, i); return true; }

// ───────── Universen
export const lawOf = u => (world(u).lawFx ? [world(u).law, world(u).lawFx] : E.LAWS[(u - 1) % 6]);
export function visit(u) { if (u < 1 || u > S().u && !S().m.sec.includes(u)) return false; if (boss?.world) return false; x().vis = u === S().u ? 0 : u; S().mech = {}; G.recalc(); return true; }

// ───────── Manager, Maschinen, Riesenmaschine
export const rollMgr = () => { let w = Math.random() * 100, r = 0; while (r < 3 && (w -= E.MRANK[r][2]) > 0) r++; return { n: rnd(E.MNAMES.length), r, a: rnd(E.MSKILL.length) }; };
export const mgrOf = d => (S().mgr[d] ? x().mgr[d] ||= rollMgr() : null);
export const mgrFx = (d, m) => { const f = E.MSKILL[m.a][1]; return f === 'own' ? `d${d}*4` : f; };
export function reroll(d) { if (!S().mgr[d] || x().mgrT > now()) return null; x().mgrT = now() + 60; const m = rollMgr(); x().mgr[d] = m; G.dirty(); return m; }
export const modCost = m => 3 + .4 * (x().mod[m]?.n || 0);
export function setMod(m, p) { const c = modCost(m); if (S().res[7].log10() < c || !G.topTier(m)) return false; G.pay(7, D.log(c)); x().mod[m] = { p, n: (x().mod[m]?.n || 0) + 1 }; G.recalc(); return true; }
export function overload() { const o = x().over; if (o.cd > now() || !S().unl[7]) return false; o.end = now() + 30; o.cd = now() + 240; G.recalc(); return true; }
export const megaNeed = (i = x().mega.i) => [[7, 3 + 1.2 * i], [3, 4 + 1.3 * i], ...(i > 2 ? [[9, 2 + i]] : []), ...(i > 5 ? [[10, 1 + i]] : [])];
export const megaTime = (i = x().mega.i) => 600 * 1.6 ** i;
export function buildMega() { const m = x().mega; if (m.i >= 10 || m.end || !megaNeed().every(([d, c]) => S().res[d].log10() >= c)) return false; for (const [d, c] of megaNeed()) G.pay(d, D.log(c)); m.end = now() + megaTime(); return true; }

// ───────── Haustier, Expeditionen, Sonnensystem
export const petLevel = () => Math.floor((x().pet.xp / 30) ** .5);
export const petStage = () => Math.min(4, Math.floor(petLevel() / 6));
export function adopt(kind, name) { if (x().pet.kind >= 0 || !S().ct.rb) return false; Object.assign(x().pet, { kind, name: name.slice(0, 18) || E.PETS[kind][0] }); G.dirty(); return true; }
export function feed() { const p = x().pet; if (p.kind < 0 || p.eat > now()) return false; p.eat = now() + 300; p.xp += 60 + p.xp * .03; G.dirty(); return true; }
export function hug() { const p = x().pet; if (p.kind < 0 || p.cd > now()) return false; p.cd = now() + 120; p.xp += 10; if (++p.hug === 10) G.secret(13); S().buffs.push({ name: p.name + ' freut sich', fx: 'all*1.5 click*2', end: now() + 60, dur: 60 }); G.dirty(); return true; }
export const ships = () => 1 + (S().ct.pr > 0) + (S().asc > 0);
export function send(s, i) { if (!S().ct.rb || s >= ships() || x().exp[s]) return false; x().exp[s] = { i, end: now() + E.TRIPS[i][0] }; return true; }
export function land(s) { const e = x().exp[s]; if (!e || e.end > now()) return null; const [sec, name, n, c] = E.TRIPS[e.i]; x().exp[s] = null; x().expn++; coin(c); G.burst(sec * .2); const r = G.draw(1, n, true); return { name, r, coins: c }; }
export const planetCost = () => 2 + 1.1 * x().sol.length, growCost = p => 1.5 + p.l * .6;
export function addPlanet(t, name) { if (!S().unl[9] || x().sol.length >= 8 || S().res[9].log10() < planetCost()) return false; G.pay(9, D.log(planetCost())); x().sol.push({ t, l: 1, n: '' }); namePlanet(x().sol.length - 1, name || `${E.PTYPES[t][0]} ${x().sol.length}`); G.dirty(); return true; }
export function namePlanet(i, n) { x().sol[i].n = n.slice(0, 18); if (/^erde$/i.test(n.trim())) G.secret(12); }
export function growPlanet(i) { const p = x().sol[i]; if (!p || S().res[9].log10() < growCost(p)) return false; G.pay(9, D.log(growCost(p))); p.l++; G.dirty(); return true; }

// ───────── Lexikon und Rekorde
export const LEX = []; // weitere Rubriken aus anderen Modulen
export function lexicon() { // [Rubrik, [Name, Text, entdeckt, Bild]]
  const s = S(), stage = G.stageNo();
  return [
    ['Bereiche', AREAS.map(a => [a.name, a.text, !!s.unl[a.id], { area: a.id }])],
    ['Teilchen', E.PARTICLES.map(p => [p.name, `Aus dem Beschleuniger, ${x().coll.got[p.i] || 0}-mal gefunden.`, !!x().coll.got[p.i], { hue: p.i * 30 }])],
    ['Elemente', E.ELEMENTS.map((n, i) => { const m = E.MIX.find(q => q[2] === i); return [n, m ? `${E.ELEMENTS[m[0]]} und ${E.ELEMENTS[m[1]]}` : 'Ein Grundstoff', x().el.includes(i), { hue: i * 47, hex: 1 }]; })],
    ['Riesen', E.BOSSES.map((n, i) => [n, 'Greift den Kern an. Besiegt durch schnelles Klicken.', x().boss.n > i, { boss: i }])],
    ['Universen', Array.from({ length: 6 }, (_, i) => [universe(i + 1).name, universe(i + 1).sub, s.u > i, { uni: i + 1 }])],
    ['Relikt-Sets', E.RSETS.map(q => [q.name, `${q.ids.length} zusammengehörige Relikte`, setFull(q), { relic: q.ids[0] }])],
    ['Begleiter', E.PETS.map(([n, , , t], i) => [n, `Ein Haustier, ${t}.`, x().pet.kind === i, { pet: i }])],
    ['Kern', ['Urfunke', 'Teilchenwolke', 'Atom', 'Molekül', 'Kristall', 'Weltmaschine', 'Planet', 'Stern', 'Galaxie', 'Schwarzes Loch', 'Universum', 'Multiversum'].map((n, i) => [n, 'Eine Gestalt deines Kerns.', stage >= i || (x().seen.core || 0) >= i, { hue: 40 + i * 25 }])],
    ...LEX.flatMap(f => f()),
  ];
}
export const lexCount = () => { let a = 0, b = 0; for (const [, l] of lexicon()) for (const e of l) { b++; a += e[2]; } return [a, b]; };
const rec = (k, v, low) => { const r = x().rec; if (r[k] === undefined || (low ? v < r[k] : v > r[k])) r[k] = v; };

// ───────── Anschlüsse
const X = G.X;
X.stat.push((add, R) => {
  const X0 = x(), s = S();
  add('Erfolge', b => { let v = 0; for (const a of ACHS) if (s.ach[a.id]) v += MEDALS[a.m][2]; b.all = lg(1 + v); b.res = lg(1 + v * .12); });
  add('Teilchensammlung', b => { const g = Object.values(X0.coll.got); b.all = lg(1 + .25 * g.length + .01 * g.reduce((a, q) => a + q, 0)); });
  add('Elemente', b => { b.res = (X0.el.length - 4) * .05; });
  add('Riesen', b => { b.all = lg(1 + .1 * X0.boss.n) + Object.keys(X0.boss.ub).length; });
  add('Bankaktien', b => { b.all = X0.bank.shop * .1; });
  if (!R.noRelic) { add('Relikt-Sets', b => { for (const q of E.RSETS) if (setFull(q)) apply(b, q.fx, 1); }); add('Vitrine', b => { for (const id of X0.vit) apply(b, RELICS[id].fx, S().rel[id] || 0, 2); }); }
  add('Prestige-Auswahl', b => { for (const i in X0.pick.got) apply(b, E.PICKS[i].fx, X0.pick.got[i]); });
  add('Prestige-Ränge', b => { b.all = .18 * (rankOf() + 1); });
  add('Prüfungen', b => { for (const i in X0.tr) apply(b, 'all*20 rbn*1.5', X0.tr[i]); });
  add('Geheimnisse', b => { b.all = .3 * Object.keys(s.sec).filter(k => k >= 12).length; });
  add('Manager-Fähigkeiten', b => { for (const a of AREAS) if (s.mgr[a.id]) { const m = mgrOf(a.id); apply(b, mgrFx(a.id, m), m.r + 1); } });
  add('Weltmaschine', b => { apply(b, 'all*10 res*1.4', X0.mega.i); });
  if (X0.pet.kind >= 0) add('Haustier', b => { apply(b, E.PETS[X0.pet.kind][1], petLevel()); });
  add('Sonnensystem', b => { for (const p of X0.sol) apply(b, E.PTYPES[p.t][1], p.l); });
  add('Zwischenziele', b => { for (let i = 0; i < X0.steps; i++) apply(b, E.STEPS[i][2], 1); });
});
X.dyn.push((add, raw) => {
  const X0 = x(), s = S(), t = now();
  raw('Bereichs-Level', (() => { const b = { all: levelOf(1) * .025 }; for (const a of AREAS) if (a.id > 1) { const l = levelOf(a.id); if (l) b['d' + a.id] = l * .05; } return b; })());
  if (X0.pair[0] && X0.pair[1]) add('Partner-Bereiche', `d${X0.pair[0]}*10 d${X0.pair[1]}*10`);
  if (s.unl[11]) add('Galaxien-Ausrichtung', E.GAL[X0.gal][1]);
  { const l = clickLevel(); if (l) raw('Klick-Level', { click: l * .06, all: lg(1 + .02 * l) }); }
  if (X0.nova.end > t) add('Supernova-Stunde', 'all*2 res*2 click*2');
  raw('Gesetz des Universums', lawOf(G.cu())[1]);
  if (X0.bank.debt > 0) raw('Kreditrate', { all: -lg(2) });
  if (X0.over.end > t) add('Überlastung', 'fus*3'); else if (X0.over.cd - 120 > t) raw('Maschinen kühlen ab', { fus: -lg(2) });
});
X.speed.push(() => (S().ct.run + S().ct.pr > 0 && x().pk > 0 && G.L() < x().pk ? lg(3) : 0)); // Aufholen bis zum letzten Stand
X.mach.push((m, v) => { const p = x().mod[m]?.p; if (p === undefined) return null; const t = E.PARTS[p][1]; return [t, v * .35 * ({ luck: .12, res: .4, speed: .05 }[t] || 1)]; });
X.gate.push(() => G.ascIn() !== 2 || !!x().boss.ub[S().u]);
X.click.push((r, auto) => {
  if (auto) return; x().clk++; if (boss && !r.v.zero) { boss.hp -= 10 ** (r.v.log10() - boss.max) * mechState()[0] * hooks.dmg(); if (boss.hp <= 0) endBoss(true); }
  if (!r.v.zero) rec('hit', r.v.log10());
});
X.tick.push((dt, off) => {
  const X0 = x(), s = S(), t = now(), b = X0.bank;
  for (const a of AREAS) if (G.rate[a.id] > -Infinity && (!off || s.mgr[a.id])) X0.lv[a.id] = (X0.lv[a.id] || 0) + dt * (1 + Math.max(0, G.rate[a.id]) / 20);
  if (s.unl[10]) X0.star += dt; if (s.unl[16]) X0.dig.e = Math.min(Math.max(20, X0.dig.e), X0.dig.e + dt / 40);
  if (b.debt > 0 && (b.debt -= dt * .5) <= 0) { b.debt = 0; b.xp += E.LOANS[b.loan][2]; coin(E.LOANS[b.loan][2]); emit('toast', 'Kredit abbezahlt'); }
  if ((b.t += dt) >= 5) { const n = Math.min(60, Math.floor(b.t / 5)); b.t %= 5; for (let i = 0; i < n; i++) b.st.forEach((q, k) => { q.p = Math.max(1, Math.min(60, q.p * Math.exp((Math.random() - .5) * (.1 + k * .05) + (Math.log(10) - Math.log(q.p)) * .012))); q.h.push(+q.p.toFixed(2)); }); b.st.forEach(q => { if (q.h.length > 60) q.h = q.h.slice(-60); }); }
  if (X0.rq.length) { // Forschung braucht Zeit
    let left = dt; while (X0.rq.length && left > 0) { const q = X0.rq[0], u = Math.min(left, q.t); q.t -= u; left -= u; if (q.t <= 1e-6) { X0.rq.shift(); s.rs[q.id] = (s.rs[q.id] || 0) + 1; X0.rk[q.id] = Math.max(X0.rk[q.id] || 0, s.rs[q.id]); s.ct.rs++; G.dirty(); find(q.id, off); } }
  }
  if (X0.mega.end && t >= X0.mega.end) { X0.mega.end = 0; X0.mega.i++; G.dirty(); emit('mega', X0.mega.i - 1); }
  if (X0.pet.kind >= 0) { const l = petLevel(); X0.pet.xp += dt / 60; if (petLevel() > l) { G.dirty(); if (!off) emit('petup', petLevel()); } }
  if (boss?.mech === 2) boss.hp = Math.min(1, boss.hp + dt * .012);
  if (boss && t > boss.end) endBoss(false);
  while (X0.steps < 4 && !s.ch.act && G.L() >= E.STEPS[X0.steps][0] * G.prReq()) { const i = X0.steps++; if (i % 2) { const r = G.draw(0, 1, true); emit('step', { i, r }); } else emit('step', { i }); G.dirty(); }
  if (s.asc || s.ct.pr) X0.seen.core = Math.max(X0.seen.core || 0, G.stageNo());
});
function find(id, off) { // Zufallsentdeckung beim Forschen
  if (Math.random() > .12) { if (!off) emit('research', { id }); return; }
  const k = rnd(3); let msg; if (k === 0) { const r = G.draw(0, 1, true); emit('research', { id, r }); return; } if (k === 1) { G.burst(600); msg = 'zehn Minuten Produktion'; } else { coin(3); msg = 'drei Münzen'; } emit('research', { id, msg });
}
X.reset.push(kind => { // vor dem Zurücksetzen
  const X0 = x(), s = S(); X0.pk = Math.max(0, G.L());
  if (kind === 'rb') { rec('runFast', s.runT, true); if (s.runT < 15) G.secret(17); if (!X0.rec.rb1) X0.rec.rb1 = s.t; }
  if (kind === 'pr') { rec('prFast', s.prT, true); if (!X0.rec.pr1) X0.rec.pr1 = s.t; X0.pick.n++; }
  if (kind === 'asc') { const a = s.t - (X0.rec.ascAt || 0); rec('ascFast', a, true); X0.rec.ascAt = s.t; if (!X0.rec.asc1) X0.rec.asc1 = s.t; X0.pick = { n: 0, off: null, got: {} }; }
  if (kind !== 'rb') { X0.steps = 0; X0.bank.dep = []; X0.bank.debt = 0; X0.rq = []; boss = null; }
});
X.after.push(kind => { if (kind === 'pr') { offer(); } for (const d in x().mgr) if (!S().mgr[d]) delete x().mgr[d]; if (G.has('keeprs')) return; });
export const track = () => { rec('rbBig', S().rb); rec('streak', G.heat.streak); if (S().deep >= 19) G.secret(16); const h = new Date().getHours(); if (h === 3) G.secret(23); const [a, b] = lexCount(); if (a * 2 >= b) G.secret(25); };

// ───────── Alles kaufen: je Seite ein Knopf, das Billigste zuerst. Gibt die Zahl der Käufe zurück
const plants = d => { let n = 0; for (const sh of [.3, .95]) for (let t = S().own[d].length - 1; t >= 0; t--) n += G.buyProd(d, t, 'max', sh); return n; };
const fineAll = d => { let n = 0; for (let i = 0; i < 3; i++) n += G.buyDu(d, i, 'max', .5); const e = S().evo[d]; while ((e.p || d === 1) && G.evolve(d, e.p || 1)) n++; return n; }; // den Evolutionspfad wählst du selbst
function treeAll(k) { // Entweder-oder-Felder bleiben dir überlassen
  let n = 0; for (; n < 3000; n++) { let b = null, c = Infinity; for (const q of G.TREES[k][0]) { if (q.alt && !S()[k][q.id]) continue; const s = G.nodeState(k, q); if (s.ok && s.cost < c) { c = s.cost; b = q; } } if (!b || !G.buyNode(k, b.id)) break; G.recalc(); } return n;
}
export const ALL = {
  home: () => { let n = 0; for (const a of AREAS) if (G.active(a.id)) n += plants(a.id); return n + G.runSk(); },
  dept: () => { let n = 0; for (const a of AREAS) if (G.active(a.id)) { if (!S().mgr[a.id] && G.hireMgr(a.id)) n++; n += fineAll(a.id) + plants(a.id); } return n; },
  prod: d => (G.active(+d) ? fineAll(+d) + plants(+d) : 0),
  mach: () => { let n = 0; if (!S().unl[7]) return 0; MACHINES.forEach((m, i) => { const k = G.maxBuy(1.5, .045, S().mb[m.id], S().res[7].log10() - lg(MACHINES.length - i)); if (k > 0) n += G.buyMachine(m.id, k); }); for (const m of MACHINES) n += G.fuse(m.id); return n; },
  auto: () => G.AUTOS.reduce((n, a) => n + (G.unlockAuto(a.id) ? 1 : 0), 0),
  rs: () => { let n = 0; for (; n < G.RQ_MAX; n++) { let b = null, c = Infinity; for (const id in R_NODES) { const s = G.rsState(id); if (s.ok && s.cost < c) { c = s.cost; b = id; } } if (!b || !G.buyRs(b)) break; } return n; },
  relic: () => { const out = {}; let k = 0, refund = 0; for (const c of [0, 1, 2]) { const r = G.chestOpen(c) && G.chestMax(c) > 0 && G.draw(c, 'max'); if (!r) continue; k += r.k; refund += r.refund; for (const q of r.list) { const o = out[q.id] ||= { id: q.id, k: 0, neu: false }; o.k += q.k; o.neu ||= q.neu; } } return k ? { k, refund, list: Object.values(out).sort((a, b) => RELICS[b.id].r - RELICS[a.id].r) } : 0; },
  sol: () => { let n = 0; for (; n < 500; n++) { const L = x().sol; if (!L.length) break; const i = L.reduce((a, p, j) => (p.l < L[a].l ? j : a), 0); if (!growPlanet(i)) break; } return n; },
  exp: i => { let n = 0; const got = []; for (let s = 0; s < ships(); s++) { const l = land(s); if (l) got.push(l); if (send(s, +i)) n++; } return n || got.length ? { n, got } : 0; },
  bank: () => E.TERMS.reduce((n, _, i) => { const d = x().bank.dep.find(q => q.i === i); if (d && d.end <= now() && withdraw(i)) n++; return n; }, 0) + [2, 1, 0].reduce((n, i) => n + (deposit(i) ? 1 : 0), 0),
  shop: () => { let n = 0; while (n < 200 && shop(0)) n++; return n; },
  borse: () => { let n = 0; const st = x().bank.st; [0, 1, 2].sort((a, b) => st[b].p - st[a].p).forEach((i, k) => { n += trade(i, Math.floor(x().bank.coins / (3 - k) / st[i].p)); }); return n; },
  rt: () => treeAll('rt'), at: () => treeAll('at'), pb: () => treeAll('pb'),
  uni: u => { u = +u; let n = 0; if (!G.uniOpen()) return 0; for (let go = true; go && n < 500;) { go = false; let b = -1, c = Infinity; for (let i = 0; i < 6; i++) { const s = G.techState(u, i); if (s.ok && s.cost < c) { c = s.cost; b = i; } } if (b >= 0 && G.buyTech(u, b)) { n++; go = true; } } for (let i = 3; i >= 0; i--) n += G.buyUm(u, i, 'max'); return n; },
};
