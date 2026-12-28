// 312 Relikte in 13 Seltenheiten. Jeder Name ist einzigartig, Boni und Höchstmengen sind je Relikt festgelegt.
export const RARITIES = [ // Name, Farbe, Bonus je Exemplar, Grundmenge, Gewicht
  ['Gewöhnlich', '#b9c4c2', .02, 50, 1000], ['Ungewöhnlich', '#7fd68a', .03, 45, 480], ['Selten', '#5db4ff', .05, 40, 200], ['Episch', '#c084fc', .08, 35, 75], ['Legendär', '#ffb020', .15, 30, 24],
  ['Mythisch', '#ff5d73', .3, 25, 7], ['Transzendent', '#4df0d0', .6, 20, 2], ['Göttlich', '#fff0a0', 1.2, 16, .55], ['Kosmisch', '#8f8bff', 2.5, 12, .14], ['Universal', '#ff8ae2', 5, 10, .035], ['Multiversal', '#f4ffff', 12, 8, .008],
  ['Geheim', '#ff9a3d', 25, 3, 0], ['Einzigartig', '#ffffff', 99, 1, 0], ['Weltenfund', '#7dffc4', 3, 5, 0],
].map(([name, color, bonus, cap, w], i) => ({ i, name, color, bonus, cap, w }));

