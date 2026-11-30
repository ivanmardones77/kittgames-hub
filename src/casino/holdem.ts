// Texas Hold'em de límite fijo para 4 asientos. Motor puro: lo ejecuta el anfitrión de la mesa.
import { mulberry32, shuffle } from '../lib/rng';
import type { Engine, SeatInfo } from './engine';

export type Card = { r: number; s: number }; // r 0..12 (2..A), s 0..3
export type HAct = { k: 'fold' | 'check' | 'call' | 'raise' };
export interface HState {
  v: number; hand: number; seed: number; stake: number;
  seats: SeatInfo[]; stacks: number[];
  dealer: number; deck: Card[]; hole: Card[][]; board: Card[]; street: number; // 0 preflop, 1 flop, 2 turn, 3 river
  bets: number[]; put: number[]; folded: boolean[]; acted: boolean[]; raises: number;
  toAct: number | null; phase: 'play' | 'deal' | 'show';
  result?: { winners: { seat: number; amount: number; hand: string }[]; deltas: Record<string, number> };
  log: string[]; last: (string | null)[];
}
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUITS = ['♠', '♥', '♦', '♣'];
const NAMES = ['Carta alta', 'Pareja', 'Dobles parejas', 'Trío', 'Escalera', 'Color', 'Full', 'Póker', 'Escalera de color'];
const START = 40; // fichas iniciales en ciegas grandes

// --- valor de una mano de 5 y la mejor de 7 ---
function score5(h: Card[]): number {
  const rs = h.map((c) => c.r).sort((a, b) => b - a);
  const flush = h.every((c) => c.s === h[0].s);
  const cnt = new Map<number, number>(); rs.forEach((r) => cnt.set(r, (cnt.get(r) || 0) + 1));
  const groups = [...cnt.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const uniq = cnt.size === 5;
  let top = rs[0]; let straight = uniq && rs[0] - rs[4] === 4;
  if (uniq && rs.join() === '12,3,2,1,0') { straight = true; top = 3; }
  const cat = straight && flush ? 8 : groups[0][1] === 4 ? 7 : groups[0][1] === 3 && groups[1][1] === 2 ? 6 : flush ? 5 : straight ? 4 : groups[0][1] === 3 ? 3 : groups[0][1] === 2 && groups[1][1] === 2 ? 2 : groups[0][1] === 2 ? 1 : 0;
  const kick = straight ? [top] : groups.map((g) => g[0]);
  return kick.reduce((acc, k, i) => acc + k * Math.pow(13, 4 - i), cat * Math.pow(13, 5));
}
export function best7(cards: Card[]): { score: number; name: string } {
  let best = -1;
  for (let a = 0; a < cards.length; a++) for (let b = a + 1; b < cards.length; b++) {
    const five = cards.filter((_, i) => i !== a && i !== b); if (five.length !== 5) continue;
    best = Math.max(best, score5(five));
  }
  if (cards.length === 5) best = score5(cards);
  return { score: best, name: NAMES[Math.floor(best / Math.pow(13, 5))] || '' };
}

const nextIdx = (s: HState, from: number, ok: (i: number) => boolean) => { for (let k = 1; k <= 4; k++) { const i = (from + k) % 4; if (ok(i)) return i; } return null; };
const live = (s: HState) => s.seats.map((_, i) => i).filter((i) => !s.folded[i]);
const canAct = (s: HState, i: number) => !s.folded[i] && s.stacks[i] > 0;
export const betSize = (s: HState) => (s.street >= 2 ? 2 : 1) * s.stake;
export const toCall = (s: HState, i: number) => Math.max(0, Math.max(...s.bets) - s.bets[i]);

function pay(s: HState, i: number, amt: number) { const a = Math.min(amt, s.stacks[i]); s.stacks[i] -= a; s.bets[i] += a; s.put[i] += a; return a; }

function create(seats: SeatInfo[], prev: HState | null, seed: number, stake = 20): HState {
  const r = mulberry32(seed);
  const deck = shuffle(r, Array.from({ length: 52 }, (_, i) => ({ r: i % 13, s: Math.floor(i / 13) })));
  const st = prev?.stake || stake;
  const stacks = seats.map((x, i) => (prev && prev.seats[i]?.uid === x.uid && prev.stacks[i] >= st ? prev.stacks[i] : START * st));
  const dealer = prev ? (prev.dealer + 1) % 4 : Math.floor(r() * 4);
  const s: HState = { v: prev?.v || 0, hand: (prev?.hand || 0) + 1, seed, stake: st, seats, stacks, dealer, deck, hole: [[], [], [], []], board: [], street: 0,
    bets: [0, 0, 0, 0], put: [0, 0, 0, 0], folded: [false, false, false, false], acted: [false, false, false, false], raises: 1, toAct: null, phase: 'play', log: [], last: [null, null, null, null] };
  for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) s.hole[(dealer + 1 + i) % 4].push(s.deck.pop()!);
  const sb = (dealer + 1) % 4, bb = (dealer + 2) % 4;
  pay(s, sb, st / 2); pay(s, bb, st); s.last[sb] = 'Ciega ' + st / 2; s.last[bb] = 'Ciega ' + st;
  s.toAct = (dealer + 3) % 4;
  s.log.push(`Mano ${s.hand}: reparte ${seats[dealer].nick}`);
  return s;
}

