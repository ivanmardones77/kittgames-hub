/* KGH BRIDGE v1 · KITTGAMES HUB <-> playable
   Protocolo (postMessage):
     playable -> hub  {type:'kgh:hello', game, v:1}
     hub -> playable  {type:'kgh:init', avatar:SpritePack|null, seed, opts:{sound, mode, rival?}}
     playable -> hub  {type:'kgh:score', score, t}         (opcional, en vivo; t = ms de partida)
     playable -> hub  {type:'kgh:track', f}                 (duelo: estado del jugador para el fantasma en directo)
     hub -> playable  {type:'kgh:ghostlive', nick, f, done} (duelo: fotogramas del rival)
     opts.ghost = {nick, f, s, img}  opts.startAt  opts.limitMs  opts.live
     playable -> hub  {type:'kgh:end', game, score, durationMs, inputs, seed, stats}
   Sin hub (abierto suelto) arranca solo, con un avatar por defecto. */
(function () {
  var GAME = document.documentElement.getAttribute('data-kgh-game') || 'playable';
  var K = (window.KGH = { game: GAME, avatar: null, seed: (Math.random() * 1e9) | 0, opts: { sound: true }, inHub: false, inputs: 0, t0: 0, imgs: {}, started: false, ended: false });
  K.rng = function (seed) { var a = seed >>> 0; return function () { a = (a + 0x6d2b79f5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  K.input = function () { K.inputs++; };
  K.pal = { skin: '#E3AC80', hair: '#6B3F1F', top: '#E5391B', top2: '#F4F1EA', bottom: '#2B45D8', paint: '#E5391B', paint2: '#F4F1EA' };
  var startFn = null;
  K.onStart = function (fn) { startFn = fn; };
  function post(m) { try { if (window.parent !== window) window.parent.postMessage(m, '*'); } catch (e) {} }
  // ---------- fantasma ----------
  // Cada partida graba su «fantasma»: el estado del jugador 10 veces por segundo (K.track) y la puntuación en el tiempo.
  // Con la misma semilla, otro jugador puede ver ese fantasma corriendo a su lado (opts.ghost) o, en un duelo, el del
  // rival en directo (kgh:ghostlive). El tiempo es el de la partida (segundos), no el reloj.
  var rec = [], tl = [], lastD = -1, lastScore = 0, lastT = 0;
  K.track = function (t, a, b, c, force) {
    if (!K.t0 || (K.ended && !force) || rec.length >= 3000) return;
    var d = Math.floor(t * 10); if (d === lastD && !force) return; lastD = d;
    rec.push([d, Math.round(a) || 0, Math.round(b) || 0, Math.round(c) || 0]);
    if (K.live) post({ type: 'kgh:track', f: rec[rec.length - 1] });
  };
  K.score = function (s, t) {
    s = Math.round(s); lastScore = s; t = typeof t === 'number' ? t : (K.t0 ? (performance.now() - K.t0) / 1000 : 0); lastT = t;
    var d = Math.floor(t * 10); if (!tl.length || tl[tl.length - 1][0] !== d) tl.push([d, s]); else tl[tl.length - 1][1] = s;
    if (tl.length > 2000) tl.splice(1, 1);
    post({ type: 'kgh:score', score: s, t: Math.round(t * 1000) });
  };
  K.ghost = null; // { nick, f:[[d,a,b,c]...], s:[[d,score]...], live }
  K.ghostAt = function (t) {
    var g = K.ghost; if (!g || !g.f || !g.f.length) return null;
    var f = g.f, d = t * 10, n = f.length, last = f[n - 1];
    if (d >= last[0]) return { a: last[1], b: last[2], c: last[3], done: !g.live, end: last[0] / 10, last: last };
    var lo = 0, hi = n - 1; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (f[m][0] <= d) lo = m; else hi = m; }
    var A = f[lo], B = f[hi], k = B[0] > A[0] ? Math.max(0, Math.min(1, (d - A[0]) / (B[0] - A[0]))) : 0;
    // saltos grandes (vuelta de pantalla, cambio de carril brusco) no se interpolan
    var lerp = function (x, y) { return Math.abs(y - x) > 120 ? (k < 0.5 ? x : y) : x + (y - x) * k; };
    return { a: lerp(A[1], B[1]), b: lerp(A[2], B[2]), c: lerp(A[3], B[3]), done: false, end: last[0] / 10, last: last };
  };
  // etiqueta con el nombre encima del fantasma
  K.ghostTag = function (ctx, x, y, txt, size) {
    size = size || 11; ctx.save(); ctx.globalAlpha = 0.9; ctx.font = '900 ' + size + 'px Archivo, system-ui, sans-serif';
    var w = ctx.measureText(txt).width + size; ctx.fillStyle = 'rgba(14,165,183,.85)';
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - w / 2, y - size, w, size * 1.7, size); else ctx.rect(x - w / 2, y - size, w, size * 1.7); ctx.fill();
    ctx.fillStyle = '#FFF6EC'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y - size * 0.15); ctx.restore();
  };
  K.end = function (score, stats) {
    if (K.ended) return; K.ended = true;
    if (K.limitTimer) clearTimeout(K.limitTimer);
    var dEnd = Math.floor((performance.now() - K.t0) / 100); tl.push([Math.max(dEnd, tl.length ? tl[tl.length - 1][0] : 0), Math.round(score)]);
    var rep = { type: 'kgh:end', game: GAME, score: Math.round(score), durationMs: Math.round(performance.now() - K.t0), inputs: K.inputs, seed: K.seed, stats: stats || {}, ghost: { v: 1, f: rec, s: tl } };
    post(rep);
    if (!K.inHub) showStandaloneEnd(rep.score);
  };
  // sonido mínimo con Web Audio
  var ac = null;
  K.sfx = function (kind) {
    if (K.opts.sound === false) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      var map = { jump: [520, 760, 0.12, 'square'], coin: [880, 1320, 0.1, 'triangle'], hit: [180, 60, 0.3, 'sawtooth'], drop: [300, 220, 0.08, 'square'], perfect: [660, 1320, 0.18, 'triangle'], clear: [440, 990, 0.25, 'triangle'], boost: [200, 900, 0.3, 'sawtooth'], tick: [700, 700, 0.05, 'square'] };
      var m = map[kind] || map.tick;
      o.type = m[3]; o.frequency.setValueAtTime(m[0], t); o.frequency.exponentialRampToValueAtTime(m[1], t + m[2]);
      g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + m[2]);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + m[2] + 0.02);
    } catch (e) {}
  };
  // lienzo lógico 360x640 escalado al hueco disponible (igual para todos: misma partida con la misma semilla)
  K.canvas = function (bg) {
    var c = document.createElement('canvas'); document.body.appendChild(c);
    var ctx = c.getContext('2d'); var W = 360, H = 640, dpr = Math.min(2, window.devicePixelRatio || 1);
    var view = { scale: 1, ox: 0, oy: 0 };
    function fit() {
      var w = window.innerWidth, h = window.innerHeight; var s = Math.min(w / W, h / H);
      view.scale = s; view.ox = (w - W * s) / 2; view.oy = (h - H * s) / 2;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px';
    }
    fit(); window.addEventListener('resize', fit);
    document.body.style.background = bg || '#131210';
    // Relleno de las franjas: si el hueco no es 9:16 sobran bandas arriba/abajo o a los lados. En vez de color liso,
    // se pintan con el propio juego muy reducido y ampliado (queda difuminado) y oscurecido. Se refresca cada 6 frames.
    var amb = document.createElement('canvas'); amb.width = 18; amb.height = 32;
    var actx = amb.getContext('2d'), ambOk = false, ambN = 0;
    function bars() { return view.ox > 2 || view.oy > 2; }
    return {
      c: c, ctx: ctx, W: W, H: H, view: view,
      begin: function () {
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = bg || '#131210'; ctx.fillRect(0, 0, c.width, c.height);
        if (ambOk && bars()) {
          var cw = c.width, ch = c.height, k = Math.max(cw / amb.width, ch / amb.height);
          ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(amb, (cw - amb.width * k) / 2, (ch - amb.height * k) / 2, amb.width * k, amb.height * k);
          ctx.fillStyle = 'rgba(12,10,24,.42)'; ctx.fillRect(0, 0, cw, ch);
          // sombra suave alrededor del juego para separarlo del relleno
          ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 24 * dpr; ctx.fillStyle = bg || '#131210';
          ctx.fillRect(view.ox * dpr, view.oy * dpr, W * view.scale * dpr, H * view.scale * dpr); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
        }
        ctx.setTransform(view.scale * dpr, 0, 0, view.scale * dpr, view.ox * dpr, view.oy * dpr); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      },
      end: function () {
        ctx.restore();
        if (bars() && (ambN++ % 6 === 0)) { try { actx.drawImage(c, view.ox * dpr, view.oy * dpr, W * view.scale * dpr, H * view.scale * dpr, 0, 0, amb.width, amb.height); ambOk = true; } catch (e) {} }
      },
      toLocal: function (x, y) { return { x: (x - view.ox) / view.scale, y: (y - view.oy) / view.scale }; },
    };
  };
  K.img = function (path) { return K.imgs[path] || null; };
  // tinte de piezas claras (bloques, fichas, bolas): multiplica el color y conserva la transparencia. Con caché.
  var tints = {};
  K.tint = function (path, color) {
    var im = K.img(path); if (!im) return null; var key = path + color; if (tints[key]) return tints[key];
    var c = document.createElement('canvas'); c.width = im.width; c.height = im.height; var x = c.getContext('2d');
    x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
    return (tints[key] = c);
  };
  // dibuja una imagen entera dentro de una caja (contain), apoyada abajo y centrada
  K.drawFit = function (ctx, im, x, y, w, h, alignBottom) {
    if (!im) return false; var s = Math.min(w / im.width, h / im.height), dw = im.width * s, dh = im.height * s;
    ctx.drawImage(im, x + (w - dw) / 2, alignBottom ? y + h - dh : y + (h - dh) / 2, dw, dh); return true;
  };
  // estira solo el centro (3 tramos) para piezas alargadas como los bloques de la torre
  K.draw3 = function (ctx, im, x, y, w, h, cap) {
    if (!im) return false; var sc = Math.round(im.width * (cap || 0.14)), dc = Math.min(w / 2, sc * (h / im.height));
    ctx.drawImage(im, 0, 0, sc, im.height, x, y, dc, h);
    ctx.drawImage(im, sc, 0, im.width - sc * 2, im.height, x + dc, y, Math.max(0, w - dc * 2), h);
    ctx.drawImage(im, im.width - sc, 0, sc, im.height, x + w - dc, y, dc, h); return true;
  };
  // insignias que saltan (¡PERFECTO!, ¡COMBO!…): K.pop('art.ui_combo'); en cada frame K.drawPops(ctx, dt)
  var pops = [];
  K.pop = function (path, x, y, w) { if (K.img(path)) pops.push({ p: path, x: x, y: y, w: w || 230, t: 0 }); };
  K.drawPops = function (ctx, dt) {
    for (var i = pops.length - 1; i >= 0; i--) {
      var b = pops[i], im = K.img(b.p); b.t += dt; if (b.t > 1.1 || !im) { pops.splice(i, 1); continue; }
      var k = b.t < 0.18 ? 0.4 + (b.t / 0.18) * 0.75 : b.t < 0.3 ? 1.15 - ((b.t - 0.18) / 0.12) * 0.15 : 1;
      var w = b.w * k, h = w * im.height / im.width;
      ctx.globalAlpha = b.t > 0.85 ? Math.max(0, 1 - (b.t - 0.85) / 0.25) : 1;
      ctx.drawImage(im, b.x - w / 2, b.y - h / 2 - b.t * 14, w, h); ctx.globalAlpha = 1;
    }
  };
  // efectos de sprite (polvo, explosión): K.fx('art.fx_polvo', x, y, size, dur)
  var fxs = [];
  K.fx = function (path, x, y, size, dur) { if (K.img(path)) fxs.push({ p: path, x: x, y: y, s: size || 40, d: dur || 0.4, t: 0 }); };
  K.drawFx = function (ctx, dt) {
    for (var i = fxs.length - 1; i >= 0; i--) {
      var f = fxs[i], im = K.img(f.p); f.t += dt; if (f.t > f.d || !im) { fxs.splice(i, 1); continue; }
      var q = f.t / f.d, s = f.s * (0.55 + q * 0.7), h = s * im.height / im.width;
      ctx.globalAlpha = 1 - q * q; ctx.drawImage(im, f.x - s / 2, f.y - h / 2, s, h); ctx.globalAlpha = 1;
    }
  };
  function loadImgs(av) {
    var jobs = [], done = 0;
    // avisa al hub de cuánto lleva cargado (pantalla de carga con el avatar corriendo)
    function tick() { done++; post({ type: 'kgh:progress', p: jobs.length ? done / jobs.length : 1 }); }
    function add(path, src) { if (!src) return; jobs.push(new Promise(function (res) { var i = new Image(); i.onload = function () { K.imgs[path] = i; tick(); res(); }; i.onerror = function () { tick(); res(); }; i.src = src; })); }
    if (av) {
      add('portrait', av.portrait); add('car', av.car);
      ['idle', 'run1', 'run2', 'run3', 'run4', 'jump', 'win', 'back1', 'back2'].forEach(function (k) { add('body.' + k, av.body && av.body[k]); });
      ['idle', 'run1', 'run2', 'run3', 'run4', 'jump'].forEach(function (k) { add('pixel.' + k, av.pixel && av.pixel[k]); });
      if (av.palette) K.pal = av.palette;
    }
    var gh = K.opts && K.opts.ghost;
    if (gh && gh.img) Object.keys(gh.img).forEach(function (k) { add('ghost.' + k, gh.img[k]); });
    var art = (K.opts && K.opts.art) || {};
    Object.keys(art).forEach(function (k) { if (Array.isArray(art[k])) art[k].forEach(function (u, i) { add('art.' + k + i, u); }); else add('art.' + k, art[k]); });
    return Promise.all(jobs);
  }
  function go() {
    if (K.started) return; K.started = true;
    // con las imágenes ya cargadas, vuelve a pintar la escena de salida (la primera se pintó sin arte)
    try { K.redraw && K.redraw(); } catch (e) {}
    post({ type: 'kgh:ready' });
    // duelo: los dos empiezan a la vez (startAt = hora local en que debe sonar «¡YA!»)
    var wait = K.opts && K.opts.startAt ? Math.max(0, K.opts.startAt - Date.now() - 1940) : 0;
    setTimeout(function () {
      countdown(function () {
        K.t0 = performance.now(); startFn && startFn();
        // límite de tiempo (duelo): al acabar, cuenta la puntuación que llevas
        if (K.opts && K.opts.limitMs) K.limitTimer = setTimeout(function () { if (K.ended) return; banner('¡TIEMPO!'); K.end(lastScore, { tiempo: Math.round(K.opts.limitMs / 1000) }); }, K.opts.limitMs);
      });
    }, wait);
  }
  function banner(txt) {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font:900 72px Archivo,system-ui,sans-serif;color:#F5C542;text-shadow:4px 4px 0 #131210;pointer-events:none;z-index:9';
    d.textContent = txt; document.body.appendChild(d);
  }
  K.banner = banner;
  function countdown(done) {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font:900 96px Archivo,system-ui,sans-serif;color:#FFF6EC;text-shadow:4px 4px 0 #131210;pointer-events:none;z-index:9';
    document.body.appendChild(d); var n = 3;
    (function tick() { if (n === 0) { d.textContent = '¡YA!'; K.sfx('perfect'); setTimeout(function () { d.remove(); done(); }, 380); return; } d.textContent = n; K.sfx('tick'); n--; setTimeout(tick, 520); })();
  }
  function showStandaloneEnd(score) {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;background:rgba(19,18,16,.82);color:#EDE7D8;font-family:Archivo,system-ui,sans-serif;z-index:10';
    d.innerHTML = '<div style="font:500 13px monospace;letter-spacing:.08em">FIN DE LA PARTIDA</div><div style="font-weight:900;font-size:64px"></div><button style="font:500 14px monospace;padding:12px 18px;border:2px solid #EDE7D8;background:#E5391B;color:#FFF6EC;box-shadow:4px 4px 0 #000">REPETIR</button>';
    d.children[1].textContent = String(score);
    d.querySelector('button').onclick = function () { location.reload(); };
    document.body.appendChild(d);
  }
  window.addEventListener('message', function (e) {
    var m = e.data;
    // teclas que el hub reenvía cuando el foco está fuera del juego
    if (m && m.type === 'kgh:key' && (m.kind === 'keydown' || m.kind === 'keyup')) { try { window.dispatchEvent(new KeyboardEvent(m.kind, { code: String(m.code), key: String(m.key || ''), repeat: !!m.repeat, bubbles: true })); } catch (er) {} return; }
    if (m && m.type === 'kgh:ghostlive' && Array.isArray(m.f)) {
      if (!K.ghost) K.ghost = { nick: String(m.nick || 'RIVAL').slice(0, 18), f: [], s: [], live: true };
      m.f.forEach(function (fr) { if (Array.isArray(fr) && fr.length >= 4 && (!K.ghost.f.length || fr[0] > K.ghost.f[K.ghost.f.length - 1][0])) K.ghost.f.push(fr.map(Number)); });
      if (m.done) K.ghost.live = false;
      return;
    }
    if (!m || m.type !== 'kgh:init') return;
    K.inHub = true; K.avatar = m.avatar || null;
    if (m.opts && m.opts.font && window.FontFace) { try { var ff = new FontFace('Archivo', 'url(' + m.opts.font + ')', { weight: '100 900', stretch: '62% 125%' }); ff.load().then(function (f) { document.fonts.add(f); }); } catch (e) {} } if (typeof m.seed === 'number') K.seed = m.seed >>> 0; K.opts = m.opts || K.opts;
    var og = K.opts && K.opts.ghost;
    if (og && (Array.isArray(og.f) || og.live)) K.ghost = { nick: String(og.nick || 'RIVAL').slice(0, 18).toUpperCase(), f: Array.isArray(og.f) ? og.f : [], s: Array.isArray(og.s) ? og.s : [], live: !!og.live };
    K.live = !!(K.opts && K.opts.live);
    loadImgs(K.avatar).then(go);
  });
  document.addEventListener('DOMContentLoaded', function () {
    post({ type: 'kgh:hello', game: GAME, v: 1 });
    setTimeout(function () { if (!K.inHub) loadImgs(null).then(go); }, window.parent !== window ? 2500 : 50);
  });
  // nada cuenta hasta que acaba la cuenta atrás
  ['pointerdown', 'pointerup', 'keydown'].forEach(function (t) { window.addEventListener(t, function (e) { if (!K.t0 || K.ended) { if (t !== 'pointerup' || !K.t0) e.stopImmediatePropagation(); } }, true); });
  // ayudas comunes
  K.particles = function () {
    var ps = [];
    return {
      burst: function (x, y, color, n, spd) { for (var i = 0; i < (n || 10); i++) { var a = Math.random() * Math.PI * 2, v = (spd || 120) * (0.4 + Math.random()); ps.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.5 + Math.random() * 0.4, t: 0, c: color, s: 2 + Math.random() * 3 }); } },
      step: function (ctx, dt) { for (var i = ps.length - 1; i >= 0; i--) { var p = ps[i]; p.t += dt; if (p.t > p.life) { ps.splice(i, 1); continue; } p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } ctx.globalAlpha = 1; },
    };
  };
  K.text = function (ctx, txt, x, y, size, color, align) {
    ctx.font = '900 ' + size + 'px Archivo, system-ui, sans-serif'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size / 7); ctx.strokeStyle = '#131210'; ctx.lineJoin = 'round'; ctx.strokeText(txt, x, y); ctx.fillStyle = color || '#FFF6EC'; ctx.fillText(txt, x, y);
  };
  // muñeco por defecto si no hay avatar
  K.drawDefault = function (ctx, x, y, h, pose) {
    var s = h / 150; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = 3; ctx.strokeStyle = '#131210';
    ctx.fillStyle = K.pal.bottom; ctx.fillRect(-14, -50, 12, 42); ctx.strokeRect(-14, -50, 12, 42); ctx.fillRect(2, -50, 12, 42); ctx.strokeRect(2, -50, 12, 42);
    ctx.fillStyle = K.pal.top; ctx.fillRect(-20, -92, 40, 46); ctx.strokeRect(-20, -92, 40, 46);
    ctx.fillStyle = K.pal.skin; ctx.beginPath(); ctx.arc(0, -118, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#131210'; ctx.beginPath(); ctx.arc(-9, -118, 3, 0, 7); ctx.arc(9, -118, 3, 0, 7); ctx.fill(); ctx.restore();
  };
})();
