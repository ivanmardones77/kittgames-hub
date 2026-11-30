import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FastForward } from 'lucide-react';
import { useStore, casinoRound, casinoPayout, toast } from '../lib/store';
import { Avatar, Btn, Label, BotTag, cx } from '../components/ui';
import { CasinoFrame, BetPicker } from './common';
import { mulberry32, shuffle, newSeed, fmt } from '../lib/rng';
import { PublicProfile } from '../lib/model';
import { g } from '../lib/gart';
import { AnimatePresence } from 'framer-motion';

const BALL_C = ['#E5391B', '#F97316', '#E8B71A', '#16A34A', '#0EA5B7', '#2B45D8', '#7C3AED', '#C026D3', '#DB2777'];
function Ball({ n, size }: { n?: number; size: number }) {
  const c = n ? BALL_C[Math.min(8, Math.floor(n / 10))] : '#9CA3AF';
  return <div className="relative shrink-0 rounded-full" style={{ width: size, height: size, background: c }}>
    <img src={g('bi_bola')} alt="" className="absolute inset-0 w-full h-full mix-blend-multiply rounded-full" draggable={false} />
    <span className="absolute inset-0 flex items-center justify-center font-display font-black text-[#131210]" style={{ fontSize: size * 0.36 }}>{n ?? '·'}</span>
  </div>;
}

// Bingo de 90 bolas, cartón de 3x9 con 15 números. Línea (25 % del bote) y bingo (65 %).
type CardT = (number | null)[][];
function makeCard(r: () => number): CardT {
  const rows: number[][] = [];
  // 5 columnas por fila, cada columna con al menos un número
  for (let t = 0; t < 50; t++) {
    rows.length = 0;
    for (let i = 0; i < 3; i++) rows.push(shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 5).sort((a, b) => a - b));
    const used = new Set(rows.flat()); if (used.size === 9) break;
  }
  const card: CardT = [Array(9).fill(null), Array(9).fill(null), Array(9).fill(null)];
  for (let c = 0; c < 9; c++) {
    const rr = [0, 1, 2].filter((i) => rows[i].includes(c)); const lo = c === 0 ? 1 : c * 10, hi = c === 8 ? 90 : c * 10 + 9;
    const nums = shuffle(r, Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, rr.length).sort((a, b) => a - b);
    rr.forEach((ri, k) => (card[ri][c] = nums[k]));
  }
  return card;
}
const lineDone = (c: CardT, called: Set<number>) => c.some((row) => row.every((n) => n === null || called.has(n)));
const bingoDone = (c: CardT, called: Set<number>) => c.every((row) => row.every((n) => n === null || called.has(n)));

interface Seat { p: PublicProfile | null; cards: CardT[] }