const NAMES = [
  'Rostiger Kompass|Sternensand|Graue Feder|Stumpfer Meißel|Kieselstein der Frühe|Zerbrochene Lupe|Kupferdraht|Verblasste Karte|Tonscherbe|Alter Knopf|Quarzkorn|Holzamulett|Bleikugel|Zinnlöffel|Öllampe|Muschelsplitter|Leinenband|Kreidestück|Eisennagel|Getrocknete Blüte|Bernsteintropfen|Messingglocke|Schieferplatte|Wachssiegel|Garnrolle|Kohlestift|Knochenwürfel|Lederbeutel|Glasperle|Moosstein|Angelhaken|Strohpuppe|Reisepass ohne Namen|Salzkristall|Regenrohr|Kerzenstummel|Papierkranich|Hufeisen|Sanduhr ohne Sand|Kreisel',
  'Silberner Zirkel|Grünes Prisma|Magnetnadel|Windspiel der Leere|Jadefrosch|Funkelnder Schlüssel|Tintenfass der Kartografen|Elektrische Eichel|Flüsternde Muschel|Mondsteinring|Kupferauge|Gläserner Käfer|Taschenplanet|Klappernde Maske|Malachitspiegel|Nebelflasche|Zahnrad der Lehrlinge|Funkenschachtel|Astrolabium|Bronzekrähe|Moosige Krone|Leuchtpilz|Schallplatte des Windes|Achatauge|Federwaage|Kristallflöte|Gravierte Münze|Reisender Kaktus|Wetterhahn|Versteinertes Ei|Kompassrose|Spieluhr|Türkisfisch|Meteoritensplitter|Zinnsoldat der Garde|Kletterseil ins Nichts',
  'Saphirauge|Gefangener Blitz|Blaue Laterne|Uhrwerk eines Riesen|Karte der Gezeiten|Eisblume|Schwebender Stein|Kobaltherz|Tagebuch eines Astronomen|Schlüssel zu keiner Tür|Sternwartenlinse|Azurdrache aus Glas|Tränenphiole|Gyroskop|Singende Klinge|Mitternachtstinte|Opalschlange|Lotuslampe|Quecksilberspiegel|Fernrohr der Träume|Runenstein|Perle der Tiefsee|Teslaspule|Hologrammwürfel|Frostkrone|Wanderstab der Kometen|Nordlichtglas|Atommodell aus Gold|Stille in Dosen|Kaiserliches Siegel|Schmetterling aus Licht|Kapitänsuhr|Nautilusgehäuse|Magnetherz',
  'Amethystthron|Maske der Sphinx|Schattenlaterne|Violetter Stern|Herz einer Maschine|Klaue des Nebeltiers|Zauberwürfel der Zeit|Obsidiankatze|Buch der leeren Seiten|Kronleuchter der Milchstraße|Fesseln der Schwerkraft|Phönixasche|Irrlichtlaterne|Kristallschädel|Orchidee der Nacht|Webstuhl der Muster|Sphärenkugel|Runenhammer|Gefaltete Sekunde|Auge des Sturms|Trichter der Winde|Drachenschuppe|Mechanische Nachtigall|Prunkschale der Leere|Zepter der Gezeiten|Labyrinth im Glas|Morgenstern|Alraune|Violine ohne Saiten|Portalfragment',
  'Krone der ersten Sonne|Excaliburs Schatten|Goldenes Vlies|Sonnenwagenrad|Hammer der Sterne|Kelch der Unendlichkeit|Phönixfeder|Drachenherz|Schild der Morgenröte|Zepter von Atlantis|Goldene Schallplatte|Helm der Unsichtbarkeit|Stein der Weisen|Ariadnefaden|Büchse der Pandora|Auge des Horus|Speer des Lichts|Flügel des Ikarus|Greifenkralle|Ring der Planeten|Weltenbaumzweig|Sonnenuhr der Könige|Goldener Apfel|Löwentor|Glocke der Titanen|Feuer des Prometheus|Siegel Salomos|Lyra des Orpheus',
  'Blut eines Sterns|Zahn des Leviathans|Gorgonenspiegel|Rubinroter Zyklon|Einhorn aus Plasma|Kraken im Tropfen|Mantel der Dämmerung|Ambossrest der Schöpfung|Rose aus Antimaterie|Pakt der Riesen|Mondsichel|Horn des Behemoth|Karmesinkomet|Letzter Mammutzahn|Feder des Donnervogels|Sphinxrätsel|Hydraauge|Granatapfel der Unterwelt|Brennender Eiszapfen|Wolfskopfnebel|Chimärenfell|Zyklopenlinse|Magmaorchidee|Walkürenhelm|Nornenschere|Basiliskenei',
  'Gedanke ohne Denker|Form der Stille|Fünfte Himmelsrichtung|Kreis mit Ecken|Farbe hinter Violett|Gefrorener Moment|Nichts in Seide|Umgekehrter Regen|Echo vor dem Ruf|Leeres Zentrum|Schatten des Lichts|Brücke aus Absicht|Atem des Raums|Lächeln der Leere|Gewicht der Erinnerung|Zahl zwischen Drei und Vier|Spiegel ohne Seite|Wurzel aus Zeit|Traum eines Photons|Schwelle|Lotus der tausend Welten|Unendliche Treppe|Klang der Farbe|Türloses Tor',
  'Erster Sonnenstrahl|Träne der Schöpferin|Handschuh des Weltenschmieds|Heiligenschein|Ambrosia|Blitz des Göttervaters|Dreizack der Meere|Buch des Lebens|Waage der Welten|Goldener Atem|Auge der Vorsehung|Himmelsleiter|Flamme ohne Rauch|Hirtenstab der Sterne|Thron aus Licht|Schlüssel des Himmels|Stimme im Dornbusch|Schleier der Isis|Honigmond|Feder der Wahrheit|Siebter Tag|Glocke des Anfangs',
  'Splitter des Urknalls|Hintergrundrauschen|Gürtel des Orion|Pulsarherz|Magnetarkern|Quasarlinse|Andromedas Kette|Ringe eines toten Planeten|Supernova in Bernstein|Neutronenträne|Kosmischer Faden|Dunkler Halo|Sonnenwindharfe|Horizontring|Schwarzer Diamant der Singularität|Wiege der Sterne|Gammablitz im Glas|Gravitationswelle auf Papier|Säulen der Schöpfung|Kometenschweif',
  'Naturkonstante h|Lichtgeschwindigkeit im Marmeladenglas|Weltformel, Seite eins|Letztes Proton|Pfeil der Zeit|Hubbles Notizbuch|Baupause des Raums|Entropieuhr|Null und Unendlich|Nahtstelle der Realität|Urgesetz|Vakuum erster Güte|Maßstab aller Dinge|Kausalknoten|Samen eines Universums|Wärmetod in Watte',
  'Andere Version dieses Relikts|Schlüsselbund der Welten|Weggabelung|Chor aller Möglichkeiten|Spiegelsaal der Universen|Karte zu dir selbst|Naht zwischen Welten|Würfel mit allen Augen|Kollidierende Branen|Baum der Zeitlinien|Fahrkarte nach Überall|Blasenkammer der Welten|Gemeinsamer Nenner|Reisepass des Multiversums',
  'Siebenfacher Herzschlag|Dreizehnter Buchstabe|Geduld des Kosmos|Mitternachtssiegel|Antwort Zweiundvierzig|Schwarmmuster|Zebrazahl|Kartografenkrone|Stiller Beobachter|Regenbogenfusion|Goldene Verschwendung|Endloser Kreis',
  'Erster Prestigestern|Sechster Prestigestern|Urstein des Aufstiegs|Krone des Ersten Lichts|Tor nach Kryon|Meisterbrief der Prüfungen|Sammlerauge|Tausendfaches Leben|Schöpfersiegel|Ich war hier',
].map(s => s.split('|'));

