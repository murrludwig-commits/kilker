// 26 Abteilungen. u = log10 der Freischaltkosten-Skala, from = Vorstufe der Produktionskette (Anlagen 4 und 5 kosten deren Ressource)
// fx = Synergieeffekt aus der gesamten Ressourcenmenge dieses Durchlaufs, p = Stärke, need = Freischaltbedingungen (alle nötig)
import { setDeptNames } from './effects.js';
const T = (sym, name, res, hue, u, from, fx, p, prods, need, text) => ({ sym, name, res, hue, u, from, fx, p, prods, need, text });
export const DEPTS = [
  T('En', 'Energieproduktion', 'Urenergie', 46, 0, 0, null, 0, ['Vakuumfunke', 'Quantenfeld', 'Nullpunktreaktor', 'Plasmakern', 'Urknallkammer'], [], 'Der Ursprung von allem. Jede andere Abteilung verstärkt diese hier.'),
  T('Te', 'Teilchenproduktion', 'Teilchen', 355, 2.7, 1, 'all', .1, ['Quarkquelle', 'Leptonenfalle', 'Gluonenweber', 'Hadronenring', 'Teilchenkaskade'], [['E', 2.5]], 'Kondensiert Energie zu Teilchen.'),
  T('Ma', 'Materie und Atome', 'Atome', 14, 4.6, 2, 'all', .1, ['Protonenbinder', 'Neutronenofen', 'Elektronenhülle', 'Isotopenmühle', 'Materieschmiede'], [['own', 2, -1, 10], ['E', 4.3]], 'Bindet Teilchen zu stabilen Atomen.'),
  T('El', 'Elemente und Moleküle', 'Moleküle', 172, 6.8, 3, 'all', .09, ['Wasserstofftank', 'Kohlenstoffgitter', 'Molekülwebstuhl', 'Polymerspinne', 'Elementgenerator'], [['res', 3, 2.7], ['E', 6.4]], 'Ordnet Atome zu Elementen und Molekülen.'),
  T('Ch', 'Chemische Prozesse', 'Reagenzien', 96, 8.6, 4, 'res', .05, ['Katalysator', 'Säurebad', 'Destillationsturm', 'Kettenreaktor', 'Alchemiekern'], [['res', 4, 2.5], ['E', 7.9]], 'Reaktionen beschleunigen alle Ressourcen.'),
  T('St', 'Materialherstellung', 'Legierungen', 28, 10.2, 5, 'all', .08, ['Schmelztiegel', 'Kristallzucht', 'Nanofaserwerk', 'Metamaterialpresse', 'Sternstahlhütte'], [['res', 5, 2], ['E', 9.3]], 'Aus Chemie werden Werkstoffe.'),
  T('Mf', 'Maschinen und Fabriken', 'Maschinenteile', 210, 11.4, 6, 'fus', .05, ['Zahnradpresse', 'Montagearm', 'Fließband', 'Gigafabrik', 'Selbstbau-Komplex'], [['res', 6, 2], ['E', 10.4]], 'Liefert Teile für Werkstatt und Maschinenfusion.'),
  T('Au', 'Automatisierungszentren', 'Steuerkerne', 188, 12.6, 7, 'mgr', .05, ['Relaisschrank', 'Steuerpult', 'Neuronales Netz', 'Leitwarte', 'Autonomer Geist'], [['res', 7, 2], ['E', 11.5]], 'Liefert Steuerkerne für alle Automatisierungen.'),
  T('Pl', 'Planeten und Monde', 'Planetoide', 130, 14, 6, 'all', .08, ['Staubscheibe', 'Gesteinssammler', 'Mondwerft', 'Mantelpumpe', 'Weltenformer'], [['rb', 1], ['E', 12.8]], 'Materialien ballen sich zu Welten.'),
  T('So', 'Sterne und Sonnensysteme', 'Sternenlicht', 40, 16, 9, 'all', .08, ['Protostern', 'Gelber Zwerg', 'Blauer Riese', 'Pulsarfarm', 'Dysonsphäre'], [['rb', 5], ['res', 9, 2.5], ['E', 14]], 'Zündet Planetenmasse zu Sternen.'),
  T('Ga', 'Galaxien', 'Spiralarme', 262, 18, 10, 'all', .08, ['Sternhaufen', 'Zwerggalaxie', 'Spiralgalaxie', 'Quasar', 'Superhaufen'], [['rs', 'k4'], ['E', 15.6]], 'Milliarden Sterne in einer Spirale.'),
  T('Sl', 'Schwarze Löcher', 'Singularitäten', 322, 25, 11, 'cost', .1, ['Kollapsar', 'Ereignishorizont', 'Akkretionsscheibe', 'Hawking-Falle', 'Titan-Singularität'], [['pr', 1], ['E', 24]], 'Verschlucken die Kosten deiner Anlagen.'),
  T('Un', 'Universumsentwicklung', 'Raumzeitgewebe', 232, 48, 12, 'all', .08, ['Inflationsblase', 'Kosmisches Netz', 'Hubble-Motor', 'Naturkonstante', 'Weltformel'], [['pr', 1], ['E', 47]], 'Formt ganze Universen aus Singularitäten.'),
  T('Di', 'Dimensionen und Multiversum', 'Dimensionssplitter', 282, 98, 13, 'all', .08, ['Faltraum', 'Tesserakt', 'Branenkollision', 'Spiegelwelt', 'Multiversum-Saat'], [['pr', 3], ['E', 97]], 'Öffnet Richtungen, die es vorher nicht gab.'),
  T('Fo', 'Forschung und Entwicklung', 'Forschungspunkte', 200, 7.6, 4, 'all', .05, ['Notizbuch', 'Labor', 'Teilchenbeschleuniger', 'Orbitalobservatorium', 'Allwissendes Archiv'], [['E', 7.2]], 'Liefert Forschungspunkte für den Forschungsbaum.'),
  T('Re', 'Relikte und Artefakte', 'Reliktstaub', 300, 8.4, 4, 'luck', .03, ['Pinselset', 'Grabungsteam', 'Sternenkarte', 'Zeitgruft', 'Ahnenschrein'], [['msn', 2], ['E', 8]], 'Liefert Staub für Reliktziehungen.'),
  T('Zr', 'Zeit und Raum', 'Chrononen', 248, 32, 11, 'speed', .008, ['Taktgeber', 'Zeitkristall', 'Raumkrümmer', 'Kausalschleife', 'Ewigkeitsuhr'], [['pr', 1], ['rb', 10], ['E', 31]], 'Lässt das ganze Spiel schneller laufen.'),
  T('Gr', 'Gravitation', 'Gravitonen', 160, 58, 12, 'cost', .1, ['Pendel', 'Massenfänger', 'Gezeitenwerk', 'Gravitationslinse', 'Weltenanker'], [['pr', 1], ['rel', 40], ['E', 57]], 'Zieht Baukosten nach unten.'),
  T('Dm', 'Dunkle Materie', 'Dunkelmasse', 270, 75, 18, 'all', .08, ['Schattennetz', 'WIMP-Detektor', 'Halo-Sammler', 'Dunkelreaktor', 'Schattengalaxie'], [['ach', 40], ['pr', 2], ['E', 74]], 'Unsichtbar, aber überall wirksam.'),
  T('An', 'Antimaterie', 'Positronen', 5, 85, 19, 'click', .2, ['Penningfalle', 'Spiegelring', 'Annihilator', 'Antisternwerk', 'Negativwelt'], [['pr', 2], ['res', 19, 4], ['E', 84]], 'Annihilation macht jeden Klick gewaltig.'),
  T('Le', 'Leben und Biologie', 'Biomasse', 112, 104, 9, 'res', .05, ['Ursuppe', 'Zellkolonie', 'Korallenriff', 'Urwald', 'Biosphäre'], [['msn', 25], ['pr', 3], ['E', 103]], 'Leben findet Wege, alles zu vermehren.'),
  T('Zi', 'Zivilisationen', 'Kultur', 54, 112, 21, 'all', .08, ['Lagerfeuer', 'Stadtstaat', 'Raumhafen', 'Sternenbund', 'Kardaschow-III-Reich'], [['res', 21, 5], ['ach', 55], ['E', 111]], 'Völker entstehen und bauen mit.'),
  T('Tn', 'Technologieentwicklung', 'Patente', 194, 120, 22, 'rcost', .2, ['Werkbank', 'Chipfabrik', 'Quantenrechner', 'Singularitäts-KI', 'Omega-Computer'], [['rs', 't7'], ['res', 22, 4], ['E', 119]], 'Macht Forschung dramatisch billiger.'),
  T('Po', 'Portale und Dimensionstore', 'Torenergie', 312, 140, 14, 'uni', .06, ['Runenkreis', 'Wurmloch', 'Sternentor', 'Nexus', 'Allpfad'], [['asc', 1], ['E', 139]], 'Verstärkt die Währungen aller Universen.'),
  T('Kp', 'Kosmische Phänomene', 'Anomalien', 80, 165, 17, 'evp', .04, ['Nordlicht', 'Gammablitz', 'Magnetar', 'Supernova', 'Vakuumzerfall'], [['com', 40], ['asc', 1], ['E', 164]], 'Macht Kometen und Ereignisse stärker.'),
  T('Ωx', 'Spezialabteilung Omega', 'Omegapartikel', 340, 195, 25, 'prm', .15, ['Versiegelte Tür', 'Namenloses Labor', 'Unmögliche Maschine', 'Traum des Kosmos', 'Das Letzte Wort'], [['sec', 3], ['asc', 2], ['E', 194]], 'Niemand weiß, wer sie eingerichtet hat.'),
].map((d, i) => ({ ...d, id: i + 1 }));
setDeptNames(i => DEPTS[i - 1].name);

// Anlagen: Kosten (log10 relativ zu u), Kostenwachstum, Grundertrag pro Sekunde
export const E_COST = [1, 2, 3.3, 4.8, 6.6], E_BASE = [.12, 1, 14, 260, 7e3], E_GROW = [1.13, 1.14, 1.15, 1.16, 1.17];
export const R_COST = [0, 1.6, 3.4], R_BASE = [.05, .5, 6, 90, 2000], R_GROW = [1.14, 1.16, 1.18, 1.22, 1.25];
export const CHAIN_COST = [3, 5.5]; // log10 der Vorstufenressource für Anlage 4 und 5

// Entwicklungsstufen je Abteilung
export const EVO_AT = [50, 125, 250, 400, 600], EVO_COST = [3, 5, 8, 12, 17];
export const EVO_NAMES = ['Keim', 'Wachstum', 'Reife', 'Vollendung', 'Transzendenz', 'Singularität'];
