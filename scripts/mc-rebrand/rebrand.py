#!/usr/bin/env python3
"""Quita la marca MundiCash de los juegos de public/mc (auditoría 1-dic-2026, puntos 1 y 2).

Uso (desde codigo/):
    python3 scripts/mc-rebrand/rebrand.py [carpeta_originales]

Lee los HTML originales (por defecto ../_backup-mc-2026-12-01) y escribe los
cambiados en public/mc. Siempre parte de los originales, así que se puede
volver a ejecutar sin acumular cambios.

Qué hace:
  - Logo M CASH -> logo KITTGAMES HUB (scripts/mc-rebrand/kitt-logo.webp).
  - Textos: fuera «Mundijuegos Cash», «SI GANAS, COBRAS», «+18 · Juega con
    responsabilidad» y enlaces a la App Store. El botón verde pasa a «JUGAR OTRA».
  - Día de Muertos (Slot Crush y Block Puzzle): fuera catrina, velas, ofrenda y
    etiqueta; los símbolos de Slot Crush pasan a estrella, moneda, gema,
    corazón, corona y la K de KITT (dibujados en SVG, sin arte nuevo).
  - Dentro del hub (iframe) Slot Crush y Bubble Pop se saltan su portada
    y empiezan directamente (el hub ya tiene su botón Jugar).
  - Todos avisan al hub con {type:'kgh:mc-ready'} cuando de verdad están listos.
"""
import base64, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SRC = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.abspath(os.path.join(ROOT, '..', '_backup-mc-2026-12-01'))
DST = os.path.join(ROOT, 'public', 'mc')

LOGO = 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(HERE, 'kitt-logo.webp'), 'rb').read()).decode()
LOGO_RATIO = '300 / 280'  # ancho / alto del logo KITT
BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
STORE = 'https://apps.apple.com/es/app/mundijuegos-cash/id6526485442'
CLAIM = 'RETA A TUS AMIGOS EN KITTGAMES HUB.'
CTA = 'JUGAR OTRA'

HUB_HEAD = ("<script>/* KGH: ¿dentro del hub? */(function(){var h=false;try{h=window.parent!==window}catch(e){h=true}"
            "window.__KGH_HUB=h;if(h)document.documentElement.className+=' kgh-hub';"
            # aviso de «listo» de verdad: tras cargar todo y pintar dos frames (el loader del hub espera a esto)
            "if(h)addEventListener('load',function(){requestAnimationFrame(function(){requestAnimationFrame(function(){"
            "try{parent.postMessage({type:'kgh:mc-ready'},'*')}catch(e){}})})});})();</script>")


def b64_of(s, size_k):
    """Todas las data-URI de imagen de ~size_k KB (para localizar logo, catrina y velas)."""
    out = set()
    for m in re.finditer(r'data:image/[a-z+]+;base64,[A-Za-z0-9+/=]{20000,}', s):
        if len(m.group()) // 1000 == size_k:
            out.add(m.group())
    return out


class Patch:
    def __init__(self, name):
        self.name = name
        self.s = open(os.path.join(SRC, name), encoding='utf-8').read()
        self.n0 = len(self.s)

    def rep(self, old, new, count=1):
        n = self.s.count(old)
        if count is not None and n != count:
            raise SystemExit(f'{self.name}: esperaba {count} × {old[:70]!r} y hay {n}')
        if n == 0:
            raise SystemExit(f'{self.name}: no encuentro {old[:70]!r}')
        self.s = self.s.replace(old, new)

    def sub(self, pat, new, count=1):
        self.s, n = re.subn(pat, new, self.s)
        if count is not None and n != count:
            raise SystemExit(f'{self.name}: el patrón {pat[:60]!r} salió {n} veces (esperaba {count})')

    def common(self):
        # logo M CASH (79 KB, el mismo en todos) y el de Bubble (47 KB)
        for k in (79, 47):
            for d in b64_of(self.s, k):
                self.s = self.s.replace(d, LOGO)
        # cabecera: marcar si vamos dentro del hub
        self.rep('<head><script>', '<head>' + HUB_HEAD + '<script>')
        # título de la pestaña
        self.sub(r'<title>MundiCash(?: ·)? (.*?)(?: · Día de Muertos)?</title>', r'<title>\1 · KITTGAMES HUB</title>')
        self.s = self.s.replace(STORE, '')
        self.s = self.s.replace('alt="Mundijuegos Cash"', 'alt="KITTGAMES HUB"')
        self.s = self.s.replace('787 / 937', LOGO_RATIO).replace('270 / 321', LOGO_RATIO)
        # texto de respaldo si el logo no carga
        self.s = self.s.replace("'MUNDICASH'", "'KITTGAMES'")

    def mundijuegos_fallback(self):
        self.s = re.sub(r"text\('MUNDIJUEGOS', (.*?)\);(\s*)text\('CASH', (.*?)COL\.green\);",
                        r"text('KITTGAMES', \1);\2text('HUB', \3'#E5391B');", self.s)

    def save(self):
        left = re.findall(r'mundijuegos cash|m cash|si ganas|juega con responsabilidad|d[íi]a de muertos|catrina', self.s, re.I)
        open(os.path.join(DST, self.name), 'w', encoding='utf-8').write(self.s)
        print(f'{self.name:12s} {self.n0//1024:5d} KB -> {len(self.s)//1024:5d} KB  restos: {left or "ninguno"}')


