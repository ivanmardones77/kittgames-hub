import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '../lib/store';
import { Avatar, CoinIcon, cx } from '../components/ui';
import { fmt } from '../lib/rng';
import { GAME } from '../lib/games';

// Marco de los juegos de casino: ocupa la pantalla visible (no se sale por abajo en el navegador del móvil).
// Con «fit» el contenido no hace scroll: es una columna que se reparte el alto (ver FitBox).
export function CasinoFrame({ id, back, children, mood, fit }: { id: string; back: () => void; children: React.ReactNode; mood?: 'win' | 'idle'; fit?: boolean }) {
  const w = useStore((s) => s.wallet)!; const me = useStore((s) => s.me)!; const g = GAME[id];
  return <div className="fixed inset-0 z-50 bg-bg flex flex-col grain">
    <div className="h-14 flex items-center gap-2 px-2 border-b-2 border-line shrink-0" style={{ background: g.color, color: g.ink }}>
      <button onClick={back} className="w-10 h-10 flex items-center justify-center" aria-label="Volver"><ArrowLeft /></button>
      <div className="flex-1 min-w-0"><div className="font-display font-black uppercase leading-none truncate">{g.name}</div><div className="mono text-[9px] opacity-80">{g.serial} · MONEDAS DEL JUEGO</div></div>
      <div className="flex items-center gap-1 brut bg-[#131210] text-[#EDE7D8] px-2 h-9 mono text-[12px]"><CoinIcon />{fmt(w.coins)}</div>
      <Avatar dna={me.dna} size={36} className="brut" />
    </div>
    <div className={fit ? 'flex-1 min-h-0 flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]' : 'flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]'}>{children}</div>
  </div>;
}

// Escala un contenido diseñado a un tamaño fijo (w x h) para que quepa entero en el hueco disponible,
// sin deformarlo y sin hacer scroll. Ocupa todo el espacio libre de una columna flex.
export function FitBox({ w, h, max = 1.35, children, className }: { w: number; h: number; max?: number; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null); const [k, setK] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const fit = () => { const r = el.getBoundingClientRect(); setK(Math.max(0.2, Math.min(max, r.width / w, r.height / h))); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, [w, h, max]);
  return <div ref={ref} className={cx('flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden', className)}>
    <div className="relative shrink-0" style={{ width: w * k, height: h * k }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${k})`, visibility: k ? 'visible' : 'hidden' }}>{children}</div>
    </div>
  </div>;
}

export function BetPicker({ value, options, onChange, disabled }: { value: number; options: number[]; onChange: (n: number) => void; disabled?: boolean }) {
  return <div className="flex gap-1.5" role="radiogroup" aria-label="Apuesta">{options.map((o) => <button key={o} role="radio" aria-checked={value === o} disabled={disabled} onClick={() => onChange(o)} className={cx('brut mono text-[12px] px-2.5 h-10 flex items-center gap-1', value === o ? 'bg-accent text-accentInk' : 'bg-card')}><CoinIcon size={13} />{o}</button>)}</div>;
}
