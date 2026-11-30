import { DNA, sanitizeDNA } from './dna';
import { ITEMS, ITEM, Slot, SKIN_NAMES, HAIR_C_NAMES, CLOTH_NAMES, SKIN, HAIR_C, CLOTH } from './catalog';

// «La IA elige las piezas, no dibuja». El resultado siempre es un ADN válido y animable.
const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const HAIR_WORDS: [RegExp, number][] = [
  [/pelirroj|pelo rojo|roja de pelo/, 6], [/rubi[oa]|pelo amarillo/, 5], [/castan[oa] claro|cobriz/, 3], [/castan/, 2], [/moren[oa]|pelo negro|negro de pelo/, 0],
  [/canos|gris|pelo blanco|plateado/, 8], [/pelo azul/, 10], [/pelo rosa/, 11], [/pelo verde/, 12], [/pelo morado|pelo lila/, 13], [/pelo naranja/, 7],
];
const SKIN_WORDS: [RegExp, number][] = [[/muy clara|palid/, 0], [/piel clara|blanc[oa] de piel/, 1], [/piel morena|moren[oa] de piel|bronce/, 4], [/piel oscura|negr[oa] de piel/, 6], [/piel media/, 3]];
const COLOR_WORDS: [RegExp, number][] = CLOTH_NAMES.map((n, i) => [new RegExp(n.slice(0, -1)), i] as [RegExp, number]);

export function localPick(text: string, owned: Set<string>, base: DNA): { dna: DNA; notes: string[] } {
  const t = norm(text);
  const d: any = JSON.parse(JSON.stringify(base));
  const notes: string[] = [];
  for (const [re, i] of HAIR_WORDS) if (re.test(t)) { d.hairColor = i; break; }
  for (const [re, i] of SKIN_WORDS) if (re.test(t)) { d.skin = i; break; }
  const slots: Slot[] = ['hair', 'eyes', 'brows', 'mouth', 'extra', 'top', 'bottom', 'shoes', 'hat', 'glasses', 'acc'];
  for (const slot of slots) {
    let best: string | null = null, bestScore = 0;
    for (const it of ITEMS) {
      if (it.slot !== slot || !it.tags || it.pass) continue;
      const score = it.tags.split(' ').filter((w) => w.length > 3 && t.includes(norm(w))).length;
      if (score > bestScore) { best = it.id; bestScore = score; }
    }
    if (best) {
      if (owned.has(best)) d[slot] = best; else notes.push(`«${ITEM[best].name}» está en el Bazar`);
      // color de la prenda: «sudadera roja»
      if (['top', 'bottom', 'shoes', 'hat'].includes(slot)) {
        const name = norm(ITEM[best].name.split(' ')[0]);
        const idx = t.indexOf(name.slice(0, 5));
        if (idx >= 0) {
          const after = t.slice(idx, idx + 30);
          for (const [re, ci] of COLOR_WORDS) if (re.test(after)) { d[slot === 'top' ? 'topColor' : slot + 'Color'] = ci; break; }
        }
      }
    }
  }
  if (/gafas/.test(t) && d.glasses === 'l_ninguna' && owned.has('l_redondas')) d.glasses = 'l_redondas';
  if (/sin gafas/.test(t)) d.glasses = 'l_ninguna';
  if (/sin barba|afeitad/.test(t)) d.extra = 'x_ninguno';
  if (/cara (redonda)/.test(t)) d.face = 'round';
  if (/cara (alargada|ovalada)/.test(t)) d.face = 'oval';
  if (/cara (cuadrada)/.test(t)) d.face = 'square';
  return { dna: sanitizeDNA(d), notes };
}

export function catalogForPrompt(owned: Set<string>) {
  const by: Record<string, string[]> = {};
  for (const it of ITEMS) if (owned.has(it.id) && ['hair', 'eyes', 'brows', 'mouth', 'extra', 'top', 'bottom', 'shoes', 'hat', 'glasses', 'acc'].includes(it.slot)) (by[it.slot] ||= []).push(`${it.id} (${it.name}${it.tags ? ': ' + it.tags : ''})`);
  return by;
}

// Con Claude (capacidad sample del artefacto). Si no está disponible, se usa localPick.
export async function claudePick(sample: any, text: string, owned: Set<string>, base: DNA, image?: Blob): Promise<{ dna: DNA; notes: string[] }> {
  const cat = catalogForPrompt(owned);
  const prompt = `Eres el creador de avatares de KITTGAMES HUB. Elige piezas de un catálogo cerrado para que el avatar se parezca a la descripción${image ? ' y a la foto (fíjate solo en rasgos generales: color y forma del pelo, tono de piel aproximado, gafas, barba, ropa; no identifiques a nadie)' : ''}.
Descripción del jugador: """${text.slice(0, 600)}"""
Devuelve SOLO un objeto JSON con estas claves (usa índices y ids exactos del catálogo):
skin (0-${SKIN.length - 1}: ${SKIN_NAMES.join(', ')}), face ("round"|"oval"|"square"), hairColor (0-${HAIR_C.length - 1}: ${HAIR_C_NAMES.join(', ')}), eyeColor (0-5: marrón, azul, verde, gris, violeta, rojo),
topColor, top2, bottomColor, shoesColor, hatColor (0-${CLOTH.length - 1}: ${CLOTH_NAMES.join(', ')}),
y una pieza por hueco: ${Object.entries(cat).map(([k, v]) => `${k}: [${v.join('; ')}]`).join('\n')}
Añade "notes": lista corta en español de lo que no has podido reflejar.`;
  const opts: any = { modelTier: 'quick' };
  if (image) opts.images = [image];
  const out = await sample.json(prompt, opts);
  const merged = sanitizeDNA({ ...base, ...(out || {}), car: base.car, frame: base.frame, bg: base.bg });
  // nunca equipar algo que no tiene
  for (const k of ['hair', 'eyes', 'brows', 'mouth', 'extra', 'top', 'bottom', 'shoes', 'hat', 'glasses', 'acc'] as const) if (!owned.has((merged as any)[k])) (merged as any)[k] = (base as any)[k];
  const notes = Array.isArray(out?.notes) ? out.notes.filter((n: any) => typeof n === 'string').slice(0, 4) : [];
  return { dna: merged, notes };
}