# ---------------------------------------------------------------- símbolos KITT (Slot Crush)
SYMBOLS = {
    # s0 estrella naranja
    's0': '<path d="M50 7 L62 36 L93 38.5 L69.5 58.5 L77 89 L50 72.5 L23 89 L30.5 58.5 L7 38.5 L38 36 Z" fill="url(#gO)" stroke="#B85A10" stroke-width="3.5" stroke-linejoin="round"/>'
          '<path d="M50 22 L57 39 L74 41 L61 52" fill="none" stroke="#FFE0B0" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>',
    # s1 moneda con rayo
    's1': '<circle cx="50" cy="50" r="40" fill="url(#gG)" stroke="#B88A1E" stroke-width="4"/>'
          '<circle cx="50" cy="50" r="30" fill="none" stroke="#D9A92E" stroke-width="3"/>'
          '<path d="M55 24 L36 54 H49 L44 77 L65 45 H52 Z" fill="#B88A1E" stroke="#8F6A12" stroke-width="2" stroke-linejoin="round"/>',
    # s2 gema
    's2': '<path d="M29 18 H71 L90 41 L50 88 L10 41 Z" fill="url(#gC)" stroke="#1B86A8" stroke-width="3" stroke-linejoin="round"/>'
          '<path d="M10 41 H90 M29 18 L39 41 L50 88 L61 41 L71 18 M39 41 L50 18 L61 41" fill="none" stroke="#1B86A8" stroke-width="2" stroke-linejoin="round"/>'
          '<path d="M33 24 L28 36" stroke="#E6FAFF" stroke-width="3.5" stroke-linecap="round"/>',
    # s3 corazón
    's3': '<path d="M50 88 C20 66 11 50 13 37 C15 23 30 17 40 23 C45 26 48 31 50 35 C52 31 55 26 60 23 C70 17 85 23 87 37 C89 50 80 66 50 88Z" fill="url(#gR)" stroke="#A82C2C" stroke-width="3.5" stroke-linejoin="round"/>'
          '<ellipse cx="31" cy="38" rx="7" ry="5" fill="#FFD0D0" opacity=".75" transform="rotate(-30 31 38)"/>',
    # s4 corona
    's4': '<path d="M13 72 L17 30 L35 48 L50 20 L65 48 L83 30 L87 72 Z" fill="url(#gP)" stroke="#5E2E8E" stroke-width="3.5" stroke-linejoin="round"/>'
          '<rect x="12" y="70" width="76" height="14" rx="4" fill="url(#gP)" stroke="#5E2E8E" stroke-width="3.5"/>'
          '<circle cx="17" cy="30" r="6" fill="#34C3EF" stroke="#1B86A8" stroke-width="2"/><circle cx="50" cy="20" r="6.5" fill="#F2C744" stroke="#B88A1E" stroke-width="2"/>'
          '<circle cx="83" cy="30" r="6" fill="#34C3EF" stroke="#1B86A8" stroke-width="2"/><circle cx="50" cy="77" r="4" fill="#F2C744"/><circle cx="32" cy="77" r="3" fill="#34C3EF"/><circle cx="68" cy="77" r="3" fill="#34C3EF"/>',
    # s5 la K de KITT (premio mayor)
    's5': '<rect x="15" y="15" width="76" height="76" rx="8" fill="#131210"/>'
          '<rect x="9" y="9" width="76" height="76" rx="8" fill="#E5391B" stroke="#131210" stroke-width="5"/>'
          '<path d="M28 22 H41 V42 L55 22 H70 L53 45 L71 72 H56 L45 54 L41 59 V72 H28 Z" fill="#FFF6EC"/>',
}


