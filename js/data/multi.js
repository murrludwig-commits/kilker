// Multiversum: jede Welt mit eigener Landschaft, Ressourcen, Maschinen, Gesetzen und Bosskampf. Nummern: 1, 2, 3 … normale, 101 bis 106 geheime, 107 der Ursprung
import { universe } from './universes.js';
const W = (land, res, mach, giga, boss, law, lawFx, speed) => ({ land, res, mach, giga, boss, law, lawFx, speed });
const HAND = [
  W(0, ['Lichtstaub', 'Sonnenperle', 'Erster Strahl'], ['Lichtsieb', 'Perlenschleuse', 'Strahlenfalle'], 'Leuchtturm der Schöpfung', ['Glutwächter', 0], null, null, 1),
  W(1, ['Reifkorn', 'Gletscherherz', 'Ewiges Eis'], ['Reifharke', 'Gletscherbohrer', 'Nullpunktkammer'], 'Palast aus Eis', ['Frostkoloss', 1], null, null, .8),
  W(2, ['Schlacke', 'Glutkern', 'Drachenatem'], ['Schlackebagger', 'Kernzange', 'Drachenesse'], 'Vulkankrone', ['Lavafürst', 2], null, null, 1.3),
  W(3, ['Nachhall', 'Klangkristall', 'Reiner Ton'], ['Echofänger', 'Kristallharfe', 'Tonkathedrale'], 'Orgel der Sphären', ['Misston', 3], null, null, 1),
  W(4, ['Sandkorn', 'Verlorene Stunde', 'Letzte Sekunde'], ['Sandrinne', 'Stundenfänger', 'Sekundenpresse der Ewigkeit'], 'Uhrwerk der Äonen', ['Stundenfresser', 4], null, null, .6),
  W(5, ['Schattenfaden', 'Halblicht', 'Schwarze Sonne'], ['Fadenspule', 'Dämmerlinse', 'Sonnenkäfig'], 'Turm der Eklipse', ['Zwillingsschatten', 5], null, null, 1.1),
];
const SECRET = [
  W(6, ['Traumfetzen', 'Schlafsand', 'Klarer Traum'], ['Traumnetz', 'Sandmannmühle', 'Traumpresse'], 'Bett des Kosmos', ['Albtraum', 3], 'Ertrag ×20, aber Klicks nur ein Zehntel', { all: 1.3, click: -1 }, 2),
  W(7, ['Spielstein', 'Glückswürfel', 'Joker'], ['Würfelbecher', 'Kartenmischer', 'Glücksmaschine'], 'Kasino der Götter', ['Bankhalter', 4], 'Reliktglück ×3, aber Ressourcen −50 %', { luck: .477, res: -.301 }, 1),
  W(8, ['Zahnrädchen', 'Uhrfeder', 'Denkender Kern'], ['Ölkanne', 'Federwerk', 'Gedankenschmiede'], 'Mutter aller Maschinen', ['Fehlfunktion', 2], 'Maschinen ×20, aber Tempo ×0,8', { fus: 1.3, speed: -.097 }, 1.5),
  W(9, ['Papierschnipsel', 'Tintenklecks', 'Leere Seite'], ['Schere', 'Federkiel', 'Druckerpresse'], 'Bibliothek des Ungeschriebenen', ['Radiergummi', 1], 'Forschung ×100, aber Urenergie nur ein Drittel', { d15: 2, all: -.477 }, 1),
  W(10, ['Samenkorn', 'Mondblüte', 'Weltenfrucht'], ['Gießkanne', 'Blütenstand', 'Weltengarten'], 'Baum der Bäume', ['Dornenkönigin', 2], 'Ressourcen ×10, aber Anlagen kosten hundertmal so viel', { res: 1, cost: -2 }, 1.8),
  W(11, ['Stille', 'Leerstelle', 'Das Nichts'], ['Schweigekammer', 'Lückenfinder', 'Nichtsmaschine'], 'Thron der Leere', ['Niemand', 5], 'Tempo ×2, aber kein Klick zählt mehr als ein Hundertstel', { speed: .301, click: -2 }, 3),
  W(12, ['Urstoff', 'Erster Gedanke', 'Schöpfungswort'], ['Urstoffquelle', 'Gedankenspiegel', 'Wortschmiede'], 'Wiege aller Universen', ['Echo des AION', 4], 'Alles ×10. Hier gelten keine Nachteile', { all: 1, res: 1, click: 1, fus: 1 }, 2),
];
const PRE = ['Dunst', 'Kristall', 'Seele der Welt'].map((x, i) => (i === 2 ? 'Weltenkern' : x)), cache = new Map();
export const world = u => { // Beschreibung einer Welt, für ferne Universen erzeugt
  if (u > 100) return SECRET[u - 101]; if (u <= 6) return HAND[u - 1]; if (cache.has(u)) return cache.get(u);
  const n = universe(u).name.split('-')[0], b = HAND[(u * 5) % 6], w = W((u * 5) % 12, PRE.map(p => `${n}-${p}`), ['Sammler', 'Verdichter', 'Veredler'].map(p => `${n}-${p}`), `Monument von ${n}`, [`Titan von ${n}`, u % 6], null, null, .7 + (u * 37 % 10) / 8); cache.set(u, w); return w;
};
export const RAR = [['gewöhnlich', '#b9c4c2'], ['selten', '#5db4ff'], ['legendär', '#ffb020']];
export const MECHN = [ // Eigenheiten der Bosse
  ['Offener Kampf', 'Klicke so schnell du kannst.'], ['Eispanzer', 'Alle paar Sekunden schützt ihn ein Panzer. Warte, bis er bricht.'], ['Glühende Heilung', 'Er heilt sich ständig. Lass nicht nach.'], ['Takt', 'Triff im hellen Moment, dann zählt jeder Klick doppelt.'], ['Zeitfalle', 'Am Anfang zäh, im letzten Drittel dreifach verwundbar.'], ['Doppelgesicht', 'Er wechselt zwischen Licht und Schatten. Nur das Licht ist verletzlich.'],
];
const M = (name, a, b, fx, text) => ({ name, in: [a, b], fx, text });
export const MATS = [ // Materialien aus zwei Weltressourcen [Universum, Nummer]
  M('Leuchtglas', [1, 0], [1, 1], 'all*1.4', 'Klar wie ein erster Gedanke.'), M('Strahlenstahl', [1, 1], [1, 2], 'fus*1.2', 'Nie rostend, immer warm.'), M('Lichtfeder', [1, 0], [1, 2], 'click*1.6', 'Leicht genug für jeden Finger.'),
  M('Nordlichtseide', [1, 1], [2, 0], 'res*1.12', 'Gewebt aus Kälte und Morgen.'), M('Frostbronze', [1, 0], [2, 1], 'cost*2', 'Hält jeden Preis klein.'), M('Dampfkern', [2, 1], [3, 0], 'all*2', 'Eis trifft Glut, nichts explodiert. Meistens.'), M('Obsidianspiegel', [3, 1], [1, 2], 'luck*1.05', 'Er zeigt, wo etwas liegt.'), M('Singendes Metall', [4, 0], [3, 2], 'speed*1.02', 'Es summt, wenn es arbeitet.'),
  M('Zeitglas', [5, 1], [4, 1], 'off+0.1', 'In ihm fällt der Sand nach oben.'), M('Dämmerstoff', [6, 0], [5, 2], 'rbn*1.2', 'Weder Tag noch Nacht.'), M('Traumlegierung', [101, 0], [1, 1], 'all*5', 'Man erinnert sich kaum, sie gemacht zu haben.'), M('Glückspatina', [102, 0], [1, 2], 'luck*1.08', 'Legt sich auf alles, was funkelt.'), M('Denkstahl', [103, 1], [3, 1], 'd15*2', 'Er hat Fragen.'), M('Unbeschriebenes', [104, 2], [2, 2], 'uni*1.3', 'Darauf passt noch alles.'), M('Weltenholz', [105, 1], [4, 0], 'mat*1.2', 'Es wächst weiter, auch geschnitten.'), M('Leermaterial', [106, 0], [6, 1], 'bos*1.3', 'Wiegt nichts, trifft hart.'), M('Urmaterie', [107, 0], [1, 0], 'all*10 res*1.3', 'Der Stoff, aus dem die Stoffe sind.'),
].map((m, i) => ({ ...m, i }));
export const GATES = 12; // so viele Dimensionstore lassen sich bauen
export const EVENTS = [ // Weltereignisse: Name, Text, Dauer
  ['Kosmische Katastrophe', 'Ein Riss geht durch die Welt. Setze Ressourcen ein, um sie zu schützen, oder halte es aus.', 60], ['Energieanomalie', 'Die Naturgesetze wackeln. Greif zu, solange es dauert.', 45], ['Ressourcenregen', 'Es regnet Weltressourcen. Sammle sie mit jedem Tipp ein.', 25], ['Kosmisches Wesen', 'Etwas Riesiges und Sanftes zieht vorbei. Besänftige es mit fünfzehn Berührungen.', 30], ['Invasion', 'Fremde Schiffe greifen an. Schlage sie zurück.', 60], ['Wandernder Händler', 'Er tauscht zehn gewöhnliche Ressourcen gegen etwas Besonderes.', 50], ['Flackerndes Portal', 'Ein Portal, das auf keiner Karte steht. Vielleicht führt es irgendwohin.', 25], ['Sternenstille', 'Für einen Moment hält alles den Atem an. Danach läuft es schneller.', 40],
];
export const LANDS = ['Lichtebene', 'Eiswüste', 'Lavameer', 'Klangtal', 'Dünen der Zeit', 'Dämmerwald', 'Wolkenbetten', 'Spieltischberge', 'Zahnradstadt', 'Papiergebirge', 'Hängende Gärten', 'Die Leere', 'Quellgrund'];
export const freshM = () => ({ w: {}, sec: [], calm: 0, gates: 0, mats: MATS.map(() => 0), core: 0, bm: 0, ev: null, next: 300, trades: 0, relic: {} });
