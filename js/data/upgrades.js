// Produktionsketten, Maschinen, Fähigkeiten, Wetter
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
