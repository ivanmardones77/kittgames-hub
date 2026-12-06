import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Lock } from 'lucide-react';
import { useStore, casinoRound, toast, setPresence } from '../lib/store';
import { Avatar, Btn, BotTag, cx } from '../components/ui';
import { CasinoFrame, FitBox } from './common';
import { newSeed, fmt } from '../lib/rng';
import { g } from '../lib/gart';
import { useTable, botSeats, tableServer, tableInfo } from './table';
import { holdemEngine, HState, HAct, Card, RANKS, SUITS, toCall, betSize, best7 } from './holdem';
import { ChatBar, useBubbles, Bubble } from './TableChat';
import { InviteButton, newMesaId, parseMesa, canInvite } from './Invite';

const TABLES = [
  { n: 1, name: 'Mesa Bronce', stake: 20, color: '#B87333' },
  { n: 2, name: 'Mesa Plata', stake: 100, color: '#9CA3AF' },
  { n: 3, name: 'Mesa Oro', stake: 400, color: '#F5C542' },
];

export function PlayingCard({ c, w = 44, back, dim, glow }: { c?: Card; w?: number; back?: boolean; dim?: boolean; glow?: boolean }) {
  const red = c && (c.s === 1 || c.s === 2);
  return <div className={cx('relative rounded-md overflow-hidden shadow-[0_3px_6px_rgba(0,0,0,.45)] border border-black/30 shrink-0', dim && 'opacity-40', glow && 'ring-2 ring-[#F5C542]')} style={{ width: w, height: w * 1.4, background: back ? '#3B1D5E' : 'linear-gradient(160deg,#fff,#EEE8DC)' }}>
    {back ? <img src={g('po_dorso')} alt="" className="w-full h-full object-cover" draggable={false} /> : c && <>
      <span className={cx('absolute top-0.5 left-1 font-display font-black leading-none', red ? 'text-[#D32F2F]' : 'text-[#131210]')} style={{ fontSize: w * 0.34 }}>{RANKS[c.r]}</span>
      <span className={cx('absolute inset-0 flex items-end justify-end pr-1 pb-0.5 leading-none', red ? 'text-[#D32F2F]' : 'text-[#131210]')} style={{ fontSize: w * 0.5 }}>{SUITS[c.s]}</span>
    </>}
  </div>;
}

function Chips({ n }: { n: number }) {
  if (!n) return null;
  return <div className="flex items-center gap-1 bg-black/55 text-white rounded-full pl-0.5 pr-2 py-0.5 mono text-[11px] shadow"><img src={g('po_fichas')} alt="" className="w-5 h-5 object-contain" />{fmt(n)}</div>;
}