function advance(s: HState): HState {
  const lv = live(s);
  if (lv.length === 1) return settle(s);
  const max = Math.max(...s.bets);
  const pending = nextIdx(s, s.toAct ?? s.dealer, (i) => canAct(s, i) && (!s.acted[i] || s.bets[i] < max));
  if (pending !== null) return { ...s, toAct: pending };
  // fin de la calle
  if (s.street === 3 || lv.filter((i) => s.stacks[i] > 0).length <= 1) return { ...s, toAct: null, phase: 'deal' };
  return { ...s, toAct: null, phase: 'deal' };
}
function dealNext(s0: HState): HState {
  const s: HState = { ...s0, deck: s0.deck.slice(), board: s0.board.slice(), bets: [0, 0, 0, 0], acted: [false, false, false, false], raises: 0, last: [null, null, null, null] };
  if (s.street === 3) return settle(s);
  s.street++;
  const n = s.street === 1 ? 3 : 1; for (let k = 0; k < n; k++) s.board.push(s.deck.pop()!);
  s.phase = 'play';
  const first = nextIdx(s, s.dealer, (i) => canAct(s, i));
  const actors = live(s).filter((i) => s.stacks[i] > 0);
  if (first === null || actors.length <= 1) return { ...s, toAct: null, phase: 'deal' };
  return { ...s, toAct: first };
}
function settle(s0: HState): HState {
  const s: HState = { ...s0, phase: 'show', toAct: null };
  // reparte con botes secundarios
  const pay = [0, 0, 0, 0];
  const levels = [...new Set(s.put.filter((p) => p > 0))].sort((a, b) => a - b);
  let prev = 0; const winners: { seat: number; amount: number; hand: string }[] = [];
  const lv = live(s);
  const sc = s.hole.map((h, i) => (lv.includes(i) ? best7([...h, ...s.board]) : { score: -1, name: '' }));
  for (const lvl of levels) {
    const contrib = s.put.map((p) => Math.max(0, Math.min(p, lvl) - prev)); const pot = contrib.reduce((a, b) => a + b, 0); prev = lvl;
    const elig = lv.filter((i) => s.put[i] >= lvl); if (!elig.length || !pot) continue;
    const top = Math.max(...elig.map((i) => sc[i].score)); const ws = elig.filter((i) => sc[i].score === top);
    ws.forEach((i, k) => { pay[i] += Math.floor(pot / ws.length) + (k === 0 ? pot % ws.length : 0); });
  }
  const stacks = s.stacks.map((v, i) => v + pay[i]);
  pay.forEach((a, i) => { if (a > 0) winners.push({ seat: i, amount: a, hand: lv.length > 1 ? sc[i].name : 'Todos se retiran' }); });
  const deltas: Record<string, number> = {};
  s.seats.forEach((x, i) => { if (!x.bot) deltas[x.uid] = pay[i] - s.put[i]; });
  return { ...s, stacks, result: { winners, deltas }, log: [...s.log, ...winners.map((w) => `${s.seats[w.seat].nick} gana ${w.amount}${w.hand ? ' con ' + w.hand.toLowerCase() : ''}`)] };
}

