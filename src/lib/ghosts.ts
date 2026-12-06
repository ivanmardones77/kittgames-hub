// Fantasmas: cada partida de los juegos propios graba al jugador (posición 10 veces por segundo) y su puntuación en el
// tiempo. Con la misma semilla, otro puede jugar con ese fantasma al lado.
//   · Los tuyos se guardan en este navegador (los últimos y los de tus récords).
//   · En Cloudflare se suben los de tus récords y los de los retos que mandas, para que tus amigos corran contra ellos.
import { serverBase } from './server';

export interface GhostData { v: 1; f: number[][]; s: number[][] }
export interface GhostSpec { uid: string; nick: string; dna?: unknown; level?: number; data?: GhostData | null }

const LS = 'kgh.ghosts';
const MAX_LOCAL = 14;
const key = (game: string, seed: number) => game + ':' + (seed >>> 0);
const secret = () => { try { return localStorage.getItem('kgh.key') || ''; } catch { return ''; } };

export function cleanGhost(x: any): GhostData | null {
  if (!x || typeof x !== 'object' || !Array.isArray(x.f)) return null;
  const nums = (a: any, n: number) => Array.isArray(a) && a.length >= n ? a.slice(0, 4).map((v: any) => Math.round(Number(v) || 0)) : null;
  const f = x.f.slice(0, 3000).map((r: any) => nums(r, 4)).filter(Boolean) as number[][];
  const s = (Array.isArray(x.s) ? x.s : []).slice(0, 2000).map((r: any) => nums(r, 2)).filter(Boolean) as number[][];
  if (!f.length && !s.length) return null;
  return { v: 1, f, s };
}

type Store = Record<string, { at: number; best?: boolean; d: GhostData }>;
function load(): Store { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch { return {}; } }
function save(st: Store) {
  const ks = Object.keys(st).sort((a, b) => st[b].at - st[a].at);
  // se quedan los récords y los más recientes
  const keep: Store = {}; let n = 0;
  for (const k of ks) { if (st[k].best || n < MAX_LOCAL) { keep[k] = st[k]; if (!st[k].best) n++; } }
  try { localStorage.setItem(LS, JSON.stringify(keep)); } catch { try { localStorage.removeItem(LS); } catch { /* */ } }
}

export function saveLocalGhost(game: string, seed: number, d: GhostData, best = false) {
  const st = load();
  if (best) for (const k of Object.keys(st)) if (k.startsWith(game + ':') && st[k].best) st[k] = { ...st[k], best: false };
  st[key(game, seed)] = { at: Date.now(), best: best || st[key(game, seed)]?.best, d };
  save(st);
}
export function localGhost(game: string, seed: number): GhostData | null { return load()[key(game, seed)]?.d || null; }

export async function uploadGhost(uid: string, game: string, seed: number, d?: GhostData | null) {
  const b = serverBase(); const data = d || localGhost(game, seed);
  if (!b || !uid || !data || !data.f.length) return false;
  try {
    const r = await fetch(b + '/api/social/ghost', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid, key: secret(), g: game, seed: seed >>> 0, d: data }) });
    return r.ok;
  } catch { return false; }
}

export async function fetchGhost(uid: string, game: string, seed: number, myUid?: string): Promise<GhostData | null> {
  if (uid === myUid) return localGhost(game, seed);
  const b = serverBase(); if (!b || uid.startsWith('bot_')) return null;
  try {
    const r = await fetch(`${b}/api/social/ghost?u=${encodeURIComponent(uid)}&g=${encodeURIComponent(game)}&s=${seed >>> 0}`);
    if (!r.ok) return null; const j = await r.json(); return cleanGhost(j.d);
  } catch { return null; }
}

// Puntuación del fantasma en un momento (para la barra «tú contra él»)
export function ghostScoreAt(d: GhostData | null | undefined, tSec: number): { s: number; done: boolean; final: number } | null {
  if (!d || !d.s.length) return null;
  const ds = tSec * 10, a = d.s; const last = a[a.length - 1];
  if (ds >= last[0]) return { s: last[1], done: true, final: last[1] };
  let v = 0; for (const r of a) { if (r[0] <= ds) v = r[1]; else break; }
  return { s: v, done: false, final: last[1] };
}
