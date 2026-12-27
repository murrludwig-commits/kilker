// Erfolge, Missionen, Geheimnisse
const rom = n => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI'][n];
const series = [ // key, Name, Text mit #, Schwellen
  ['E', 'Energiebändiger', 'Erzeuge 10^# Urenergie in einem Durchlauf', [3, 6, 9, 12, 16, 22, 30, 40, 55, 75, 100, 150, 220, 350, 600, 1000]],
  ['click', 'Fingerfertig', 'Klicke # Mal', [50, 500, 2500, 1e4, 5e4, 2e5, 1e6]],
  ['buy', 'Baumeister', 'Baue insgesamt # Anlagen', [25, 250, 1000, 5000, 2e4, 1e5, 5e5, 2e6]],
  ['up', 'Verbesserer', 'Kaufe insgesamt # Upgradestufen', [10, 50, 200, 1000, 5000, 2e4]],
  ['unl', 'Abteilungsleiter', 'Schalte # Abteilungen frei', [3, 6, 8, 10, 13, 16, 20, 24, 26]],
  ['rel', 'Sammler', 'Entdecke # verschiedene Relikte', [1, 10, 25, 50, 80, 120, 160, 200, 250, 290, 312]],
  ['draw', 'Ausgräber', 'Ziehe # Relikte', [10, 100, 1000, 1e4, 1e5]],
  ['rb', 'Wiedergeborener', 'Vollziehe # Wiedergeburten', [1, 10, 100, 1e3, 1e4, 1e6, 1e9, 1e12]],
  ['pr', 'Prestigeträger', 'Vollziehe # Prestiges', [1, 2, 4, 6, 10, 20, 40, 80]],
  ['asc', 'Aufgestiegener', 'Steige # Mal auf', [1, 2, 3, 6, 9, 15, 30]],
  ['uni', 'Weltenreisender', 'Erreiche Universum #', [2, 3, 4, 5, 6, 7, 10]],
  ['com', 'Kometenjäger', 'Fange # Kometen', [1, 10, 40, 150, 500, 2000]],
  ['msn', 'Pflichtbewusst', 'Erfülle # Missionen', [1, 5, 15, 40, 100, 250, 600]],
  ['rs', 'Gelehrter', 'Erforsche insgesamt # Stufen', [1, 10, 40, 100, 300, 1000]],
  ['fuse', 'Fusionsingenieur', 'Verschmelze Maschinen # Mal', [1, 10, 50, 250, 1000]],
  ['chain', 'Kettenmeister', 'Schließe # Produktionschargen ab', [1, 25, 100, 400, 1500]],
  ['evo', 'Evolutionär', 'Entwickle Abteilungen # Mal weiter', [1, 5, 20, 60, 150, 400]],
  ['ch', 'Prüfungsmeister', 'Bestehe # Herausforderungen', [1, 3, 6, 9, 15]],
  ['sec', 'Geheimnisträger', 'Entdecke # Geheimnisse', [1, 3, 6, 12]],
  ['hours', 'Zeitzeuge', 'Spiele # Stunden', [1, 5, 24, 100, 300, 1000]],
];
export const ACHS = series.flatMap(([key, name, text, steps]) => steps.map((v, i) => ({ id: key + i, key, name: `${name} ${rom(i)}`, text, v })));

export const SECRETS = [
  ['Siebenfacher Herzschlag', 'Das Herz des Kosmos schlägt siebenmal in einem einzigen Atemzug.'], ['Dreizehnter Buchstabe', 'Der Name dieses Universums hört gern, wenn man beharrlich anklopft.'],
  ['Geduld des Kosmos', 'Fünf Minuten, in denen niemand etwas berührt.'], ['Mitternachtssiegel', 'Es öffnet sich nur, wenn der Tag gerade neu ist.'],
  ['Antwort Zweiundvierzig', 'Eine einzige Anlage kennt die Antwort. Baue genau so viele.'], ['Schwarmmuster', 'Fünf Geschwister derselben Abteilung, alle gleich stark, jedes mindestens hundert.'],
  ['Zebrazahl', 'Bestelle eine eigene Menge: eins, zwei, drei, vier.'], ['Kartografenkrone', 'Bereise jeden Winkel des Menüs in zwanzig Sekunden.'],
  ['Stiller Beobachter', 'Zwölf Nullen nach einer Wiedergeburt, ohne das Herz zu berühren.'], ['Regenbogenfusion', 'Zehn verschiedene Maschinen, alle mindestens auf Stufe drei.'],
  ['Goldene Verschwendung', 'Gib hundert Mal auf einmal das Kostbarste deines Universums her.'], ['Endloser Kreis', 'Drei Leben in einer Minute.'],
].map(([name, hint], i) => ({ id: i, name, hint }));

