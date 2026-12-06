import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Users } from 'lucide-react';
import { useStore, casinoRound, casinoPayout, toast, setPresence } from '../lib/store';
import { Avatar, Btn, Label, BotTag, cx } from '../components/ui';
import { CasinoFrame } from './common';
import { newSeed, fmt } from '../lib/rng';
import { g } from '../lib/gart';
import { AnimatePresence } from 'framer-motion';
import { useTable, botSeats, tableServer, tableInfo } from './table';
import { bingoEngine, BState, BAct, CardT, cardsFor, potOf, prizeOf, LINE_SHARE, BINGO_SHARE, MAX_CARDS } from './bingo-engine';
import { ChatBar, useBubbles, Bubble } from './TableChat';
import { InviteButton, newMesaId, parseMesa, canInvite } from './Invite';

const BALL_C = ['#E5391B', '#F97316', '#E8B71A', '#16A34A', '#0EA5B7', '#2B45D8', '#7C3AED', '#C026D3', '#DB2777'];
function Ball({ n, size }: { n?: number; size: number }) {
  const c = n ? BALL_C[Math.min(8, Math.floor(n / 10))] : '#9CA3AF';
  return <div className="relative shrink-0 rounded-full" style={{ width: size, height: size, background: c }}>
    <img src={g('bi_bola')} alt="" className="absolute inset-0 w-full h-full mix-blend-multiply rounded-full" draggable={false} />
    <span className="absolute inset-0 flex items-center justify-center font-display font-black text-[#131210]" style={{ fontSize: size * 0.36 }}>{n ?? '·'}</span>
  </div>;
}

// Bingo online: salas de 8 (jugadores reales y bots) donde todos ven las mismas bolas. Compras cartones antes de
// que empiece cada partida; si entras a mitad, miras y juegas la siguiente. También salas privadas con amigos.
export const BINGO_SALAS = [
  { n: 1, name: 'Sala Clásica', price: 20, color: '#E5391B' },
  { n: 2, name: 'Sala Premium', price: 50, color: '#7C3AED' },
  { n: 3, name: 'Sala VIP', price: 100, color: '#F5C542' },
];

export function Bingo({ back, p }: { back: () => void; p?: { mesa?: string } }) {
  const w = useStore((s) => s.wallet)!; const online = useStore((s) => s.online);
  const init = p?.mesa ? parseMesa(p.mesa) : null;
  const [sala, setSala] = useState<{ n: number; key: string } | null>(init && init.game === 'bingo' ? { n: init.n, key: init.key } : null);
  const [priv, setPriv] = useState(1);
  const [srv, setSrv] = useState<Record<number, number | null>>({});
  useEffect(() => {
    if (sala || !tableServer()) return;
    let alive = true;
    const poll = () => Promise.all(BINGO_SALAS.map((t) => tableInfo(`bingo-${t.n}`))).then((r) => { if (alive) setSrv(Object.fromEntries(r.map((v, i) => [BINGO_SALAS[i].n, v]))); });
    poll(); const k = setInterval(poll, 8000);
    return () => { alive = false; clearInterval(k); };
  }, [sala]);
  if (sala) return <BingoRoom n={sala.n} tkey={sala.key} back={() => (init ? back() : setSala(null))} />;
  return <CasinoFrame id="bingo" back={back}>
    <div className="max-w-[520px] mx-auto p-3">
      <div className="brut hard bg-card p-4 mb-4 relative overflow-hidden" style={{ background: 'radial-gradient(120% 90% at 20% 0%, #6d28d9 0%, #3b1d6e 45%, #1a1036 100%)' }}>
        <img src={g('bi_bombo')} alt="" className="absolute -right-3 -top-3 w-[110px] opacity-95 pointer-events-none" draggable={false} />
        <div className="font-display font-black uppercase text-white text-[26px] leading-none drop-shadow">Bingo 90</div>
        <p className="font-serif text-white/85 text-[14px] mt-1 max-w-[70%]">Salas en directo: todos veis las mismas bolas. Línea {Math.round(LINE_SHARE * 100)} % del bote y bingo {Math.round(BINGO_SHARE * 100)} %. Los huecos libres los ocupan bots.</p>
      </div>
      <div className="flex flex-col gap-3 mb-5">{BINGO_SALAS.map((t) => {
        const here = srv[t.n] ?? online.filter((x) => x.screen === `bingo:${t.n}`).length;
        return <button key={t.n} onClick={() => { if (w.coins < t.price) { toast(`Necesitas ${t.price} monedas para un cartón`, 'warn'); return; } setSala({ n: t.n, key: String(t.n) }); }} className="brut bg-card p-3 flex items-center gap-3 text-left lift">
          <div className="w-14 h-14 rounded-full flex items-center justify-center shadow-inner" style={{ background: `radial-gradient(circle at 35% 30%, #fff8, ${t.color})` }}><img src={g('bi_bola')} alt="" className="w-9 mix-blend-multiply" /></div>
          <div className="flex-1"><div className="font-display font-black uppercase">{t.name}</div><div className="mono text-[11px] text-ink2">Cartón {t.price} monedas · hasta {MAX_CARDS} por partida</div></div>
          <div className="mono text-[11px] flex items-center gap-1"><Users size={14} />{here || 0}</div>
        </button>;
      })}</div>
      {canInvite() && <div className="brut hard-sm bg-card p-3">
        <div className="flex items-center gap-2 font-display font-black uppercase"><Lock size={16} />Sala privada con amigos</div>
        <p className="font-serif text-ink2 text-[14px] mb-2">Crea tu sala e invita a tus amigos. Solo entra quien invites.</p>
        <div className="flex gap-1.5 mb-2">{BINGO_SALAS.map((t) => <button key={t.n} onClick={() => setPriv(t.n)} className={cx('brut px-2.5 h-9 mono text-[11px]', priv === t.n ? 'bg-accent text-accentInk' : 'bg-bg2')}>{t.price} / cartón</button>)}</div>
        <Btn className="w-full" onClick={() => setSala({ n: priv, key: `${priv}-${newMesaId()}` })}><Users size={16} />Crear sala e invitar</Btn>
      </div>}
    </div>
  </CasinoFrame>;
}

