// Mesas de casino online. Modelo «anfitrión»: el jugador real con el uid más bajo de la mesa lleva la partida
// (reparte, decide por los bots y aplica las jugadas) y envía el estado completo a los demás. Si se va, toma el
// relevo el siguiente con el último estado recibido. Sin conexión (modo local) todo corre en tu navegador con bots.
import { useEffect, useMemo, useRef, useState } from 'react';
import { getState, useStore } from '../lib/store';
import { DNA, sanitizeDNA } from '../lib/avatar/dna';

export interface SeatInfo { uid: string; nick: string; dna: DNA; bot: boolean }
export interface TableChat { id: string; uid: string; nick: string; t: 'frase' | 'emote' | 'sticker'; v: string; at: number }
export interface Peer { uid: string; nick: string; dna: DNA }

export interface Engine<S, A> {
  /** estado nuevo (mano o partida) con estos asientos */
  create(seats: SeatInfo[], prev: S | null, seed: number): S;
  /** asiento que tiene que jugar ahora, o null */
  turn(s: S): number | null;
  /** aplica una jugada válida; si no es válida devuelve el mismo estado */
  act(s: S, seat: number, a: A): S;
  /** jugada del bot (o del reloj, si un humano no responde) */
  bot(s: S, seat: number): A;
  /** pasos automáticos (repartir la siguiente calle, sacar bola...) y cuánto esperar */
  auto?(s: S): { wait: number; next: S } | null;
  /** cuánto se espera a un humano antes de jugar por él */
  timeout?: number;
  /** cuánto «piensa» un bot */
  botWait?: number;
  seats(s: S): SeatInfo[];
  withSeats(s: S, seats: SeatInfo[]): S;
}

const str = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[<>]/g, '').slice(0, n) : '');

