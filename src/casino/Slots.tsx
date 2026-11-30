import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore, casinoRound, toast } from '../lib/store';
import { Avatar, Btn, cx } from '../components/ui';
import { CasinoFrame, BetPicker } from './common';
import { fmt } from '../lib/rng';
import { Ico } from '../components/Ico';
import { g } from '../lib/gart';

// 5 rodillos, 10 líneas. El comodín es la cara del jugador. RTP simulado ≈ 92 %.
type Sym = 'cereza' | 'limon' | 'campana' | 'bar' | 'siete' | 'diamante' | 'kitt' | 'wild';
const WEIGHT: Record<Sym, number> = { cereza: 9, limon: 8, campana: 6, bar: 5, siete: 3, diamante: 3, kitt: 4, wild: 2 };
const PAY: Record<Sym, [number, number, number]> = { cereza: [5, 14, 40], limon: [5, 16, 54], campana: [11, 27, 108], bar: [14, 40, 160], kitt: [22, 68, 270], diamante: [27, 108, 400], siete: [40, 160, 675], wild: [54, 270, 2000] };
const STRIP: Sym[] = Object.entries(WEIGHT).flatMap(([k, v]) => Array(v).fill(k));
const LINES = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [0, 1, 1, 1, 0]];
const LINE_C = ['#E5391B', '#2B45D8', '#1F6B45', '#E8B71A', '#C9A7E8', '#0EA5B7', '#F97316', '#F2A0A0', '#A3E635', '#FFF6EC'];

function SymIcon({ s, dna }: { s: Sym; dna: any }) {
  const box = 'w-full h-full flex items-center justify-center';
  switch (s) {
    case 'cereza': case 'limon': case 'campana': case 'bar': case 'siete':
      return <div className={box + ' p-[8%]'}><img src={g('sl_' + s)} alt={s} className="w-full h-full object-contain drop-shadow-[0_3px_2px_rgba(0,0,0,.35)]" draggable={false} /></div>;
    case 'diamante': return <div className={box + ' p-1'}><Ico name="gem" size={48} className="!w-full !h-full" /></div>;
    case 'kitt': return <div className={box + ' p-1'}><Ico name="coin" size={48} className="!w-full !h-full" /></div>;
    case 'wild': return <div className="w-full h-full relative p-0.5"><Avatar dna={dna} size={56} className="!w-full !h-full border-2 border-[#131210]" /><span className="absolute bottom-0 inset-x-0 text-center mono text-[8px] bg-[#131210] text-[#F5C542]">WILD</span></div>;
  }
}

function evalGrid(g: Sym[][], lineBet: number) {
  let total = 0; const wins: { line: number; n: number; s: Sym; pay: number }[] = []; let jackpot = false;
  LINES.forEach((L, li) => {
    const sy = L.map((row, r) => g[r][row]);
    const base = sy.find((x) => x !== 'wild') || 'wild';
    let c = 0; for (const x of sy) { if (x === base || x === 'wild') c++; else break; }
    let cw = 0; for (const x of sy) { if (x === 'wild') cw++; else break; }
    let p = 0, n = 0, s: Sym = base;
    if (c >= 3) { p = PAY[base][c - 3] * lineBet; n = c; }
    if (cw >= 3 && PAY.wild[cw - 3] * lineBet > p) { p = PAY.wild[cw - 3] * lineBet; n = cw; s = 'wild'; }
    if (cw === 5) jackpot = true;
    if (p > 0) { total += p; wins.push({ line: li, n, s, pay: p }); }
  });
  return { total: Math.round(total), wins, jackpot };
}
const rand = () => STRIP[Math.floor(Math.random() * STRIP.length)];
const randGrid = () => Array.from({ length: 5 }, () => [rand(), rand(), rand()]) as Sym[][];

