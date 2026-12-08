import React from 'react';
import { DNA } from '../lib/avatar/dna';
import { Avatar, Car, cx } from './ui';
import C1 from '../assets/art/c_kitt-run.webp';
import C2 from '../assets/art/c_turbo-kitt.webp';
import C3 from '../assets/art/c_torre-kitt.webp';
import C4 from '../assets/art/c_pixel-salto.webp';
import C5 from '../assets/art/c_bloques-kitt.webp';
import C6 from '../assets/art/c_bingo.webp';
import C7 from '../assets/art/c_slots.webp';
import C8 from '../assets/art/c_parchis.webp';
import C9 from '../assets/art/c_poker.webp';
import C10 from '../assets/art/c_orbita-kitt.webp';
import C11 from '../assets/art/c_kitt-surf.webp';
import C12 from '../assets/art/c_kitt-beat.webp';
import C13 from '../assets/art/c_mini-golf-kitt.webp';
import C14 from '../assets/art/c_serpiente-kitt.webp';
import C15 from '../assets/art/c_kitt-gancho.webp';
import C16 from '../assets/art/c_dardos-kitt.webp';

const MCI = import.meta.glob('../assets/mc/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const MC_COVER: Record<string, string> = {};
for (const k in MCI) MC_COVER['mc-' + k.split('/').pop()!.replace('.webp', '')] = MCI[k];
const FGI = import.meta.glob('../assets/forge/*.{webp,png,jpg}', { eager: true, import: 'default' }) as Record<string, string>; /*forge*/
const FG_COVER: Record<string, string> = {};
for (const k in FGI) FG_COVER[k.split('/').pop()!.replace(/\.(webp|png|jpg)$/, '')] = FGI[k];
export const COVER_IMG: Record<string, string> = { ...MC_COVER, ...FG_COVER, 'kitt-run': C1, 'turbo-kitt': C2, 'torre-kitt': C3, 'pixel-salto': C4, 'bloques-kitt': C5, bingo: C6, slots: C7, parchis: C8, poker: C9 };
Object.assign(COVER_IMG, { 'orbita-kitt': C10, 'kitt-surf': C11, 'kitt-beat': C12, 'mini-golf-kitt': C13, 'serpiente-kitt': C14, 'kitt-gancho': C15, 'dardos-kitt': C16 });

// Portada de Magnific + tu avatar (o tu coche) encima: cada cartucho es personal.
export function Cover({ id, dna, level = 1, className = '', px = 120 }: { id: string; dna: DNA; level?: number; className?: string; px?: number }) {
  const s = px;
  let over: React.ReactNode = null;
  if (id.startsWith('mc-') || id.startsWith('fg-')) return <div className={cx('relative overflow-hidden aspect-square', className)}><img src={COVER_IMG[id]} alt="" className="absolute inset-0 w-full h-full object-cover" draggable={false} /></div>;
  switch (id) {
    case 'kitt-run': over = <div className="absolute" style={{ left: '4%', bottom: '2%' }}><Avatar dna={dna} crop="full" pose="run1" size={s * 0.36} frame={false} /></div>; break;
    case 'turbo-kitt': over = <div className="absolute left-1/2 -translate-x-1/2" style={{ bottom: '4%' }}><Car dna={dna} level={level} size={s * 0.24} /></div>; break;
    case 'torre-kitt': over = <div className="absolute left-1/2 -translate-x-1/2" style={{ top: '2%' }}><Avatar dna={dna} crop="full" pose="win" size={s * 0.28} frame={false} /></div>; break;
    case 'pixel-salto': over = <div className="absolute left-1/2 -translate-x-1/2" style={{ top: '30%' }}><Avatar dna={dna} crop="full" pose="jump" size={s * 0.26} frame={false} /></div>; break;
    case 'orbita-kitt': over = <div className="absolute rounded-full overflow-hidden border-[3px] border-white shadow-lg" style={{ left: '6%', bottom: '6%', boxShadow: '0 0 0 3px #131210, 0 6px 14px rgba(0,0,0,.4)' }}><Avatar dna={dna} size={s * 0.3} /></div>; break;
    case 'kitt-surf': over = <div className="absolute" style={{ left: '6%', bottom: '3%', transform: 'rotate(-8deg)' }}><Avatar dna={dna} crop="full" pose="jump" size={s * 0.3} frame={false} /></div>; break;
    case 'kitt-beat': over = <div className="absolute rounded-full overflow-hidden border-[3px] border-white shadow-lg" style={{ left: '50%', bottom: '8%', transform: 'translateX(-50%)' }}><Avatar dna={dna} size={s * 0.3} /></div>; break;
    case 'mini-golf-kitt': over = <div className="absolute rounded-full overflow-hidden border-[3px] border-white shadow-lg" style={{ left: '12%', bottom: '10%' }}><Avatar dna={dna} size={s * 0.24} /></div>; break;
    case 'serpiente-kitt': over = <div className="absolute rounded-full overflow-hidden border-[3px] border-white shadow-lg" style={{ right: '8%', top: '8%' }}><Avatar dna={dna} size={s * 0.28} /></div>; break;
    case 'kitt-gancho': over = <div className="absolute rounded-full overflow-hidden border-[3px] border-white shadow-lg" style={{ left: '38%', top: '34%' }}><Avatar dna={dna} size={s * 0.26} /></div>; break;
    case 'bloques-kitt': over = <div className="absolute rounded-xl overflow-hidden border-2 border-white/80 shadow-lg" style={{ left: '5%', top: '5%' }}><Avatar dna={dna} size={s * 0.3} /></div>; break;
    default: over = <div className="absolute rounded-full overflow-hidden border-[3px] border-white shadow-lg" style={{ left: '5%', bottom: '5%' }}><Avatar dna={dna} size={s * 0.28} /></div>;
  }
  return <div className={cx('relative overflow-hidden aspect-square', className)}>
    <img src={COVER_IMG[id]} alt="" className="absolute inset-0 w-full h-full object-cover" draggable={false} />
    {over}
  </div>;
}