export function useTable<S extends { v: number }, A>(game: string, tableNo: number, engine: Engine<S, A>, opts: { bots: SeatInfo[]; seatCount: number; enabled: boolean }) {
  const me = useStore((s) => s.me)!;
  const backend = useStore((s) => s.backend);
  const [sub, setSub] = useState<any>(null);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [state, setLocal] = useState<S | null>(null);
  const [chat, setChat] = useState<TableChat[]>([]);
  const ref = useRef<S | null>(null); ref.current = state;
  const myUid = backend?.uid || me.uid;
  const roomName = `kgh:${game}:${tableNo}`;

  // entra en la sala de la mesa
  useEffect(() => {
    if (!opts.enabled) return;
    const room = backend?.room; if (!room?.join) { setSub(null); return; }
    let r: any = null; let alive = true;
    (async () => {
      try {
        r = await room.join!(roomName); if (!alive) { r?.leave?.(); return; }
        setSub(r);
        r.presence({ uid: myUid, nick: me.nick, dna: me.dna });
        r.onPeers((ps: any[]) => setPeers(ps.filter((p) => p && p.uid).map((p) => ({ uid: str(p.uid, 80), nick: str(p.nick, 18) || 'Jugador', dna: sanitizeDNA(p.dna) }))));
        r.on('table', (d: any) => { if (d && d.s && typeof d.s.v === 'number' && (!ref.current || d.s.v >= ref.current.v)) setLocal(d.s); });
        r.on('act', (d: any) => { hostActs.current?.(d); });
        r.on('tchat', (d: any) => { if (!d) return; const m: TableChat = { id: str(d.id, 40), uid: str(d.uid, 80), nick: str(d.nick, 18), t: (['frase', 'emote', 'sticker'].includes(d.t) ? d.t : 'frase'), v: str(d.v, 60), at: Date.now() }; setChat((c) => [...c.slice(-30), m]); });
        r.on('hello', () => { if (isHostRef.current && ref.current) r.emit('table', { s: ref.current }); });
        r.emit('hello', { uid: myUid });
      } catch { setSub(null); }
    })();
    return () => { alive = false; try { r?.leave?.(); } catch { /* */ } };
  }, [opts.enabled, roomName, backend?.room]);

  const humans: Peer[] = useMemo(() => {
    const list = [{ uid: myUid, nick: me.nick, dna: me.dna }, ...peers.filter((p) => p.uid !== myUid)];
    return list.sort((a, b) => (a.uid < b.uid ? -1 : 1));
  }, [peers, myUid, me.nick]);
  const isHost = !sub || humans[0]?.uid === myUid;
  const isHostRef = useRef(isHost); isHostRef.current = isHost;

  const publish = (s: S) => { const n = { ...s, v: (ref.current?.v || 0) + 1 }; ref.current = n; setLocal(n); try { sub?.emit('table', { s: n }); } catch { /* */ } };

  // asientos: humanos presentes primero, el resto bots
  const seatPlan = (prev: SeatInfo[] | null): SeatInfo[] => {
    const hs = humans.slice(0, opts.seatCount);
    const out: SeatInfo[] = prev ? prev.slice() : [];
    // quita humanos que se han ido
    for (let i = 0; i < out.length; i++) if (!out[i].bot && !hs.some((h) => h.uid === out[i].uid)) out[i] = opts.bots[i % opts.bots.length] && { ...opts.bots[i % opts.bots.length], bot: true };
    // sienta a los que faltan en el lugar de un bot
    for (const h of hs) if (!out.some((s) => s.uid === h.uid)) { const i = out.findIndex((s) => s.bot); const info = { uid: h.uid, nick: h.nick, dna: h.dna, bot: false }; if (i >= 0) out[i] = info; else if (out.length < opts.seatCount) out.push(info); }
    while (out.length < opts.seatCount) { const b = opts.bots[out.length % opts.bots.length]; out.push({ ...b, bot: true }); }
    return out;
  };

  const start = (seed: number) => { if (!isHost) { try { sub?.emit('act', { uid: myUid, start: true }); } catch { /* */ } return; } publish(engine.create(seatPlan(ref.current ? engine.seats(ref.current) : null), ref.current, seed)); };

  // el anfitrión recibe jugadas
  const hostActs = useRef<((d: any) => void) | null>(null);
  hostActs.current = (d: any) => {
    if (!isHostRef.current || !d) return;
    const s = ref.current;
    if (d.start) { if (!s || engine.turn(s) === null) start(Date.now() & 0xffffff); return; }
    if (!s) return;
    const seat = engine.seats(s).findIndex((x) => x.uid === d.uid && !x.bot); if (seat < 0) return;
    const ns = engine.act(s, seat, d.a); if (ns !== s) publish(ns);
  };
  const act = (a: A) => { if (isHost) hostActs.current?.({ uid: myUid, a }); else try { sub?.emit('act', { uid: myUid, a }); } catch { /* */ } };

  // el anfitrión sienta a los que llegan (si la mesa lo permite entre manos, lo decide el motor en create)
  useEffect(() => {
    if (!isHost || !state) return;
    const cur = engine.seats(state); const plan = seatPlan(cur);
    if (plan.some((p, i) => p.uid !== cur[i]?.uid)) publish(engine.withSeats(state, plan));
  }, [isHost, humans.map((h) => h.uid).join()]);

  // bots, relojes y pasos automáticos (solo el anfitrión)
  useEffect(() => {
    if (!isHost || !state) return;
    const au = engine.auto?.(state);
    if (au) { const t = setTimeout(() => { if (ref.current === state) publish(au.next); }, au.wait); return () => clearTimeout(t); }
    const turn = engine.turn(state); if (turn === null) return;
    const seat = engine.seats(state)[turn];
    if (!seat) return;
    const wait = seat.bot ? (engine.botWait ?? 900) + Math.random() * 500 : (seat.uid === myUid ? null : engine.timeout ?? 20000);
    if (wait === null) return;
    const t = setTimeout(() => { if (ref.current !== state) return; publish(engine.act(state, turn, engine.bot(state, turn))); }, wait);
    return () => clearTimeout(t);
  }, [state, isHost]);

  const say = (t: TableChat['t'], v: string) => {
    const m: TableChat = { id: Math.random().toString(36).slice(2, 10), uid: myUid, nick: me.nick, t, v, at: Date.now() };
    setChat((c) => [...c.slice(-30), m]);
    try { sub?.emit('tchat', m); } catch { /* */ }
  };
  // bots que hablan de vez en cuando
  const botSay = (seat: SeatInfo, t: TableChat['t'], v: string) => { const m: TableChat = { id: Math.random().toString(36).slice(2, 10), uid: seat.uid, nick: seat.nick, t, v, at: Date.now() }; setChat((c) => [...c.slice(-30), m]); if (isHost) try { sub?.emit('tchat', m); } catch { /* */ } };

  const mySeat = state ? engine.seats(state).findIndex((s) => s.uid === myUid) : -1;
  return { state, isHost, online: !!sub, humans, mySeat, myUid, start, act, chat, say, botSay };
}

export const botSeats = (n: number): SeatInfo[] => getState().bots.slice(0, Math.max(n, 6)).map((b) => ({ uid: b.uid, nick: b.nick, dna: b.dna, bot: true }));
