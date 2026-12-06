// Una mesa de casino online = un Durable Object (póker, parchís y bingo; las privadas llevan un id: poker-2-<id>). Es el árbitro: reparte, tira los dados de los bots, valida cada
// jugada y manda a cada jugador lo que puede ver (en el póker, solo sus cartas). Los asientos libres son bots.
// Conexión por WebSocket con hibernación: si nadie habla, la mesa duerme y no gasta.
import { DurableObject } from 'cloudflare:workers';
import type { Engine, SeatInfo } from '../src/casino/engine';
import { holdemEngine } from '../src/casino/holdem';
import { PARCHIS } from '../src/casino/parchis-engine';
import { CASINO_BOTS } from '../src/casino/casino-bots';
import { bingoEngine } from '../src/casino/bingo-engine';

type Who = { uid: string; nick: string; dna: unknown; at: number };
const POKER_STAKES = [20, 100, 400];
const BINGO_PRICES = [20, 50, 100];
const str = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[<>]/g, '').slice(0, n) : '');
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

export class Mesa extends DurableObject {
  name = '';
  s: any = null;
  loaded = false;

  engine(): Engine<any, any> | null {
    const [g, n] = this.name.split('-');
    if (g === 'poker') return holdemEngine(POKER_STAKES[Number(n) - 1] || 20);
    if (g === 'parchis') return PARCHIS;
    if (g === 'bingo') return bingoEngine(BINGO_PRICES[Number(n) - 1] || 20);
    return null;
  }

  async load() {
    if (this.loaded) return;
    this.s = (await this.ctx.storage.get('s')) ?? null;
    this.name = this.name || ((await this.ctx.storage.get('name')) as string) || '';
    this.loaded = true;
  }

