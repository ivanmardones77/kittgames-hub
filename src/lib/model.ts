import { DNA } from './avatar/dna';

// Modelo de datos. Público = lo que ven todos (players/<uid>). Privado = monedero e inventario (data/users/<uid>/wallet).
export interface ClubDef { id: string; name: string; color: number; emblem: string; founder: string; motto?: string }
export interface Challenge { id: string; from: string; to: string; game: string; seed: number; s: number; at: number; msg?: string }
export interface ChatMsg { id: string; club: string; uid: string; t: 'emote' | 'frase' | 'sticker'; v: string; at: number }
// Mensaje privado entre jugadores: texto, frase rápida o sticker.
export interface DirectMsg { id: string; from: string; to: string; k: 'texto' | 'sticker' | 'frase' | 'duelo' | 'mesa'; v: string; at: number }
export interface BestEntry { s: number; seed: number; at: number }
export interface PublicProfile {
  uid: string; nick: string; dna: DNA; xp: number; level: number; title: string;
  club?: string; clubDef?: ClubDef;
  best: Record<string, BestEntry>;
  week: { k: string; s: Record<string, number> };
  tourn: Record<string, { s: number; at: number }>;
  chal: Challenge[]; resp: Record<string, { s: number; at: number }>;
  chat: ChatMsg[];
  stats: { plays: number; chalWon: number; chalLost: number; casinoWon: number; trophies: number };
  showcase: string[]; stickers: string[];
  friends?: string[];
  dm?: DirectMsg[]; // fuera de Cloudflare (artefacto y modo local) los mensajes enviados van en el perfil // uids de sus amigos (la amistad cuenta si cualquiera de los dos tiene al otro)
  updatedAt: number; bot?: boolean; skill?: number;
}
export interface MissionState { id: string; prog: number; claimed: boolean }
export interface Wallet {
  coins: number; gems: number; inv: string[]; unlocked: string[];
  pass: { xp: number; premium: boolean; claimed: string[] };
  missions: { day: string; list: MissionState[] };
  streak: { last: string; count: number };
  tAttempts: Record<string, number>; tClaimed: string[]; chalSeen: string[]; chalSettled: string[];
  history: { at: number; game: string; s: number; ok: boolean; ctx?: string }[];
  duel?: { w: number; l: number; t: number };
  purchases: { at: number; what: string; gems: number }[];
  settings: { theme: 'mundi' | 'noche' | 'papel' | 'neon' | 'esmeralda' | 'oro' | 'azul'; sound: boolean; testAll?: boolean };
  created: number;
  v?: number; // versión del monedero (2 = sin modo prueba)
}
export const FRASES = ['¡Hola!', '¡Buena partida!', '¿Una revancha?', '¡Vamos club!', 'Te reto', '¡Qué suerte!', 'Casi...', '¡Récord!', 'Gracias', '¡A por el torneo!'];
