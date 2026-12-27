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
export const PRESTIGE_TREE = [
  N('p0', 'Prestigekern', 'all*10 res*2', 1, 3, 3, 0),
  N('p1', 'Treue Belegschaft', 'keepmgr=1', 2, 1, .5, 1, ['p0']), N('p2', 'Schnelle Seelen', 'rbn*2', 2, 5, 3, 1, ['p0']), N('p3', 'Forschergeist', 'd15*10', 2, 4, 5.5, 1, ['p0']),
  N('p4', 'Offene Türen', 'keepunl=1', 4, 1, 0, 2, ['p1']), N('p5', 'Maschinengedächtnis', 'keepauto=1', 4, 1, 1.5, 2, ['p1']), N('p6', 'Seelenverbund', 'rbc*5 rbp*2', 4, 5, 3, 2, ['p2']), N('y2', 'Doppeltes Erwachen', 'rbn*2', 4, 1, 4.5, 2, ['p3']), N('p8', 'Ewiges Wissen', 'keeprs=1', 14, 1, 6, 2, ['p3']),
  N('p9', 'Startkapital', 'start=6', 5, 5, 0, 3, ['p4']), N('p10', 'Werkschutz', 'keepmc=1', 8, 1, 1.5, 3, ['p5']), N('p11', 'Glanz', 'prm*4', 6, 6, 3, 3, ['p6']), N('y5', 'Chor der Seelen', 'rbn*5', 15, 1, 4.5, 3, ['y2']), N('p13', 'Laborstadt', 'rcost*20', 8, 5, 6, 3, ['p8']),
  N('p14', 'Energieozean', 'all*100', 10, 5, 0, 4, ['p9']), N('p15', 'Fusionsmeister', 'fus*2', 12, 5, 1.5, 4, ['p10']), N('p16', 'Höherer Exponent', 'prx=0.03', 15, 5, 3, 4, ['p11'], 1.8), N('p17', 'Weltensaat', 'uni+0.5', 12, 6, 4.5, 4, ['y5']), N('p18', 'Zeitherrschaft', 'speed*1.1', 14, 5, 6, 4, ['p13']),
  N('y10', 'Seelenmeer', 'rbn*10', 50, 1, .7, 5, ['p14', 'p15']), N('p20', 'Auto-Prestige', 'autopr=1', 40, 1, 3, 5, ['p16']), N('p21', 'Ewige Ernte', 'off*1.5 offh=24', 20, 4, 5.3, 5, ['p17', 'p18']),
  N('p22', 'Kernregen', 'pp+0.25', 25, 6, 2, 6, ['y10', 'p20']), N('y100', 'Ewige Wiederkehr', 'rbn*100', 150, 1, 4, 6, ['p20', 'p21']),
  N('p24', 'Krone des Prestige', 'all*1000', 60, 0, 3, 7, ['p22', 'y100'], 1.5),
];
export const ASC_TREE = [
  N('a0', 'Höhere Sicht', 'all*1000', 1, 0, 3, 0, [], 1.5),
  N('a1', 'Reiner Geist', 'pp+0.5', 1, 5, 1, 1, ['a0']), N('a2', 'Sternengedächtnis', 'keepmgr=1 keepauto=1', 2, 1, 3, 1, ['a0']), N('a3', 'Weltenwanderer', 'uni*2', 1, 5, 5, 1, ['a0']),
  N('a4', 'Vielfache Seelen', 'rbp*3 rbc*10', 2, 5, .5, 2, ['a1']), N('a5', 'Offenes Archiv', 'keeprs=1 keepunl=1', 3, 1, 3, 2, ['a2']), N('a6', 'Sternenglück', 'luck*1.5', 2, 5, 5.5, 2, ['a3']),
  N('a7', 'Zeitlos', 'speed*1.15', 3, 5, 1, 3, ['a4', 'a5']), N('a8', 'Prestigestrom', 'prx=0.02', 3, 5, 5, 3, ['a5', 'a6']),
  N('a9', 'Schöpfer', 'ascm*100', 5, 0, 3, 4, ['a7', 'a8'], 1.5),
];

// Entfernte Knoten: [Kosten, Kostenfaktor], beim Laden älterer Stände werden sie erstattet
export const RETIRED = { rt: { r2: [3, 1.8], r12: [10, 1.6], r21: [60, 1.8], r26: [90, 1.6] }, pt: { p7: [4, 1.6], p12: [8, 1.6], p19: [20, 1.6], p23: [25, 1.6] } };