  // jugadores conectados (uno por uid), por orden de llegada
  who(): Who[] {
    const seen = new Map<string, Who>();
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() as Who | null;
      if (a && a.uid && !seen.has(a.uid)) seen.set(a.uid, a);
    }
    return [...seen.values()].sort((x, y) => x.at - y.at);
  }

  plan(prev: SeatInfo[] | null): SeatInfo[] {
    const SEATS = (this.engine() as any)?.seatCount || 4;
    const hs = this.who().slice(0, SEATS);
    const out: SeatInfo[] = prev ? prev.slice() : [];
    const freeBot = () => CASINO_BOTS.find((b) => !out.some((s) => s.uid === b.uid)) || CASINO_BOTS[0];
    for (let i = 0; i < out.length; i++) if (!out[i].bot && !hs.some((h) => h.uid === out[i].uid)) out[i] = { ...freeBot(), bot: true };
    for (const h of hs) if (!out.some((s) => s.uid === h.uid)) {
      const info: SeatInfo = { uid: h.uid, nick: h.nick, dna: h.dna, bot: false };
      const i = out.findIndex((s) => s.bot);
      if (i >= 0) out[i] = info; else if (out.length < SEATS) out.push(info);
    }
    while (out.length < SEATS) out.push({ ...freeBot(), bot: true });
    return out;
  }

  send(ws: WebSocket, m: unknown) { try { ws.send(JSON.stringify(m)); } catch { /* cerrada */ } }

  broadcastState() {
    const E = this.engine(); if (!E || !this.s) return;
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() as Who | null; if (!a) continue;
      const seat = E.seats(this.s).findIndex((x) => x.uid === a.uid);
      this.send(ws, { t: 'state', s: E.view ? E.view(this.s, seat) : this.s });
    }
  }

  broadcastPeers() {
    const list = this.who().map((w) => ({ uid: w.uid, nick: w.nick, dna: w.dna }));
    for (const ws of this.ctx.getWebSockets()) this.send(ws, { t: 'peers', list });
  }

  // guarda, avisa a todos y programa el siguiente paso (bot, reloj o paso automático)
  async commit() {
    this.s = { ...this.s, v: (this.s.v || 0) + 1 };
    await this.ctx.storage.put('s', this.s);
    this.broadcastState();
    await this.schedule();
  }

  async schedule() {
    const E = this.engine(); const s = this.s;
    if (!E || !s || !this.who().length) { await this.ctx.storage.deleteAlarm(); return; }
    const au = E.auto?.(s);
    let wait: number | null = null;
    if (au) wait = au.wait;
    else {
      const turn = E.turn(s);
      if (turn !== null) { const seat = E.seats(s)[turn]; wait = seat?.bot ? (E.botWait ?? 900) + Math.random() * 500 : (E.timeout ?? 20000); }
    }
    if (wait === null) { await this.ctx.storage.deleteAlarm(); return; }
    await this.ctx.storage.put('due', s.v);
    await this.ctx.storage.setAlarm(Date.now() + wait);
  }

  async alarm() {
    await this.load();
    const E = this.engine(); const s = this.s;
    if (!E || !s || !this.who().length) return;
    if ((await this.ctx.storage.get('due')) !== s.v) return; // el estado cambió desde que se programó
    const au = E.auto?.(s);
    if (au) { this.s = au.next; await this.commit(); return; }
    const turn = E.turn(s); if (turn === null) return;
    const ns = E.act(s, turn, E.bot(s, turn));
    if (ns !== s) { this.s = ns; await this.commit(); }
  }

  async reseat() {
    const E = this.engine(); if (!E || !this.s) return;
    const cur = E.seats(this.s); const plan = this.plan(cur);
    if (plan.some((p, i) => p.uid !== cur[i]?.uid)) { this.s = E.withSeats(this.s, plan); await this.commit(); }
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const name = url.pathname.split('/')[3] || '';
    if (!this.name && name) { this.name = name; await this.ctx.storage.put('name', name); }
    await this.load();
    if (url.pathname.endsWith('/info')) {
      return new Response(JSON.stringify({ mesa: this.name, jugadores: this.who().length }), { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
    }
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Se espera WebSocket', { status: 426 });
    const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    await this.load();
    const E = this.engine(); if (!E) return;
    if (typeof raw !== 'string' || raw.length > 8000) return;
    let d: any; try { d = JSON.parse(raw); } catch { return; }
    if (!d || typeof d !== 'object') return;

    if (d.t === 'hello') {
      const uid = str(d.uid, 80); if (!uid) return;
      ws.serializeAttachment({ uid, nick: str(d.nick, 18) || 'Jugador', dna: cleanDna(d.dna), at: Date.now() } as Who);
      this.broadcastPeers();
      if (this.s) { await this.reseat(); const seat = E.seats(this.s).findIndex((x) => x.uid === uid); this.send(ws, { t: 'state', s: E.view ? E.view(this.s, seat) : this.s }); await this.schedule(); }
      return;
    }
    const me = ws.deserializeAttachment() as Who | null; if (!me) return;

    if (d.t === 'start') {
      if (!this.s || E.turn(this.s) === null && !E.auto?.(this.s)) {
        this.s = E.create(this.plan(this.s ? E.seats(this.s) : null), this.s, (Math.random() * 2 ** 31) >>> 0);
        await this.commit();
      }
      return;
    }
    if (d.t === 'act') {
      if (!this.s) return;
      const seat = E.seats(this.s).findIndex((x) => x.uid === me.uid && !x.bot); if (seat < 0) return;
      const ns = E.act(this.s, seat, d.a);
      if (ns !== this.s) { this.s = ns; await this.commit(); }
      return;
    }
    if (d.t === 'chat') {
      const t = ['frase', 'emote', 'sticker'].includes(d.t2) ? d.t2 : 'frase';
      const m = { id: str(d.id, 40) || Math.random().toString(36).slice(2, 10), uid: me.uid, nick: me.nick, t, v: str(d.v, 60), at: Date.now() };
      for (const o of this.ctx.getWebSockets()) this.send(o, { t: 'chat', m });
    }
  }

  async webSocketClose(ws: WebSocket) {
    try { ws.close(); } catch { /* ya cerrada */ }
    await this.load();
    // al cerrarse, este socket ya no cuenta como jugador
    try { ws.serializeAttachment(null); } catch { /* */ }
    this.broadcastPeers();
    await this.reseat();
    await this.schedule();
  }

  async webSocketError(ws: WebSocket) { await this.webSocketClose(ws); }
}
