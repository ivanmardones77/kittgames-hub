// Misiones de KITTGAMES HUB. Tres tipos, todos se renuevan solos:
//   · Diarias: 4 al día (iguales para todos), nuevas a medianoche.
//   · Evento: cada 3 días un evento distinto con 3 misiones y un premio especial (sobre dorado). Tiene cuenta atrás.
//   · Temporada: misiones largas que duran toda la temporada (premios grandes).
// El progreso lo suma el store con bumpMission(kind, ctx).
import { mulberry32, hashStr, dayKey, shuffle } from './rng';
import { SEASON, Reward } from './economy';

export type MKind = 'play' | 'play_game' | 'score' | 'chal_send' | 'chal_win' | 'casino' | 'buy' | 'tourn' | 'chat' | 'duel' | 'duel_win' | 'pack' | 'page' | 'war' | 'bet_win' | 'friend' | 'plaza' | 'trade';
export interface MissionDef { id: string; text: string; goal: number; kind: MKind; game?: string; minScore?: number; reward: Reward }
export interface MissionProg { k: string; prog: Record<string, number>; claimed: string[] }

const r = (coins: number, xp: number, extra: Partial<Reward> = {}): Reward => ({ coins, xp, ...extra });

// ---------- diarias ----------
const DAILY: MissionDef[] = [
  { id: 'play3', text: 'Juega 3 partidas', goal: 3, kind: 'play', reward: r(80, 30) },
  { id: 'play6', text: 'Juega 6 partidas', goal: 6, kind: 'play', reward: r(150, 50) },
  { id: 'run', text: 'Haz 1.200 puntos en KITT RUN', goal: 1, kind: 'score', game: 'kitt-run', minScore: 1200, reward: r(120, 40) },
  { id: 'turbo', text: 'Haz 1.500 puntos en TURBO KITT', goal: 1, kind: 'score', game: 'turbo-kitt', minScore: 1500, reward: r(120, 40) },
  { id: 'torre', text: 'Apila 20 bloques en TORRE KITT', goal: 1, kind: 'score', game: 'torre-kitt', minScore: 20, reward: r(120, 40) },
  { id: 'pixel', text: 'Sube 1.500 en PIXEL SALTO', goal: 1, kind: 'score', game: 'pixel-salto', minScore: 1500, reward: r(120, 40) },
  { id: 'bloq', text: 'Haz 500 puntos en BLOQUES KITT', goal: 1, kind: 'score', game: 'bloques-kitt', minScore: 500, reward: r(120, 40) },
  { id: 'chs', text: 'Reta a alguien', goal: 1, kind: 'chal_send', reward: r(100, 30) },
  { id: 'chw', text: 'Gana un reto', goal: 1, kind: 'chal_win', reward: r(180, 60) },
  { id: 'cas', text: 'Juega 3 rondas de casino', goal: 3, kind: 'casino', reward: r(100, 30) },
  { id: 'bingo', text: 'Juega 2 partidas de bingo', goal: 2, kind: 'casino', game: 'bingo', reward: r(120, 40) },
  { id: 'poker', text: 'Juega 3 manos de póker', goal: 3, kind: 'casino', game: 'poker', reward: r(120, 40) },
  { id: 'buy', text: 'Compra algo en el Bazar', goal: 1, kind: 'buy', reward: r(60, 40) },
  { id: 'tor', text: 'Juega un torneo', goal: 1, kind: 'tourn', reward: r(120, 40) },
  { id: 'cht', text: 'Saluda en el chat de tu club', goal: 1, kind: 'chat', reward: r(50, 20) },
  { id: 'duel', text: 'Juega un duelo relámpago', goal: 1, kind: 'duel', reward: r(120, 40) },
  { id: 'duelw', text: 'Gana un duelo relámpago', goal: 1, kind: 'duel_win', reward: r(200, 60) },
  { id: 'pack', text: 'Abre un sobre de stickers', goal: 1, kind: 'pack', reward: r(80, 30) },
  { id: 'war', text: 'Suma 60 puntos para tu club', goal: 60, kind: 'war', reward: r(120, 40) },
  { id: 'plaza', text: 'Saluda a alguien en la plaza', goal: 1, kind: 'plaza', reward: r(50, 20) },
  // desde el 7-dic-2026 (ÓRBITA KITT y KITT SURF)
  { id: 'orbita', text: 'Haz 1.500 puntos en ÓRBITA KITT', goal: 1, kind: 'score', game: 'orbita-kitt', minScore: 1500, reward: r(120, 40) },
  { id: 'surf', text: 'Haz 1.200 puntos en KITT SURF', goal: 1, kind: 'score', game: 'kitt-surf', minScore: 1200, reward: r(120, 40) },
  { id: 'orbita2', text: 'Juega 3 partidas de ÓRBITA KITT', goal: 3, kind: 'play_game', game: 'orbita-kitt', reward: r(100, 30) },
  { id: 'surf2', text: 'Juega 3 partidas de KITT SURF', goal: 3, kind: 'play_game', game: 'kitt-surf', reward: r(100, 30) },
  // desde el 8-dic-2026 (segunda tanda)
  { id: 'beat', text: 'Haz 8.000 puntos en KITT BEAT', goal: 1, kind: 'score', game: 'kitt-beat', minScore: 8000, reward: r(120, 40) },
  { id: 'golf', text: 'Haz 1.000 puntos en MINI GOLF KITT', goal: 1, kind: 'score', game: 'mini-golf-kitt', minScore: 1000, reward: r(120, 40) },
  { id: 'snake', text: 'Haz 300 puntos en SERPIENTE KITT', goal: 1, kind: 'score', game: 'serpiente-kitt', minScore: 300, reward: r(100, 30) },
  { id: 'gancho', text: 'Haz 400 puntos en KITT GANCHO', goal: 1, kind: 'score', game: 'kitt-gancho', minScore: 400, reward: r(120, 40) },
  { id: 'beat2', text: 'Juega 3 partidas de KITT BEAT', goal: 3, kind: 'play_game', game: 'kitt-beat', reward: r(100, 30) },
  { id: 'snake2', text: 'Juega 3 partidas de SERPIENTE KITT', goal: 3, kind: 'play_game', game: 'serpiente-kitt', reward: r(100, 30) },
];
const DAILY_V2 = 24; // las de antes del 8-dic (con ÓRBITA y SURF)
const DAILY_V1 = 20; // las de antes del 7-dic (para no cambiar las misiones de un día ya empezado)
export function dailyMissions(dk = dayKey()): MissionDef[] { return shuffle(mulberry32(hashStr('m2' + dk)), dk < '2026-12-07' ? DAILY.slice(0, DAILY_V1) : dk < '2026-12-08' ? DAILY.slice(0, DAILY_V2) : DAILY).slice(0, 4); }