export function Poker({ back, p }: { back: () => void; p?: { mesa?: string } }) {
  const init = p?.mesa ? parseMesa(p.mesa) : null;
  const [table, setTable] = useState<number | null>(init && init.game === 'poker' ? init.n : null);
  const [tkey, setKey] = useState<string>(init && init.game === 'poker' ? init.key : '');
  const [priv, setPriv] = useState(1);
  const online = useStore((s) => s.online);
  const w = useStore((s) => s.wallet)!;
  // con servidor online, cuántos jugadores reales hay en cada mesa
  const [srv, setSrv] = useState<Record<number, number | null>>({});
  useEffect(() => {
    if (table || !tableServer()) return;
    let alive = true;
    const poll = () => Promise.all(TABLES.map((t) => tableInfo(`poker-${t.n}`))).then((r) => { if (alive) setSrv(Object.fromEntries(r.map((v, i) => [TABLES[i].n, v]))); });
    poll(); const k = setInterval(poll, 8000);
    return () => { alive = false; clearInterval(k); };
  }, [table]);
  if (table) return <PokerTable t={TABLES[table - 1]} tkey={tkey || String(table)} back={() => (init ? back() : setTable(null))} />;
  return <CasinoFrame id="poker" back={back}>
    <div className="max-w-[520px] mx-auto p-3">
      <div className="relative rounded-2xl overflow-hidden brut hard mb-4 p-4" style={{ backgroundImage: `url(${g('po_tapete')})`, backgroundSize: 'cover' }}>
        <div className="font-display font-black uppercase text-white text-[26px] leading-none drop-shadow">Texas Hold'em</div>
        <p className="font-serif text-white/85 text-[14px] mt-1 max-w-[70%]">Mesas de 4 con jugadores reales conectados. Los asientos libres los ocupan bots marcados «IA».</p>
        <img src={g('po_fichas')} alt="" className="absolute right-2 bottom-1 w-24" />
      </div>
      <div className="flex flex-col gap-3">{TABLES.map((t) => {
        const here = srv[t.n] ?? online.filter((p) => p.screen === `poker:${t.n}`).length;
        const buy = 40 * t.stake;
        return <button key={t.n} onClick={() => { if (w.coins < buy) { toast(`Necesitas ${fmt(buy)} monedas para sentarte`, 'warn'); return; } setKey(''); setTable(t.n); }} className="brut bg-card p-3 flex items-center gap-3 text-left lift">
          <div className="w-14 h-14 rounded-full flex items-center justify-center shadow-inner" style={{ background: `radial-gradient(circle at 35% 30%, #fff8, ${t.color})` }}><img src={g('po_fichas')} alt="" className="w-10" /></div>
          <div className="flex-1"><div className="font-display font-black uppercase">{t.name}</div><div className="mono text-[11px] text-ink2">Ciegas {t.stake / 2}/{t.stake} · entrada {fmt(buy)}</div></div>
          <div className="mono text-[11px] flex items-center gap-1 brut bg-bg2 px-2 py-1"><Users size={13} />{here}/4</div>
        </button>;
      })}</div>
      {canInvite() && <div className="brut hard-sm bg-card p-3 mt-4">
        <div className="flex items-center gap-2 font-display font-black uppercase"><Lock size={16} />Mesa privada con amigos</div>
        <p className="font-serif text-ink2 text-[14px] mb-2">Crea tu mesa e invita a tus amigos. Solo entra quien invites; los asientos libres los ocupan bots.</p>
        <div className="flex gap-1.5 mb-2">{TABLES.map((t) => <button key={t.n} onClick={() => setPriv(t.n)} className={cx('brut px-2.5 h-9 mono text-[11px]', priv === t.n ? 'bg-accent text-accentInk' : 'bg-bg2')}>{t.name.replace('Mesa ', '')} {t.stake / 2}/{t.stake}</button>)}</div>
        <Btn className="w-full" onClick={() => { const buy = 40 * TABLES[priv - 1].stake; if (w.coins < buy) { toast(`Necesitas ${fmt(buy)} monedas para sentarte`, 'warn'); return; } setKey(`${priv}-${newMesaId()}`); setTable(priv); }}><Users size={16} />Crear mesa e invitar</Btn>
      </div>}
    </div>
  </CasinoFrame>;
}