def slot():
    p = Patch('slot.html'); p.common()
    for d in b64_of(p.s, 72) | b64_of(p.s, 67):  # catrina y velas
        p.s = p.s.replace(d, BLANK)
    for k, body in SYMBOLS.items():
        p.sub(r'<symbol id="%s" viewBox="0 0 100 100">.*?</symbol>' % k, '<symbol id="%s" viewBox="0 0 100 100">%s</symbol>' % (k, body))
    p.rep('<div id="pill">DÍA DE MUERTOS</div>', '<div id="pill" style="display:none"></div>')
    p.rep('<div class="spill">DÍA DE MUERTOS</div>', '')
    p.rep('</style>', '#arc,#calW,.velas,#pill,.spill,.legal{display:none!important}\n.kgh-hub #splash{display:none!important}\n</style>')
    p.rep("/* Pago base (línea de 3): flor de cempasúchil, vela, papel picado, corazón, calavera morada, catrina */",
          "/* Pago base (línea de 3): estrella, moneda, gema, corazón, corona, K de KITT */")
    p.rep("CLAIM:'PARTIDAS CONTRA GENTE REAL.<br>SI GANAS, COBRAS.'", "CLAIM:'RETA A TUS AMIGOS<br>EN KITTGAMES HUB.'")
    p.rep("CTA:'DESCARGAR'", "CTA:'%s'" % CTA)
    p.rep("LEGAL:'+18 · Juega con responsabilidad'", "LEGAL:''")
    p.rep("tap($('cta'),cta);", "tap($('cta'),function(){$('again').click();});")
    # dentro del hub: sin portada, empieza en cuanto está listo
    p.rep("}else{start();}\n", "}else{start();}\n"
          "if(window.__KGH_HUB){(function go(){if(ready&&phase==='idle'){$('play').click();}else setTimeout(go,60);})();}\n")
    p.save()


def block():
    p = Patch('block.html'); p.common()
    for d in b64_of(p.s, 72) | b64_of(p.s, 67):
        p.s = p.s.replace(d, BLANK)
    p.rep("<title>Block Puzzle 3D · KITTGAMES HUB</title>", "<title>Block Puzzle 3D · KITTGAMES HUB</title>")
    p.rep("LOGO_SRC: '',              // vacío = logo oficial M CASH incrustado (img#mcash-logo)",
          "LOGO_SRC: '',              // vacío = logo KITTGAMES HUB incrustado (img#mcash-logo)")
    p.rep("CLAIM: 'PARTIDAS CONTRA GENTE REAL. SI GANAS, COBRAS.'", "CLAIM: '%s'" % CLAIM)
    p.rep("CTA: 'DESCARGAR'", "CTA: '%s'" % CTA)
    p.rep("LEGAL: '+18 · Juega con responsabilidad'", "LEGAL: ''")
    p.rep("// Tema Día de Muertos: cempasúchil, oro, cian, rojo y morado", "// Colores de pieza: naranja, oro, cian, rojo y morado")
    for fn in ('drawOfrenda() {', 'drawCalaca() {', 'drawThemePill() {', 'drawVelas(a = 1) {'):
        p.rep('function ' + fn, 'function ' + fn + ' return; // tema retirado (KITT)')
    p.rep("const t = 'DÍA DE MUERTOS',", "const t = '',")
    p.mundijuegos_fallback()
    p.rep("// Logo (PNG oficial cuando se pegue en CFG.LOGO_SRC)", "// Logo KITTGAMES HUB")
    p.rep("if (inRect(x, y, Lay.cta)) cta();", "if (inRect(x, y, Lay.cta)) reset();")
    p.save()


