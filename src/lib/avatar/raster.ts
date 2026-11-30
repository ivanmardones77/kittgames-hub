import { DNA } from './dna';
import { LAYERS, BASE, BASE_SKIN, SKIN_REF, W, H, Layer } from './layers';
import { RUN_LAYERS, RUN_BASE, RUN_BASE_SKIN } from './layers_run';
import { RUNB_LAYERS, RUNB_BASE, RUNB_BASE_SKIN } from './layers_runb';
import { RUNP_LAYERS, RUNP_BASE, RUNP_BASE_SKIN } from './layers_runp';
import { JUMP_LAYERS, JUMP_BASE, JUMP_BASE_SKIN } from './layers_jump';
import { BACK_LAYERS, BACK_BASE, BACK_BASE_SKIN } from './layers_back';
import { EXPR } from './expr';
import { SKIN, HAIR_C, CLOTH, BG, PAINT } from './catalog';
import CAR_DEP from '../../assets/art/car_deportivo.webp';
import CAR_CLA from '../../assets/art/car_clasico.webp';
import CAR_BUG from '../../assets/art/car_buggy.webp';
import CAR_F1 from '../../assets/art/car_f1.webp';
const WHEELS = import.meta.glob('../../assets/art/car_*_w?.webp', { eager: true, import: 'default' }) as Record<string, string>;
const wheelSrc = (body: string, w: string) => WHEELS[`../../assets/art/car_${body.replace('c_', '')}_${w === 'w_doradas' ? 'wg' : 'wn'}.webp`];

