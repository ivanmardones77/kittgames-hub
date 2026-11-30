# KITTGAMES HUB · prototipo 0.3

Hub social de juegos con avatar propio. Está basado en la estructura de MundiCashApp (React + Vite) y tiene piel visual «Mundi».

## Cómo abrirlo

- **Comunidad real del equipo:** el artefacto de claude.ai «KITTGAMES HUB». Compártelo con el equipo como Colaborador: así cada persona guarda su perfil y aparece en rankings, retos, torneos y clubs.
- **Local:** abre `KITTGAMES-HUB.html` con doble clic. La carpeta `mc/` tiene que estar al lado (son los juegos de MundiCash). Funciona en modo local: se guarda en el navegador y la comunidad son jugadores simulados (marcados «IA»).
- **Código:** está en `codigo/` (y en `kittgames-hub-src.zip`). Ejecuta `npm install` y luego `npm run dev` (o `npm run build`).
- **Modo prueba:** viene activado. Todo desbloqueado (juegos, Bazar, pase premium) con 99.999 monedas y 9.999 gemas. Se quita en Ajustes › Modo prueba.

## Qué hay

- **Perfil y avatar por piezas.** Hay 59 piezas 3D cartoon pintadas con Magnific sobre un cuerpo base, teñidas con los colores del ADN. Incluye coche personalizado (4 carrocerías), versión pixel automática, marcos, títulos y pegatinas. «La IA elige las piezas»: en claude.ai lo hace Claude, también a partir de una foto; en local, por palabras clave.
- **5 playables con el puente KGH** (ver `PUENTE-KGH.md`): KITT RUN (personaje), TURBO KITT (coche), TORRE KITT (personaje), PIXEL SALTO (pixel) y BLOQUES KITT (mascota).
- **10 juegos de MundiCash** con sus gráficos originales (de kittgames.github.io/mundicash-juegos): Block Puzzle, Slot Crush, Bubble Pop, Palabras, Neon Speed, Suika, Helix, Hexa Sort, Dart Rush y Crowd Runner. Cuentan para rankings, retos y torneos (misma semilla para todos).
- **4 juegos tipo Mundijuegos:** Bingo 90, Slots (tu cara es el comodín, RTP ≈ 92 %), Parchís a 4 y Póker «jotas o mejor». Se desbloquean por nivel o con gemas.
- **Social:**
  - Retos con la misma semilla.
  - Torneos diarios, semanales y de clubs con premios.
  - Rankings histórico, semanal y por club.
  - Ligas semanales por divisiones.
  - Clubs con chat seguro: frases, emotes y pegatinas.
  - Quién está en línea.
- **Economía:**
  - Monedas y gemas.
  - Bazar con probador, destacados semanales y edición limitada (sin cajas sorpresa).
  - Pase de temporada de 30 niveles (gratis y premium).
  - Misiones diarias y racha.
  - Tienda de gemas simulada.
- **Antitrampas del prototipo:** verosimilitud de la puntuación (máximo, ritmo y duración) y entradas del jugador. En producción, el servidor debe repetir la partida con la semilla.

## Arte

**Gráficos de juego (GPT 2.6 vía Magnific):** 58 piezas en `codigo/src/assets/art/g/` (obstáculos, coches de tráfico, carretera, bloques, plataformas pixel, símbolos de slot, bolas y bombo de bingo, mesa y dados de parchís, tapete y cartas de póker, insignias e iconos). Cada una se carga por nombre: para cambiarla basta con sustituir el archivo y recompilar. Los prompts y tamaños están en `codigo/scripts/art-manifest.json`, y `ENCARGO-CODEX.md` explica cómo regenerarlas con Codex desde Claude Code.

**Pegatinas:** las 30 de MundiCash, en Bazar › Pegatinas.

**Avatar y portadas:** 
Está todo en el proyecto de Magnific «KITTGAMES HUB»: portadas, iconos 3D, fondos, props, coches y piezas del avatar. La canalización está en `arte/`: `extract.py` saca cada pieza comparando la edición con el cuerpo base, y `pieces.json` relaciona cada creación con su pieza.

## Pendiente

- Expresiones de la cara (ojos y boca) como piezas.
- Ruedas doradas y neón en el coche.
- Poses reales de carrera.
- Servidor de verdad (Nakama) con validación de partidas.
- Pagos reales.
