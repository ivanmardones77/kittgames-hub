// Motor del bingo de 90 bolas (puro, sin React): lo usan la sala del navegador y el servidor de Cloudflare.
// Partida: 15 s para comprar cartones (1 a 4) → se canta una bola cada 1,7 s → línea (25 % del bote) y bingo (65 %).
// Los bots compran 1-3 cartones. Quien entra a mitad de partida mira y juega la siguiente.
import type { Engine, SeatInfo } from './engine';
import { mulberry32, shuffle, hashStr } from '../lib/rng';

export type CardT = (number | null)[][];
export interface BState {
  v: number; seats: SeatInfo[]; game: number; seed: number; price: number;
  phase: 'buy' | 'play' | 'done'; until: number;
  cards: Record<string, CardT[]>; balls: number[]; called: number[]; lineW: string[]; bingoW: string[];
}
export type BAct = { k: 'cards'; n: number };
export const BUY_MS = 15000, BALL_MS = 1700, DONE_MS = 9000, MAX_CARDS = 4;
export const LINE_SHARE = 0.25, BINGO_SHARE = 0.65;

export function makeCard(r: () => number): CardT {
  const rows: number[][] = [];
  for (let t = 0; t < 50; t++) {
    rows.length = 0;
    for (let i = 0; i < 3; i++) rows.push(shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 5).sort((a, b) => a - b));
    if (new Set(rows.flat()).size === 9) break;
  }
  const card: CardT = [Array(9).fill(null), Array(9).fill(null), Array(9).fill(null)];
  for (let c = 0; c < 9; c++) {
    const rr = [0, 1, 2].filter((i) => rows[i].includes(c)); const lo = c === 0 ? 1 : c * 10, hi = c === 8 ? 90 : c * 10 + 9;
    const nums = shuffle(r, Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, rr.length).sort((a, b) => a - b);
    rr.forEach((ri, k) => (card[ri][c] = nums[k]));
  }
  return card;
}
export const lineDone = (c: CardT, called: Set<number>) => c.some((row) => row.every((n) => n === null || called.has(n)));
export const bingoDone = (c: CardT, called: Set<number>) => c.every((row) => row.every((n) => n === null || called.has(n)));
export const cardsFor = (seed: number, uid: string, n: number) => { const r = mulberry32((seed ^ hashStr(uid)) >>> 0); return Array.from({ length: n }, () => makeCard(r)); };
export const potOf = (s: BState) => Object.values(s.cards).reduce((a, c) => a + c.length, 0) * s.price;
// lo que gana un jugador en esta partida (línea + bingo, repartidos si hay empate)
export function prizeOf(s: BState, uid: string) {
  const pot = potOf(s); let p = 0;
  if (s.lineW.includes(uid)) p += Math.floor((pot * LINE_SHARE) / s.lineW.length);
  if (s.bingoW.includes(uid)) p += Math.floor((pot * BINGO_SHARE) / s.bingoW.length);
  return p;
}

export function bingoEngine(price: number): Engine<BState, BAct> & { seatCount: number } {
  const E: Engine<BState, BAct> & { seatCount: number } = {
    seatCount: 8,
    timeout: 60000,
    create(seats, prev, seed) {
      const r = mulberry32(seed);
      const cards: Record<string, CardT[]> = {};
      for (const st of seats) if (st.bot) cards[st.uid] = cardsFor(seed, st.uid, 1 + Math.floor(r() * 3));
      return { v: prev?.v || 0, seats, game: (prev?.game || 0) + 1, seed, price, phase: 'buy', until: Date.now() + BUY_MS, cards, balls: shuffle(r, Array.from({ length: 90 }, (_, i) => i + 1)), called: [], lineW: [], bingoW: [] };
    },
    turn: () => null,
    act(s, seat, a) {
      const st = s.seats[seat]; if (!st || st.bot || s.phase !== 'buy' || !a || a.k !== 'cards') return s;
      const n = Math.max(1, Math.min(MAX_CARDS, Math.floor(Number(a.n) || 0))); if (s.cards[st.uid]) return s;
      return { ...s, cards: { ...s.cards, [st.uid]: cardsFor(s.seed + s.game, st.uid, n) } };
    },
    bot: () => ({ k: 'cards', n: 1 }),
    auto(s) {
      const now = Date.now();
      if (s.phase === 'buy') return { wait: Math.max(0, s.until - now), next: { ...s, phase: 'play', until: 0 } };
      if (s.phase === 'done') return { wait: Math.max(0, s.until - now), next: E.create(s.seats, s, (Math.imul(s.seed, 1103515245) + 12345 + s.game) >>> 0) };
      // play: siguiente bola
      if (s.called.length >= 90 || !s.balls.length) return { wait: DONE_MS, next: { ...s, phase: 'done', until: now + DONE_MS } };
      const called = [...s.called, s.balls[s.called.length]]; const cs = new Set(called);
      let lineW = s.lineW; const entries = Object.entries(s.cards);
      if (!lineW.length) lineW = entries.filter(([, cs2]) => cs2.some((c) => lineDone(c, cs))).map(([u]) => u);
      const bingoW = entries.filter(([, cs2]) => cs2.some((c) => bingoDone(c, cs))).map(([u]) => u);
      const done = bingoW.length > 0;
      return { wait: BALL_MS, next: { ...s, called, lineW, bingoW, phase: done ? 'done' : 'play', until: done ? now + DONE_MS : 0 } };
    },
    seats: (s) => s.seats,
    withSeats: (s, seats) => ({ ...s, seats }),
    // los demás no ven el orden de las bolas que faltan
    view: (s) => ({ ...s, balls: [] }),
  };
  return E;
}
