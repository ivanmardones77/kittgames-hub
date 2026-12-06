import { PublicProfile, Wallet, DirectMsg } from './model';
import { sanitizeDNA } from './avatar/dna';
import { uid as mkUid } from './rng';
import { serverBase } from './server';

// Adaptador de servidor. Hoy: «cloud» = base de datos compartida del artefacto de claude.ai (comunidad real del equipo)
// y «local» = este navegador. Mañana: el mismo contrato sobre Nakama (cuentas, rankings, torneos, monedero, chat).
export interface RoomApi { presence(p: Record<string, unknown>): void; onPeers(cb: (peers: any[]) => void): void; emit(topic: string, data: unknown): void; on(topic: string, cb: (data: any, from?: any) => void): void; join?(name: string): Promise<any> | any; leave?(): void }
export interface Backend {
  mode: 'local' | 'cloud' | 'cf';
  uid: string;
  canWrite: boolean;
  loadPub(): Promise<PublicProfile | null>;
  loadPriv(): Promise<Wallet | null>;
  savePub(p: PublicProfile): Promise<void>;
  savePriv(w: Wallet): Promise<void>;
  subscribePlayers(cb: (ps: PublicProfile[]) => void, onErr?: (msg: string) => void): () => void;
  room: RoomApi | null;
  sample: any | null;
  reset(): Promise<void>;
  lookupCode?(code: string): Promise<PublicProfile | null>;
  dm?: { send(m: DirectMsg): Promise<boolean>; inbox(since: number): Promise<{ now: number; msgs: DirectMsg[] } | null> };
}

const str = (v: unknown, max: number, d = '') => (typeof v === 'string' ? v.replace(/[<>]/g, '').slice(0, max) : d);
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {});
const arr = (v: unknown) => (Array.isArray(v) ? v : []);

export function cleanMsg(m: any): DirectMsg | null {
  const k = ['texto', 'sticker', 'frase', 'duelo', 'mesa', 'cambio', 'cambio_ok', 'cambio_no'].includes(m?.k) ? m.k : null;
  const o = { id: str(m?.id, 60), from: str(m?.from, 80), to: str(m?.to, 80), k, v: str(m?.v, k === 'texto' ? 160 : String(k).startsWith('cambio') ? 80 : 40), at: num(m?.at) };
  return o.id && o.from && o.to && k && o.v ? (o as DirectMsg) : null;
}
// Lo que llega de otros jugadores no es de fiar: se limpia todo.
export function sanitizeProfile(x: any, id?: string): PublicProfile | null {
  const o = obj(x);
  const uid = str(o.uid, 80) || id || '';
  if (!uid || !str(o.nick, 18)) return null;
  const best: PublicProfile['best'] = {};
  for (const [k, v] of Object.entries(obj(o.best)).slice(0, 20)) best[str(k, 30)] = { s: num(obj(v).s), seed: num(obj(v).seed), at: num(obj(v).at) };
  const ws: Record<string, number> = {};
  for (const [k, v] of Object.entries(obj(obj(o.week).s)).slice(0, 20)) ws[str(k, 30)] = num(v);
  const tourn: PublicProfile['tourn'] = {};
  for (const [k, v] of Object.entries(obj(o.tourn)).slice(-12)) tourn[str(k, 40)] = { s: num(obj(v).s), at: num(obj(v).at) };
  const resp: PublicProfile['resp'] = {};
  for (const [k, v] of Object.entries(obj(o.resp)).slice(-40)) resp[str(k, 60)] = { s: num(obj(v).s), at: num(obj(v).at) };
  const cd = obj(o.clubDef);
  const st = obj(o.stats);
  return {
    uid, nick: str(o.nick, 18), dna: sanitizeDNA(o.dna), xp: num(o.xp), level: Math.max(1, Math.min(99, Math.floor(num(o.level, 1)))), title: str(o.title, 30, 'ti_novato'),
    club: str(o.club, 40) || undefined,
    clubDef: cd.id ? { id: str(cd.id, 40), name: str(cd.name, 22), color: Math.max(0, Math.min(7, Math.floor(num(cd.color)))), emblem: str(cd.emblem, 2, 'K'), founder: str(cd.founder, 80), motto: str(cd.motto, 60) } : undefined,
    best, week: { k: str(obj(o.week).k, 10), s: ws }, tourn,
    chal: arr(o.chal).slice(-30).map((c: any) => ({ id: str(c?.id, 60), from: str(c?.from, 80), to: str(c?.to, 80), game: str(c?.game, 30), seed: num(c?.seed), s: num(c?.s), at: num(c?.at), msg: str(c?.msg, 60), bet: [50, 100, 500].includes(num(c?.bet)) ? num(c?.bet) : undefined })).filter((c) => c.id && c.to),
    resp,
    chat: arr(o.chat).slice(-20).map((m: any) => ({ id: str(m?.id, 60), club: str(m?.club, 40), uid, t: (['emote', 'frase', 'sticker'].includes(m?.t) ? m.t : 'frase') as any, v: str(m?.v, 60), at: num(m?.at) })).filter((m) => m.id),
    stats: { plays: num(st.plays), chalWon: num(st.chalWon), chalLost: num(st.chalLost), casinoWon: num(st.casinoWon), trophies: num(st.trophies) },
    showcase: arr(o.showcase).slice(0, 6).map((s) => str(s, 30)), stickers: arr(o.stickers).slice(0, 80).map((s) => str(s, 30)),
    dupes: arr(o.dupes).slice(0, 80).map((s) => str(s, 30)).filter(Boolean),
    cw: obj(o.cw).k ? { k: str(obj(o.cw).k, 10), p: Math.max(0, Math.min(1e6, Math.floor(num(obj(o.cw).p)))), c: str(obj(o.cw).c, 40) || undefined } : undefined,
    cwPrev: obj(o.cwPrev).k ? { k: str(obj(o.cwPrev).k, 10), p: Math.max(0, Math.min(1e6, Math.floor(num(obj(o.cwPrev).p)))), c: str(obj(o.cwPrev).c, 40) || undefined } : undefined,
    friends: arr(o.friends).slice(0, 150).map((s) => str(s, 80)).filter(Boolean),
    dm: arr(o.dm).slice(-40).map((m: any) => cleanMsg({ ...m, from: uid })).filter(Boolean) as DirectMsg[],
    updatedAt: num(o.updatedAt),
  };
}

