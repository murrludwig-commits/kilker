# Elemental Universe

Ein deutsches Incremental-Clicker-Spiel für iPhone, iPad und PC. Vom ersten Funken über neun Bereiche, 330 Relikte, 38 Kernreaktionen, eigenständige Welten, eine Geschichte mit drei Enden, mehrere Skilltrees, Bank, Haustier und Expeditionen, Wiedergeburt, Prestige und Aufstieg bis in beliebig viele Universen. Reines HTML, CSS und JavaScript, kein Build-Schritt, keine Abhängigkeiten.

## Spielen

```
npm start        # danach http://localhost:8080 öffnen
```

Jeder statische Webserver funktioniert, auch GitHub Pages. Ein Doppelklick auf `index.html` reicht nicht, weil Browser JavaScript-Module nur über einen Server laden.

## Prüfen

```
npm test                               # Logik: Zahlen, Resets, Offline, Relikte, Speichern
npm run sim -- 30                      # simulierter Spieler über 30 Stunden, zeigt das Tempo
NODE_PATH=$(npm root -g) node tests/browser.cjs   # Bedienung im Browser, benötigt Playwright
```

## Aufbau

| Datei | Inhalt |
|---|---|
| `js/num.js` | große Zahlen und Anzeige |
| `js/engine.js` | Kern der Spiellogik ohne Oberfläche |
| `js/extras.js` | Zusatzsysteme (Bank, Riesen, Haustier, Expeditionen, Prüfungen …), hängen sich über `X` in die Engine ein |
| `js/kern.js` | Kernlabor: Reaktionen, Ketten, Überladung, seltene Zustände |
| `js/multi.js` | Welten: Erkundung, Ressourcen, Maschinen, Material, Handel, Ereignisse, geheime Universen |
| `js/story.js` | AION, Entscheidungen, finaler Kampf, Enden |
| `js/save.js` | Autospeichern, Backups, Export, Cloud |
| `js/data/` | Inhalte: Bereiche, Skilltree, Bäume, Relikte, Universen, Ziele |
| `js/ui/` | Seiten (`pages.js`, `pages2.js`, `pages3.js`), Bilder (`scenes.js`), Fragezeichen an Zahlen (`explain.js`), Shader-Kern (`gl.js`, 2D-Ersatz in `cosmos.js`), Effekte (`fx.js`) |

Neue Inhalte brauchen meist nur eine Zeile in `js/data/`. Boni nutzen eine kleine Effektsprache: `all*1.5` (×1,5 je Stufe), `res+0.1` (+10 % je Stufe), `crit=0.01` (addiert je Stufe). Alle Typen stehen in `js/data/effects.js`. Nach größeren Änderungen zeigt `npm run sim`, ob das Tempo noch stimmt. Neue Relikte nur am Ende ihrer Seltenheitsliste zu ergänzen genügt nicht: Die Nummern folgen der Reihenfolge und stehen in Spielständen, ein Einschub braucht also eine Umrechnung in `revive`.

## Speichern

Der Stand liegt im Browser (localStorage, gespiegelt in IndexedDB) mit Prüfsumme und sechs rotierenden Backups. Die Cloud-Speicherung nutzt die private Datenbank eines Claude-Artifacts und ist nur dort verfügbar. Auf eigenem Hosting überträgt man Stände per Export und Import.

## Spieltempo prüfen
`node tests/casual.mjs 180` spielt 180 Minuten als Gelegenheitsspieler und listet die Pausen zwischen Ereignissen, `node tests/sim.js` spielt nahezu perfekt.

## Spielstand-Verträglichkeit
- Neue Systeme liegen in eigenen Feldern (`x`, `k`, `m`, `st`, `pb`). Fehlen sie in einem älteren Stand, ergänzt `revive` sie mit Startwerten.
- Relikte 0 bis 311 behalten für immer ihre Nummer. Neue werden nur hinten angehängt (`js/data/relics.js`).
- Bereiche behalten ihre Nummern aus der Zeit mit 26 Abteilungen (`ORDER` in `js/data/departments.js`).
- Universen: 1, 2, 3 … normale, 101 bis 106 geheime, 107 der Ursprung.