const UNIQUE_V = [1, 2, 4, 4, 9, 9, 3, 1, 19, 1]; // einzigartige Relikte: spürbar, aber kein Sprung um das Hundertfache
const POOL = ['all', 'res', 'click', 'd15', 'fus', 'dept', 'off', 'all', 'rbp', 'cost', 'prm', 'all', 'uni', 'mgr', 'd16', 'dept', 'ascm', 'rbn', 'luck', 'all'];
const DAMP = { luck: .15, off: .2, uni: .4, rbn: .3, rbp: .5, fus: .5, mgr: .5, res: .6, d16: .6, d15: .8 }; // empfindliche Typen schwächer
let n = 0;
export const RELICS = NAMES.flatMap((list, r) => list.map((name, k) => {
  const id = n++, R = RARITIES[r];
  let t = POOL[(id * 7 + r * 3) % POOL.length];
  if (r >= 11) t = ['all', 'prm', 'res'][k % 3];
  if (t === 'dept') t = 'd' + (1 + (id * 11) % 26);
  let v = +(R.bonus * (DAMP[t] || 1) * (.8 + ((id * 37) % 9) * .05)).toPrecision(2);
  if (r === 11) v = +(v / 10).toPrecision(2); // Geheimnisse findet man oft schon früh
  if (r === 12) v = UNIQUE_V[k];
  return { id, name, r, t, v, fx: `${t}+${v}`, max: r === 12 ? 1 : Math.max(1, Math.round(R.cap * (.7 + ((id * 53) % 13) * .05))), k };
}));
// Universumsrelikte: angehängt, damit die Nummern der ersten 312 unverändert bleiben. Drei je Welt, nur von Weltbossen
[['Laterne des Ersten Morgens', 'Brennglas der Schöpferin', 'Splitter der Ursonne'], ['Träne der Frostkönigin', 'Schlittschuh des Mondes', 'Atem im Eisblock'], ['Hammer des Magmaherrn', 'Glühende Feder', 'Drachenzahn aus Obsidian'], ['Verstummte Glocke', 'Taktstock der Sphären', 'Letzte Note'], ['Zeiger ohne Uhr', 'Sandkorn der Äonen', 'Gestern im Glas'], ['Schatten eines Schattens', 'Maske der Eklipse', 'Schwarzes Licht']]
  .forEach((l, u) => l.forEach((name, k) => { const id = n++, t = ['mat', 'all', 'bos'][k], v = [.3, 2 + u, .25][k]; RELICS.push({ id, name, r: 13, t, v, fx: `${t}+${v}`, max: 5, k: u * 3 + k, u: u + 1 }); }));
export const BY_RARITY = RARITIES.map((_, r) => RELICS.filter(x => x.r === r));
export const SET_FX = ['all*3', 'click*20', 'd15*4', 'res*2', 'all*25', 'cost*100', 'prm*20', 'uni*2', 'all*1e3', 'speed*1.2', 'all*1e6', 'luck*1.5', 'all*1e9', 'mat*5'].map(s => s.replace(/1e(\d+)/, (_, e) => String(10 ** e)));
export const CHESTS = [
  { id: 0, name: 'Urenergie-Ziehung', text: 'Bezahlt mit Urenergie', top: 6, luck: 1 },
  { id: 1, name: 'Staub-Ziehung', text: 'Bezahlt mit Reliktstaub', top: 8, luck: 1.8 },
  { id: 2, name: 'Universums-Ziehung', text: 'Bezahlt mit der Währung des aktuellen Universums', top: 10, luck: 4 },
];
