import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '../lib/store';
import { Avatar, CoinIcon, cx } from '../components/ui';
import { fmt } from '../lib/rng';
import { GAME } from '../lib/games';

export function CasinoFrame({ id, back, children, mood }: { id: string; back: () => void; children: React.ReactNode; mood?: 'win' | 'idle' }) {
  const w = useStore((s) => s.wallet)!; const me = useStore((s) => s.me)!; const g = GAME[id];
  return <div className="fixed inset-0 z-50 bg-bg flex flex-col grain">
    <div className="h-14 flex items-center gap-2 px-2 border-b-2 border-line shrink-0" style={{ background: g.color, color: g.ink }}>
      <button onClick={back} className="w-10 h-10 flex items-center justify-center" aria-label="Volver"><ArrowLeft /></button>
      <div className="flex-1 min-w-0"><div className="font-display font-black uppercase leading-none truncate">{g.name}</div><div className="mono text-[9px] opacity-80">{g.serial} · MONEDAS DEL JUEGO</div></div>
      <div className="flex items-center gap-1 brut bg-[#131210] text-[#EDE7D8] px-2 h-9 mono text-[12px]"><CoinIcon />{fmt(w.coins)}</div>
      <Avatar dna={me.dna} size={36} className="brut" />
    </div>
    <div className="flex-1 overflow-y-auto">{children}</div>
  </div>;
}

export function BetPicker({ value, options, onChange, disabled }: { value: number; options: number[]; onChange: (n: number) => void; disabled?: boolean }) {
  return <div className="flex gap-1.5" role="radiogroup" aria-label="Apuesta">{options.map((o) => <button key={o} role="radio" aria-checked={value === o} disabled={disabled} onClick={() => onChange(o)} className={cx('brut mono text-[12px] px-2.5 h-10 flex items-center gap-1', value === o ? 'bg-accent text-accentInk' : 'bg-card')}><CoinIcon size={13} />{o}</button>)}</div>;
}
