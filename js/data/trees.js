// Forschung (6 Zweige zu 10 Knoten), Fertigkeitsbäume für Wiedergeburt, Prestige und Aufstieg
const branch = (key, name, hue, list) => ({ key, name, hue, nodes: list.map(([n, fx, max = 1], i) => ({ id: key + (i + 1), i, name: n, fx, max })) });
export const RESEARCH = [
  branch('e', 'Energetik', 46, [['Energieerhaltung', 'all*2', 3], ['Wärmelehre', 'all*3', 3], ['Überladungstheorie', 'ab1=1'], ['Feldgleichungen', 'd1*5', 5], ['Supraleitung', 'all*4', 5], ['Kernfusion', 'all*8', 5], ['Nullpunktfeld', 'cost*10', 5], ['Stringharmonik', 'syn=0.03', 5], ['Vakuumenergie', 'all*50', 5], ['Unendliche Quelle', 'all*3', 0]]),
  branch('m', 'Materie', 14, [['Atommodell', 'd2*3 d3*3', 3], ['Periodensystem', 'd4*3 d5*3', 3], ['Werkstoffkunde', 'd6*4', 3], ['Katalyse', 'res*1.5', 5], ['Nanotechnik', 'cost*5', 5], ['Kettenoptimierung', 'chn+0.25', 5], ['Exotische Materie', 'res*2', 5], ['Femtochemie', 'd5*10 d6*10', 5], ['Strukturformel', 'ms=0.05', 5], ['Ewiges Isotop', 'res*1.4', 0]]),
  branch('t', 'Technik', 200, [['Getriebelehre', 'd7*2', 3], ['Regelungstechnik', 'd8*2', 3], ['Klickergonomie', 'click*10', 3], ['Führungslehre', 'mgr+0.25', 5], ['Kostenkollaps', 'ab4=1'], ['Fusionsschweißen', 'fus+0.25', 5], ['Maschinenbewusstsein', 'd7*5 d8*5', 3], ['Selbstreplikation', 'cost*20', 5], ['Perfekte Fertigung', 'fus*1.5', 5], ['Technik ohne Grenzen', 'fus+0.1', 0]]),
  branch('z', 'Zeit', 248, [['Schichtplan', 'off+0.2 offh=2', 3], ['Zeitsprung', 'ab2=1'], ['Taktverkürzung', 'speed*1.05', 3], ['Langzeitspeicher', 'offh=4', 4], ['Relativität', 'speed*1.05', 5], ['Kurze Pausen', 'cool=0.08', 5], ['Nachtwache', 'off+0.3', 5], ['Zeitkristallzucht', 'd17*5', 5], ['Gestauchte Ära', 'speed*1.08', 5], ['Ewiger Moment', 'speed+0.01', 0]]),
  branch('k', 'Kosmologie', 262, [['Teleskop', 'ev=0.15', 3], ['Planetenkunde', 'd9*4', 3], ['Sternatlas', 'd10*4', 3], ['Galaxiendynamik', 'd11*5', 3], ['Kometenruf', 'ab5=1'], ['Ereignishorizont', 'd12*5 evp+0.2', 5], ['Kosmische Inflation', 'all*20', 5], ['Dunkle Energie', 'd19*10 d20*10', 5], ['Multiversumstheorie', 'uni+0.2', 5], ['Kosmische Expansion', 'uni+0.05', 0]]),
  branch('g', 'Geist', 322, [['Neugier', 'd15*2', 3], ['Archäologie', 'd16*2', 3], ['Zufallslehre', 'luck+0.1', 5], ['Kritsturm', 'ab3=1'], ['Wahrscheinlichkeit', 'crit=0.02 critx=3', 5], ['Seelenkunde', 'rbn+0.2', 5], ['Methodik', 'rcost*2', 5], ['Kollektives Wissen', 'd15*5', 5], ['Erleuchtung', 'rbp+0.5', 5], ['Unendlicher Geist', 'd15*1.5', 0]]),
];
export const R_NODES = Object.fromEntries(RESEARCH.flatMap(b => b.nodes.map(n => [n.id, { ...n, branch: b }])));
export const researchCost = (n, lvl) => 1 + n.i * 1.55 + (n.i > 5 ? (n.i - 5) * .8 : 0) + lvl * (n.max ? .75 : 1.3); // log10

