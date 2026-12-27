// Sechs gestaltete Universen, danach unbegrenzt erzeugte. bg/ink/... sind Farbwerte der Oberfläche.
const pal = (bg, panel, line, a, b, neb) => ({ bg, panel, line, a, b, neb });
const V = (name, cur, sub, mech, p, machines, techs, challenges) => ({ name, cur, sub, mech, pal: p, machines, techs, challenges });
const HAND = [
  V('Erstes Licht', 'Urfunken', 'Ein junges, warmes Universum. Hier lernst du zu erschaffen.', 'spark', pal('#06191d', '#0d272c', '#1e444a', '#ffcf5c', '#ff6b6b', ['#0f5a5a', '#7a2f46', '#a0702a']),
    ['Funkenfänger', 'Lichtweber', 'Blitzableiter', 'Ursonne'],
    [['Lichtlehre', 'all*3', 10], ['Funkenflug', 'uni+0.25', 20], ['Blitzhand', 'click*10', 10], ['Selbstentladung', 'mauto=1', 1], ['Lichtspeicher', 'off+0.2', 10], ['Ewiges Leuchten', 'all*1.5', 0]],
    [['Stille Hände', 'Klicken bringt nichts', { noClick: 1 }], ['Teure Zeiten', 'Anlagenkosten ×1.000.000', { cost: 6 }], ['Nur die Wurzeln', 'Nur die ersten vier Bereiche', { maxDept: 4 }]]),
  V('Kryon', 'Kältekristalle', 'Ein gefrorener Kosmos. Energie lässt sich einfrieren und später auftauen.', 'frost', pal('#0b1a2b', '#13283e', '#2a4a68', '#a9e8ff', '#ff9e7a', ['#1c5f86', '#3b3f8f', '#6fb7c9']),
    ['Eiskeimling', 'Frostturbine', 'Gletscherwerk', 'Kryostern'],
    [['Kristallgitter', 'all*10', 10], ['Eisadern', 'uni+0.3', 20], ['Kalte Logik', 'd15*5', 10], ['Dauerfrost', 'mauto=1', 1], ['Winterschlaf', 'off+0.3 offh=6', 10], ['Ewiges Eis', 'all*2', 0]],
    [['Ohne Skilltree', 'Der Urenergie-Skilltree ist gesperrt', { noUp: 1 }], ['Eiszeit', 'Produktion wird halbiert (Exponent −10 %)', { exp: .9 }], ['Kältestarre', 'Klicken bringt nichts, Kosten ×1 Mio.', { noClick: 1, cost: 6 }]]),
  V('Vulkanis', 'Magmaherzen', 'Alles glüht. Wer mehr Hitze wagt, gewinnt mehr oder brennt durch.', 'heat', pal('#210c0c', '#351616', '#5e2a22', '#ffb03a', '#ff5230', ['#8a2415', '#b5541a', '#4d1430']),
    ['Glutnest', 'Lavapumpe', 'Schmiedeschlot', 'Kernbrand'],
    [['Glutlehre', 'all*25', 10], ['Magmaströme', 'uni+0.35', 20], ['Schmiedefeuer', 'fus+0.5', 10], ['Thermostat', 'mauto=1', 1], ['Erstarrte Zeit', 'speed*1.03', 10], ['Ewige Glut', 'all*3', 0]],
    [['Nackter Fels', 'Relikte wirken nicht', { noRelic: 1 }], ['Hitzewand', 'Exponent −15 %', { exp: .85 }], ['Schlackeberg', 'Nur die ersten sechs Bereiche, Kosten ×1 Mio.', { maxDept: 6, cost: 6 }]]),
  V('Symphonia', 'Klangperlen', 'Raum aus Schwingung. Triff den Takt und die Resonanz wächst.', 'reso', pal('#1c0f26', '#2d1a3a', '#533465', '#ffd0ec', '#5ff0c0', ['#7a2c7d', '#2b6f7a', '#a84a6c']),
    ['Stimmgabel', 'Obertonorgel', 'Sphärenharfe', 'Weltorchester'],
    [['Harmonielehre', 'all*50', 10], ['Echo', 'uni+0.4', 20], ['Gleichklang', 'syn=0.02', 10], ['Metronom', 'mauto=1', 1], ['Wiegenlied', 'off+0.4', 10], ['Ewiger Ton', 'all*5', 0]],
    [['Stummfilm', 'Klicken und Skilltree gesperrt', { noClick: 1, noUp: 1 }], ['Dissonanz', 'Exponent −20 %', { exp: .8 }], ['Solo', 'Nur Urenergie und Teilchen', { maxDept: 2 }]]),
  V('Chronos', 'Sekundensand', 'Zeit ist hier ein Rohstoff. Lege sie an und gib sie aus.', 'time', pal('#17170c', '#282716', '#4d4a28', '#f2d98b', '#7fd4c1', ['#6b5a1e', '#2a5a50', '#8a6a3a']),
    ['Sanduhr', 'Pendelwerk', 'Äonenmühle', 'Zeitgezeiten'],
    [['Zeitlehre', 'all*100', 10], ['Sandfluss', 'uni+0.45', 20], ['Beschleunigung', 'speed*1.05', 10], ['Daueranlage', 'mauto=1', 1], ['Ewige Nacht', 'offh=24', 10], ['Endlose Stunde', 'all*8', 0]],
    [['Ohne Erbe', 'Relikte und Skilltree gesperrt', { noRelic: 1, noUp: 1 }], ['Zeitlupe', 'Exponent −25 %', { exp: .75 }], ['Inflation', 'Kosten ×1 Bio.', { cost: 12 }]]),
  V('Umbra', 'Zwielicht', 'Licht und Schatten ringen miteinander. Halte die Waage.', 'pole', pal('#101012', '#1e1e22', '#3c3c44', '#ffffff', '#ff4f6d', ['#3a3a44', '#6a6a78', '#5a1e2c']),
    ['Schattenriss', 'Halblichtlampe', 'Finsterspiegel', 'Eklipse'],
    [['Zwielichtlehre', 'all*500', 10], ['Doppelschatten', 'uni+0.5', 20], ['Spiegelbild', 'prx=0.01', 10], ['Gleichgewicht', 'mauto=1', 1], ['Schattenglück', 'luck+0.2', 10], ['Ewige Dämmerung', 'all*20', 0]],
    [['Vollmond', 'Nur die ersten fünf Bereiche, kein Klick', { maxDept: 5, noClick: 1 }], ['Finsternis', 'Exponent −30 %', { exp: .7 }], ['Askese', 'Kein Skilltree, keine Relikte, keine Klicks', { noUp: 1, noRelic: 1, noClick: 1 }]]),
];
const A = ['Aether', 'Prisma', 'Nova', 'Opal', 'Zenit', 'Sira', 'Velum', 'Orion', 'Talos', 'Lumen'], Bn = ['Mar', 'Dor', 'Vex', 'Lith', 'Quell', 'Hall', 'Rune', 'Tiefe', 'Krone'];
const C = ['Splitter', 'Tropfen', 'Samen', 'Siegel', 'Federn', 'Tränen', 'Knoten'];
const MECH = ['spark', 'frost', 'heat', 'reso', 'time', 'pole'];
const gen = new Map();
export function universe(u) {
  if (u <= HAND.length) return HAND[u - 1];
  if (gen.has(u)) return gen.get(u);
  const k = u - 7, base = HAND[k % 6], a = A[k % A.length], b = Bn[(k * 4 + 2) % Bn.length], h = (k * 67 + 150) % 360;
  const nm = `${a}-${b}`, f = 1000 * 10 ** Math.min(200, k);
  const r = V(nm, `${a}-${C[(k * 3) % C.length]}`, 'Ein fernes Universum mit eigenen Gesetzen, geformt aus deinem bisherigen Weg.', MECH[(k * 5 + 1) % 6],
    pal(`hsl(${h} 45% 8%)`, `hsl(${h} 38% 14%)`, `hsl(${h} 32% 26%)`, `hsl(${(h + 170) % 360} 90% 76%)`, `hsl(${(h + 60) % 360} 90% 68%)`, [`hsl(${h} 60% 30%)`, `hsl(${(h + 60) % 360} 55% 32%)`, `hsl(${(h + 200) % 360} 45% 38%)`]),
    ['keim', 'turbine', 'werk', 'stern'].map(x => a + x),
    [[`${a}lehre`, `all*${f}`, 10], [`${b}strom`, 'uni+0.5', 20], [`${a}glück`, 'luck+0.2', 10], [`${b}automat`, 'mauto=1', 1], [`${a}wissen`, 'd15*50 d16*10', 10], [`Ewiges ${a}`, `all*${20 * (k + 2)}`, 0]], base.challenges);
  gen.set(u, r);
  return r;
}
export const UM_COST = [1, 2.3, 3.8, 5.6], UM_BASE = [.1, 1.2, 14, 220], UM_GROW = 1.16; // Universumsmaschinen
export const techCost = (i, lvl, max) => max === 1 ? 5 : 1.5 + i * .55 + lvl * (max ? .55 : 1.1); // log10
export const MECH_INFO = {
  spark: ['Funkenentladung', 'Klicks und Zeit laden den Kondensator. Bei 100 % entlädst du ihn: ×10 Produktion für 20 Sekunden und ein Schub Universumswährung.'],
  frost: ['Frostspeicher', 'Einfrieren halbiert die Produktion und füllt den Speicher. Auftauen gibt ×8 Produktion und dreifache Universumswährung, bis er leer ist.'],
  heat: ['Schmelzofen', 'Mehr Hitze bringt mehr Produktion. Über 100 % wird es riskant: Eine Kernschmelze drosselt alles für 60 Sekunden auf ein Fünftel.'],
  reso: ['Resonanz', 'Schlage an, wenn der Zeiger in der hellen Zone steht. Treffer stapeln den Bonus bis 20, ein Fehlschlag halbiert ihn.'],
  time: ['Zeitkonto', 'Die Zeit zahlt fortlaufend Minuten ein, auch offline mit Automatisierung. Jede ausgegebene Minute bringt vier Minuten Produktion.'],
  pole: ['Licht und Schatten', 'Der Schwerpunkt des Universums wandert. Je näher dein Regler ihm folgt, desto größer der Bonus (bis ×12).'],
};
