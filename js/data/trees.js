// Forschung (6 Zweige zu 10 Knoten), Fertigkeitsbäume für Wiedergeburt, Prestige und Aufstieg
const branch = (key, name, hue, list) => ({ key, name, hue, nodes: list.map(([n, fx, max = 1], i) => ({ id: key + (i + 1), i, name: n, fx, max })) });
export const RESEARCH = [
  branch('e', 'Energetik', 46, [['Energieerhaltung', 'all*2', 3], ['Wärmelehre', 'all*3', 3], ['Überladungstheorie', 'ab1=1'], ['Feldgleichungen', 'd1*5', 5], ['Supraleitung', 'all*4', 5], ['Kernfusion', 'all*8', 5], ['Nullpunktfeld', 'cost*10', 5], ['Stringharmonik', 'syn=0.03', 5], ['Vakuumenergie', 'all*50', 5], ['Unendliche Quelle', 'all*3', 0]]),
  branch('m', 'Materie', 14, [['Atommodell', 'd2*3 d3*3', 3], ['Periodensystem', 'd4*3 d5*3', 3], ['Werkstoffkunde', 'd6*4', 3], ['Katalyse', 'res*1.5', 5], ['Nanotechnik', 'cost*5', 5], ['Kettenoptimierung', 'chn+0.25', 5], ['Exotische Materie', 'res*2', 5], ['Femtochemie', 'd5*10 d6*10', 5], ['Strukturformel', 'ms=0.05', 5], ['Ewiges Isotop', 'res*1.4', 0]]),
  branch('t', 'Technik', 200, [['Getriebelehre', 'd7*2', 3], ['Regelungstechnik', 'd8*2', 3], ['Klickergonomie', 'click*10', 3], ['Führungslehre', 'mgr+0.25', 5], ['Kostenkollaps', 'ab4=1'], ['Fusionsschweißen', 'fus+0.25', 5], ['Maschinenbewusstsein', 'd7*5 d8*5', 3], ['Selbstreplikation', 'cost*20', 5], ['Perfekte Fertigung', 'fus*1.5', 5], ['Technik ohne Grenzen', 'fus+0.1', 0]]),
  branch('z', 'Zeit', 248, [['Schichtplan', 'off+0.2 offh=2', 3], ['Zeitsprung', 'ab2=1'], ['Taktverkürzung', 'speed*1.05', 3], ['Langzeitspeicher', 'offh=4', 4], ['Relativität', 'speed*1.05', 5], ['Kurze Pausen', 'cool=0.08', 5], ['Nachtwache', 'off+0.3', 5], ['Zeitkristallzucht', 'd17*5', 5], ['Gestauchte Ära', 'speed*1.08', 5], ['Ewiger Moment', 'speed+0.01', 0]]),
  branch('k', 'Kosmologie', 262, [['Teleskop', 'ev=0.15', 3], ['Planetenkunde', 'd9*4', 3], ['Sternatlas', 'd10*4', 3], ['Galaxiendynamik', 'd11*5', 3], ['Kometenruf', 'ab5=1'], ['Ereignishorizont', 'd12*5 evp+0.2', 5], ['Kosmische Inflation', 'all*20', 5], ['Dunkle Energie', 'd19*10 d20*10', 5], ['Multiversumstheorie', 'uni+0.2', 5], ['Kosmische Expansion', 'uni+0.05', 0]]),
  branch('g', 'Geist', 322, [['Neugier', 'd15*2', 3], ['Archäologie', 'd16*2', 3], ['Zufallslehre', 'luck+0.1', 5], ['Kritsturm', 'ab3=1'], ['Wahrscheinlichkeit', 'crit=0.02 critx=3', 5], ['Lehre vom Neubeginn', 'rbn+0.2', 5], ['Methodik', 'rcost*2', 5], ['Kollektives Wissen', 'd15*5', 5], ['Erleuchtung', 'rbp+0.5', 5], ['Unendlicher Geist', 'd15*1.5', 0]]),
  { key: 'u', name: 'Grenzenlos', hue: 0, nodes: [['Ewige Energie', 'all*20'], ['Ewige Fülle', 'res*1.3'], ['Ewige Hand', 'click*100'], ['Ewiges Glück', 'luck+0.05']].map(([name, fx], i) => ({ id: 'u' + (i + 1), i: 8, add: 6 + i * 2, name, fx, max: 0 })) },
];
export const R_NODES = Object.fromEntries(RESEARCH.flatMap(b => b.nodes.map(n => [n.id, { ...n, branch: b }])));
export const researchCost = (n, lvl) => 1 + (n.add || 0) + n.i * 1.55 + (n.i > 5 ? (n.i - 5) * .8 : 0) + lvl * (n.max ? .75 : 1.3); // log10