export const UNIQUE_HINTS = ['Vollziehe dein erstes Prestige', 'Vollziehe 6 Prestiges', 'Steige zum ersten Mal auf', 'Bestehe alle Herausforderungen von Universum 1', 'Erreiche Universum 2', 'Bestehe 9 Herausforderungen', 'Entdecke 200 verschiedene Relikte', 'Vollziehe 1 Million Wiedergeburten', 'Erreiche Universum 6', 'Spiele 24 Stunden'];

export const MISSION_KINDS = { // Text, Ziel nach Missionsnummer, Voraussetzung
  click: ['Klicke # Mal auf den Kern', i => Math.min(1000, 25 + i * 15)], buy: ['Baue # Anlagen', i => 15 + i * 12], up: ['Kaufe # Upgradestufen', i => Math.min(400, 5 + i * 2)],
  earn: ['Erzeuge # Urenergie', () => 0], draw: ['Ziehe # Relikte', i => 5 + i], com: ['Fange # Kometen', i => Math.min(12, 1 + Math.floor(i / 6))], chain: ['Schließe # Chargen ab', i => 3 + Math.floor(i / 3)],
  rs: ['Erforsche # Stufen', i => Math.min(12, 1 + Math.floor(i / 8))], fuse: ['Verschmelze # Mal Maschinen', i => 1 + Math.floor(i / 8)], rb: ['Vollziehe # Wiedergeburten', i => 1 + Math.floor(i / 6)],
};
export const MISSION_ORDER = ['click', 'buy', 'up', 'earn', 'com', 'buy', 'draw', 'rs', 'earn', 'chain', 'up', 'fuse', 'click', 'rb'];

// Chronik: führt durchs Spiel. [Text, Bereich, Bedingung, Relikte als Geschenk]
export const STEPS = [
  ['Berühre den Funken 10 Mal', 'home', ['click', 10]], ['Baue deinen ersten Vakuumfunken', 'prod', ['buy', 1]], ['Baue 10 Anlagen: Volle Meilensteine verdoppeln den Ertrag', 'prod', ['buy', 10]], ['Fange 3 Kernfunken, die um den Kern erscheinen', 'home', ['orb', 3], 1],
  ['Kaufe dein erstes Upgrade', 'up', ['up', 1]], ['Öffne die Teilchenproduktion', 'dept', ['unl', 2]], ['Klicke dich in Ekstase: fülle den Ring um den Kern', 'home', ['eks', 1], 1], ['Stelle einen Manager ein, dann läuft es auch offline', 'prod', ['mgr', 1]],
  ['Öffne Materie und Atome', 'dept', ['open', 3]], ['Baue 60 Anlagen', 'prod', ['buy', 60], 2], ['Öffne die Forschung', 'dept', ['open', 15]], ['Erforsche 3 Stufen', 'rs', ['rs', 3]], ['Öffne Elemente und Moleküle', 'dept', ['open', 4]], ['Ziehe 10 Relikte', 'relic', ['draw', 10], 3],
  ['Entwickle eine Abteilung weiter', 'prod', ['evo', 1]], ['Öffne die Chemischen Prozesse', 'dept', ['open', 5]], ['Starte eine Produktionskette: 3 Chargen', 'mach', ['chain', 3], 3], ['Erreiche deine erste Wiedergeburt', 'rb', ['rb', 1], 5], ['Wähle ein Naturgesetz für diesen Durchlauf', 'rb', ['law', 1]],
  ['Öffne die Materialherstellung', 'dept', ['open', 6]], ['Erlebe 3 verschiedene Naturgesetze', 'rb', ['law', 3], 5], ['Öffne Maschinen und Fabriken', 'dept', ['open', 7]], ['Verschmelze 3 Maschinen', 'mach', ['fuse', 3]], ['Öffne die Automatisierungszentren', 'dept', ['open', 8], 5], ['Schalte einen Automaten frei', 'auto', ['auto', 1]],
  ['Öffne Planeten und Monde', 'dept', ['open', 9]], ['Vollziehe 10 Wiedergeburten', 'rb', ['rb', 10], 10], ['Öffne Sterne und Sonnensysteme', 'dept', ['open', 10]], ['Prestige: Alles für den großen Sprung', 'pr', ['pr', 1], 20], ['Nutze die Mechanik deines Universums, baue 10 Universumsmaschinen', 'uni', ['um', 10]],
  ['Öffne die Galaxien', 'dept', ['open', 11]], ['Öffne die Schwarzen Löcher', 'dept', ['open', 12], 10], ['Vollziehe 3 Prestiges', 'pr', ['pr', 3], 20], ['Bestehe eine Herausforderung', 'uni', ['ch', 1], 20], ['Erlebe 12 verschiedene Naturgesetze', 'rb', ['law', 12], 20], ['Vollziehe 6 Prestiges', 'pr', ['pr', 6], 30], ['Steige auf', 'asc', ['asc', 1], 50], ['Betritt Universum 2', 'asc', ['uni', 2], 100], ['Betritt Universum 3', 'asc', ['uni', 3], 100], ['Betritt Universum 7', 'asc', ['uni', 7], 100],
];
