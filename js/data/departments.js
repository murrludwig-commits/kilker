// Neun Bereiche: Urenergie und acht weitere. u = log10 der Freischaltkosten-Skala, from = Vorstufe der Produktionskette (ab der vierten Anlage kosten sie deren Ressource)
// fx = Synergieeffekt aus der gesamten Ressourcenmenge dieses Durchlaufs, p = Stärke, need = Freischaltbedingungen (alle nötig)
import { setDeptNames } from './effects.js';
const T = (sym, name, res, hue, u, from, fx, p, prods, need, text) => ({ sym, name, res, hue, u, from, fx, p, prods, need, text });
const LIVE = {
  1: T('En', 'Energieproduktion', 'Urenergie', 46, 0, 0, null, 0, ['Vakuumfunke', 'Quantenfeld', 'Nullpunktreaktor', 'Plasmakern', 'Urknallkammer', 'Singularitätsofen', 'Zeitstromturbine', 'Raumfaltenwerk', 'Dimensionsdynamo', 'Weltenherz', 'Ewigkeitsquelle', 'Allschöpfer'], [], 'Der Ursprung von allem. Alle anderen Bereiche machen sie stärker.'),
  2: T('Te', 'Teilchen', 'Teilchen', 355, 2.7, 1, 'all', .12, ['Quarkquelle', 'Leptonenfalle', 'Gluonenweber', 'Hadronenring', 'Teilchenkaskade', 'Higgs-Brunnen', 'Neutrinofänger', 'Stringharfe'], [['E', 2.5]], 'Aus Energie werden Teilchen. Je mehr du davon herstellst, desto mehr Urenergie bekommst du.'),
  3: T('Ma', 'Atome', 'Atome', 14, 4.6, 2, 'all', .12, ['Protonenbinder', 'Neutronenofen', 'Elektronenhülle', 'Isotopenmühle', 'Materieschmiede', 'Kernspindel', 'Orbitalschmiede', 'Atomkathedrale'], [['own', 2, -1, 10], ['E', 4.3]], 'Aus Teilchen werden Atome. Sie verstärken Urenergie und sind Baustoff für fast alles Weitere.'),
  15: T('Fo', 'Forschung', 'Forschungspunkte', 200, 7.6, 3, 'all', .05, ['Notizbuch', 'Labor', 'Teilchenbeschleuniger', 'Orbitalobservatorium', 'Allwissendes Archiv', 'Denkfabrik', 'Quantenbibliothek', 'Letzte Frage'], [['E', 7.2]], 'Liefert Forschungspunkte. Mit ihnen startest du Forschungen, die dich dauerhaft stärker machen.'),
  16: T('Re', 'Ausgrabung', 'Reliktstaub', 300, 8.4, 3, 'luck', .03, ['Pinselset', 'Grabungsteam', 'Sternenkarte', 'Zeitgruft', 'Ahnenschrein', 'Tempelruine', 'Versunkene Stadt', 'Schatzkammer der Götter'], [['rb', 1], ['E', 8]], 'Gräbt Reliktstaub aus. Damit ziehst du Relikte mit besseren Chancen.'),
  7: T('Mf', 'Maschinen', 'Maschinenteile', 210, 11.4, 3, 'fus', .07, ['Zahnradpresse', 'Montagearm', 'Fließband', 'Gigafabrik', 'Selbstbau-Komplex', 'Nanoschwarm', 'Planetenfabrik', 'Maschinenmutter'], [['res', 3, 5], ['E', 10.4]], 'Stellt Maschinenteile her. Damit baust du Maschinen in der Werkstatt und schaltest Automaten frei.'),
  9: T('Pl', 'Planeten', 'Planetoide', 130, 15, 7, 'all', .14, ['Staubscheibe', 'Gesteinssammler', 'Mondwerft', 'Mantelpumpe', 'Weltenformer', 'Ringformer', 'Ozeanquelle', 'Wanderplanet'], [['rb', 1], ['E', 14]], 'Sammelt Planetoide. Sie verstärken Urenergie, und du baust damit dein eigenes Sonnensystem.'),
  10: T('So', 'Sterne', 'Sternenlicht', 40, 26, 9, 'all', .15, ['Protostern', 'Gelber Zwerg', 'Blauer Riese', 'Pulsarfarm', 'Dysonsphäre', 'Roter Überriese', 'Sternenwiege', 'Hypernova'], [['pr', 1], ['E', 25]], 'Zündet Planetoide zu Sternen. Ihr Licht verstärkt Urenergie kräftig.'),
  11: T('Ga', 'Galaxien', 'Spiralarme', 262, 46, 10, 'all', .16, ['Sternhaufen', 'Zwerggalaxie', 'Spiralgalaxie', 'Quasar', 'Superhaufen', 'Balkenspirale', 'Galaxienkollision', 'Laniakea'], [['pr', 2], ['E', 45]], 'Ordnet Sterne zu Spiralarmen, der stärkste Schub für deine Urenergie.'),
};
// Reihenfolge der Bereiche. Die Nummern stammen aus der Zeit mit 26 Abteilungen und stehen so in Spielständen
export const ORDER = [1, 2, 3, 15, 16, 7, 9, 10, 11];
export const ord = d => ORDER.indexOf(d) + 1; // 1 bis 9, 0 = gibt es nicht mehr
const NONE = { gone: 1, sym: '', name: '', res: '', hue: 0, u: 1e6, from: 0, fx: null, p: 0, prods: [], need: [['E', 1e9]], text: '' };
export const DEPTS = Array.from({ length: 26 }, (_, i) => ({ ...(LIVE[i + 1] || NONE), id: i + 1 }));
export const AREAS = ORDER.map(d => DEPTS[d - 1]);
setDeptNames(i => DEPTS[i - 1].name, i => DEPTS[0].prods[i - 1]);

// Anlagen: Kosten (log10 relativ zu u), Kostenwachstum, Grundertrag pro Sekunde
export const E_COST = [1, 2, 3.3, 4.8, 6.6, 9, 12.5, 17, 23, 31, 42, 57], E_BASE = [.12, 1, 14, 260, 7e3, 2e5, 6e6, 4e8, 1e11, 1e14, 1e18, 1e23], E_GROW = [1.13, 1.14, 1.15, 1.16, 1.17, 1.18, 1.19, 1.2, 1.21, 1.22, 1.23, 1.24];
export const R_COST = [0, 1.6, 3.4], R_BASE = [.05, .5, 6, 90, 2000, 5e4, 1.5e6, 5e7], R_GROW = [1.14, 1.16, 1.18, 1.22, 1.25, 1.26, 1.28, 1.3];
export const CHAIN_COST = [3, 5.5, 8.5, 12, 16]; // log10 der Vorstufenressource ab der vierten Anlage

// Entwicklungsstufen je Abteilung
export const EVO_AT = [50, 125, 250, 400, 600], EVO_COST = [3, 5, 8, 12, 17];
export const EVO_NAMES = ['Keim', 'Wachstum', 'Reife', 'Vollendung', 'Transzendenz', 'Singularität'];