// Una escritura a la vez por documento; si llegan varias seguidas, solo se envía la última.
function serialWriter(write: (v: any) => Promise<void>) {
  let busy = false, pending: any = null, has = false;
  const run = async () => {
    if (busy || !has) return;
    busy = true; const v = pending; has = false;
    try { await write(v); } catch (e) { console.warn('[kgh] escritura fallida', e); }
    busy = false; if (has) run();
  };
  return (v: any) => { pending = v; has = true; run(); return Promise.resolve(); };
}

function localBackend(): Backend {
  const get = (k: string) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } };
  const set = (k: string, v: any) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
  let id = get('kgh.uid'); if (!id) { id = mkUid('loc_'); set('kgh.uid', id); }
  let listeners: ((ps: PublicProfile[]) => void)[] = [];
  return {
    mode: 'local', uid: id, canWrite: true, room: null, sample: null,
    loadPub: async () => get('kgh.pub'),
    loadPriv: async () => get('kgh.priv'),
    savePub: async (p) => { set('kgh.pub', p); listeners.forEach((l) => l([p])); },
    savePriv: async (w) => set('kgh.priv', w),
    subscribePlayers: (cb) => { listeners.push(cb); const p = get('kgh.pub'); cb(p ? [p] : []); return () => { listeners = listeners.filter((l) => l !== cb); }; },
    reset: async () => { try { ['kgh.pub', 'kgh.priv', 'kgh.uid'].forEach((k) => localStorage.removeItem(k)); } catch { /* */ } },
  };
}

async function cloudBackend(): Promise<Backend | null> {
  let C = (window as any).claude;
  for (let i = 0; i < 20 && !(C && typeof C.use === 'function'); i++) { await new Promise((r) => setTimeout(r, 100)); C = (window as any).claude; }
  if (!C || typeof C.use !== 'function') return null;
  const [db, user] = await Promise.all([C.use('db'), C.use('user')]);
  if (!db || !user) return null;
  const id = await user.id();
  if (!id) return null;
  const can = await user.can?.('data.write');
  const [room, sample] = await Promise.all([C.use('room').catch(() => null), C.use('sample').catch(() => null)]);
  const pubRef = db.doc('players/' + id);
  const privRef = db.doc('data/users/' + id + '/wallet');
  let canWrite = can !== false;
  const wPub = serialWriter(async (v) => { try { await pubRef.set(v); } catch (e: any) { if (e?.code === 'invalid_argument') canWrite = false; throw e; } });
  const wPriv = serialWriter(async (v) => { await privRef.set(v); });
  const b: Backend = {
    mode: 'cloud', uid: id, get canWrite() { return canWrite; }, room, sample,
    loadPub: async () => { const s = await pubRef.get(); return s.exists ? sanitizeProfile(s.data(), id) : null; },
    loadPriv: async () => { const s = await privRef.get(); return s.exists ? (s.data() as any) : null; },
    savePub: (p) => wPub(JSON.parse(JSON.stringify(p))),
    savePriv: (w) => wPriv(JSON.parse(JSON.stringify(w))),
    subscribePlayers: (cb, onErr) => db.collection('players').limit(500).onSnapshot(
      (snap: any) => cb(snap.docs.map((d: any) => sanitizeProfile(d.data(), d.id)).filter(Boolean)),
      (e: any) => onErr?.(e?.message || 'sin conexión'),
    ),
    reset: async () => { try { await pubRef.delete(); await privRef.delete(); } catch { /* */ } },
  } as Backend;
  return b;
}


