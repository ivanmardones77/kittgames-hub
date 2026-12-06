// La plaza: un sitio donde ver a los demás paseando con su avatar. Tocas el suelo para caminar, tocas a alguien para
// ver su perfil, retarle a un duelo, escribirle o añadirle; y lanzas emotes y stickers que ven todos.
// En Cloudflare es en directo (sala plaza-N del servidor). Si hay poca gente, pasean también algunos bots.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Zap, User, MessageCircle, UserPlus, Swords } from 'lucide-react';
import PLAZA from '../assets/art/plaza.webp';
import { useStore, getState, isFriend, addFriend, openChat, trackMission } from '../lib/store';
import { serverBase } from '../lib/server';
import { buildSpritePack, SpritePack } from '../lib/avatar/sprites';
import { DNA, sanitizeDNA } from '../lib/avatar/dna';
import { ITEM } from '../lib/avatar/catalog';
import { openDuelSheet } from '../lib/duel';
import { hashStr } from '../lib/rng';
import { Avatar, Sheet, Btn, BotTag, Sticker, cx } from '../components/ui';
import { Nav } from '../components/shell';

// zona por la que se puede andar (coordenadas 0..1000 sobre el dibujo de la plaza)
const WALK = { x0: 140, x1: 860, y0: 310, y1: 960 };
const SPEED = 190; // unidades por segundo
const clampX = (x: number) => Math.max(WALK.x0, Math.min(WALK.x1, x));
const clampY = (y: number) => Math.max(WALK.y0, Math.min(WALK.y1, y));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Ent { uid: string; nick: string; dna: DNA; level: number; bot?: boolean; me?: boolean; x: number; y: number; tx: number; ty: number; face: 1 | -1; dir: 'side' | 'up' | 'down'; moving: boolean; emo?: { v: string; until: number }; next?: number }

// sprites de cada avatar (se preparan una vez por aspecto)
const packs = new Map<string, Promise<SpritePack | null>>();
function usePack(dna: DNA, nick: string, level: number) {
  const key = JSON.stringify(dna);
  const [pk, setPk] = useState<SpritePack | null>(null);
  useEffect(() => {
    let alive = true;
    if (!packs.has(key)) packs.set(key, buildSpritePack(dna, nick, level).catch(() => null));
    packs.get(key)!.then((p) => { if (alive) setPk(p); });
    return () => { alive = false; };
  }, [key]);
  return pk;
}

function Walker({ e, unit, t, onTap }: { e: Ent; unit: number; t: number; onTap: (e: Ent) => void }) {
  const pk = usePack(e.dna, e.nick, e.level);
  const depth = 0.72 + ((e.y - WALK.y0) / (WALK.y1 - WALK.y0)) * 0.45;
  const h = 96 * unit * depth, w = h * (208 / 308);
  const step = Math.floor(t * 9) % 4;
  let img: string | undefined;
  if (pk) {
    if (!e.moving) img = pk.body.idle;
    else if (e.dir === 'up' && pk.body.back1) img = step % 2 ? pk.body.back2 || pk.body.back1 : pk.body.back1;
    else img = [pk.body.run1, pk.body.run4 || pk.body.run1, pk.body.run2, pk.body.run3 || pk.body.run2][step];
  }
  const flip = e.moving && e.dir === 'side' && e.face < 0;
  const emo = e.emo && e.emo.until > Date.now() ? e.emo.v : null;
  return <div className="absolute" style={{ left: `${e.x / 10}%`, top: `${e.y / 10}%`, zIndex: Math.round(e.y), transform: 'translate(-50%,-100%)' }}>
    {emo && <div className="absolute left-1/2 -translate-x-1/2 pointer-events-none bob" style={{ bottom: h + 14 * unit }}>
      {ITEM[emo]?.slot === 'sticker' ? <Sticker id={emo} size={58 * unit} /> : <div className="bg-[#FFF6EC] text-[#131210] border-2 border-[#131210] rounded-2xl px-2 py-0.5 font-display font-black whitespace-nowrap" style={{ fontSize: 20 * unit }}>{ITEM[emo]?.text || emo}</div>}
    </div>}
    <button onClick={(ev) => { ev.stopPropagation(); onTap(e); }} className="relative block" style={{ width: w, height: h }} aria-label={e.me ? 'Tú' : `${e.nick}, toca para ver opciones`}>
      <span className="absolute left-1/2 -translate-x-1/2 rounded-[50%] bg-black/30" style={{ bottom: -3 * unit, width: w * 0.7, height: 9 * unit }} />
      {img ? <img src={img} alt="" draggable={false} className="w-full h-full object-contain select-none" style={{ transform: flip ? 'scaleX(-1)' : undefined }} />
        : <Avatar dna={e.dna} crop="full" size={w} frame={false} />}
    </button>
    <div className={cx('absolute left-1/2 -translate-x-1/2 whitespace-nowrap mono px-1.5 rounded-full border border-[#131210] pointer-events-none', e.me ? 'bg-accent text-accentInk' : 'bg-[#131210]/75 text-[#FFF6EC]')} style={{ top: 2, fontSize: Math.max(9, 10 * unit) }}>{e.me ? 'Tú' : e.nick}{e.bot ? ' · bot' : ''}</div>
  </div>;
}

