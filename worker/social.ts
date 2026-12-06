// Comunidad de KITTGAMES HUB fuera de claude.ai: perfiles públicos (avatar, marcas, retos, amigos) en un único
// Durable Object con SQLite. Cada jugador guarda su perfil con una clave secreta que solo tiene su navegador.
//   POST /api/social/me              { uid, key, p }  guarda tu perfil
//   GET  /api/social/players?since=  perfiles cambiados desde esa hora (los activos de los últimos 30 días)
//   GET  /api/social/code/<CÓDIGO>   busca a un jugador por su código de amigo
//   POST /api/social/msg             { uid, key, to, k, v }  mensaje o sticker a otro jugador (privado)
//   POST /api/social/inbox           { uid, key, since }     tus mensajes (enviados y recibidos) desde esa hora
//   GET  /api/social/vapid           clave pública para suscribirse a los avisos (la genera y guarda este objeto)
//   POST /api/social/push            { uid, key, sub, prefs } activa avisos · { off, endpoint } los quita · { test } envía uno de prueba
//   POST /api/social/ghost           { uid, key, g, seed, d }  guarda el fantasma de una partida (récords y retos)
//   GET  /api/social/ghost?u=&g=&s=  fantasma de un jugador en ese juego y semilla
//   POST /api/social/duel            { uid, key, to, room, game }  invita a un amigo a un duelo en directo (mensaje + aviso)
//   POST /api/social/mesa            { uid, key, to, mesa }        invita a un amigo a tu mesa de póker, parchís o bingo
//   GET  /api/social/war?w=&c=       rival de un club en la guerra de clubes de esa semana (se empareja el lunes)
// Avisos (Web Push) que salen solos: mensajes, retos recibidos y respondidos, amigos nuevos, récords superados y chat del club.
import { DurableObject } from 'cloudflare:workers';
import { friendCode, parseCode } from '../src/lib/friends';
import { GAME } from '../src/lib/games';
import { BOT_CLUBS } from '../src/lib/clubs';
import { botOpponent, clubWarScore } from '../src/lib/war';
import { weekKey, hashStr } from '../src/lib/rng';
import { newVapid, sendPush, Vapid, PushSub } from './push';

const SUBJECT = 'https://kittgames-hub.ivan-mardones.workers.dev';
type Kind = 'msgs' | 'retos' | 'amigos' | 'records' | 'club' | 'test';
const gname = (g: string) => GAME[g]?.name || String(g || '').replace(/^(mc|fg)-/, '').replace(/-/g, ' ').toUpperCase();

const CORS = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: CORS });
const DAY = 86400000;

