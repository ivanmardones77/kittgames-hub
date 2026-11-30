# Puente KGH · cómo conectar un playable a KITTGAMES HUB

Cualquier HTML de Playable Studio entra en el hub si habla este protocolo por `postMessage`. El hub lo abre en un `iframe` con `sandbox="allow-scripts"`.

## Mensajes

| Dirección | Mensaje | Para qué |
|---|---|---|
| playable → hub | `{type:'kgh:hello', game, v:1}` | Avisa de que está listo |
| hub → playable | `{type:'kgh:init', avatar, seed, opts}` | Avatar, semilla y opciones |
| playable → hub | `{type:'kgh:score', score}` | Marca en vivo (opcional) |
| playable → hub | `{type:'kgh:end', game, score, durationMs, inputs, seed, stats}` | Fin de partida |

## `avatar` (cfg.avatar)

Paquete de sprites ya pintados, en data URL:

- `portrait`: retrato con marco (160 px).
- `body.idle`, `body.run1`, `body.run2`, `body.jump`, `body.win`: cuerpo entero (208x312).
- `pixel.idle`, `pixel.run1`, `pixel.run2`, `pixel.jump`: versión pixel 26x39.
- `car`: coche personalizado visto desde arriba.
- `palette`: `skin`, `hair`, `top`, `top2`, `bottom`, `paint`, `paint2`.

Cada juego usa lo que encaja con su tipo: personaje, coche, pixel, mascota o ficha.

## `opts`

- `sound`: sonido activado o no.
- `mode`: `free`, `tourn`, `chal-send` o `chal-answer`.
- `font`: Archivo en data URL.
- `art`: arte del juego (fondos, props, coches del tráfico).

## Reglas

1. **Semilla.** Todo lo aleatorio sale de `KGH.rng(KGH.seed)`, para que retos y torneos sean la misma partida para todos.
2. **Lienzo lógico fijo.** El lienzo es de 360x640, escalado al hueco disponible, para que la dificultad no dependa de la pantalla.
3. **Entradas.** Hay que contar las entradas con `KGH.input()`. El antitrampas las pide.
4. **Fin de partida.** Al acabar, se llama a `KGH.end(score, stats)`. El hub verifica la partida (máximo de puntos, ritmo de puntos y duración mínima) y la registra.
5. **Sin hub.** Abierto suelto, el juego arranca con un avatar por defecto y muestra «Repetir».

El código está en `src/games/kgh-bridge.js`. Para meterlo en un playable, pega su contenido en lugar de `/*KGH_BRIDGE*/`, o usa `npm run games`.