// Compositor del avatar «pro»: piezas pintadas con IA, teñidas con los colores del ADN.
const imgCache = new Map<string, Promise<HTMLImageElement>>();
function img(src: string) {
  if (!imgCache.has(src)) imgCache.set(src, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));
  return imgCache.get(src)!;
}
const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Tiñe una capa clara (gris casi blanco) multiplicando por el color; los colores muy oscuros se levantan un poco para no perder volumen.
function tinted(im: HTMLImageElement, color: [number, number, number], ref = [222, 222, 222]) {
  const c = canvas(im.width, im.height); const x = c.getContext('2d')!;
  x.drawImage(im, 0, 0);
  const k = color.map((v, i) => Math.max(42, Math.min(255, Math.round((v * 255) / ref[i]))));
  x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${k[0]},${k[1]},${k[2]})`; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
  return c;
}
function tintColor(d: DNA, t: Layer['t']): [number, number, number] | null {
  switch (t) {
    case 'hair': return hex(HAIR_C[d.hairColor]) as any;
    case 'top': return hex(CLOTH[d.topColor]) as any;
    case 'top2': return hex(CLOTH[d.top2]) as any;
    case 'bottom': return hex(CLOTH[d.bottomColor]) as any;
    case 'shoes': return hex(CLOTH[d.shoesColor]) as any;
    case 'hat': return hex(CLOTH[d.hatColor]) as any;
    default: return null;
  }
}

const bodyCache = new Map<string, Promise<HTMLCanvasElement>>();
const bodyKey = (d: DNA) => [d.eyes, d.brows, d.mouth, d.skin, d.hair, d.hairColor, d.extra, d.top, d.topColor, d.top2, d.bottom, d.bottomColor, d.shoes, d.shoesColor, d.hat, d.hatColor, d.glasses, d.acc].join('|');

export type BodyPose = 'front' | 'run' | 'runb' | 'runp' | 'jump' | 'back';
// Cada pose tiene su cuerpo base y sus piezas de cuerpo. En las poses de perfil la cabeza (pelo, gorro, gafas, barba)
// se reutiliza del kit «run» con una transformación (la cabeza de la pose de paso está algo girada y más grande).
type HeadXf = { s: number; r: number; dx: number; dy: number } | null;
const POSES: Record<BodyPose, { set: Record<string, Layer>; base: string; skin: string; head?: Record<string, Layer>; xf?: HeadXf }> = {
  front: { set: LAYERS, base: BASE, skin: BASE_SKIN },
  run: { set: RUN_LAYERS, base: RUN_BASE, skin: RUN_BASE_SKIN },
  runb: { set: RUNB_LAYERS, base: RUNB_BASE, skin: RUNB_BASE_SKIN, head: RUN_LAYERS, xf: null },
  runp: { set: RUNP_LAYERS, base: RUNP_BASE, skin: RUNP_BASE_SKIN, head: RUN_LAYERS, xf: { s: 1.04, r: 6, dx: 1, dy: 5 } },
  jump: { set: JUMP_LAYERS, base: JUMP_BASE, skin: JUMP_BASE_SKIN, head: RUN_LAYERS, xf: null },
  back: { set: BACK_LAYERS, base: BACK_BASE, skin: BACK_BASE_SKIN },
};
const isHead = (id: string) => /^[hglx]_/.test(id);
export function composeBody(d: DNA, pose: BodyPose = 'front'): Promise<HTMLCanvasElement> {
  const k = bodyKey(d) + pose;
  if (!bodyCache.has(k)) bodyCache.set(k, buildBody(d, pose));
  return bodyCache.get(k)!;
}

// piel teñida: multiplica por el tono del ADN respecto al tono de referencia de las imágenes
function skinTinted(im: CanvasImageSource, w: number, h: number, d: DNA) {
  const target = hex(SKIN[d.skin]); const k = target.map((v, i) => Math.min(255, Math.round((v * 255) / SKIN_REF[i])));
  const sk = canvas(w, h); const sx = sk.getContext('2d')!;
  sx.drawImage(im, 0, 0, w, h); sx.globalCompositeOperation = 'multiply'; sx.fillStyle = `rgb(${k[0]},${k[1]},${k[2]})`; sx.fillRect(0, 0, w, h);
  sx.globalCompositeOperation = 'destination-in'; sx.drawImage(im, 0, 0, w, h);
  return sk;
}

async function buildBody(d: DNA, pose: BodyPose = 'front') {
  const c = canvas(W, H); const x = c.getContext('2d')!;
  const P = POSES[pose];
  const pick = (id: string): { L: Layer; xf: boolean } | null => {
    if (P.head && isHead(id)) return P.head[id] ? { L: P.head[id], xf: !!P.xf } : null;
    return P.set[id] ? { L: P.set[id], xf: false } : null;
  };
  const ids = [d.acc, d.extra === 'x_perilla' ? 'x_barba' : d.extra, d.bottom, d.shoes, d.top, d.hair, d.glasses, d.hat];
  const layers = ids.map((id) => ({ id, p: pick(id) })).filter((l) => l.p).map((l) => ({ id: l.id, L: l.p!.L, xf: l.p!.xf })).sort((a, b) => a.L.z - b.L.z);
  const back = layers.filter((l) => l.L.z === 0), front = layers.filter((l) => l.L.z > 0);
  const draw = async (id: string, L: Layer, xf: boolean) => {
    const im = await img(L.src); const col = tintColor(d, L.t);
    x.save();
    x.globalAlpha = d.extra === 'x_perilla' && id === 'x_barba' ? 0.4 : 1;
    if (xf && P.xf) { const t = P.xf, cx = 256, cy = 200; x.translate(cx + t.dx, cy + t.dy); x.rotate((t.r * Math.PI) / 180); x.scale(t.s, t.s); x.translate(-cx, -cy); }
    x.drawImage(col ? tinted(im, col) : im, L.x, L.y, L.w, L.h);
    x.restore();
  };
  for (const l of back) await draw(l.id, l.L, l.xf);
  // cuerpo base + piel teñida
  const [base, skin] = await Promise.all([img(P.base), img(P.skin)]);
  x.drawImage(base, 0, 0, W, H);
  x.drawImage(skinTinted(skin, W, H, d), 0, 0);
  // expresión de la cara (solo de frente): cejas, ojos y boca
  if (pose === 'front') for (const id of [d.brows, d.eyes, d.mouth]) {
    const E = EXPR[id]; if (!E) continue;
    const [f, sk] = await Promise.all([img(E.src), img(E.skin)]);
    x.drawImage(skinTinted(sk, E.w, E.h, d), E.x, E.y, E.w, E.h);
    x.drawImage(f, E.x, E.y, E.w, E.h);
  }
  if (pose !== 'front') { for (const l of front) await draw(l.id, l.L, l.xf); return c; }
  // detalles dibujados (colorete y pecas)
  if (d.extra === 'x_colorete') { x.fillStyle = 'rgba(233,112,122,.35)'; x.beginPath(); x.ellipse(176, 262, 22, 12, 0, 0, 7); x.ellipse(336, 262, 22, 12, 0, 0, 7); x.fill(); }
  if (d.extra === 'x_pecas') { x.fillStyle = 'rgba(120,60,30,.55)'; for (const [px, py] of [[168, 252], [180, 262], [190, 250], [160, 266], [344, 252], [332, 262], [322, 250], [352, 266], [246, 246], [266, 246]]) { x.beginPath(); x.arc(px, py, 2.6, 0, 7); x.fill(); } }
  for (const l of front) await draw(l.id, l.L, l.xf);
  return c;
}

// Marco del retrato (fondo + patrón) dibujado en canvas
function frameBg(x: CanvasRenderingContext2D, d: DNA, w: number, h: number) {
  x.fillStyle = BG[d.bg]; x.fillRect(0, 0, w, h);
  const g = x.createRadialGradient(w / 2, h * 0.35, 4, w / 2, h * 0.4, w * 0.75); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(0,0,0,.15)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  switch (d.frame) {
    case 'f_rayas': x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = w / 18; for (let i = -10; i < 20; i++) { x.beginPath(); x.moveTo(i * w / 8, h); x.lineTo(i * w / 8 + h, 0); x.stroke(); } break;
    case 'f_cuadros': x.fillStyle = 'rgba(0,0,0,.1)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * w / 8, j * h / 8, w / 8, h / 8); break;
    case 'f_estrellas': x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 14; i++) { const sx = ((i * 37) % 100) / 100 * w, sy = ((i * 53) % 100) / 100 * h; x.beginPath(); x.arc(sx, sy, w / 70, 0, 7); x.fill(); } break;
    case 'f_fuego': { const f = x.createLinearGradient(0, h, 0, 0); f.addColorStop(0, '#E5391B'); f.addColorStop(0.5, 'rgba(249,115,22,.75)'); f.addColorStop(1, 'rgba(249,115,22,0)'); x.fillStyle = f; x.fillRect(0, 0, w, h); break; }
    case 'f_holo': { const f = x.createLinearGradient(0, 0, w, h); ['#C9A7E8', '#0EA5B7', '#A3E635', '#F2A0A0'].forEach((c, i) => f.addColorStop(i / 3, c)); x.fillStyle = f; x.fillRect(0, 0, w, h); break; }
    case 'f_pase': x.fillStyle = '#E5391B'; x.fillRect(0, 0, w, h); x.fillStyle = '#E8B71A'; x.beginPath(); x.moveTo(0, h * 0.7); x.lineTo(w, h * 0.3); x.lineTo(w, h * 0.45); x.lineTo(0, h * 0.85); x.fill(); break;
  }
}

export type Crop = 'full' | 'portrait' | 'bust';
const urlCache = new Map<string, Promise<string>>();
export function avatarImage(d: DNA, crop: Crop, frame: boolean, size = 256, pose: BodyPose = 'front'): Promise<string> {
  const key = bodyKey(d) + crop + frame + (frame ? d.bg + d.frame : '') + size + pose;
  if (!urlCache.has(key)) urlCache.set(key, (async () => {
    const body = await composeBody(d, pose);
    let sx = 0, sy = 0, sw = W, sh = H;
    if (crop === 'portrait') { sx = 96; sy = 0; sw = 320; sh = 320; }
    if (crop === 'bust') { sx = 56; sy = 0; sw = 400; sh = 400; }
    const ow = size, oh = Math.round((size * sh) / sw);
    const c = canvas(ow, oh); const x = c.getContext('2d')!;
    if (frame) frameBg(x, d, ow, oh);
    x.drawImage(body, sx, sy, sw, sh, 0, 0, ow, oh);
    return c.toDataURL(frame ? 'image/jpeg' : 'image/png', 0.9);
  })());
  return urlCache.get(key)!;
}

// Coche: carrocería pintada con IA + pintura del ADN + vinilo dibujado
const CARS: Record<string, string> = { c_deportivo: CAR_DEP, c_clasico: CAR_CLA, c_buggy: CAR_BUG, c_f1: CAR_F1 };
const carCache = new Map<string, Promise<string>>();
export function carImage(d: DNA, level = 1): Promise<string> {
  const c0 = d.car; const key = JSON.stringify(c0) + level;
  if (!carCache.has(key)) carCache.set(key, (async () => {
    const im = await img(CARS[c0.body] || CAR_DEP);
    const p = hex(PAINT[c0.paint]) as [number, number, number]; const p2 = PAINT[c0.paint2];
    const body = tinted(im, p, [225, 225, 225]);
    const w = im.width, h = im.height; const c = canvas(w, h); const x = c.getContext('2d')!;
    x.drawImage(body, 0, 0);
    // vinilo recortado a la carrocería
    const v = canvas(w, h); const vx = v.getContext('2d')!;
    vx.fillStyle = p2; vx.strokeStyle = p2;
    switch (c0.decal) {
      case 'd_rayas': vx.fillRect(w * 0.4, 0, w * 0.07, h); vx.fillRect(w * 0.53, 0, w * 0.07, h); break;
      case 'd_numero': vx.fillStyle = '#fff'; vx.beginPath(); vx.arc(w / 2, h * 0.72, w * 0.14, 0, 7); vx.fill(); vx.fillStyle = '#131210'; vx.font = `900 ${Math.round(w * 0.17)}px Archivo, Montserrat, sans-serif`; vx.textAlign = 'center'; vx.textBaseline = 'middle'; vx.fillText(String(Math.min(99, level)), w / 2, h * 0.725); break;
      case 'd_rayo': vx.beginPath(); vx.moveTo(w * 0.58, h * 0.05); vx.lineTo(w * 0.36, h * 0.32); vx.lineTo(w * 0.5, h * 0.32); vx.lineTo(w * 0.4, h * 0.52); vx.lineTo(w * 0.66, h * 0.25); vx.lineTo(w * 0.52, h * 0.25); vx.closePath(); vx.fill(); break;
      case 'd_cuadros': vx.fillStyle = '#131210'; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) vx.fillRect(w * 0.1 + i * w * 0.1, h * 0.08 + j * w * 0.1, w * 0.1, w * 0.1); break;
      case 'd_llamas': { const g = vx.createLinearGradient(0, 0, 0, h * 0.45); g.addColorStop(0, '#F97316'); g.addColorStop(1, 'rgba(229,57,27,0)'); vx.fillStyle = g; vx.beginPath(); vx.moveTo(w * 0.1, h * 0.4); for (let i = 0; i <= 8; i++) vx.lineTo(w * (0.1 + i * 0.1), i % 2 ? h * 0.05 : h * 0.22); vx.lineTo(w * 0.9, h * 0.4); vx.closePath(); vx.fill(); break; }
      case 'd_pase': vx.fillStyle = '#E8B71A'; vx.beginPath(); vx.moveTo(0, h * 0.3); vx.lineTo(w, h * 0.55); vx.lineTo(w, h * 0.65); vx.lineTo(0, h * 0.4); vx.fill(); break;
    }
    vx.globalCompositeOperation = 'destination-in'; vx.drawImage(im, 0, 0);
    x.globalAlpha = 0.85; x.drawImage(v, 0, 0); x.globalAlpha = 1;
    // ruedas especiales: capa pintada con IA (oro o neón) encima de la carrocería
    if (c0.wheels !== 'w_negras') { const ws = wheelSrc(c0.body, c0.wheels); if (ws) x.drawImage(await img(ws), 0, 0, w, h); }
    return c.toDataURL('image/png');
  })());
  return carCache.get(key)!;
}

// Coches del tráfico (cuerpos teñidos con colores al azar)
export async function trafficCars(): Promise<string[]> {
  const cols = ['#E8B71A', '#2B45D8', '#1F6B45', '#C9A7E8', '#F2A0A0', '#0EA5B7'];
  const bodies = [CAR_DEP, CAR_CLA, CAR_DEP, CAR_CLA, CAR_DEP, CAR_CLA];
  return Promise.all(bodies.map(async (b, i) => tinted(await img(b), hex(cols[i]) as any, [225, 225, 225]).toDataURL('image/png')));
}
