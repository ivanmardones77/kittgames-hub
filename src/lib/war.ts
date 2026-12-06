// Guerra de clubes semanal (sin React: la usa también el servidor para el aviso «¡os están pasando!»).
//   · Cada partida de un miembro suma puntos para su club (perfil.cw = { k: semana, p: puntos, c: club }).
//   · El lunes el servidor empareja los clubs (GET /api/social/war). Sin servidor, cada club se enfrenta a un club de bots.
//   · El domingo a las 23:59 gana el club con más puntos: sus miembros que jugaron se llevan un cofre.
// Los clubs de bots suman puntos solos a lo largo de la semana (más los de las personas que se unan a ellos).
import { BOT_CLUBS } from './clubs';
import { weekKey, hashStr } from './rng';
import type { Reward } from './economy';

export const WAR_CHEST: Reward = { coins: 400, gems: 15, gpack: 1 };
export const WAR_CONSOLATION: Reward = { coins: 100, pack: 1 };
export const WAR_PTS = { casino: 5, duel: 15, duelWin: 10, chalWin: 20 };
// puntos por una partida de los juegos: 10 por jugar y hasta 20 más según lo buena que sea
export const warPointsForRun = (score: number, par: number) => 10 + Math.round(Math.min(2, par ? score / par : 0) * 10);

export function weekBounds(now = Date.now()) {
  const d = new Date(now); const day = (d.getDay() + 6) % 7; // 0 = lunes
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day).getTime();
  return { start, end: start + 7 * 86400000 };
}
export const prevWeekKey = (now = Date.now()) => weekKey(new Date(weekBounds(now).start - 3 * 86400000));
export const isBotClub = (id: string) => BOT_CLUBS.some((c) => c.id === id);

// puntos de un club de bots en una semana (crecen a lo largo de la semana, a saltos de cada hora)
export function botWarScore(clubId: string, wk: string, now = Date.now()) {
  const h = hashStr(clubId + wk); const total = 320 + (h % 560);
  if (wk !== weekKey(new Date(now))) return total; // semana pasada: ya acabada
  const { start, end } = weekBounds(now); const f = Math.max(0, Math.min(1, (now - start) / (end - start)));
  const steps = Math.floor(f * 168); let acc = 0;
  for (let i = 0; i < steps; i++) acc += 0.4 + ((hashStr(clubId + wk + i) % 100) / 100) * 1.2; // ~1 por hora de media
  return Math.min(total, Math.round((acc / 168) * total));
}
export function botOpponent(clubId: string, wk: string) {
  const opts = BOT_CLUBS.filter((c) => c.id !== clubId); return opts[hashStr(clubId + wk) % opts.length].id;
}

type P = { cw?: { k: string; p: number; c?: string }; cwPrev?: { k: string; p: number; c?: string } };
// puntos que un jugador aportó a un club en una semana
export function pointsOf(p: P, club: string, wk: string) {
  if (p.cw && p.cw.k === wk && p.cw.c === club) return p.cw.p;
  if (p.cwPrev && p.cwPrev.k === wk && p.cwPrev.c === club) return p.cwPrev.p;
  return 0;
}
export function clubWarScore(club: string, wk: string, players: P[], now = Date.now()) {
  return players.reduce((a, p) => a + pointsOf(p, club, wk), 0) + (isBotClub(club) ? botWarScore(club, wk, now) : 0);
}
