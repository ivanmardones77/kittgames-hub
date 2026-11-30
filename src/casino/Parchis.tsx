import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useStore, casinoRound, casinoPayout, toast } from '../lib/store';
import { Avatar, Btn, Label, BotTag, cx } from '../components/ui';
import { CasinoFrame, BetPicker, FitBox } from './common';
import { shuffle, mulberry32, newSeed, fmt } from '../lib/rng';
import { DNA } from '../lib/avatar/dna';
import { useTable, botSeats, SeatInfo, Engine } from './table';
import { ChatBar, useBubbles, Bubble } from './TableChat';
import { setPresence } from '../lib/store';
import { g as gart } from '../lib/gart';

// fichas de parchís pintadas con IA (gris claro) teñidas con el color de cada jugador
function tintPawns(cols: string[]): Promise<string[]> {
  return new Promise((res) => { const im = new Image(); im.onload = () => res(cols.map((col) => {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d')!;
    x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0); return c.toDataURL();
  })); im.onerror = () => res([]); im.src = gart('pa_ficha'); });
}

// Parchís a 4 (tú + 3 rivales). Simplificado: sin barreras. Sale con 5, 6 repite (7 si no hay fichas en casa),
// tres 6 seguidos devuelven la ficha a casa, comer cuenta 20, llegar a meta cuenta 10.
type RC = [number, number];
const PATH: RC[] = (() => {
  const p: RC[] = [];
  for (let r = 7; r >= 0; r--) p.push([r, 8]); p.push([0, 9]); for (let r = 0; r <= 7; r++) p.push([r, 10]);
  for (let c = 11; c <= 18; c++) p.push([8, c]); p.push([9, 18]); for (let c = 18; c >= 11; c--) p.push([10, c]);
  for (let r = 11; r <= 18; r++) p.push([r, 10]); p.push([18, 9]); for (let r = 18; r >= 11; r--) p.push([r, 8]);
  for (let c = 7; c >= 0; c--) p.push([10, c]); p.push([9, 0]); for (let c = 0; c <= 7; c++) p.push([8, c]);
  return p;
})();
const E = (a: number) => 8 + 17 * a; const S = (a: number) => (E(a) + 5) % 68;
const SAFE = new Set([0, 1, 2, 3].flatMap((a) => [S(a), E(a), (S(a) + 7) % 68]));
const HOME: RC[][] = [
  [1, 2, 3, 4, 5, 6, 7].map((r) => [r, 9] as RC), [17, 16, 15, 14, 13, 12, 11].map((c) => [9, c] as RC),
  [17, 16, 15, 14, 13, 12, 11].map((r) => [r, 9] as RC), [1, 2, 3, 4, 5, 6, 7].map((c) => [9, c] as RC),
];
const COLORS = ['#E8B71A', '#2B45D8', '#E5391B', '#1F6B45'];
const BASE_RC: RC[] = [[2, 13], [13, 13], [13, 2], [2, 2]]; // esquina de cada brazo (top-left de su casa 4x4)
const META_RC: RC[] = [[8.4, 9], [9, 9.6], [9.6, 9], [9, 8.4]];

interface Game { v: number; seats: SeatInfo[]; f: number[][]; turn: number; die: number | null; sixes: number; last: number | null; phase: 'roll' | 'choose' | 'busy' | 'over'; winner: number | null; log: string[]; game: number }
type PAct = { k: 'roll' } | { k: 'move'; i: number };

function absOf(a: number, p: number) { return (S(a) + p) % 68; }
function legal(g: Game, a: number, d: number): { i: number; to: number }[] {
  const out: { i: number; to: number }[] = [];
  const f = g.f[a];
  if (d === 5 && f.includes(-1)) {
    const own = f.filter((p) => p >= 0 && p <= 63 && absOf(a, p) === S(a)).length;
    if (own < 2) return [{ i: f.indexOf(-1), to: 0 }];
  }
  f.forEach((p, i) => { if (p < 0 || p === 71) return; const to = p + d; if (to <= 71) out.push({ i, to }); });
  return out;
}