async function sha(s: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export class Social extends DurableObject {
  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as any);
    ctx.blockConcurrencyWhile(async () => {
      const sql = this.ctx.storage.sql;
      sql.exec('CREATE TABLE IF NOT EXISTS p (uid TEXT PRIMARY KEY, k TEXT NOT NULL, code TEXT NOT NULL, d TEXT NOT NULL, at INTEGER NOT NULL)');
      sql.exec('CREATE INDEX IF NOT EXISTS p_at ON p(at)');
      sql.exec('CREATE INDEX IF NOT EXISTS p_code ON p(code)');
      sql.exec('CREATE TABLE IF NOT EXISTS m (id TEXT PRIMARY KEY, f TEXT NOT NULL, t TEXT NOT NULL, k TEXT NOT NULL, v TEXT NOT NULL, at INTEGER NOT NULL)');
      sql.exec('CREATE INDEX IF NOT EXISTS m_t ON m(t, at)');
      sql.exec('CREATE INDEX IF NOT EXISTS m_f ON m(f, at)');
      sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
      sql.exec('CREATE TABLE IF NOT EXISTS ps (endpoint TEXT PRIMARY KEY, uid TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, prefs TEXT NOT NULL, at INTEGER NOT NULL)');
      sql.exec('CREATE INDEX IF NOT EXISTS ps_uid ON ps(uid)');
      try { sql.exec('ALTER TABLE p ADD COLUMN club TEXT'); } catch { /* ya existe */ }
      sql.exec('CREATE INDEX IF NOT EXISTS p_club ON p(club)');
      sql.exec('CREATE TABLE IF NOT EXISTS c (id TEXT PRIMARY KEY, f TEXT NOT NULL, t TEXT NOT NULL, g TEXT NOT NULL, s INTEGER NOT NULL, at INTEGER NOT NULL)');
      sql.exec('CREATE TABLE IF NOT EXISTS gh (uid TEXT NOT NULL, g TEXT NOT NULL, seed INTEGER NOT NULL, d TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, g, seed))');
    });
  }

  private vapidCache: Vapid | null = null;
  private sent = new Map<string, number[]>();
  private async vapid(): Promise<Vapid> {
    if (this.vapidCache) return this.vapidCache;
    const row = this.ctx.storage.sql.exec("SELECT v FROM kv WHERE k = 'vapid'").toArray()[0] as any;
    if (row) return (this.vapidCache = JSON.parse(row.v));
    const v = await newVapid();
    this.ctx.storage.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('vapid', ?)", JSON.stringify(v));
    return (this.vapidCache = v);
  }
  // ¿El otro ya me tenía como amigo? (entonces es la vuelta automática, no hace falta avisar)
  private listsMe(other: string, uid: string) { const r = this.ctx.storage.sql.exec('SELECT d FROM p WHERE uid = ?', other).toArray()[0] as any; try { return !!r && (JSON.parse(r.d).friends || []).includes(uid); } catch { return false; } }
  private nickOf(uid: string) { const r = this.ctx.storage.sql.exec('SELECT d FROM p WHERE uid = ?', uid).toArray()[0] as any; try { return r ? String(JSON.parse(r.d).nick || 'Un jugador') : 'Un jugador'; } catch { return 'Un jugador'; } }
  // Manda un aviso a todos los dispositivos de un jugador que lo tengan activado para ese tipo.
  private notify(uid: string, kind: Kind, n: { title: string; body: string; url: string; tag?: string; image?: string }) {
    if (!uid || uid.startsWith('bot_')) return;
    const now = Date.now(); const h = (this.sent.get(uid) || []).filter((t) => now - t < 3600000);
    if (kind !== 'test' && h.length >= 40) return; // como mucho 40 avisos por hora a cada jugador
    const subs = this.ctx.storage.sql.exec('SELECT endpoint, p256dh, auth, prefs FROM ps WHERE uid = ?', uid).toArray() as any[];
    const go = subs.filter((r) => { try { return kind === 'test' || JSON.parse(r.prefs)[kind] !== false; } catch { return true; } });
    if (!go.length) return;
    h.push(now); this.sent.set(uid, h);
    console.log('[aviso]', kind, uid.slice(-8), n.title, '·', n.body.slice(0, 60));
    this.ctx.waitUntil((async () => {
      const v = await this.vapid();
      for (const r of go) {
        const st = await sendPush({ endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth } as PushSub, { ...n, kind, at: now }, v, SUBJECT, { urgency: kind === 'msgs' ? 'high' : 'normal', topic: n.tag });
        if (st === 404 || st === 410) this.ctx.storage.sql.exec('DELETE FROM ps WHERE endpoint = ?', r.endpoint);
      }
    })());
  }
  // Imagen del sticker para el aviso (public/stickers/<id>.png). Solo ids conocidos con forma segura.
  private stickerImg(id: unknown) { const s = String(id || ''); return /^(mcs_[a-z0-9_]{1,24}|st_[0-9]{1,2})$/.test(s) ? 'stickers/' + s + '.png' : undefined; }
  // Chat del club: en clubs pequeños (hasta 10 personas) avisa de cada mensaje; en los grandes, como mucho uno cada
  // 30 minutos por persona. Varios seguidos se agrupan en el mismo aviso.
  private clubSeen = new Map<string, number>();
  private clubName(club: string) {
    const b = BOT_CLUBS.find((c) => c.id === club); if (b) return b.name;
    const rows = this.ctx.storage.sql.exec('SELECT d FROM p WHERE club = ? LIMIT 60', club).toArray() as any[];
    for (const r of rows) { try { const cd = JSON.parse(r.d).clubDef; if (cd && cd.id === club && cd.name) return String(cd.name); } catch { /* */ } }
    return 'tu club';
  }
  private clubChat(uid: string, nick: string, club: string, m: any) {
    const now = Date.now();
    const members = (this.ctx.storage.sql.exec('SELECT uid FROM p WHERE club = ? AND uid != ? AND at > ? LIMIT 300', club, uid, now - 30 * DAY).toArray() as any[]).map((r) => String(r.uid));
    if (!members.length) return;
    const small = members.length + 1 <= 10; const gap = small ? 0 : 30 * 60000;
    const name = this.clubName(club);
    const what = m.t === 'sticker' ? 'ha enviado un sticker' : m.t === 'emote' ? 'ha enviado un emote' : `«${String(m.v || '').slice(0, 60)}»`;
    for (const u of members) {
      const key = u + '|' + club; if (gap && now - (this.clubSeen.get(key) || 0) < gap) continue;
      this.clubSeen.set(key, now);
      this.notify(u, 'club', small ? { title: `${name} · ${nick}`, body: what, url: '#club', tag: 'club' + club.slice(-12), image: m.t === 'sticker' ? this.stickerImg(m.v) : undefined } : { title: name, body: `Hay mensajes nuevos en el chat del club. ${nick}: ${what}`, url: '#club', tag: 'club' + club.slice(-12) });
    }
  }
  // ---------- guerra de clubes ----------
  // Emparejamiento de la semana: se hace la primera vez que alguien lo pide (normalmente el lunes) con los clubs que
  // han tenido actividad en las últimas 2 semanas, más los de bots. Si llega un club nuevo, juega contra un club de bots.
  private warMap(wk: string): Record<string, string> {
    const sql = this.ctx.storage.sql; const key = 'war:' + wk;
    const row = sql.exec('SELECT v FROM kv WHERE k = ?', key).toArray()[0] as any;
    if (row) { try { return JSON.parse(row.v); } catch { /* se rehace */ } }
    const real = (sql.exec('SELECT DISTINCT club FROM p WHERE club IS NOT NULL AND at > ?', Date.now() - 14 * DAY).toArray() as any[]).map((r) => String(r.club)).filter((c) => c && !BOT_CLUBS.some((b) => b.id === c));
    const all = [...real, ...BOT_CLUBS.map((b) => b.id)].map((c) => ({ c, h: hashStr(c + wk) })).sort((a, b) => a.h - b.h).map((x) => x.c);
    const map: Record<string, string> = {};
    for (let i = 0; i + 1 < all.length; i += 2) { map[all[i]] = all[i + 1]; map[all[i + 1]] = all[i]; }
    if (all.length % 2) { const last = all[all.length - 1]; map[last] = botOpponent(last, wk); }
    sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', key, JSON.stringify(map));
    return map;
  }
  private warOpp(club: string, wk: string) {
    const map = this.warMap(wk); if (map[club]) return map[club];
    map[club] = botOpponent(club, wk); this.ctx.storage.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'war:' + wk, JSON.stringify(map));
    return map[club];
  }
  private warPlayers(clubs: string[]) {
    const rows = this.ctx.storage.sql.exec(`SELECT d FROM p WHERE club IN (${clubs.map(() => '?').join(',')}) AND at > ?`, ...clubs, Date.now() - 14 * DAY).toArray() as any[];
    return rows.map((r) => { try { return JSON.parse(r.d); } catch { return null; } }).filter(Boolean);
  }
  private warSeen = new Map<string, number>();
  // un miembro suma puntos: si con eso su club adelanta al rival, se avisa a los del club rival («¡os están pasando!»)
  private warEvent(club: string, wk: string, delta: number, old: any, p: any) {
    try {
      const opp = this.warOpp(club, wk);
      const ps = this.warPlayers([club, opp]).map((x) => (x.uid === p.uid ? p : x));
      const mine = clubWarScore(club, wk, ps), theirs = clubWarScore(opp, wk, ps);
      if (!(mine > theirs && mine - delta <= theirs)) return;
      const k = opp + '|' + wk; if (Date.now() - (this.warSeen.get(k) || 0) < 3 * 3600000) return; this.warSeen.set(k, Date.now());
      const name = this.clubName(club);
      for (const m of ps.filter((x) => x.club === opp && x.uid !== p.uid).slice(0, 60)) this.notify(m.uid, 'club', { title: '⚔ ¡Os están pasando!', body: `${name} os adelanta en la guerra de clubes: ${mine} a ${theirs}. ¡A jugar!`, url: '#club', tag: 'war' + opp.slice(-10) });
    } catch (e) { console.log('[guerra] error', String(e)); }
  }
  // Compara el perfil anterior con el nuevo y avisa a quien corresponda.
  private profileEvents(uid: string, old: any, p: any) {
    const sql = this.ctx.storage.sql; const nick = String(p.nick || 'Un jugador'); const now = Date.now();
    const oldF = new Set<string>(Array.isArray(old.friends) ? old.friends : []);
    for (const f of Array.isArray(p.friends) ? p.friends.slice(0, 150) : []) if (typeof f === 'string' && !oldF.has(f) && !this.listsMe(f, uid)) this.notify(f, 'amigos', { title: 'Nuevo amigo', body: `${nick} te ha añadido como amigo`, url: '#amigos', tag: 'amigo' + uid.slice(-8) });
    const oldM = new Set<string>((Array.isArray(old.chat) ? old.chat : []).map((m: any) => m && m.id));
    const newMsgs = (Array.isArray(p.chat) ? p.chat.slice(-20) : []).filter((m: any) => m && typeof m.id === 'string' && !oldM.has(m.id) && typeof m.club === 'string' && m.club === p.club);
    if (newMsgs.length) this.clubChat(uid, nick, p.club, newMsgs[newMsgs.length - 1]);
    if (p.cw && typeof p.cw.c === 'string' && p.cw.k === weekKey() && (Number(p.cw.p) || 0) > (old.cw && old.cw.k === p.cw.k ? Number(old.cw.p) || 0 : 0)) this.warEvent(p.cw.c, p.cw.k, (Number(p.cw.p) || 0) - (old.cw && old.cw.k === p.cw.k ? Number(old.cw.p) || 0 : 0), old, p);
    const oldC = new Set<string>((Array.isArray(old.chal) ? old.chal : []).map((c: any) => c && c.id));
    for (const c of Array.isArray(p.chal) ? p.chal.slice(-30) : []) {
      if (!c || typeof c.id !== 'string' || oldC.has(c.id) || typeof c.to !== 'string') continue;
      sql.exec('INSERT OR IGNORE INTO c (id, f, t, g, s, at) VALUES (?, ?, ?, ?, ?, ?)', c.id.slice(0, 60), uid, c.to.slice(0, 80), String(c.game || '').slice(0, 40), Math.floor(Number(c.s) || 0), now);
      this.notify(c.to, 'retos', { title: `${nick} te ha retado${[50, 100, 500].includes(Number(c.bet)) ? ` · apuesta ${c.bet}` : ''}`, body: `${gname(c.game)} · su marca: ${Math.floor(Number(c.s) || 0)}. ¿La superas?`, url: '#retos' });
    }
    const oldR = old.resp && typeof old.resp === 'object' ? old.resp : {};
    for (const id of Object.keys(p.resp && typeof p.resp === 'object' ? p.resp : {}).slice(-40)) {
      if (oldR[id]) continue;
      const c = sql.exec('SELECT f, g, s FROM c WHERE id = ?', id).toArray()[0] as any; if (!c || c.f === uid) continue;
      const mine = Math.floor(Number(p.resp[id]?.s) || 0);
      this.notify(c.f, 'retos', mine > c.s ? { title: `${nick} ha superado tu reto`, body: `${gname(c.g)}: ${mine} contra tus ${c.s}. ¿Revancha?`, url: '#retos' } : { title: '¡Has ganado un reto!', body: `${nick} no ha superado tus ${c.s} en ${gname(c.g)} (hizo ${mine})`, url: '#retos' });
    }
    const ob = old.best && typeof old.best === 'object' ? old.best : {}; const nb = p.best && typeof p.best === 'object' ? p.best : {};
    const better = Object.keys(nb).filter((g) => (Number(nb[g]?.s) || 0) > (Number(ob[g]?.s) || 0)).slice(0, 5);
    if (better.length) for (const f of (Array.isArray(p.friends) ? p.friends : []).slice(0, 150)) {
      if (typeof f !== 'string' || f.startsWith('bot_')) continue;
      const r = sql.exec('SELECT d FROM p WHERE uid = ?', f).toArray()[0] as any; if (!r) continue;
      let fb: any = {}; try { fb = JSON.parse(r.d).best || {}; } catch { /* */ }
      for (const g of better) {
        const theirs = Number(fb[g]?.s) || 0; const before = Number(ob[g]?.s) || 0; const now2 = Number(nb[g].s) || 0;
        if (theirs > 0 && theirs >= before && theirs < now2) this.notify(f, 'records', { title: `${nick} te ha superado`, body: `${gname(g)}: ${now2} contra tus ${theirs}. ¡Recupera tu récord!`, url: '#juego=' + g, tag: 'rec' + g.slice(0, 20) });
      }
    }
  }

  // Solo quien tiene la clave del perfil puede escribir o leer sus mensajes.
  private async auth(b: any): Promise<string | null> {
    const uid = typeof b?.uid === 'string' ? b.uid.slice(0, 80) : ''; const key = typeof b?.key === 'string' ? b.key.slice(0, 200) : '';
    if (!uid || key.length < 16) return null;
    const row = this.ctx.storage.sql.exec('SELECT k FROM p WHERE uid = ?', uid).toArray()[0] as any;
    return row && row.k === (await sha(key)) ? uid : null;
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url); const sql = this.ctx.storage.sql;
    const path = url.pathname.replace(/^\/api\/social/, '');
    if (req.method === 'POST' && path === '/me') {
      const txt = await req.text();
      if (txt.length > 40000) return json({ error: 'demasiado grande' }, 413);
      let b: any; try { b = JSON.parse(txt); } catch { return json({ error: 'json' }, 400); }
      const uid = typeof b?.uid === 'string' ? b.uid.slice(0, 80) : '';
      const key = typeof b?.key === 'string' ? b.key.slice(0, 200) : '';
      const p = b?.p;
      if (!uid || key.length < 16 || !p || typeof p !== 'object' || p.uid !== uid || typeof p.nick !== 'string') return json({ error: 'datos' }, 400);
      if (uid.startsWith('bot_')) return json({ error: 'uid' }, 400);
      const k = await sha(key);
      const row = sql.exec('SELECT k, d FROM p WHERE uid = ?', uid).toArray()[0] as any;
      if (row && row.k !== k) return json({ error: 'clave' }, 403);
      const now = Date.now();
      if (row) { try { this.profileEvents(uid, JSON.parse(row.d), p); } catch { /* un aviso fallido no impide guardar */ } }
      const d = JSON.stringify({ ...p, bot: undefined, skill: undefined, updatedAt: now });
      const club = typeof p.club === 'string' ? p.club.slice(0, 40) : null;
      sql.exec('INSERT INTO p (uid, k, code, d, at, club) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET d = excluded.d, at = excluded.at, club = excluded.club', uid, k, friendCode(uid), d, now, club);
      return json({ ok: true, at: now });
    }
    if (req.method === 'POST' && (path === '/msg' || path === '/inbox')) {
      const txt = await req.text(); if (txt.length > 4000) return json({ error: 'demasiado grande' }, 413);
      let b: any; try { b = JSON.parse(txt); } catch { return json({ error: 'json' }, 400); }
      const uid = await this.auth(b); if (!uid) return json({ error: 'clave' }, 403);
      const now = Date.now();
      if (path === '/inbox') {
        const since = Math.max(Number(b.since) || 0, now - 30 * DAY);
        const rows = sql.exec('SELECT id, f, t, k, v, at FROM m WHERE (t = ? OR f = ?) AND at > ? ORDER BY at ASC LIMIT 400', uid, uid, since).toArray() as any[];
        return json({ now, msgs: rows.map((r) => ({ id: r.id, from: r.f, to: r.t, k: r.k, v: r.v, at: r.at })) });
      }
      const to = typeof b.to === 'string' ? b.to.slice(0, 80) : '';
      const k = ['texto', 'sticker', 'frase', 'cambio', 'cambio_ok', 'cambio_no'].includes(b.k) ? b.k : '';
      const v = typeof b.v === 'string' ? b.v.replace(/[<>]/g, '').trim().slice(0, k === 'texto' ? 160 : k.startsWith('cambio') ? 80 : 40) : '';
      const id = typeof b.id === 'string' ? b.id.slice(0, 60) : '';
      if (!to || !k || !v || !id || to === uid) return json({ error: 'datos' }, 400);
      const n = (sql.exec('SELECT COUNT(*) AS n FROM m WHERE f = ? AND at > ?', uid, now - 60000).toArray()[0] as any).n;
      if (n >= 20) return json({ error: 'demasiados mensajes, espera un poco' }, 429);
      sql.exec('INSERT OR IGNORE INTO m (id, f, t, k, v, at) VALUES (?, ?, ?, ?, ?, ?)', id, uid, to, k, v, now);
      if (k === 'cambio') this.notify(to, 'msgs', { title: this.nickOf(uid), body: 'Te propone un cambio de stickers', url: '#album', tag: 'cambio' + uid.slice(-8), image: this.stickerImg(v.split('|')[0]) });
      else if (k === 'cambio_ok') this.notify(to, 'msgs', { title: this.nickOf(uid), body: 'Ha aceptado tu cambio de stickers', url: '#album', tag: 'cambio' + uid.slice(-8) });
      else if (k !== 'cambio_no') this.notify(to, 'msgs', { title: this.nickOf(uid), body: k === 'sticker' ? 'Te ha enviado un sticker' : v, url: '#chat=' + uid, tag: 'dm' + uid.slice(-10), image: k === 'sticker' ? this.stickerImg(v) : undefined });
      if (Math.random() < 0.02) sql.exec('DELETE FROM m WHERE at < ?', now - 30 * DAY);
      return json({ ok: true, at: now });
    }
    if (req.method === 'GET' && path === '/vapid') return json({ key: (await this.vapid()).publicKey });
    if (req.method === 'POST' && path === '/push') {
      const txt = await req.text(); if (txt.length > 6000) return json({ error: 'demasiado grande' }, 413);
      let b: any; try { b = JSON.parse(txt); } catch { return json({ error: 'json' }, 400); }
      const uid = await this.auth(b); if (!uid) return json({ error: 'clave' }, 403);
      if (b.test) { this.notify(uid, 'test', { title: 'KITTGAMES HUB', body: '¡Avisos activados! Así te llegarán los mensajes y retos de tus amigos.', url: '#amigos' }); return json({ ok: true }); }
      const ep = typeof (b.sub?.endpoint ?? b.endpoint) === 'string' ? String(b.sub?.endpoint ?? b.endpoint).slice(0, 1000) : '';
      if (!/^https:\/\//.test(ep)) return json({ error: 'endpoint' }, 400);
      if (b.off) { sql.exec('DELETE FROM ps WHERE endpoint = ? AND uid = ?', ep, uid); return json({ ok: true }); }
      const p256dh = String(b.sub?.keys?.p256dh || '').slice(0, 200); const au = String(b.sub?.keys?.auth || '').slice(0, 100);
      if (!p256dh || !au) return json({ error: 'claves' }, 400);
      const pr = b.prefs && typeof b.prefs === 'object' ? b.prefs : {};
      const prefs = JSON.stringify({ msgs: pr.msgs !== false, retos: pr.retos !== false, amigos: pr.amigos !== false, records: pr.records !== false, club: pr.club !== false });
      sql.exec('INSERT OR REPLACE INTO ps (endpoint, uid, p256dh, auth, prefs, at) VALUES (?, ?, ?, ?, ?, ?)', ep, uid, p256dh, au, prefs, Date.now());
      if ((sql.exec('SELECT COUNT(*) AS n FROM ps WHERE uid = ?', uid).toArray()[0] as any).n > 8) sql.exec('DELETE FROM ps WHERE uid = ? AND endpoint IN (SELECT endpoint FROM ps WHERE uid = ? ORDER BY at ASC LIMIT 1)', uid, uid);
      return json({ ok: true });
    }
    if (req.method === 'POST' && path === '/ghost') {
      const txt = await req.text(); if (txt.length > 90000) return json({ error: 'demasiado grande' }, 413);
      let b: any; try { b = JSON.parse(txt); } catch { return json({ error: 'json' }, 400); }
      const uid = await this.auth(b); if (!uid) return json({ error: 'clave' }, 403);
      const g = typeof b.g === 'string' && /^[a-z0-9-]{2,40}$/.test(b.g) ? b.g : ''; const seed = Number(b.seed) >>> 0;
      const d = b.d; if (!g || !d || !Array.isArray(d.f) || d.f.length > 3000 || (d.s && (!Array.isArray(d.s) || d.s.length > 2000))) return json({ error: 'datos' }, 400);
      const ok = (r: any, n: number) => Array.isArray(r) && r.length === n && r.every((v: any) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e9);
      if (!d.f.every((r: any) => ok(r, 4)) || !(d.s || []).every((r: any) => ok(r, 2))) return json({ error: 'datos' }, 400);
      sql.exec('INSERT OR REPLACE INTO gh (uid, g, seed, d, at) VALUES (?, ?, ?, ?, ?)', uid, g, seed, JSON.stringify({ v: 1, f: d.f, s: d.s || [] }), Date.now());
      // como mucho 40 fantasmas por jugador (se borran los más antiguos)
      sql.exec('DELETE FROM gh WHERE uid = ? AND rowid IN (SELECT rowid FROM gh WHERE uid = ? ORDER BY at DESC LIMIT -1 OFFSET 40)', uid, uid);
      return json({ ok: true });
    }
    if (req.method === 'GET' && path === '/ghost') {
      const u = String(url.searchParams.get('u') || '').slice(0, 80), g = String(url.searchParams.get('g') || '').slice(0, 40), seed = Number(url.searchParams.get('s')) >>> 0;
      const row = sql.exec('SELECT d FROM gh WHERE uid = ? AND g = ? AND seed = ?', u, g, seed).toArray()[0] as any;
      return row ? json({ d: JSON.parse(row.d) }) : json({ error: 'no hay' }, 404);
    }
    if (req.method === 'POST' && path === '/duel') {
      const txt = await req.text(); if (txt.length > 2000) return json({ error: 'demasiado grande' }, 413);
      let b: any; try { b = JSON.parse(txt); } catch { return json({ error: 'json' }, 400); }
      const uid = await this.auth(b); if (!uid) return json({ error: 'clave' }, 403);
      const to = typeof b.to === 'string' ? b.to.slice(0, 80) : ''; const room = typeof b.room === 'string' && /^[a-z0-9]{6,24}$/.test(b.room) ? b.room : '';
      const g = typeof b.game === 'string' && /^[a-z0-9-]{2,40}$/.test(b.game) ? b.game : '';
      if (!to || !room || !g || to === uid) return json({ error: 'datos' }, 400);
      const now = Date.now();
      const n = (sql.exec("SELECT COUNT(*) AS n FROM m WHERE f = ? AND k = 'duelo' AND at > ?", uid, now - 60000).toArray()[0] as any).n;
      if (n >= 6) return json({ error: 'espera un poco' }, 429);
      sql.exec('INSERT OR IGNORE INTO m (id, f, t, k, v, at) VALUES (?, ?, ?, ?, ?, ?)', 'du_' + room, uid, to, 'duelo', room + '|' + g, now);
      this.notify(to, 'retos', { title: `${this.nickOf(uid)} te reta a un duelo en directo`, body: `${gname(g)} · ahora mismo. ¡Entra antes de 2 minutos!`, url: '#duelo=' + room + ':' + g, tag: 'duelo' + uid.slice(-8) });
      return json({ ok: true, at: now });
    }
    if (req.method === 'POST' && path === '/mesa') {
      const txt = await req.text(); if (txt.length > 2000) return json({ error: 'demasiado grande' }, 413);
      let b: any; try { b = JSON.parse(txt); } catch { return json({ error: 'json' }, 400); }
      const uid = await this.auth(b); if (!uid) return json({ error: 'clave' }, 403);
      const to = typeof b.to === 'string' ? b.to.slice(0, 80) : '';
      const mesa = typeof b.mesa === 'string' && /^(poker|parchis|bingo)-[1-9](-[a-z0-9]{6,24})?$/.test(b.mesa) ? b.mesa : '';
      if (!to || !mesa || to === uid) return json({ error: 'datos' }, 400);
      const now = Date.now();
      const n = (sql.exec("SELECT COUNT(*) AS n FROM m WHERE f = ? AND k = 'mesa' AND at > ?", uid, now - 60000).toArray()[0] as any).n;
      if (n >= 12) return json({ error: 'espera un poco' }, 429);
      const game = mesa.split('-')[0];
      sql.exec('INSERT OR REPLACE INTO m (id, f, t, k, v, at) VALUES (?, ?, ?, ?, ?, ?)', 'me_' + (mesa + '_' + to).slice(0, 52), uid, to, 'mesa', game + '|' + mesa, now);
      const nombre = game === 'poker' ? 'póker' : game === 'parchis' ? 'parchís' : 'bingo';
      this.notify(to, 'retos', { title: `${this.nickOf(uid)} te invita a jugar al ${nombre}`, body: `${mesa.split('-').length > 2 ? 'Mesa privada' : 'Su mesa'} · entra cuando quieras`, url: '#mesa=' + mesa, tag: 'mesa' + uid.slice(-8) });
      return json({ ok: true, at: now });
    }
    if (req.method === 'GET' && path === '/war') {
      const wk = String(url.searchParams.get('w') || '').slice(0, 10); const club = String(url.searchParams.get('c') || '').slice(0, 40);
      if (!/^\d{4}-W\d{2}$/.test(wk) || !club) return json({ error: 'datos' }, 400);
      return json({ wk, club, opp: this.warOpp(club, wk) });
    }
    if (req.method === 'GET' && path === '/players') {
      const now = Date.now();
      const since = Math.max(Number(url.searchParams.get('since')) || 0, now - 30 * DAY);
      const rows = sql.exec('SELECT d FROM p WHERE at > ? ORDER BY at DESC LIMIT 500', since).toArray() as any[];
      return json({ now, players: rows.map((r) => JSON.parse(r.d)) });
    }
    const m = path.match(/^\/code\/([\w-]+)$/);
    if (req.method === 'GET' && m) {
      const code = parseCode(decodeURIComponent(m[1]));
      if (!code) return json({ error: 'código' }, 400);
      const row = sql.exec('SELECT d FROM p WHERE code = ? ORDER BY at DESC LIMIT 1', code).toArray()[0] as any;
      return row ? json({ player: JSON.parse(row.d) }) : json({ error: 'no existe' }, 404);
    }
    return json({ error: 'ruta' }, 404);
  }
}
