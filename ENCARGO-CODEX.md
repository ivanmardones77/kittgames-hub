# Encargo para Claude Code + Codex · gráficos de KITTGAMES HUB

Pega esto en Claude Code con esta carpeta abierta (KITTGAMES HUB/codigo).

---

Proyecto: KITTGAMES HUB (React + Vite + TypeScript). Los gráficos de los juegos están en `src/assets/art/g/` y se cargan **por nombre**: si sustituyes un archivo por otro con el mismo nombre y vuelves a compilar, el juego usa el nuevo sin tocar código.

El listado completo está en `scripts/art-manifest.json`: para cada pieza tienes `name`, `game`, tamaño final (`w` x `h`), si lleva fondo transparente (`transparent`) y el `prompt` con el que se hizo (GPT 2.6 vía Magnific).

Tarea:
1. Usa el plugin de Codex para generar con GPT las piezas que te indique (o todas), con el `prompt` del manifiesto. Las transparentes, con fondo transparente de verdad (no blanco).
2. Recorta cada imagen a su contenido (sin márgenes vacíos) y redimensiónala para que quepa en `w` x `h` sin deformarla. Las opacas (`transparent: false`) van exactamente a `w` x `h`.
3. Guárdala como WebP (calidad 82-85) en `src/assets/art/g/<name>.webp`, con el mismo nombre.
4. Los dados `pa_d1` … `pa_d6` salen de una sola imagen con los seis dados en fila: córtala en seis.
5. Ejecuta `npm install` (solo la primera vez) y `npm run build`.
6. Copia `dist/index.html` a `../KITTGAMES-HUB.html` y la carpeta `dist/mc` a `../mc` (los juegos de MundiCash).
7. Abre `../KITTGAMES-HUB.html` y comprueba que la pieza se ve bien en su juego.

Piezas que se tiñen en el juego (dibújalas en gris muy claro, casi blanco): `tw_bloque`, `bl_tile`, `bi_bola`, `pa_ficha`.

---

Dónde se usa cada grupo:
- `run_*`, `fx_polvo`: KITT RUN
- `tb_*`, `fx_explosion`: TURBO KITT (la carretera `tb_road` tiene el asfalto entre el 12 % y el 87 % del ancho)
- `tw_*`, `ui_perfecto`: TORRE KITT
- `px_*`: PIXEL SALTO
- `bl_*`, `ui_combo`: BLOQUES KITT
- `sl_*`, `ui_granpremio`: Slots
- `bi_*`, `ui_bingo`, `ui_linea`: Bingo
- `pa_*`: Parchís
- `po_*`: Póker
- `ui_*` restantes: pantalla de resultado, iconos (candado, corona, racha, verificada) y confeti

---

## Cambiar el estilo del avatar (piezas y poses)

El avatar no es un sprite por traje: es un **kit de piezas** (pelo, gorro, gafas, camiseta, pantalón, calzado, accesorio) que se pinta encima de un **cuerpo base**, y hay un kit por pose:

| Pose | Carpeta de piezas | Manifiesto | Se usa en |
|---|---|---|---|
| frente | `src/assets/avatar/` | `src/lib/avatar/layers.ts` | editor, perfil, retratos |
| run (contacto) | `src/assets/avatar_run/` | `layers_run.ts` | KITT RUN, PIXEL SALTO |
| runp (paso) | `src/assets/avatar_runp/` | `layers_runp.ts` | ciclo de carrera |
| runb (contacto 2) | `src/assets/avatar_runb/` | `layers_runb.ts` | ciclo de carrera |
| jump (salto) | `src/assets/avatar_jump/` | `layers_jump.ts` | saltos |
| back (espaldas) | `src/assets/avatar_back/` | `layers_back.ts` | CROWD RUNNER |

En las poses de perfil `runp`, `runb` y `jump` la cabeza (pelo, gorros, gafas, barba) se reutiliza del kit `run`.

**Regla de oro:** cada pieza tiene que encajar al píxel sobre el cuerpo base de su pose. Si se redibuja una pieza suelta con una IA que «reinterpreta» la imagen, se desplaza y deja de encajar. Por eso **no basta con pedir a Codex que cambie cada PNG**. El orden correcto es este:

1. **Cuerpo base nuevo por pose.** Genera el nuevo estilo a partir de `scripts/avatar/referencia/base_<pose>.webp`, con la misma pose, encuadre 1024x1536 y fondo morado liso. Camiseta de tirantes y pantalón corto blancos, descalzo y calvo. Guárdalo en `scripts/avatar/trabajo/raw/p_<pose>.png`.
2. **Cada pieza como edición del cuerpo base**, no como imagen nueva: «añade X y deja todo lo demás exactamente igual». Usa un modo de edición que conserve la geometría (inpainting o edit). Los textos de cada pieza están en `scripts/avatar/prompts.json`. Las piezas que se tiñen se piden en gris casi blanco (#DEDEDE).
3. Guarda cada edición en `scripts/avatar/trabajo/ediciones/<id>.png` y escribe la lista `nombre id` en un txt, como los `*_ids.txt` de la carpeta.
4. Ejecuta `python3 scripts/avatar/gen_pose.py <pose> <base> <lista.txt> nid`. Ejemplo: `gen_pose.py back back1 back_ids.txt nid`. Necesita numpy, scipy y pillow. El script recorta cada pieza por diferencia con la base, la guarda en `src/assets/avatar_<pose>/` y reescribe `layers_<pose>.ts`.
5. Si la línea entre camiseta y pantalón cae en otra altura, ajusta `HEM` en `gen_pose.py`.
6. `npm run build` y revisa el avatar con varios trajes.

Lo que **sí** se cambia a pelo, sustituyendo archivo por archivo con el mismo nombre y tamaño, son los gráficos de juego de `src/assets/art/g/` (sección de arriba), las pegatinas y las portadas.
