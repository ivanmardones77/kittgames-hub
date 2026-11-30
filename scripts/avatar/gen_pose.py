"""Extrae un kit de piezas para una pose (base + ediciones retouch, mismo encuadre) y escribe el manifiesto TS.
uso: python3 gen_pose.py <slug> <base_raw> <ids_file> <ids_fmt: nid|idn> <hem>
"""
import sys, os, json, glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd

slug, base_name, ids_file, fmt = sys.argv[1:5]
HEM = {  # línea de dobladillo camiseta/pantalón (espacio 1024x1536)
    'run': lambda x: 845 + (x - 370) * 55 / 180,
    'runb': lambda x: 845 + (x - 370) * 55 / 180,
    'runp': lambda x: 893 - (x - 380) * 0.05,
    'jump': lambda x: 790 + (x - 330) * 0.1,
    'back': lambda x: 845 + 0 * x,
}[slug]
ROI = {'h': (0.0, 0.45), 'g': (0.0, 0.42), 'a': (0.0, 1.0), 'p': (0.40, 0.97), 's': (0.55, 1.0), 't': (0.22, 0.72)}
if slug == 'jump': ROI.update({'p': (0.38, 0.85), 's': (0.40, 0.92), 't': (0.22, 0.62)})
if slug == 'back': ROI.update({'h': (0.0, 0.42), 'g': (0.0, 0.40), 't': (0.25, 0.75)})

HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.join(HERE, 'trabajo'); KGH = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = f'{KGH}/src/assets/avatar_{slug}'; os.makedirs(OUT, exist_ok=True)
pairs = []
for l in open(f'{ART}/{ids_file}'):
    a = l.split()
    if len(a) < 2: continue
    pairs.append((a[1], a[0]) if fmt == 'idn' else (a[0], a[1]))

L = lambda p: np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
B = L(f'{ART}/raw/p_{base_name}.png'); H, W = B.shape[:2]
bg = np.median(np.concatenate([B[:30].reshape(-1, 3), B[-30:].reshape(-1, 3)]), axis=0)
yy, xx = np.mgrid[0:H, 0:W]

def bgmask(P):
    isbg = np.abs(P - bg).max(2) < 24
    lab, k = nd.label(isbg)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    m = np.isin(lab, list(border))
    # sombra morada en el suelo: mismo tono que el fondo, más oscura
    Pn = P / np.maximum(np.linalg.norm(P, axis=2, keepdims=True), 1); bn = bg / np.linalg.norm(bg)
    m |= ((Pn * bn).sum(2) > 0.988) & (yy > H * 0.55)
    return m

f = B / 255; mx = f.max(2); mn = f.min(2); sat = (mx - mn) / np.maximum(mx, 1e-6)
white = nd.binary_opening((mn > 0.60) & (sat < 0.11), iterations=2)
lab, k = nd.label(white)
if k:
    sz = nd.sum(white, lab, range(1, k + 1)); keep = np.zeros(k + 1, bool); keep[1:] = sz > 10000; white = keep[lab]
white = nd.binary_dilation(white, iterations=3) & ~bgmask(B)
hem = HEM(xx)
tank = white & (yy <= hem); shorts = white & (yy > hem)

def zipfile_for(cid):
    g = glob.glob(f'{ART}/ediciones/*_{cid}.png') + glob.glob(f'{ART}/ediciones/{cid}.png')
    return g[0] if g else None

