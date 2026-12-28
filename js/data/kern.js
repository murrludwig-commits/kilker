// Kernlabor: acht Elemente, ihre Reaktionen, Überladungen und seltene Kernzustände
export const ELEM = [ // Name, Farbton, Gegenspieler
  ['Feuer', 14, 1], ['Wasser', 212, 0], ['Erde', 95, 3], ['Luft', 172, 2], ['Licht', 48, 5], ['Schatten', 278, 4], ['Blitz', 60, 7], ['Eis', 192, 6],
].map(([name, hue, opp], i) => ({ i, name, hue, opp }));
const P = (a, b, name, fx, dur, heat, text) => ({ id: a + '' + b, el: [a, b], name, fx, dur, heat, text });
export const PAIRS = [
  P(0, 1, 'Dampfexplosion', 'all*25', 25, 30, 'Feuer und Wasser bekämpfen sich, der Druck treibt alles an.'), P(0, 2, 'Magma', 'fus*3 all*3', 45, 12, 'Flüssiges Gestein schmiert jede Maschine.'), P(0, 3, 'Feuersturm', 'click*30', 40, 14, 'Luft nährt die Flamme.'), P(0, 4, 'Sonnenwind', 'all*8', 45, 12, 'Ein kleiner Stern im Kern.'), P(0, 5, 'Schwarze Flamme', 'res*3', 45, 15, 'Sie wärmt nicht, sie vermehrt.'), P(0, 6, 'Plasma', 'all*12', 30, 18, 'Der vierte Zustand der Materie.'), P(0, 7, 'Schmelzwasser', 'cost*50', 40, 10, 'Was schmilzt, lässt sich leicht formen.'),
  P(1, 2, 'Fruchtbarer Schlamm', 'res*2.5', 60, 5, 'Hier wächst alles.'), P(1, 3, 'Gewitterwolke', 'click*15 crit=0.1', 45, 8, 'Es knistert vor jedem Klick.'), P(1, 4, 'Regenbogen', 'luck*1.5', 60, 4, 'Am Ende liegt wirklich etwas.'), P(1, 5, 'Tiefsee', 'mat*4', 60, 8, 'Unten warten Schätze.'), P(1, 6, 'Elektrolyse', 'd15*10', 45, 14, 'Strom zerlegt Wasser und Fragen.'), P(1, 7, 'Gletscher', 'cost*20', 60, 3, 'Langsam, geduldig, unaufhaltsam.'),
  P(2, 3, 'Erosion', 'mat*6', 40, 26, 'Wind legt frei, was die Erde verbirgt.'), P(2, 4, 'Kristallwachstum', 'uni*5', 60, 7, 'Licht erstarrt zu Währung.'), P(2, 5, 'Versteinerung', 'd16*10', 60, 5, 'Die Vergangenheit kommt an die Oberfläche.'), P(2, 6, 'Magnetfeld', 'fus*4', 45, 11, 'Eisen gehorcht.'), P(2, 7, 'Permafrost', 'off*1.5 res*2', 60, 4, 'Im Frost geht nichts verloren.'),
  P(3, 4, 'Polarlicht', 'orbx*8', 60, 6, 'Funken tanzen am Himmel.'), P(3, 5, 'Lautlosigkeit', 'speed*1.15', 45, 9, 'Ohne Schall eilt die Zeit.'), P(3, 6, 'Blitzsturm', 'click*60', 25, 19, 'Jeder Finger ein Donnerschlag.'), P(3, 7, 'Schneesturm', 'bos*3', 60, 7, 'Riesen frieren schlecht.'),
  P(4, 5, 'Zwielicht', 'all*15 uni*5', 30, 32, 'Licht und Schatten halten kurz den Atem an.'), P(4, 6, 'Laserstrahl', 'bos*5', 45, 13, 'Gebündelt trifft es Riesen am härtesten.'), P(4, 7, 'Prisma', 'luck*1.3 uni*3', 50, 6, 'Ein Strahl, sieben Wege.'), P(5, 6, 'Schattenblitz', 'crit=0.3 critx=20', 30, 17, 'Du siehst ihn erst, wenn er getroffen hat.'), P(5, 7, 'Ewige Nacht', 'off*2 mat*3', 60, 6, 'Im Dunkeln arbeitet die Kälte weiter.'),
  P(6, 7, 'Supraleitung', 'speed*1.3 all*5', 25, 30, 'Kein Widerstand, für einen Augenblick.'),
];
const T = (el, name, fx, dur, heat, ev, hint) => ({ id: el.join(''), el, name, fx, dur, heat, ev, hint, secret: 1 });
export const TRIPLES = [ // geheime Dreifach-Reaktionen. ev: zusätzliches Ereignis
  T([0, 1, 6], 'Kleiner Urknall', 'all*150', 25, 45, 'burst', 'Zwei Feinde und ein Funke, so begann alles.'), T([4, 5, 6], 'Riss im Raum', 'uni*20', 40, 40, 'portal', 'Zwischen Tag und Nacht schlägt es ein, und eine Tür steht offen.'), T([1, 2, 4], 'Genesis', 'res*8', 60, 15, 'relic', 'Schlamm, der zum ersten Mal die Sonne sieht.'), T([0, 2, 3], 'Vulkanausbruch', 'fus*8 all*20', 35, 38, 'splitter', 'Der Berg holt Atem und spuckt.'), T([1, 3, 7], 'Eiszeit', 'cost*1000000', 45, 12, 'splitter', 'Die Wolke friert mitten im Fallen.'),
  T([2, 5, 7], 'Vergessenes Grab', 'd16*50 luck*1.5', 60, 10, 'relic', 'Kalt, dunkel und tief unter deinen Füßen.'), T([0, 4, 6], 'Supernova', 'all*400', 15, 60, 'burst', 'Der Tod eines Sterns braucht nur einen Schlag.'), T([3, 4, 7], 'Diamantstaub', 'luck*2 uni*10', 50, 9, 'relic', 'Funkelnder Atem an einem klaren Wintermorgen.'), T([3, 5, 6], 'Stimme der Leere', 'speed*1.5', 30, 28, 'portal', 'Ein Sturm, den niemand sieht. Er ruft deinen Namen.'), T([1, 5, 7], 'Vergessener Ozean', 'mat*25', 60, 11, 'material', 'Unter dem Eis schläft eine schwarze See.'),
];
export const REACT = Object.fromEntries([...PAIRS, ...TRIPLES].map(r => [r.id, r]));
// Überladung: Schub für alles, dazu ein Nachteil je nach vorherrschendem Element
export const OVER = [
  ['Verbrennung', 'Die Hälfte deiner Essenz verbrennt.', null], ['Flutwelle', 'Klicks sind kurz zehnmal schwächer.', 'click*0.1'], ['Erdrutsch', 'Anlagen kosten kurz das Zehnfache.', 'cost*0.1'], ['Wirbel', 'Das Spiel läuft kurz 20 % langsamer.', 'speed*0.8'],
  ['Blendung', 'Dein Reliktglück ist kurz halbiert.', 'luck*0.5'], ['Verdunkelung', 'Ressourcen kommen kurz nur halb so schnell.', 'res*0.5'], ['Kurzschluss', 'Reaktionen brauchen einmalig eine Minute Pause.', null], ['Schockfrost', 'Essenz wächst eine Minute lang nicht nach.', null],
];
export const OVER_NAME = ['', 'Funkenflug', 'Überdruck', 'Kritische Masse', 'Kernbeben', 'Singularität'];
// Extrem seltene Kernzustände
export const STATES = [
  ['Spiegelkern', 'Der Kern zeigt dir eine andere Version von dir.', 'all*50 click*50', 0], ['Stiller Kern', 'Kein Ton, keine Bewegung. Und doch entsteht mehr als je zuvor.', 'res*10 off*2', 190], ['Goldener Kern', 'Alles, was er berührt, wird wertvoll.', 'luck*3 uni*20', 45], ['Umgekehrter Kern', 'Die Zeit läuft rückwärts, der Ertrag vorwärts.', 'speed*2', 285], ['Urzustand', 'So sah es aus, bevor es ein Davor gab.', 'all*1000 res*5 mat*10', 330],
].map(([name, text, fx, hue], i) => ({ i, name, text, fx, hue }));
export const KUP = [ // dauerhafte Verbesserungen für Kernsplitter: Name, Text, Grundpreis, Faktor, Höchststufe, geheim
  ['Größere Phiolen', '+3 Essenz je Element', 10, 1.6, 10], ['Quellgeist', 'Essenz wächst 25 % schneller nach', 12, 1.7, 10], ['Langer Nachhall', 'Reaktionen halten 15 % länger', 15, 1.8, 8], ['Reine Mischung', 'Reaktionen wirken 10 % stärker', 25, 2, 10], ['Kettenreaktor', 'Ketten bleiben 10 Sekunden länger offen', 20, 1.9, 6],
  ['Druckventil', 'Spannung sinkt schneller', 18, 1.8, 5], ['Verstärkter Mantel', 'Nachteile der Überladung dauern 15 % kürzer', 30, 2, 5], ['Automatische Mischung', 'Löst eine Lieblingsreaktion von selbst aus', 60, 1, 1], ['Splitterfang', '+1 Kernsplitter je Reaktion', 40, 2.4, 5], ['Dauerhafte Glut', 'Urenergie ×3 für immer', 50, 2.2, 0],
  ['Sechster Sinn', 'Seltene Kernzustände kommen dreimal so oft', 400, 1, 1, S => S.k.st.length > 0], ['Herz des Alchemisten', 'Alles im Kernlabor wirkt doppelt', 900, 1, 1, S => TRIPLES.every(t => S.k.got[t.id])],
].map(([name, text, c, g, max, hid], i) => ({ i, name, text, c, g, max, hid }));
export const freshK = () => ({ es: ELEM.map(() => 5), got: {}, sp: 0, up: {}, heat: 0, last: null, lastT: -999, chain: 0, cd: 0, ice: 0, dom: ELEM.map(() => 0), ol: 0, olT: -999, auto: { on: 0, r: '' }, st: [], n: 0, on: 0, best: 0, log: [], title: '' });
export const TITLES = [ // Titel für besondere Leistungen: Name, Bedingung als Text, Prüfung
  ['Funkenträger', '10 Kernreaktionen', S => S.k.n >= 10], ['Alchemist', 'Alle 28 Zweifach-Reaktionen', S => PAIRS.every(p => S.k.got[p.id])], ['Geheimnishüter', 'Alle 10 geheimen Reaktionen', S => TRIPLES.every(p => S.k.got[p.id])], ['Kettenmeister', 'Eine Kette von 10', S => S.k.best >= 10], ['Überlader', '50 Überladungen', S => S.k.on >= 50], ['Seher', 'Ein seltener Kernzustand', S => S.k.st.length > 0],
  ['Weltenwanderer', '3 Universen auf Erkundungsstufe 5', S => Object.values(S.m.w).filter(w => w.lv >= 5).length >= 3], ['Türöffner', 'Ein geheimes Universum', S => S.m.sec.length > 0], ['Riesenschreck', '25 besiegte Riesen', S => S.x.boss.n >= 25], ['Freund der Riesen', '5 kosmische Wesen besänftigt', S => S.m.calm >= 5], ['Bezwinger des AION', 'Den finalen Boss besiegt', S => S.st.wins > 0], ['Der alles sah', 'Alle drei Enden', S => Object.keys(S.st.ends).length >= 3],
];
