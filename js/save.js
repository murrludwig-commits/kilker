// Speichern: localStorage + IndexedDB-Spiegel, rotierende Backups, Prüfsumme, Export, private Cloud
import { D } from './num.js';
import * as G from './engine.js';

const KEY = 'eu.save', BAK = 'eu.bak', N_BAK = 6;
const session = Math.random().toString(36).slice(2);
const store = { // localStorage kann fehlen oder voll sein
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nicht verfügbar */ } },
};
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };

export function pack(S = G.S) {
  S.last = Date.now();
  const data = JSON.stringify(S);
  return JSON.stringify({ app: 'EU', at: S.last, play: Math.round(S.t), sid: session, sum: hash(data), data });
}
export function peek(raw) { // prüft einen Spielstand, null bei Beschädigung
  try {
    const o = JSON.parse(raw);
    if (o?.app !== 'EU' || typeof o.data !== 'string' || hash(o.data) !== o.sum) return null;
    return o;
  } catch { return null; }
}
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
export function revive(data) {
  const raw = JSON.parse(data), base = G.fresh();
  const merge = (b, r) => {
    if (b === null) return r ?? null; // leere Plätze können alles enthalten
    if (b instanceof D) return typeof r === 'string' || typeof r === 'number' ? D.of(r) : b;
    if (Array.isArray(b)) return Array.isArray(r) ? (b.length ? [...b.map((x, i) => (r[i] === undefined || r[i] === null ? x : x === null ? r[i] : merge(x, r[i]))), ...r.slice(b.length)] : r) : b;
    if (isObj(b)) { if (!isObj(r)) return b; const o = { ...r }; for (const k in b) o[k] = k in r ? merge(b[k], r[k]) : b[k]; return o; }
    return typeof r === 'string' || Number.isFinite(r) ? r : b; // Einstellungen dürfen Zahl oder Text sein
  };
  const s = merge(base, raw);
  for (const k of ['uc', 'ut']) for (const u in s[k]) s[k][u] = D.of(s[k][u]);
  return s;
}

// ── IndexedDB als zweite Kopie
let idb = null;
const openIdb = () => new Promise(ok => {
  try {
    const q = indexedDB.open('elemental-universe', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('kv');
    q.onsuccess = () => ok(idb = q.result); q.onerror = () => ok(null);
  } catch { ok(null); }
});
const idbPut = (k, v) => { try { idb?.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch { /* Spiegel ist optional */ } };
const idbGet = k => new Promise(ok => { try { const q = idb.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch { ok(null); } });

export const status = { at: 0, ok: true, cloud: 'wait', cloudAt: 0, blocked: false };
export function save() {
  if (status.blocked) return false;
  const raw = pack(), ok = store.set(KEY, raw);
  idbPut(KEY, raw); status.ok = ok || !!idb; if (status.ok) status.at = Date.now();
  return status.ok;
}
export const backups = () => { try { return JSON.parse(store.get(BAK) || '[]'); } catch { return []; } };
export function backup(label) { // eigene Schlüssel, damit ein Defekt nie alle trifft
  const list = backups(), id = 'eu.b.' + Date.now().toString(36), raw = pack();
  if (!store.set(id, raw)) return false;
  list.unshift({ id, label, at: Date.now(), best: Math.round(G.S.best * 10) / 10, play: Math.round(G.S.t), pr: G.S.ct.pr, u: G.S.u });
  for (const x of list.splice(N_BAK)) store.del(x.id);
  store.set(BAK, JSON.stringify(list)); idbPut('bak', raw);
  return true;
}
export function restore(id) { const o = peek(store.get(id)); if (!o) return false; backup('Vor Wiederherstellung'); G.setState(revive(o.data)); save(); return true; }

export async function load() { // jüngster gültiger Stand aus localStorage, IndexedDB oder Backups
  await Promise.race([openIdb(), new Promise(r => setTimeout(r, 1500))]);
  const raws = [store.get(KEY)];
  if (idb) raws.push(await Promise.race([idbGet(KEY), new Promise(r => setTimeout(r, 1500))]));
  const good = raws.map(peek).filter(Boolean).sort((a, b) => b.at - a.at);
  const damaged = raws.some(r => r && !peek(r));
  if (!good.length) for (const b of backups()) { const o = peek(store.get(b.id)); if (o) { good.push(o); break; } }
  if (good.length) { G.setState(revive(good[0].data)); return { found: true, damaged }; }
  G.setState(G.fresh());
  return { found: false, damaged };
}

// ── Export und Import als Text
const b64 = s => { const u = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < u.length; i += 8192) r += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(r); };
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
export const exportText = () => 'EU1.' + b64(pack());
export function readText(txt) { try { txt = txt.replace(/\s+/g, ''); return txt.startsWith('EU1.') ? peek(unb64(txt.slice(4))) : null; } catch { return null; } }
export function adopt(o, label) { backup(label); G.setState(revive(o.data)); save(); }

// ── Zwei offene Tabs dürfen sich nicht gegenseitig überschreiben: der zuletzt geöffnete gewinnt
export function guardTabs(onBlock) {
  try {
    const ch = new BroadcastChannel('elemental-universe');
    ch.postMessage(session);
    ch.onmessage = () => { if (!status.blocked) { save(); status.blocked = true; onBlock(); } };
  } catch { /* älterer Browser */ }
}

// ── Cloud: private Ablage je Konto über die Artifact-Datenbank auf claude.ai
let doc = null, busy = false, lastCloud = '';
export async function initCloud(onFound) {
  try {
    if (!self.claude?.use) { status.cloud = 'none'; return; }
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = await user?.id();
    if (!db || !id) { status.cloud = 'none'; return; }
    doc = db.doc(`data/users/${id}/save`);
    const snap = await doc.get();
    if (snap.metadata?.fromCache && !snap.exists) { status.cloud = 'error'; doc = null; return; }
    status.cloud = 'ready';
    const o = snap.exists ? peek(snap.data().raw) : null;
    if (o) { status.cloudAt = o.at; if (o.play > G.S.t + 30) { status.cloud = 'conflict'; onFound(o); } }
  } catch { status.cloud = 'error'; doc = null; }
}
export const cloudDecided = () => { if (status.cloud === 'conflict') status.cloud = 'ready'; };
export async function cloudSave() {
  if (!doc || busy || status.blocked || !['ready', 'error'].includes(status.cloud)) return false;
  busy = true;
  try {
    const raw = pack(), o = JSON.parse(raw);
    if (o.sum === lastCloud) return true;
    await doc.set({ raw, at: o.at, play: o.play });
    lastCloud = o.sum; status.cloud = 'ready'; status.cloudAt = Date.now();
    return true;
  } catch { status.cloud = 'error'; return false; } finally { busy = false; }
}
export async function cloudLoad() { try { const s = await doc.get(); return s.exists ? peek(s.data().raw) : null; } catch { return null; } }
export const cloudReady = () => !!doc;
