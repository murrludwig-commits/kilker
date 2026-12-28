// NEXUS INFINITY – Spieldaten. Neue Inhalte werden nur hier ergänzt; Simulation und Oberfläche lesen alles aus diesen Tabellen.
(() => {
const NX = globalThis.NX = globalThis.NX || {};

NX.RARITY = [
  ['Gewöhnlich', '#b9b3a8'], ['Ungewöhnlich', '#8fc79a'], ['Selten', '#6fb4e0'], ['Sehr selten', '#6b8cf0'],
  ['Episch', '#b07ae8'], ['Legendär', '#f0a848'], ['Mythisch', '#f07a5a'], ['Extrem selten', '#f0567c'],
  ['Technologisch', '#7fd8d0'], ['Futuristisch', '#5fe0ff'], ['Kosmisch', '#a890ff'], ['Exotisch', '#ff80d8'],
  ['Dimensionsbezogen', '#e0ff80'], ['Einzigartig', '#ffffff'],
];

NX.RCAT = {
  grund: 'Grundmaterialien', gestein: 'Gesteine', metall: 'Metalle', mineral: 'Mineralien', kristall: 'Kristalle',
  chemie: 'Chemische Stoffe', bio: 'Biologische Materialien', energie: 'Energieprodukte', technik: 'Technische Bauteile',
  elektronik: 'Elektronische Komponenten', fortschritt: 'Fortschrittliche Materialien', quanten: 'Quantenmaterialien',
  kosmisch: 'Kosmische Materialien', exotisch: 'Exotische Materie', dimension: 'Dimensionsressourcen',
};

// id: [Name, Kategorie, Seltenheit, Farbe, Symbolform, Beschreibung, {fluid, hard = nötige Werkzeugstufe}]
const res = {
  wood: ['Holz', 'grund', 0, '#a87848', 'log', 'Stämme aus den überlebenden Wäldern.', { hard: 0 }],
  fiber: ['Pflanzenfaser', 'grund', 0, '#9fb35a', 'leaf', 'Zähe Fasern wilder Gräser.', { hard: 0 }],
  scrap: ['Schrott', 'grund', 0, '#9a7f70', 'scrap', 'Überreste der früheren Zivilisation. Enthält Metalle und altes Wissen.', { hard: 0 }],
  sand: ['Sand', 'grund', 0, '#dcc48c', 'dust', 'Feiner Quarzsand für Glas und Beton.', { hard: 0 }],
  clay: ['Lehm', 'grund', 0, '#b8795a', 'dust', 'Formbare Erde für Ziegel.', { hard: 0 }],
  water: ['Wasser', 'grund', 0, '#58a8d8', 'drop', 'Grundlage für Leben, Dampf und Chemie.', { fluid: 1 }],
  stone: ['Stein', 'gestein', 0, '#98948e', 'rock', 'Einfaches Baumaterial.', { hard: 0 }],
  limestone: ['Kalkstein', 'gestein', 0, '#d8d0bc', 'rock', 'Bindemittel für Beton und Stahl.', { hard: 1 }],
  ironOre: ['Eisenerz', 'metall', 0, '#b8705a', 'ore', 'Rostrotes Erz, die Basis jeder Industrie.', { hard: 1 }],
  copperOre: ['Kupfererz', 'metall', 0, '#d88a50', 'ore', 'Leitfähiges Erz für Drähte.', { hard: 1 }],
  bauxite: ['Bauxit', 'metall', 1, '#c8785f', 'ore', 'Rohstoff für Aluminium.', { hard: 2 }],
  goldOre: ['Golderz', 'metall', 2, '#e8c048', 'ore', 'Seltenes Erz für Kontakte und Prozessoren.', { hard: 2 }],
  titaniumOre: ['Titanerz', 'metall', 2, '#8898b0', 'ore', 'Liegt tief im Gestein. Nur mit starker Bohrtechnik erreichbar.', { hard: 3 }],
  uraniumOre: ['Uranerz', 'metall', 3, '#88c850', 'ore', 'Strahlendes Erz für Kernbrennstoff.', { hard: 3 }],
  iron: ['Eisen', 'metall', 0, '#b0b4bc', 'ingot', 'Geschmolzenes Eisen in Barren.'],
  copper: ['Kupfer', 'metall', 0, '#e09060', 'ingot', 'Reines Kupfer.'],
  steel: ['Stahl', 'metall', 1, '#8894a8', 'ingot', 'Gehärtetes Eisen für schwere Anlagen.'],
  aluminium: ['Aluminium', 'metall', 1, '#d0d8e0', 'ingot', 'Leicht und stabil.'],
  gold: ['Gold', 'metall', 2, '#ffd050', 'ingot', 'Perfekter Leiter.'],
  titanium: ['Titan', 'metall', 3, '#a0b4d0', 'ingot', 'Hält Weltraum und Reaktoren stand.'],
  coal: ['Kohle', 'mineral', 0, '#4a4650', 'rock', 'Brennstoff und Kohlenstoffquelle.', { hard: 1 }],
  sulfur: ['Schwefel', 'mineral', 1, '#e8d850', 'dust', 'Vulkanisches Mineral für Säure.', { hard: 1 }],
  salt: ['Salz', 'mineral', 0, '#f0ece8', 'dust', 'Für Chemie und Medizin.', { hard: 1 }],
  lithium: ['Lithium', 'mineral', 2, '#e0a0b8', 'ore', 'Leichtestes Metall, ideal für Akkus.', { hard: 2 }],
  silicon: ['Silizium', 'mineral', 1, '#707c94', 'sheet', 'Hochreine Scheiben für Halbleiter.'],
  quartz: ['Quarz', 'kristall', 1, '#e8d8f0', 'crystal', 'Klarer Kristall für Optik und Halbleiter.', { hard: 2 }],
  lumen: ['Lumenkristall', 'kristall', 4, '#ffe070', 'crystal', 'Leuchtet ohne Energiequelle. Die Alten nutzten ihn als Speicher.', { hard: 3 }],
  oil: ['Rohöl', 'chemie', 1, '#5a4838', 'drop', 'Fossiler Rohstoff für Kunst- und Treibstoffe.', { fluid: 1, hard: 9 }],
  plastic: ['Kunststoff', 'chemie', 1, '#e89880', 'sheet', 'Isoliert und schützt Bauteile.'],
  acid: ['Säure', 'chemie', 1, '#c0e050', 'vial', 'Ätzt Leiterplatten und löst Erze.', { fluid: 1 }],
  coolant: ['Kühlmittel', 'chemie', 2, '#70d0e8', 'vial', 'Hält Hochleistungsanlagen stabil.', { fluid: 1 }],
  hydrogen: ['Wasserstoff', 'chemie', 1, '#c8e0f0', 'vial', 'Aus Wasser gespaltenes Gas.', { fluid: 1 }],
  food: ['Nahrung', 'bio', 0, '#d8a850', 'food', 'Ernährt deine Bevölkerung.'],
  biomass: ['Biomasse', 'bio', 0, '#88a048', 'leaf', 'Organischer Rohstoff und Brennstoff.'],
  medicine: ['Medizin', 'bio', 2, '#f07080', 'vial', 'Hält größere Siedlungen gesund.'],
  fuel: ['Treibstoff', 'energie', 1, '#f09040', 'barrel', 'Energiereich, treibt Generatoren und Raketen.', { fluid: 1 }],
  fuelRod: ['Brennstab', 'energie', 3, '#a0f060', 'rod', 'Angereichertes Uran in Stahlhülle.'],
  deuterium: ['Deuterium', 'energie', 4, '#60e0f0', 'vial', 'Schwerer Wasserstoff für die Fusion.', { fluid: 1 }],
  plank: ['Bretter', 'technik', 0, '#d0a060', 'plank', 'Zugesägtes Holz.'],
  brick: ['Ziegel', 'technik', 0, '#c86848', 'brick', 'Gebrannter Lehm.'],
  glass: ['Glas', 'technik', 0, '#b8e0e8', 'sheet', 'Für Solarzellen, Labore und Gewächshäuser.'],
  concrete: ['Beton', 'technik', 0, '#b0aca4', 'brick', 'Trägt große Gebäude.'],
  gear: ['Zahnrad', 'technik', 0, '#b8bcc4', 'gear', 'Überträgt mechanische Energie.'],
  pipe: ['Rohr', 'technik', 0, '#90a0a8', 'pipe', 'Leitet Flüssigkeiten und Dampf.'],
  beam: ['Stahlträger', 'technik', 1, '#7888a0', 'beam', 'Skelett moderner Bauwerke.'],
  machinePart: ['Maschinenteil', 'technik', 1, '#c8a878', 'gear', 'Vormontierte Mechanik. Dient auch als Ersatzteil.'],
  motor: ['Motor', 'technik', 1, '#d87848', 'barrel', 'Wandelt Strom in Bewegung.'],
  probe: ['Sonde', 'technik', 8, '#b8e8e0', 'pod', 'Unbemannter Erkunder für fremde Sternsysteme.'],
  colonyPod: ['Kolonieschiff', 'technik', 9, '#ffc890', 'pod', 'Trägt alles für den Neubeginn auf einem anderen Planeten.'],
  wire: ['Draht', 'elektronik', 0, '#e8a070', 'coil', 'Leitet Strom.'],
  circuit: ['Schaltkreis', 'elektronik', 1, '#58b088', 'chip', 'Einfache Steuerlogik.'],
  battery: ['Akku', 'elektronik', 2, '#70c890', 'battery', 'Speichert elektrische Energie.'],
  sensor: ['Sensor', 'elektronik', 2, '#80b8e8', 'chip', 'Augen und Ohren der Automatisierung.'],
  processor: ['Prozessor', 'elektronik', 3, '#5070d0', 'chip', 'Rechenkern für Hochtechnologie.'],
  modSpeed: ['Tempomodul', 'elektronik', 8, '#ff8060', 'chip', 'Upgradeplatz: +40 % Tempo, +50 % Energiebedarf.'],
  modEff: ['Sparmodul', 'elektronik', 8, '#60e0a0', 'chip', 'Upgradeplatz: −35 % Energiebedarf und halber Verschleiß.'],
  modYield: ['Ertragsmodul', 'elektronik', 8, '#ffd060', 'chip', 'Upgradeplatz: +20 % Ertrag, −15 % Tempo.'],
  nanotube: ['Nanoröhren', 'fortschritt', 5, '#606878', 'coil', 'Kohlenstoff, Atom für Atom gewebt.'],
  composite: ['Verbundstoff', 'fortschritt', 4, '#90a8c0', 'sheet', 'Leicht, hart, hitzefest.'],
  superconductor: ['Supraleiter', 'fortschritt', 6, '#70f0e0', 'coil', 'Leitet ohne Verlust.'],
  quantumCrystal: ['Quantenkristall', 'quanten', 7, '#80a0ff', 'crystal', 'Befindet sich in mehreren Zuständen zugleich.', { special: 1, hard: 4 }],
  qubit: ['Qubit', 'quanten', 9, '#a0c0ff', 'orb', 'Verschränkte Recheneinheit und Reaktorbrennstoff.', { special: 1 }],
  quantumCore: ['Quantenkern', 'quanten', 9, '#6080ff', 'cube', 'Herz jeder Quantenanlage.', { special: 1 }],
  stardust: ['Sternenstaub', 'kosmisch', 10, '#f0e0ff', 'star', 'Asche explodierter Sonnen.', { special: 1, hard: 5 }],
  darkMatter: ['Dunkle Materie', 'kosmisch', 10, '#584878', 'orb', 'Unsichtbar, aber schwer.', { special: 1, hard: 9 }],
  cosmicAlloy: ['Kosmische Legierung', 'kosmisch', 10, '#c0a0ff', 'ingot', 'Titan, durchwirkt mit Sternenstaub.', { special: 1 }],
  antimatter: ['Antimaterie', 'exotisch', 11, '#ff60a0', 'orb', 'Berührt nichts, vernichtet alles.', { special: 1 }],
  exoticMatter: ['Exotische Materie', 'exotisch', 11, '#ff90e0', 'cube', 'Besitzt negative Masse und stabilisiert Risse im Raum.', { special: 1 }],
  dimShard: ['Dimensionssplitter', 'dimension', 12, '#d0ff70', 'crystal', 'Ein Stück eines anderen Raums.', { special: 1 }],
  dimCore: ['Dimensionskern', 'dimension', 12, '#f0ffa0', 'ring', 'Hält einen Durchgang offen.', { special: 1 }],
  nexusSeed: ['Nexus-Samen', 'dimension', 13, '#ffffff', 'star', 'Aus ihm wächst die Verbindung zwischen Galaxien.', { special: 1 }],
};
NX.RES = {};
NX.RIDS = Object.keys(res);
for (const [id, [name, cat, rar, color, shape, desc, o = {}]] of Object.entries(res))
  NX.RES[id] = { id, name, cat, rar, color, shape, desc, hard: o.hard, cls: o.fluid ? 'fluid' : o.special ? 'special' : 'solid' };

NX.CLS = { solid: 'Feststoffe', fluid: 'Flüssigkeiten', special: 'Spezialstoffe' };

// Energieformen. „grid“ = fließt durchs Netz; die übrigen sind Quellen, die ein Kraftwerk mit Wirkungsgrad umwandelt.
NX.EN = {
  mech: { name: 'Mechanisch', color: '#d8a868', grid: 1 }, el: { name: 'Elektrisch', color: '#f5e05a', grid: 1 },
  th: { name: 'Thermisch', color: '#ff7a50', grid: 1 }, quantum: { name: 'Quanten', color: '#86a4ff', grid: 1 },
  cosmic: { name: 'Kosmisch', color: '#c49aff', grid: 1 }, dim: { name: 'Dimension', color: '#d6ff78', grid: 1 },
  chem: { name: 'Chemisch', color: '#c08a5a' }, solar: { name: 'Solar', color: '#ffd45a' }, wind: { name: 'Wind', color: '#a8d8d8' },
  geo: { name: 'Geothermisch', color: '#e0603c' }, nuclear: { name: 'Nuklear', color: '#a4f060' }, fusion: { name: 'Fusion', color: '#6ae8ff' },
};
NX.FORMS = Object.keys(NX.EN).filter(k => NX.EN[k].grid);

// Rezepte: [Gebäude, Eingang, Ausgang, Sekunden, nötige Forschung]. „rp“ = Forschungspunkte.
const rec = {
  plank: [['workshop'], { wood: 2 }, { plank: 2 }, 5],
  plankFast: [['sawmill'], { wood: 3 }, { plank: 4, biomass: 1 }, 3],
  gear: [['workshop'], { iron: 2 }, { gear: 1 }, 5, 'metallurgy'],
  gearFast: [['press'], { iron: 2 }, { gear: 2 }, 3],
  machinePart: [['workshop', 'assembler'], { iron: 2, gear: 2 }, { machinePart: 1 }, 6, 'mechanics'],
  charcoal: [['furnace'], { wood: 3 }, { coal: 2 }, 6],
  iron: [['furnace'], { ironOre: 2, coal: 1 }, { iron: 2 }, 6],
  copper: [['furnace'], { copperOre: 2, coal: 1 }, { copper: 2 }, 6],
  brick: [['furnace'], { clay: 3, coal: 1 }, { brick: 3 }, 6],
  glass: [['furnace'], { sand: 3, coal: 1 }, { glass: 2 }, 6],
  steel: [['furnace'], { iron: 2, coal: 2, limestone: 1 }, { steel: 1 }, 10, 'steel'],
  ironArc: [['arc'], { ironOre: 3 }, { iron: 4 }, 3],
  copperArc: [['arc'], { copperOre: 3 }, { copper: 4 }, 3],
  steelArc: [['arc'], { iron: 3, coal: 2, limestone: 1 }, { steel: 3 }, 5],
  glassArc: [['arc'], { sand: 4 }, { glass: 4 }, 3],
  silicon: [['arc'], { quartz: 2, coal: 1 }, { silicon: 2 }, 5],
  aluminium: [['arc'], { bauxite: 3, salt: 1 }, { aluminium: 2 }, 5, 'aluminium'],
  goldSmelt: [['arc'], { goldOre: 3, acid: 1 }, { gold: 2 }, 6, 'aluminium'],
  titanium: [['arc'], { titaniumOre: 3, coal: 2, acid: 1 }, { titanium: 2 }, 8, 'deepDrill'],
  pipe: [['press'], { iron: 2 }, { pipe: 2 }, 3],
  wire: [['press'], { copper: 1 }, { wire: 2 }, 2],
  beam: [['press'], { steel: 2 }, { beam: 1 }, 5, 'steel'],
  concrete: [['mixer'], { stone: 3, sand: 2, limestone: 1, water: 2 }, { concrete: 4 }, 5],
  recycle: [['recycler'], { scrap: 4 }, { iron: 2, copper: 1 }, 5],
  recycleGold: [['recycler'], { scrap: 12, acid: 1 }, { circuit: 1, gold: 1 }, 10, 'chemistry'],
  motor: [['assembler'], { iron: 2, wire: 4, gear: 2 }, { motor: 1 }, 6],
  circuit: [['assembler'], { wire: 3, silicon: 1 }, { circuit: 1 }, 5],
  battery: [['assembler'], { lithium: 2, copper: 1, acid: 1 }, { battery: 1 }, 7, 'batteries'],
  sensor: [['assembler'], { circuit: 1, quartz: 1, glass: 1 }, { sensor: 1 }, 6, 'chemistry'],
  acid: [['chem'], { sulfur: 1, water: 2 }, { acid: 2 }, 5],
  coolant: [['chem'], { water: 3, salt: 1, acid: 1 }, { coolant: 2 }, 6],
  plastic: [['chem'], { oil: 3 }, { plastic: 2 }, 5, 'oil'],
  fuel: [['chem'], { oil: 3, salt: 1 }, { fuel: 2 }, 5, 'oil'],
  bioFuel: [['chem'], { biomass: 4, water: 1 }, { fuel: 1 }, 6],
  hydrogen: [['chem'], { water: 4 }, { hydrogen: 2 }, 6],
  medicine: [['chem'], { biomass: 3, salt: 1, water: 1 }, { medicine: 1 }, 8, 'medicine'],
  deuterium: [['chem'], { hydrogen: 6 }, { deuterium: 1 }, 10, 'fusion'],
  fuelRod: [['enricher'], { uraniumOre: 5, acid: 2, steel: 1 }, { fuelRod: 1 }, 15],
  processor: [['electronics'], { circuit: 3, gold: 1, plastic: 2 }, { processor: 1 }, 8],
  modSpeed: [['electronics'], { processor: 2, motor: 4 }, { modSpeed: 1 }, 20, 'modules'],
  modEff: [['electronics'], { processor: 2, battery: 4 }, { modEff: 1 }, 20, 'modules'],
  modYield: [['electronics'], { processor: 2, sensor: 4 }, { modYield: 1 }, 20, 'modules'],
  nanotube: [['nanofab'], { coal: 8, coolant: 1 }, { nanotube: 2 }, 8],
  composite: [['nanofab'], { nanotube: 1, plastic: 2, aluminium: 2 }, { composite: 2 }, 8],
  superconductor: [['nanofab'], { copper: 4, gold: 1, coolant: 2, lumen: 1 }, { superconductor: 2 }, 12, 'superconduct'],
  qubit: [['qforge'], { quantumCrystal: 1, superconductor: 1, coolant: 1 }, { qubit: 2 }, 10],
  quantumCore: [['qforge'], { qubit: 4, processor: 4, titanium: 2 }, { quantumCore: 1 }, 20],
  probe: [['shipyard'], { aluminium: 10, processor: 2, sensor: 4, fuel: 10 }, { probe: 1 }, 30],
  colonyPod: [['shipyard'], { titanium: 25, composite: 20, processor: 8, food: 100, fuel: 50, medicine: 10 }, { colonyPod: 1 }, 90, 'colonization'],
  cosmicAlloy: [['cforge'], { titanium: 4, stardust: 2 }, { cosmicAlloy: 2 }, 12],
  antimatter: [['cforge'], { hydrogen: 20, quantumCore: 1 }, { antimatter: 2 }, 25, 'exotic'],
  exoticMatter: [['cforge'], { darkMatter: 2, antimatter: 1 }, { exoticMatter: 1 }, 20, 'exotic'],
  dimShard: [['dforge'], { exoticMatter: 2, quantumCrystal: 2 }, { dimShard: 2 }, 20],
  dimCore: [['dforge'], { dimShard: 5, cosmicAlloy: 5, quantumCore: 1 }, { dimCore: 1 }, 40],
  nexusSeed: [['dforge'], { dimCore: 4, exoticMatter: 10, lumen: 20, stardust: 50 }, { nexusSeed: 1 }, 180, 'nexus'],
  algae: [['algae'], { water: 1 }, { biomass: 6 }, 6],
  astMetal: [['asteroid'], { fuel: 10 }, { titaniumOre: 24, ironOre: 30, goldOre: 10 }, 20],
  astIce: [['asteroid'], { fuel: 8 }, { hydrogen: 40, water: 60 }, 20],
  astCrystal: [['asteroid'], { fuel: 12 }, { quartz: 24, lumen: 3 }, 20],
  pumpWater: [['pump'], {}, { water: 4 }, 3],
  forestry: [['forester'], { water: 2 }, { wood: 5 }, 10],
  farmFood: [['farm'], { water: 3 }, { food: 5, biomass: 1 }, 10],
  farmFiber: [['farm'], { water: 2 }, { fiber: 6 }, 10],
  greenFood: [['greenhouse'], { water: 4, biomass: 1 }, { food: 14 }, 8],
  compost: [['greenhouse', 'workshop'], { fiber: 3 }, { biomass: 2 }, 5, 'agriculture'],
  rpScrap: [['station'], { scrap: 2 }, { rp: 2 }, 6],
  rpFiber: [['station'], { fiber: 3, stone: 2 }, { rp: 2 }, 8],
  rpOre: [['station'], { iron: 1, copper: 1 }, { rp: 5 }, 8, 'metallurgy'],
  rpGlass: [['lab'], { glass: 2, wire: 3 }, { rp: 18 }, 8],
  rpCircuit: [['lab'], { circuit: 1, acid: 1 }, { rp: 45 }, 8, 'chemistry'],
  rpProc: [['institute'], { processor: 1, sensor: 1 }, { rp: 220 }, 10],
  rpNano: [['institute'], { composite: 1, superconductor: 1 }, { rp: 800 }, 10, 'superconduct'],
  rpQuant: [['qcomputer'], { qubit: 2, sensor: 2 }, { rp: 3500 }, 10],
  rpDim: [['qcomputer'], { dimShard: 1, qubit: 2 }, { rp: 25000 }, 10, 'dimension'],
};
NX.REC = {};
for (const [id, [at, inp, out, t, req]] of Object.entries(rec)) NX.REC[id] = { id, at, in: inp, out, t, req };
NX.REC.recName = r => r.out.rp ? 'Analyse: ' + Object.keys(r.in).map(k => NX.RES[k].name).join(' + ') : Object.keys(r.out).map(k => NX.RES[k].name).join(' + ');
Object.defineProperty(NX.REC, 'recName', { enumerable: false });

NX.BCAT = {
  sammeln: 'Gewinnung', produktion: 'Produktion', energie: 'Energie', lager: 'Lager & Transport', forschung: 'Forschung',
  leben: 'Leben & Verwaltung', raumfahrt: 'Raumfahrt & Kosmos', deko: 'Dekoration',
};
const T1 = ['stone', 'clay', 'sand', 'coal', 'ironOre', 'copperOre', 'limestone', 'salt'];
const T2 = [...T1, 'bauxite', 'sulfur', 'quartz', 'goldOre', 'lithium'];
const T3 = [...T2, 'titaniumOre', 'uraniumOre', 'lumen', 'quantumCrystal'];

// Gebäude: [Name, Kategorie, Breite, Höhe, Kosten, Bauzeit, nötige Forschung, Grafiktyp, Farbe, Beschreibung, Eigenschaften]
// use = Energiebedarf (kW), gen = Erzeugung, mine = Abbau, logi = Lagernetz, grid = Reichweite im Energienetz, estore = Energiespeicher
const bld = {
  gatherer: ['Sammlerhütte', 'sammeln', 2, 2, { wood: 15, stone: 10 }, 4, null, 'hut', '#a8784c', 'Sammelt selbstständig einfache Rohstoffe in der Umgebung.', { mine: { res: ['wood', 'fiber', 'scrap', 'stone', 'clay', 'sand'], r: 6, rate: .4 } }],
  mine1: ['Einfaches Bergwerk', 'sammeln', 2, 2, { plank: 15, stone: 30 }, 8, 'mining', 'mine', '#8a7060', 'Fördert Erze und Gestein mit mechanischer Energie.', { mine: { res: T1, r: 4, rate: .7 }, use: { mech: 4 } }],
  mine2: ['Förderturm', 'sammeln', 3, 3, { beam: 6, motor: 4, concrete: 20 }, 15, 'elMining', 'mine', '#6c7c94', 'Elektrischer Bergbau für zusätzliche Mineralien.', { mine: { res: T2, r: 6, rate: 1.8 }, use: { el: 14 } }],
  mine3: ['Tiefbohranlage', 'sammeln', 3, 3, { beam: 30, motor: 15, processor: 5, concrete: 60 }, 30, 'deepDrill', 'mine', '#5a6a9c', 'Erreicht Titan, Uran und Kristalle in großer Tiefe.', { mine: { res: T3, r: 8, rate: 4 }, use: { el: 60, th: 10 } }],
  cextract: ['Kosmischer Extraktor', 'sammeln', 3, 3, { quantumCore: 2, titanium: 60, superconductor: 20 }, 60, 'cosmic', 'reactor', '#9a78e0', 'Filtert Sternenstaub und Dunkle Materie aus kosmischen Narben.', { mine: { res: ['stardust', 'darkMatter', 'lumen'], r: 9, rate: 2 }, use: { quantum: 20, el: 80 } }],
  pump: ['Wasserpumpe', 'sammeln', 2, 2, { plank: 10, pipe: 4 }, 5, 'fluids', 'tank', '#4c98c8', 'Fördert Wasser. Muss höchstens 2 Felder vom Ufer entfernt stehen.', { near: 'water', use: { mech: 3 }, wear: 1 }],
  oilpump: ['Ölförderpumpe', 'sammeln', 2, 2, { beam: 6, motor: 3, pipe: 15 }, 12, 'oil', 'mine', '#6a5444', 'Fördert Rohöl aus Ölfeldern.', { mine: { res: ['oil'], r: 4, rate: 1.6 }, use: { el: 16 } }],
  forester: ['Baumschule', 'sammeln', 3, 3, { plank: 15, pipe: 4 }, 8, 'agriculture', 'farm', '#5c8a4c', 'Lässt Bäume nachwachsen. Braucht fruchtbaren Boden.', { soil: 1 }],
  farm: ['Bauernhof', 'sammeln', 3, 3, { plank: 20, stone: 10 }, 8, 'agriculture', 'farm', '#c0a040', 'Baut Nahrung oder Fasern an. Braucht fruchtbaren Boden.', { soil: 1 }],
  greenhouse: ['Gewächshaus', 'sammeln', 3, 3, { glass: 30, beam: 6, pipe: 10 }, 12, 'biotech', 'dome', '#78b870', 'Ertragreiche Landwirtschaft auf jedem Untergrund.', { use: { el: 12, th: 4 } }],

  algae: ['Algenbecken', 'sammeln', 3, 3, { brick: 20, pipe: 8, glass: 5 }, 8, 'biotech', 'tank', '#6a9c50', 'Züchtet Biomasse direkt am Ufer.', { near: 'water', use: { mech: 3 } }],
  leach: ['Laugungsanlage', 'sammeln', 3, 3, { steel: 30, pipe: 40, plastic: 20, motor: 6 }, 18, 'oil', 'tank', '#b8c048', 'Chemischer Abbau: löst Erze mit Säure und holt doppelt so viel aus jedem Vorkommen.', { mine: { res: ['copperOre', 'goldOre', 'lithium', 'uraniumOre', 'bauxite'], r: 6, rate: 1, con: { acid: .15 }, dbl: 2 }, use: { el: 20 } }],
  asteroid: ['Asteroidenfänger', 'sammeln', 4, 4, { titanium: 80, processor: 20, probe: 2, composite: 30 }, 60, 'space', 'pad', '#8c98b8', 'Weltraumabbau: Schlepper bringen Brocken aus dem Asteroidengürtel.', { use: { el: 90 } }],

  workshop: ['Werkstatt', 'produktion', 2, 2, { wood: 20, stone: 15 }, 5, null, 'factory', '#b08050', 'Handarbeit: Bretter und einfache Mechanik, ohne Energie.', {}],
  sawmill: ['Sägewerk', 'produktion', 3, 2, { plank: 15, iron: 8, gear: 4 }, 8, 'mechanics', 'factory', '#c89458', 'Schnelle Bretterproduktion mit mechanischer Energie.', { use: { mech: 5 } }],
  furnace: ['Schmelzofen', 'produktion', 2, 2, { stone: 30, clay: 10 }, 6, 'metallurgy', 'furnace', '#a06050', 'Schmilzt Erze mit Kohle als Brennstoff.', {}],
  press: ['Presse & Schneidwerk', 'produktion', 2, 2, { iron: 20, stone: 15 }, 8, 'mechanics', 'factory', '#7c8898', 'Formt Metall zu Zahnrädern, Rohren, Draht und Trägern.', { use: { mech: 6 } }],
  mixer: ['Betonmischer', 'produktion', 2, 2, { iron: 12, gear: 6, brick: 10 }, 8, 'construction', 'tank', '#a8a090', 'Mischt Beton für große Fundamente.', { use: { mech: 5 } }],
  arc: ['Lichtbogenofen', 'produktion', 3, 3, { steel: 15, brick: 40, wire: 30 }, 14, 'steel', 'furnace', '#c0603c', 'Schmilzt elektrisch: schneller und ergiebiger.', { use: { el: 24 } }],
  recycler: ['Recyclinganlage', 'produktion', 2, 2, { iron: 25, gear: 8, wire: 10 }, 8, 'recycling', 'factory', '#7c9468', 'Gewinnt Metalle aus Schrott zurück.', { use: { el: 8 } }],
  assembler: ['Montageanlage', 'produktion', 3, 3, { iron: 30, gear: 10, wire: 20, glass: 5 }, 12, 'electronics', 'factory', '#5c94a0', 'Setzt Motoren, Schaltkreise und Sensoren zusammen.', { use: { el: 15 } }],
  chem: ['Chemieanlage', 'produktion', 3, 3, { steel: 15, pipe: 20, glass: 15, circuit: 5 }, 14, 'chemistry', 'tank', '#98a848', 'Säuren, Kunststoffe, Treibstoff und Medizin.', { use: { el: 18 } }],
  electronics: ['Elektronikfabrik', 'produktion', 3, 3, { beam: 10, circuit: 20, glass: 20, concrete: 30 }, 20, 'processors', 'factory', '#5068b8', 'Fertigt Prozessoren und Upgrade-Module.', { use: { el: 35 } }],
  enricher: ['Anreicherungsanlage', 'produktion', 3, 3, { beam: 30, processor: 10, concrete: 80 }, 30, 'nuclear', 'tank', '#7cb050', 'Macht aus Uranerz Brennstäbe.', { use: { el: 60 } }],
  nanofab: ['Nanofabrik', 'produktion', 4, 4, { titanium: 30, processor: 15, concrete: 100, sensor: 15 }, 40, 'nano', 'factory', '#48a0b0', 'Autonome Fertigung im atomaren Maßstab.', { use: { el: 80, th: 20 } }],
  shipyard: ['Raumschiffwerft', 'produktion', 4, 4, { titanium: 40, beam: 50, processor: 15, concrete: 150 }, 45, 'space', 'factory', '#c88850', 'Baut Sonden und Kolonieschiffe.', { use: { el: 90 } }],
  qforge: ['Quantenmaschine', 'produktion', 4, 4, { superconductor: 25, titanium: 60, processor: 30 }, 60, 'quantum', 'reactor', '#6a86f0', 'Verschränkt Materie zu Qubits und Quantenkernen.', { use: { el: 160, th: 20 } }],
  cforge: ['Kosmische Schmiede', 'produktion', 4, 4, { quantumCore: 6, titanium: 120, stardust: 40 }, 80, 'cosmic', 'reactor', '#a47cf0', 'Verarbeitet Sternenmaterie.', { use: { quantum: 60, el: 100 } }],
  dforge: ['Dimensionsschmiede', 'produktion', 5, 5, { cosmicAlloy: 80, quantumCore: 15, exoticMatter: 10 }, 120, 'dimension', 'portal', '#c4f060', 'Faltet Raum zu greifbarer Materie.', { use: { cosmic: 80, quantum: 80 } }],

  windmill: ['Windmühle', 'energie', 2, 2, { plank: 10, wood: 15 }, 5, null, 'wind', '#c8a878', 'Erste Energiequelle: Wind wird zu mechanischer Energie.', { gen: { src: 'wind', out: { mech: 12 }, eff: .35 }, grid: 5 }],
  dynamo: ['Dynamo', 'energie', 1, 1, { iron: 8, wire: 12 }, 4, 'electricity', 'battery', '#d8b050', 'Wandelt mechanische in elektrische Energie um.', { gen: { src: 'mech', out: { el: 10 }, eff: .83 }, use: { mech: 12 }, grid: 4 }],
  burner: ['Brennstoffgenerator', 'energie', 2, 2, { iron: 20, gear: 6, wire: 10 }, 6, 'electricity', 'gen', '#a86848', 'Verbrennt Kohle, Holz, Biomasse oder Treibstoff.', { gen: { src: 'chem', out: { el: 20 }, eff: .3, fuel: { coal: 10, fuel: 40, biomass: 6, wood: 4 } }, grid: 5 }],
  boiler: ['Heizwerk', 'energie', 2, 2, { iron: 20, brick: 25, pipe: 10 }, 8, 'steam', 'furnace', '#d06840', 'Erzeugt Prozesswärme aus Brennstoff.', { gen: { src: 'chem', out: { th: 30 }, eff: .8, fuel: { coal: 12, fuel: 45, biomass: 7, wood: 5 } }, grid: 5 }],
  steam: ['Dampfkraftwerk', 'energie', 3, 3, { steel: 20, pipe: 25, brick: 50, motor: 4 }, 15, 'steam', 'gen', '#8c7468', 'Kohle und Wasser werden zu viel Strom und Abwärme.', { gen: { src: 'chem', out: { el: 80, th: 15 }, eff: .42, fuel: { coal: 4 }, plus: { water: 1 } }, grid: 6 }],
  solar: ['Solaranlage', 'energie', 2, 2, { glass: 15, silicon: 8, wire: 10 }, 6, 'solar', 'panel', '#3c64a0', 'Strom ohne Brennstoff, nachts jedoch kaum.', { gen: { src: 'solar', out: { el: 16 }, eff: .22 }, grid: 4 }],
  turbine: ['Windkraftanlage', 'energie', 2, 2, { steel: 12, motor: 3, wire: 20 }, 10, 'solar', 'wind', '#d8dce0', 'Moderne Rotoren. Ertrag schwankt mit dem Wind.', { gen: { src: 'wind', out: { el: 28 }, eff: .45 }, grid: 5 }],
  tidal: ['Gezeitenkraftwerk', 'energie', 3, 3, { steel: 25, motor: 6, concrete: 40 }, 15, 'solar', 'tank', '#5088a8', 'Gleichmäßiger Strom aus der Strömung. Muss am Ufer stehen.', { gen: { src: 'mech', out: { el: 45 }, eff: .8 }, near: 'water', grid: 6 }],
  geo: ['Geothermiekraftwerk', 'energie', 3, 3, { steel: 40, pipe: 50, motor: 8, concrete: 50 }, 20, 'geothermal', 'gen', '#c85038', 'Konstante Energie aus der Tiefe. Nur auf Vulkanboden.', { gen: { src: 'geo', out: { el: 90, th: 60 }, eff: .3 }, ground: 8, grid: 7 }],
  heater: ['Elektroheizer', 'energie', 1, 1, { iron: 10, wire: 20 }, 4, 'steam', 'battery', '#e07048', 'Wandelt Strom in Wärme um.', { gen: { src: 'el', out: { th: 18 }, eff: .95 }, use: { el: 19 }, grid: 4 }],
  nuclear: ['Kernkraftwerk', 'energie', 4, 4, { beam: 80, concrete: 250, processor: 25, titanium: 30 }, 60, 'nuclear', 'reactor', '#88d058', 'Enorme Leistung aus Brennstäben. Benötigt Kühlwasser.', { gen: { src: 'nuclear', out: { el: 700, th: 200 }, eff: .35, fuel: { fuelRod: 120 }, plus: { water: 20 } }, grid: 9 }],
  fusion: ['Fusionsreaktor', 'energie', 5, 5, { titanium: 150, superconductor: 60, processor: 60, concrete: 400 }, 90, 'fusion', 'reactor', '#58d8f0', 'Eine gezähmte Sonne. Braucht Startstrom aus dem Netz.', { gen: { src: 'fusion', out: { el: 3200, th: 400 }, eff: .5, fuel: { deuterium: 60 } }, use: { el: 120 }, grid: 10 }],
  qreactor: ['Quantenreaktor', 'energie', 4, 4, { quantumCore: 4, superconductor: 60, titanium: 100 }, 90, 'qreactor', 'reactor', '#7a94ff', 'Zapft Vakuumenergie an.', { gen: { src: 'quantum', out: { quantum: 240 }, eff: .6, fuel: { qubit: 60 } }, use: { el: 200 }, grid: 9 }],
  qtrans: ['Quantenwandler', 'energie', 2, 2, { quantumCore: 1, superconductor: 20 }, 30, 'qreactor', 'battery', '#8090e8', 'Wandelt Quantenenergie in Strom um.', { gen: { src: 'quantum', out: { el: 1400 }, eff: .9 }, use: { quantum: 100 }, grid: 6 }],
  cosmicgen: ['Kosmischer Generator', 'energie', 4, 4, { cosmicAlloy: 60, quantumCore: 10 }, 120, 'cosmicEnergy', 'portal', '#b88cff', 'Fängt Hintergrundstrahlung mit Sternenstaub ein.', { gen: { src: 'cosmic', out: { cosmic: 260 }, eff: .7, fuel: { stardust: 40 } }, use: { quantum: 40 }, grid: 10 }],
  dimplant: ['Dimensionskraftwerk', 'energie', 5, 5, { dimCore: 3, cosmicAlloy: 150, exoticMatter: 30 }, 180, 'dimEnergy', 'portal', '#d8ff70', 'Energiegefälle zwischen zwei Räumen.', { gen: { src: 'dim', out: { dim: 500, cosmic: 200, el: 8000 }, eff: .9, fuel: { dimShard: 60 } }, use: { cosmic: 60 }, grid: 14 }],
  pylon: ['Strommast', 'energie', 1, 1, { plank: 4, wire: 4 }, 2, 'electricity', 'pylon', '#d8b868', 'Verbindet Anlagen zu einem Energienetz.', { grid: 8 }],
  hvmast: ['Hochspannungsmast', 'energie', 2, 2, { steel: 10, wire: 40 }, 6, 'highVoltage', 'pylon', '#a8b8c8', 'Große Reichweite für entfernte Gebiete.', { grid: 20 }],
  gridrelay: ['Planetarer Netzknoten', 'energie', 3, 3, { superconductor: 40, processor: 20, titanium: 50 }, 40, 'superconduct', 'pylon', '#70e8d8', 'Versorgt ganze Regionen.', { grid: 70 }],
  battery: ['Batteriespeicher', 'energie', 1, 1, { battery: 5, steel: 5 }, 5, 'batteries', 'battery', '#68c088', 'Speichert Strom für die Nacht.', { estore: { el: 3000 }, grid: 3 }],
  heatstore: ['Wärmespeicher', 'energie', 2, 2, { brick: 60, pipe: 20, steel: 10 }, 8, 'batteries', 'tank', '#d88060', 'Hält Prozesswärme vor.', { estore: { th: 6000, mech: 500 }, grid: 3 }],
  qstore: ['Quantenspeicher', 'energie', 2, 2, { quantumCore: 2, lumen: 20 }, 40, 'qreactor', 'battery', '#88a0ff', 'Speichert hochdichte Energieformen.', { estore: { el: 100000, quantum: 20000, cosmic: 20000, dim: 20000 }, grid: 5 }],

  depot: ['Materiallager', 'lager', 2, 2, { wood: 20, stone: 10 }, 4, null, 'crate', '#b89058', 'Knotenpunkt deiner Wirtschaft. Gebäude im Umkreis tauschen hier Waren aus.', { logi: 9, cap: { solid: 200, fluid: 60 }, tp: 8 }],
  relay: ['Transportmast', 'lager', 1, 1, { plank: 6, fiber: 6 }, 2, 'logistics', 'relay', '#c0a070', 'Verlängert das Transportnetz ohne eigenes Lager.', { logi: 14, cap: {}, tp: 2 }],
  warehouse: ['Lagerhaus', 'lager', 3, 3, { plank: 40, brick: 40, iron: 20 }, 10, 'construction', 'crate', '#a87058', 'Großes allgemeines Lager.', { logi: 11, cap: { solid: 1000, fluid: 100 }, tp: 25 }],
  tank: ['Flüssigkeitslager', 'lager', 2, 2, { iron: 25, pipe: 12 }, 6, 'fluids', 'tank', '#6898b0', 'Für Wasser, Öl, Säuren und Gase.', { logi: 8, cap: { fluid: 800 }, tp: 15 }],
  vault: ['Speziallager', 'lager', 3, 3, { titanium: 20, coolant: 20, concrete: 50 }, 20, 'deepDrill', 'crate', '#7884c8', 'Abgeschirmtes Lager für Quanten- und kosmische Stoffe.', { logi: 9, cap: { special: 400 }, tp: 20 }],
  maglev: ['Magnetbahn-Knoten', 'lager', 2, 2, { steel: 30, motor: 10, circuit: 20 }, 15, 'maglev', 'relay', '#70a8d0', 'Schneller Ferntransport zwischen Lagern.', { logi: 32, cap: {}, tp: 80, use: { el: 15 } }],
  hitech: ['Hochtechnologielager', 'lager', 4, 4, { composite: 40, processor: 20, titanium: 40 }, 40, 'nano', 'crate', '#50b0c0', 'Verdichtet jede Materialart auf engstem Raum.', { logi: 16, cap: { solid: 8000, fluid: 8000, special: 3000 }, tp: 150 }],
  planetstore: ['Planetares Lager', 'lager', 5, 5, { concrete: 500, beam: 100, titanium: 60 }, 50, 'space', 'crate', '#98806c', 'Unterirdische Hallen für den Vorrat einer ganzen Welt.', { logi: 18, cap: { solid: 25000, fluid: 15000 }, tp: 300 }],
  orbital: ['Weltraumlager', 'lager', 5, 5, { titanium: 200, superconductor: 50, colonyPod: 1 }, 90, 'orbital', 'pad', '#a0b8e0', 'Orbitale Lagerstation mit Weltraumaufzug.', { logi: 24, cap: { solid: 60000, fluid: 60000, special: 25000 }, tp: 1000 }],

  station: ['Forschungsstation', 'forschung', 2, 2, { wood: 20, scrap: 15, stone: 10 }, 5, null, 'lab', '#88a0b0', 'Untersucht Fundstücke und erzeugt Forschungspunkte.', {}],
  lab: ['Labor', 'forschung', 3, 3, { glass: 25, wire: 20, brick: 30 }, 12, 'science', 'lab', '#68b0c0', 'Elektrisch betriebene Forschung.', { use: { el: 12 } }],
  institute: ['Forschungsinstitut', 'forschung', 4, 4, { processor: 12, glass: 80, beam: 30, concrete: 80 }, 30, 'processors', 'lab', '#6888d8', 'Spitzenforschung mit Prozessoren.', { use: { el: 60 } }],
  qcomputer: ['Quantencomputer', 'forschung', 4, 4, { quantumCore: 5, superconductor: 40, coolant: 50 }, 60, 'qreactor', 'lab', '#90a0ff', 'Berechnet Möglichkeiten parallel.', { use: { quantum: 30, el: 100 } }],

  hut: ['Unterkunft', 'leben', 2, 2, { plank: 15, fiber: 15 }, 6, 'settlement', 'house', '#c08860', 'Platz für 6 Bewohner. Braucht Nahrung.', { pop: 6, need: { food: .01 } }],
  house: ['Wohnhaus', 'leben', 2, 2, { brick: 30, plank: 20, glass: 8 }, 10, 'construction', 'house', '#c86850', 'Platz für 18 Bewohner. Braucht Nahrung, Wasser und Strom.', { pop: 18, need: { food: .01, water: .01 }, use: { el: 3 } }],
  tower: ['Wohnturm', 'leben', 3, 3, { beam: 25, concrete: 80, glass: 50 }, 25, 'city', 'tower', '#7c94b8', 'Platz für 90 Bewohner. Braucht zusätzlich Medizin.', { pop: 90, need: { food: .008, water: .008, medicine: .0005 }, use: { el: 15 } }],
  arcology: ['Arkologie', 'leben', 5, 5, { composite: 80, titanium: 60, superconductor: 20, concrete: 300 }, 80, 'arcology', 'dome', '#70c0a8', 'Eine Stadt in einem Gebäude: 800 Bewohner.', { pop: 800, need: { food: .005, water: .005, medicine: .0003, plastic: .0002 }, use: { el: 100, th: 40 } }],
  park: ['Lebenspark', 'leben', 2, 2, { fiber: 30, wood: 20, stone: 20 }, 6, 'settlement', 'farm', '#64a060', 'Steigert die Zufriedenheit aller Wohnungen im Umkreis von 10 Feldern.', { happy: 10 }],
  school: ['Schule', 'leben', 3, 3, { brick: 50, glass: 20, plank: 40 }, 14, 'construction', 'house', '#d8b060', 'Bildung für alle: +5 % Forschungspunkte je Schule, höchstens +25 %.', { school: .05, use: { el: 5 } }],
  clinic: ['Krankenhaus', 'leben', 3, 3, { concrete: 60, glass: 40, circuit: 10, medicine: 10 }, 20, 'city', 'lab', '#e87880', 'Steigert die Zufriedenheit im Umkreis von 18 Feldern.', { happy: 18, use: { el: 15 } }],
  service: ['Wartungsstation', 'leben', 2, 2, { iron: 30, gear: 10, machinePart: 5 }, 8, 'maintenance', 'hut', '#d09048', 'Repariert Anlagen im Umkreis von 16 Feldern mit Maschinenteilen.', { repair: 16 }],
  admin: ['Verwaltungszentrum', 'leben', 4, 4, { concrete: 120, glass: 60, circuit: 30, gold: 10 }, 30, 'city', 'tower', '#c8b078', 'Organisiert die Arbeit: +10 % Tempo für alle Anlagen, einmal pro Welt.', { unique: 1, admin: .1, use: { el: 20 } }],

  observatory: ['Observatorium', 'raumfahrt', 3, 3, { glass: 100, sensor: 15, processor: 10, concrete: 60 }, 30, 'space', 'dome', '#8890d0', 'Öffnet den Blick ins All und macht die Kosmoskarte nutzbar.', { use: { el: 40 }, observe: 1 }],
  spaceport: ['Raumhafen', 'raumfahrt', 5, 5, { concrete: 300, beam: 80, titanium: 60, processor: 20 }, 60, 'space', 'pad', '#b0a898', 'Startet Missionen und empfängt Fracht von Kolonien.', { use: { el: 60 }, port: 3 }],
  path: ['Weg', 'deko', 1, 1, { stone: 1 }, .5, null, 'deco', '#a89c8c', 'Gepflasterter Weg.', { deco: 'path' }],
  fence: ['Zaun', 'deko', 1, 1, { wood: 2 }, .5, null, 'deco', '#a87c50', 'Grenzt Felder und Höfe ab.', { deco: 'fence' }],
  lamp: ['Laterne', 'deko', 1, 1, { iron: 2, glass: 1 }, 1, 'metallurgy', 'deco', '#ffd080', 'Leuchtet in der Nacht.', { deco: 'lamp' }],
  flowers: ['Blumenbeet', 'deko', 1, 1, { fiber: 4 }, 1, null, 'deco', '#e88098', 'Farbe für die Aschewelt.', { deco: 'flowers' }],
  fountain: ['Brunnen', 'deko', 2, 2, { stone: 30, pipe: 4 }, 3, 'fluids', 'deco', '#70b8d8', 'Wasser, einfach weil es schön ist.', { deco: 'fountain' }],
  statue: ['Denkmal der Drei', 'deko', 2, 2, { stone: 60, copper: 10 }, 4, 'metallurgy', 'deco', '#c0b498', 'Für die, die blieben, um das Licht zu löschen.', { deco: 'statue' }],
  nexus: ['Der Nexus', 'raumfahrt', 6, 6, { nexusSeed: 1, dimCore: 10, cosmicAlloy: 300, exoticMatter: 100 }, 300, 'nexus', 'portal', '#ffffff', 'Das Herz des Universums. Vernetzt ganze Galaxien.', { unique: 1, use: { dim: 200, cosmic: 100 }, nexus: 1, grid: 20 }],
};
NX.BLD = {};
for (const [id, [name, cat, w, h, cost, t, req, look, color, desc, o]] of Object.entries(bld)) {
  const recs = Object.values(NX.REC).filter(r => r.at.includes(id)).map(r => r.id);
  NX.BLD[id] = { id, name, cat, w, h, cost, t, req, look, color, desc, recs, ...o };
}
// Bauarten: echte Alternativen mit eigenen Vor- und Nachteilen. Kennung = Grundtyp + Endung.
NX.VAR = {
  k: { name: 'kompakt', desc: 'Kleinere Fläche und halbe Kosten, 55 % Leistung.', size: -1, mul: .55, en: .55, cost: .5 },
  g: { name: 'groß', desc: 'Mehr Fläche und doppelte Kosten, 2,1-fache Leistung.', size: 1, mul: 2.1, en: 1.9, cost: 2, req: 'construction' },
  s: { name: 'sparsam', desc: 'Braucht 45 % weniger Energie oder Brennstoff, 80 % Leistung.', size: 0, mul: .8, en: .55, cost: 1.4, req: 'electronics' },
  h: { name: 'Hochleistung', desc: 'Dreifache Leistung auf gleicher Fläche, vierfacher Energiebedarf.', size: 0, mul: 3, en: 4, cost: 3.5, req: 'processors' },
};
const scale = (o, f) => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.max(.01, +(v * f).toFixed(2))]));
for (const d of Object.values(NX.BLD)) {
  const mach = d.recs.length || d.mine, cap = d.cap && Object.keys(d.cap).length;
  if (d.unique || d.port || d.observe || d.deco || !(mach || d.gen || cap || d.pop || d.estore)) continue;
  for (const [s, v] of Object.entries(NX.VAR)) {
    if (s === 'k' && Math.min(d.w, d.h) < 2) continue;
    if (s === 's' && !(d.use && mach) && !d.gen?.fuel) continue;
    if (s === 'h' && !(d.use && mach) && !(d.gen?.fuel)) continue;
    const n = { ...d, id: d.id + '_' + s, base: d.id, vr: s, name: `${d.name}, ${v.name}`, w: d.w + v.size, h: d.h + v.size, t: Math.ceil(d.t * Math.sqrt(v.cost)), req2: v.req, cost: Object.fromEntries(Object.entries(d.cost).map(([k, q]) => [k, Math.ceil(q * v.cost)])) };
    if (mach) n.spd = v.mul;
    if (d.use) n.use = scale(d.use, d.gen && !d.gen.fuel ? v.mul : v.en);
    if (d.gen) n.gen = { ...d.gen, out: scale(d.gen.out, v.mul), fuel: d.gen.fuel && scale(d.gen.fuel, 1 / (s === 's' ? .44 : s === 'h' ? 4 : v.mul)) };
    if (cap) { n.cap = scale(d.cap, v.mul); n.tp = d.tp * v.mul; n.logi = d.logi + v.size; }
    if (d.pop) n.pop = Math.round(d.pop * v.mul);
    if (d.estore) n.estore = scale(d.estore, v.mul);
    NX.BLD[n.id] = n; (d.vars ??= []).push(n.id);
  }
}
NX.baseOf = k => NX.BLD[k].base || k;
NX.isMachine = d => d.recs.length || d.mine;

