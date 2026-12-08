import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { X, RotateCcw, Swords, ShieldCheck, ShieldAlert, Trophy, Search, Ghost } from 'lucide-react';
import bridge from '../games/kgh-bridge.js?raw';
import kittRun from '../games/kitt-run.html?raw';
import turboKitt from '../games/turbo-kitt.html?raw';
import pixelSalto from '../games/pixel-salto.html?raw';
import torreKitt from '../games/torre-kitt.html?raw';
import bloquesKitt from '../games/bloques-kitt.html?raw';
import orbitaKitt from '../games/orbita-kitt.html?raw';
import kittBeat from '../games/kitt-beat.html?raw';
import miniGolf from '../games/mini-golf-kitt.html?raw';
import serpiente from '../games/serpiente-kitt.html?raw';
import kittGancho from '../games/kitt-gancho.html?raw';
import kittSurf from '../games/kitt-surf.html?raw';
import dardos from '../games/dardos-kitt.html?raw';
import archivoUrl from '../assets/fonts/archivo-wdth.woff2';
import BG_RUN from '../assets/art/bg_run.webp';
import BG_PIXEL from '../assets/art/bg_pixel.webp';
import BG_TORRE from '../assets/art/bg_torre.webp';
import BG_BLOQUES from '../assets/art/bg_bloques.webp';
import CRATE from '../assets/art/prop_crate.webp';
import DRONE from '../assets/art/prop_drone.webp';
import { pick, g as gart } from '../lib/gart';
import COIN_I from '../assets/art/i_coin.webp';
import { toast } from '../lib/store';
import { useStore, sendMessage, recordRun, PlayCtx, RunResult, sendChallenge, allPlayers, getState, enterTournament, friendIds, friendsBoard, gameBoard, gameRank, bigRival } from '../lib/store';
import { COVER_IMG } from '../components/Cover';
import { buildSpritePack, SpritePack } from '../lib/avatar/sprites';
import { GAME, RunReport, AVATAR_MODE_LABEL } from '../lib/games';
import { Avatar, Btn, Label, Sheet, BotTag, Sticker, cx } from '../components/ui';
import { Nav } from '../components/shell';
import { fmt, newSeed } from '../lib/rng';
import { activeTournaments } from '../lib/tournaments';
import { duelState, useDuel, onRivalFrames, duelScore, duelEnd, duelPlaying, duelLeave, botScoreAt, quickDuel, inviteFriend, cancelDuel, DuelState } from '../lib/duel';
import { BetChips } from './Bets';
import { GhostData, GhostSpec, cleanGhost, fetchGhost, ghostScoreAt, saveLocalGhost, uploadGhost } from '../lib/ghosts';

export const GAME_SRC: Record<string, string> = { 'kitt-run': kittRun, 'turbo-kitt': turboKitt, 'pixel-salto': pixelSalto, 'torre-kitt': torreKitt, 'bloques-kitt': bloquesKitt, 'orbita-kitt': orbitaKitt, 'kitt-surf': kittSurf, 'kitt-beat': kittBeat, 'mini-golf-kitt': miniGolf, 'serpiente-kitt': serpiente, 'kitt-gancho': kittGancho, 'dardos-kitt': dardos };
async function gameArt(game: string): Promise<Record<string, unknown>> {
  switch (game) {
    case 'kitt-run': return { bg: BG_RUN, crate: CRATE, drone: DRONE, coin: COIN_I, ...pick(['run_', 'fx_polvo']) };
    case 'turbo-kitt': return { coin: COIN_I, ...pick(['tb_', 'fx_']) };
    case 'pixel-salto': return { bg: BG_PIXEL, ...pick(['px_']) };
    case 'torre-kitt': return { bg: BG_TORRE, ...pick(['tw_', 'ui_perfecto', 'fx_polvo']) };
    case 'bloques-kitt': return { bg: BG_BLOQUES, ...pick(['bl_', 'ui_combo']) };
    case 'orbita-kitt': return pick(['orb_', 'ui_combo']);
    case 'kitt-surf': return pick(['surf_', 'ui_perfecto']);
    case 'kitt-beat': return pick(['bt_', 'ui_combo']);
    case 'mini-golf-kitt': return pick(['gl_']);
    case 'serpiente-kitt': return pick(['sn_']);
    case 'kitt-gancho': return pick(['gh_']);
    case 'dardos-kitt': return pick(['dt_']);
  }
  return {};
}
// Pantalla de carga: el avatar corre sobre la barra mientras se preparan sus sprites y el arte del juego.
// Así nunca se ve el juego con los gráficos de reserva (los antiguos) mientras cargan las imágenes.
function RunLoader({ dna, pack, p, title, sub }: { dna: any; pack: SpritePack | null; p: number; title: string; sub: string }) {
  const frames = pack ? [pack.body.run1, pack.body.run4 || pack.body.run1, pack.body.run2, pack.body.run3 || pack.body.run1, pack.body.run4 || pack.body.run1, pack.body.run2] : [];
  const [f, setF] = useState(0);
  useEffect(() => { if (!frames.length) return; const k = setInterval(() => setF((x) => (x + 1) % frames.length), 80); return () => clearInterval(k); }, [frames.length]);
  const pct = Math.max(0.04, Math.min(1, p));
  return <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 px-8" style={{ background: 'radial-gradient(120% 70% at 50% 30%, #3b1d6e 0%, #1a1036 60%, #0f0a22 100%)' }}>
    <div className="text-center"><div className="font-display font-black uppercase text-[#FFF6EC] text-[28px] leading-none drop-shadow">{title}</div><div className="mono text-[11px] text-[#C9A7E8] mt-1">{sub}</div></div>
    <div className="relative w-full max-w-[420px] pt-[96px]">
      <div className="absolute bottom-[14px] -translate-x-1/2 transition-[left] duration-300 ease-out" style={{ left: `${pct * 100}%` }}>
        {frames.length ? <img src={frames[f]} alt="" className="w-[72px] h-[108px] object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,.45)]" draggable={false} /> : <Avatar dna={dna} crop="full" pose="run1" size={72} frame={false} className="bob" />}
      </div>
      <div className="h-4 rounded-full bg-black/40 border-2 border-[#F5C542]/60 overflow-hidden shadow-inner">
        <div className="h-full rounded-full transition-[width] duration-300 ease-out" style={{ width: `${pct * 100}%`, background: 'linear-gradient(90deg,#F5C542,#F97316,#E5391B)' }} />
      </div>
      <div className="mono text-[11px] text-[#EDE7D8] text-center mt-2 tabular-nums">{Math.round(pct * 100)}%</div>
    </div>
  </div>;
}