// ---------- eventos (3 días cada uno) ----------
export interface EventDef { id: string; name: string; desc: string; color: string; ink: string; missions: MissionDef[]; prize: Reward }
const EVENTS: EventDef[] = [
  { id: 'turbo', name: 'Fiebre Turbo', desc: 'Tres días a toda velocidad en TURBO KITT.', color: '#2B45D8', ink: '#FFF6EC', prize: { gpack: 1, gems: 10 }, missions: [
    { id: 'e1', text: 'Juega 8 partidas a TURBO KITT', goal: 8, kind: 'play_game', game: 'turbo-kitt', reward: r(150, 40) },
    { id: 'e2', text: 'Haz 2.500 puntos en TURBO KITT', goal: 1, kind: 'score', game: 'turbo-kitt', minScore: 2500, reward: r(250, 60) },
    { id: 'e3', text: 'Gana 2 duelos relámpago', goal: 2, kind: 'duel_win', reward: r(250, 60) }] },
  { id: 'bingo', name: 'Noche de Bingo', desc: 'Las salas de bingo se llenan: ¡canta línea!', color: '#E5391B', ink: '#FFF6EC', prize: { gpack: 1, coins: 500 }, missions: [
    { id: 'e1', text: 'Juega 5 partidas de bingo', goal: 5, kind: 'casino', game: 'bingo', reward: r(200, 40) },
    { id: 'e2', text: 'Invita o reta a un amigo', goal: 1, kind: 'chal_send', reward: r(150, 40) },
    { id: 'e3', text: 'Juega 6 rondas de casino', goal: 6, kind: 'casino', reward: r(200, 50) }] },
  { id: 'coleccion', name: 'Semana del Coleccionista', desc: 'Sobres, repetidos y cambios con tus amigos.', color: '#C9A7E8', ink: '#131210', prize: { gpack: 2 }, missions: [
    { id: 'e1', text: 'Abre 3 sobres', goal: 3, kind: 'pack', reward: r(200, 40) },
    { id: 'e2', text: 'Haz un cambio de stickers', goal: 1, kind: 'trade', reward: r(250, 60) },
    { id: 'e3', text: 'Completa una página del álbum', goal: 1, kind: 'page', reward: r(300, 80) }] },
  { id: 'clubes', name: 'Todos a una', desc: 'Empuja a tu club en la guerra de la semana.', color: '#1F6B45', ink: '#FFF6EC', prize: { gpack: 1, gems: 15 }, missions: [
    { id: 'e1', text: 'Suma 200 puntos para tu club', goal: 200, kind: 'war', reward: r(250, 60) },
    { id: 'e2', text: 'Escribe en el chat de tu club 3 veces', goal: 3, kind: 'chat', reward: r(100, 30) },
    { id: 'e3', text: 'Juega 10 partidas', goal: 10, kind: 'play', reward: r(200, 50) }] },
  { id: 'retos', name: 'Duelo de Titanes', desc: 'Apuesta en tus retos y demuestra quién manda.', color: '#F2A0A0', ink: '#131210', prize: { gpack: 1, gems: 10 }, missions: [
    { id: 'e1', text: 'Lanza 3 retos', goal: 3, kind: 'chal_send', reward: r(150, 40) },
    { id: 'e2', text: 'Gana un reto con apuesta', goal: 1, kind: 'bet_win', reward: r(300, 80) },
    { id: 'e3', text: 'Gana 2 retos', goal: 2, kind: 'chal_win', reward: r(250, 60) }] },
  { id: 'altura', name: 'Hasta las nubes', desc: 'Sube alto en PIXEL SALTO y en TORRE KITT.', color: '#1F6B45', ink: '#FFF6EC', prize: { gpack: 1, coins: 400 }, missions: [
    { id: 'e1', text: 'Sube 2.500 en PIXEL SALTO', goal: 1, kind: 'score', game: 'pixel-salto', minScore: 2500, reward: r(250, 60) },
    { id: 'e2', text: 'Apila 30 bloques en TORRE KITT', goal: 1, kind: 'score', game: 'torre-kitt', minScore: 30, reward: r(250, 60) },
    { id: 'e3', text: 'Juega 8 partidas', goal: 8, kind: 'play', reward: r(150, 40) }] },
  { id: 'social', name: 'Fiesta en la plaza', desc: 'Pasea, saluda y haz amigos nuevos.', color: '#0EA5B7', ink: '#131210', prize: { gpack: 1, gems: 10 }, missions: [
    { id: 'e1', text: 'Lanza 5 saludos en la plaza', goal: 5, kind: 'plaza', reward: r(150, 40) },
    { id: 'e2', text: 'Añade un amigo', goal: 1, kind: 'friend', reward: r(200, 50) },
    { id: 'e3', text: 'Juega un duelo relámpago', goal: 1, kind: 'duel', reward: r(150, 40) }] },
  { id: 'runner', name: 'Maratón KITT', desc: 'Corre, salta y no pares en KITT RUN.', color: '#E8B71A', ink: '#131210', prize: { gpack: 1, coins: 400 }, missions: [
    { id: 'e1', text: 'Juega 8 partidas a KITT RUN', goal: 8, kind: 'play_game', game: 'kitt-run', reward: r(150, 40) },
    { id: 'e2', text: 'Haz 2.000 puntos en KITT RUN', goal: 1, kind: 'score', game: 'kitt-run', minScore: 2000, reward: r(250, 60) },
    { id: 'e3', text: 'Juega un torneo', goal: 1, kind: 'tourn', reward: r(150, 40) }] },
];
const EV_ANCHOR = Date.UTC(2026, 11, 1); // 1-dic-2026: arranque del calendario de eventos
const EV_LEN = 3 * 86400000;
export function currentEvent(now = Date.now()) {
  const i = Math.floor((now - EV_ANCHOR) / EV_LEN);
  const start = EV_ANCHOR + i * EV_LEN;
  const def = EVENTS[((i % EVENTS.length) + EVENTS.length) % EVENTS.length];
  return { key: 'ev' + i + def.id, def, start, end: start + EV_LEN, next: EVENTS[(((i + 1) % EVENTS.length) + EVENTS.length) % EVENTS.length] };
}

