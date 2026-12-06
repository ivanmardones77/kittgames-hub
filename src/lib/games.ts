// Registro de juegos. Los playables vienen de Playable Studio y hablan con el hub por el puente KGH.
import { FORGE_GAMES } from './forge-games'; /*forge*/
export type GameKind = 'playable' | 'casino';
export type AvatarMode = 'personaje' | 'coche' | 'pixel' | 'mascota' | 'ficha' | 'mc';
export interface GameDef {
  id: string; name: string; kind: GameKind; avatarMode: AvatarMode; unlockLevel: number; unlockGems: number;
  color: string; ink: string; serial: string; tagline: string; how: string;
  par: number; // puntuación «buena» de referencia (ligas y recompensas)
  maxRate: number; maxScore: number; minMs: number; // antitrampas: puntos por segundo creíbles, máximo absoluto y duración mínima
  src?: string; forge?: boolean; /*forge*/ // juegos de MundiCash: HTML propio en public/mc/<id>.html (gráficos originales, sin avatar)
}
export const GAMES: GameDef[] = [
  { id: 'kitt-run', name: 'KITT RUN', kind: 'playable', avatarMode: 'personaje', unlockLevel: 1, unlockGems: 0, color: '#E8B71A', ink: '#131210', serial: 'KG-101', tagline: 'Corre con tu avatar', how: 'Toca para saltar, doble toque para doble salto. Coge monedas y esquiva cajas.', par: 1500, maxRate: 120, maxScore: 60000, minMs: 3000 },
  { id: 'turbo-kitt', name: 'TURBO KITT', kind: 'playable', avatarMode: 'coche', unlockLevel: 1, unlockGems: 0, color: '#2B45D8', ink: '#FFF6EC', serial: 'KG-102', tagline: 'Tu coche, tus vinilos', how: 'Desliza o toca a los lados para cambiar de carril. Adelanta y coge turbo.', par: 2000, maxRate: 160, maxScore: 80000, minMs: 3000 },
  { id: 'torre-kitt', name: 'TORRE KITT', kind: 'playable', avatarMode: 'personaje', unlockLevel: 2, unlockGems: 15, color: '#F2A0A0', ink: '#131210', serial: 'KG-103', tagline: 'Apila sin caerte', how: 'Toca para soltar el bloque. Cuanto más exacto, más grande sigue la torre.', par: 30, maxRate: 2.5, maxScore: 400, minMs: 2000 },
  { id: 'pixel-salto', name: 'PIXEL SALTO', kind: 'playable', avatarMode: 'pixel', unlockLevel: 3, unlockGems: 20, color: '#1F6B45', ink: '#FFF6EC', serial: 'KG-104', tagline: 'Tu avatar en 8 bits', how: 'Inclina con el dedo a izquierda o derecha. Sube rebotando en las plataformas.', par: 3000, maxRate: 200, maxScore: 100000, minMs: 3000 },
  { id: 'bloques-kitt', name: 'BLOQUES KITT', kind: 'playable', avatarMode: 'mascota', unlockLevel: 4, unlockGems: 25, color: '#C9A7E8', ink: '#131210', serial: 'KG-105', tagline: 'Puzle 8x8 con tus colores', how: 'Arrastra las piezas al tablero. Completa filas o columnas para borrarlas.', par: 800, maxRate: 60, maxScore: 50000, minMs: 5000 },
  { id: 'orbita-kitt', name: 'ÓRBITA KITT', kind: 'playable', avatarMode: 'mascota', unlockLevel: 2, unlockGems: 15, color: '#5B21B6', ink: '#FFF6EC', serial: 'KG-106', tagline: 'Salta de planeta en planeta', how: 'Toca para salir disparado de tu órbita. Atrapa el siguiente planeta, coge estrellas y esquiva asteroides. ¡El vacío sube!', par: 2000, maxRate: 330, maxScore: 80000, minMs: 3000 },
  { id: 'kitt-surf', name: 'KITT SURF', kind: 'playable', avatarMode: 'personaje', unlockLevel: 3, unlockGems: 20, color: '#0EA5B7', ink: '#131210', serial: 'KG-107', tagline: 'Saltos, volteretas y la ola gigante', how: 'Mantén para agacharte y coger fuerza, suelta en lo amarillo para saltar. En el aire, mantén para dar volteretas y suelta para enderezarte. Cae recto en lo verde: ¡PERFECTO! Tres seguidos = FIEBRE ×2.', par: 3000, maxRate: 300, maxScore: 80000, minMs: 3000 },
  { id: 'kitt-beat', name: 'KITT BEAT', kind: 'playable', avatarMode: 'mascota', unlockLevel: 3, unlockGems: 20, color: '#7C3AED', ink: '#FFF6EC', serial: 'KG-108', tagline: 'Ritmo a cuatro columnas', how: 'Toca la columna justo cuando la nota llegue al círculo. Cada diez aciertos seguidos suben el multiplicador. Si fallas mucho, se acaba la energía.', par: 12000, maxRate: 1100, maxScore: 400000, minMs: 6000 },
  { id: 'mini-golf-kitt', name: 'MINI GOLF KITT', kind: 'playable', avatarMode: 'mascota', unlockLevel: 2, unlockGems: 15, color: '#2F8F4E', ink: '#FFF6EC', serial: 'KG-109', tagline: 'Nueve hoyos, tu cara de bola', how: 'Arrastra hacia atrás y suelta, como un tirachinas: cuanto más estires, más fuerte. Esquiva agua y arena, y mete la bola en el hoyo con pocos golpes.', par: 1500, maxRate: 180, maxScore: 4500, minMs: 8000 },
  { id: 'serpiente-kitt', name: 'SERPIENTE KITT', kind: 'playable', avatarMode: 'mascota', unlockLevel: 1, unlockGems: 0, color: '#14B8A6', ink: '#131210', serial: 'KG-110', tagline: 'La clásica, con tu cara de cabeza', how: 'Desliza para girar, o toca a la izquierda o la derecha. Come manzanas, atrapa la estrella dorada (FIEBRE ×2) y no choques con muros, rocas ni contigo.', par: 400, maxRate: 200, maxScore: 60000, minMs: 3000 },
  { id: 'kitt-gancho', name: 'KITT GANCHO', kind: 'playable', avatarMode: 'mascota', unlockLevel: 2, unlockGems: 15, color: '#9333EA', ink: '#FFF6EC', serial: 'KG-111', tagline: 'Columpiate sobre la lava', how: 'Mantén pulsado para agarrarte al gancho verde y suelta cuando la cuerda se ponga verde para salir disparado. Coge monedas, esquiva minas y no caigas a la lava.', par: 600, maxRate: 260, maxScore: 60000, minMs: 3000 },
  { id: 'bingo', name: 'BINGO 90', kind: 'casino', avatarMode: 'ficha', unlockLevel: 5, unlockGems: 40, color: '#E5391B', ink: '#FFF6EC', serial: 'MJ-201', tagline: 'Línea y bingo contra la sala', how: 'Compra cartones con monedas. Se marcan al cantar. Línea y bingo pagan premio.', par: 0, maxRate: 0, maxScore: 0, minMs: 0 },
  { id: 'slots', name: 'SLOTS KITT', kind: 'casino', avatarMode: 'mascota', unlockLevel: 6, unlockGems: 50, color: '#F5C542', ink: '#131210', serial: 'MJ-202', tagline: 'Tu avatar es el comodín', how: '5 rodillos, 10 líneas. Tu cara es el comodín y sustituye a todo.', par: 0, maxRate: 0, maxScore: 0, minMs: 0 },
  { id: 'parchis', name: 'PARCHÍS', kind: 'casino', avatarMode: 'ficha', unlockLevel: 8, unlockGems: 60, color: '#0EA5B7', ink: '#131210', serial: 'MJ-203', tagline: 'Fichas con tu cara', how: 'Saca con 5, come y cuenta 20, llega a casa y cuenta 10. Gana el primero con sus fichas en casa.', par: 0, maxRate: 0, maxScore: 0, minMs: 0 },
  { id: 'poker', name: 'PÓKER', kind: 'casino', avatarMode: 'mascota', unlockLevel: 10, unlockGems: 80, color: '#131210', ink: '#EDE7D8', serial: 'MJ-204', tagline: 'Jotas o mejor', how: 'Póker de vídeo. Reparte, guarda las cartas que quieras y cambia el resto. Paga según la jugada.', par: 0, maxRate: 0, maxScore: 0, minMs: 0 },
  // MundiCash (kittgames.github.io/mundicash-juegos): sus 10 juegos con sus gráficos originales
  { id: 'mc-block', name: 'BLOCK PUZZLE 3D', kind: 'playable', avatarMode: 'mc', unlockLevel: 1, unlockGems: 0, color: '#2F5FA6', ink: '#FFFFFF', serial: 'MC-301', tagline: 'Encaja y limpia líneas', how: 'Arrastra las piezas al tablero y completa filas y columnas.', par: 1500, maxRate: 375, maxScore: 60000, minMs: 3000, src: 'block' },
  { id: 'mc-slot', name: 'SLOT CRUSH 3D', kind: 'playable', avatarMode: 'mc', unlockLevel: 1, unlockGems: 0, color: '#8E5BD6', ink: '#FFFFFF', serial: 'MC-302', tagline: 'Tira y combina', how: 'Gira el slot y haz combos para sumar puntos en cada ronda.', par: 3000, maxRate: 750, maxScore: 120000, minMs: 3000, src: 'slot' },
  { id: 'mc-bubble', name: 'BUBBLE POP 3D', kind: 'playable', avatarMode: 'mc', unlockLevel: 1, unlockGems: 0, color: '#1FB5A8', ink: '#FFFFFF', serial: 'MC-303', tagline: 'Dispara y explota', how: 'Apunta y dispara burbujas: junta tres del mismo color.', par: 1200, maxRate: 300, maxScore: 48000, minMs: 3000, src: 'bubble' },
  { id: 'mc-words', name: 'PALABRAS 3D', kind: 'playable', avatarMode: 'mc', unlockLevel: 1, unlockGems: 0, color: '#F28C28', ink: '#FFFFFF', serial: 'MC-304', tagline: 'Forma palabras', how: 'Une letras para formar palabras antes de que acabe el tiempo.', par: 800, maxRate: 200, maxScore: 32000, minMs: 3000, src: 'words' },
  { id: 'mc-race', name: 'NEON SPEED 3D', kind: 'playable', avatarMode: 'mc', unlockLevel: 1, unlockGems: 0, color: '#E5484D', ink: '#FFFFFF', serial: 'MC-305', tagline: 'Carrera neón', how: 'Cambia de carril, esquiva el tráfico y coge turbo.', par: 1800, maxRate: 450, maxScore: 72000, minMs: 3000, src: 'race' },
  { id: 'mc-suika', name: 'SUIKA FRUTAS 3D', kind: 'playable', avatarMode: 'mc', unlockLevel: 1, unlockGems: 0, color: '#E08A10', ink: '#FFFFFF', serial: 'MC-306', tagline: 'Fusiona frutas', how: 'Suelta frutas: dos iguales se fusionan en una mayor.', par: 1600, maxRate: 400, maxScore: 64000, minMs: 3000, src: 'suika' },
  { id: 'mc-helix', name: 'HELIX SMASH 3D', kind: 'playable', avatarMode: 'mc', unlockLevel: 1, unlockGems: 0, color: '#3B8FE0', ink: '#FFFFFF', serial: 'MC-307', tagline: 'Baja la torre', how: 'Gira la torre y rompe plataformas sin tocar las negras.', par: 1400, maxRate: 350, maxScore: 56000, minMs: 3000, src: 'helix' },
  { id: 'mc-hexa', name: 'HEXA SORT 3D', kind: 'playable', avatarMode: 'mc', unlockLevel: 1, unlockGems: 0, color: '#5B2C8F', ink: '#FFFFFF', serial: 'MC-308', tagline: 'Ordena hexágonos', how: 'Apila los hexágonos por colores para limpiar el tablero.', par: 1500, maxRate: 375, maxScore: 60000, minMs: 3000, src: 'hexa' },
  { id: 'mc-knife', name: 'DART RUSH 3D', kind: 'playable', avatarMode: 'mc', unlockLevel: 1, unlockGems: 0, color: '#C99A1E', ink: '#FFFFFF', serial: 'MC-309', tagline: 'Clava los dardos', how: 'Lanza dardos a la diana giratoria sin chocar con otros.', par: 1200, maxRate: 300, maxScore: 48000, minMs: 3000, src: 'knife' },
  { id: 'mc-crowd', name: 'CROWD RUNNER 3D', kind: 'playable', avatarMode: 'mc', unlockLevel: 1, unlockGems: 0, color: '#00B72D', ink: '#FFFFFF', serial: 'MC-310', tagline: 'Haz crecer tu escuadrón', how: 'Pasa por las puertas buenas y supera a los rivales.', par: 1700, maxRate: 425, maxScore: 68000, minMs: 3000, src: 'crowd' },
];
GAMES.push(...FORGE_GAMES); /*forge*/
export const GAME = Object.fromEntries(GAMES.map((g) => [g.id, g])) as Record<string, GameDef>;
export const PLAYABLES = GAMES.filter((g) => g.kind === 'playable');
export const AVATAR_MODE_LABEL: Record<AvatarMode, string> = { personaje: 'Tu avatar completo', coche: 'Tu coche personalizado', pixel: 'Tu avatar en pixel', mascota: 'Tu avatar como mascota', ficha: 'Tu cara en la ficha', mc: 'Gráficos 3D' };

export interface RunReport { game: string; score: number; durationMs: number; inputs: number; seed: number; stats?: Record<string, number> }

// Antitrampas del prototipo: comprobación de verosimilitud. En producción, el servidor repite la partida con la semilla y las entradas.
export function verifyRun(r: RunReport): { ok: boolean; reason?: string } {
  const g = GAME[r.game];
  if (!g || g.kind !== 'playable') return { ok: false, reason: 'juego desconocido' };
  if (!Number.isFinite(r.score) || r.score < 0) return { ok: false, reason: 'puntuación no válida' };
  if (r.score > g.maxScore) return { ok: false, reason: 'por encima del máximo' };
  if (r.score > 0 && r.durationMs < g.minMs) return { ok: false, reason: `partida demasiado corta (mínimo ${Math.ceil(g.minMs / 1000)} s)` };
  if (r.score > (g.maxRate * r.durationMs) / 1000 + g.par * 0.2) return { ok: false, reason: 'ritmo de puntos imposible' };
  if (r.score > g.par * 0.5 && r.inputs < 2) return { ok: false, reason: 'sin entradas del jugador' };
  return { ok: true };
}
