// Duelo en directo: dos jugadores juegan a la vez la misma partida (misma semilla) y cada uno ve los puntos y el
// fantasma del otro en vivo. Entrada de 50 monedas; el ganador se lleva 100 y en empate se devuelven.
//   · Duelo rápido: busca rival en la cola del servidor. Si en 20 s no aparece nadie, juegas contra un bot.
//   · Retar a un amigo: le llega un mensaje y un aviso al móvil; tiene 2 minutos para entrar.
// Sin servidor (artefacto o modo local) solo hay duelo contra bots.
import { useSyncExternalStore } from 'react';
import { serverBase } from './server';
import { getState, toast, duelPay, duelSettle, DUEL_ENTRY, refreshInbox } from './store';
import { GAME } from './games';
import { hashStr } from './rng';

export const DUEL_GAMES = ['kitt-run', 'turbo-kitt', 'torre-kitt', 'pixel-salto', 'bloques-kitt', 'orbita-kitt', 'kitt-surf', 'kitt-beat', 'mini-golf-kitt', 'serpiente-kitt', 'kitt-gancho'];
export const DUEL_SEARCH_MS = 20000;
export const INVITE_MS = 120000;
export interface DuelRival { uid: string; nick: string; dna: any; level: number; bot?: boolean }
export type DuelPhase = 'idle' | 'buscando' | 'esperando' | 'listo' | 'jugando' | 'fin';
export interface DuelState {
  phase: DuelPhase; mode: 'rapido' | 'amigo' | 'invitado' | 'bot'; game: string; room: string | null;
  rival?: DuelRival; seed?: number; startAt?: number; limit: number; until?: number;
  rivalLive: { s: number; ms: number }; rivalFin?: number; myFin?: number; off?: boolean;
  res?: { outcome: 'win' | 'lose' | 'tie'; mine: number; theirs: number; prize: number };
  bot?: { target: number; dur: number };
  sheet?: { friend?: DuelRival } | null;
}
const IDLE: DuelState = { phase: 'idle', mode: 'rapido', game: DUEL_GAMES[0], room: null, limit: 75000, rivalLive: { s: 0, ms: 0 } };
let st: DuelState = IDLE;
const ls = new Set<() => void>();
const set = (p: Partial<DuelState>) => { st = { ...st, ...p }; ls.forEach((l) => l()); };
export const duelState = () => st;
export function useDuel(): DuelState { return useSyncExternalStore((l) => { ls.add(l); return () => { ls.delete(l); }; }, () => st); }
const frameLs = new Set<(f: number[][], done: boolean) => void>();
export function onRivalFrames(cb: (f: number[][], done: boolean) => void) { frameLs.add(cb); return () => { frameLs.delete(cb); }; }

let ws: WebSocket | null = null; let timer: any = null;
const wsBase = () => { const b = serverBase(); return b ? b.replace(/^http/, 'ws') + '/ws/sala/' : null; };
const myInfo = () => { const s = getState(); const me = s.me!; return { uid: s.backend?.uid || me.uid, nick: me.nick, dna: me.dna, level: me.level }; };
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(10))).map((b) => (b % 36).toString(36)).join('');
function closeWs() { const w = ws; ws = null; try { w?.close(); } catch { /* */ } }
const send = (m: unknown) => { try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); } catch { /* */ } };

export const canDuelOnline = () => !!wsBase();
function checkCoins() { if ((getState().wallet?.coins || 0) < DUEL_ENTRY) { toast(`Necesitas ${DUEL_ENTRY} monedas para entrar al duelo`, 'warn'); return false; } return true; }

export function cancelDuel() { clearTimeout(timer); closeWs(); set({ ...IDLE, sheet: null }); }
export function openDuelSheet(friend?: DuelRival) { set({ sheet: { friend } }); }
export function closeDuelSheet() { set({ sheet: null }); }