// ---------- temporada ----------
export const SEASON_MISSIONS: MissionDef[] = [
  { id: 's_play50', text: 'Juega 50 partidas', goal: 50, kind: 'play', reward: r(600, 150, { pack: 2 }) },
  { id: 's_play200', text: 'Juega 200 partidas', goal: 200, kind: 'play', reward: r(1500, 400, { gems: 40 }) },
  { id: 's_chw', text: 'Gana 15 retos', goal: 15, kind: 'chal_win', reward: r(800, 200, { gpack: 1 }) },
  { id: 's_duel', text: 'Gana 10 duelos relámpago', goal: 10, kind: 'duel_win', reward: r(800, 200, { gems: 20 }) },
  { id: 's_bet', text: 'Gana 5 retos con apuesta', goal: 5, kind: 'bet_win', reward: r(600, 150, { gpack: 1 }) },
  { id: 's_pages', text: 'Completa 3 páginas del álbum', goal: 3, kind: 'page', reward: r(1000, 250, { gems: 30 }) },
  { id: 's_packs', text: 'Abre 15 sobres', goal: 15, kind: 'pack', reward: r(700, 150, { gpack: 1 }) },
  { id: 's_trade', text: 'Haz 5 cambios de stickers', goal: 5, kind: 'trade', reward: r(600, 150, { gpack: 1 }) },
  { id: 's_war', text: 'Suma 2.000 puntos de guerra para tu club', goal: 2000, kind: 'war', reward: r(1200, 300, { gems: 30 }) },
  { id: 's_cas', text: 'Juega 100 rondas de casino', goal: 100, kind: 'casino', reward: r(900, 200, { pack: 2 }) },
  { id: 's_friend', text: 'Haz 5 amigos', goal: 5, kind: 'friend', reward: r(500, 150, { gpack: 1 }) },
  { id: 's_tourn', text: 'Juega 10 torneos', goal: 10, kind: 'tourn', reward: r(800, 200, { gems: 20 }) },
];
export const seasonKey = () => SEASON.id;

// ¿Esta misión avanza con este hecho?
export function matches(d: MissionDef, kind: MKind, ctx: { game?: string; score?: number; n?: number }) {
  if (d.kind !== kind) return false;
  if (d.game && ctx.game !== d.game) return false;
  if (d.kind === 'score' && (ctx.score || 0) < (d.minScore || 0)) return false;
  return true;
}
export const rewardLine = (rw: Reward) => [rw.coins && `${rw.coins} monedas`, rw.gems && `${rw.gems} gemas`, rw.pack && `${rw.pack} sobre${rw.pack > 1 ? 's' : ''}`, rw.gpack && `${rw.gpack} sobre${rw.gpack > 1 ? 's' : ''} dorado${rw.gpack > 1 ? 's' : ''}`].filter(Boolean).join(' · ');