export function Slots({ back }: { back: () => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!;
  const [bet, setBet] = useState(20);
  const [grid, setGrid] = useState<Sym[][]>(() => randGrid());
  const [spinning, setSpinning] = useState<boolean[]>([false, false, false, false, false]);
  const [res, setRes] = useState<ReturnType<typeof evalGrid> | null>(null);
  const [big, setBig] = useState(0);
  const timers = useRef<any[]>([]);
  useEffect(() => () => timers.current.forEach(clearInterval), []);
  const busy = spinning.some(Boolean);
  const spin = () => {
    if (busy) return; if (w.coins < bet) { toast('Te faltan monedas', 'warn'); return; }
    setRes(null);
    const final: Sym[][] = Array.from({ length: 5 }, () => { const s = Math.floor(Math.random() * STRIP.length); return [STRIP[s], STRIP[(s + 1) % STRIP.length], STRIP[(s + 2) % STRIP.length]]; });
    setSpinning([true, true, true, true, true]);
    const spinningRef = { current: [true, true, true, true, true] };
    const anim = setInterval(() => setGrid((g) => g.map((col, r) => (spinningRef.current[r] ? [rand(), rand(), rand()] : col))), 70);
    timers.current.push(anim);
    for (let r = 0; r < 5; r++) {
      setTimeout(() => {
        spinningRef.current[r] = false;
        setGrid((g) => g.map((col, i) => (i === r ? final[r] : col)));
        setSpinning((s) => s.map((v, i) => (i === r ? false : v)));
        if (r === 4) {
          clearInterval(anim);
          const e = evalGrid(final, bet / 10);
          const win = e.jackpot ? Math.max(e.total, bet * 200) : e.total;
          setRes({ ...e, total: win }); casinoRound('slots', bet, win);
          if (win >= bet * 10) setBig(win);
        }
      }, 650 + r * 260);
    }
  };
  return <CasinoFrame id="slots" back={back}>
    <div className="max-w-[520px] mx-auto p-3">
      <div className="brut hard bg-[#131210] p-2 relative">
        <div className="grid grid-cols-5 gap-1.5 relative">
          {grid.map((col, r) => <div key={r} className="flex flex-col gap-1.5">{col.map((s, row) => {
            const hit = res?.wins.some((wn) => LINES[wn.line][r] === row && r < wn.n);
            return <div key={row} className={cx('aspect-square bg-[radial-gradient(circle_at_50%_35%,#ffffff,#EDE3F7_70%,#CDB8E8)] border-2 border-[#131210] overflow-hidden rounded-lg', spinning[r] && 'blur-[1.5px]', hit && 'outline outline-[3px] outline-[#F5C542] z-10')}><SymIcon s={s} dna={me.dna} /></div>;
          })}</div>)}
          {res && <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 500 300" preserveAspectRatio="none">{res.wins.map((wn) => <polyline key={wn.line} points={LINES[wn.line].map((row, r) => `${50 + r * 100},${50 + row * 100}`).join(' ')} fill="none" stroke={LINE_C[wn.line]} strokeWidth="6" strokeLinejoin="round" opacity=".85" />)}</svg>}
        </div>
      </div>
      <div className="brut bg-card my-3 p-3 flex items-center justify-between min-h-[64px]">
        <div><div className="mono text-[10px] text-ink2">{res ? (res.total ? `${res.wins.length} LÍNEA${res.wins.length > 1 ? 'S' : ''} PREMIADA${res.wins.length > 1 ? 'S' : ''}` : 'SIN PREMIO') : busy ? 'GIRANDO…' : '10 LÍNEAS'}</div>
          <div className="font-display font-black text-[28px] leading-none tabular-nums">{res ? (res.total ? '+' + fmt(res.total) : '0') : '—'}</div></div>
        <Avatar dna={me.dna} crop="full" pose={res && res.total > bet ? 'win' : 'idle'} size={46} frame={false} />
      </div>
      <div className="flex items-center justify-between gap-2 mb-3 overflow-x-auto no-scrollbar"><BetPicker value={bet} options={[10, 20, 50, 100, 200]} onChange={setBet} disabled={busy} /></div>
      <Btn onClick={spin} disabled={busy || w.coins < bet} className="w-full !min-h-[56px] !text-[16px]">{busy ? 'Girando…' : `Girar · ${bet}`}</Btn>
      <details className="mt-4 brut bg-card p-3"><summary className="mono text-[11px] cursor-pointer">Tabla de premios (× apuesta por línea)</summary>
        <div className="grid grid-cols-2 gap-2 mt-3">{(Object.keys(PAY) as Sym[]).map((s) => <div key={s} className="flex items-center gap-2"><div className="w-9 h-9 bg-[#F4F1EA] border-2 border-[#131210]"><SymIcon s={s} dna={me.dna} /></div><span className="mono text-[10px]">3: {PAY[s][0]} · 4: {PAY[s][1]} · 5: {s === 'wild' ? 'BOTE' : PAY[s][2]}</span></div>)}</div>
        <p className="font-serif text-[13px] text-ink2 mt-2">Tu cara es el comodín: sustituye a cualquier símbolo. Cinco caras en línea ganan el bote.</p>
      </details>
    </div>
    <AnimatePresence>{big > 0 && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] bg-black/75 flex flex-col items-center justify-center gap-3" onClick={() => setBig(0)}>
      <motion.img src={g('ui_confeti')} alt="" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1.6, opacity: 1 }} transition={{ duration: 0.6 }} className="absolute w-[420px] pointer-events-none" />
      <motion.div initial={{ scale: 0.5, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} className="flex flex-col items-center relative"><Avatar dna={me.dna} crop="full" pose="win" size={130} frame={false} className="bob" />
        <img src={g('ui_granpremio')} alt="¡Gran premio!" className="w-[min(86vw,420px)] -mt-4" draggable={false} />
        <div className="font-display font-black text-[40px] text-white">+{fmt(big)}</div></motion.div>
      <span className="mono text-[11px] text-white/70">Toca para seguir</span>
    </motion.div>}</AnimatePresence>
  </CasinoFrame>;
}
