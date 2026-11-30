import { DNA } from './dna';
import { avatarSVG, carSVG, Pose } from './render';
import { SKIN, HAIR_C, CLOTH, PAINT } from './catalog';
import { composeBody, avatarImage, carImage } from './raster';

// Paquete de sprites que se envía a cada playable (contrato cfg.avatar del puente KGH).
export interface SpritePack {
  v: 1; name: string; level: number;
  palette: { skin: string; hair: string; top: string; top2: string; bottom: string; paint: string; paint2: string };
  portrait: string;
  body: Record<'idle' | 'run1' | 'run2' | 'jump' | 'win', string> & Partial<Record<'run3' | 'run4' | 'back1' | 'back2', string>>;
  pixel: Record<'idle' | 'run1' | 'run2' | 'jump', string> & Partial<Record<'run3' | 'run4', string>>;
  car: string;
}

export function svgUrl(svg: string) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

async function raster(svg: string, w: number, h: number): Promise<string> {
  const img = await loadImg(svgUrl(svg));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/png');
}

// Versión pixel: el mismo ADN reducido a 26x39 y ajustado a su paleta. Así cuadra en un juego de plataformas retro.
// Versión pixel: el mismo avatar reducido a 26x39, posterizado y con contorno. Cuadra en un plataformas retro.
async function pixelizeCanvas(src: HTMLCanvasElement): Promise<string> {
  const w = 26, h = 39;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h); const a = d.data;
  const q = (v: number) => Math.round(v / 42) * 42;
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < a.length; i += 4) { if (a[i + 3] < 100) { a[i + 3] = 0; continue; } a[i] = Math.min(255, q(a[i]) + 8); a[i + 1] = Math.min(255, q(a[i + 1]) + 8); a[i + 2] = Math.min(255, q(a[i + 2]) + 8); a[i + 3] = 255; solid[i / 4] = 1; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (solid[i]) continue;
    const n = (x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w]);
    if (n) { a[i * 4] = 19; a[i * 4 + 1] = 18; a[i * 4 + 2] = 16; a[i * 4 + 3] = 255; }
  }
  ctx.putImageData(d, 0, 0);
  return c.toDataURL('image/png');
}
type Kind = 'idle' | 'run1' | 'run2' | 'run3' | 'run4' | 'jump' | 'win' | 'back';
function pose(src: HTMLCanvasElement, kind: Kind): HTMLCanvasElement {
  const w = 208, h = 312; const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!;
  x.translate(w / 2, h);
  // las poses ya están dibujadas (contacto, paso, salto). «run4» es la fase de apoyo: el contacto, algo más bajo y comprimido
  if (kind === 'run4') { x.translate(0, 5); x.scale(1.02, 0.965); }
  if (kind === 'win') { x.scale(1.03, 1.03); }
  x.drawImage(src, -w / 2, -h, w, h);
  return c;
}
// La pose de paso se dibujó con la cabeza algo más grande y girada: se deshace esa diferencia para que la cabeza
// quede exactamente igual que en el contacto y el ciclo no dé saltos (inversa de la transformación de cabeza de raster.ts).
function alignPassing(src: HTMLCanvasElement): HTMLCanvasElement {
  const k = src.width / 512, s = 1.04, th = (6 * Math.PI) / 180, cx = 256 * k, cy = 200 * k, ox = 257 * k, oy = 205 * k;
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d')!;
  x.translate(cx, cy); x.scale(1 / s, 1 / s); x.rotate(-th); x.translate(-ox, -oy);
  x.drawImage(src, 0, 0);
  return c;
}
// De espaldas solo hay una zancada: la otra se hace reflejando las piernas (mitad baja) sobre el eje del cuerpo,
// con un fundido en la cintura para que no se vea la costura.
function mirrorLegs(src: HTMLCanvasElement): HTMLCanvasElement {
  const W0 = src.width, H0 = src.height, k = W0 / 512, axis = 251 * k, y0 = 455 * k, y1 = 490 * k;
  const m = document.createElement('canvas'); m.width = W0; m.height = H0; const mx = m.getContext('2d')!;
  mx.translate(axis * 2, 0); mx.scale(-1, 1); mx.drawImage(src, 0, 0); mx.setTransform(1, 0, 0, 1, 0, 0);
  const g = mx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  mx.globalCompositeOperation = 'destination-in'; mx.fillStyle = g; mx.fillRect(0, 0, W0, H0);
  const c = document.createElement('canvas'); c.width = W0; c.height = H0; const x = c.getContext('2d')!;
  x.drawImage(src, 0, 0, W0, y1, 0, 0, W0, y1);
  x.drawImage(m, 0, 0);
  return c;
}