// Forschung: [Name, Punkte, Voraussetzungen, Beschreibung, nötige Bevölkerung]
const rsh = {
  mining: ['Bergbau', 6, [], 'Systematischer Abbau statt Handarbeit.'],
  metallurgy: ['Metallurgie', 10, [], 'Erze schmelzen, Glas und Ziegel brennen.'],
  logistics: ['Transportwege', 12, [], 'Transportmasten verbinden entfernte Lager.'],
  mechanics: ['Mechanik', 25, ['mining', 'metallurgy'], 'Pressen, Sägewerke und Maschinenteile.'],
  agriculture: ['Landwirtschaft', 25, ['fluids'], 'Felder und nachwachsende Wälder.'],
  fluids: ['Flüssigkeitstechnik', 25, ['mechanics'], 'Pumpen und Tanks.'],
  settlement: ['Siedlungsbau', 40, ['agriculture'], 'Die ersten Menschen kehren zurück.'],
  electricity: ['Elektrizität', 45, ['mechanics'], 'Dynamos, Generatoren und Stromnetze.'],
  construction: ['Bauwesen', 60, ['fluids'], 'Beton, Lagerhäuser und Wohnhäuser.'],
  science: ['Laborforschung', 60, ['electricity'], 'Bessere Methoden, mehr Forschungspunkte.'],
  recycling: ['Recycling', 80, ['electricity'], 'Altes wird Rohstoff.'],
  steel: ['Stahlerzeugung', 120, ['electricity', 'construction'], 'Stahl, Träger und Lichtbogenöfen.'],
  elMining: ['Elektrischer Bergbau', 200, ['electronics'], 'Fördertürme erreichen Bauxit, Quarz, Gold und Lithium.'],
  electronics: ['Elektronik', 160, ['steel', 'science'], 'Montageanlagen für Motoren und Schaltkreise.'],
  steam: ['Dampfkraft', 180, ['steel'], 'Kraftwerke und Prozesswärme.'],
  maintenance: ['Wartungstechnik', 150, ['mechanics', 'science'], 'Automatische Reparatur.'],
  highVoltage: ['Hochspannung', 250, ['steel'], 'Strom über weite Strecken.'],
  solar: ['Erneuerbare Energien', 350, ['elMining'], 'Solaranlagen und Windkraft.'],
  chemistry: ['Chemie', 400, ['elMining'], 'Säuren, Kühlmittel und Sensoren.'],
  biotech: ['Biotechnologie', 450, ['agriculture', 'steel'], 'Gewächshäuser unabhängig vom Boden.'],
  oil: ['Petrochemie', 600, ['chemistry'], 'Öl wird zu Kunststoff und Treibstoff.'],
  batteries: ['Energiespeicher', 600, ['chemistry'], 'Akkus und Wärmespeicher.'],
  aluminium: ['Leichtmetalle', 700, ['chemistry'], 'Aluminium und Gold.'],
  medicine: ['Medizin', 700, ['chemistry', 'settlement'], 'Gesundheit für größere Städte.', 20],
  geothermal: ['Geothermie', 900, ['steam', 'elMining'], 'Die Hitze der Tiefe nutzen.'],
  processors: ['Mikroprozessoren', 1200, ['oil', 'aluminium'], 'Rechenleistung für alles Weitere.'],
  city: ['Stadtplanung', 1500, ['medicine'], 'Wohntürme und Verwaltung.', 40],
  modules: ['Maschinenmodule', 2500, ['processors', 'batteries'], 'Tempo-, Spar- und Ertragsmodule.'],
  maglev: ['Magnetbahn', 2500, ['processors'], 'Transport mit hohem Durchsatz.'],
  deepDrill: ['Tiefbohrung', 3000, ['processors', 'steam'], 'Titan, Uran und Lumenkristalle.'],
  nuclear: ['Kernenergie', 6000, ['deepDrill'], 'Energie aus Atomkernen.'],
  nano: ['Nanotechnologie', 9000, ['deepDrill'], 'Materialien nach Maß.'],
  space: ['Raumfahrt', 14000, ['nano'], 'Der Schritt über den Himmel hinaus.', 100],
  superconduct: ['Supraleitung', 18000, ['nano'], 'Verlustfreie Leiter und Netzknoten.'],
  colonization: ['Kolonisierung', 26000, ['space'], 'Kolonieschiffe für neue Welten.', 150],
  fusion: ['Kernfusion', 40000, ['nuclear', 'superconduct'], 'Die Kraft der Sterne.'],
  arcology: ['Arkologien', 45000, ['superconduct', 'city'], 'Selbstversorgende Megastrukturen.', 300],
  quantum: ['Quantentechnik', 70000, ['superconduct'], 'Qubits und Quantenkerne.'],
  orbital: ['Orbitale Infrastruktur', 80000, ['colonization', 'superconduct'], 'Lager jenseits der Schwerkraft.'],
  qreactor: ['Quantenenergie', 120000, ['quantum', 'fusion'], 'Quantenreaktor, Quantenspeicher, Quantencomputer.'],
  cosmic: ['Kosmische Materie', 300000, ['qreactor', 'colonization'], 'Sternenstaub gewinnen und verarbeiten.'],
  cosmicEnergy: ['Kosmische Energie', 600000, ['cosmic'], 'Strahlung des Alls als Energiequelle.'],
  exotic: ['Exotische Materie', 1000000, ['cosmic'], 'Antimaterie und negative Masse.'],
  dimension: ['Dimensionsphysik', 2500000, ['exotic', 'cosmicEnergy'], 'Türen in andere Räume.', 1000],
  dimEnergy: ['Dimensionsenergie', 4000000, ['dimension'], 'Unerschöpfliche Energiegefälle.'],
  nexus: ['Das Nexus-Projekt', 10000000, ['dimEnergy'], 'Was die Alten begannen, wird vollendet.', 2000],
};
NX.TECH = {};
for (const [id, [name, rp, req, desc, pop = 0]] of Object.entries(rsh)) NX.TECH[id] = { id, name, rp, req, desc, pop };
// Unbegrenzt wiederholbare Forschung
NX.INF = {
  infMine: { name: 'Fördereffizienz', rp: 200, req: ['science'], desc: '+10 % Abbau je Stufe' },
  infSpeed: { name: 'Fertigungstempo', rp: 300, req: ['electronics'], desc: '+6 % Produktionstempo je Stufe' },
  infEnergy: { name: 'Energieausbeute', rp: 300, req: ['steam'], desc: '+8 % Energieerzeugung je Stufe' },
  infStore: { name: 'Lagerverdichtung', rp: 250, req: ['construction'], desc: '+15 % Lagerkapazität je Stufe' },
  infLogi: { name: 'Transportsteuerung', rp: 250, req: ['construction'], desc: '+15 % Transportdurchsatz je Stufe' },
  infLab: { name: 'Forschungsmethodik', rp: 500, req: ['electronics'], desc: '+10 % Forschungspunkte je Stufe' },
  infSpace: { name: 'Kolonialverwaltung', rp: 20000, req: ['colonization'], desc: '+12 % Kolonie-Ertrag und Fracht je Stufe' },
};
NX.infCost = (id, lvl) => Math.round(NX.INF[id].rp * Math.pow(1.55, lvl));