// Bäume: [id, Name, Effekt, Kosten, Max, x, y, Vorgänger]; Kosten steigen je Stufe um den Faktor inc
const N = (id, name, fx, cost, max, x, y, req = [], inc = 1.6) => ({ id, name, fx, cost, max, x, y, req, inc });
// Bezahlt wird mit den Wiedergeburten selbst, deshalb wachsen die Preise in Größenordnungen
export const REBIRTH_TREE = [
  N('r0', 'Erwachen', 'all*3', 5, 3, 3, 0, [], 3),
  N('r1', 'Frische Funken', 'click*5', 10, 3, 1, 1, ['r0'], 4), N('x2', 'Zwillingsseele', 'rbn*2', 25, 1, 3, 1, ['r0']), N('r3', 'Erinnerung', 'd15*2', 20, 4, 5, 1, ['r0'], 4),
  N('r4', 'Schneller Start', 'start=2', 100, 5, 0, 2, ['r1'], 5), N('r5', 'Sturmklick', 'cps=0.02', 200, 5, 1.5, 2, ['r1'], 5), N('r6', 'Seelenernte', 'rbn+0.25', 250, 5, 3, 2, ['x2'], 5), N('r7', 'Staubgedächtnis', 'd16*2', 200, 4, 4.5, 2, ['r3'], 5), N('r8', 'Lehrjahre', 'rcost*2', 200, 5, 6, 2, ['r3'], 5),
  N('r9', 'Sparsamkeit', 'cost*4', 2e3, 5, 0, 3, ['r4'], 6), N('r10', 'Kritische Seele', 'crit=0.02 critx=5', 2e3, 5, 1.5, 3, ['r5'], 6), N('r11', 'Seelenstrom', 'rbpas=0.1', 5e4, 1, 3, 3, ['r6']), N('x5', 'Seelenschwarm', 'rbn*5', 2e4, 1, 4.5, 3, ['r7']), N('r13', 'Kernwissen', 'd7*2 d8*2', 3e3, 5, 6, 3, ['r8'], 6),
  N('r14', 'Energieseele', 'all*5', 1e5, 6, 0, 4, ['r9'], 8), N('r15', 'Auto-Wiedergeburt', 'autorb=1', 1e5, 1, 1.5, 4, ['r10']), N('r16', 'Starke Wiedergeburt', 'rbp+0.5', 2e5, 6, 3, 4, ['r11'], 8), N('r17', 'Schlaflos', 'off+0.25 offh=2', 1e5, 5, 4.5, 4, ['x5'], 8), N('r18', 'Maschinenseele', 'fus+0.3', 1e5, 6, 6, 4, ['r13'], 8),
  N('r19', 'Tiefe Synergie', 'syn=0.03', 5e6, 5, 0, 5, ['r14'], 10), N('r20', 'Beständigkeit', 'keepup=1', 1e7, 1, 1.5, 5, ['r15']), N('x10', 'Seelenflut', 'rbn*10', 5e7, 1, 3, 5, ['r16']), N('r22', 'Zeitgefühl', 'speed*1.05', 5e6, 5, 4.5, 5, ['r17'], 10), N('r23', 'Leitstern', 'mgr+0.4', 5e6, 6, 6, 5, ['r18'], 10),
  N('r24', 'Sonnenseele', 'all*25', 1e9, 5, .7, 6, ['r19', 'r20'], 20), N('r25', 'Kreislauf ohne Ende', 'rbpas=0.15', 1e10, 1, 3, 6, ['x10']), N('x100', 'Seelenlawine', 'rbn*100', 1e12, 1, 5.3, 6, ['r22', 'r23']),
  N('r27', 'Seele des Kosmos', 'all*4 rbn+0.05', 1e12, 0, 3, 7, ['r24', 'r25', 'x100'], 8),
  N('r28', 'Vollendete Seele', 'all*10 rbn*5', 1e15, 5, 3, 8, ['r27'], 1000),
];
// Prestige-Liste: Jedes Prestige schaltet von selbst seine Zeile frei, alle Zeilen wirken zusammen bis zum Aufstieg
const PR_LIST = [
  ['Erster Sprung', 'rbn*2 all*10 keepmgr=1'],
  ['Selbstläufer', 'autorb=1 rbn*5 keepunl=1'],
  ['Strom der Seelen', 'rbpas=0.1 rbn*10 keepauto=1'],
  ['Ewiges Wissen', 'keeprs=1 rbn*20 all*100 start=6'],
  ['Eiserne Werkstatt', 'keepmc=1 rbn*50 fus*3 speed*1.2'],
  ['Prestige von selbst', 'autopr=1 rbn*100 all*10000'],
  ['Reißender Strom', 'rbpas=0.15 rbn*200 prx=0.05'],
  ['Weltensaat', 'uni*5 rbn*500 all*1000000'],
  ['Zeitherrschaft', 'speed*1.5 off*3 offh=48 rbn*1000'],
  ['Krone des Prestige', 'prm*1000000 rbn*10000 start=12'],
];
const PR_MORE = [ // danach endlos im Wechsel, jede Runde stärker
  ['Seelenmeer', k => `rbn*1e${k + 3} rbp*${k + 2}`], ['Energieozean', k => `all*1e${3 * k + 6} start=3`], ['Glanz', k => `prm*1e${2 * k + 4} prx=0.02`],
  ['Fusionsmeister', k => `fus*${k + 2} all*1e${2 * k + 5}`], ['Sternenernte', k => `uni*${k + 2} luck*1.5 rbn*1e${k + 3}`],
];
const prCache = [];
export const prestigeRow = n => (prCache[n] ??= n <= PR_LIST.length ? { n, name: PR_LIST[n - 1][0], fx: PR_LIST[n - 1][1] } : (() => { const i = n - PR_LIST.length - 1, k = Math.floor(i / 5) + 1, [name, f] = PR_MORE[i % 5]; return { n, name: `${name} ${k}`, fx: f(k) }; })());
export const ASC_TREE = [
  N('a0', 'Höhere Sicht', 'all*1000', 1, 0, 3, 0, [], 1.5),
  N('a1', 'Reiner Geist', 'prm*1000', 1, 5, 1, 1, ['a0']), N('a2', 'Sternengedächtnis', 'keepmgr=1 keepauto=1', 2, 1, 3, 1, ['a0']), N('a3', 'Weltenwanderer', 'uni*2', 1, 5, 5, 1, ['a0']),
  N('a4', 'Vielfache Seelen', 'rbp*3 rbc*10', 2, 5, .5, 2, ['a1']), N('a5', 'Offenes Archiv', 'keeprs=1 keepunl=1', 3, 1, 3, 2, ['a2']), N('a6', 'Sternenglück', 'luck*1.5', 2, 5, 5.5, 2, ['a3']),
  N('a7', 'Zeitlos', 'speed*1.15', 3, 5, 1, 3, ['a4', 'a5']), N('a8', 'Prestigestrom', 'prx=0.02', 3, 5, 5, 3, ['a5', 'a6']),
  N('a9', 'Schöpfer', 'ascm*100', 5, 0, 3, 4, ['a7', 'a8'], 1.5),
];

// Entfernte Knoten: [Kosten, Kostenfaktor], beim Laden älterer Stände werden sie erstattet
export const RETIRED = { rt: { r2: [3, 1.8], r12: [10, 1.6], r21: [60, 1.8], r26: [90, 1.6] } };
