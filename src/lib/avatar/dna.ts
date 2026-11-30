import { ITEM, SKIN, HAIR_C, EYE_C, CLOTH, BG, PAINT, bySlot, Slot } from './catalog';
import { mulberry32, pick, randInt } from '../rng';

// «ADN del avatar»: todo lo que hace falta para dibujarlo en cualquier juego.
export interface CarDNA { body: string; paint: number; paint2: number; decal: string; wheels: string }
export interface DNA {
  v: 1; skin: number; face: 'round' | 'oval' | 'square';
  hair: string; hairColor: number; eyes: string; eyeColor: number; brows: string; mouth: string; extra: string;
  top: string; topColor: number; top2: number; bottom: string; bottomColor: number; shoes: string; shoesColor: number;
  hat: string; hatColor: number; glasses: string; acc: string; frame: string; bg: number; car: CarDNA;
}

export const DEFAULT_DNA: DNA = {
  v: 1, skin: 2, face: 'round', hair: 'h_corto', hairColor: 2, eyes: 'e_grande', eyeColor: 0, brows: 'b_normal', mouth: 'm_sonrisa', extra: 'x_ninguno',
  top: 't_sudadera', topColor: 0, top2: 7, bottom: 'p_vaqueros', bottomColor: 2, shoes: 's_zapatillas', shoesColor: 7,
  hat: 'g_ninguno', hatColor: 6, glasses: 'l_ninguna', acc: 'a_ninguno', frame: 'f_liso', bg: 0,
  car: { body: 'c_deportivo', paint: 0, paint2: 4, decal: 'd_rayas', wheels: 'w_negras' },
};

const SLOT_OF: Record<string, Slot> = { hair: 'hair', eyes: 'eyes', brows: 'brows', mouth: 'mouth', extra: 'extra', top: 'top', bottom: 'bottom', shoes: 'shoes', hat: 'hat', glasses: 'glasses', acc: 'acc', frame: 'frame' };
const clampIdx = (n: unknown, len: number, d: number) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < len ? n : d);
const okItem = (id: unknown, slot: Slot, d: string) => (typeof id === 'string' && ITEM[id] && ITEM[id].slot === slot ? id : d);

// El ADN de otros jugadores llega de la base de datos compartida: se valida contra el catálogo.
export function sanitizeDNA(x: any): DNA {
  const d = DEFAULT_DNA; const o: any = x && typeof x === 'object' ? x : {};
  const r: any = { v: 1 };
  r.skin = clampIdx(o.skin, SKIN.length, d.skin);
  r.face = ['round', 'oval', 'square'].includes(o.face) ? o.face : d.face;
  for (const k of Object.keys(SLOT_OF)) r[k] = okItem(o[k], SLOT_OF[k], (d as any)[k]);
  r.hairColor = clampIdx(o.hairColor, HAIR_C.length, d.hairColor);
  r.eyeColor = clampIdx(o.eyeColor, EYE_C.length, d.eyeColor);
  for (const k of ['topColor', 'top2', 'bottomColor', 'shoesColor', 'hatColor']) r[k] = clampIdx(o[k], CLOTH.length, (d as any)[k]);
  r.bg = clampIdx(o.bg, BG.length, d.bg);
  const c = o.car && typeof o.car === 'object' ? o.car : {};
  r.car = { body: okItem(c.body, 'carBody', d.car.body), paint: clampIdx(c.paint, PAINT.length, d.car.paint), paint2: clampIdx(c.paint2, PAINT.length, d.car.paint2), decal: okItem(c.decal, 'carDecal', d.car.decal), wheels: okItem(c.wheels, 'carWheels', d.car.wheels) };
  return r as DNA;
}

// Avatar aleatorio (bots y botón «sorpréndeme»). onlyBase: solo piezas gratuitas.
export function randomDNA(seed: number, onlyBase = true): DNA {
  const r = mulberry32(seed);
  const p = (s: Slot) => { const list = bySlot(s).filter((i) => !i.pass && (!onlyBase || i.rarity === 'base' || r() < 0.25)); return pick(r, list).id; };
  const noneBias = (s: Slot, none: string, prob: number) => (r() < prob ? none : p(s));
  return sanitizeDNA({
    skin: randInt(r, 0, SKIN.length - 1), face: pick(r, ['round', 'oval', 'square']),
    hair: p('hair'), hairColor: randInt(r, 0, 9), eyes: p('eyes'), eyeColor: randInt(r, 0, EYE_C.length - 1), brows: p('brows'), mouth: p('mouth'),
    extra: noneBias('extra', 'x_ninguno', 0.5), top: p('top'), topColor: randInt(r, 0, CLOTH.length - 1), top2: randInt(r, 0, CLOTH.length - 1),
    bottom: p('bottom'), bottomColor: randInt(r, 0, CLOTH.length - 1), shoes: p('shoes'), shoesColor: randInt(r, 0, CLOTH.length - 1),
    hat: noneBias('hat', 'g_ninguno', 0.55), hatColor: randInt(r, 0, CLOTH.length - 1), glasses: noneBias('glasses', 'l_ninguna', 0.65), acc: noneBias('acc', 'a_ninguno', 0.6),
    frame: noneBias('frame', 'f_liso', 0.6), bg: randInt(r, 0, BG.length - 1),
    car: { body: p('carBody'), paint: randInt(r, 0, PAINT.length - 1), paint2: randInt(r, 0, PAINT.length - 1), decal: p('carDecal'), wheels: p('carWheels') },
  });
}

// Piezas de pago que lleva puestas un ADN (para comprobar que el jugador las tiene).
export function dnaItemIds(d: DNA): string[] {
  return [d.hair, d.eyes, d.brows, d.mouth, d.extra, d.top, d.bottom, d.shoes, d.hat, d.glasses, d.acc, d.frame, d.car.body, d.car.decal, d.car.wheels];
}