const POS = [{ x: 50, y: 86 }, { x: 9, y: 50 }, { x: 50, y: 12 }, { x: 91, y: 50 }]; // abajo (tú), izquierda, arriba, derecha
const POS_H = [{ x: 50, y: 82 }, { x: 8, y: 50 }, { x: 50, y: 14 }, { x: 92, y: 50 }]; // mesa en horizontal
// Mesa en horizontal cuando así se ve más grande (pantallas apaisadas, ordenador); en vertical en el móvil.
function useHorizontal() {
  const calc = () => {
    const H = window.innerHeight - 56 - 52 - 112; // cabecera, barra de chat y botones
    const kv = Math.min((Math.min(window.innerWidth, 560) - 24) / 440, H / 680);
    const kh = Math.min((Math.min(window.innerWidth, 980) - 24) / 680, H / 440);
    return kh > kv * 1.08;
  };
  const [h, setH] = useState(calc);
  useEffect(() => { const f = () => setH(calc()); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return h;
}

function PokerTable({ t, tkey, back }: { t: typeof TABLES[number]; tkey: string; back: () => void }) {
  const me = useStore((s) => s.me)!;
  const eng = useMemo(() => holdemEngine(t.stake), [t.stake]);
  const bots = useMemo(() => botSeats(6), []);
  const T = useTable<HState, HAct>('poker', tkey, eng, { bots, seatCount: 4, enabled: true });
  const privada = tkey.includes('-');
  const s = T.state;
  const bubbles = useBubbles(T.chat);
  useEffect(() => { setPresence(`poker:${tkey}`); return () => setPresence('casino'); }, []);
  // arranque: el anfitrión reparte; un invitado espera el estado y, si no llega, lo pide
  useEffect(() => {
    if (s) return;
    if (T.isHost) { const k = setTimeout(() => !T.state && T.start(newSeed()), T.online ? 1500 : 200); return () => clearTimeout(k); }
    const k = setTimeout(() => T.start(newSeed()), 3000); return () => clearTimeout(k);
  }, [T.isHost, !!s, T.online]);
  // cobra o paga el resultado de cada mano una sola vez
  const settled = useRef(0);
  useEffect(() => {
    if (!s || s.phase !== 'show' || !s.result || settled.current === s.hand || T.mySeat < 0) return;
    settled.current = s.hand; const i = T.mySeat; const put = s.put[i]; const win = put + (s.result.deltas[T.myUid] || 0);
    if (put > 0 || win > 0) casinoRound('poker', put, win);
    if (win > put) toast(`¡Ganas ${fmt(win - put)}!`, 'reward');
  }, [s?.phase, s?.hand]);
  // los bots comentan alguna mano
  useEffect(() => {
    if (!s || !T.isHost || s.phase !== 'show' || !s.result) return;
    const w0 = s.result.winners[0]; const seat = w0 && s.seats[w0.seat];
    if (seat?.bot && Math.random() < 0.5) setTimeout(() => T.botSay(seat, 'frase', ['¡Qué mano!', 'GG', 'Te pillé', '¡Uff!'][Math.floor(Math.random() * 4)]), 600);
  }, [s?.hand, s?.phase]);

  const horiz = useHorizontal();
  const TW = horiz ? 680 : 440, TH = horiz ? 440 : 680;
  const my = T.mySeat >= 0 ? T.mySeat : 0;
  const view = (seat: number) => (seat - my + 4) % 4;
  const myTurn = !!s && s.phase === 'play' && s.toAct === T.mySeat;
  const need = s && T.mySeat >= 0 ? toCall(s, T.mySeat) : 0;
  const pot = s ? s.put.reduce((a, b) => a + b, 0) : 0;
  const winners = new Set(s?.phase === 'show' ? s.result?.winners.map((w) => w.seat) : []);
  const myBest = s && T.mySeat >= 0 && s.board.length >= 3 ? best7([...s.hole[T.mySeat], ...s.board]).name : '';
  // reloj del turno
  const [tick, setTick] = useState(0); const turnStart = useRef(Date.now());
  useEffect(() => { turnStart.current = Date.now(); }, [s?.toAct, s?.street, s?.hand]);
  useEffect(() => { const k = setInterval(() => setTick((x) => x + 1), 250); return () => clearInterval(k); }, []);
  const left = Math.max(0, 1 - (Date.now() - turnStart.current) / 20000);

  return <CasinoFrame id="poker" back={back} fit>
    <div className={cx('flex-1 min-h-0 flex flex-col w-full mx-auto px-3 pt-2', horiz ? 'max-w-[980px]' : 'max-w-[560px]')}>
      <ChatBar chat={T.chat} say={T.say} online={T.online} humans={T.humans} bots={T.state ? (T.state as any).seats?.filter((x: any) => x.bot).length : undefined} extra={<InviteButton mesa={`poker-${tkey}`} here={T.humans.map((h) => h.uid)} />} />
      <FitBox w={TW} h={TH}><div className="relative w-full h-full">
        {horiz
          ? <img src={g('po_mesa')} alt="" className="absolute object-contain" style={{ width: 440, height: 680, left: 120, top: -120, transform: 'rotate(90deg)' }} draggable={false} />
          : <img src={g('po_mesa')} alt="" className="absolute inset-0 w-full h-full object-contain" draggable={false} />}
        <div className={cx('absolute -translate-x-1/2 mono text-[10px] text-white/70 tracking-widest', horiz ? 'left-[24%] top-[12%] -rotate-12' : 'left-1/2 top-[4%]')}>{privada ? '🔒 PRIVADA' : t.name.toUpperCase()} · {t.stake / 2}/{t.stake}</div>
        {/* mesa central */}
        <div className={cx('absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2', horiz ? 'top-[48%]' : 'top-1/2')}>
          <div className="flex gap-1">{[0, 1, 2, 3, 4].map((k) => s?.board[k] ? <motion.div key={k + '-' + s.hand} initial={{ rotateY: 90, y: -10 }} animate={{ rotateY: 0, y: 0 }}><PlayingCard c={s.board[k]} w={40} /></motion.div> : <div key={k} className="rounded-md border border-white/20 bg-black/15" style={{ width: 40, height: 56 }} />)}</div>
          <div className="flex items-center gap-1 bg-black/45 rounded-full px-3 py-1 text-white"><img src={g('po_fichas')} alt="" className="w-6" /><span className="mono text-[12px]">BOTE {fmt(pot)}</span></div>
          {s?.phase === 'show' && s.result && <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-[#131210]/85 text-[#F5C542] rounded-xl px-3 py-1.5 text-center max-w-[220px]">
            {s.result.winners.map((w) => <div key={w.seat} className="font-display font-black text-[13px] leading-tight">{s.seats[w.seat].uid === T.myUid ? 'Ganas' : s.seats[w.seat].nick + ' gana'} {fmt(w.amount)}{w.hand ? <span className="block font-serif font-normal text-white/80 text-[12px]">{w.hand}</span> : null}</div>)}
          </motion.div>}
        </div>
        {/* asientos */}
        {s && s.seats.map((seat, i) => {
          const p = (horiz ? POS_H : POS)[view(i)]; const isMe = i === T.mySeat; const turn = s.phase === 'play' && s.toAct === i;
          const reveal = s.phase === 'show' && !s.folded[i] && s.result && s.result.winners.length && s.seats.filter((_, k) => !s.folded[k]).length > 1;
          // en la mesa horizontal, los de arriba y abajo llevan las cartas al lado (si no, tapan el centro)
          const row = horiz && (view(i) === 0 || view(i) === 2);
          return <div key={i} className={cx('absolute -translate-x-1/2 -translate-y-1/2 flex items-center', row ? 'flex-row gap-2' : 'flex-col')} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
            <Bubble m={bubbles[seat.uid]} className="-top-10" />
            <div className="flex flex-col items-center">
              <div className={cx('relative rounded-full p-0.5', turn ? 'bg-[#F5C542] shadow-[0_0_18px_#F5C542]' : winners.has(i) ? 'bg-[#A3E635]' : 'bg-white/70', s.folded[i] && 'opacity-40')}>
                <Avatar dna={seat.dna} size={isMe ? 58 : 50} className="rounded-full" />
                {s.dealer === i && <img src={g('po_dealer')} alt="Repartidor" className="absolute -right-2 -bottom-1 w-6 h-6" />}
              </div>
              {turn && <div className="w-14 h-1.5 bg-black/40 rounded-full mt-0.5 overflow-hidden"><div className="h-full bg-[#F5C542]" style={{ width: `${(s.seats[i].bot ? 1 : left) * 100}%` }} /></div>}
              <div className="mt-0.5 bg-black/60 text-white rounded-md px-1.5 py-0.5 text-center leading-tight min-w-[64px]">
                <div className="mono text-[10px] truncate max-w-[86px]">{isMe ? 'Tú' : seat.nick}{seat.bot && <BotTag />}</div>
                <div className="font-display font-black text-[12px] text-[#F5C542]">{fmt(s.stacks[i])}</div>
              </div>
              {s.last[i] && s.phase !== 'show' && <div className="mono text-[9px] mt-0.5 bg-white text-[#131210] rounded px-1">{s.last[i]}</div>}
            </div>
            <div className={cx('flex gap-0.5', !row && 'mt-1')}>{!s.folded[i] && s.hole[i].map((c, k) => isMe || reveal ? <PlayingCard key={k} c={c} w={isMe ? 40 : 30} glow={winners.has(i)} /> : <PlayingCard key={k} back w={isMe ? 40 : 24} />)}</div>
            {s.bets[i] > 0 && <div className="absolute" style={row ? (view(i) === 0 ? { top: -22, left: '50%' } : { bottom: -22, left: '50%' }) : (view(i) === 0 ? { top: -26 } : view(i) === 2 ? { bottom: -24 } : view(i) === 1 ? { left: 70, top: 14 } : { right: 70, top: 14 })}><Chips n={s.bets[i]} /></div>}
          </div>;
        })}
        {!s && <div className="absolute inset-0 flex items-center justify-center text-white mono text-[12px]">SENTÁNDOTE EN LA MESA…</div>}
      </div></FitBox>
      {/* acciones: siempre visibles abajo */}
      <div className={cx('shrink-0 pt-2 pb-3 w-full mx-auto', horiz && 'max-w-[560px]')}>
        {myBest && <div className="mono text-[11px] text-ink2 mb-1 truncate">TU JUGADA: {myBest.toUpperCase()}</div>}
        {myTurn && s ? <div className="grid grid-cols-3 gap-2">
          <Btn kind="ghost" onClick={() => T.act({ k: 'fold' })}>Retirarse</Btn>
          <Btn kind="ghost" onClick={() => T.act({ k: need ? 'call' : 'check' })}>{need ? `Igualar ${fmt(need)}` : 'Pasar'}</Btn>
          <Btn onClick={() => T.act({ k: 'raise' })} disabled={s.raises >= 4}>{need ? `Subir +${fmt(betSize(s))}` : `Apostar ${fmt(betSize(s))}`}</Btn>
        </div> : <div className="brut bg-card px-3 h-[46px] flex items-center font-serif text-[14px] text-ink2 truncate">{!s ? 'Preparando la mesa…' : s.phase === 'show' ? 'Fin de la mano. Enseguida se reparte otra.' : T.mySeat < 0 ? 'Mesa completa: miras la partida hasta que quede un sitio.' : s.folded[T.mySeat] ? 'Te has retirado de esta mano.' : `Turno de ${s.toAct !== null ? s.seats[s.toAct].nick : '…'}`}</div>}
        <p className="mono text-[9px] text-ink2 mt-1.5 truncate">LÍMITE FIJO {t.stake}/{t.stake * 2} · MÁX. 4 APUESTAS POR RONDA · 20 S POR TURNO</p>
      </div>
    </div>
  </CasinoFrame>;
}