// --- motor (lo ejecuta el anfitrión de la mesa) ---
const nm = (s: Game, a: number) => s.seats[a]?.nick || 'Jugador';
function applyMove(s: Game, a: number, i: number, to: number): Game {
  const f = s.f.map((x) => x.slice()); const log = s.log.slice(-5);
  f[a][i] = to; let bonus = 0;
  if (to <= 63) {
    const ab = absOf(a, to);
    if (!SAFE.has(ab)) for (let b = 0; b < 4; b++) { if (b === a) continue; const hits = f[b].map((p, k) => (p >= 0 && p <= 63 && absOf(b, p) === ab ? k : -1)).filter((k) => k >= 0); if (hits.length === 1) { f[b][hits[0]] = -1; bonus += 20; log.push(`${nm(s, a)} se come una ficha de ${nm(s, b)} y cuenta 20`); } }
  }
  if (to === 71) { bonus += 10; log.push(`${nm(s, a)} mete una ficha en meta y cuenta 10`); }
  let ns: Game = { ...s, f, log, last: i };
  while (bonus > 0) { const opts = legal(ns, a, bonus).filter((o) => ns.f[a][o.i] >= 0); if (!opts.length) break; const best = opts.sort((x, y) => ns.f[a][y.i] - ns.f[a][x.i])[0]; bonus = 0; const f2 = ns.f.map((x) => x.slice()); f2[a][best.i] = best.to; ns = { ...ns, f: f2 }; if (best.to === 71) bonus += 10; }
  if (ns.f[a].every((p) => p === 71)) return { ...ns, phase: 'over', winner: a, log: [...ns.log, `¡${nm(s, a)} gana la partida!`] };
  return ns;
}
function nextTurn(s: Game, a: number, rolled: number): Game {
  if (s.phase === 'over') return s;
  if (rolled === 6 && s.sixes < 3) return { ...s, turn: a, die: s.die, phase: 'roll' };
  return { ...s, turn: (a + 1) % 4, sixes: 0, phase: 'roll' };
}
function doRoll(s: Game): Game {
  const a = s.turn; let d = 1 + Math.floor(Math.random() * 6);
  const sixes = d === 6 ? s.sixes + 1 : 0;
  if (d === 6 && !s.f[a].includes(-1)) d = 7;
  const ns: Game = { ...s, die: d, sixes };
  if (sixes === 3 && s.last !== null && s.f[a][s.last] <= 63) { const f = s.f.map((x) => x.slice()); f[a][s.last] = -1; return nextTurn({ ...ns, f, sixes: 0, log: [...s.log.slice(-5), `${nm(s, a)} saca tres 6: ficha a casa`] }, a, 0); }
  if (!legal(ns, a, d).length) return { ...ns, phase: 'busy', log: [...s.log.slice(-5), `${nm(s, a)} saca ${d === 7 ? '6 (cuenta 7)' : d} y no puede mover`] };
  return { ...ns, phase: 'choose' };
}
function botPick(s: Game, a: number, d: number) {
  const opts = legal(s, a, d);
  const score = (o: { i: number; to: number }) => {
    let sc = o.to * 0.5; if (s.f[a][o.i] === -1) sc += 60; if (o.to === 71) sc += 90; else if (o.to > 63) sc += 40;
    if (o.to <= 63) { const ab = absOf(a, o.to); if (SAFE.has(ab)) sc += 15; else for (let b = 0; b < 4; b++) if (b !== a && s.f[b].filter((p) => p >= 0 && p <= 63 && absOf(b, p) === ab).length === 1) sc += 120; }
    return sc + Math.random() * 5;
  };
  return opts.sort((x, y) => score(y) - score(x))[0];
}
const PARCHIS: Engine<Game, PAct> = {
  create: (seats, prev) => ({ v: prev?.v || 0, seats, f: [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]], turn: 0, die: null, sixes: 0, last: null, phase: 'roll', winner: null, log: [`Empieza ${seats[0].nick}. Saca un 5 para salir.`], game: (prev?.game || 0) + 1 }),
  turn: (s) => (s.phase === 'roll' || s.phase === 'choose' ? s.turn : null),
  act: (s, seat, a) => {
    if (seat !== s.turn || !a) return s;
    if (a.k === 'roll' && s.phase === 'roll') return doRoll(s);
    if (a.k === 'move' && s.phase === 'choose' && s.die) { const o = legal(s, seat, s.die).find((m) => m.i === a.i); if (!o) return s; return nextTurn(applyMove(s, seat, o.i, o.to), seat, s.die === 7 ? 6 : s.die); }
    return s;
  },
  bot: (s, seat) => (s.phase === 'roll' ? { k: 'roll' } : { k: 'move', i: botPick(s, seat, s.die!)!.i }),
  auto: (s) => (s.phase === 'busy' ? { wait: 900, next: nextTurn({ ...s, phase: 'roll' }, s.turn, s.die === 7 ? 6 : s.die || 0) } : null),
  timeout: 15000, botWait: 650,
  seats: (s) => s.seats,
  withSeats: (s, seats) => ({ ...s, seats }),
};

