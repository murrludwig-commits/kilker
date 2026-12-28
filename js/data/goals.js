// Erfolge, Geheimnisse
const rom = n => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI'][n];
const series = [ // key, Name, Text mit #, Schwellen
  ['E', 'Energiebändiger', 'Erzeuge 10^# Urenergie in einem Durchlauf', [3, 6, 9, 12, 16, 22, 30, 40, 55, 75, 100, 150, 220, 350, 600, 1000]],
  ['click', 'Fingerfertig', 'Klicke # Mal', [50, 500, 2500, 1e4, 5e4, 2e5, 1e6]],
  ['buy', 'Baumeister', 'Baue insgesamt # Anlagen', [25, 250, 1000, 5000, 2e4, 1e5, 5e5, 2e6]],
  ['up', 'Verbesserer', 'Kaufe insgesamt # Skill- und Ausbaustufen', [10, 50, 200, 1000, 5000, 2e4]],
  ['unl', 'Bereichsleiter', 'Öffne # Bereiche', [2, 3, 4, 5, 6, 7, 8, 9]],
  ['rel', 'Sammler', 'Entdecke # verschiedene Relikte', [1, 10, 25, 50, 80, 120, 160, 200, 250, 290, 312]],
  ['draw', 'Ausgräber', 'Ziehe # Relikte', [10, 100, 1000, 1e4, 1e5]],
  ['rb', 'Wiedergeborener', 'Vollziehe # Wiedergeburten', [1, 10, 100, 1e3, 1e4, 1e6, 1e9, 1e12]],
  ['pr', 'Prestigeträger', 'Vollziehe # Prestiges', [1, 2, 4, 6, 10, 20, 40, 80]],
  ['asc', 'Aufgestiegener', 'Steige # Mal auf', [1, 2, 3, 6, 9, 15, 30]],
  ['uni', 'Weltenreisender', 'Erreiche Universum #', [2, 3, 4, 5, 6, 7, 10]],
  ['com', 'Kometenjäger', 'Fange # Kometen', [1, 10, 40, 150, 500, 2000]],
  ['orb', 'Funkenfänger', 'Fange # Kernfunken', [1, 5, 15, 40, 100, 250, 600]],
  ['rs', 'Gelehrter', 'Erforsche insgesamt # Stufen', [1, 10, 40, 100, 300, 1000]],
  ['fuse', 'Fusionsingenieur', 'Verschmelze Maschinen # Mal', [1, 10, 50, 250, 1000]],
  ['chain', 'Kettenmeister', 'Schließe # Produktionschargen ab', [1, 25, 100, 400, 1500]],
  ['evo', 'Evolutionär', 'Entwickle Bereiche # Mal weiter', [1, 5, 20, 60, 150, 400]],
  ['ch', 'Prüfungsmeister', 'Bestehe # Herausforderungen', [1, 3, 6, 9, 15]],
  ['sec', 'Geheimnisträger', 'Entdecke # Geheimnisse', [1, 3, 6, 12]],
  ['react', 'Kernforscher', 'Löse # Kernreaktionen aus', [1, 25, 100, 500, 2500, 1e4]], ['kinds', 'Elementsammler', 'Entdecke # verschiedene Reaktionen', [5, 14, 28, 33, 38]], ['over', 'Grenzgänger', 'Überstehe # Überladungen', [1, 10, 50, 250]],
  ['explore', 'Kartograf', 'Erreiche zusammen # Erkundungsstufen', [3, 10, 25, 60, 120]], ['mats', 'Werkstoffmeister', 'Stelle # Materialien her', [1, 10, 40, 120]], ['secuni', 'Grenzenloser', 'Finde # geheime Universen', [1, 3, 6]], ['ends', 'Geschichtenerzähler', 'Erlebe # Enden', [1, 2, 3]],
  ['hours', 'Zeitzeuge', 'Spiele # Stunden', [1, 5, 24, 100, 300, 1000]],
];
export const ACHS = series.flatMap(([key, name, text, steps]) => steps.map((v, i) => ({ m: i < steps.length / 3 ? 0 : i < steps.length * 2 / 3 ? 1 : 2, id: key + i, key, name: `${name} ${rom(i)}`, text, v })));

