// Salas en directo de KITTGAMES HUB (un Durable Object por sala, WebSocket con hibernación):
//   cola        emparejamiento del «Duelo rápido»: junta a dos jugadores que buscan rival
//   d-<id>      un duelo en directo: misma semilla para los dos, puntos y fantasma del rival en vivo, y resultado
//   plaza-<n>   la plaza del lobby: quién está, hacia dónde camina cada avatar y los emotes que lanza
import { DurableObject } from 'cloudflare:workers';

type Who = { uid: string; nick: string; dna: unknown; level: number; at: number; game?: string; x?: number; y?: number; free?: boolean };
const str = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[<>]/g, '').slice(0, n) : '');
const num = (v: unknown, lo: number, hi: number, d = 0) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const cleanDna = (d: unknown) => {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(d as Record<string, unknown>).slice(0, 60)) {
    if (!/^[a-zA-Z0-9_]{1,20}$/.test(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'string' && v.length <= 40) out[k] = v.replace(/[<>]/g, '');
  }
  return out;
};
const GAMES = ['kitt-run', 'turbo-kitt', 'torre-kitt', 'pixel-salto', 'bloques-kitt', 'orbita-kitt', 'kitt-surf', 'kitt-beat', 'mini-golf-kitt', 'serpiente-kitt', 'kitt-gancho'];
export const DUEL_LIMIT = 75000; // ms de partida como mucho
const PLAZA_MAX = 60;

interface DuelState { game: string; seed: number; at: number; players: string[]; info: Record<string, any>; sc: Record<string, number>; fin: Record<string, number>; done: boolean }

export class Sala extends DurableObject {
  name = '';
  d: DuelState | null = null;
  loaded = false;