function act(s0: HState, seat: number, a: HAct): HState {
  if (s0.phase !== 'play' || s0.toAct !== seat || !a) return s0;
  const s: HState = { ...s0, stacks: s0.stacks.slice(), bets: s0.bets.slice(), put: s0.put.slice(), folded: s0.folded.slice(), acted: s0.acted.slice(), last: s0.last.slice() };
  const need = toCall(s, seat);
  if (a.k === 'fold') { if (need === 0) { s.last[seat] = 'Pasa'; } else { s.folded[seat] = true; s.last[seat] = 'Se retira'; } }
  else if (a.k === 'check' || (a.k === 'call' && need === 0)) { if (need > 0) return s0; s.last[seat] = 'Pasa'; }
  else if (a.k === 'call') { pay(s, seat, need); s.last[seat] = s.stacks[seat] === 0 ? 'Todo' : 'Iguala ' + need; }
  else if (a.k === 'raise') { if (s.raises >= 4) return act(s0, seat, { k: 'call' }); pay(s, seat, need + betSize(s)); s.raises++; s.acted = s.acted.map(() => false); s.last[seat] = (s.raises === 1 && s.street > 0 ? 'Apuesta ' : 'Sube a ') + s.bets[seat]; }
  s.acted[seat] = true;
  return advance(s);
}

// --- bots ---
function strength(s: HState, i: number): number {
  const h = s.hole[i];
  if (s.board.length === 0) {
    const [a, b] = h.map((c) => c.r).sort((x, y) => y - x);
    let v = (a + b) / 24 * 0.55; if (a === b) v += 0.35 + a / 60; if (h[0].s === h[1].s) v += 0.06; if (a - b === 1) v += 0.04; if (a >= 10) v += 0.08;
    return Math.min(1, v);
  }
  const sc = best7([...h, ...s.board]).score; const cat = Math.floor(sc / Math.pow(13, 5));
  const boardCat = s.board.length >= 5 ? Math.floor(best7(s.board).score / Math.pow(13, 5)) : 0;
  return Math.min(1, (cat - (cat === boardCat ? 0.7 : 0)) / 4 + 0.15 + ((sc / Math.pow(13, 5)) % 1) * 0.2);
}
function bot(s: HState, i: number): HAct {
  const seat = s.seats[i]; const need = toCall(s, i);
  if (!seat.bot) return { k: need === 0 ? 'check' : 'fold' }; // reloj del humano
  const r = mulberry32((s.seed ^ (s.hand * 7919) ^ (i * 104729) ^ (s.street * 31) ^ (s.raises * 17)) >>> 0)();
  const st = strength(s, i) + (r - 0.5) * 0.25;
  if (st > 0.78 && s.raises < 4) return { k: 'raise' };
  if (st > 0.42 || need === 0) return { k: need === 0 ? (st > 0.62 && r > 0.6 && s.raises < 4 ? 'raise' : 'check') : 'call' };
  if (r < 0.08 && s.raises < 3) return { k: 'raise' }; // farol
  return { k: need <= s.stake / 2 ? 'call' : 'fold' };
}

export function holdemEngine(stake: number): Engine<HState, HAct> {
  return {
    create: (seats, prev, seed) => create(seats, prev, seed, stake),
    turn: (s) => (s.phase === 'play' ? s.toAct : null),
    act, bot,
    auto: (s) => (s.phase === 'deal' ? { wait: 900, next: dealNext(s) } : s.phase === 'show' ? { wait: 5200, next: create(s.seats, s, (s.seed * 1103515245 + 12345) >>> 0, stake) } : null),
    timeout: 20000, botWait: 1100,
    seats: (s) => s.seats,
    // cada jugador solo ve sus cartas; las de los demás, solo en el enseñe final si llegan varios
    view: (s, seat) => {
      const shown = s.phase === 'show' && s.folded.filter((f) => !f).length > 1;
      return { ...s, deck: [], hole: s.hole.map((h, i) => (i === seat || (shown && !s.folded[i]) ? h : h.map(() => ({ r: -1, s: -1 })))) };
    },
    withSeats: (s, seats) => ({ ...s, seats, stacks: s.stacks.map((v, i) => (s.seats[i]?.uid === seats[i]?.uid ? v : START * s.stake)), folded: s.folded.map((f, i) => f || s.seats[i]?.uid !== seats[i]?.uid) }),
  };
}
