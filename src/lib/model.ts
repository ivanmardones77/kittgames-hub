import { DNA } from './avatar/dna';

// Modelo de datos. Público = lo que ven todos (players/<uid>). Privado = monedero e inventario (data/users/<uid>/wallet).
export interface ClubDef { id: string; name: string; color: number; emblem: string; founder: string; motto?: string }
export interface Challenge { id: string; from: string; to: string; game: string; seed: number; s: number; at: number; msg?: string; bet?: number }
export interface ChatMsg { id: string; club: string; uid: string; t: 'emote' | 'frase' | 'sticker'; v: string; at: number }
// Mensaje privado entre jugadores: texto, frase rápida o sticker.
export interface DirectMsg { id: string; from: string; to: string; k: 'texto' | 'sticker' | 'frase' | 'duelo' | 'mesa' | 'cambio' | 'cambio_ok' | 'cambio_no' | 'club'; v: string; at: number }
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
  dupes?: string[];                        // stickers que tiene repetidos (para cambios)
  cw?: { k: string; p: number; c?: string }; cwPrev?: { k: string; p: number; c?: string }; // puntos de guerra de clubes (semana actual y anterior, y para qué club)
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
  ev?: { k: string; prog: Record<string, number>; claimed: string[] };   // misiones del evento actual
  sm?: { k: string; prog: Record<string, number>; claimed: string[] };   // misiones de temporada
  packs?: { b: number; g: number };                                      // sobres sin abrir (básicos y dorados)
  dupes?: Record<string, number>;                                        // stickers repetidos
  pages?: string[];                                                      // páginas del álbum ya cobradas
  betPaid?: string[];                                                    // retos cuya apuesta has aceptado
  warDone?: string[];                                                    // semanas de guerra de clubes ya cobradas
  trades?: Record<string, { give: string; get: string; to: string; at: number; st: 'out' | 'ok' | 'no' | 'in' }>;
  purchases: { at: number; what: string; gems: number }[];
  settings: { theme: 'mundi' | 'noche' | 'papel' | 'neon' | 'esmeralda' | 'oro' | 'azul'; sound: boolean; testAll?: boolean };
  created: number;
  v?: number; // versión del monedero (2 = sin modo prueba)
}
export const FRASES = ['¡Hola!', '¡Buena partida!', '¿Una revancha?', '¡Vamos club!', 'Te reto', '¡Qué suerte!', 'Casi...', '¡Récord!', 'Gracias', '¡A por el torneo!'];
