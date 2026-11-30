import { PLAYABLES } from './games';
import { dayKey, weekKey, hashStr, endOfDay, endOfWeek } from './rng';
import { Reward } from './economy';

// Torneos generados por calendario: todos los jugadores ven los mismos, con la misma semilla.
export interface Tournament { id: string; name: string; kind: 'sprint' | 'copa' | 'clubs'; game: string; seed: number; start: number; end: number; entry: number; attempts: number; prizes: Reward[]; color: string }

function sprint(d: Date): Tournament {
  const dk = dayKey(d); const g = PLAYABLES[hashStr(dk) % PLAYABLES.length];
  const s = new Date(d); s.setHours(0, 0, 0, 0);
  return { id: 'sprint-' + dk, name: 'Sprint diario', kind: 'sprint', game: g.id, seed: hashStr('S' + dk) % 1e9, start: s.getTime(), end: endOfDay(d).getTime(), entry: 50, attempts: 3, prizes: [{ coins: 1000, gems: 5 }, { coins: 500 }, { coins: 250 }], color: '#E8B71A' };
}
function copa(d: Date): Tournament {
  const wk = weekKey(d); const g = PLAYABLES[(hashStr(wk) + 2) % PLAYABLES.length];
  const e = endOfWeek(d); const s = new Date(e); s.setDate(s.getDate() - 6); s.setHours(0, 0, 0, 0);
  return { id: 'copa-' + wk, name: 'Copa de la semana', kind: 'copa', game: g.id, seed: hashStr('C' + wk) % 1e9, start: s.getTime(), end: e.getTime(), entry: 150, attempts: 5, prizes: [{ gems: 50, coins: 2000 }, { gems: 25, coins: 1000 }, { gems: 10, coins: 500 }], color: '#2B45D8' };
}
function clubs(d: Date): Tournament {
  const wk = weekKey(d); const g = PLAYABLES[(hashStr(wk) + 4) % PLAYABLES.length];
  const e = endOfWeek(d); const s = new Date(e); s.setDate(s.getDate() - 6); s.setHours(0, 0, 0, 0);
  return { id: 'clubs-' + wk, name: 'Copa de clubs', kind: 'clubs', game: g.id, seed: hashStr('K' + wk) % 1e9, start: s.getTime(), end: e.getTime(), entry: 0, attempts: 5, prizes: [{ gems: 20, coins: 800 }], color: '#1F6B45' };
}
export function activeTournaments(now = Date.now()): Tournament[] { const d = new Date(now); return [sprint(d), copa(d), clubs(d)]; }
export function pastTournaments(now = Date.now()): Tournament[] {
  const y = new Date(now); y.setDate(y.getDate() - 1);
  const lw = new Date(now); lw.setDate(lw.getDate() - 7);
  return [sprint(y), copa(lw), clubs(lw)];
}
