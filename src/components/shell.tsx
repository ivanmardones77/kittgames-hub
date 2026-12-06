import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Users, ShoppingBag, User, Gamepad2, Plus } from 'lucide-react';
import { useStore, closePopup } from '../lib/store';
import { levelFromXp } from '../lib/economy';
import { Avatar, CoinIcon, GemIcon, Btn, cx, Price, Sticker } from './ui';
import { fmt } from '../lib/rng';
import { ITEM } from '../lib/avatar/catalog';
import { Ico } from './Ico';

export type Screen = 'home' | 'social' | 'bazar' | 'perfil' | 'editor' | 'play' | 'bingo' | 'slots' | 'parchis' | 'poker' | 'pase' | 'misiones' | 'tienda' | 'ajustes' | 'jugador' | 'club' | 'amigos' | 'plaza' | 'album';
export interface Nav { s: Screen; p?: any }

export function Logo({ small }: { small?: boolean }) {
  return <div className="flex items-center gap-2 select-none">
    <div className="relative w-8 h-8 bg-accent brut flex items-center justify-center hard-sm"><span className="font-display font-black text-accentInk text-[17px] leading-none">K</span></div>
    {!small && <div className="leading-none"><div className="font-display font-black text-[15px] tracking-tight">KITTGAMES</div><div className="mono text-[9px] text-accent -mt-0.5">HUB</div></div>}
  </div>;
}

export function TopBar({ go }: { go: (n: Nav) => void }) {
  const me = useStore((s) => s.me); const w = useStore((s) => s.wallet);
  if (!me || !w) return null;
  const lv = levelFromXp(me.xp);
  return <header className="sticky top-0 z-40 bg-bg/95 backdrop-blur border-b-2 border-line">
    <div className="max-w-[560px] lg:max-w-[1320px] mx-auto flex items-center justify-between gap-2 px-3 h-[60px]">
      <button onClick={() => go({ s: 'home' })} aria-label="Inicio"><Logo /></button>
      <div className="flex items-center gap-1.5">
        <button onClick={() => go({ s: 'tienda' })} className="flex items-center gap-1 brut bg-card px-2 h-9 mono text-[12px]" aria-label={`${w.coins} monedas`}><CoinIcon />{fmt(w.coins)}</button>
        <button onClick={() => go({ s: 'tienda' })} className="flex items-center gap-1 brut bg-card px-2 h-9 mono text-[12px]" aria-label={`${w.gems} gemas, comprar`}><GemIcon />{fmt(w.gems)}<span className="ml-0.5 w-5 h-5 bg-accent text-accentInk flex items-center justify-center"><Plus size={13} strokeWidth={3} /></span></button>
        <button onClick={() => go({ s: 'perfil' })} className="relative ml-1" aria-label="Perfil">
          <Avatar dna={me.dna} size={38} className="brut" />
          <span className="absolute -bottom-1.5 -right-1.5 bg-mostaza text-[#131210] mono text-[9px] px-1 border-2 border-[#131210]">{lv.level}</span>
        </button>
      </div>
    </div>
  </header>;
}

export function BottomNav({ cur, go, onPlay, badge }: { cur: Screen; go: (n: Nav) => void; onPlay: () => void; badge: number }) {
  const B = ({ s, icon, label, b }: { s: Screen; icon: React.ReactNode; label: string; b?: number }) => (
    <button onClick={() => go({ s })} className={cx('flex-1 flex flex-col items-center gap-1 py-2 relative min-h-[56px]', cur === s ? 'text-accent' : 'text-ink2')} aria-current={cur === s ? 'page' : undefined}>
      {icon}<span className="mono text-[9px]">{label}</span>
      {!!b && <span className="absolute top-1 right-[28%] min-w-[16px] h-4 px-1 bg-accent text-accentInk mono text-[9px] flex items-center justify-center">{b}</span>}
    </button>
  );
  return <nav className="fixed bottom-0 inset-x-0 z-40 bg-bg border-t-2 border-line pb-[env(safe-area-inset-bottom)]">
    <div className="max-w-[560px] mx-auto flex items-stretch">
      <B s="home" icon={<Home size={22} />} label="Inicio" />
      <B s="social" icon={<Users size={22} />} label="Social" b={badge} />
      <div className="flex-1 flex justify-center">
        <button onClick={onPlay} aria-label="Jugar" className="-mt-6 w-[68px] h-[68px] bg-accent text-accentInk brut hard flex flex-col items-center justify-center lift rotate-45">
          <div className="-rotate-45 flex flex-col items-center"><Ico name="pad" size={30} /><span className="mono text-[9px]">JUGAR</span></div>
        </button>
      </div>
      <B s="bazar" icon={<ShoppingBag size={22} />} label="Bazar" />
      <B s="perfil" icon={<User size={22} />} label="Perfil" />
    </div>
  </nav>;
}

export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  return <div className="fixed top-[68px] inset-x-0 z-[80] flex flex-col items-center gap-2 pointer-events-none px-3" aria-live="polite">
    <AnimatePresence>{toasts.map((t) => (
      <motion.div key={t.id} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}
        className={cx('brut hard-sm px-3 py-2 mono text-[12px] max-w-[420px]', t.kind === 'warn' ? 'bg-[#B3200C] text-white' : t.kind === 'reward' ? 'bg-mostaza text-[#131210]' : 'bg-card text-ink')}>{t.text}</motion.div>
    ))}</AnimatePresence>
  </div>;
}

export function Popups() {
  const p = useStore((s) => s.popups[0]); const me = useStore((s) => s.me);
  return <AnimatePresence>{p && (
    <motion.div className="fixed inset-0 z-[90] flex items-center justify-center p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/70" onClick={closePopup} />
      <motion.div initial={{ scale: 0.8, rotate: -2 }} animate={{ scale: 1, rotate: 0 }} className="relative w-full max-w-[340px] bg-bg brut hard text-center p-6 grain">
        {(p.kind === 'reward' || p.kind === 'streak') && <div className="flex justify-center mb-1"><Ico name={p.kind === 'streak' ? 'chest' : 'trophy'} size={72} /></div>}
        <div className="mono text-[11px] text-accent mb-2">{p.kind === 'levelup' ? 'SUBES DE NIVEL' : p.kind === 'streak' ? 'RECOMPENSA DIARIA' : p.kind === 'reward' ? 'PREMIO' : 'AVISO'}</div>
        {me && (p.kind === 'levelup' || p.kind === 'reward') && <div className="flex justify-center mb-2 bob"><Avatar dna={me.dna} crop="full" pose="win" size={86} frame={false} /></div>}
        <div className="font-display font-black text-3xl uppercase leading-none mb-2">{p.title}</div>
        {p.body && <p className="font-serif text-ink2 mb-3">{p.body}</p>}
        {p.reward && <div className="flex justify-center gap-3 mb-4 flex-wrap">
          {!!p.reward.coins && <span className="brut bg-card px-3 py-2"><Price coins={p.reward.coins} size={18} /></span>}
          {!!p.reward.gems && <span className="brut bg-card px-3 py-2"><Price gems={p.reward.gems} size={18} /></span>}
          {p.reward.item && <span className="brut bg-card px-3 py-2 mono text-[12px] flex items-center gap-2">{ITEM[p.reward.item]?.slot === 'sticker' && <Sticker id={p.reward.item} size={28} />}{ITEM[p.reward.item]?.name}</span>}
        </div>}
        <Btn onClick={closePopup} className="w-full">Genial</Btn>
      </motion.div>
    </motion.div>
  )}</AnimatePresence>;
}