export const withBridge = (html: string) => html.replace('/*KGH_BRIDGE*/', bridge.replace(/<\/script/gi, '<\\/script'));

export function RivalPicker({ open, onClose, onPick, game }: { open: boolean; onClose: () => void; onPick: (uid: string, bet: number) => void; game?: string }) {
  const ps = useStore((s) => allPlayers(s)); const me = useStore((s) => s.me); const online = useStore((s) => s.online);
  const [q, setQ] = useState(''); const [bet, setBet] = useState(0);
  const fr = useStore((s) => friendIds(s));
  const list = ps.filter((p) => p.uid !== me?.uid && (!q || p.nick.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => Number(fr.includes(b.uid)) - Number(fr.includes(a.uid)) || Number(!!a.bot) - Number(!!b.bot));
  return <Sheet open={open} onClose={onClose} title="¿A quién retas?">
    <BetChips value={bet} onChange={setBet} className="mb-3" />
    <label className="flex items-center gap-2 brut bg-bg2 px-3 h-11 mb-3"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca por nombre" className="bg-transparent flex-1 outline-none font-serif" aria-label="Buscar jugador" /></label>
    <div className="flex flex-col gap-2">{list.slice(0, 40).map((p) => (
      <button key={p.uid} onClick={() => onPick(p.uid, bet)} className="brut bg-card p-2 flex items-center gap-3 text-left lift">
        <Avatar dna={p.dna} size={40} />
        <div className="flex-1 min-w-0"><div className="font-display font-black truncate">{p.nick}{p.bot && <BotTag />}{fr.includes(p.uid) && <span className="ml-2 mono text-[9px] px-1 bg-lila text-[#131210]">AMIGO</span>}{online.some((o) => o.uid === p.uid) && <span className="ml-2 mono text-[9px] text-[#22C55E]">● EN LÍNEA</span>}</div>
          <div className="mono text-[10px] text-ink2">Nivel {p.level}{game && p.best[game] ? ` · mejor ${fmt(p.best[game].s)}` : ''}</div></div>
        <Swords size={18} />
      </button>))}</div>
  </Sheet>;
}

// Imágenes del rival que necesita cada juego para pintar su fantasma
function ghostImgs(game: string, pk: SpritePack): Record<string, string> {
  const o: Record<string, string | undefined> = {};
  if (game === 'kitt-run') { (['run1', 'run2', 'run3', 'run4', 'jump'] as const).forEach((k) => { o['body.' + k] = (pk.body as any)[k]; }); }
  if (game === 'turbo-kitt') o.car = pk.car;
  if (game === 'pixel-salto') o['pixel.idle'] = (pk as any).pixel?.idle;
  if (game === 'orbita-kitt') o.portrait = pk.portrait;
  if (game === 'kitt-surf') (['idle', 'jump', 'win'] as const).forEach((k) => { o['body.' + k] = (pk.body as any)[k]; });
  return Object.fromEntries(Object.entries(o).filter(([, v]) => !!v)) as Record<string, string>;
}
type LiveGhost = { nick: string; dna?: any; data: GhostData | null; img: Record<string, string>; self?: boolean; live?: boolean };

export function PlayScreen({ p, go, back }: { p: { game: string; seed?: number; ctx: PlayCtx; ghost?: GhostSpec }; go: (n: Nav) => void; back: () => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!;
  const g = GAME[p.game];
  const [pack, setPack] = useState<SpritePack | null>(null);
  const [loadP, setLoadP] = useState(0); // carga del juego (0..1)
  const [ready, setReady] = useState(false);
  const [art, setArt] = useState<Record<string, unknown> | null>(null);
  const [seed, setSeed] = useState(p.seed ?? newSeed());
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<{ rep: RunReport; res: RunResult } | null>(null);
  const [picker, setPicker] = useState(false);
  const [ctx, setCtx] = useState<PlayCtx>(p.ctx);
  const frame = useRef<HTMLIFrameElement>(null);
  const mc = useRef({ t0: 0, inputs: 0, done: false });
  const mcWait = useRef<any>(0);
  useEffect(() => () => clearTimeout(mcWait.current), []);
  const srcdoc = useMemo(() => withBridge(GAME_SRC[p.game] || ''), [p.game]);

  // Fantasma: el del rival si contestas un reto, o el que has elegido (tu récord o el de un amigo). Solo juegos propios.
  const [ghostSrc, setGhostSrc] = useState<GhostSpec | null>(() => p.ghost || null);
  const [ghost, setGhost] = useState<LiveGhost | null | undefined>(undefined); // undefined = cargando
  const [live, setLive] = useState({ s: 0, t: 0 });
  const isDuel = ctx.type === 'duel';
  const duel = useDuel();
  const trackBuf = useRef<number[][]>([]);
  const ended = useRef(false);
  useEffect(() => {
    if (isDuel) {
      // duelo: el fantasma es el rival en directo (los bots no tienen silueta, solo puntos)
      const r = duelState().rival; if (!r || r.bot || !GAME_SRC[p.game]) { setGhost(null); return; }
      let alive = true; setGhost(undefined);
      const tm = setTimeout(() => { if (alive) setGhost({ nick: r.nick, dna: r.dna, data: null, img: {}, live: true }); }, 2500);
      buildSpritePack(r.dna, r.nick, r.level || 1).then((pk) => { if (alive) { clearTimeout(tm); setGhost({ nick: r.nick, dna: r.dna, data: null, img: ghostImgs(p.game, pk), live: true }); } }).catch(() => { if (alive) { clearTimeout(tm); setGhost({ nick: r.nick, dna: r.dna, data: null, img: {}, live: true }); } });
      return () => { alive = false; clearTimeout(tm); };
    }
    let src: GhostSpec | null = ghostSrc;
    if (!src && ctx.type === 'chal-answer') { const r = allPlayers(getState()).find((x) => x.uid === ctx.chal.from); if (r && !r.bot) src = { uid: r.uid, nick: r.nick, dna: r.dna, level: r.level }; }
    if (!src || !GAME_SRC[p.game]) { setGhost(null); return; }
    let alive = true; setGhost(undefined);
    const myUid = getState().backend?.uid || me.uid; const self = src.uid === me.uid || src.uid === myUid;
    const tm = setTimeout(() => { if (alive) setGhost(null); }, 6000);
    (async () => {
      const data = src!.data || await fetchGhost(self ? myUid : src!.uid, p.game, seed, myUid);
      let img: Record<string, string> = {};
      if (data && data.f.length && src!.dna) { try { img = ghostImgs(p.game, await buildSpritePack(src!.dna as any, src!.nick, src!.level || 1)); } catch { /* sin sprites del rival */ } }
      if (!alive) return; clearTimeout(tm);
      if (!data && (p.ghost && ghostSrc === p.ghost)) toast(self ? 'Aún no hay fantasma de tu récord en este navegador' : `${src!.nick} aún no tiene fantasma en este juego: se graba en su próximo récord`, 'warn');
      setGhost(data ? { nick: self ? 'TU RÉCORD' : src!.nick, dna: src!.dna, data, img, self } : null);
    })();
    return () => { alive = false; clearTimeout(tm); };
  }, [run, ghostSrc]);
  useEffect(() => { Promise.all([buildSpritePack(me.dna, me.nick, me.level), gameArt(p.game)]).then(([pk, a]) => { setArt(a); setPack(pk); }); }, []);
  useEffect(() => {
    if (!isDuel) return;
    const off = onRivalFrames((f, done) => { try { frame.current?.contentWindow?.postMessage({ type: 'kgh:ghostlive', nick: duelState().rival?.nick, f, done }, '*'); } catch { /* */ } });
    return () => { off(); };
  }, [isDuel]);
  // al salir de un duelo: si aún jugabas, cuenta lo que llevabas; si ya acabó, se cierra
  const liveRef = useRef(live); liveRef.current = live;
  useEffect(() => () => { if (isDuel) { if (!ended.current && duelState().phase === 'jugando') { ended.current = true; duelEnd(liveRef.current.s); } duelLeave(); } }, []);
  useEffect(() => {
    if (!pack) return;
    const onMsg = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const m = e.data; if (!m || typeof m !== 'object') return;
      if (m.type === 'kgh:progress') { setLoadP(Math.max(0, Math.min(1, Number(m.p) || 0))); return; }
      if (m.type === 'kgh:ready') { setLoadP(1); setTimeout(() => setReady(true), 250); return; }
      if (m.type === 'kgh:hello') {
        const ds = duelState();
        const gopt = ghost && ghost.live ? { nick: ghost.nick, live: true, f: [], img: ghost.img } : ghost && ghost.data ? { nick: ghost.nick, f: ghost.data.f, s: ghost.data.s, img: ghost.img } : undefined;
        frame.current.contentWindow!.postMessage({ type: 'kgh:init', avatar: pack, seed, opts: { sound: w.settings.sound, mode: ctx.type, font: archivoUrl, art, ghost: gopt, ...(isDuel ? { startAt: ds.startAt, limitMs: ds.limit, live: true } : {}) } }, '*');
      }
      if (m.type === 'kgh:ready' && isDuel) duelPlaying();
      if (m.type === 'kgh:track') { if (isDuel && Array.isArray(m.f)) trackBuf.current.push(m.f); return; }
      if (m.type === 'kgh:score') {
        const sc = Number(m.score) || 0, ms = Number(m.t) || 0; setLive({ s: sc, t: ms / 1000 });
        if (isDuel) duelScore(sc, ms, trackBuf.current.splice(0));
        return;
      }
      if (g.src) {
        // El juego avisa «hola» al empezar a cargar y «listo» (kgh:mc-ready) cuando ha cargado y pintado. Si no avisa (versión
        // antigua), a los 12 s se quita el loader igualmente.
        if (m.type === 'kgh:mc-hello') {
          mc.current = { t0: performance.now(), inputs: 0, done: false }; setLoadP(0.55);
          clearTimeout(mcWait.current); mcWait.current = setTimeout(() => { setLoadP(1); setReady(true); }, 12000);
          if (pack.body.back1) frame.current.contentWindow!.postMessage({ type: 'kgh:avatar', back: pack.body.back1, back2: pack.body.back2, name: pack.name }, '*');
          return;
        }
        if (m.type === 'kgh:mc-ready') { clearTimeout(mcWait.current); mc.current.t0 = performance.now(); setLoadP(1); setTimeout(() => setReady(true), 150); return; }
        if (m.type === 'kgh:inputs') { mc.current.inputs = Math.max(mc.current.inputs, Number(m.n) || 0); return; }
        if (m.mc === 'end' && !mc.current.done) {
          mc.current.done = true;
          const rep: RunReport = { game: p.game, score: Math.max(0, Math.floor(Number(m.score) || 0)), durationMs: Math.round(performance.now() - (mc.current.t0 || performance.now())), inputs: mc.current.inputs, seed, stats: {} };
          const res = recordRun(rep, ctx);
          setTimeout(() => setResult({ rep, res }), 1400);
        }
        return;
      }
      if (m.type === 'kgh:end') {
        const rep: RunReport = { game: p.game, score: Math.max(0, Math.floor(Number(m.score) || 0)), durationMs: Number(m.durationMs) || 0, inputs: Number(m.inputs) || 0, seed, stats: typeof m.stats === 'object' ? m.stats : {} };
        const isBest = rep.score > (getState().me?.best[p.game]?.s || 0);
        if (isDuel && !ended.current) { ended.current = true; if (trackBuf.current.length) duelScore(rep.score, rep.durationMs, trackBuf.current.splice(0)); duelEnd(rep.score); }
        const res = recordRun(rep, ctx);
        // guarda el fantasma de esta partida; los de récords y retos se suben para que tus amigos corran contra ellos
        const gd = cleanGhost(m.ghost);
        if (gd) {
          saveLocalGhost(p.game, seed, gd, isBest && res.ok);
          const uid = getState().backend?.uid;
          if (uid && res.ok && (isBest || ctx.type === 'chal-send')) uploadGhost(uid, p.game, seed, gd);
        }
        setResult({ rep, res });
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [pack, seed, run, ctx, ghost]);

  // Teclado en navegador: el juego va en un iframe y sin foco no recibe las teclas. Se le da el foco al empezar y,
  // si el foco está en el hub, las teclas de juego se reenvían al iframe.
  useEffect(() => {
    if (!ready) return;
    const f = frame.current; try { f?.focus(); f?.contentWindow?.focus(); } catch { /* */ }
    const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'Enter', 'ShiftLeft', 'ShiftRight'];
    const fwd = (e: KeyboardEvent) => {
      if (!KEYS.includes(e.code) || !frame.current?.contentWindow || result) return;
      const t = e.target as HTMLElement; if (t && /INPUT|TEXTAREA/.test(t.tagName)) return;
      e.preventDefault();
      frame.current.contentWindow.postMessage({ type: 'kgh:key', kind: e.type, code: e.code, key: e.key, repeat: e.repeat }, '*');
    };
    window.addEventListener('keydown', fwd); window.addEventListener('keyup', fwd);
    return () => { window.removeEventListener('keydown', fwd); window.removeEventListener('keyup', fwd); };
  }, [ready, run, !!result]);
  const isCar = g.avatarMode === 'coche' || g.id === 'mc-race';
  // Marco de escritorio: en pantallas anchas el juego va en una columna 9:16 (como en el móvil) con el arte del juego
  // difuminado detrás y paneles a los lados (récord, rival y ranking de amigos). Neon Speed se queda a pantalla completa.
  const area = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = area.current; if (!el) return;
    const f = () => setBox({ w: el.clientWidth, h: el.clientHeight }); f();
    const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, []);
  const wide = g.id !== 'mc-race' && box.w >= 820 && box.w > box.h * 1.1;
  const colW = wide ? Math.min(Math.round(box.h * 9 / 16), 600) : 0;
  const side = wide ? Math.min(330, Math.floor((box.w - colW) / 2) - 40) : 0;
  const desktop = typeof matchMedia !== 'undefined' && matchMedia('(pointer: fine)').matches;
  const [hint, setHint] = useState(false);
  useEffect(() => { if (!ready || !isCar || !desktop) return; setHint(true); const t = setTimeout(() => setHint(false), 5000); return () => clearTimeout(t); }, [ready, run]);

  const again = (keepGhost = false) => {
    if (ctx.type === 'tourn') { const t = activeTournaments().find((x) => x.id === (ctx as any).tid); if (!t || !enterTournament(t)) return; }
    if (keepGhost && ghost) {
      // revancha contra el mismo fantasma: misma semilla
      if (ctx.type === 'chal-answer') { const r = allPlayers(getState()).find((x) => x.uid === ctx.chal.from); setGhostSrc({ uid: ctx.chal.from, nick: ghost.nick, dna: r?.dna, level: r?.level, data: ghost.data }); setCtx({ type: 'free' }); }
      else setGhostSrc((gs) => (gs ? { ...gs, data: ghost.data } : gs));
    } else {
      if (ctx.type === 'chal-answer' || ctx.type === 'chal-send') setCtx({ type: 'free' });
      if (ctx.type === 'free' || ghostSrc) setSeed(newSeed());
      setGhostSrc(null);
    }
    setLive({ s: 0, t: 0 }); setResult(null); setReady(false); setLoadP(0); setRun((r) => r + 1);
  };
  const rival = ctx.type === 'chal-answer' ? getState().others.concat(getState().bots).find((x) => x.uid === ctx.chal.from) : undefined;
  const label = isDuel ? `DUELO EN DIRECTO · CONTRA ${(duel.rival?.nick || 'RIVAL').toUpperCase()}` : ghost && ctx.type !== 'chal-answer' ? `CONTRA EL FANTASMA DE ${ghost.self ? 'TU RÉCORD' : ghost.nick.toUpperCase()}` : ctx.type === 'tourn' ? 'TORNEO' : ctx.type === 'chal-answer' ? `RETO DE ${rival?.nick?.toUpperCase() || 'RIVAL'} · SUPERA ${fmt(ctx.chal.s)}` : ctx.type === 'chal-send' ? 'RETO · TU MARCA SERÁ SU OBJETIVO' : 'PARTIDA LIBRE';

  return <div className="fixed inset-0 z-50 bg-[#131210] flex flex-col">
    <div className="h-12 flex items-center justify-between px-2 border-b-2 border-[#EDE7D8] text-[#EDE7D8] shrink-0">
      <button onClick={back} className="w-10 h-10 flex items-center justify-center" aria-label="Salir"><X /></button>
      <div className="text-center min-w-0"><div className="font-display font-black uppercase leading-none truncate">{g.name}</div><div className="mono text-[9px] text-[#E8B71A] truncate">{label}</div></div>
      <div className="w-10 h-10 flex items-center justify-center"><Avatar dna={me.dna} size={30} /></div>
    </div>
    <div ref={area} className="flex-1 relative overflow-hidden">
      {wide && <div className="absolute inset-0 bg-cover bg-center scale-110 blur-2xl brightness-[.4] saturate-[1.2]" style={{ backgroundImage: `url(${COVER_IMG[g.id] || ''})` }} />}
      {wide && side >= 210 && <DeskPanels game={g.id} ctx={ctx} side={side} col={colW} keys={isCar && desktop} />}
      <div className={wide ? 'absolute top-0 bottom-0 left-1/2 -translate-x-1/2 shadow-[0_0_48px_rgba(0,0,0,.65)] border-x-2 border-[#EDE7D8]/20' : 'absolute inset-0'} style={wide ? { width: colW } : undefined}>
      {(!pack || !ready || ghost === undefined) && <RunLoader dna={me.dna} pack={pack} p={pack ? 0.35 + loadP * 0.65 : 0.12} title={g.name} sub={!pack ? `PREPARANDO ${AVATAR_MODE_LABEL[g.avatarMode].toUpperCase()}…` : 'CARGANDO EL JUEGO…'} />}
      {pack && ghost !== undefined && (g.src
        ? <iframe key={run} ref={frame} title={g.name} src={`mc/${g.src}.html#seed=${seed}`} sandbox="allow-scripts" allow="autoplay; fullscreen" className="absolute inset-0 w-full h-full border-0" />
        : <iframe key={run} ref={frame} title={g.name} srcDoc={srcdoc} sandbox="allow-scripts" className="absolute inset-0 w-full h-full border-0" />)}
      {hint && !result && <div className="absolute left-1/2 -translate-x-1/2 bottom-6 z-10 pointer-events-none flex items-center gap-2 bg-[#131210]/85 text-[#EDE7D8] px-3 py-2 rounded-full mono text-[11px]">
        <span className="flex gap-1">{['←', '→'].map((k) => <span key={k} className="w-6 h-6 rounded border-2 border-[#EDE7D8] flex items-center justify-center">{k}</span>)}</span>o<span className="flex gap-1">{['A', 'D'].map((k) => <span key={k} className="w-6 h-6 rounded border-2 border-[#EDE7D8] flex items-center justify-center">{k}</span>)}</span>para girar{g.id === 'mc-race' ? ' · ↓ / S frena' : ''}
      </div>}
      </div>
      {ready && isDuel && !result && duel.rival ? <VersusBar me={me} live={live} rival={duelRival(duel, live.t)} /> : null}
      {ready && !isDuel && !result && (ghost?.data?.s.length || ctx.type === 'chal-answer') ? <VersusBar me={me} live={live}
        rival={ghost?.data?.s.length ? (() => { const r = ghostScoreAt(ghost.data, live.t)!; return { nick: ghost.nick, dna: ghost.self ? me.dna : ghost.dna, s: r.s, done: r.done, final: r.final }; })()
          : { nick: rival?.nick || 'RIVAL', dna: rival?.dna, s: (ctx as any).chal?.s || 0, done: true, final: (ctx as any).chal?.s || 0, target: true }} /> : null}
      {result && isDuel && <DuelResult g={g.id} rep={result.rep} res={result.res} duel={duel} live={live} onBack={back} />}
      {result && !isDuel && <ResultPanel g={g.id} rep={result.rep} res={result.res} ctx={ctx} onAgain={() => again(false)} onGhost={ghost ? () => again(true) : undefined} ghostNick={ghost?.nick} onBack={back} onChallenge={() => setPicker(true)} go={go} />}
    </div>
    <RivalPicker open={picker} onClose={() => setPicker(false)} game={p.game} onPick={(uid, bet) => { setPicker(false); if (result) { sendChallenge(p.game, result.rep.seed, result.rep.score, uid, bet ? `Me juego ${bet} monedas` : '¿Lo superas?', bet); const bu = getState().backend?.uid; if (bu) uploadGhost(bu, p.game, result.rep.seed); } }} />
  </div>;
}

// Puntos del rival del duelo en este segundo (en directo, o simulados si es un bot)
function duelRival(d: DuelState, t: number) {
  const r = d.rival!;
  if (r.bot && d.bot) { const s = botScoreAt(t); const done = t >= d.bot.dur; return { nick: r.nick, dna: r.dna, s: done ? d.bot.target : s, done, final: done ? d.bot.target : s }; }
  const fin = d.rivalFin; return { nick: r.nick, dna: r.dna, s: fin ?? d.rivalLive.s, done: fin !== undefined, final: fin ?? d.rivalLive.s, off: d.off && fin === undefined };
}

// Fin del duelo: espera a que acabe el rival (viendo sus puntos en vivo) y enseña quién gana y el premio
function DuelResult({ g, rep, res, duel, live, onBack }: { g: string; rep: RunReport; res: RunResult; duel: DuelState; live: { s: number; t: number }; onBack: () => void }) {
  const me = useStore((s) => s.me)!; const r = duel.rival;
  const out = duel.res?.outcome;
  const [t, setT] = useState(live.t);
  useEffect(() => { if (duel.res || !r?.bot) return; const k = setInterval(() => setT((x) => x + 0.25), 250); return () => clearInterval(k); }, [!!duel.res]);
  const rv = r ? duelRival(duel, Math.max(t, live.t)) : null;
  const stickers = me.stickers.slice(0, 6);
  const [sent, setSent] = useState(false);
  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-[#131210]/85 flex items-center justify-center p-4 overflow-y-auto z-20">
    {out === 'win' && <motion.img src={gart('ui_confeti')} alt="" initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1.7, opacity: [0, 1, 0.85] }} transition={{ duration: 0.9 }} className="absolute top-[8%] w-[360px] pointer-events-none" />}
    <motion.div initial={{ y: 30, scale: 0.95 }} animate={{ y: 0, scale: 1 }} className="w-full max-w-[380px] bg-bg text-ink brut hard p-5 grain relative">
      <Label>{!out ? 'DUELO EN DIRECTO' : out === 'win' ? '¡GANAS EL DUELO!' : out === 'lose' ? 'PIERDES EL DUELO' : 'EMPATE'}</Label>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 my-3">
        <div className="text-center"><Avatar dna={me.dna} crop="full" pose={out === 'win' ? 'win' : 'idle'} size={70} frame={false} className="mx-auto" /><div className="font-display font-black uppercase text-[13px]">Tú</div><div className="font-display font-black text-[30px] leading-none tabular-nums">{fmt(rep.score)}</div></div>
        <div className="font-display font-black text-[22px] text-accent">VS</div>
        <div className="text-center">{r && <Avatar dna={r.dna} crop="full" pose={out === 'lose' ? 'win' : 'idle'} size={70} frame={false} className="mx-auto" />}<div className="font-display font-black uppercase text-[13px] truncate">{r?.nick}{r?.bot && <BotTag />}</div>
          <div className="font-display font-black text-[30px] leading-none tabular-nums">{rv ? fmt(out ? duel.res!.theirs : rv.s) : '—'}</div>
          {!out && <div className="mono text-[10px] text-ink2">{rv?.off ? 'se ha desconectado' : 'sigue jugando…'}</div>}</div>
      </div>
      {!out && <div className="brut bg-card p-3 mb-3 text-center font-serif text-ink2">Esperando a que {r?.nick} termine. Si se pasa de tu marca antes de acabar, gana él.</div>}
      {out && <div className={cx('brut px-3 py-2 mb-3 text-center font-display font-black text-[20px]', out === 'win' ? 'bg-[#1F6B45] text-[#FFF6EC]' : out === 'tie' ? 'bg-mostaza text-[#131210]' : 'bg-card')}>
        {out === 'win' ? `+${duel.res!.prize} monedas` : out === 'tie' ? 'Te devolvemos las 50 monedas' : 'Pierdes las 50 de la entrada'}<div className="mono text-[10px] font-normal">+{res.xp} XP de la partida · {out === 'win' ? '+40' : '+15'} XP del duelo</div></div>}
      {out && r && !r.bot && <div className="mb-3">
        <div className="mono text-[10px] text-ink2 mb-1">{sent ? 'STICKER ENVIADO' : 'MÁNDALE UN STICKER'}</div>
        <div className="flex gap-1.5">{stickers.map((id) => <button key={id} disabled={sent} onClick={() => { sendMessage(r.uid, 'sticker', id); setSent(true); }} className="brut bg-card p-1 lift disabled:opacity-40"><Sticker id={id} size={40} /></button>)}</div>
      </div>}
      <div className="flex flex-col gap-2">
        {out && r && <Btn onClick={() => { if (r.bot) quickDuel(g); else inviteFriend(r, g); }}><Swords size={16} />{r.bot ? 'Otro duelo rápido' : 'Revancha'}</Btn>}
        <Btn kind="ghost" onClick={() => { cancelDuel(); onBack(); }}>Salir</Btn>
      </div>
    </motion.div>
  </motion.div>;
}

// Barra «tú contra él» abajo del juego: tu puntuación en vivo contra la del fantasma (o el rival del duelo) en el mismo
// segundo de partida. En los retos sin fantasma, contra su marca final.
export function VersusBar({ me, live, rival }: { me: any; live: { s: number; t: number }; rival: { nick: string; dna?: any; s: number; done: boolean; final: number; target?: boolean; off?: boolean } }) {
  const diff = live.s - rival.s; const top = Math.max(1, live.s, rival.final, rival.s);
  const ahead = diff > 0, tie = diff === 0;
  return <div className="absolute left-2 right-2 bottom-2 z-10 pointer-events-none">
    <div className="mx-auto max-w-[420px] bg-[#131210]/80 backdrop-blur border-2 border-[#EDE7D8]/30 rounded-xl px-2.5 py-1.5 text-[#EDE7D8]">
      {[{ n: 'TÚ', dna: me.dna, v: live.s, c: '#E5391B' }, { n: rival.nick, dna: rival.dna, v: rival.s, c: '#0EA5B7' }].map((r, i) => <div key={i} className="flex items-center gap-2 h-6">
        {r.dna ? <Avatar dna={r.dna} size={20} /> : <span className="w-5" />}
        <span className="mono text-[10px] w-[74px] truncate uppercase">{r.n}{i === 1 && rival.off ? ' · fuera' : ''}</span>
        <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.min(100, (r.v / top) * 100)}%`, background: r.c }} /></div>
        <span className="mono text-[11px] tabular-nums w-[52px] text-right">{fmt(r.v)}</span>
      </div>)}
      <div className="mono text-[10px] text-center mt-0.5" style={{ color: ahead ? '#22C55E' : tie ? '#EDE7D8' : '#F2A0A0' }}>
        {rival.target ? (live.s > rival.final ? '¡YA LA HAS SUPERADO!' : `TE FALTAN ${fmt(rival.final - live.s)} PARA SUPERAR SU MARCA`)
          : rival.done && live.s > rival.final ? `¡HAS SUPERADO A ${rival.nick.toUpperCase()}!`
          : rival.done ? `${rival.nick.toUpperCase()} ACABÓ CON ${fmt(rival.final)} · TE FALTAN ${fmt(rival.final - live.s)}`
          : tie ? 'EMPATADOS' : ahead ? `VAS ${fmt(diff)} POR DELANTE` : `VAS ${fmt(-diff)} POR DETRÁS`}
      </div>
    </div>
  </div>;
}

// Paneles del marco de escritorio
function DeskPanels({ game, ctx, side, col, keys }: { game: string; ctx: PlayCtx; side: number; col: number; keys: boolean }) {
  const me = useStore((s) => s.me)!;
  const board = useStore((s) => friendsBoard(game, s));
  const global = useStore((s) => gameBoard(game, 'global', s));
  const nFriends = board.length - 1;
  const rows = (nFriends > 0 ? board.map((r) => ({ p: r.p, v: r.v })) : global.map((r) => ({ p: r.p, v: r.s }))).filter((r) => r.v > 0 || r.p.uid === me.uid);
  const myIdx = rows.findIndex((r) => r.p.uid === me.uid);
  const top = rows.slice(0, 7);
  const best = me.best[game]?.s || 0;
  const rank = gameRank(game, me.uid);
  // rival: el del reto que contestas; si no, el amigo que va justo por delante; si no, tu gran rival
  const chalRival = ctx.type === 'chal-answer' ? allPlayers(getState()).find((x) => x.uid === ctx.chal.from) : undefined;
  const ahead = myIdx > 0 ? rows[myIdx - 1] : undefined;
  const big = bigRival(getState());
  const rival = chalRival ? { p: chalRival, v: ctx.type === 'chal-answer' ? ctx.chal.s : 0, why: 'Reto · su marca' } : ahead ? { p: ahead.p, v: ahead.v, why: nFriends > 0 ? 'Justo por delante' : 'Por delante en el ranking' } : big ? { p: big.p, v: big.p.best[game]?.s || 0, why: 'Tu gran rival' } : null;
  const pane = 'absolute top-1/2 -translate-y-1/2 flex flex-col gap-3 text-[#EDE7D8]';
  const card = 'bg-[#131210]/75 border-2 border-[#EDE7D8]/25 backdrop-blur p-4';
  return <>
    <div className={pane} style={{ width: side, right: `calc(50% + ${col / 2 + 24}px)` }}>
      <div className={card}>
        <div className="mono text-[11px] text-[#E8B71A]">TU RÉCORD</div>
        <div className="font-display font-black text-[44px] leading-none tabular-nums mt-1">{best ? fmt(best) : '—'}</div>
        <div className="mono text-[11px] text-[#C9C2B0] mt-1">{rank ? `Puesto ${rank}º en el ranking` : 'Aún sin marca: ¡estrénala!'}</div>
      </div>
      {rival && <div className={card}>
        <div className="mono text-[11px] text-[#E8B71A]">TU RIVAL · {rival.why.toUpperCase()}</div>
        <div className="flex items-center gap-3 mt-2">
          <Avatar dna={rival.p.dna} size={52} />
          <div className="min-w-0"><div className="font-display font-black uppercase truncate">{rival.p.nick}{rival.p.bot && <BotTag />}</div>
            <div className="mono text-[12px] tabular-nums">{rival.v ? `${fmt(rival.v)} puntos` : 'Sin marca aquí'}</div>
            {rival.v > best && <div className="mono text-[11px] text-[#F2A0A0]">Te saca {fmt(rival.v - best)}</div>}</div>
        </div>
      </div>}
      {keys && <div className={card + ' mono text-[11px] text-[#C9C2B0]'}>← → o A D para girar{game === 'mc-race' ? ' · ↓ / S frena' : ''}</div>}
    </div>
    <div className={pane} style={{ width: side, left: `calc(50% + ${col / 2 + 24}px)` }}>
      <div className={card}>
        <div className="mono text-[11px] text-[#E8B71A] mb-2">{nFriends > 0 ? 'RANKING DE AMIGOS' : 'RANKING'}</div>
        {top.length === 0 && <div className="font-serif text-[14px] text-[#C9C2B0]">Nadie ha jugado todavía. ¡Sé el primero!</div>}
        <div className="flex flex-col gap-1.5">{top.map((r, i) => <div key={r.p.uid} className={cx('flex items-center gap-2 px-1.5 py-1', r.p.uid === me.uid && 'bg-[#E5391B]/30 border border-[#E5391B]')}>
          <span className="mono text-[11px] w-5 text-right tabular-nums">{i + 1}</span>
          <Avatar dna={r.p.dna} size={28} />
          <span className="flex-1 min-w-0 truncate font-display font-black text-[13px] uppercase">{r.p.uid === me.uid ? 'Tú' : r.p.nick}</span>
          <span className="mono text-[12px] tabular-nums">{fmt(r.v)}</span>
        </div>)}</div>
        {myIdx >= 7 && <div className="mono text-[11px] text-[#C9C2B0] mt-2">Tú vas {myIdx + 1}º · {fmt(rows[myIdx].v)}</div>}
      </div>
    </div>
  </>;
}

// Nombres de las estadísticas que manda cada juego («monedas» son las cogidas en la partida, no las ganadas)
const STAT_LABEL: Record<string, string> = { monedas: 'Recogidas', metros: 'Metros', lineas: 'Líneas', altura: 'Altura', bloques: 'Bloques', perfectos: 'Perfectos', adelantamientos: 'Adelantamientos' };

function ResultPanel({ g, rep, res, ctx, onAgain, onGhost, ghostNick, onBack, onChallenge, go }: { g: string; rep: RunReport; res: RunResult; ctx: PlayCtx; onAgain: () => void; onGhost?: () => void; ghostNick?: string; onBack: () => void; onChallenge: () => void; go: (n: Nav) => void }) {
  const me = useStore((s) => s.me)!;
  const win = res.chalOutcome === 'win';
  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-[#131210]/85 flex items-center justify-center p-4 overflow-y-auto">
    {(win || res.newBest) && <motion.img src={gart('ui_confeti')} alt="" initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1.7, opacity: [0, 1, 0.85] }} transition={{ duration: 0.9 }} className="absolute top-[8%] w-[360px] pointer-events-none" />}
    <div className="w-full max-w-[380px] relative">
    {(win || res.newBest) && <motion.img src={gart(win ? 'ui_reto' : 'ui_record')} alt={win ? '¡Reto ganado!' : '¡Nuevo récord!'} initial={{ scale: 0.3, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.15 }} className="relative z-10 mx-auto -mb-6 w-[80%] max-w-[300px] drop-shadow-[0_6px_10px_rgba(0,0,0,.5)]" />}
    <motion.div initial={{ y: 30, scale: 0.95 }} animate={{ y: 0, scale: 1 }} className="w-full bg-bg text-ink brut hard p-5 grain">
      <div className="flex items-start gap-3 mb-2">
        <Avatar dna={me.dna} crop="full" pose={res.newBest || win ? 'win' : 'idle'} size={64} frame={false} />
        <div className="flex-1">
          <Label>{res.chalOutcome === 'win' ? '¡RETO GANADO!' : res.chalOutcome === 'lose' ? 'RETO PERDIDO' : res.chalOutcome === 'tie' ? 'EMPATE' : res.newBest ? '¡NUEVO RÉCORD!' : 'RESULTADO'}</Label>
          <div className="font-display font-black text-[54px] leading-none tabular-nums">{fmt(rep.score)}</div>
          {res.rivalScore !== undefined && <div className="mono text-[11px] text-ink2">Rival: {fmt(res.rivalScore)}</div>}
          {res.prevBest > 0 && !res.newBest && <div className="mono text-[11px] text-ink2">Tu mejor: {fmt(res.prevBest)}</div>}
        </div>
      </div>
      <div className={cx('brut px-3 py-2 mb-3 flex items-center gap-2 mono text-[11px]', res.ok ? 'bg-[#1F6B45] text-[#FFF6EC]' : 'bg-[#B3200C] text-white')}>
        {res.ok ? <img src={gart('ui_verificada')} alt="" className="w-6 h-6 -my-1" /> : <ShieldAlert size={16} />}{res.ok ? 'PARTIDA VERIFICADA · CUENTA PARA RANKINGS' : `NO CUENTA: ${res.reason?.toUpperCase()}`}
      </div>
      <div className="grid grid-cols-3 gap-2 mb-4 text-center">
        <div className="brut bg-card p-2"><div className="mono text-[11px] text-ink2">XP</div><div className="font-display font-black text-xl">+{res.xp}</div></div>
        <div className="brut bg-card p-2"><div className="mono text-[11px] text-ink2">MONEDAS</div><div className="font-display font-black text-xl">+{res.coins}</div></div>
        <div className="brut bg-card p-2"><div className="mono text-[11px] text-ink2">PUESTO</div><div className="font-display font-black text-xl">{res.rankAfter ? `${res.rankAfter}º` : '—'}</div></div>
      </div>
      {rep.stats && Object.keys(rep.stats).length > 0 && <div className="flex flex-wrap gap-2 mb-4">{Object.entries(rep.stats).slice(0, 4).map(([k, v]) => <span key={k} className="mono text-[11px] brut bg-bg2 px-2 py-1">{STAT_LABEL[k] || k}: {String(v)}</span>)}</div>}
      {res.chalOutcome === 'pending' && (ctx as any).bet ? <p className="font-serif mb-1">💰 Apuesta de {fmt((ctx as any).bet)} monedas en juego.</p> : null}
      {res.chalOutcome === 'pending' && <p className="font-serif text-ink2 mb-3">Reto enviado. Cuando tu rival juegue con la misma semilla, verás el resultado en Social › Retos.</p>}
      <div className="flex flex-col gap-2">
        {onGhost && <Btn onClick={onGhost}><Ghost size={16} />Otra vez contra {ghostNick === 'TU RÉCORD' ? 'tu récord' : `el fantasma de ${ghostNick}`}</Btn>}
        <Btn kind={onGhost ? 'ghost' : undefined} onClick={onAgain}><RotateCcw size={16} />{ctx.type === 'tourn' ? 'Otro intento' : 'Jugar otra'}</Btn>
        {res.ok && ctx.type !== 'chal-send' && <Btn kind="ghost" onClick={onChallenge}><Swords size={16} />Retar con esta partida</Btn>}
        <div className="flex gap-2">
          <Btn kind="ghost" className="flex-1" onClick={() => go({ s: 'social', p: { tab: 'ranking', game: g } })}><Trophy size={16} />Ranking</Btn>
          <Btn kind="ghost" className="flex-1" onClick={onBack}>Salir</Btn>
        </div>
      </div>
    </motion.div>
    </div>
  </motion.div>;
}