// Bäume: Felder mit Kosten c, Kostenfaktor inc je Stufe, max 0 = endlos
const N = (id, name, fx, cost, max, x, y, req = [], inc = 1.6) => ({ id, name, fx, cost, max, x, y, req, inc });
// Wiedergeburtsbaum: Stamm in der Mitte, fünf Äste. Bezahlt wird mit aktiven Wiedergeburten.
export const LANES = [
  ['klick', 'Klicken', 14, 'click*1000 crit=0.1'], ['bau', 'Produktion', 46, 'all*10000'], ['stamm', 'Wiedergeburt', 158, 'rbn*50'], ['auto', 'Automatik', 205, 'speed*1.25 mgr*2'], ['glueck', 'Glück', 322, 'luck*2 orbx*5'],
].map(([id, name, hue, fx], i) => ({ id, name, hue, fx, i }));
// [id, Name, Wirkung, Kosten, Max, Kostenfaktor, Zusätze]. alt = Entweder-oder, hid = erst sichtbar, wenn diese Felder gekauft sind
// Ab 1 Mio werden die Preise gestreckt (jede Größenordnung zählt dreifach), damit der Baum über mehrere Prestiges reicht
const far = c => (c <= 1e6 ? c : +(1e6 * (c / 1e6) ** 3).toPrecision(2));
const lane = (l, col, list) => list.map(([id, name, fx, cost, max = 1, inc = 1, o = {}], i) => ({ id, name, fx, cost: far(cost), max, inc: cost > 1e6 ? inc ** 2 : inc, lane: l, col, y: i + 1, req: [i ? list[i - 1][0] : 'w0'], ...o }));
const RAW = [
  { id: 'w0', name: 'Erwachen', fx: 'all*3', cost: 5, max: 3, inc: 3, lane: 2, col: 2.5, y: 0, req: [] },
  ...lane(0, 0, [
    ['k1', 'Starker Finger', 'click*5', 8, 3, 4], ['k2', 'Doppelklick', 'dbl=0.1', 60, 5, 4], ['k3', 'Dauerdruck', 'holdc=2', 400, 5, 4], ['k4', 'Treffsicher', 'crit=0.02 critx=5', 3e3, 5, 6], ['k5', 'Kritische Kette', 'chc=1', 5e4],
    ['k6', 'Schnelle Hand', 'cps=0.1', 5e6, 1, 1, { alt: 'k7' }], ['k7', 'Schwere Hand', 'click*100000', 5e6, 1, 1, { alt: 'k6', req: ['k5'] }], ['k8', 'Zweiter Kern', 'core2=1', 1e8, 1, 1, { key: 1, req: ['k6', 'k7'] }], ['k9', 'Doppelte Ekstase', 'eks2=1', 1e10, 1, 1, { key: 1 }], ['k10', 'Goldfinger', 'click*1000000 eks=10', 1e13, 1, 1, { hid: ['k5', 'k9'] }], ['k11', 'Endloser Finger', 'click*5', 1e15, 0, 100, { req: ['k9'] }]]),
  ...lane(1, 1, [
    ['b1', 'Startenergie', 'start=2', 15, 5, 5], ['b2', 'Startanlagen', 'startb=10', 120, 5, 5], ['b3', 'Großeinkauf', 'cost*4', 1e3, 5, 6], ['b4', 'Energieader', 'all*4', 2e4, 6, 10],
    ['b5', 'Blitzstart', 'blitz=1', 1e6, 1, 1, { alt: 'b6' }], ['b6', 'Langer Atem', 'atem=1', 1e6, 1, 1, { alt: 'b5', req: ['b4'] }], ['b7', 'Lieblingsanlage', 'fav=1', 1e8, 1, 1, { key: 1, req: ['b5', 'b6'] }], ['b8', 'Dichtes Netz', 'syn=0.03', 1e9, 5, 10], ['b9', 'Alles oder nichts', 'aon=1', 1e11, 1, 1, { key: 1 }], ['b10', 'Sonnenader', 'all*8', 1e12, 5, 30], ['b11', 'Weltenbauer', 'all*10000 cost*1000', 1e17, 1, 1, { hid: ['b7', 'b9'] }], ['b12', 'Endlose Energie', 'all*4', 1e18, 0, 1000000, { req: ['b10'] }]]),
  ...lane(2, 2, [
    ['w1', 'Verdoppler', 'rbn*2', 25], ['w2', 'Halber Preis I', 'rdis*2', 2e3], ['w3', 'Verfünffacher', 'rbn*5', 2e4], ['w4', 'Rekordbonus', 'rek=1', 2e5], ['w5', 'Verzehnfacher', 'rbn*10', 5e7], ['w6', 'Halber Preis II', 'rdis*2', 1e9], ['w7', 'Verhundertfacher', 'rbn*100', 1e12], ['w8', 'Vorsprung', 'prl=0.01', 1e14, 5, 30, { noG: 1 }], ['w9', 'Vertausendfacher', 'rbn*1000', 1e19], ['w10', 'Vollendung', 'all*4 rbn*5', 1e23, 5, 10000], ['w11', 'Millionenfacher', 'rbn*1000000', 1e40, 1, 1, { key: 1 }]]),
  ...lane(2, 3, [
    ['v1', 'Verdreifacher', 'rbn*3', 400], ['v2', 'Starke Wiedergeburt', 'rbp+0.5', 5e3, 6, 8], ['v3', 'Halber Preis III', 'rdis*2', 1e6], ['v4', 'Mal 25', 'rbn*25', 5e9], ['v5', 'Zeitlupe', 'slow=1', 1e11, 1, 1, { key: 1 }], ['v6', 'Gelöste Bremse', 'brk=0.02', 1e13, 3, 100, { noG: 1 }], ['v7', 'Halber Preis IV', 'rdis*2', 1e15], ['v8', 'Mal 250', 'rbn*250', 1e16], ['v9', 'Erinnerung', 'mem=1', 1e21, 1, 1, { key: 1 }], ['v10', 'Endlose Wiederkehr', 'rbn*1.5', 1e24, 0, 1000]]),
  ...lane(3, 4, [
    ['a1', 'Baumpfleger', 'autosk=1', 10], ['a2', 'Auto-Klicker', 'autocl=2', 150, 5, 4], ['a3', 'Gute Führung', 'mgr+0.4', 1e3, 5, 6], ['a4', 'Funkennetz', 'autoorb=1', 1e4], ['a5', 'Auto-Wiedergeburt', 'autorb=1', 1e5], ['a6', 'Einkauf für alles', 'autoall=1', 1e6], ['a7', 'Auto-Relikte', 'autorel=1', 1e7], ['a8', 'Schlaflos', 'off+0.25 offh=2', 1e8, 5, 8],
    ['a9', 'Fester Bestand', 'keepdu=1', 1e10, 1, 1, { key: 1 }], ['a10', 'Zeitgefühl', 'speed*1.05', 1e11, 5, 10], ['a11', 'Uhrwerk', 'fus*3 speed*1.1', 1e14, 1, 1, { hid: ['a6', 'a9'] }], ['a12', 'Endloser Betrieb', 'mgr+0.5 fus+0.1', 1e15, 0, 100, { req: ['a10'] }]]),
  ...lane(4, 5, [
    ['g1', 'Funkenregen', 'orb=0.2', 12, 5, 4], ['g2', 'Wissensdurst', 'd15*2', 100, 4, 4], ['g3', 'Glückswiedergeburt', 'lrb=0.1', 1e3], ['g4', 'Staubsucher', 'd16*2', 5e3, 4, 5], ['g5', 'Fette Funken', 'orbx*2', 5e4, 3, 8], ['g6', 'Kometenjäger', 'ev=0.5 evp+0.5', 1e7, 1, 1, { alt: 'g7' }], ['g7', 'Schatzgräber', 'luck*1.5', 1e7, 1, 1, { alt: 'g6', req: ['g5'] }],
    ['g8', 'Goldener Durchlauf', 'gold=1', 1e8, 1, 1, { key: 1, req: ['g6', 'g7'] }], ['g9', 'Freies Labor', 'rcost*2', 1e9, 5, 8], ['g10', 'Glückspilz', 'luck+0.2', 1e11, 5, 10], ['g11', 'Hauptgewinn', 'lrb=0.1 luck*2', 1e14, 1, 1, { hid: ['g3', 'g8'] }], ['g12', 'Endloses Glück', 'orbx*1.5 luck+0.05', 1e15, 0, 100, { req: ['g10'] }]]),
];
export const REBIRTH_TREE = RAW;
// Wurzeln: Jedes Prestige lässt unter dem Stamm eine Reihe mit fünf neuen Feldern nachwachsen
const ROOT = [['Tiefe Hand', k => `click*${10 ** Math.min(9, k + 1)}`], ['Tiefe Quelle', k => `all*${5 * 3 ** k}`], ['Tiefer Ursprung', k => `rbn*${1 + k}`], ['Tiefer Takt', () => 'speed*1.04 mgr+0.5'], ['Tiefer Fund', () => 'luck+0.1 d15*2 d16*2']];
const rootC = [];
const rootRow = k => (rootC[k] ??= ROOT.map(([name, f], i) => ({ id: `z${k}${'abcde'[i]}`, name: `${name} ${k}`, fx: f(k), cost: +(20 * 40 ** (k - 1)).toPrecision(2), max: 1, inc: 1, lane: i, col: [0, 1, 2.5, 4, 5][i], y: -k, req: [k > 1 ? `z${k - 1}${'abcde'[i]}` : 'w0'], root: k })));
const listC = [];
export const rebirthNodes = pr => { const n = Math.min(12, pr); return listC[n] ??= [...RAW, ...Array.from({ length: n }, (_, i) => rootRow(i + 1)).flat()]; };
// Geheime Verbindungen zweier Felder
export const LINKS = [
  ['Trommelfeuer', 'k2', 'k3', 'click*50', 'Zwei auf einmal, und nie den Finger heben.'], ['Schneeball', 'b2', 'w3', 'all*100', 'Ein voller Start trifft die Fünf.'], ['Lotterie', 'g3', 'w4', 'rbn*3', 'Glück am Tag des Rekords.'], ['Doppelstern', 'k8', 'g8', 'all*1000 click*1000', 'Zwei Kerne im goldenen Licht.'],
  ['Perpetuum mobile', 'a5', 'v2', 'rbp*2', 'Starke Rückkehr, ganz von selbst.'], ['Funkenflug', 'a4', 'g5', 'orbx*5', 'Das Netz fängt nur die Fetten.'], ['Zeitfalte', 'v5', 'a10', 'speed*1.2', 'Langsam trifft auf Gespür für Zeit.'], ['Vermächtnis', 'v9', 'w9', 'rbn*100', 'Tausend Leben, an die man sich erinnert.'],
].map(([name, a, b, fx, hint], id) => ({ id, name, a, b, fx, hint }));
export const GILD_COST = 50; // Vergolden kostet das 50-Fache der letzten Stufe
// Prestige-Liste: Jedes Prestige schaltet von selbst seine Zeile frei, alle Zeilen wirken zusammen bis zum Aufstieg
const PR_LIST = [
  ['Erster Sprung', 'rbn*2 all*3 keepmgr=1'],
  ['Selbstläufer', 'autorb=1 rbn*5 keepunl=1'],
  ['Treue Helfer', 'keepauto=1 rbn*10 all*10'],
  ['Ewiges Wissen', 'keeprs=1 rbn*20 all*100 start=6'],
  ['Eiserne Werkstatt', 'keepmc=1 rbn*50 fus*3 speed*1.2'],
  ['Prestige von selbst', 'autopr=1 rbn*100 all*10000'],
  ['Steiler Anstieg', 'prx=0.05 rbn*200 all*100000'],
  ['Weltensaat', 'uni*5 rbn*500 all*1000000'],
  ['Zeitherrschaft', 'speed*1.5 off*3 offh=48 rbn*1000'],
  ['Krone des Prestige', 'prm*1000000 rbn*10000 start=12'],
];
const PR_MORE = [ // danach endlos im Wechsel, jede Runde stärker
  ['Sternenmeer', k => `rbn*1e${k + 3} rbp*${k + 2}`], ['Energieozean', k => `all*1e${3 * k + 6} start=3`], ['Glanz', k => `prm*1e${2 * k + 4} prx=0.02`],
  ['Fusionsmeister', k => `fus*${k + 2} all*1e${2 * k + 5}`], ['Sternenernte', k => `uni*${k + 2} luck*1.5 rbn*1e${k + 3}`],
];
const prCache = [];
export const prestigeRow = n => (prCache[n] ??= n <= PR_LIST.length ? { n, name: PR_LIST[n - 1][0], fx: PR_LIST[n - 1][1] } : (() => { const i = n - PR_LIST.length - 1, k = Math.floor(i / 5) + 1, [name, f] = PR_MORE[i % 5]; return { n, name: `${name} ${k}`, fx: f(k) }; })());
// Prestige-Baum: zusätzlich zur Liste. Jedes Prestige gibt so viele Punkte wie seine Nummer, ein Aufstieg setzt ihn zurück
export const PR_TREE = [
  N('p0', 'Krone des Neubeginns', 'all*5', 1, 1, 3, 0),
  N('p1', 'Schwere Hände', 'click*100', 1, 3, 1, 1, ['p0']), N('p2', 'Viele Leben', 'rbn*3', 2, 3, 3, 1, ['p0']), N('p3', 'Volle Lager', 'res*1.5', 1, 3, 5, 1, ['p0']),
  N('p4', 'Quell der Elemente', 'ess*1.4', 2, 3, 0, 2, ['p1']), N('p5', 'Guter Start', 'start=2', 2, 3, 2, 2, ['p1', 'p2']), N('p6', 'Tiefe Wurzeln', 'rbp+0.5', 3, 3, 4, 2, ['p2', 'p3']), N('p7', 'Weltensammler', 'mat*1.5', 2, 3, 6, 2, ['p3']),
  N('p8', 'Riesentöter', 'bos*1.5', 3, 3, 1, 3, ['p4', 'p5']), N('p9', 'Eile der Äonen', 'speed*1.05', 3, 3, 3, 3, ['p5', 'p6']), N('p10', 'Weltmarkt', 'cost*1000', 3, 3, 5, 3, ['p6', 'p7']),
  N('p11', 'Sonnenkrone', 'all*30', 5, 3, 2, 4, ['p8', 'p9']), N('p12', 'Stern des Glücks', 'luck*1.2', 4, 3, 4, 4, ['p9', 'p10']),
  N('p13', 'Endloser Glanz', 'prm*100', 8, 0, 3, 5, ['p11', 'p12'], 1.3),
];
export const ASC_TREE = [
  N('a0', 'Höhere Sicht', 'all*1000', 1, 0, 3, 0, [], 1.5),
  N('a1', 'Reiner Geist', 'prm*1000', 1, 5, 1, 1, ['a0']), N('a2', 'Sternengedächtnis', 'keepmgr=1 keepauto=1', 2, 1, 3, 1, ['a0']), N('a3', 'Weltenwanderer', 'uni*2', 1, 5, 5, 1, ['a0']),
  N('a4', 'Vielfache Leben', 'rbp*3 rbc*10', 2, 5, .5, 2, ['a1']), N('a5', 'Offenes Archiv', 'keeprs=1 keepunl=1', 3, 1, 3, 2, ['a2']), N('a6', 'Sternenglück', 'luck*1.5', 2, 5, 5.5, 2, ['a3']),
  N('a7', 'Zeitlos', 'speed*1.15', 3, 5, 1, 3, ['a4', 'a5']), N('a8', 'Prestigestrom', 'prx=0.02', 3, 5, 5, 3, ['a5', 'a6']),
  N('a9', 'Schöpfer', 'ascm*100', 5, 0, 3, 4, ['a7', 'a8'], 1.5),
  N('a10', 'Kernmeister', 'ess*1.5 bos*1.5', 3, 5, 1, 5, ['a9']), N('a11', 'Weltenformer', 'mat*2', 3, 5, 3, 5, ['a9']), N('a12', 'Eiserne Ketten', 'chn*2 fus*2', 3, 5, 5, 5, ['a9']),
  N('a13', 'Jenseits', 'all*1000 speed*1.03', 8, 0, 3, 6, ['a10', 'a11', 'a12'], 1.5),
];

// Früherer Wiedergeburtsbaum: [Kosten, Kostenfaktor]. Ältere Stände bekommen alles erstattet.
export const RETIRED = { r2: [3, 1.8], r12: [10, 1.6], r21: [60, 1.8], r26: [90, 1.6], r0: [5, 3], r1: [10, 4], x2: [25, 1.6], r3: [20, 4], r4: [100, 5], r5: [200, 5], r6: [250, 5], r7: [200, 5], r8: [200, 5], r9: [2e3, 6], r10: [2e3, 6], r11: [5e4, 1.6], x5: [2e4, 1.6], r13: [3e3, 6], r14: [1e5, 8], r15: [1e5, 1.6], r16: [2e5, 8], r17: [1e5, 8], r18: [1e5, 8], r19: [5e6, 10], r20: [1e7, 1.6], x10: [5e7, 1.6], r22: [5e6, 10], r23: [5e6, 10], r24: [1e9, 20], r25: [1e10, 1.6], x100: [1e12, 1.6], r27: [1e12, 8], r28: [1e15, 1000] };