// Cloudflare: el perfil público se guarda en el Durable Object «Social» (comunidad real fuera de claude.ai).
// El monedero sigue en este navegador. Cada jugador tiene una clave secreta local: solo quien la tiene puede
// cambiar su perfil en el servidor.
async function cfBackend(base: string): Promise<Backend | null> {
  try { const r = await fetch(base + '/api/ping', { signal: AbortSignal.timeout(5000) }); if (!r.ok) return null; } catch { return null; }
  const loc = localBackend();
  let key = ''; try { key = localStorage.getItem('kgh.key') || ''; if (!key) { key = mkUid('k_') + mkUid('') + mkUid(''); localStorage.setItem('kgh.key', key); } } catch { key = mkUid('k_'); }
  const post = serialWriter(async (p) => {
    const r = await fetch(base + '/api/social/me', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: loc.uid, key, p }) });
    if (!r.ok) throw new Error('perfil no guardado: ' + r.status);
  });
  const b: Backend = {
    ...loc, mode: 'cf',
    savePub: async (p) => { await loc.savePub(p); post(JSON.parse(JSON.stringify(p))); },
    subscribePlayers: (cb, onErr) => {
      const map = new Map<string, PublicProfile>(); let since = 0; let stop = false; let t: any = null;
      const tick = async () => {
        if (stop) return;
        if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
          try {
            const r = await fetch(`${base}/api/social/players?since=${since}`); const j = await r.json();
            if (typeof j.now === 'number') since = j.now - 5000;
            for (const x of arr(j.players)) { const p = sanitizeProfile(x); if (p) map.set(p.uid, p); }
            cb([...map.values()]);
          } catch (e: any) { onErr?.('sin conexión con la comunidad'); }
        }
        t = setTimeout(tick, 20000);
      };
      tick();
      const vis = () => { if (document.visibilityState === 'visible') { clearTimeout(t); tick(); } };
      document.addEventListener('visibilitychange', vis);
      return () => { stop = true; clearTimeout(t); document.removeEventListener('visibilitychange', vis); };
    },
    dm: {
      send: async (m) => { try { const r = await fetch(base + '/api/social/msg', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: loc.uid, key, id: m.id, to: m.to, k: m.k, v: m.v }) }); return r.ok; } catch { return false; } },
      inbox: async (since) => { try { const r = await fetch(base + '/api/social/inbox', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: loc.uid, key, since }) }); if (!r.ok) return null; const j = await r.json(); return { now: num(j.now), msgs: arr(j.msgs).map(cleanMsg).filter(Boolean) as DirectMsg[] }; } catch { return null; } },
    },
    lookupCode: async (code) => {
      try { const r = await fetch(`${base}/api/social/code/${encodeURIComponent(code)}`); if (!r.ok) return null; const j = await r.json(); return sanitizeProfile(j.player); } catch { return null; }
    },
  };
  return b;
}

export async function connectBackend(): Promise<Backend> {
  // Fuera de claude.ai (Worker de Cloudflare o GitHub Pages) no hay base de datos del artefacto: directo al servidor.
  const base = serverBase();
  if (base) { const c = await cfBackend(base).catch(() => null); if (c) return c; return localBackend(); }
  try {
    const timeout = new Promise<null>((r) => setTimeout(() => r(null), 11000));
    const c = await Promise.race([cloudBackend(), timeout]);
    if (c) return c;
  } catch (e) { console.warn('[kgh] sin comunidad en la nube, modo local', e); }
  return localBackend();
}