export function Bingo({ back }: { back: () => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!; const bots = useStore((s) => s.bots);
  const [price, setPrice] = useState(20); const [n, setN] = useState(2);
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'done'>('lobby');
  const [seed, setSeed] = useState(newSeed());
  const [called, setCalled] = useState<number[]>([]);
  const [fast, setFast] = useState(false);
  const [lineW, setLineW] = useState<Seat[] | null>(null); const [bingoW, setBingoW] = useState<Seat[] | null>(null);
  const [won, setWon] = useState(0);
  const [lineFlash, setLineFlash] = useState(false);
  const room = useMemo(() => {
    const r = mulberry32(seed);
    const seats: Seat[] = shuffle(r, bots).slice(0, 10 + Math.floor(r() * 8)).map((b) => ({ p: b, cards: Array.from({ length: 1 + Math.floor(r() * 3) }, () => makeCard(r)) }));
    const mine: Seat = { p: null, cards: Array.from({ length: n }, () => makeCard(r)) };
    return { seats, mine, balls: shuffle(r, Array.from({ length: 90 }, (_, i) => i + 1)) };
  }, [seed, n, bots.length]);
  const totalCards = room.seats.reduce((a, s) => a + s.cards.length, 0) + n;
  const pot = totalCards * price;
  const calledSet = useMemo(() => new Set(called), [called]);
  const lineRef = useRef<Seat[] | null>(null);

  const start = () => {
    if (w.coins < n * price) { toast('Te faltan monedas', 'warn'); return; }
    casinoRound('bingo', n * price, 0); setCalled([]); setLineW(null); setBingoW(null); lineRef.current = null; setWon(0); setPhase('playing');
  };
  useEffect(() => {
    if (phase !== 'playing') return;
    const t = setTimeout(() => {
      const next = room.balls[called.length]; const nc = [...called, next]; const cs = new Set(nc);
      setCalled(nc);
      const all = [{ ...room.mine }, ...room.seats];
      if (!lineRef.current) { const lw = all.filter((s) => s.cards.some((c) => lineDone(c, cs))); if (lw.length) { lineRef.current = lw; setLineW(lw); setLineFlash(true); setTimeout(() => setLineFlash(false), 1500); } }
      const bw = all.filter((s) => s.cards.some((c) => bingoDone(c, cs)));
      if (bw.length) {
        setBingoW(bw); setPhase('done');
        let prize = 0;
        if (lineRef.current?.some((s) => !s.p)) prize += Math.floor((pot * 0.25) / lineRef.current.length);
        if (bw.some((s) => !s.p)) prize += Math.floor((pot * 0.65) / bw.length);
        setWon(prize); casinoPayout('bingo', prize);
      }
    }, fast ? 280 : 1000);
    return () => clearTimeout(t);
  }, [phase, called, fast]);

  const last = called[called.length - 1];
  const Card = ({ c, i }: { c: CardT; i: number }) => {
    const toGo = 15 - c.flat().filter((x) => x !== null && calledSet.has(x)).length;
    return <div className="brut bg-[#F4F1EA] text-[#131210] p-1.5 hard-sm">
      <div className="flex justify-between mono text-[9px] mb-1"><span>CARTÓN {i + 1}</span><span>{toGo === 0 ? '¡BINGO!' : `faltan ${toGo}`}</span></div>
      <div className="grid grid-cols-9 gap-[2px]">{c.flat().map((x, k) => <div key={k} className={cx('aspect-square flex items-center justify-center font-display font-black text-[13px] border border-[#131210]/30 relative', x === null ? 'bg-[#E5391B]/15' : 'bg-white')}>
        {x !== null && calledSet.has(x) && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute inset-[2px] rounded-full border-[3px] border-[#C026D3] overflow-hidden opacity-60"><Avatar dna={me.dna} size={40} className="!w-full !h-full" /></motion.span>}<span className="relative z-10" style={x !== null && calledSet.has(x) ? { textShadow: '0 0 3px #fff, 0 0 3px #fff' } : undefined}>{x}</span>
      </div>)}</div>
    </div>;
  };

  return <CasinoFrame id="bingo" back={back} fit={phase !== 'lobby'}>
    {phase === 'lobby' && <div className="max-w-[520px] mx-auto p-3">
        <div className="brut hard bg-card p-4 mb-4 relative overflow-hidden">
          <img src={g('bi_bombo')} alt="" className="absolute -right-3 -top-3 w-[110px] opacity-95 pointer-events-none" draggable={false} />
          <Label>SALA · {room.seats.length + 1} JUGADORES</Label>
          <div className="flex -space-x-2 my-2 overflow-hidden">{[<Avatar key="me" dna={me.dna} size={36} className="brut" />, ...room.seats.slice(0, 12).map((s) => <Avatar key={s.p!.uid} dna={s.p!.dna} size={36} className="brut" />)]}</div>
          <div className="grid grid-cols-3 gap-2 text-center mt-3">
            <div className="brut bg-bg2 p-2"><div className="mono text-[9px] text-ink2">BOTE</div><div className="font-display font-black text-xl">{fmt(pot)}</div></div>
            <div className="brut bg-bg2 p-2"><div className="mono text-[9px] text-ink2">LÍNEA</div><div className="font-display font-black text-xl">{fmt(pot * 0.25)}</div></div>
            <div className="brut bg-bg2 p-2"><div className="mono text-[9px] text-ink2">BINGO</div><div className="font-display font-black text-xl">{fmt(pot * 0.65)}</div></div>
          </div>
        </div>
        <Label className="mb-1">Precio del cartón</Label><div className="mb-3"><BetPicker value={price} options={[10, 20, 50, 100]} onChange={setPrice} /></div>
        <Label className="mb-1">Cartones</Label>
        <div className="flex gap-1.5 mb-4">{[1, 2, 3, 4].map((k) => <button key={k} onClick={() => setN(k)} className={cx('brut w-12 h-10 font-display font-black', n === k ? 'bg-accent text-accentInk' : 'bg-card')}>{k}</button>)}</div>
        <div className="grid gap-2 mb-4">{room.mine.cards.map((c, i) => <Card key={i} c={c} i={i} />)}</div>
        <Btn className="w-full !min-h-[56px]" onClick={start} disabled={w.coins < n * price}>Jugar · {n * price} monedas</Btn>
        <button onClick={() => setSeed(newSeed())} className="mono text-[11px] text-ink2 mt-3 w-full">Cambiar cartones</button>
    </div>}
      <AnimatePresence>{lineFlash && <div className="fixed inset-x-0 top-1/3 z-[70] flex justify-center pointer-events-none"><motion.img key="linea" src={g('ui_linea')} alt="¡Línea!" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, y: -30 }} className="w-[min(80vw,360px)] drop-shadow-xl" /></div>}</AnimatePresence>
      {phase !== 'lobby' && <div className="flex-1 min-h-0 flex flex-col w-full max-w-[640px] mx-auto px-3 pt-2 pb-3">
        <div className="flex items-center gap-3 mb-2 shrink-0">
          <div className="relative w-[84px] h-[84px] shrink-0"><img src={g('bi_bombo')} alt="" className="absolute -left-1 -top-2 w-[60px] opacity-90" draggable={false} />
            <motion.div key={last} initial={{ scale: 0.3, x: -20, y: -16, rotate: -120 }} animate={{ scale: 1, x: 0, y: 0, rotate: 0 }} className="absolute right-0 bottom-0 drop-shadow-[0_4px_3px_rgba(0,0,0,.4)]"><Ball n={last} size={58} /></motion.div>
          </div>
          <div className="flex-1">
            <div className="flex gap-1 mb-1">{called.slice(-6, -1).reverse().map((b) => <Ball key={b} n={b} size={30} />)}</div>
            <div className="mono text-[10px] text-ink2">{called.length}/90 BOLAS · BOTE {fmt(pot)}</div>
          </div>
          {phase === 'playing' && <button onClick={() => setFast(!fast)} className={cx('brut w-11 h-11 flex items-center justify-center', fast ? 'bg-accent text-accentInk' : 'bg-card')} aria-label="Acelerar"><FastForward size={18} /></button>}
        </div>
        <div className="flex gap-2 mb-2 shrink-0">
          <div className={cx('flex-1 brut p-2 text-center', lineW ? 'bg-mostaza text-[#131210]' : 'bg-card')}><div className="mono text-[9px]">LÍNEA</div><div className="font-serif text-[13px] truncate">{lineW ? lineW.map((s) => (s.p ? s.p.nick : 'TÚ')).join(', ') : 'en juego'}</div></div>
          <div className={cx('flex-1 brut p-2 text-center', bingoW ? 'bg-accent text-accentInk' : 'bg-card')}><div className="mono text-[9px]">BINGO</div><div className="font-serif text-[13px] truncate">{bingoW ? bingoW.map((s) => (s.p ? s.p.nick : 'TÚ')).join(', ') : 'en juego'}</div></div>
        </div>
        <div className={cx('min-h-0 overflow-y-auto grid gap-2 content-start mb-2', room.mine.cards.length > 1 && 'sm:grid-cols-2')}>{room.mine.cards.map((c, i) => <Card key={i} c={c} i={i} />)}</div>
        <div className="shrink-0 grid gap-[2px]" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>{Array.from({ length: 90 }, (_, i) => i + 1).map((b) => <div key={b} className={cx('h-[17px] flex items-center justify-center mono text-[8px] border border-line/30 rounded-[3px]', calledSet.has(b) ? 'bg-accent text-accentInk' : 'bg-card text-ink2')}>{b}</div>)}</div>
      </div>}
      {phase === 'done' && <div className="fixed inset-0 z-[65] bg-black/70 flex items-center justify-center p-4"><div className="brut hard bg-bg p-4 text-center w-full max-w-[420px] max-h-[92dvh] overflow-y-auto">
          <img src={g('ui_bingo')} alt="¡Bingo!" className="w-full max-w-[340px] mx-auto -mt-1 mb-1" draggable={false} />
          <div className="flex justify-center"><Avatar dna={me.dna} crop="full" pose={won ? 'win' : 'idle'} size={80} frame={false} /></div>
          <div className="font-display font-black uppercase text-3xl">{won ? `¡+${fmt(won)}!` : 'Esta vez no'}</div>
          <p className="font-serif text-ink2 mb-3">{bingoW?.map((s) => (s.p ? s.p.nick : 'Tú')).join(', ')} cantó bingo en la bola {called.length}.</p>
          <Btn className="w-full" onClick={() => { setSeed(newSeed()); setPhase('lobby'); }}>Otra partida</Btn>
        </div></div>}
  </CasinoFrame>;
}
