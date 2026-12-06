// Clubs de la comunidad simulada (sin dependencias: también los usa el Worker para nombrar el club en los avisos).
import type { ClubDef } from './model';
export const BOT_CLUBS: ClubDef[] = [
  { id: 'c_toros', name: 'Los Toros', color: 5, emblem: 'T', founder: 'bot', motto: 'Embestimos los rankings' },
  { id: 'c_pixel', name: 'Pixel Gang', color: 2, emblem: 'P', founder: 'bot', motto: '8 bits, 0 excusas' },
  { id: 'c_neon', name: 'Neón FC', color: 3, emblem: 'N', founder: 'bot', motto: 'Brillamos de noche' },
  { id: 'c_meigas', name: 'Las Meigas', color: 1, emblem: 'M', founder: 'bot', motto: 'Haberlas, haylas' },
];