export const SECRETS = [
  ['Siebenfacher Herzschlag', 'Das Herz des Kosmos schlägt siebenmal in einem einzigen Atemzug.'], ['Dreizehnter Buchstabe', 'Der Name dieses Universums hört gern, wenn man beharrlich anklopft.'],
  ['Geduld des Kosmos', 'Fünf Minuten, in denen niemand etwas berührt.'], ['Mitternachtssiegel', 'Es öffnet sich nur, wenn der Tag gerade neu ist.'],
  ['Antwort Zweiundvierzig', 'Eine einzige Anlage kennt die Antwort. Baue genau so viele.'], ['Schwarmmuster', 'Fünf Geschwister desselben Bereichs, alle gleich stark, jedes mindestens hundert.'],
  ['Zebrazahl', 'Bestelle eine eigene Menge: eins, zwei, drei, vier.'], ['Kartografenkrone', 'Bereise jeden Winkel des Menüs in zwanzig Sekunden.'],
  ['Stiller Beobachter', 'Zwölf Nullen nach einer Wiedergeburt, ohne das Herz zu berühren.'], ['Regenbogenfusion', 'Zehn verschiedene Maschinen, alle mindestens auf Stufe drei.'],
  ['Goldene Verschwendung', 'Gib hundert Mal auf einmal das Kostbarste deines Universums her.'], ['Endloser Kreis', 'Drei Leben in einer Minute.'],
  ['Blauer Punkt', 'Gib einer deiner Welten den Namen, den du von zu Hause kennst.'], ['Kraulmeister', 'Zehn Streicheleinheiten für einen treuen Begleiter.'], ['Doppelte Buchführung', 'Schulden haben und trotzdem sparen.'], ['Goldfinger', 'Im Atommodell glänzt manchmal etwas besonders hell.'],
  ['Zwanzigste Bahn', 'Weit draußen, wo kaum noch ein Elektron kreist.'], ['Wimpernschlag', 'Ein ganzes Leben in fünfzehn Sekunden.'], ['Riesentöter', 'Der Riese fiel, bevor er den Arm heben konnte.'], ['Letzte Sekunde', 'Zünde einen Stern, kurz bevor er in sich zusammenfällt.'],
  ['Alte Freunde', 'Wer gräbt und wer forscht, gehört zusammen.'], ['Einheitliche Vitrine', 'Fünf Ausstellungsstücke, eine einzige Farbe.'], ['Spekulant', 'Verkaufe für das Doppelte.'], ['Drei Uhr nachts', 'Wer jetzt noch wach ist, sieht mehr Sterne.'],
  ['Regenmacher', 'Fünfzehn Tropfen aus einem einzigen Schauer.'], ['Halber Professor', 'Fülle die Hälfte des Lexikons.'], ['Chamäleon', 'Wechsle fünfmal die Farben der Welt.'],
  ['Blick dahinter', 'Manchmal zeigt der Kern sein anderes Gesicht.'], ['Zehnfaches Echo', 'Zehn Reaktionen, die einander die Hand reichen.'], ['Hinter der Karte', 'Eine Welt, die niemand gezeichnet hat.'], ['Sanfter Riese', 'Fünfzehn Berührungen, dreimal.'],
].map(([name, hint], i) => ({ id: i, name, hint }));

export const UNIQUE_HINTS = ['Vollziehe dein erstes Prestige', 'Vollziehe 6 Prestiges', 'Steige zum ersten Mal auf', 'Bestehe alle Herausforderungen von Universum 1', 'Erreiche Universum 2', 'Bestehe 9 Herausforderungen', 'Entdecke 200 verschiedene Relikte', 'Vollziehe 1 Million Wiedergeburten', 'Erreiche Universum 6', 'Spiele 24 Stunden'];


export const MEDALS = [['Bronze', '#d08a52', .04], ['Silber', '#cfd8dc', .06], ['Gold', '#ffcf4a', .1]]; // Name, Farbe, Bonus je Erfolg
