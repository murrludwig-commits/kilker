// Alle Boni laufen über eine gemeinsame Effektsprache:
//   "all*1.5"  multipliziert je Stufe   "all+0.1" +10 % je Stufe (linear)   "crit=0.01" addiert je Stufe
// Dadurch wirken Upgrades, Forschung, Relikte, Bäume und Universen automatisch zusammen.
import { fmt, pct } from '../num.js';

export const MULT = { // werden als log10 aufsummiert
  all: 'Urenergie-Produktion', res: 'Ressourcen aller Abteilungen', click: 'Klickkraft', cost: 'Anlagenkosten geteilt durch',
  ucost: 'Upgradekosten geteilt durch', rcost: 'Forschungskosten geteilt durch', seed: 'Seelenfunken', pp: 'Prestigekerne', uni: 'Universumswährungen',
  fus: 'Maschinenwirkung', mgr: 'Managerwirkung', luck: 'Reliktglück', speed: 'Spielgeschwindigkeit', off: 'Offline-Ertrag',
  rbp: 'Wiedergeburtsbonus', rbc: 'Wiedergeburtspreis geteilt durch', rbn: 'Erhaltene Wiedergeburten', prm: 'Prestige-Multiplikator', ascm: 'Aufstiegsbonus', evp: 'Ereignisstärke', chn: 'Kettenwirkung', msn: 'Missionsbelohnung',
};
export const ADD = { // werden addiert
  crit: ['Kritische Chance', '%'], critx: ['Kritischer Multiplikator', 'x'], cps: ['Klick erhält Anteil der Sekundenproduktion', '%'], offh: ['Offline-Dauer', 'Std'],
  syn: ['Synergie aller Abteilungen', '%'], ms: ['Meilensteinstärke', '%'], ev: ['Kometenhäufigkeit', '%'], prx: ['Prestige-Exponent', '%'],
  rb1: ['Urenergie je Wiedergeburt zusätzlich', '%'], rbpas: ['Mögliche Wiedergeburten pro Sekunde ohne Reset gutgeschrieben', '%'], orb: ['Kernfunken erscheinen häufiger', '%'], eks: ['Ekstase hält länger', 's'], cool: ['Abklingzeit der Fähigkeiten', '-%'],
  keepmgr: 'Manager überstehen Prestige', keepauto: 'Automatisierungen überstehen Prestige', keeprs: 'Forschung übersteht Prestige', keepunl: 'Abteilungen bleiben nach Prestige offen',
  keepmc: 'Maschinen überstehen Prestige', keepup: 'Allgemeine Upgrades überstehen Wiedergeburt', autorb: 'Schaltet Auto-Wiedergeburt frei', autopr: 'Schaltet Auto-Prestige frei', mauto: 'Automatisiert die Universumsmechanik',
  ab1: 'Fähigkeit „Überladung“', ab2: 'Fähigkeit „Zeitsprung“', ab3: 'Fähigkeit „Kritsturm“', ab4: 'Fähigkeit „Kostenkollaps“', ab5: 'Fähigkeit „Kometenruf“',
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
      if (!(t in MULT) && !(t in ADD) && !/^d([1-9]|1\d|2[0-6])$/.test(t)) throw new Error('Effekttyp unbekannt: ' + t);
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
let deptName = () => '';
export const setDeptNames = f => { deptName = f; };
export function describe(str, per = true) {
  return parse(str).map(e => {
    if (e.t in ADD) {
      const a = ADD[e.t];
      if (typeof a === 'string') return a;
      const [n, u] = a;
      return `${n} ${u === '-%' ? '−' : '+'}${u.includes('%') ? pct(e.v) : fmt(e.v) + (u && u !== 'x' ? ' ' + u : '')}`;
    }
    const n = MULT[e.t] || `Produktion ${deptName(+e.t.slice(1))}`;
    return /geteilt durch$/.test(n) ? `${n.replace(' geteilt durch', '')} ${e.op === '*' ? '÷' + fmt(e.v) : '−' + pct(1 - 1 / (1 + e.v))}` : `${n} ${e.op === '*' ? '×' + fmt(e.v) : '+' + pct(e.v)}`;
  }).join(', ') + (per ? ' je Stufe' : '');
}
