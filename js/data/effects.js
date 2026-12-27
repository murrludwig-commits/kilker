// Alle Boni laufen über eine gemeinsame Effektsprache:
//   "all*1.5"  multipliziert je Stufe   "all+0.1" +10 % je Stufe (linear)   "crit=0.01" addiert je Stufe
// Dadurch wirken Upgrades, Forschung, Relikte, Bäume und Universen automatisch zusammen.
import { fmt, pct } from '../num.js';

export const MULT = { // werden als log10 aufsummiert
  all: 'Urenergie-Produktion', res: 'Ressourcen aller Abteilungen', click: 'Klickkraft', cost: 'Anlagenkosten geteilt durch',
  ucost: 'Preise im Urenergie-Skilltree geteilt durch', rcost: 'Forschungskosten geteilt durch', uni: 'Universumswährungen',
  fus: 'Maschinenwirkung', mgr: 'Managerwirkung', luck: 'Reliktglück', speed: 'Spielgeschwindigkeit', off: 'Offline-Ertrag',
  rbp: 'Wiedergeburtsbonus', rbc: 'Wiedergeburtspreis geteilt durch', rbn: 'Erhaltene Wiedergeburten', prm: 'Prestige-Multiplikator', ascm: 'Aufstiegsbonus', evp: 'Ereignisstärke', chn: 'Kettenwirkung',
  orbx: 'Ertrag der Kernfunken', rdis: 'Preise im Wiedergeburtsbaum geteilt durch',
};
export const ADD = { // werden addiert
  crit: ['Kritische Chance', '%'], critx: ['Kritischer Multiplikator', 'x'], cps: ['Klick erhält Anteil der Sekundenproduktion', '%'], offh: ['Offline-Dauer', 'Std'],
  syn: ['Synergie aller Abteilungen', '%'], ms: ['Serienbonus der Anlagen', '%'], ev: ['Kometenhäufigkeit', '%'], prx: ['Prestige-Exponent', '%'],
  orb: ['Kernfunken erscheinen häufiger', '%'], eks: ['Ekstase hält länger', 's'], cool: ['Abklingzeit der Fähigkeiten', '-%'],
  keepmgr: 'Manager überstehen Prestige', keepauto: 'Automatisierungen überstehen Prestige', keeprs: 'Forschung übersteht Prestige', keepunl: 'Abteilungen bleiben nach Prestige offen',
  keepmc: 'Maschinen überstehen Prestige', autorb: 'Automatische Wiedergeburt', autopr: 'Automatisches Prestige', mauto: 'Automatisiert die Universumsmechanik',
  ab1: 'Fähigkeit „Überladung“', ab2: 'Fähigkeit „Zeitsprung“', ab3: 'Fähigkeit „Kritsturm“', ab4: 'Fähigkeit „Kostenkollaps“', ab5: 'Fähigkeit „Kometenruf“',
  dbl: ['Chance, dass ein Klick doppelt zählt', '%'], holdc: ['Kern gedrückt halten: Klicks pro Sekunde', ''], autocl: ['Automatische Klicks pro Sekunde', ''], startb: ['Anlagen jeder freien Sorte nach einem Reset', ''],
  lrb: ['Chance auf doppelte Wiedergeburten (ein Zehntel davon zehnfach)', '%'], prl: ['Prestige und Aufstieg brauchen eine kleinere Größenordnung', '-%'], brk: ['Wiedergeburtsbonus wächst jenseits von ×10.000 schneller', '%'],
  chc: 'Kritische Klicks hintereinander werden immer stärker, bis zehnfach', core2: 'Ein zweiter Kern erscheint, seine Klicks zählen dreifach', eks2: 'Eine volle Ekstase lässt sich noch einmal zünden: zehnfache Produktion', blitz: 'Die ersten 60 Sekunden nach einer Wiedergeburt laufen fünfmal so schnell', atem: 'Je länger ein Durchlauf dauert, desto mehr Urenergie: jede Minute +50 %, bis zu 2 Stunden',
  fav: 'Wähle eine Urenergie-Anlage, die zehnfach produziert. Die Wahl gilt für immer', aon: 'Schalter: Urenergie ×20, dafür kein Offline-Ertrag', slow: 'Schalter: Das Spiel läuft halb so schnell, dafür dreimal so viele Wiedergeburten', mem: 'Ein Feld deiner Wahl übersteht das nächste Prestige',
  rek: 'Schlägst du den besten Durchlauf dieses Prestiges, gibt es 50 % mehr Wiedergeburten', gold: 'Jeder zehnte Durchlauf ist golden: Urenergie, Ressourcen und Klicks ×3', keepdu: 'Abteilungs-Upgrades und Evolutionen überstehen Wiedergeburten',
  autosk: 'Der Urenergie-Skilltree kauft sich selbst', autoorb: 'Kernfunken werden von selbst gefangen, geben dann aber die Hälfte', autoall: 'Kauft Anlagen in allen Abteilungen von selbst', autorel: 'Zieht Relikte von selbst, sobald sie leicht bezahlbar sind',
  start: ['Startenergie nach Resets: Zehnerpotenzen', ''],
};
const cache = new Map();
export function parse(str) {
  let r = cache.get(str);
  if (!r) {
    r = str.split(' ').map(s => {
      const m = /^([a-z]+\d*)([*+=])([\d.]+(?:e[+-]?\d+)?)$/.exec(s);
      if (!m) throw new Error('Effekt unlesbar: ' + s);
      const [, t, op, v] = m;
      if (!(t in MULT) && !(t in ADD) && !/^(d([1-9]|1\d|2[0-6])|p([1-9]|1[0-2]))$/.test(t)) throw new Error('Effekttyp unbekannt: ' + t);
      return { t, op, v: +v };
    });
    cache.set(str, r);
  }
  return r;
}
export const value = (e, lvl) => e.op === '*' ? Math.log10(e.v) * lvl : e.op === '+' ? Math.log10(1 + e.v * lvl) : e.v * lvl;
export function apply(bag, str, lvl, k = 1) {
  if (!lvl) return;
  for (const e of parse(str)) bag[e.t] = (bag[e.t] || 0) + value(e, lvl) * k;
}
let deptName = () => '', plantName = () => '';
export const setDeptNames = (f, p) => { deptName = f; plantName = p; };
export function describe(str, per = true) {
  return parse(str).map(e => {
    if (e.t in ADD) {
      const a = ADD[e.t];
      if (typeof a === 'string') return a;
      const [n, u] = a;
      return `${n} ${u === '-%' ? '−' : '+'}${u.includes('%') ? pct(e.v) : fmt(e.v) + (u && u !== 'x' ? ' ' + u : '')}`;
    }
    const n = MULT[e.t] || (e.t[0] === 'p' ? plantName(+e.t.slice(1)) : `Produktion ${deptName(+e.t.slice(1))}`);
    return /geteilt durch$/.test(n) ? `${n.replace(' geteilt durch', '')} ${e.op === '*' ? '÷' + fmt(e.v) : '−' + pct(1 - 1 / (1 + e.v))}` : `${n} ${e.op === '*' ? '×' + fmt(e.v) : '+' + pct(e.v)}`;
  }).join(', ') + (per ? ' je Stufe' : '');
}
