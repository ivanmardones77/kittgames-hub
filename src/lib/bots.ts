import { PublicProfile, ClubDef, ChatMsg, Challenge } from './model';
import { randomDNA } from './avatar/dna';
import { mulberry32, hashStr, weekKey, dayKey, pick } from './rng';
import { PLAYABLES, GAME } from './games';
import { FRASES } from './model';

// Comunidad simulada para que el prototipo nunca esté vacío. En la interfaz se marcan como «IA».
export const BOT_CLUBS: ClubDef[] = [
  { id: 'c_toros', name: 'Los Toros', color: 5, emblem: 'T', founder: 'bot', motto: 'Embestimos los rankings' },
  { id: 'c_pixel', name: 'Pixel Gang', color: 2, emblem: 'P', founder: 'bot', motto: '8 bits, 0 excusas' },
  { id: 'c_neon', name: 'Neón FC', color: 3, emblem: 'N', founder: 'bot', motto: 'Brillamos de noche' },
  { id: 'c_meigas', name: 'Las Meigas', color: 1, emblem: 'M', founder: 'bot', motto: 'Haberlas, haylas' },
];
const NICKS = ['LaRayo', 'ToniTurbo', 'Mamen_GG', 'PixelPaco', 'Nereida', 'ElBrujo', 'Lucía.exe', 'Kike99', 'ChusMarley', 'Sara_Spin', 'Dani8bit', 'Mireia', 'BorjaBingo', 'Ainhoa', 'JuanKitt', 'Rocío⚡', 'Gorka', 'Marta_MVP', 'Iker', 'Celia', 'Pau_Combo', 'Alba', 'NachoNitro', 'Vero', 'Xabi', 'Laia', 'RubénRush', 'Noa', 'Hugo_Hop', 'Carmen'];

export function botProfiles(now = Date.now()): PublicProfile[] {
  const wk = weekKey(new Date(now));
  return NICKS.map((nick, i) => {
    const r = mulberry32(hashStr('bot' + i));
    const skill = 0.45 + r() * 0.95;
    const level = 2 + Math.floor(r() * 34);
    const club = BOT_CLUBS[i % BOT_CLUBS.length].id;
    const best: PublicProfile['best'] = {}; const week: Record<string, number> = {};
    for (const g of PLAYABLES) {
      const rr = mulberry32(hashStr(nick + g.id));
      if (rr() < 0.12) continue;
      best[g.id] = { s: Math.round(g.par * skill * (0.7 + rr() * 0.8)), seed: 1, at: now - Math.floor(rr() * 6e8) };
      const rw = mulberry32(hashStr(nick + g.id + wk));
      if (rw() < 0.75) week[g.id] = Math.round(g.par * skill * (0.5 + rw() * 0.7));
    }
    const p: PublicProfile = {
      uid: 'bot_' + i, nick, dna: randomDNA(hashStr('dna' + nick), false), xp: 0, level, title: pick(r, ['ti_novato', 'ti_retador', 'ti_piloto', 'ti_novato']),
      club, best, week: { k: wk, s: week }, tourn: {}, chal: [], resp: {}, chat: [],
      stats: { plays: 40 + Math.floor(r() * 900), chalWon: Math.floor(r() * 60), chalLost: Math.floor(r() * 50), casinoWon: Math.floor(r() * 30), trophies: Math.floor(r() * 12) },
      showcase: [], stickers: [], updatedAt: now - Math.floor(r() * 3e6), bot: true, skill,
    };
    return p;
  });
}

// Marca de un bot en un torneo o reto (determinista: todos los jugadores ven lo mismo)
export function botScore(bot: PublicProfile, game: string, key: string) {
  const g = GAME[game]; const r = mulberry32(hashStr(bot.uid + key));
  if (!g) return 0;
  return Math.round(g.par * (bot.skill || 1) * (0.55 + r() * 0.75));
}
export function botPlaysTournament(bot: PublicProfile, tid: string) { return mulberry32(hashStr(bot.uid + 'T' + tid))() < 0.7; }

// Un bot contesta un reto pasado ~40-120 s
export function botAnswer(bot: PublicProfile, c: Challenge, now = Date.now()) {
  const delay = 40000 + (hashStr(c.id) % 80000);
  if (now - c.at < delay) return null;
  return { s: botScore(bot, c.game, 'C' + c.id), at: c.at + delay };
}

// Charla de los bots en los clubs (unos mensajes al día)
export function botChat(clubId: string, bots: PublicProfile[], now = Date.now()): ChatMsg[] {
  const dk = dayKey(new Date(now)); const r = mulberry32(hashStr(clubId + dk));
  const members = bots.filter((b) => b.club === clubId);
  if (!members.length) return [];
  const start = new Date(now); start.setHours(8, 0, 0, 0);
  const out: ChatMsg[] = [];
  for (let i = 0; i < 6; i++) {
    const at = start.getTime() + Math.floor(r() * 14 * 3600000);
    if (at > now) continue;
    const b = pick(r, members);
    const emo = r() < 0.35;
    out.push({ id: clubId + dk + i, club: clubId, uid: b.uid, t: emo ? 'emote' : 'frase', v: emo ? pick(r, ['em_hola', 'em_gg', 'em_fuego']) : pick(r, FRASES), at });
  }
  return out;
}

// Retos que los bots lanzan al jugador (uno cada ~día)
export function botChallengesFor(uid: string, bots: PublicProfile[], now = Date.now()): Challenge[] {
  const dk = dayKey(new Date(now)); const r = mulberry32(hashStr(uid + 'bc' + dk));
  const b = pick(r, bots); const g = pick(r, PLAYABLES);
  const at = new Date(now); at.setHours(9 + Math.floor(r() * 3), Math.floor(r() * 60), 0, 0);
  if (at.getTime() > now) return [];
  const id = 'bc_' + uid.slice(0, 6) + dk;
  return [{ id, from: b.uid, to: uid, game: g.id, seed: hashStr(id) % 1e9, s: botScore(b, g.id, 'C' + id), at: at.getTime(), msg: pick(r, ['¿Te atreves?', 'Supera esto 😏', 'Revancha cuando quieras']) }];
}
