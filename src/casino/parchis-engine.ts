// Motor del parchís (puro, sin React): lo usan la mesa del navegador y el servidor de Cloudflare.
import type { Engine, SeatInfo } from './engine';

// Parchís a 4 (tú + 3 rivales). Simplificado: sin barreras. Sale con 5, 6 repite (7 si no hay fichas en casa),
// tres 6 seguidos devuelven la ficha a casa, comer cuenta 20, llegar a meta cuenta 10.
export type RC = [number, number];
export const PATH: RC[] = (() => {
  const p: RC[] = [];
  for (let r = 7; r >= 0; r--) p.push([r, 8]); p.push([0, 9]); for (let r = 0; r <= 7; r++) p.push([r, 10]);
  for (let c = 11; c <= 18; c++) p.push([8, c]); p.push([9, 18]); for (let c = 18; c >= 11; c--) p.push([10, c]);
  for (let r = 11; r <= 18; r++) p.push([r, 10]); p.push([18, 9]); for (let r = 18; r >= 11; r--) p.push([r, 8]);
  for (let c = 7; c >= 0; c--) p.push([10, c]); p.push([9, 0]); for (let c = 0; c <= 7; c++) p.push([8, c]);
  return p;
})();
export const E = (a: number) => 8 + 17 * a; export const S = (a: number) => (E(a) + 5) % 68;
export const SAFE = new Set([0, 1, 2, 3].flatMap((a) => [S(a), E(a), (S(a) + 7) % 68]));
export const HOME: RC[][] = [
  [1, 2, 3, 4, 5, 6, 7].map((r) => [r, 9] as RC), [17, 16, 15, 14, 13, 12, 11].map((c) => [9, c] as RC),
  [17, 16, 15, 14, 13, 12, 11].map((r) => [r, 9] as RC), [1, 2, 3, 4, 5, 6, 7].map((c) => [9, c] as RC),
];
export const COLORS = ['#E8B71A', '#2B45D8', '#E5391B', '#1F6B45'];
export const BASE_RC: RC[] = [[2, 13], [13, 13], [13, 2], [2, 2]]; // esquina de cada brazo (top-left de su casa 4x4)
export const META_RC: RC[] = [[8.4, 9], [9, 9.6], [9.6, 9], [9, 8.4]];

export interface Game { v: number; seats: SeatInfo[]; f: number[][]; turn: number; die: number | null; sixes: number; last: number | null; phase: 'roll' | 'choose' | 'busy' | 'over'; winner: number | null; log: string[]; game: number }
export type PAct = { k: 'roll' } | { k: 'move'; i: number };

export function absOf(a: number, p: number) { return (S(a) + p) % 68; }
export function legal(g: Game, a: number, d: number): { i: number; to: number }[] {
  const out: { i: number; to: number }[] = [];
  const f = g.f[a];
  if (d === 5 && f.includes(-1)) {
    const own = f.filter((p) => p >= 0 && p <= 63 && absOf(a, p) === S(a)).length;
    if (own < 2) return [{ i: f.indexOf(-1), to: 0 }];
  }
  f.forEach((p, i) => { if (p < 0 || p === 71) return; const to = p + d; if (to <= 71) out.push({ i, to }); });
  return out;
}


