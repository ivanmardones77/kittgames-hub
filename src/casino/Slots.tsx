import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore, casinoRound, toast } from '../lib/store';
import { Avatar, Btn, Sheet, cx } from '../components/ui';
import { CasinoFrame, BetPicker, FitBox } from './common';
import { fmt } from '../lib/rng';
import { Ico } from '../components/Ico';
import { g } from '../lib/gart';

// 5 rodillos, 10 líneas. El comodín es la cara del jugador. RTP simulado ≈ 92 %.
type Sym = 'cereza' | 'limon' | 'campana' | 'bar' | 'siete' | 'diamante' | 'kitt' | 'wild';
const WEIGHT: Record<Sym, number> = { cereza: 9, limon: 8, campana: 6, bar: 5, siete: 3, diamante: 3, kitt: 4, wild: 2 };
const PAY: Record<Sym, [number, number, number]> = { cereza: [8, 20, 56], limon: [8, 22, 72], campana: [15, 38, 150], bar: [20, 56, 220], kitt: [30, 92, 360], diamante: [38, 150, 560], siete: [56, 220, 900], wild: [75, 360, 2600] };
const PAY2: Partial<Record<Sym, number>> = { cereza: 3, limon: 2 };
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
    else if (c === 2 && PAY2[base]) { p = PAY2[base]! * lineBet; n = 2; }
    if (cw >= 3 && PAY.wild[cw - 3] * lineBet > p) { p = PAY.wild[cw - 3] * lineBet; n = cw; s = 'wild'; }
    if (cw === 5) jackpot = true;
    if (p > 0) { total += p; wins.push({ line: li, n, s, pay: p }); }
  });
  return { total: Math.round(total), wins, jackpot };
}
const rand = () => STRIP[Math.floor(Math.random() * STRIP.length)];
const colAt = (i: number): Sym[] => [STRIP[i], STRIP[(i + 1) % STRIP.length], STRIP[(i + 2) % STRIP.length]];
const randGrid = () => Array.from({ length: 5 }, () => [rand(), rand(), rand()]) as Sym[][];