export function Parchis({ back }: { back: () => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!;
  const [bet, setBet] = useState(100);
  const [inTable, setIn] = useState(false);
  const bots = useMemo(() => botSeats(6), []);
  const T = useTable<Game, PAct>('parchis', 1, PARCHIS, { bots, seatCount: 4, enabled: inTable });
  const g = T.state;
  const ME = T.mySeat;
  const bubbles = useBubbles(T.chat);
  const [pawns, setPawns] = useState<string[]>([]);
  useEffect(() => { tintPawns(COLORS).then(setPawns); }, []);
  useEffect(() => { if (!inTable) return; setPresence('parchis:1'); return () => setPresence('casino'); }, [inTable]);
  const dnaOf = (a: number): DNA => g?.seats[a]?.dna || me.dna;
  const nameOf = (a: number) => (a === ME ? 'Tú' : g?.seats[a]?.nick || '…');
  const [rolling, setRolling] = useState(false);
  const lastDie = useRef<string>('');
  useEffect(() => { const k = g ? `${g.game}-${g.log.length}-${g.die}-${g.turn}` : ''; if (g?.die && k !== lastDie.current) { lastDie.current = k; setRolling(true); const t = setTimeout(() => setRolling(false), 450); return () => clearTimeout(t); } }, [g?.die, g?.log.length]);
  const paid = useRef(0);
  useEffect(() => { if (g?.phase === 'over' && paid.current !== g.game) { paid.current = g.game; if (g.winner === ME) casinoPayout('parchis', Math.floor(bet * 3.6)); } }, [g?.phase]);

  const sit = () => { if (w.coins < bet) { toast('Te faltan monedas', 'warn'); return; } casinoRound('parchis', bet, 0); setIn(true); };
  useEffect(() => { if (inTable && !g) { const k = setTimeout(() => T.start(newSeed()), T.online ? 1500 : 100); return () => clearTimeout(k); } }, [inTable, !!g, T.online]);
  const again = () => { if (w.coins < bet) { toast('Te faltan monedas', 'warn'); return; } casinoRound('parchis', bet, 0); T.start(newSeed()); };

  const myMoves = g && ME >= 0 && g.turn === ME && g.phase === 'choose' && g.die ? legal(g, ME, g.die) : [];
  const cellXY = (rc: RC) => ({ x: (rc[1] + 0.5) * 20, y: (rc[0] + 0.5) * 20 });
  // casa de cada color: origen del cuadrado de color (px del tablero de 380) y 4 huecos centrados en su recuadro blanco
  const BASE_O: [number, number][] = [[220, 0], [220, 220], [0, 220], [0, 0]];
  const fichaPos = (a: number, i: number, p: number) => {
    if (p === -1) { const [ox, oy] = BASE_O[a]; return { x: ox + 55 + (i & 1) * 50, y: oy + 80 + (i >> 1) * 50 }; }
    if (p === 71) { const m = cellXY(META_RC[a]); return { x: m.x + (i - 1.5) * 5, y: m.y + 8 + (i - 1.5) * 3 }; }
    const c = p > 63 ? cellXY(HOME[a][p - 64]) : cellXY(PATH[absOf(a, p)]);
    return { x: c.x, y: c.y + 7 }; // el pie de la ficha se apoya en la parte baja de la casilla
  };
  const placed = g ? g.f.flatMap((arr, a) => arr.map((p, i) => ({ a, i, p, ...fichaPos(a, i, p) }))) : [];
  const groups: Record<string, number> = {};
  placed.forEach((f) => { if (f.p === -1 || f.p === 71) return; const k = Math.round(f.x) + ',' + Math.round(f.y); const n = groups[k] || 0; groups[k] = n + 1; f.x += n * 5 - 2; f.y -= n * 3; });
  placed.sort((p1, p2) => p1.y - p2.y); // las de abajo tapan a las de arriba
  const corner = [{ l: '95.5%', t: '4.5%' }, { l: '95.5%', t: '95.5%' }, { l: '4.5%', t: '95.5%' }, { l: '4.5%', t: '4.5%' }];
  return <CasinoFrame id="parchis" back={back} fit={inTable}>
    {!inTable && <div className="max-w-[520px] mx-auto p-3">
        <div className="brut hard bg-card p-4 mb-4 relative overflow-hidden">
          <img src={gart('pa_d5')} alt="" className="absolute -right-2 -top-2 w-20 rotate-12" />
          <Label>MESA DE 4 · ONLINE</Label>
          <p className="font-serif text-[14px] text-ink2 my-2">Te sientas con quien esté conectado al hub. Los asientos libres los ocupan bots (marcados «IA») hasta que llegue alguien.</p>
          <p className="font-serif text-[14px] text-ink2">Sales con 5. El 6 repite (cuenta 7 si no te quedan fichas en casa). Comer cuenta 20 y llegar a meta 10. Gana quien meta sus 4 fichas. Premio: {fmt(bet * 3.6)}.</p>
        </div>
        <div className="mb-3"><BetPicker value={bet} options={[50, 100, 200, 500]} onChange={setBet} /></div>
        <Btn className="w-full !min-h-[56px]" onClick={sit} disabled={w.coins < bet}>Sentarse · {bet}</Btn>
    </div>}
    {inTable && <div className="flex-1 min-h-0 flex flex-col w-full max-w-[560px] mx-auto px-3 pt-2">
      <ChatBar chat={T.chat} say={T.say} online={T.online} humans={T.humans} />
      {!g && <div className="brut bg-card p-6 text-center font-serif text-ink2">Preparando la mesa…</div>}
      {g && <>
        <FitBox w={400} h={400} max={1.6}>
        <div className="absolute inset-0 rounded-xl shadow-[0_8px_20px_rgba(0,0,0,.45)]" style={{ backgroundImage: `url(${gart('pa_mesa')})`, backgroundSize: 'cover' }} />
        <div className="absolute left-[10px] top-[10px] w-[380px] h-[380px] border-2 border-[#131210] bg-[#F4F1EA]">
          <svg viewBox="0 0 380 380" className="absolute inset-0 w-full h-full">
            {[[0, 11, 0], [11, 11, 1], [11, 0, 2], [0, 0, 3]].map(([r, c, a]) => <rect key={a} x={c * 20} y={r * 20} width={160} height={160} fill={COLORS[a]} stroke="#131210" strokeWidth="2" />)}
            {[[0, 11], [11, 11], [11, 0], [0, 0]].map(([r, c], k) => <rect key={k} x={c * 20 + 30} y={r * 20 + 30} width={100} height={100} rx={8} fill="#F4F1EA" stroke="#131210" strokeWidth="2" />)}
            {BASE_O.map(([ox, oy], a) => [0, 1, 2, 3].map((i) => <ellipse key={a + 'b' + i} cx={ox + 55 + (i & 1) * 50} cy={oy + 80 + (i >> 1) * 50} rx={13} ry={5} fill={COLORS[a]} opacity=".35" />))}
            {PATH.map(([r, c], i) => <rect key={i} x={c * 20} y={r * 20} width={20} height={20} fill={[0, 1, 2, 3].find((a) => S(a) === i) !== undefined ? COLORS[[0, 1, 2, 3].find((a) => S(a) === i)!] : '#FFFFFF'} stroke="#131210" strokeWidth=".8" />)}
            {[...SAFE].map((i) => { const { x, y } = cellXY(PATH[i]); return <circle key={i} cx={x} cy={y} r="4" fill="none" stroke="#131210" strokeWidth="1.2" />; })}
            {HOME.map((cells, a) => cells.map(([r, c], k) => <rect key={a + '-' + k} x={c * 20} y={r * 20} width={20} height={20} fill={COLORS[a]} fillOpacity=".55" stroke="#131210" strokeWidth=".8" />))}
            <path d="M160 160 L220 160 L190 190 Z" fill={COLORS[0]} stroke="#131210" /><path d="M220 160 L220 220 L190 190 Z" fill={COLORS[1]} stroke="#131210" /><path d="M220 220 L160 220 L190 190 Z" fill={COLORS[2]} stroke="#131210" /><path d="M160 220 L160 160 L190 190 Z" fill={COLORS[3]} stroke="#131210" />
          </svg>
          {placed.map((f) => { const can = f.a === ME && myMoves.some((m) => m.i === f.i); const big = f.p === -1; const W = big ? 30 : 21, H = big ? 46 : 33;
            return <motion.button key={f.a + '-' + f.i} animate={{ left: f.x - W / 2, top: f.y - H }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              onClick={() => can && T.act({ k: 'move', i: f.i })} disabled={!can} aria-label={`Ficha ${f.i + 1} de ${nameOf(f.a)}`}
              className={cx('absolute', can ? 'z-20 animate-pulse' : 'z-10')} style={{ width: W, height: H }}>
              {pawns[f.a] ? <img src={pawns[f.a]} alt="" className={cx('absolute inset-0 w-full h-full object-contain drop-shadow-[0_2px_1px_rgba(0,0,0,.45)]', can && 'drop-shadow-[0_0_6px_#F5C542]')} draggable={false} /> : null}
              <span className="absolute left-1/2 -translate-x-1/2 top-[2%] w-[62%] aspect-square rounded-full overflow-hidden border-[1.5px] border-white shadow" style={{ background: COLORS[f.a] }}><Avatar dna={dnaOf(f.a)} size={40} className="!w-full !h-full" /></span>
            </motion.button>; })}
          {g.seats.map((seat, a) => <div key={a} title={seat.nick} className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none z-30" style={{ left: corner[a].l, top: corner[a].t }}>
            <Bubble m={bubbles[seat.uid]} className="-top-9" />
            <div className={cx('rounded-full p-[2px]', g.turn === a && g.phase !== 'over' ? 'bg-[#F5C542] shadow-[0_0_12px_#F5C542]' : 'bg-white/85')}><Avatar dna={seat.dna} size={24} className="rounded-full" /></div>
            {(a === ME || seat.bot) && <span className="absolute -bottom-2 mono text-[7px] bg-black/75 text-white px-1 rounded">{a === ME ? 'TÚ' : 'IA'}</span>}
          </div>)}
        </div>
        </FitBox>
        <div className="shrink-0 pt-2 pb-3">
          <div className="flex items-center gap-3 mb-2">
            <div className="rounded-full border-[3px] overflow-hidden shrink-0" style={{ borderColor: COLORS[g.turn] }}><Avatar dna={dnaOf(g.turn)} size={38} /></div>
            <div className="flex-1 min-w-0"><div className="mono text-[10px] text-ink2">{g.phase === 'over' ? 'FIN' : 'TURNO'}</div><div className="font-display font-black uppercase leading-none truncate">{g.phase === 'over' ? (g.winner === ME ? `¡Ganas ${fmt(bet * 3.6)}!` : `Gana ${nameOf(g.winner!)}`) : g.turn === ME ? (g.phase === 'choose' ? 'Elige ficha' : 'Tu turno') : nameOf(g.turn)}</div>
              <div className="font-serif text-[12px] text-ink2 truncate">{g.log[g.log.length - 1] || ''}</div></div>
            <motion.div key={String(g.die) + g.turn + (rolling ? 'r' : '')} animate={rolling ? { rotate: [0, 90, 180, 270, 360] } : { rotate: 0 }} transition={{ duration: 0.5 }} className="w-14 h-14 shrink-0 flex items-center justify-center drop-shadow-[0_4px_3px_rgba(0,0,0,.4)]">{(() => { const f = rolling ? 1 + Math.floor(Math.random() * 6) : g.die ? Math.min(6, g.die) : 5; return <img src={gart('pa_d' + f)} alt={rolling ? 'dado rodando' : `dado ${g.die}`} className="w-full h-full object-contain" draggable={false} />; })()}</motion.div>
          </div>
          {g.phase === 'over' ? <Btn className="w-full !min-h-[52px]" onClick={again}>Otra partida · {bet}</Btn>
            : <Btn className="w-full !min-h-[52px]" onClick={() => T.act({ k: 'roll' })} disabled={g.turn !== ME || g.phase !== 'roll' || rolling}>{g.turn === ME && g.phase === 'choose' ? 'Toca una ficha brillante' : g.turn === ME ? 'Tirar el dado' : `Turno de ${nameOf(g.turn)}`}</Btn>}
        </div>
      </>}
    </div>}
  </CasinoFrame>;
}
