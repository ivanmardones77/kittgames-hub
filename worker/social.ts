// Comunidad de KITTGAMES HUB fuera de claude.ai: perfiles públicos (avatar, marcas, retos, amigos) en un único
// Durable Object con SQLite. Cada jugador guarda su perfil con una clave secreta que solo tiene su navegador.
//   POST /api/social/me              { uid, key, p }  guarda tu perfil
//   GET  /api/social/players?since=  perfiles cambiados desde esa hora (los activos de los últimos 30 días)
//   GET  /api/social/code/<CÓDIGO>   busca a un jugador por su código de amigo
//   POST /api/social/msg             { uid, key, to, k, v }  mensaje o sticker a otro jugador (privado)
//   POST /api/social/inbox           { uid, key, since }     tus mensajes (enviados y recibidos) desde esa hora
import { DurableObject } from 'cloudflare:workers';
import { friendCode, parseCode } from '../src/lib/friends';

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
    });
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
      const row = sql.exec('SELECT k FROM p WHERE uid = ?', uid).toArray()[0] as any;
      if (row && row.k !== k) return json({ error: 'clave' }, 403);
      const now = Date.now();
      const d = JSON.stringify({ ...p, bot: undefined, skill: undefined, updatedAt: now });
      sql.exec('INSERT INTO p (uid, k, code, d, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET d = excluded.d, at = excluded.at', uid, k, friendCode(uid), d, now);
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
      const k = ['texto', 'sticker', 'frase'].includes(b.k) ? b.k : '';
      const v = typeof b.v === 'string' ? b.v.replace(/[<>]/g, '').trim().slice(0, k === 'texto' ? 160 : 40) : '';
      const id = typeof b.id === 'string' ? b.id.slice(0, 60) : '';
      if (!to || !k || !v || !id || to === uid) return json({ error: 'datos' }, 400);
      const n = (sql.exec('SELECT COUNT(*) AS n FROM m WHERE f = ? AND at > ?', uid, now - 60000).toArray()[0] as any).n;
      if (n >= 20) return json({ error: 'demasiados mensajes, espera un poco' }, 429);
      sql.exec('INSERT OR IGNORE INTO m (id, f, t, k, v, at) VALUES (?, ?, ?, ?, ?, ?)', id, uid, to, k, v, now);
      if (Math.random() < 0.02) sql.exec('DELETE FROM m WHERE at < ?', now - 30 * DAY);
      return json({ ok: true, at: now });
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