export function Slots({ back }: { back: () => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!;
  const [bet, setBet] = useState(20);
  const [grid, setGrid] = useState<Sym[][]>(() => randGrid());
  const [spinning, setSpinning] = useState<boolean[]>([false, false, false, false, false]);
  const [res, setRes] = useState<ReturnType<typeof evalGrid> | null>(null);
  const [big, setBig] = useState(0);
  const [pos, setPos] = useState<number[]>([0, 0, 0, 0, 0]);
  const [nudges, setNudges] = useState(0);
  const [holds, setHolds] = useState<boolean[]>([false, false, false, false, false]);
  const [canHold, setCanHold] = useState(false);
  const [pays, setPays] = useState(false);
  const timers = useRef<any[]>([]);
  useEffect(() => () => timers.current.forEach(clearInterval), []);
  const busy = spinning.some(Boolean);
  const spin = () => {
    if (busy) return; if (w.coins < bet) { toast('Te faltan monedas', 'warn'); return; }
    setRes(null); setCanHold(false);
    const held = holds.slice();
    const idx = pos.map((pv, r) => (held[r] ? pv : Math.floor(Math.random() * STRIP.length)));
    const final: Sym[][] = idx.map((s) => colAt(s));
    const mask = held.map((h) => !h); const anySpin = mask.some(Boolean);
    setPos(idx); setNudges(0); setHolds([false, false, false, false, false]);
    setGrid((g) => g.map((col, r) => (held[r] ? col : final[r])) as Sym[][]);
    setSpinning(mask);
    const spinningRef = { current: mask.slice() };
    const anim = setInterval(() => setGrid((g) => g.map((col, r) => (spinningRef.current[r] ? [rand(), rand(), rand()] : col))), 70);
    timers.current.push(anim);
    let lastD = 0;
    for (let r = 0; r < 5; r++) {
      if (!mask[r]) continue;
      const d = 650 + r * 260; lastD = Math.max(lastD, d);
      setTimeout(() => {
        spinningRef.current[r] = false;
        setGrid((g) => g.map((col, i) => (i === r ? final[r] : col)));
        setSpinning((s) => s.map((v, i) => (i === r ? false : v)));
      }, d);
    }
    setTimeout(() => {
      clearInterval(anim);
      const e = evalGrid(final, bet / 10);
      const win = e.jackpot ? Math.max(e.total, bet * 200) : e.total;
      setRes({ ...e, total: win }); casinoRound('slots', bet, win);
      if (win >= bet * 10) setBig(win);
      setNudges(Math.random() < 0.34 ? 1 + Math.floor(Math.random() * 3) : 0);
      setCanHold(true);
    }, (anySpin ? lastD : 0) + 180);
  };
  const nudgeReel = (r: number) => {
    if (busy || nudges <= 0) return;
    const np = pos.slice(); np[r] = (np[r] + 1) % STRIP.length; setPos(np);
    const ng = grid.map((c, i) => (i === r ? colAt(np[r]) : c)); setGrid(ng);
    setNudges((n) => n - 1);
    const e = evalGrid(ng, bet / 10); const nw = e.jackpot ? Math.max(e.total, bet * 200) : e.total;
    const prev = res?.total || 0; if (nw > prev) { casinoRound('slots', 0, nw - prev); if (nw >= bet * 10) setBig(nw); }
    setRes({ ...e, total: nw });
  };
  const win = !!res && res.total > 0;
  // medidas del mueble (sl_cabinet 640x969): hueco de la pantalla, botón rojo, palanca y panel de premio
  const SCR = { l: 78, t: 297, w: 443, h: 310 };
  return <CasinoFrame id="slots" back={back} fit>
    <div className="flex-1 min-h-0 flex flex-col w-full max-w-[560px] mx-auto px-3 pt-2">
      <FitBox w={640} h={969} max={1}>
        {/* rodillos: detrás del mueble, asomando por la pantalla */}
        <div className="absolute overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#3b1d6e,#140b2b)]" style={{ left: SCR.l, top: SCR.t, width: SCR.w, height: SCR.h }}>
          <div className="absolute inset-[12px] grid grid-cols-5 gap-[6px]">
            {grid.map((col, r) => <motion.div key={r} className={cx('grid grid-rows-3 gap-[6px]', nudges > 0 && !busy && 'ring-2 ring-[#F5C542] rounded-lg cursor-pointer')} onClick={() => nudgeReel(r)} animate={spinning[r] ? { y: [0, 7, 0] } : { y: [-36, 11, 0] }} transition={spinning[r] ? { duration: 0.12, repeat: Infinity, ease: 'linear' } : { duration: 0.44, ease: [0.18, 1.5, 0.4, 1] }}>{col.map((sy, row) => {
              const hit = res?.wins.some((wn) => LINES[wn.line][r] === row && r < wn.n);
              return <div key={row} className={cx('relative bg-[radial-gradient(circle_at_50%_35%,#ffffff,#EDE3F7_70%,#CDB8E8)] overflow-hidden rounded-[10px] border-2 border-[#2a1650]', spinning[r] && 'blur-[2px]', hit && 'outline outline-[4px] outline-[#F5C542] z-10')}><SymIcon s={sy} dna={me.dna} /></div>;
            })}</motion.div>)}
            {res && <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 500 300" preserveAspectRatio="none">{res.wins.map((wn) => <polyline key={wn.line} points={LINES[wn.line].map((row, r) => `${50 + r * 100},${50 + row * 100}`).join(' ')} fill="none" stroke={LINE_C[wn.line]} strokeWidth="7" strokeLinejoin="round" opacity=".9" />)}</svg>}
          </div>
          {win && <motion.div className="absolute inset-0 pointer-events-none bg-white mix-blend-overlay" initial={{ opacity: 0.6 }} animate={{ opacity: [0.6, 0, 0.35, 0] }} transition={{ duration: 0.9 }} />}
        </div>
        <img src={g('sl_cabinet')} alt="Máquina tragaperras KITT" className="absolute inset-0 w-full h-full pointer-events-none select-none" draggable={false} />
        {/* luces del marquesina al ganar */}
        {win && <motion.div className="absolute pointer-events-none rounded-[40%] mix-blend-screen" style={{ left: 40, top: 0, width: 560, height: 250, background: 'radial-gradient(ellipse at 50% 55%, rgba(255,220,120,.85), rgba(255,170,40,.35) 45%, transparent 70%)' }} animate={{ opacity: [0.2, 1, 0.3, 1, 0.2] }} transition={{ duration: 1.2, repeat: 2 }} />}
        {/* botón rojo y palanca: también giran */}
        <button onClick={spin} disabled={busy || w.coins < bet} aria-label="Girar con el botón" className="absolute rounded-full active:scale-90 transition-transform" style={{ left: 259, top: 628, width: 96, height: 54 }} />
        <motion.button onClick={spin} disabled={busy || w.coins < bet} aria-label="Girar con la palanca" className="absolute" style={{ left: 572, top: 318, width: 68, height: 260, originY: 1 }} animate={busy ? { scaleY: [1, 0.82, 1] } : { scaleY: 1 }} transition={{ duration: 0.5 }} />
        {/* panel de premio */}
        <div className="absolute flex items-center justify-center rounded-xl bg-[#140b2b]/85 border-2 border-[#F5C542]/70" style={{ left: 150, top: 716, width: 340, height: 56 }}>
          <span className={cx('font-display font-black tabular-nums tracking-wider', win ? 'text-[#F5C542] text-[40px]' : 'text-[#C9A7E8] text-[24px]')}>{res ? (win ? '+' + fmt(res.total) : 'SIN PREMIO') : busy ? 'GIRANDO…' : '10 LÍNEAS'}</span>
        </div>
        {win && <div className="absolute pointer-events-none" style={{ left: 150, top: 780, width: 340, height: 100 }}>{Array.from({ length: 8 }, (_, i) => <motion.div key={i + '-' + res!.total} className="absolute w-9 h-9" style={{ left: 20 + i * 38 }} initial={{ y: -20, opacity: 0 }} animate={{ y: [-20, 40, 30], opacity: [0, 1, 1] }} transition={{ delay: i * 0.06, duration: 0.6 }}><Ico name="coin" size={36} /></motion.div>)}</div>}
      </FitBox>
      <div className="shrink-0 pt-2 pb-3">
        {nudges > 0 && <div className="mb-2 text-center mono text-[12px] text-[#F5C542] bg-[#131210] rounded-lg py-1.5">AVANCES ×{nudges} · toca un rodillo para avanzarlo</div>}
        {canHold && !busy && <div className="flex gap-1 mb-2">{holds.map((h, r) => <button key={r} onClick={() => setHolds((hs) => hs.map((v, i) => (i === r ? !v : v)))} className={cx('flex-1 brut py-1.5 mono text-[11px]', h ? 'bg-[#F5C542] text-[#131210]' : 'bg-card')}>{h ? 'FIJO' : 'RETÉN'}</button>)}</div>}
        <div className="flex items-center gap-2 mb-2">
          <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar"><BetPicker value={bet} options={[10, 20, 50, 100, 200]} onChange={setBet} disabled={busy} /></div>
          <button onClick={() => setPays(true)} className="brut bg-card h-10 px-3 mono text-[11px] shrink-0" aria-label="Tabla de premios">PREMIOS</button>
        </div>
        <Btn onClick={spin} disabled={busy || w.coins < bet} className="w-full !min-h-[54px] !text-[16px]">{busy ? 'Girando…' : `Girar · ${bet}`}</Btn>
      </div>
    </div>
    <Sheet open={pays} onClose={() => setPays(false)} title="Tabla de premios">
      <p className="mono text-[10px] text-ink2 mb-3">× APUESTA POR LÍNEA · 10 LÍNEAS</p>
      <div className="grid grid-cols-2 gap-2">{(Object.keys(PAY) as Sym[]).map((sy) => <div key={sy} className="flex items-center gap-2"><div className="w-10 h-10 bg-[#F4F1EA] border-2 border-[#131210] rounded-lg overflow-hidden"><SymIcon s={sy} dna={me.dna} /></div><span className="mono text-[10px]">3: {PAY[sy][0]} · 4: {PAY[sy][1]} · 5: {sy === 'wild' ? 'BOTE' : PAY[sy][2]}</span></div>)}</div>
      <p className="font-serif text-[13px] text-ink2 mt-3">Tu cara es el comodín: sustituye a cualquier símbolo. Cinco caras en línea ganan el bote. También puedes girar con el botón rojo o la palanca de la máquina.</p>
    </Sheet>
    <AnimatePresence>{big > 0 && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] bg-black/75 flex flex-col items-center justify-center gap-3" onClick={() => setBig(0)}>
      <motion.img src={g('ui_confeti')} alt="" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1.6, opacity: 1 }} transition={{ duration: 0.6 }} className="absolute w-[420px] pointer-events-none" />
      <motion.div initial={{ scale: 0.5, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} className="flex flex-col items-center relative"><Avatar dna={me.dna} crop="full" pose="win" size={130} frame={false} className="bob" />
        <img src={g('ui_granpremio')} alt="¡Gran premio!" className="w-[min(86vw,420px)] -mt-4" draggable={false} />
        <div className="font-display font-black text-[40px] text-white">+{fmt(big)}</div></motion.div>
      <span className="mono text-[11px] text-white/70">Toca para seguir</span>
    </motion.div>}</AnimatePresence>
  </CasinoFrame>;
}