meta = {}
for name, cid in pairs:
    src = zipfile_for(cid)
    if not src: print('FALTA', name); continue
    P = L(src)
    if P.shape != B.shape: P = np.asarray(Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)).astype(np.float32)
    d = nd.gaussian_filter(np.abs(P - B).max(2), 1.2)
    m = d > 24
    y0, y1 = ROI[name[0]]
    m[:int(y0 * H)] = False; m[int(y1 * H):] = False
    pbg = bgmask(P)
    if name[0] == 't': m |= tank
    if name[0] == 'p': m |= shorts
    m &= ~pbg
    m = nd.binary_closing(m, iterations=4); m = nd.binary_fill_holes(m); m = nd.binary_opening(m, iterations=2)
    if name[0] == 't': m &= ~(shorts & ~nd.binary_dilation(tank, iterations=1))
    if name[0] == 'p': m &= ~tank
    m &= ~pbg
    lab2, n2 = nd.label(m)
    if n2:
        sz = nd.sum(m, lab2, range(1, n2 + 1)); keep = np.zeros(n2 + 1, bool); keep[1:] = sz > max(400, sz.max() * 0.02); m = keep[lab2]
    a = np.clip((nd.gaussian_filter(m.astype(np.float32), 1.0) - 0.15) / 0.7, 0, 1)
    a[pbg] = 0
    # restos blancos de la camiseta/pantalón base dentro de la pieza: se dejan (la pieza los tiñe igual)
    rgba = np.dstack([P.astype(np.uint8), (a * 255).astype(np.uint8)])
    ys, xs = np.where(a > 0.02)
    if len(ys) == 0: print('VACÍO', name); continue
    t, l, bt, r = ys.min(), xs.min(), ys.max() + 1, xs.max() + 1
    im = Image.fromarray(rgba[t:bt, l:r], 'RGBA')
    im = im.resize((max(1, (r - l) // 2), max(1, (bt - t) // 2)), Image.LANCZOS)
    im.save(f'{OUT}/{name}.webp', 'WEBP', quality=84)
    meta[name] = [int(l // 2), int(t // 2), im.width, im.height]

# cuerpo base + piel
fg = ~bgmask(B); fg = nd.binary_opening(fg, iterations=1)
A = nd.gaussian_filter(fg.astype(np.float32), 0.8)
Image.fromarray(np.dstack([B.astype(np.uint8), (np.clip(A, 0, 1) * 255).astype(np.uint8)]), 'RGBA').resize((512, 768), Image.LANCZOS).save(f'{OUT}/base.webp', 'WEBP', quality=86)
r, g, b = f[..., 0], f[..., 1], f[..., 2]
skin = (mx > 0.45) & (sat > 0.12) & (sat < 0.62) & (r >= g) & (g >= b - 0.02) & (r - b > 0.12) & fg
skin = nd.binary_closing(nd.binary_opening(skin, iterations=1), iterations=2)
sa = nd.gaussian_filter(skin.astype(np.float32), 0.8)
Image.fromarray(np.dstack([B.astype(np.uint8), (np.clip(sa, 0, 1) * 255).astype(np.uint8)]), 'RGBA').resize((512, 768), Image.LANCZOS).save(f'{OUT}/base_skin.webp', 'WEBP', quality=86)
json.dump(meta, open(f'{ART}/meta_{slug}.json', 'w'))

# manifiesto TS
U = slug.upper()
names = sorted(meta)
lines = [f'// Kit de la pose «{slug}» (generado por art/gen_pose.py). Lienzo 512x768, piezas alineadas al cuerpo base de esa pose.',
         "import { LAYERS, Layer } from './layers';"]
for i, n in enumerate(names): lines.append(f"import P{i} from '../../assets/avatar_{slug}/{n}.webp';")
lines.append(f"import BASE from '../../assets/avatar_{slug}/base.webp';")
lines.append(f"import BASE_SKIN from '../../assets/avatar_{slug}/base_skin.webp';")
lines.append(f'export const {U}_BASE = BASE, {U}_BASE_SKIN = BASE_SKIN;')
lines.append('const RAW: Record<string, [string, number, number, number, number]> = {')
for i, n in enumerate(names): lines.append(f'  {n}: [P{i}, {", ".join(map(str, meta[n]))}],')
lines.append('};')
zfix = "f ? f.z : 5"
if slug == 'back':  # de espaldas: alas, capa, mochila, bufanda y collar van por delante del cuerpo
    zfix = "k.startsWith('a_') ? 6.5 : (f ? f.z : 5)"
lines.append(f'export const {U}_LAYERS: Record<string, Layer> = {{}};')
lines.append(f'for (const k in RAW) {{ const [src, x, y, w, h] = RAW[k]; const f = LAYERS[k]; {U}_LAYERS[k] = {{ src, x, y, w, h, t: f ? f.t : null, z: {zfix} }}; }}')
open(f'{KGH}/src/lib/avatar/layers_{slug}.ts', 'w').write('\n'.join(lines) + '\n')
print(slug, len(meta), 'piezas')
