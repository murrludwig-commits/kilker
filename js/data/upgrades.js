// Allgemeine Upgrades. cur 0 = Urenergie, sonst Abteilungsressource. c = log10 Startkosten, g = Kostenfaktor je Stufe, max 0 = unbegrenzt
const U = (id, cat, name, fx, cur, c, g, max = 0, need = null) => ({ id, cat, name, fx, cur, c, g, max, need });
export const UP_CATS = ['Klick', 'Energie', 'Produktion', 'Maschinen', 'Kosten', 'Kritisch', 'Zeit und Offline', 'Automatisierung', 'Relikte', 'Reset-Boni', 'Universum', 'Global'];
export const UPGRADES = [
  U('c1', 'Klick', 'Funkenschlag', 'click*2', 0, 1.7, 14),
  U('c2', 'Klick', 'Impulsverstärker', 'cps=0.01', 0, 3, 12, 20),
  U('c3', 'Klick', 'Teilchenfinger', 'click*4', 2, 2.5, 30),
  U('c4', 'Klick', 'Kernspaltungsgriff', 'cps=0.02', 3, 5, 60, 15),
  U('e1', 'Energie', 'Energieverdichtung', 'all*1.4', 0, 2.3, 12),
  U('e2', 'Energie', 'Quantenfluss', 'all*2', 0, 6, 1000),
  U('e3', 'Energie', 'Plasmaresonanz', 'd1*3', 0, 9, 3e5),
  U('e4', 'Energie', 'Vakuumpolarisation', 'all*1.25', 2, 3, 15, 100),
  U('p1', 'Produktion', 'Fertigungstakt', 'res*1.4', 0, 7, 500),
  U('p2', 'Produktion', 'Synergienetz', 'syn=0.02', 0, 10, 1e4, 20),
  U('p3', 'Produktion', 'Meilensteinprägung', 'ms=0.02', 0, 14, 1e5, 20),
  U('p4', 'Produktion', 'Reaktionskette', 'chn+0.15', 5, 4, 12, 50),
  U('m1', 'Maschinen', 'Präzisionslager', 'fus+0.1', 7, 2.5, 5, 100),
  U('m2', 'Maschinen', 'Fabrikverbund', 'd7*1.5 d8*1.5', 6, 4, 9),
  U('k1', 'Kosten', 'Massenfertigung', 'cost*1.2', 0, 8, 1000, 60),
  U('k2', 'Kosten', 'Verhandlungskunst', 'ucost*1.2', 4, 4.5, 12, 40),
  U('k3', 'Kosten', 'Laborpartnerschaft', 'rcost*1.15', 15, 3, 9, 30),
  U('r1', 'Kritisch', 'Instabile Isotope', 'crit=0.01', 3, 3, 9, 25),
  U('r2', 'Kritisch', 'Kritische Masse', 'critx=2', 4, 3.5, 9, 60),
  U('z1', 'Zeit und Offline', 'Nachtschicht', 'off+0.1', 0, 7, 200, 20),
  U('z2', 'Zeit und Offline', 'Zeitreserve', 'offh=1', 0, 9, 300, 24),
  U('z3', 'Zeit und Offline', 'Zeitdehnung', 'speed*1.02', 17, 3, 20, 25),
  U('a1', 'Automatisierung', 'Führungsseminar', 'mgr+0.1', 8, 2.5, 4, 100),
  U('a2', 'Automatisierung', 'Schwarmsteuerung', 'd8*2', 7, 4, 12, 50),
  U('l1', 'Relikte', 'Goldener Pinsel', 'luck+0.05', 16, 3, 5, 40),
  U('l2', 'Relikte', 'Ausgrabungslizenz', 'd16*1.5', 6, 5, 14),
  U('s1', 'Reset-Boni', 'Seelenanker', 'rbn+0.1', 9, 4, 8, 50, ['rb', 1]),
  U('s2', 'Reset-Boni', 'Prestigeglanz', 'prm*1.5', 12, 4, 40, 40, ['pr', 1]),
  U('s3', 'Reset-Boni', 'Aufstiegswind', 'ascm*1.5', 24, 4, 50, 40, ['asc', 1]),
  U('u1', 'Universum', 'Weltenbrücke', 'uni+0.1', 13, 4, 10, 100, ['pr', 2]),
  U('g1', 'Global', 'Harmonie der Sphären', 'all*3 res*1.2', 0, 18, 1e8),
  U('g2', 'Global', 'Kosmische Konstante', 'all*10', 0, 40, 1e20),
  U('g3', 'Global', 'Omega-Gleichung', 'all*2 speed*1.01', 26, 4, 30, 100, ['asc', 2]),
];

