import { GAME } from './games';
import { ITEMS, Item } from './avatar/catalog';
import { mulberry32, hashStr, weekKey, dayKey, shuffle } from './rng';

// Niveles: cada nivel pide un poco más de XP.
export const xpForNext = (lvl: number) => 100 + (lvl - 1) * 60;
export function levelFromXp(xp: number) {
  let lvl = 1, left = xp;
  while (left >= xpForNext(lvl) && lvl < 99) { left -= xpForNext(lvl); lvl++; }
  return { level: lvl, into: left, need: xpForNext(lvl) };
}

export function playReward(gameId: string, score: number, ok: boolean) {
  const g = GAME[gameId];
  if (!ok || !g || !g.par) return { xp: 10, coins: 5 };
  const q = Math.min(2, score / g.par);
  return { xp: Math.round(15 + q * 30), coins: Math.round(10 + q * 40) };
}

// Ligas semanales: puntos de liga = suma de mejores marcas de la semana, normalizadas por juego (máx. 300 por juego).
export const DIVISIONS = [
  { id: 'bronce', name: 'Bronce', min: 0, color: '#B87333' },
  { id: 'plata', name: 'Plata', min: 150, color: '#A8A9AD' },
  { id: 'oro', name: 'Oro', min: 350, color: '#F5C542' },
  { id: 'platino', name: 'Platino', min: 650, color: '#0EA5B7' },
  { id: 'diamante', name: 'Diamante', min: 1000, color: '#C9A7E8' },
];
export function leaguePoints(week: Record<string, number> | undefined) {
  if (!week) return 0;
  let lp = 0;
  for (const [gid, s] of Object.entries(week)) { const g = GAME[gid]; if (g && g.par) lp += Math.min(300, Math.round((s / g.par) * 100)); }
  return lp;
}
export const divisionOf = (lp: number) => [...DIVISIONS].reverse().find((d) => lp >= d.min)!;

// Pase de temporada: 30 niveles, 150 XP de pase por nivel.
export const PASS_TIERS = 30, PASS_XP = 150, PASS_PRICE_GEMS = 150;
export const SEASON = { id: 'T1', name: 'Temporada 1 · Cartuchos', ends: new Date(2027, 1, 28, 23, 59) };
export type Reward = { coins?: number; gems?: number; item?: string; xp?: number; pack?: number; gpack?: number };
export function passReward(tier: number, premium: boolean): Reward {
  if (!premium) {
    if (tier === 5) return { item: 'st_4' };
    if (tier === 10) return { item: 'g_pase' };
    if (tier === 15) return { item: 'em_risa' };
    if (tier === 20) return { item: 'd_pase' };
    if (tier === 30) return { gems: 30 };
    return tier % 3 === 0 ? { gems: 3 } : { coins: 80 + tier * 10 };
  }
  if (tier === 1) return { item: 'f_pase' };
  if (tier === 8) return { item: 't_pase' };
  if (tier === 15) return { item: 'w_neon' };
  if (tier === 22) return { item: 'g_corona' };
  if (tier === 30) return { item: 'ti_temporada' };
  return tier % 2 === 0 ? { gems: 5 } : { coins: 200 + tier * 15 };
}

export const STREAK: Reward[] = [{ coins: 100 }, { coins: 150 }, { gems: 5 }, { coins: 250 }, { gems: 10 }, { coins: 400 }, { gems: 20 }];

// Tienda de gemas: simulada en el prototipo (no se cobra nada)
export const GEM_PACKS = [
  { id: 'g1', gems: 80, price: '0,99 €', tag: '' },
  { id: 'g2', gems: 450, price: '4,99 €', tag: '+12 %' },
  { id: 'g3', gems: 1000, price: '9,99 €', tag: 'Más vendido' },
  { id: 'g4', gems: 2800, price: '24,99 €', tag: '+40 %' },
];
export const COIN_PACKS = [{ id: 'c1', coins: 1000, gems: 10 }, { id: 'c2', coins: 6000, gems: 50 }, { id: 'c3', coins: 15000, gems: 110 }];

// Bazar: escaparate semanal con 6 piezas destacadas (−25 %) y 2 de edición limitada
export function bazaarWeek(wk = weekKey()): { featured: Item[]; limited: Item[] } {
  const r = mulberry32(hashStr('bz' + wk));
  const pool = shuffle(r, ITEMS.filter((i) => i.rarity !== 'base' && !i.pass && !['title', 'eyes', 'brows', 'mouth'].includes(i.slot)));
  return { featured: pool.slice(0, 6), limited: pool.filter((i) => i.rarity === 'epica' || i.rarity === 'legendaria').slice(0, 2) };
}
export function priceOf(it: Item, featured: boolean) {
  const f = featured ? 0.75 : 1;
  return { coins: it.coins ? Math.round((it.coins * f) / 10) * 10 : undefined, gems: it.gems ? Math.max(1, Math.round(it.gems * f)) : undefined };
}