export function Plaza({ go, back }: { go: (n: Nav) => void; back: () => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!;
  const myUid = useStore((s) => s.backend?.uid || s.me?.uid || '');
  const ents = useRef(new Map<string, Ent>());
  const [, setFrame] = useState(0);
  const [t, setT] = useState(0);
  const [sel, setSel] = useState<Ent | null>(null);
  const [online, setOnline] = useState<'off' | 'on' | 'local'>('off');
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 360, h: 480 });
  const wsRef = useRef<WebSocket | null>(null);
  const send = (m: unknown) => { try { if (wsRef.current?.readyState === 1) wsRef.current.send(JSON.stringify(m)); } catch { /* */ } };

  // yo
  useEffect(() => {
    const x = clampX(rnd(380, 620)), y = clampY(rnd(700, 860));
    ents.current.set(myUid, { uid: myUid, nick: me.nick, dna: me.dna, level: me.level, me: true, x, y, tx: x, ty: y, face: 1, dir: 'side', moving: false });
    setFrame((f) => f + 1);
  }, []);

  // bots: si hay poca gente real, unos cuantos bots pasean (los mismos durante la hora)
  const reals = () => [...ents.current.values()].filter((e) => !e.bot && !e.me).length;
  const fillBots = () => {
    const want = Math.max(0, 7 - reals());
    const bots = [...getState().bots].sort((a, b) => hashStr(a.uid + Math.floor(Date.now() / 3600000)) - hashStr(b.uid + Math.floor(Date.now() / 3600000)));
    const have = [...ents.current.values()].filter((e) => e.bot);
    have.slice(want).forEach((b) => ents.current.delete(b.uid));
    for (const b of bots) {
      if ([...ents.current.values()].filter((e) => e.bot).length >= want) break;
      if (ents.current.has(b.uid)) continue;
      const x = clampX(rnd(160, 840)), y = clampY(rnd(330, 940));
      ents.current.set(b.uid, { uid: b.uid, nick: b.nick, dna: b.dna, level: b.level, bot: true, x, y, tx: x, ty: y, face: 1, dir: 'side', moving: false, next: Date.now() + rnd(500, 4000) });
    }
  };

  // conexión en directo
  useEffect(() => {
    const base = serverBase();
    fillBots();
    if (!base) { setOnline('local'); return; }
    let alive = true; let n = 1; let retry: any = null;
    const open = () => {
      let ws: WebSocket; try { ws = new WebSocket(base.replace(/^http/, 'ws') + '/ws/sala/plaza-' + n); } catch { setOnline('local'); return; }
      wsRef.current = ws;
      ws.onopen = () => { const m0 = ents.current.get(myUid)!; ws.send(JSON.stringify({ t: 'hola', uid: myUid, nick: me.nick, dna: me.dna, level: me.level, x: Math.round(m0.tx), y: Math.round(m0.ty) })); setOnline('on'); };
      ws.onmessage = (ev) => {
        let m: any; try { m = JSON.parse(ev.data); } catch { return; }
        const add = (p: any) => { if (!p || !p.uid || p.uid === myUid) return; const cur = ents.current.get(p.uid); const x = clampX(Number(p.x) || 500), y = clampY(Number(p.y) || 700); ents.current.set(p.uid, { uid: String(p.uid), nick: String(p.nick || 'Jugador').slice(0, 18), dna: sanitizeDNA(p.dna), level: Number(p.level) || 1, x: cur?.x ?? x, y: cur?.y ?? y, tx: x, ty: y, face: 1, dir: 'side', moving: false }); };
        if (m.t === 'llena') { n++; if (n <= 4) { try { ws.close(); } catch { /* */ } setTimeout(open, 200); } return; }
        if (m.t === 'todos' && Array.isArray(m.list)) { m.list.slice(0, 60).forEach(add); fillBots(); }
        if (m.t === 'entra') { add(m.p); fillBots(); }
        if (m.t === 'sale') { ents.current.delete(String(m.uid)); fillBots(); }
        if (m.t === 'mov') { const e = ents.current.get(String(m.uid)); if (e) { e.tx = clampX(Number(m.x) || e.tx); e.ty = clampY(Number(m.y) || e.ty); } }
        if (m.t === 'emo') { const e = ents.current.get(String(m.uid)); if (e) e.emo = { v: String(m.v).slice(0, 30), until: Date.now() + 3200 }; }
        setFrame((f) => f + 1);
      };
      ws.onclose = () => { if (wsRef.current === ws) wsRef.current = null; if (alive) { setOnline('local'); retry = setTimeout(open, 3000); } };
    };
    open();
    return () => { alive = false; clearTimeout(retry); try { wsRef.current?.close(); } catch { /* */ } wsRef.current = null; };
  }, []);

  // movimiento (y los bots deciden adónde ir y a veces saludan)
  useEffect(() => {
    let raf = 0; let last = performance.now(); let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt;
      const ms = Date.now();
      for (const e of ents.current.values()) {
        if (e.bot && e.next && ms > e.next) {
          e.tx = clampX(e.x + rnd(-260, 260)); e.ty = clampY(e.y + rnd(-200, 200)); e.next = ms + rnd(2500, 7000);
          if (Math.random() < 0.18) e.emo = { v: ['em_hola', 'em_gg', 'em_fuego'][Math.floor(Math.random() * 3)], until: ms + 2600 };
        }
        const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy);
        if (d < 2) { e.moving = false; continue; }
        const k = Math.min(1, (SPEED * (e.bot ? 0.7 : 1) * dt) / d);
        e.x += dx * k; e.y += dy * k; e.moving = true;
        if (Math.abs(dx) > 4) e.face = dx > 0 ? 1 : -1;
        e.dir = Math.abs(dy) > Math.abs(dx) * 1.3 ? (dy < 0 ? 'up' : 'down') : 'side';
      }
      if (acc > 1 / 30) { acc = 0; setT(now / 1000); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // tamaño de la escena (3:4, lo más grande que quepa)
  useEffect(() => {
    const el = box.current; if (!el) return;
    const f = () => { const W = el.clientWidth, H = el.clientHeight; const sw = Math.min(W, H * 0.75); setSize({ w: sw, h: sw / 0.75 }); };
    f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, []);
  const unit = size.w / 420;

  const walk = (ev: React.PointerEvent<HTMLDivElement>) => {
    const r = (ev.currentTarget as HTMLDivElement).getBoundingClientRect();
    const x = clampX(((ev.clientX - r.left) / r.width) * 1000), y = clampY(((ev.clientY - r.top) / r.height) * 1000);
    const m0 = ents.current.get(myUid); if (!m0) return;
    m0.tx = x; m0.ty = y; send({ t: 'mov', x: Math.round(x), y: Math.round(y) });
  };
  const emote = (v: string) => {
    const m0 = ents.current.get(myUid); if (!m0) return;
    m0.emo = { v, until: Date.now() + 3200 }; send({ t: 'emo', v }); setFrame((f) => f + 1); trackMission('plaza');
    // algún bot cercano contesta
    const near = [...ents.current.values()].filter((e) => e.bot && Math.hypot(e.x - m0.x, e.y - m0.y) < 260);
    if (near.length && Math.random() < 0.6) { const b = near[Math.floor(Math.random() * near.length)]; setTimeout(() => { b.emo = { v: ['em_hola', 'em_gg', 'em_fuego'][Math.floor(Math.random() * 3)], until: Date.now() + 2600 }; }, 700 + Math.random() * 900); }
  };
  const emotes = useMemo(() => {
    const em = w.inv.filter((i) => ITEM[i]?.slot === 'emote').slice(0, 8);
    const st = [...new Set([...w.inv.filter((i) => ITEM[i]?.slot === 'sticker'), ...me.stickers])].filter((i) => ITEM[i]).slice(0, 8);
    return [...em, ...st];
  }, [w.inv.join(','), me.stickers.join(',')]);

  const list = [...ents.current.values()];
  const nReal = list.filter((e) => !e.bot).length;
  const friend = sel ? isFriend(sel.uid) : false;
  return <div className="fixed inset-0 z-50 bg-[#1a1036] flex flex-col text-[#EDE7D8]">
    <div className="h-12 flex items-center justify-between px-2 border-b-2 border-[#EDE7D8]/30 shrink-0">
      <button onClick={back} className="w-10 h-10 flex items-center justify-center" aria-label="Salir de la plaza"><ArrowLeft /></button>
      <div className="text-center"><div className="font-display font-black uppercase leading-none">La plaza</div>
        <div className="mono text-[9px] text-[#0EA5B7]">{online === 'on' ? `● EN DIRECTO · ${nReal} ${nReal === 1 ? 'PERSONA' : 'PERSONAS'}` : online === 'local' ? 'SIN CONEXIÓN · SOLO BOTS' : 'CONECTANDO…'}</div></div>
      <button onClick={() => openDuelSheet()} className="w-10 h-10 flex items-center justify-center text-[#F97316]" aria-label="Duelo rápido"><Zap /></button>
    </div>
    <div ref={box} className="flex-1 relative overflow-hidden flex items-center justify-center">
      <div className="absolute inset-0 bg-cover bg-center blur-2xl brightness-[.45] scale-110" style={{ backgroundImage: `url(${PLAZA})` }} />
      <div onPointerDown={walk} className="relative isolate bg-cover bg-center shadow-[0_0_40px_rgba(0,0,0,.6)] touch-none select-none" style={{ width: size.w, height: size.h, backgroundImage: `url(${PLAZA})` }}>
        {list.map((e) => <Walker key={e.uid} e={e} unit={unit} t={t} onTap={(x) => { if (!x.me) setSel(x); }} />)}
      </div>
      <div className="absolute top-2 left-1/2 -translate-x-1/2 mono text-[10px] bg-[#131210]/70 px-2.5 py-1 rounded-full pointer-events-none">Toca el suelo para andar · toca a alguien para retarle</div>
    </div>
    <div className="shrink-0 border-t-2 border-[#EDE7D8]/30 bg-[#131210]/80 px-2 py-2 flex gap-1.5 overflow-x-auto no-scrollbar">
      {emotes.map((id) => <button key={id} onClick={() => emote(id)} className="shrink-0 w-12 h-12 rounded-xl bg-[#FFF6EC]/10 border border-[#EDE7D8]/25 flex items-center justify-center lift" aria-label={ITEM[id].name}>
        {ITEM[id].slot === 'sticker' ? <Sticker id={id} size={40} /> : <span className="font-display font-black text-[18px]">{ITEM[id].text}</span>}
      </button>)}
    </div>
    <Sheet open={!!sel} onClose={() => setSel(null)} title={sel?.nick || ''}>
      {sel && <div>
        <div className="flex items-center gap-3 mb-3"><Avatar dna={sel.dna} size={56} /><div><div className="font-display font-black uppercase text-[20px] leading-none">{sel.nick}{sel.bot && <BotTag />}</div><div className="mono text-[11px] text-ink2 mt-1">Nivel {sel.level}{friend ? ' · amigo' : ''}</div></div></div>
        <div className="grid grid-cols-2 gap-2">
          {!sel.bot && <Btn onClick={() => { const s = sel; setSel(null); openDuelSheet({ uid: s.uid, nick: s.nick, dna: s.dna, level: s.level }); }}><Zap size={16} />Duelo</Btn>}
          {sel.bot && <Btn onClick={() => { setSel(null); openDuelSheet(); }}><Swords size={16} />Duelo rápido</Btn>}
          <Btn kind="ghost" onClick={() => { const s = sel; setSel(null); go({ s: 'jugador', p: { uid: s.uid } }); }}><User size={16} />Perfil</Btn>
          {!sel.bot && <Btn kind="ghost" onClick={() => { const s = sel; setSel(null); go({ s: 'amigos', p: { chat: s.uid } }); setTimeout(() => openChat(s.uid), 50); }}><MessageCircle size={16} />Mensaje</Btn>}
          {!sel.bot && !friend && <Btn kind="ghost" onClick={() => { addFriend(sel.uid); setSel(null); }}><UserPlus size={16} />Añadir amigo</Btn>}
        </div>
      </div>}
    </Sheet>
  </div>;
}