NX.TOOLS = [
  { name: 'Bloße Hände', speed: 1.5, bag: 100, cost: null },
  { name: 'Steinwerkzeug', speed: 2.5, bag: 200, cost: { wood: 10, stone: 10, fiber: 5 }, desc: 'Schaltet Erze, Kohle und Kalkstein für den Abbau von Hand frei.' },
  { name: 'Eisenwerkzeug', speed: 4, bag: 400, cost: { iron: 20, plank: 15 }, desc: 'Baut auch Bauxit, Quarz, Gold und Lithium ab.' },
  { name: 'Stahlwerkzeug', speed: 7, bag: 1000, cost: { steel: 25, machinePart: 10 }, desc: 'Baut Titan, Uran und Lumenkristalle ab.' },
  { name: 'Titan-Exoskelett', speed: 14, bag: 3000, cost: { titanium: 40, motor: 20, processor: 10 }, desc: 'Baut Quantenkristalle ab. Doppeltes Lauftempo.' },
  { name: 'Quantengreifer', speed: 40, bag: 20000, cost: { quantumCore: 3, superconductor: 30 }, desc: 'Kann Sternenstaub mit bloßer Hand greifen.' },
];

// Fragmente der Vergangenheit, gefunden in Ruinen
NX.LORE = [
  ['Der leere Platz', 'Die Tische sind noch gedeckt. Es gab keinen Kampf. Alle sind im selben Moment aufgestanden und gegangen.'],
  ['Wartungsprotokoll 7741', '„Netzfrequenz schwankt seit drei Tagen. Zentrale sagt, das Signal käme von außen. Von wo außen?“'],
  ['Kinderzeichnung', 'Eine Sonne, ein Haus und darüber ein großer weißer Ring. Darunter steht: „Da gehen wir hin.“'],
  ['Bohrkern 12', 'Unter der Ascheschicht liegt eine zweite, viel ältere. Diese Welt wurde nicht zum ersten Mal zerstört.'],
  ['Funkspruch ohne Absender', '„Baut nicht größer. Baut verbundener.“ Er wiederholt sich alle elf Stunden.'],
  ['Die Lumen-Archive', 'Die Kristalle speichern Erinnerungen. Wer sie berührt, träumt von einem Himmel mit zwei Monden.'],
  ['Notiz einer Ingenieurin', '„Der Samen braucht vier Kerne. Wir haben drei. Wir starten trotzdem.“'],
  ['Der Riss', 'Hier wächst nichts. Kompasse zeigen nach unten. Der Boden summt in derselben Frequenz wie das alte Netz.'],
  ['Protokoll des letzten Rates', 'Es wurde mit 41 zu 3 Stimmen beschlossen, durch den Ring zu gehen. Die drei blieben, um das Licht zu löschen.'],
  ['Die Drei', 'Drei Gräber, sorgfältig gepflegt. Auf dem jüngsten: „Die Maschine lernt jetzt allein.“'],
  ['Nexus-Kernspeicher', 'Eine Drohne wurde zurückgelassen, mit einem einzigen Auftrag: aufwachen, wenn die Welt wieder atmen kann. Das bist du.'],
  ['Letzte Nachricht', '„Wir warten auf der anderen Seite. Nimm dir Zeit. Bau es diesmal richtig.“'],
];
NX.RUIN = ['Zerstörtes Gebäude', 'Verlassene Maschine', 'Alte Forschungsstation', 'Beschädigte Energiequelle', 'Geheimnisvolle Ruine', 'Kosmisches Überrest-Feld'];
})();