function BingoRoom({ n, tkey, back }: { n: number; tkey: string; back: () => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!;
  const sala = BINGO_SALAS[n - 1] || BINGO_SALAS[0];
  const eng = useMemo(() => bingoEngine(sala.price), [sala.price]);
  const bots = useMemo(() => botSeats(8), []);
  const T = useTable<BState, BAct>('bingo', tkey, eng, { bots, seatCount: 8, enabled: true });
  const s = T.state; const myUid = T.myUid;
  const privada = tkey.includes('-');
  const bubbles = useBubbles(T.chat);
  useEffect(() => { setPresence(`bingo:${tkey}`); return () => setPresence('casino'); }, []);
  // arranque: si la sala aún no tiene partida, se pide una
  useEffect(() => { if (s) return; const k = setTimeout(() => !T.state && T.start(newSeed()), T.online ? 1500 : 200); return () => clearTimeout(k); }, [T.isHost, !!s, T.online]);
  const [tick, setTick] = useState(0);
  useEffect(() => { const k = setInterval(() => setTick((x) => x + 1), 250); return () => clearInterval(k); }, []);

  const [want, setWant] = useState(2);
  const mine: CardT[] = (s && s.cards[myUid]) || [];
  const [asked, setAsked] = useState(0); // partida en la que has pedido cartones (esperando confirmación)
  // se cobra cuando la mesa confirma tus cartones; el premio, al acabar (una vez por partida)
  const paid = useRef<{ buy: number; win: number }>({ buy: 0, win: 0 });
  useEffect(() => { if (s && mine.length && paid.current.buy !== s.game) { paid.current.buy = s.game; casinoRound('bingo', mine.length * s.price, 0); } }, [s?.game, mine.length]);
  const prize = s && s.phase === 'done' ? prizeOf(s, myUid) : 0;
  useEffect(() => { if (s && s.phase === 'done' && prize > 0 && paid.current.win !== s.game) { paid.current.win = s.game; casinoPayout('bingo', prize); toast(`¡Ganas ${fmt(prize)} monedas!`, 'reward'); } }, [s?.phase, s?.game]);
  const buy = () => { if (!s) return; if (w.coins < want * s.price) { toast('Te faltan monedas', 'warn'); return; } setAsked(s.game); T.act({ k: 'cards', n: want }); };
  const preview = useMemo(() => (s ? cardsFor(s.seed + s.game, myUid, want) : []), [s?.game, want, myUid]);

  // línea: aviso grande una vez por partida
  const [lineFlash, setLineFlash] = useState(false); const lineSeen = useRef(0);
  useEffect(() => { if (s && s.lineW.length && lineSeen.current !== s.game) { lineSeen.current = s.game; setLineFlash(true); const k = setTimeout(() => setLineFlash(false), 1600); return () => clearTimeout(k); } }, [s?.lineW.length, s?.game]);

  const called = s?.called || [];
  const calledSet = useMemo(() => new Set(called), [called.length, s?.game]);
  const last = called[called.length - 1];
  const pot = s ? potOf(s) : 0;
  const left = s ? Math.max(0, Math.ceil((s.until - Date.now()) / 1000)) : 0;
  const seatOf = (uid: string) => s?.seats.find((x) => x.uid === uid);
  const players = s ? Object.entries(s.cards).filter(([u]) => u !== myUid).map(([u, cs]) => ({ st: seatOf(u), uid: u, left: Math.min(...cs.map((c) => 15 - c.flat().filter((x) => x !== null && calledSet.has(x)).length)) })).filter((x) => x.st).sort((a, b) => a.left - b.left) : [];
  const toGo = (c: CardT) => 15 - c.flat().filter((x) => x !== null && calledSet.has(x)).length;

  const Card = ({ c, i, ghost }: { c: CardT; i: number; ghost?: boolean }) => {
    const tg = toGo(c); const hot = !ghost && tg > 0 && tg <= 2;
    return <div className={cx('rounded-2xl p-2 shadow-[0_8px_18px_rgba(0,0,0,.35)] border-[3px]', ghost ? 'border-dashed border-[#C9A7E8] opacity-80' : tg === 0 ? 'border-[#A3E635]' : hot ? 'border-[#F5C542] animate-pulse' : 'border-[#F5C542]/70')} style={{ background: 'linear-gradient(180deg,#FFF6EC,#F3E8FF)' }}>
      <div className="flex items-center gap-2 mb-1.5 px-0.5">
        <Avatar dna={me.dna} size={26} className="rounded-full border-2 border-[#7C3AED]" />
        <span className="font-display font-black uppercase text-[13px] text-[#2a1650]">Cartón {i + 1}</span>
        {!ghost && <span className={cx('ml-auto mono text-[10px] px-2 py-0.5 rounded-full', tg === 0 ? 'bg-[#A3E635] text-[#131210]' : hot ? 'bg-[#F5C542] text-[#131210]' : 'bg-[#2a1650] text-white')}>{tg === 0 ? '¡BINGO!' : `FALTAN ${tg}`}</span>}
      </div>
      <div className="grid grid-cols-9 gap-[3px]">{c.flat().map((x, k) => { const hit = !ghost && x !== null && calledSet.has(x); return <div key={k} className={cx('aspect-square rounded-lg flex items-center justify-center font-display font-black text-[clamp(11px,2.4vw,17px)] relative', x === null ? 'bg-[repeating-linear-gradient(45deg,#E9D5FF_0_4px,#F3E8FF_4px_8px)]' : hit ? 'bg-[#FDE68A]' : 'bg-white shadow-[inset_0_-2px_0_rgba(42,22,80,.12)]')}>
        {hit && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute inset-[3px] rounded-full border-[3px] border-[#C026D3] overflow-hidden opacity-70"><Avatar dna={me.dna} size={40} className="!w-full !h-full" /></motion.span>}
        <span className="relative z-10 text-[#2a1650]" style={hit ? { textShadow: '0 0 3px #fff, 0 0 3px #fff' } : undefined}>{x}</span>
      </div>; })}</div>
    </div>;
  };
  const winnersTxt = (ws: string[]) => ws.map((u) => (u === myUid ? 'Tú' : seatOf(u)?.nick || 'Jugador')).join(', ');

  return <CasinoFrame id="bingo" back={back} fit>
    <AnimatePresence>{lineFlash && <div className="fixed inset-x-0 top-1/3 z-[70] flex justify-center pointer-events-none"><motion.img key="linea" src={g('ui_linea')} alt="¡Línea!" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, y: -30 }} className="w-[min(80vw,360px)] drop-shadow-xl" /></div>}</AnimatePresence>
    <div className="flex-1 min-h-0 w-full max-w-[1100px] mx-auto px-3 pt-2 pb-3 flex flex-col">
      <ChatBar chat={T.chat} say={T.say} online={T.online} humans={T.humans} bots={s ? s.seats.filter((x) => x.bot).length : undefined} extra={<InviteButton mesa={`bingo-${tkey}`} here={T.humans.map((h) => h.uid)} />} />
      <div className="mono text-[10px] text-ink2 -mt-1 mb-1.5">{privada ? '🔒 SALA PRIVADA' : sala.name.toUpperCase()} · CARTÓN {sala.price}</div>
      {!s && <div className="flex-1 flex items-center justify-center mono text-[12px] text-ink2">{T.connecting ? 'Conectando con la sala…' : 'Preparando la partida…'}</div>}
      {s && <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[340px_minmax(0,1fr)] gap-3">
        {/* escenario: bombo, última bola, premios y rivales */}
        <div className="shrink-0 lg:min-h-0 lg:overflow-hidden flex flex-col gap-2.5 rounded-3xl p-3 border-2 border-[#F5C542]/40 shadow-[0_10px_24px_rgba(0,0,0,.35)]" style={{ background: 'radial-gradient(120% 90% at 20% 0%, #6d28d9 0%, #3b1d6e 45%, #1a1036 100%)' }}>
          <div className="flex items-center gap-3">
            <div className="relative w-[104px] h-[96px] shrink-0">
              <img src={g('bi_bombo')} alt="" className="absolute -left-2 -top-3 w-[88px] drop-shadow-[0_6px_6px_rgba(0,0,0,.4)]" draggable={false} />
              <motion.div key={(last || 0) + '-' + s.game} initial={{ scale: 0.2, x: -30, y: -24, rotate: -160 }} animate={{ scale: 1, x: 0, y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }} className="absolute right-0 bottom-0 drop-shadow-[0_6px_6px_rgba(0,0,0,.45)]"><Ball n={last} size={66} /></motion.div>
            </div>
            <div className="flex-1 min-w-0 text-white">
              <div className="mono text-[10px] text-[#C9A7E8]">{s.phase === 'buy' ? `EMPIEZA EN ${left} S · COMPRA TUS CARTONES` : `BOLA ${called.length} DE 90`}</div>
              <div className="font-display font-black text-[26px] leading-none tabular-nums flex items-center gap-1.5">{fmt(pot)}<span className="mono text-[10px] text-[#F5C542]">BOTE</span></div>
              <div className="flex gap-1 mt-1.5">{called.slice(-6, -1).reverse().map((b2) => <Ball key={b2} n={b2} size={24} />)}</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {([['LÍNEA', s.lineW, pot * LINE_SHARE, '#F5C542'], ['BINGO', s.bingoW, pot * BINGO_SHARE, '#A3E635']] as const).map(([lb, ws, amt, col]) => <div key={lb} className="rounded-2xl px-2.5 py-2 flex items-center gap-2 border-2" style={{ borderColor: ws.length ? col : 'rgba(255,255,255,.15)', background: ws.length ? col + '33' : 'rgba(255,255,255,.06)' }}>
              <div className="flex-1 min-w-0"><div className="mono text-[9px] text-white/70">{lb}</div><div className="font-display font-black text-white text-[15px] leading-tight tabular-nums">{fmt(amt)}</div></div>
              {ws.length ? <div className="flex -space-x-2">{ws.slice(0, 3).map((u) => <Avatar key={u} dna={u === myUid ? me.dna : seatOf(u)?.dna || me.dna} size={28} className="rounded-full border-2" />)}</div> : <span className="mono text-[9px] text-white/60">EN JUEGO</span>}
            </div>)}
          </div>
          {/* quién juega y cuánto le falta */}
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar lg:overflow-visible">
            <div className="hidden lg:block mono text-[10px] text-[#C9A7E8] mt-1">EN LA SALA</div>
            {players.map(({ st, uid, left: lf }, ri) => <div key={uid} className={cx('relative shrink-0 flex flex-col lg:flex-row items-center gap-1 lg:gap-2 rounded-xl lg:px-2 lg:py-0.5 lg:bg-white/5 w-[58px] lg:w-auto', ri > 5 && 'lg:hidden')}>
              <div className="relative"><Avatar dna={st!.dna} size={30} className="rounded-full border-2 border-white/60" />{s.phase === 'play' && lf <= 2 && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#F5C542] animate-ping" />}
                {bubbles[uid] && <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-10"><Bubble m={bubbles[uid]} /></div>}</div>
              <span className="mono text-[9px] lg:text-[11px] text-white truncate max-w-[56px] lg:max-w-none lg:flex-1">{st!.nick}{st!.bot ? '' : ' ●'}</span>
              <span className={cx('mono text-[9px] px-1.5 rounded-full', s.phase === 'play' && lf <= 2 ? 'bg-[#F5C542] text-[#131210]' : 'bg-white/15 text-white')}>{s.phase === 'buy' ? `${s.cards[uid].length}🎟` : lf === 0 ? 'BINGO' : `−${lf}`}</span>
            </div>)}
          </div>
          <div className="hidden lg:grid grid-cols-10 gap-[3px] mt-auto pt-1">{Array.from({ length: 90 }, (_, i) => i + 1).map((b2) => <div key={b2} className={cx('h-[22px] rounded-full flex items-center justify-center mono text-[9px] font-bold', calledSet.has(b2) ? 'text-[#131210]' : 'bg-white/5 text-white/40')} style={calledSet.has(b2) ? { background: BALL_C[Math.min(8, Math.floor(b2 / 10))] } : undefined}>{b2}</div>)}</div>
        </div>
        {/* tus cartones, o la compra */}
        <div className="flex-1 min-h-0 flex flex-col gap-2">
          {s.phase === 'buy' && !mine.length && <div className="brut bg-card p-3 shrink-0">
            {asked === s.game ? <div className="mono text-[12px] text-center py-2">Comprando…</div> : <>
              <div className="flex items-center gap-2 mb-2"><Label>Cartones para esta partida</Label><span className="ml-auto mono text-[11px] text-ink2">Empieza en {left} s</span></div>
              <div className="flex gap-1.5 mb-2">{Array.from({ length: MAX_CARDS }, (_, i) => i + 1).map((k) => <button key={k} onClick={() => setWant(k)} className={cx('brut w-12 h-10 font-display font-black', want === k ? 'bg-accent text-accentInk' : 'bg-bg2')}>{k}</button>)}</div>
              <Btn className="w-full" onClick={buy} disabled={w.coins < want * s.price}>Comprar {want} · {fmt(want * s.price)} monedas</Btn>
            </>}
          </div>}
          {s.phase !== 'buy' && !mine.length && <div className="brut bg-card p-3 text-center font-serif text-ink2 shrink-0">Estás mirando esta partida. En la siguiente podrás comprar cartones.</div>}
          <div className={cx('flex-1 min-h-0 overflow-y-auto grid gap-3 content-start', (mine.length || preview.length) > 2 && 'xl:grid-cols-2')}>
            {mine.length ? mine.map((c, i) => <Card key={i} c={c} i={i} />) : s.phase === 'buy' ? preview.map((c, i) => <Card key={i} c={c} i={i} ghost />) : null}
          </div>
          <div className="lg:hidden shrink-0 grid gap-[2px]" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>{Array.from({ length: 90 }, (_, i) => i + 1).map((b2) => <div key={b2} className={cx('h-[17px] rounded-full flex items-center justify-center mono text-[8px] font-bold', calledSet.has(b2) ? 'text-[#131210]' : 'bg-white/5 text-white/40')} style={calledSet.has(b2) ? { background: BALL_C[Math.min(8, Math.floor(b2 / 10))] } : undefined}>{b2}</div>)}</div>
        </div>
      </div>}
    </div>
    {s && s.phase === 'done' && <div className="fixed inset-0 z-[65] bg-black/70 flex items-center justify-center p-4"><div className="brut hard bg-bg p-4 text-center w-full max-w-[420px] max-h-[92dvh] overflow-y-auto">
      <img src={g('ui_bingo')} alt="¡Bingo!" className="w-full max-w-[340px] mx-auto -mt-1 mb-1" draggable={false} />
      <div className="flex justify-center"><Avatar dna={me.dna} crop="full" pose={prize ? 'win' : 'idle'} size={80} frame={false} /></div>
      <div className="font-display font-black uppercase text-3xl">{prize ? `¡+${fmt(prize)}!` : mine.length ? 'Esta vez no' : 'Fin de la partida'}</div>
      <p className="font-serif text-ink2 mb-1">{s.bingoW.length ? `${winnersTxt(s.bingoW)} cantó bingo en la bola ${called.length}.` : 'Se acabaron las bolas.'}</p>
      {s.lineW.length > 0 && <p className="font-serif text-ink2 mb-3">Línea: {winnersTxt(s.lineW)}.</p>}
      <div className="mono text-[12px] mb-3">Siguiente partida en {left} s</div>
      <Btn kind="ghost" className="w-full" onClick={back}>Salir de la sala</Btn>
    </div></div>}
  </CasinoFrame>;
}