// Verborgene Kombinationen: aktiv, solange beide Stufen erreicht sind
export const COMBOS = [
  ['Lichtbogen', 'c1', 10, 'e1', 10, 'all*2'], ['Quantenfinger', 'c2', 10, 'e2', 5, 'click*25'], ['Kaltfusion', 'e2', 10, 'r1', 10, 'all*5'],
  ['Goldgräber', 'l1', 10, 'k1', 10, 'luck+0.5'], ['Perpetuum mobile', 'z1', 10, 'a1', 10, 'off+1'], ['Domino', 'p4', 10, 'p1', 15, 'chn*2'],
  ['Weltmaschine', 'm1', 20, 'a2', 10, 'fus*2'], ['Goldener Schnitt', 'p2', 20, 'p3', 20, 'all*1000'], ['Schneller als Licht', 'z3', 15, 'c4', 10, 'speed*1.1'], ['Seelenspiegel', 's1', 20, 's2', 10, 'rbp*2'],
].map(([name, a, al, b, bl, fx], i) => ({ id: i, name, a, al, b, bl, fx }));

// Produktionsketten: verarbeiten Ressourcen in Chargen
export const CHAINS = [
  ['Kernsynthese', [2, 3], 'all+0.1'], ['Wasserkreislauf', [3, 4], 'd5+0.2 d15+0.1'], ['Kunststofflinie', [4, 5], 'res+0.05'], ['Sternstahl', [5, 6], 'fus+0.05'],
  ['Roboterwerk', [6, 7], 'mgr+0.05 d8+0.1'], ['Mondkolonie', [7, 9], 'all+0.15'], ['Sonnensegel', [9, 10], 'speed+0.004'], ['Galaktischer Handel', [10, 11], 'all+0.2 cost+0.1'],
  ['Hawking-Ernte', [11, 12], 'rbn+0.03'], ['Raumzeitweberei', [12, 13], 'all+0.3'], ['Genesis-Projekt', [21, 9], 'res+0.15'], ['Portalnetz', [14, 24], 'uni+0.05'],
].map(([name, inp, fx], i) => ({ id: i, name, inp, fx }));

// Maschinenwerkstatt: drei gleiche Maschinen verschmelzen zur nächsten Stufe
export const MACHINES = [
  ['Impulsgenerator', 'all', 46], ['Klickhammer', 'click', 14], ['Denkapparat', 'd15', 200], ['Staubsieb', 'd16', 300], ['Ressourcenpumpe', 'res', 130], ['Sparventil', 'cost', 172],
  ['Teilefräse', 'd7', 210], ['Kernwickler', 'd8', 188], ['Nachtspeicher', 'off', 248], ['Glücksrad', 'luck', 322],
].map(([name, t, hue], i) => ({ id: i, name, t, hue }));
export const M_VAL = { all: .2, click: .5, d15: .2, d16: .15, res: .1, cost: .2, d7: .15, d8: .15, off: .03, luck: .03 };
export const RECIPES = [ // geheime Fusionen zweier verschiedener Maschinen ab Stufe 4
  [0, 1, 'Gewitterfaust', 'all*4 click*20'], [2, 3, 'Orakelmaschine', 'd15*4 d16*3'], [4, 5, 'Füllhorn', 'res*2 cost*10'], [6, 7, 'Fabrikgehirn', 'fus*1.5 mgr*1.5'],
  [8, 0, 'Dauerläufer', 'off*1.5 all*3'], [9, 3, 'Schicksalswaage', 'luck*1.6'], [1, 9, 'Jackpot-Presse', 'critx=25'], [2, 7, 'Künstliche Muse', 'rcost*5 syn=0.05'],
].map(([a, b, name, fx], i) => ({ id: i, a, b, name, fx }));