  async load() {
    if (this.loaded) return;
    this.name = this.name || ((await this.ctx.storage.get('name')) as string) || '';
    this.d = ((await this.ctx.storage.get('d')) as DuelState) || null;
    this.loaded = true;
  }
  send(ws: WebSocket, m: unknown) { try { ws.send(JSON.stringify(m)); } catch { /* cerrada */ } }
  all(m: unknown, except?: WebSocket) { const s = JSON.stringify(m); for (const ws of this.ctx.getWebSockets()) if (ws !== except) { try { ws.send(s); } catch { /* */ } } }
  who(): { ws: WebSocket; a: Who }[] {
    const out: { ws: WebSocket; a: Who }[] = [];
    for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment() as Who | null; if (a && a.uid) out.push({ ws, a }); }
    return out;
  }
  kind() { return this.name === 'cola' ? 'cola' : this.name.startsWith('d-') ? 'duelo' : this.name.startsWith('plaza-') ? 'plaza' : ''; }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const name = url.pathname.split('/')[3] || '';
    if (!this.name && name) { this.name = name; await this.ctx.storage.put('name', name); }
    await this.load();
    if (url.pathname.endsWith('/info')) {
      const list = this.who().map(({ a }) => ({ uid: a.uid, nick: a.nick, dna: a.dna, level: a.level }));
      return new Response(JSON.stringify({ sala: this.name, n: list.length, list: this.kind() === 'plaza' ? list.slice(0, 30) : [] }), { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
    }
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Se espera WebSocket', { status: 426 });
    const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    await this.load();
    if (typeof raw !== 'string' || raw.length > 6000) return;
    let m: any; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const k = this.kind();
    if (m.t === 'hola') {
      const uid = str(m.uid, 80); if (!uid) return;
      const a: Who = { uid, nick: str(m.nick, 18) || 'Jugador', dna: cleanDna(m.dna), level: num(m.level, 1, 999, 1), at: Date.now() };
      if (k === 'cola') { a.game = GAMES.includes(m.game) ? m.game : GAMES[0]; a.free = true; ws.serializeAttachment(a); this.match(); return; }
      if (k === 'duelo') { ws.serializeAttachment(a); await this.duelJoin(ws, a, GAMES.includes(m.game) ? m.game : GAMES[0]); return; }
      if (k === 'plaza') {
        const others = this.who().filter((w) => w.a.uid !== uid);
        if (others.length >= PLAZA_MAX) { this.send(ws, { t: 'llena' }); try { ws.close(1000, 'llena'); } catch { /* */ } return; }
        a.x = num(m.x, 0, 1000, 500); a.y = num(m.y, 0, 1000, 600); ws.serializeAttachment(a);
        // si el mismo jugador tenía otra pestaña abierta, esa deja de contar
        for (const o of this.who()) if (o.ws !== ws && o.a.uid === uid) { try { o.ws.serializeAttachment(null); o.ws.close(1000, 'otra'); } catch { /* */ } }
        this.send(ws, { t: 'todos', list: this.who().filter((w) => w.ws !== ws).map((w) => this.pub(w.a)) });
        this.all({ t: 'entra', p: this.pub(a) }, ws);
      }
      return;
    }
    const me = ws.deserializeAttachment() as Who | null; if (!me) return;
    if (k === 'duelo') return this.duelMsg(ws, me, m);
    if (k === 'plaza') {
      if (m.t === 'mov') { me.x = num(m.x, 0, 1000, me.x); me.y = num(m.y, 0, 1000, me.y); ws.serializeAttachment(me); this.all({ t: 'mov', uid: me.uid, x: me.x, y: me.y }, ws); }
      if (m.t === 'emo') { const v = str(m.v, 30); if (/^[a-z0-9_]{1,30}$/.test(v) || [...v].length <= 2) this.all({ t: 'emo', uid: me.uid, v }, ws); }
      if (m.t === 'yo') { me.nick = str(m.nick, 18) || me.nick; me.dna = cleanDna(m.dna) || me.dna; me.level = num(m.level, 1, 999, me.level); ws.serializeAttachment(me); this.all({ t: 'entra', p: this.pub(me) }, ws); }
    }
  }
  pub(a: Who) { return { uid: a.uid, nick: a.nick, dna: a.dna, level: a.level, x: a.x, y: a.y }; }

  // ---------- cola del duelo rápido ----------
  match() {
    const free = this.who().filter((w) => w.a.free).sort((x, y) => x.a.at - y.a.at);
    const now = Date.now();
    for (let i = 0; i < free.length; i++) {
      const A = free[i]; if (!A.a.free) continue;
      // mismo juego si lo hay; si no, cualquiera que lleve más de 6 s esperando (se juega el juego del que llegó antes)
      const B = free.find((w, j) => j !== i && w.a.free && w.a.uid !== A.a.uid && (w.a.game === A.a.game || now - A.a.at > 6000 || now - w.a.at > 6000));
      if (!B) continue;
      const room = Array.from(crypto.getRandomValues(new Uint8Array(8))).map((b) => (b % 36).toString(36)).join('');
      const game = A.a.game!;
      for (const [X, Y] of [[A, B], [B, A]]) { X.a.free = false; X.ws.serializeAttachment(X.a); this.send(X.ws, { t: 'match', room, game, rival: { uid: Y.a.uid, nick: Y.a.nick, dna: Y.a.dna, level: Y.a.level } }); }
    }
    // los que siguen esperando vuelven a intentarlo en unos segundos (otro puede llegar con otro juego)
    if (this.who().some((w) => w.a.free)) this.ctx.storage.setAlarm(Date.now() + 3000);
  }

  // ---------- duelo ----------
  async duelJoin(ws: WebSocket, a: Who, game: string) {
    const d = this.d;
    if (d && d.players.length === 2 && !d.players.includes(a.uid)) { this.send(ws, { t: 'ocupada' }); return; }
    if (d && d.players.includes(a.uid)) { this.send(ws, { t: 'start', ...this.startMsg(d) }); if (d.done) this.send(ws, { t: 'res', fin: d.fin, sc: d.sc }); return; }
    const ps = [...new Map(this.who().map((w) => [w.a.uid, w.a])).values()];
    if (ps.length === 1) { await this.ctx.storage.put('game', game); this.send(ws, { t: 'espera' }); return; }
    if (ps.length >= 2 && !d) {
      const g = ((await this.ctx.storage.get('game')) as string) || game;
      const nd: DuelState = { game: g, seed: (Math.random() * 2 ** 31) >>> 0, at: Date.now() + 6500, players: ps.slice(0, 2).map((p) => p.uid), info: Object.fromEntries(ps.slice(0, 2).map((p) => [p.uid, { uid: p.uid, nick: p.nick, dna: p.dna, level: p.level }])), sc: {}, fin: {}, done: false };
      this.d = nd; await this.ctx.storage.put('d', nd);
      this.all({ t: 'start', ...this.startMsg(nd) });
      await this.ctx.storage.setAlarm(nd.at + 4000 + DUEL_LIMIT + 15000);
    }
  }
  startMsg(d: DuelState) { return { game: d.game, seed: d.seed, at: d.at, now: Date.now(), limit: DUEL_LIMIT, players: d.players.map((u) => d.info[u]) }; }
  async duelMsg(ws: WebSocket, me: Who, m: any) {
    const d = this.d; if (!d || !d.players.includes(me.uid) || d.done) return;
    if (m.t === 'sc') {
      const s = num(m.s, 0, 1e7, 0); d.sc[me.uid] = Math.max(d.sc[me.uid] || 0, s);
      const f = Array.isArray(m.f) ? m.f.slice(0, 20).filter((r: any) => Array.isArray(r) && r.length === 4 && r.every((v: any) => typeof v === 'number' && Number.isFinite(v))) : [];
      this.all({ t: 'sc', uid: me.uid, s, ms: num(m.ms, 0, 600000, 0), f }, ws);
      return;
    }
    if (m.t === 'fin') {
      if (d.fin[me.uid] !== undefined) return;
      d.fin[me.uid] = num(m.s, 0, 1e7, 0); d.sc[me.uid] = Math.max(d.sc[me.uid] || 0, d.fin[me.uid]);
      this.all({ t: 'fin', uid: me.uid, s: d.fin[me.uid] });
      const here = new Set(this.who().map((w) => w.a.uid));
      // termina si ya acabaron los dos, o si el otro se fue y no vuelve
      if (d.players.every((u) => d.fin[u] !== undefined || !here.has(u))) await this.finish();
      else await this.ctx.storage.put('d', d);
    }
  }
  async finish() {
    const d = this.d; if (!d || d.done) return;
    // quien no terminó (se fue o se colgó) se queda con lo último que mandó
    for (const u of d.players) if (d.fin[u] === undefined) d.fin[u] = d.sc[u] || 0;
    d.done = true; await this.ctx.storage.put('d', d);
    this.all({ t: 'res', fin: d.fin, sc: d.sc });
  }
  async alarm() {
    await this.load();
    if (this.kind() === 'cola') { this.match(); return; }
    if (this.kind() === 'duelo' && this.d && !this.d.done) await this.finish();
  }

  async webSocketClose(ws: WebSocket) {
    try { ws.close(); } catch { /* ya cerrada */ }
    await this.load();
    const a = ws.deserializeAttachment() as Who | null;
    try { ws.serializeAttachment(null); } catch { /* */ }
    if (!a) return;
    const still = this.who().some((w) => w.a.uid === a.uid);
    if (still) return;
    if (this.kind() === 'plaza') this.all({ t: 'sale', uid: a.uid });
    if (this.kind() === 'duelo' && this.d && !this.d.done && this.d.players.includes(a.uid)) {
      this.all({ t: 'fuera', uid: a.uid });
      // si se va antes de terminar y el que queda ya acabó (o no queda nadie), se cierra el duelo
      const d = this.d; const here = new Set(this.who().map((w) => w.a.uid));
      if (d.players.every((u) => d.fin[u] !== undefined || !here.has(u))) await this.finish();
    }
  }
  async webSocketError(ws: WebSocket) { await this.webSocketClose(ws); }
}
