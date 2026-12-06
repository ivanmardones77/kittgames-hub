import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useStore, casinoRound, casinoPayout, toast } from '../lib/store';
import { Avatar, Btn, Label, BotTag, cx } from '../components/ui';
import { CasinoFrame, BetPicker, FitBox } from './common';
import { shuffle, mulberry32, newSeed, fmt } from '../lib/rng';
import { DNA } from '../lib/avatar/dna';
import { useTable, botSeats, SeatInfo, Engine } from './table';
import { ChatBar, useBubbles, Bubble } from './TableChat';
import { InviteButton, newMesaId, parseMesa, canInvite } from './Invite';
import { Lock, Users } from 'lucide-react';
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

import { PATH, S, SAFE, HOME, COLORS, META_RC, absOf, legal, PARCHIS, Game, PAct, RC } from './parchis-engine';

export function Parchis({ back, p }: { back: () => void; p?: { mesa?: string } }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!;
  const init = p?.mesa ? parseMesa(p.mesa) : null;
  const [bet, setBet] = useState(100);
  const [tkey, setKey] = useState<string>(init && init.game === 'parchis' ? init.key : '1');
  const [inTable, setIn] = useState(false);
  const bots = useMemo(() => botSeats(6), []);
  const T = useTable<Game, PAct>('parchis', tkey, PARCHIS, { bots, seatCount: 4, enabled: inTable });
  const privada = tkey.includes('-');
  const g = T.state;
  const ME = T.mySeat;
  const bubbles = useBubbles(T.chat);
  const [pawns, setPawns] = useState<string[]>([]);
  useEffect(() => { tintPawns(COLORS).then(setPawns); }, []);
  useEffect(() => { if (!inTable) return; setPresence(`parchis:${tkey}`); return () => setPresence('casino'); }, [inTable]);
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
        {init && <div className="brut bg-card p-2 mb-3 mono text-[11px] flex items-center gap-1.5"><Lock size={13} />Te han invitado a una mesa privada. Elige tu apuesta y siéntate.</div>}
        <Btn className="w-full !min-h-[56px]" onClick={sit} disabled={w.coins < bet}>Sentarse · {bet}</Btn>
        {canInvite() && !init && <div className="brut hard-sm bg-card p-3 mt-4">
          <div className="flex items-center gap-2 font-display font-black uppercase"><Lock size={16} />Mesa privada con amigos</div>
          <p className="font-serif text-ink2 text-[14px] mb-2">Crea tu mesa e invita a tus amigos. Solo entra quien invites; los asientos libres los ocupan bots.</p>
          <Btn kind="ghost" className="w-full" disabled={w.coins < bet} onClick={() => { setKey(`1-${newMesaId()}`); setTimeout(sit, 0); }}><Users size={16} />Crear mesa e invitar · {bet}</Btn>
        </div>}
    </div>}
    {inTable && <div className="flex-1 min-h-0 flex flex-col w-full max-w-[560px] lg:max-w-[900px] mx-auto px-3 pt-2">
      <ChatBar chat={T.chat} say={T.say} online={T.online} humans={T.humans} bots={g ? g.seats.filter((x) => x.bot).length : undefined} extra={<InviteButton mesa={`parchis-${tkey}`} here={T.humans.map((h) => h.uid)} />} />
      {privada && <div className="mono text-[10px] text-ink2 -mt-1 mb-1">🔒 MESA PRIVADA</div>}
      {!g && <div className="brut bg-card p-6 text-center font-serif text-ink2">Preparando la mesa…</div>}
      {g && <>
        <FitBox w={400} h={400} max={2.4}>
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