// Duelo rápido
export function quickDuel(game: string) {
  if (!checkCoins()) return;
  cancelDuel();
  set({ ...IDLE, phase: 'buscando', mode: 'rapido', game, until: Date.now() + DUEL_SEARCH_MS });
  const base = wsBase();
  timer = setTimeout(() => { if (st.phase === 'buscando') { closeWs(); startBot(game); } }, base ? DUEL_SEARCH_MS : 2500);
  if (!base) return;
  try { ws = new WebSocket(base + 'cola'); } catch { return; }
  const mine = ws;
  ws.onopen = () => send({ t: 'hola', ...myInfo(), game });
  ws.onmessage = (e) => {
    if (ws !== mine) return;
    let m: any; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'match' && typeof m.room === 'string') { clearTimeout(timer); closeWs(); joinRoom(m.room, DUEL_GAMES.includes(m.game) ? m.game : game, 'rapido'); }
  };
}

// Retar a un amigo: crea la sala, le avisa y espera
export async function inviteFriend(to: DuelRival, game: string) {
  if (!checkCoins()) return;
  const b = serverBase(); if (!b) { toast('Los duelos con amigos necesitan conexión con el servidor', 'warn'); return; }
  cancelDuel();
  const room = rid();
  set({ ...IDLE, phase: 'esperando', mode: 'amigo', game, room, rival: to, until: Date.now() + INVITE_MS });
  joinRoom(room, game, 'amigo', true);
  try {
    const r = await fetch(b + '/api/social/duel', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: myInfo().uid, key: localStorage.getItem('kgh.key') || '', to: to.uid, room, game }) });
    if (!r.ok) { toast('No se ha podido enviar el reto. Vuelve a intentarlo', 'warn'); cancelDuel(); return; }
  } catch { toast('No se ha podido enviar el reto', 'warn'); cancelDuel(); return; }
  timer = setTimeout(() => { if (st.phase === 'esperando') { toast(`${to.nick} no ha entrado al duelo`, 'warn'); cancelDuel(); } }, INVITE_MS);
}

// Aceptar una invitación
export function acceptInvite(room: string, game: string, from?: DuelRival) {
  if (!checkCoins()) return;
  try { localStorage.setItem('kgh.duel.' + room, '1'); } catch { /* */ }
  cancelDuel();
  set({ ...IDLE, phase: 'esperando', mode: 'invitado', game, room, rival: from, until: Date.now() + 15000 });
  joinRoom(room, game, 'invitado');
  timer = setTimeout(() => { if (st.phase === 'esperando') { toast('El duelo ya no está disponible', 'warn'); cancelDuel(); } }, 15000);
}
export const inviteSeen = (room: string) => { try { return localStorage.getItem('kgh.duel.' + room) === '1'; } catch { return false; } };
export const dismissInvite = (room: string) => { try { localStorage.setItem('kgh.duel.' + room, '1'); } catch { /* */ } refreshInbox(); };

function joinRoom(room: string, game: string, mode: DuelState['mode'], keep = false) {
  const base = wsBase(); if (!base) return;
  if (!keep) set({ room, game, mode });
  try { ws = new WebSocket(base + 'd-' + room); } catch { return; }
  const mine = ws; let retries = 0;
  ws.onopen = () => send({ t: 'hola', ...myInfo(), game });
  ws.onmessage = (e) => {
    if (ws !== mine) return;
    let m: any; try { m = JSON.parse(e.data); } catch { return; }
    const me = myInfo().uid;
    if (m.t === 'ocupada') { toast('Ese duelo ya ha empezado sin ti', 'warn'); cancelDuel(); return; }
    if (m.t === 'start') {
      const other = (m.players || []).find((p: any) => p && p.uid !== me);
      const startAt = Date.now() + (Number(m.at) - Number(m.now));
      if (st.phase === 'esperando' || st.phase === 'buscando') {
        clearTimeout(timer);
        if (!duelPay()) { toast(`Necesitas ${DUEL_ENTRY} monedas para el duelo`, 'warn'); cancelDuel(); return; }
        set({ phase: 'listo', seed: Number(m.seed) >>> 0, startAt, limit: Number(m.limit) || 75000, game: DUEL_GAMES.includes(m.game) ? m.game : game, rival: other ? { uid: String(other.uid), nick: String(other.nick || 'Rival').slice(0, 18), dna: other.dna, level: Number(other.level) || 1 } : st.rival });
      }
      return;
    }
    if (m.t === 'sc' && m.uid !== me) {
      set({ rivalLive: { s: Number(m.s) || 0, ms: Number(m.ms) || 0 }, off: false });
      if (Array.isArray(m.f) && m.f.length) frameLs.forEach((cb) => cb(m.f, false));
      return;
    }
    if (m.t === 'fin' && m.uid !== me) { set({ rivalFin: Number(m.s) || 0 }); frameLs.forEach((cb) => cb([], true)); return; }
    if (m.t === 'fuera' && m.uid !== me) { set({ off: true }); return; }
    if (m.t === 'res' && m.fin) {
      const mine = Number(m.fin[me]) || 0; const ou = Object.keys(m.fin).find((u) => u !== me); const theirs = ou ? Number(m.fin[ou]) || 0 : 0;
      settle(mine, theirs);
    }
  };
  ws.onclose = () => {
    if (ws !== mine) return;
    // se cortó: reintenta mientras el duelo siga vivo
    if (st.phase !== 'idle' && st.phase !== 'fin' && retries < 4) { retries++; setTimeout(() => { if (ws === mine) joinRoom(room, st.game, st.mode, true); }, 800 * retries); }
  };
}

