// Große Zahlen: Wert = m · 10^e. Exponent ist ein normaler JS-Integer, also sicher bis 10^(9·10^15).
export class D {
  constructor(m = 0, e = 0) { this.m = m; this.e = e; }

  static norm(m, e) {
    if (!(m > 0) || !Number.isFinite(m)) return new D(0, 0); // Spielwerte sind nie negativ
    const s = Math.floor(Math.log10(m));
    if (s !== 0) { m /= 10 ** s; e += s; }
    if (m >= 10) { m /= 10; e++; } else if (m < 1) { m *= 10; e--; }
    return new D(m, e);
  }
  static of(x) {
    if (x instanceof D) return x;
    if (typeof x === 'number') return D.norm(x, 0);
    if (typeof x === 'string') return D.parse(x);
    return new D(0, 0);
  }
  static log(l) { // aus Zehnerlogarithmus
    if (l === -Infinity || Number.isNaN(l)) return new D(0, 0);
    const e = Math.floor(l);
    return D.norm(10 ** (l - e), e);
  }
  static parse(s) {
    const [m, e] = String(s).split('e');
    const mm = Number(m), ee = Number(e || 0);
    return Number.isFinite(mm) && Number.isFinite(ee) ? D.norm(mm, ee) : new D(0, 0);
  }

  get zero() { return this.m === 0; }
  log10() { return this.m === 0 ? -Infinity : Math.log10(this.m) + this.e; }
  num() { return this.m * 10 ** this.e; }
  add(o) {
    if (o.m === 0) return this;
    if (this.m === 0) return o;
    const d = this.e - o.e;
    if (d > 17) return this;
    if (d < -17) return o;
    return D.norm(this.m + o.m * 10 ** -d, this.e);
  }
  sub(o) {
    if (o.m === 0) return this;
    const d = this.e - o.e;
    if (d > 17) return this;
    if (d < -1) return new D(0, 0);
    return D.norm(this.m - o.m * 10 ** -d, this.e);
  }
  mul(o) { return typeof o === 'number' ? D.norm(this.m * o, this.e) : D.norm(this.m * o.m, this.e + o.e); }
  cmp(o) {
    if (this.m === 0 || o.m === 0) return this.m - o.m;
    return this.e === o.e ? this.m - o.m : this.e - o.e;
  }
  gte(o) { return this.cmp(o) >= 0; }
  gt(o) { return this.cmp(o) > 0; }
  toString() { return `${this.m}e${this.e}`; }
  toJSON() { return this.toString(); }
}

// log10(10^a + 10^b)
export const ladd = (a, b) => {
  if (a < b) [a, b] = [b, a];
  return b === -Infinity || a - b > 17 ? a : a + Math.log10(1 + 10 ** (b - a));
};

export const SUF = ['', 'Tsd', 'Mio', 'Mrd', 'Bio', 'Brd', 'Trio', 'Trd', 'Qua', 'Qrd', 'Qui', 'Qird', 'Sext', 'Sxrd', 'Sep', 'Sprd', 'Okt', 'Okrd', 'Non', 'Nord', 'Dez', 'Dzrd'];
export const fmtCfg = { mode: 'suffix' };
const de = (x, p) => x.toFixed(p).replace('.', ',');
const group = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export function fmt(x, small = 1) {
  const d = D.of(x);
  if (d.m === 0) return '0';
  if (d.e < 3) {
    const n = d.num();
    if (n >= 999.95) return '1.000';
    return Math.abs(n - Math.round(n)) < 1e-6 ? String(Math.round(n)) : de(n, n < 10 ? Math.max(small, 2) : small);
  }
  let { m, e } = d;
  if (fmtCfg.mode === 'suffix' && e < SUF.length * 3 || e < 6) {
    const i = Math.floor(e / 3), v = m * 10 ** (e % 3);
    if (e < 6) return group(Math.floor(d.num() + 1e-6));
    return de(Math.floor(v * 100 + 1e-7) / 100, v < 100 ? 2 : 1) + ' ' + SUF[i];
  }
  if (fmtCfg.mode === 'eng') { const r = e % 3; m *= 10 ** r; e -= r; }
  if (e >= 1e6) return 'e' + fmt(e);
  return de(Math.floor(m * 100 + 1e-7) / 100, 2) + 'e' + group(e);
}
export const fmtL = l => fmt(D.log(l));                       // Zahl aus log10
export const fmtX = l => '×' + (l < 2.99 ? (() => { const v = 10 ** l; return de(v, v < 100 ? 2 : 0); })() : fmtL(l)); // Multiplikator
export const fmtInt = n => n < 1e6 ? group(Math.floor(n)) : fmt(n);
export const pct = (x, p = 1) => de(x * 100, p).replace(/,0+$/, '') + ' %';
export function time(s) {
  if (!Number.isFinite(s) || s > 3.2e9) return 'sehr lange';
  s = Math.max(0, Math.ceil(s));
  const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
  if (d > 365) return fmtInt(d / 365) + ' Jahre';
  if (d) return `${d} T ${h} Std`;
  if (h) return `${h} Std ${m} Min`;
  if (m) return `${m} Min ${s % 60} s`;
  return s + ' s';
}
