// Apuestas en los retos: selector de cantidad (al retar) y botón «Jugar» que pide aceptar la apuesta (al contestar).
import React, { useState } from 'react';
import { Coins, Swords } from 'lucide-react';
import { useStore, BETS, acceptBet, ChalView } from '../lib/store';
import { Challenge } from '../lib/model';
import { Btn, Sheet, Price, cx } from '../components/ui';
import { GAME } from '../lib/games';
import { fmt } from '../lib/rng';

export function BetChips({ value, onChange, className = '' }: { value: number; onChange: (n: number) => void; className?: string }) {
  const coins = useStore((s) => s.wallet?.coins || 0);
  return <div className={className}>
    <div className="mono text-[10px] text-ink2 mb-1 flex items-center gap-1"><Coins size={12} />APUESTA (QUIEN GANA SE LO LLEVA TODO)</div>
    <div className="flex gap-1.5">{[0, ...BETS].map((b) => <button key={b} disabled={b > coins} onClick={() => onChange(b)} className={cx('brut h-9 px-3 mono text-[12px] disabled:opacity-35', value === b ? 'bg-accent text-accentInk' : 'bg-card')}>{b ? fmt(b) : 'Sin apuesta'}</button>)}</div>
  </div>;
}

export const BetTag = ({ c }: { c: Challenge }) => (c.bet ? <span className="ml-1.5 mono text-[9px] px-1 bg-mostaza text-[#131210] border border-[#131210] align-middle">💰 {fmt(c.bet)}</span> : null);

// «Jugar» un reto recibido: si lleva apuesta, primero se acepta (se iguala)
export function PlayChalButton({ v, go }: { v: ChalView; go: (n: any) => void }) {
  const paid = useStore((s) => !!s.wallet?.betPaid?.includes(v.c.id));
  const [ask, setAsk] = useState(false);
  const play = () => go({ s: 'play', p: { game: v.c.game, seed: v.c.seed, ctx: { type: 'chal-answer', chal: v.c } } });
  return <>
    <Btn onClick={() => (v.c.bet && !paid ? setAsk(true) : play())}>{v.c.bet && !paid ? <><Coins size={14} />Aceptar</> : 'Jugar'}</Btn>
    <Sheet open={ask} onClose={() => setAsk(false)} title="Reto con apuesta">
      <p className="font-serif text-ink2 mb-3">{v.rival?.nick || 'Tu rival'} ha apostado <Price coins={v.c.bet} /> en {GAME[v.c.game]?.name}. Si la igualas y superas sus {fmt(v.c.s)} puntos, te llevas <Price coins={(v.c.bet || 0) * 2} /> (más el premio normal del reto). En empate, cada uno recupera la suya.</p>
      <div className="flex gap-2">
        <Btn className="flex-1" onClick={() => { if (acceptBet(v.c)) { setAsk(false); play(); } }}><Swords size={16} />Igualar {fmt(v.c.bet || 0)} y jugar</Btn>
        <Btn kind="ghost" onClick={() => setAsk(false)}>Ahora no</Btn>
      </div>
    </Sheet>
  </>;
}