const cache = new Map<string, Promise<SpritePack>>();
export function buildSpritePack(d: DNA, name: string, level: number): Promise<SpritePack> {
  const key = JSON.stringify(d) + name + level;
  if (!cache.has(key)) cache.set(key, build(d, name, level));
  return cache.get(key)!;
}

async function build(d: DNA, name: string, level: number): Promise<SpritePack> {
  const palette = { skin: SKIN[d.skin], hair: HAIR_C[d.hairColor], top: CLOTH[d.topColor], top2: CLOTH[d.top2], bottom: CLOTH[d.bottomColor], paint: PAINT[d.car.paint], paint2: PAINT[d.car.paint2] };
  try {
    const [body, run, runp, runb, jump, back] = await Promise.all([composeBody(d), composeBody(d, 'run'), composeBody(d, 'runp'), composeBody(d, 'runb'), composeBody(d, 'jump'), composeBody(d, 'back')]);
    // ciclo de carrera: contacto (run) → paso (runp) → contacto 2 (runb) → paso; salto con su pose; reposo y victoria, de frente
    const cv = { idle: pose(body, 'idle'), run1: pose(run, 'run1'), run2: pose(alignPassing(runp), 'run2'), run3: pose(runb, 'run3'), run4: pose(run, 'run4'), jump: pose(jump, 'jump'), win: pose(body, 'win') };
    const bk1 = pose(back, 'back'), bk2 = pose(mirrorLegs(back), 'back');
    const pix = await Promise.all([cv.idle, cv.run1, cv.run2, cv.jump, cv.run3, cv.run4].map(pixelizeCanvas));
    const [portrait, car] = await Promise.all([avatarImage(d, 'portrait', true, 160), carImage(d, level)]);
    return { v: 1, name, level, palette, portrait, car,
      body: { idle: cv.idle.toDataURL(), run1: cv.run1.toDataURL(), run2: cv.run2.toDataURL(), run3: cv.run3.toDataURL(), run4: cv.run4.toDataURL(), jump: cv.jump.toDataURL(), win: cv.win.toDataURL(), back1: bk1.toDataURL(), back2: bk2.toDataURL() },
      pixel: { idle: pix[0], run1: pix[1], run2: pix[2], jump: pix[3], run3: pix[4], run4: pix[5] } };
  } catch (e) {
    console.warn('[kgh] sprites pro fallaron, uso SVG', e);
    const bw = 208, bh = 308;
    const posesS: Pose[] = ['idle', 'run1', 'run2', 'jump', 'win'];
    const bodies = await Promise.all(posesS.map((p) => raster(avatarSVG(d, { pose: p }), bw, bh)));
    const portrait = await raster(avatarSVG(d, { crop: 'portrait', frame: true }), 160, 160);
    const car = await raster(carSVG(d, level), 120, 220);
    return { v: 1, name, level, palette, portrait, car, body: { idle: bodies[0], run1: bodies[1], run2: bodies[2], jump: bodies[3], win: bodies[4] }, pixel: { idle: bodies[0], run1: bodies[1], run2: bodies[2], jump: bodies[3] } };
  }
}