def words():
    p = Patch('words.html'); p.common()
    p.rep("CLAIM: 'PARTIDAS CONTRA GENTE REAL. SI GANAS, COBRAS.'", "CLAIM: '%s'" % CLAIM)
    p.rep("CTA: 'DESCARGAR'", "CTA: '%s'" % CTA)
    p.rep("LEGAL: '+18 · Juega con responsabilidad'", "LEGAL: ''")
    p.s = p.s.replace("else { text('MUNDIJUEGOS', mx, y + lh * 0.36, F(700, e * 7, JOST), COL.white); text('CASH', mx, y + lh * 0.74, F(700, e * 7, JOST), COL.green); }",
                      "else { text('KITTGAMES', mx, y + lh * 0.36, F(700, e * 7, JOST), COL.white); text('HUB', mx, y + lh * 0.74, F(700, e * 7, JOST), '#E5391B'); }")
    p.rep("if (inRect(x, y, Lay.cta)) cta();", "if (inRect(x, y, Lay.cta)) reset();")
    p.save()


def bubble():
    p = Patch('bubble.html'); p.common()
    p.rep('<div class="tag">Mundijuegos Cash</div>', '<div class="tag">KITTGAMES HUB</div>')
    p.rep('<div class="legal">60 segundos · +18 · Juega con responsabilidad</div>', '<div class="legal">60 segundos</div>')
    p.rep('<div class="word J" id="word">MUNDIJUEGOS CASH</div>', '<div class="word J" id="word">KITTGAMES HUB</div>')
    p.rep('<div class="claim J" id="claim">PARTIDAS CONTRA GENTE REAL. SI GANAS, COBRAS.</div>', '<div class="claim J" id="claim">%s</div>' % CLAIM)
    p.rep('<button class="btn" id="cta">DESCARGAR</button>', '<button class="btn" id="cta">%s</button>' % CTA)
    p.rep('<div class="legal">+18 · Juega con responsabilidad</div>', '')
    p.sub(r"LOGO_SRC: '[^']*',(\s*)// pegar aquí el PNG oficial de M CASH \(data:image/png;base64,...\)",
          "LOGO_SRC: '" + LOGO + r"',\1// logo KITTGAMES HUB")
    p.rep("CLAIM: 'PARTIDAS CONTRA GENTE REAL. SI GANAS, COBRAS.'", "CLAIM: '%s'" % CLAIM)
    p.rep("tap($('cta'), openStore);", "tap($('cta'), startGame);")
    p.rep('</style>', '.kgh-hub #start{display:none!important}\n</style>')
    # dentro del hub: sin portada
    p.rep("  requestAnimationFrame(frame);\n}\nfunction whenFonts", "  requestAnimationFrame(frame);\n  if (window.__KGH_HUB) startGame();\n}\nfunction whenFonts")
    p.save()


def race():
    p = Patch('race.html'); p.common()
    p.rep("CLAIM: 'PARTIDAS CONTRA GENTE REAL. SI GANAS, COBRAS.'", "CLAIM: '%s'" % CLAIM)
    p.rep("CTA: 'DESCARGAR'", "CTA: '%s'" % CTA)
    p.rep("LEGAL: '+18 · Juega con responsabilidad'", "LEGAL: ''")
    p.rep("{ text: 'MUNDIJUEGOS CASH', c: '#34C3EF'", "{ text: 'KITTGAMES HUB', c: '#34C3EF'")
    p.rep("{ text: 'SI GANAS, COBRAS', c: '#F2C744'", "{ text: 'RETA A TUS AMIGOS', c: '#F2C744'")
    p.rep("{ text: 'GENTE REAL', c: '#007BFF'", "{ text: 'NEON SPEED', c: '#007BFF'")
    p.rep("$('cta').addEventListener('click', () => { AudioSys.init(); cta(); });",
          "$('cta').addEventListener('click', () => { AudioSys.init(); restart(); });")
    p.save()


def canvas_simple(name):
    p = Patch(name); p.common(); p.mundijuegos_fallback(); p.save()


if __name__ == '__main__':
    print('originales:', SRC)
    slot(); block(); words(); bubble(); race()
    for n in ('crowd.html', 'helix.html', 'hexa.html', 'knife.html', 'suika.html'):
        canvas_simple(n)
