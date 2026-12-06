import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, X, Wifi, WifiOff } from 'lucide-react';
import { useStore } from '../lib/store';
import { ITEM } from '../lib/avatar/catalog';
import { Avatar, Sticker, cx } from '../components/ui';
import { TableChat as Msg, Peer } from './table';

// Chat seguro de mesa: frases, emotes y pegatinas (sin texto libre, como en los clubs).
export const CASINO_FRASES = ['¡Suerte!', '¡Bien jugado!', 'Voy con todo', '¡Uff!', 'Me retiro', '¡Qué mano!', 'Otra más', '¡Bingo cerca!', 'Te pillé', 'GG'];

export function chatText(m: Msg) { return m.t === 'emote' ? (ITEM[m.v]?.text || '🙂') : m.t === 'frase' ? m.v : ''; }

export function ChatBar({ chat, say, online, humans, bots, extra }: { chat: Msg[]; say: (t: Msg['t'], v: string) => void; online: boolean; humans: Peer[]; bots?: number; extra?: React.ReactNode }) {
  const w = useStore((s) => s.wallet)!;
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'frases' | 'emotes' | 'pegatinas'>('frases');
  const [unread, setUnread] = useState(0);
  useEffect(() => { if (!open && chat.length) setUnread((u) => u + 1); }, [chat.length]);
  useEffect(() => { if (open) setUnread(0); }, [open]);
  const emotes = w.inv.filter((i) => ITEM[i]?.slot === 'emote');
  const stickers = w.inv.filter((i) => ITEM[i]?.slot === 'sticker');
  const send = (t: Msg['t'], v: string) => { say(t, v); setOpen(false); };
  return <>
    <div className="flex items-center gap-2 mb-2">
      <span className={cx('mono text-[11px] flex items-center gap-1 px-2 py-1 rounded-full', online ? 'bg-[#1F6B45] text-white' : 'bg-card text-ink2')}>{online ? <Wifi size={12} /> : <WifiOff size={12} />}{online ? (humans.length <= 1 ? `ESPERANDO JUGADORES${bots ? ` · ${bots} BOTS` : ''}` : `EN LÍNEA · ${humans.length} JUGADORES${bots ? ` · ${bots} BOTS` : ''}`) : 'MODO LOCAL · BOTS'}</span>
      <div className="flex -space-x-2">{humans.slice(0, 6).map((h) => <Avatar key={h.uid} dna={h.dna} size={24} className="brut" />)}</div>
      <div className="ml-auto" />{extra}
      <button onClick={() => setOpen(true)} className="relative brut bg-card h-9 px-3 flex items-center gap-1 mono text-[11px]" aria-label="Abrir chat de la mesa"><MessageCircle size={15} />CHAT{unread > 0 && <span className="absolute -top-2 -right-2 bg-accent text-accentInk rounded-full min-w-5 h-5 px-1 text-[10px] flex items-center justify-center">{Math.min(9, unread)}</span>}</button>
    </div>
    <AnimatePresence>{open && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] bg-black/60 flex items-end justify-center" onClick={() => setOpen(false)}>
      <motion.div initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} className="w-full max-w-[520px] bg-bg brut rounded-t-2xl p-3 max-h-[75dvh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center mb-2"><div className="font-display font-black uppercase flex-1">Chat de la mesa</div><button onClick={() => setOpen(false)} aria-label="Cerrar" className="w-9 h-9 flex items-center justify-center"><X /></button></div>
        <div className="flex-1 overflow-y-auto min-h-[120px] mb-2 flex flex-col gap-1.5">{chat.length === 0 && <p className="font-serif text-ink2 text-[14px]">Aún no ha hablado nadie. Saluda a la mesa.</p>}
          {chat.slice(-30).map((m) => <div key={m.id} className="flex items-center gap-2"><span className="mono text-[10px] text-ink2 w-20 truncate">{m.nick}</span>{m.t === 'sticker' ? <Sticker id={m.v} size={44} /> : <span className={cx('brut bg-card px-2 py-1 font-serif', m.t === 'emote' && 'text-xl')}>{chatText(m)}</span>}</div>)}
        </div>
        <div className="flex gap-1 mb-2">{(['frases', 'emotes', 'pegatinas'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={cx('mono text-[11px] px-3 h-8 brut capitalize', tab === t ? 'bg-accent text-accentInk' : 'bg-card')}>{t}</button>)}</div>
        <div className="flex flex-wrap gap-1.5 max-h-[150px] overflow-y-auto">
          {tab === 'frases' && CASINO_FRASES.map((f) => <button key={f} onClick={() => send('frase', f)} className="brut bg-card px-2.5 h-9 font-serif text-[14px]">{f}</button>)}
          {tab === 'emotes' && emotes.map((e) => <button key={e} onClick={() => send('emote', e)} className="brut bg-card w-11 h-11 text-2xl" aria-label={ITEM[e].name}>{ITEM[e].text}</button>)}
          {tab === 'pegatinas' && stickers.map((s) => <button key={s} onClick={() => send('sticker', s)} className="brut bg-card p-1" aria-label={ITEM[s].name}><Sticker id={s} size={48} /></button>)}
        </div>
      </motion.div>
    </motion.div>}</AnimatePresence>
  </>;
}

// Bocadillo encima de un asiento con lo último que dijo ese jugador (3,5 s)
export function useBubbles(chat: Msg[]) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  const last: Record<string, Msg> = {};
  for (const m of chat) if (now - m.at < 3500) last[m.uid] = m;
  return last;
}
export function Bubble({ m, className = '' }: { m?: Msg; className?: string }) {
  return <AnimatePresence>{m && <motion.div key={m.id} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className={cx('absolute z-30 bg-white text-[#131210] rounded-xl px-2 py-1 shadow-lg border-2 border-[#131210] whitespace-nowrap', className)}>
    {m.t === 'sticker' ? <Sticker id={m.v} size={40} /> : <span className={cx('font-serif text-[13px]', m.t === 'emote' && 'text-xl')}>{chatText(m)}</span>}
  </motion.div>}</AnimatePresence>;
}