// --- motor (lo ejecuta el anfitrión de la mesa) ---
const nm = (s: Game, a: number) => s.seats[a]?.nick || 'Jugador';
function applyMove(s: Game, a: number, i: number, to: number): Game {
  const f = s.f.map((x) => x.slice()); const log = s.log.slice(-5);
  f[a][i] = to; let bonus = 0;
  if (to <= 63) {
    const ab = absOf(a, to);
    if (!SAFE.has(ab)) for (let b = 0; b < 4; b++) { if (b === a) continue; const hits = f[b].map((p, k) => (p >= 0 && p <= 63 && absOf(b, p) === ab ? k : -1)).filter((k) => k >= 0); if (hits.length === 1) { f[b][hits[0]] = -1; bonus += 20; log.push(`${nm(s, a)} se come una ficha de ${nm(s, b)} y cuenta 20`); } }
  }
  if (to === 71) { bonus += 10; log.push(`${nm(s, a)} mete una ficha en meta y cuenta 10`); }
  let ns: Game = { ...s, f, log, last: i };
  while (bonus > 0) { const opts = legal(ns, a, bonus).filter((o) => ns.f[a][o.i] >= 0); if (!opts.length) break; const best = opts.sort((x, y) => ns.f[a][y.i] - ns.f[a][x.i])[0]; bonus = 0; const f2 = ns.f.map((x) => x.slice()); f2[a][best.i] = best.to; ns = { ...ns, f: f2 }; if (best.to === 71) bonus += 10; }
  if (ns.f[a].every((p) => p === 71)) return { ...ns, phase: 'over', winner: a, log: [...ns.log, `¡${nm(s, a)} gana la partida!`] };
  return ns;
}
function nextTurn(s: Game, a: number, rolled: number): Game {
  if (s.phase === 'over') return s;
  if (rolled === 6 && s.sixes < 3) return { ...s, turn: a, die: s.die, phase: 'roll' };
  return { ...s, turn: (a + 1) % 4, sixes: 0, phase: 'roll' };
}
function doRoll(s: Game): Game {
  const a = s.turn; let d = 1 + Math.floor(Math.random() * 6);
  const sixes = d === 6 ? s.sixes + 1 : 0;
  if (d === 6 && !s.f[a].includes(-1)) d = 7;
  const ns: Game = { ...s, die: d, sixes };
  if (sixes === 3 && s.last !== null && s.f[a][s.last] <= 63) { const f = s.f.map((x) => x.slice()); f[a][s.last] = -1; return nextTurn({ ...ns, f, sixes: 0, log: [...s.log.slice(-5), `${nm(s, a)} saca tres 6: ficha a casa`] }, a, 0); }
  if (!legal(ns, a, d).length) return { ...ns, phase: 'busy', log: [...s.log.slice(-5), `${nm(s, a)} saca ${d === 7 ? '6 (cuenta 7)' : d} y no puede mover`] };
  return { ...ns, phase: 'choose' };
}
function botPick(s: Game, a: number, d: number) {
  const opts = legal(s, a, d);
  const score = (o: { i: number; to: number }) => {
    let sc = o.to * 0.5; if (s.f[a][o.i] === -1) sc += 60; if (o.to === 71) sc += 90; else if (o.to > 63) sc += 40;
    if (o.to <= 63) { const ab = absOf(a, o.to); if (SAFE.has(ab)) sc += 15; else for (let b = 0; b < 4; b++) if (b !== a && s.f[b].filter((p) => p >= 0 && p <= 63 && absOf(b, p) === ab).length === 1) sc += 120; }
    return sc + Math.random() * 5;
  };
  return opts.sort((x, y) => score(y) - score(x))[0];
}
export const PARCHIS: Engine<Game, PAct> = {
  create: (seats, prev) => ({ v: prev?.v || 0, seats, f: [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]], turn: 0, die: null, sixes: 0, last: null, phase: 'roll', winner: null, log: [`Empieza ${seats[0].nick}. Saca un 5 para salir.`], game: (prev?.game || 0) + 1 }),
  turn: (s) => (s.phase === 'roll' || s.phase === 'choose' ? s.turn : null),
  act: (s, seat, a) => {
    if (seat !== s.turn || !a) return s;
    if (a.k === 'roll' && s.phase === 'roll') return doRoll(s);
    if (a.k === 'move' && s.phase === 'choose' && s.die) { const o = legal(s, seat, s.die).find((m) => m.i === a.i); if (!o) return s; return nextTurn(applyMove(s, seat, o.i, o.to), seat, s.die === 7 ? 6 : s.die); }
    return s;
  },
  bot: (s, seat) => (s.phase === 'roll' ? { k: 'roll' } : { k: 'move', i: botPick(s, seat, s.die!)!.i }),
  auto: (s) => (s.phase === 'busy' ? { wait: 900, next: nextTurn({ ...s, phase: 'roll' }, s.turn, s.die === 7 ? 6 : s.die || 0) } : null),
  timeout: 15000, botWait: 650,
  seats: (s) => s.seats,
  withSeats: (s, seats) => ({ ...s, seats }),
};

