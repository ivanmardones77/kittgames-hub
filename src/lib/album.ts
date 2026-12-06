// Álbum de stickers: 7 páginas con los 42 stickers. Salen en sobres (básico con monedas, dorado con gemas o de
// premio en misiones, guerra de clubes y páginas completas). Los repetidos se pueden cambiar con amigos.
import { ITEM, ITEMS } from './avatar/catalog';
import { mulberry32, hashStr, dayKey, shuffle } from './rng';
import type { Reward } from './economy';

export interface Page { id: string; name: string; color: string; ink: string; ids: string[]; reward: Reward }
const st = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => 'st_' + (a + i));
export const PAGES: Page[] = [
  { id: 'kitt1', name: 'KITT Clásicos', color: '#E8B71A', ink: '#131210', ids: st(0, 5), reward: { coins: 150 } },
  { id: 'kitt2', name: 'KITT Premium', color: '#2B45D8', ink: '#FFF6EC', ids: st(6, 11), reward: { coins: 300, gems: 5 } },
  { id: 'mundi', name: 'Mundi', color: '#7C3AED', ink: '#FFF6EC', ids: ['mcs_gg', 'mcs_revancha', 'mcs_bien', 'mcs_llamas', 'mcs_corona', 'mcs_ojo'], reward: { coins: 400, gems: 10 } },
  { id: 'leyendas', name: 'Leyendas', color: '#131210', ink: '#F5C542', ids: ['mcs_trofeo', 'mcs_calavera', 'mcs_flor', 'mcs_catrina'], reward: { gems: 30, gpack: 1 } },
  { id: 'retos', name: 'Retos', color: '#E5391B', ink: '#FFF6EC', ids: ['mcs_atreves', 'mcs_venapormi', 'mcs_superame', 'mcs_miedo', 'mcs_duelo', 'mcs_calienta', 'mcs_llorar'], reward: { coins: 300, pack: 1 } },
  { id: 'victoria', name: 'Victoria', color: '#1F6B45', ink: '#FFF6EC', ids: ['mcs_tomaya', 'mcs_leyenda', 'mcs_pancomido', 'mcs_baile', 'mcs_despeinarme', 'mcs_lloramas', 'mcs_denada'], reward: { coins: 300, pack: 1 } },
  { id: 'derrota', name: 'Derrota', color: '#0EA5B7', ink: '#131210', ids: ['mcs_suerte', 'mcs_dejadoganar', 'mcs_movillento', 'mcs_revanchaya', 'mcs_tramposo', 'mcs_arraso'], reward: { coins: 300, pack: 1 } },
];
export const ALBUM_IDS = PAGES.flatMap((p) => p.ids);
export const ALBUM_REWARD: Reward = { gems: 100, gpack: 2 };
export const PACKS = {
  b: { name: 'Sobre básico', n: 3, coins: 300, gems: 0, w: { comun: 64, rara: 25, epica: 8, legendaria: 3 } },
  g: { name: 'Sobre dorado', n: 5, coins: 0, gems: 25, w: { comun: 40, rara: 38, epica: 15, legendaria: 7 } },
} as const;
export const RARITY_C: Record<string, string> = { base: '#A8A29E', comun: '#9CA3AF', rara: '#0EA5B7', epica: '#7C3AED', legendaria: '#F5C542' };
export const RARITY_N: Record<string, string> = { base: 'Básico', comun: 'Común', rara: 'Raro', epica: 'Épico', legendaria: 'Legendario' };

// pool de los sobres: todo el álbum menos los 4 básicos que ya tiene todo el mundo
const POOL = ALBUM_IDS.filter((id) => ITEM[id] && ITEM[id].rarity !== 'base');
export function rollPack(kind: 'b' | 'g', rnd: () => number = Math.random): string[] {
  const P = PACKS[kind]; const out: string[] = [];
  const pickRarity = () => { const ws = P.w as Record<string, number>; const tot = Object.values(ws).reduce((a, b) => a + b, 0); let x = rnd() * tot; for (const [k, v] of Object.entries(ws)) { if ((x -= v) < 0) return k; } return 'comun'; };
  for (let i = 0; i < P.n; i++) {
    let rar = pickRarity(); if (kind === 'g' && i === P.n - 1 && !out.some((id) => ITEM[id].rarity !== 'comun') && rar === 'comun') rar = 'rara'; // el dorado trae al menos un raro
    const opts = POOL.filter((id) => ITEM[id].rarity === rar); const list = opts.length ? opts : POOL;
    out.push(list[Math.floor(rnd() * list.length)]);
  }
  return out;
}
// repetidos de los bots (para cambiar con ellos si no tienes amigos): 4 al día, iguales para todos
export function botDupes(uid: string, dk = dayKey()): string[] { return shuffle(mulberry32(hashStr(uid + 'dup' + dk)), POOL.filter((id) => ITEM[id].rarity !== 'legendaria')).slice(0, 4); }
export const isSticker = (id: string) => ITEM[id]?.slot === 'sticker';
export const ALL_STICKERS = ITEMS.filter((i) => i.slot === 'sticker').map((i) => i.id);
