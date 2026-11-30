import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { DNA } from '../lib/avatar/dna';
import { avatarSVG, carSVG, Pose, stickerSVG } from '../lib/avatar/render';
import { ITEM, RARITY_COLOR, RARITY_LABEL } from '../lib/avatar/catalog';
import { fmt } from '../lib/rng';
import { avatarImage, carImage } from '../lib/avatar/raster';
import COIN from '../assets/art/i_coin.webp';
import GEM from '../assets/art/i_gem.webp';

export const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(' ');

function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): T | null {
  const [v, setV] = useState<T | null>(null);
  useEffect(() => { let on = true; fn().then((r) => on && setV(r)).catch(() => {}); return () => { on = false; }; }, deps);
  return v;
}

export function Avatar({ dna, size = 48, crop = 'portrait', pose, frame = true, className = '' }: { dna: DNA; size?: number; crop?: 'portrait' | 'full' | 'bust'; pose?: Pose; frame?: boolean; className?: string }) {
  const key = JSON.stringify(dna);
  const runPose = crop === 'full' && (pose === 'run1' || pose === 'run2' || pose === 'jump');
  const url = useAsync(() => avatarImage(dna, crop, frame && crop !== 'full', crop === 'full' ? Math.max(160, Math.min(512, size * 2)) : Math.max(96, Math.min(320, size * 2)), runPose ? 'run' : 'front'), [key, crop, frame, size > 80, runPose]);
  const html = useMemo(() => (url ? '' : avatarSVG(dna, { crop, pose, frame })), [key, crop, pose, frame, !!url]);
  const h = crop === 'full' ? size * 1.5 : size;
  const tilt = runPose ? (pose === 'jump' ? 'rotate(-8deg)' : undefined) : pose === 'jump' ? 'scaleY(1.04)' : pose === 'win' ? 'scale(1.04)' : undefined;
  if (url) return <div className={cx('shrink-0 overflow-hidden', className)} style={{ width: size, height: h }}><img src={url} alt="" draggable={false} className="w-full h-full object-contain select-none" style={{ transform: tilt, transformOrigin: '50% 100%' }} /></div>;
  return <div className={cx('shrink-0 overflow-hidden [&>svg]:w-full [&>svg]:h-full opacity-80', className)} style={{ width: size, height: h }} dangerouslySetInnerHTML={{ __html: html }} />;
}
export function Car({ dna, level = 1, size = 40, className = '' }: { dna: DNA; level?: number; size?: number; className?: string }) {
  const url = useAsync(() => carImage(dna, level), [JSON.stringify(dna.car), level]);
  const html = useMemo(() => (url ? '' : carSVG(dna, level)), [JSON.stringify(dna.car), level, !!url]);
  if (url) return <img src={url} alt="" draggable={false} className={cx('shrink-0 object-contain', className)} style={{ width: size, height: size * 1.53 }} />;
  return <div className={cx('shrink-0 [&>svg]:w-full [&>svg]:h-full', className)} style={{ width: size, height: (size * 110) / 60 }} dangerouslySetInnerHTML={{ __html: html }} />;
}
export function Sticker({ id, size = 56 }: { id: string; size?: number }) {
  const it = ITEM[id]; const idx = Number(id.split('_')[1]) || 0;
  const html = useMemo(() => stickerSVG(it?.name || '?', idx), [id]);
  if (it?.img) return <img src={it.img} alt={it.name} style={{ width: size, height: size }} className="object-contain drop-shadow-[0_3px_3px_rgba(0,0,0,.35)]" draggable={false} />;
  return <div style={{ width: size, height: size }} className="[&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function CoinIcon({ size = 16 }: { size?: number }) { return <img src={COIN} alt="" width={size} height={size} className="icon3d" />; }
export function GemIcon({ size = 16 }: { size?: number }) { return <img src={GEM} alt="" width={size} height={size} className="icon3d" />; }
export function Price({ coins, gems, size = 14 }: { coins?: number; gems?: number; size?: number }) {
  return <span className="inline-flex items-center gap-1 mono" style={{ fontSize: size - 2 }}>
    {coins !== undefined && <><CoinIcon size={size} />{fmt(coins)}</>}
    {gems !== undefined && <><GemIcon size={size} />{fmt(gems)}</>}
  </span>;
}

export function Btn({ children, onClick, kind = 'primary', className = '', disabled, type = 'button', title }: { children: React.ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost' | 'plain'; className?: string; disabled?: boolean; type?: 'button' | 'submit'; title?: string }) {
  return <button type={type} title={title} disabled={disabled} onClick={onClick} className={cx('btn lift', kind === 'primary' && 'btn-primary', kind === 'ghost' && 'btn-ghost', kind === 'plain' && 'border-transparent', className)}>{children}</button>;
}

export function Label({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={cx('mono text-[11px] text-ink2', className)}>{children}</div>;
}
export function H({ children, n, right, className = '' }: { children: React.ReactNode; n?: string; right?: React.ReactNode; className?: string }) {
  return <div className={cx('flex items-end justify-between gap-3 mb-3', className)}>
    <h2 className="font-display font-black text-[22px] leading-none uppercase flex items-baseline gap-2">{n && <span className="mono text-[11px] text-accent">{n}</span>}{children}</h2>
    {right}
  </div>;
}
export function Card({ children, className = '', onClick, style }: { children: React.ReactNode; className?: string; onClick?: () => void; style?: React.CSSProperties }) {
  const C: any = onClick ? 'button' : 'div';
  return <C onClick={onClick} style={style} className={cx('brut bg-card hard text-left w-full', onClick && 'lift', className)}>{children}</C>;
}
export function Pill({ children, color, ink = '#131210', className = '' }: { children: React.ReactNode; color: string; ink?: string; className?: string }) {
  return <span className={cx('mono text-[10px] px-1.5 py-0.5 border-2 border-[#131210] inline-flex items-center gap-1', className)} style={{ background: color, color: ink }}>{children}</span>;
}
export function RarityPill({ id }: { id: string }) {
  const r = ITEM[id]?.rarity || 'base'; const dark = r === 'rara' || r === 'legendaria';
  return <Pill color={RARITY_COLOR[r]} ink={dark ? '#FFF6EC' : '#131210'}>{RARITY_LABEL[r]}</Pill>;
}

export function Tabs<T extends string>({ value, onChange, items, className = '' }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; badge?: number }[]; className?: string }) {
  return <div className={cx('flex gap-2 overflow-x-auto no-scrollbar pb-1', className)} role="tablist">
    {items.map((it) => (
      <button key={it.id} role="tab" aria-selected={value === it.id} onClick={() => onChange(it.id)}
        className={cx('mono text-[12px] px-3 py-2 border-2 border-line whitespace-nowrap relative min-h-[40px]', value === it.id ? 'bg-accent text-accentInk hard-sm' : 'bg-card text-ink')}>
        {it.label}{!!it.badge && <span className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-mostaza text-[#131210] text-[10px]">{it.badge}</span>}
      </button>
    ))}
  </div>;
}

export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode; wide?: boolean }) {
  return <AnimatePresence>
    {open && <motion.div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <motion.div role="dialog" aria-modal="true" aria-label={title} initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} className={cx('relative bg-bg brut hard w-full max-h-[88dvh] pb-[env(safe-area-inset-bottom)] overflow-y-auto grain', wide ? 'max-w-[560px]' : 'max-w-[460px]')}>
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-bg border-b-2 border-line">
          <div className="font-display font-black uppercase text-lg">{title}</div>
          <button aria-label="Cerrar" onClick={onClose} className="w-10 h-10 brut flex items-center justify-center bg-card"><X size={18} /></button>
        </div>
        <div className="p-4">{children}</div>
      </motion.div>
    </motion.div>}
  </AnimatePresence>;
}

export function Bar({ value, max, color = 'rgb(var(--accent))', className = '' }: { value: number; max: number; color?: string; className?: string }) {
  return <div className={cx('h-3 brut bg-bg2 overflow-hidden', className)}><div className="h-full" style={{ width: `${Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))}%`, background: color }} /></div>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="brut border-dashed p-6 text-center text-ink2 font-serif">{children}</div>;
}
export function BotTag() { return <span className="mono text-[9px] px-1 border border-ink2 text-ink2 ml-1 align-middle">IA</span>; }
