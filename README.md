# NEXUS INFINITY

2D-Aufbau-, Wirtschafts- und Automatisierungsspiel für einen Spieler. Läuft im Browser auf PC, iPad und Smartphone, ohne Installation und ohne Fremdbibliotheken.

## Starten

- `index.html` per Doppelklick öffnen, oder
- `npm start` und dann <http://localhost:8080> aufrufen.

Über HTTPS ausgeliefert (zum Beispiel GitHub Pages) lässt sich das Spiel auf dem Startbildschirm ablegen und offline spielen.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `js/data.js` | Alle Inhalte: Ressourcen, Rezepte, Gebäude, Forschung, Werkzeuge, Geschichte |
| `js/world.js` | Reproduzierbare, unbegrenzte Weltkarte aus einem Startwert |
| `js/sim.js` | Simulation: Lager- und Energienetze, Produktion, Verschleiß, Bevölkerung, Speichern |
| `js/cosmos.js` | Sternsysteme, Planeten, Kolonien, Galaxien |
| `js/missions.js` | Missionen und Aufträge |
| `js/art.js`, `js/render.js` | Per Code gezeichnete Grafik, Kartendarstellung |
| `js/ui.js`, `js/main.js` | Bereiche des Kontrollzentrums, Eingabe, Hauptschleife |

Die Simulation kennt keinen Browser und läuft in festen Schritten von 0,2 s. Gespeichert wird nur, was vom Startwert abweicht.

**Neues Gebäude:** eine Zeile in `bld` in `data.js`. Baumenü, Enzyklopädie, Simulation und Tests übernehmen es automatisch. Kennungen vorhandener Inhalte nie ändern, sonst passen alte Spielstände nicht mehr.

## Tests

`npm test` (rund 20 Sekunden) prüft unter anderem Datenverweise, Erreichbarkeit aller Inhalte, Materialerhaltung, Speichern/Laden und spielt vier Welten von null bis zur ersten Siedlung durch. `tests/endspiel.test.js` spielt das gesamte Spiel bis zur vernetzten Galaxie und zahlt dabei alle Kosten (etwa 17 Spielstunden). Vereinfacht ist dort nur das Gelände: ergiebige Felder in Laufweite.

## Stand gegenüber dem Master-Prompt

Grundlage sind die Seiten 1 bis 15 (der Text brach auf Seite 15 ab); deren Punkte sind umgesetzt. Leben, Raumfahrt, Kolonien und Galaxien sind nach der Vision auf Seite 1 frei gestaltet, weil die Seiten 16 bis 40 nicht vorlagen.

82 Grundgebäude ergeben mit den Bauarten kompakt, groß, sparsam und Hochleistung 275 baubare Gebäudetypen. Die Bauarten entstehen automatisch aus `NX.VAR` in `data.js`.
