// Missionen: führen durch den Einstieg und gehen danach in unbegrenzte Aufträge über.
(() => {
const { NX } = globalThis, { RES, BLD, TECH } = NX;
const have = (r, n) => G => [Math.floor(G.total(r)), n], blt = (k, n = 1) => G => [G.s.b.filter(b => NX.baseOf(b.k) === k && b.c >= 1).length, n],
  tech = id => G => [G.s.tech[id] ? 1 : 0, 1], made = (r, n) => G => [Math.floor(G.s.stat.made[r] || 0), n], tool = n => G => [G.s.pl.tool, n], pop = n => G => [Math.floor(G.s.pop), n];
// [Titel, Anleitung, Prüfung, Punkte, Sprungziel (Gebäude, Forschung oder Bereich)]
NX.MISSIONS = [
  ['Aufwachen', 'Tippe auf einen Baum in deiner Nähe. Deine Drohne fliegt hin und sammelt, bis du sie woanders hinschickst.', have('wood', 20), 1],
  ['Boden unter den Füßen', 'Sammle graue Steine und grüne Pflanzenfasern. Auf der Karte findest du beides nahe am Start.', G => [Math.min(15, G.total('stone')) + Math.min(5, G.total('fiber')) | 0, 20], 1],
  ['Erstes Werkzeug', 'Öffne „Lager“ und stelle das Steinwerkzeug her. Damit kannst du auch Erz, Kohle und Kalkstein abbauen.', tool(1), 2, 'lager'],
  ['Stimmen der Vergangenheit', 'Untersuche die Ruine nordöstlich vom Start. Ruinen bringen Forschungspunkte, Schrott und Erinnerungen.', G => [G.s.stat.ruins, 1], 2],
  ['Ein fester Ort', 'Baue ein Materiallager. Es ist der Knotenpunkt: Gebäude in seinem Umkreis holen und bringen Waren automatisch.', blt('depot'), 2, 'depot'],
  ['Es arbeitet von selbst', 'Setze eine Sammlerhütte in den Lagerumkreis, möglichst nah an Bäume oder Steine.', blt('gatherer'), 3, 'gatherer'],
  ['Neugier', 'Baue eine Forschungsstation. Sie macht aus Schrott Forschungspunkte. Bring Schrott mit „Einlagern“ ins Lager.', blt('station'), 4, 'station'],
  ['Handwerk', 'Baue eine Werkstatt. Sie sägt Bretter aus Holz, ganz ohne Energie.', blt('workshop'), 3, 'workshop'],
  ['Wissen wählen', 'Erforsche „Bergbau“. Danach folgt „Metallurgie“.', tech('mining'), 0, 'mining'],
  ['Wind einfangen', 'Baue eine Windmühle. Sie versorgt alles in ihrem Umkreis mit mechanischer Energie.', blt('windmill'), 4, 'windmill'],
  ['In die Tiefe', 'Setze ein Bergwerk neben Eisenerz. Es muss im Umkreis eines Lagers und einer Windmühle stehen. Baue dafür ruhig ein zweites Lager.', blt('mine1'), 5, 'mine1'],
  ['Feuer', 'Erforsche Metallurgie und baue einen Schmelzofen. Tippe ihn an und wähle „Eisen“. Er braucht Erz und Kohle; Holzkohle geht auch.', blt('furnace'), 6, 'furnace'],
  ['Erste Kette', 'Erz → Eisen: Schmilz 20 Eisen.', made('iron', 20), 10],
  ['Mechanik', 'Erforsche Mechanik und baue eine Presse für Zahnräder, Rohre und Draht. Mit „Automatisch“ fertigt sie, was am meisten fehlt.', blt('press'), 12, 'press'],
  ['Eisenzeit', 'Stelle das Eisenwerkzeug her.', tool(2), 10, 'lager'],
  ['Wasser marsch', 'Baue eine Wasserpumpe am Teich im Norden.', blt('pump'), 15, 'pump'],
  ['Strom', 'Erforsche Elektrizität und baue einen Generator oder Dynamo.', G => [G.s.b.filter(b => BLD[b.k].gen?.out.el && b.c >= 1).length, 1], 20, 'burner'],
  ['Felder in der Asche', 'Baue einen Bauernhof auf Ebene oder Waldboden.', blt('farm'), 15, 'farm'],
  ['Rückkehr', 'Baue Unterkünfte und lass 10 Menschen einziehen. Zufriedene Bewohner beschleunigen alle Anlagen.', pop(10), 30, 'hut'],
  ['Fundamente', 'Mische 50 Beton.', made('concrete', 50), 40, 'mixer'],
  ['Laborluft', 'Baue ein Labor. Es forscht um ein Vielfaches schneller.', blt('lab'), 50, 'lab'],
  ['Stahl', 'Erforsche Stahlerzeugung und stelle 30 Stahl her.', made('steel', 30), 80, 'steel'],
  ['Schaltkreise', 'Nutze die Montageanlage für 10 Motoren. Fördertürme brauchen sie.', made('motor', 10), 120, 'assembler'],
  ['Neue Tiefen', 'Baue einen Förderturm und erschließe Quarz oder Bauxit.', blt('mine2'), 150, 'mine2'],
  ['Chemie', 'Baue eine Chemieanlage und stelle Säure her.', made('acid', 20), 200, 'chem'],
  ['Eine kleine Stadt', 'Erreiche 50 Einwohner.', pop(50), 300, 'house'],
  ['Rechenkraft', 'Fertige 10 Prozessoren.', made('processor', 10), 600, 'electronics'],
  ['Unter allem', 'Baue eine Tiefbohranlage und gewinne Titan.', made('titaniumOre', 20), 1200, 'mine3'],
  ['Atom für Atom', 'Stelle 20 Verbundstoff her.', made('composite', 20), 3000, 'nanofab'],
  ['Nach oben schauen', 'Baue das Observatorium.', blt('observatory'), 5000, 'observatory'],
  ['Erster Bote', 'Baue Raumhafen und Werft, dann schicke eine Sonde in ein Sternsystem.', G => [G.s.stat.probes, 1], 6000, 'kosmos'],
  ['Zweite Heimat', 'Gründe eine Kolonie auf einem fremden Planeten.', G => [NX.cosmos.colonies(G).length, 1], 15000, 'kosmos'],
  ['Sternenfeuer', 'Baue einen Fusionsreaktor.', blt('fusion'), 30000, 'fusion'],
  ['Beides zugleich', 'Fertige 4 Quantenkerne.', made('quantumCore', 4), 60000, 'qforge'],
  ['Sternenasche', 'Schmiede 20 Kosmische Legierung.', made('cosmicAlloy', 20), 200000, 'cforge'],
  ['Die Tür', 'Erschaffe einen Dimensionskern.', made('dimCore', 1), 1000000, 'dforge'],
  ['Der Ring', 'Errichte den Nexus. Die Alten hatten drei Kerne. Du hast genug.', blt('nexus'), 5000000, 'nexus'],
  ['Aus dem Nichts', 'Vernetze die Heimatgalaxie mit sechs Kolonien ab Stufe 3.', G => [G.s.cos.gal, 1], 10000000, 'kosmos'],
];
NX.contract = G => {
  const s = G.s, n = s.contracts, h = k => NX.hash(s.seed, n, s.uid, 90 + k), c = Object.entries(s.stat.made).filter(([r, q]) => r !== 'rp' && q >= 10).map(e => e[0]);
  if (!c.length) return null; const r = c[Math.floor(h(1) * c.length)], per = Math.max(2, G.rate(r).p), q = Math.max(10, Math.round(per * (4 + h(2) * 8) / 5) * 5);
  return { r, q, rp: Math.round(q * Math.pow(1.6, RES[r].rar) * (.8 + n * .03) + 10) };
};
NX.missionTick = G => {
  const s = G.s, m = NX.MISSIONS[s.mi];
  if (m) { const [a, b] = m[2](G); if (a >= b) { s.mi++; if (m[3]) G.addRp(m[3]); G.emit('mission', `Ziel erreicht: ${m[0]}${m[3] ? ` (+${m[3].toLocaleString('de')} Forschungspunkte)` : ''}`); } }
  if (s.mi > 12 && !s.contract) s.contract = NX.contract(G);
};
NX.deliver = G => { const c = G.s.contract; if (!c || !G.pay({ [c.r]: c.q })) return false; G.s.contracts++; G.s.contract = null; G.addRp(c.rp); G.emit('mission', `Auftrag geliefert: +${c.rp.toLocaleString('de')} Forschungspunkte`); return true; };
})();