export const ABILITIES = [
  { id: 1, name: 'Überladung', text: 'Produktion ×5 für 20 Sekunden', cd: 180, dur: 20, fx: 'all*5' },
  { id: 2, name: 'Zeitsprung', text: 'Sofort 5 Minuten Produktion', cd: 900 },
  { id: 3, name: 'Kritsturm', text: 'Kritische Chance +100 % für 15 Sekunden', cd: 240, dur: 15, fx: 'crit=1' },
  { id: 4, name: 'Kostenkollaps', text: 'Anlagenkosten ÷100 für 10 Sekunden', cd: 600, dur: 10, fx: 'cost*100' },
  { id: 5, name: 'Kometenruf', text: 'Ruft sofort einen Kometen', cd: 420 },
];

// Kosmisches Wetter wechselt alle 15 Minuten
export const WEATHER = [
  ['Ruhiger Äther', 'all+0.1'], ['Sonnensturm', 'd10*3 all+0.25'], ['Meteoritenschauer', 'ev=1'], ['Denkfenster', 'd15*2'], ['Staubwirbel', 'd16*2'], ['Polarlicht', 'click*3'],
  ['Gezeitenflut', 'res*1.5'], ['Goldene Stunde', 'luck+0.3'], ['Raumverwerfung', 'speed*1.1'], ['Baukonjunktur', 'cost*5'], ['Kernbeben', 'd7*2 d8*2'], ['Quantennebel', 'crit=0.1'],
];

// Naturgesetze: nach jeder Wiedergeburt wählt man eines von dreien, es prägt den ganzen Durchlauf
export const LAWS = [
  ['Blitzhände', 'Klickkraft ×25, jeder Klick bringt zusätzlich 5 % der Sekundenproduktion', 'click*25 cps=0.05', 46], ['Größenwahn', 'Meilensteine 40 % stärker, Anlagen kosten ×10', 'ms=0.4 cost*0.1', 14],
  ['Sparsames All', 'Anlagen kosten ein Tausendstel, Urenergie halbiert', 'cost*1000 all*0.5', 172], ['Denkerlauf', 'Forschungspunkte ×6, Urenergie −30 %', 'd15*6 all*0.7', 200], ['Goldgräber', 'Reliktstaub ×5, Reliktglück +50 %', 'd16*5 luck+0.5', 300],
  ['Zeitraffer', 'Alles läuft 50 % schneller', 'speed*1.5', 248], ['Kettenbrief', 'Ketten wirken dreifach, Ressourcen +50 %', 'chn+2 res*1.5', 96], ['Einsame Energie', 'Energieproduktion ×8, andere Ressourcen −70 %', 'all*8 res*0.3', 38],
  ['Alles hängt zusammen', 'Synergien aller Abteilungen +30 %', 'syn=0.3', 130], ['Würfelnder Gott', 'Kritische Chance +25 %, Multiplikator +10', 'crit=0.25 critx=10', 355], ['Kometenregen', 'Kometen viermal so oft und 50 % stärker', 'ev=3 evp+0.5', 28],
  ['Seelenlauf', 'Doppelt so viele Wiedergeburten, Urenergie halbiert', 'rbn*2 all*0.5', 280], ['Fabrikherz', 'Maschinenteile und Steuerkerne ×5', 'd7*5 d8*5', 210], ['Rohstoffrausch', 'Alle Ressourcen ×4', 'res*4', 112],
  ['Glühender Kern', 'Kernfunken doppelt so oft, Ekstase 15 Sekunden länger', 'orb=1 eks=15', 8], ['Alles oder nichts', 'Urenergie ×15, offline fast kein Ertrag', 'all*15 off*0.1', 322],
].map(([name, text, fx, hue], id) => ({ id, name, text, fx, hue }));