function settle(mine: number, theirs: number) {
  if (st.res) return;
  const outcome = mine > theirs ? 'win' : mine < theirs ? 'lose' : 'tie';
  const prize = duelSettle(outcome, st.game, mine - theirs);
  set({ phase: 'fin', res: { outcome, mine, theirs, prize }, rivalFin: theirs });
  closeWs();
}

// Contra un bot (cuando nadie más busca rival o sin servidor). Su marca sale de su nivel y de la tuya.
function startBot(game: string) {
  const s = getState(); const me = s.me!; const g = GAME[game];
  const bots = [...s.bots].sort((a, b) => Math.abs(a.level - me.level) - Math.abs(b.level - me.level));
  const b = bots[Math.floor(Math.random() * Math.min(6, bots.length))];
  if (!b) { cancelDuel(); return; }
  if (!duelPay()) { toast(`Necesitas ${DUEL_ENTRY} monedas para el duelo`, 'warn'); cancelDuel(); return; }
  // sin récord propio, una marca asequible (un tercio del par del juego)
  const mineBest = me.best[game]?.s || Math.max(5, Math.round((g.par || 1000) * 0.3));
  const h = hashStr(b.uid + Date.now()); const k = 0.7 + ((h % 1000) / 1000) * 0.6;
  const target = Math.max(10, Math.round(Math.min(mineBest * k, (b.best[game]?.s || mineBest) * 1.15)));
  const dur = Math.max(15, Math.min(70, target / Math.max(0.05, (g.maxRate || 100) * 0.15)));
  set({ phase: 'listo', mode: 'bot', game, room: null, seed: (Math.random() * 2 ** 31) >>> 0, startAt: Date.now() + 3200, limit: 75000, rival: { uid: b.uid, nick: b.nick, dna: b.dna, level: b.level, bot: true }, bot: { target, dur } });
}
// Puntuación simulada del bot en un momento de la partida
export function botScoreAt(tSec: number): number {
  const b = st.bot; if (!b) return 0;
  const k = Math.min(1, tSec / b.dur); const wob = 1 + Math.sin(tSec * 1.3) * 0.04;
  return Math.round(Math.min(b.target, b.target * Math.pow(k, 1.08) * wob));
}

// Durante la partida
export function duelPlaying() { if (st.phase === 'listo') set({ phase: 'jugando' }); }
export function duelScore(s: number, ms: number, f: number[][]) { send({ t: 'sc', s, ms, f: f.slice(-20) }); }
export function duelEnd(score: number) {
  set({ myFin: score });
  if (st.mode === 'bot') { settle(score, st.bot!.target); return; }
  send({ t: 'fin', s: score });
  // si el servidor no contesta (se cortó), decide con lo último que sabemos del rival
  setTimeout(() => { if (!st.res && st.phase !== 'idle') settle(score, st.rivalFin ?? st.rivalLive.s); }, st.limit + 20000);
}
export function duelLeave() { if (st.phase === 'fin' || st.phase === 'idle') cancelDuel(); }
export const duelPrize = DUEL_ENTRY * 2;
