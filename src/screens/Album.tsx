// Álbum de stickers: páginas, sobres (con apertura animada), premios por página y cambios de repetidos.
import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gift, Repeat, Check, X, ArrowRight } from 'lucide-react';
import { useStore, ownedStickers, buyPack, openPack, claimPage, pageDone, proposeTrade, incomingTrades, answerTrade, friendsOf, playerById, getState } from '../lib/store';
import { PAGES, ALBUM_IDS, ALBUM_REWARD, PACKS, RARITY_C, RARITY_N, botDupes } from '../lib/album';
import { rewardLine } from '../lib/missions';
import { ITEM } from '../lib/avatar/catalog';
import { Avatar, Btn, H, Label, Sticker, Sheet, Tabs, Price, BotTag, cx } from '../components/ui';
import { Nav } from '../components/shell';
import { PublicProfile } from '../lib/model';

function Slot({ id, own, dup, size = 64 }: { id: string; own: boolean; dup: number; size?: number }) {
  const it = ITEM[id]; const c = RARITY_C[it?.rarity || 'comun'];
  return <div className="relative flex flex-col items-center gap-0.5">
    <div className="rounded-xl flex items-center justify-center" style={{ width: size + 10, height: size + 10, border: `3px solid ${c}`, background: own ? '#FFF6EC' : 'repeating-linear-gradient(45deg,#2a1650 0 6px,#33205e 6px 12px)' }}>
      {own ? <Sticker id={id} size={size} /> : <div className="opacity-25 grayscale brightness-0" style={{ filter: 'brightness(0) invert(.3)' }}><Sticker id={id} size={size} /></div>}
      {!own && <span className="absolute font-display font-black text-white/70 text-[22px]">?</span>}
    </div>
    {dup > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1 rounded-full bg-accent text-accentInk mono text-[10px] flex items-center justify-center border-2 border-[#131210]">×{dup + 1}</span>}
    <span className="mono text-[8px] text-center leading-tight max-w-[78px] truncate">{own ? it?.name : RARITY_N[it?.rarity || 'comun']}</span>
  </div>;
}

export function Album({ go }: { go: (n: Nav) => void }) {
  const w = useStore((s) => s.wallet)!; const me = useStore((s) => s.me)!;
  const own = useStore((s) => ownedStickers(s));
  const [tab, setTab] = useState<'album' | 'cambios'>('album');
  const [opening, setOpening] = useState<{ id: string; isNew: boolean }[] | null>(null);
  const [kind, setKind] = useState<'b' | 'g'>('b');
  const inc = useStore((s) => incomingTrades(s));
  const total = ALBUM_IDS.length; const have = ALBUM_IDS.filter((id) => own.has(id)).length;
  const open = (k: 'b' | 'g') => { const r = openPack(k); if (r) { setKind(k); setOpening(r); } };
  const packs = w.packs || { b: 0, g: 0 };
  return <div className="max-w-[560px] lg:max-w-[900px] mx-auto px-3 pb-28 pt-3">
    <h1 className="font-display font-black uppercase text-[40px] leading-none mb-1">Álbum</h1>
    <div className="flex items-center gap-2 mb-3"><div className="flex-1 h-3 rounded-full bg-bg2 overflow-hidden brut"><div className="h-full bg-accent" style={{ width: `${(have / total) * 100}%` }} /></div><span className="mono text-[12px] tabular-nums">{have}/{total}</span></div>
    {/* sobres */}
    <div className="grid grid-cols-2 gap-2 mb-4">{(['b', 'g'] as const).map((k) => { const P = PACKS[k]; const n = packs[k] || 0; return <div key={k} className="brut hard-sm p-3 relative overflow-hidden" style={{ background: k === 'g' ? 'linear-gradient(135deg,#F5C542,#F97316)' : 'linear-gradient(135deg,#C9A7E8,#7C3AED)', color: k === 'g' ? '#131210' : '#FFF6EC' }}>
      <div className="text-[34px] leading-none absolute right-2 top-1 opacity-80">🎴</div>
      <div className="font-display font-black uppercase leading-none">{P.name}</div>
      <div className="mono text-[10px] mt-0.5 opacity-90">{P.n} stickers{k === 'g' ? ' · 1 raro seguro' : ''}</div>
      <div className="mono text-[11px] mt-1">Tienes {n}</div>
      <div className="flex gap-1.5 mt-2">
        {n > 0 && <Btn className="!min-h-[36px] !px-3 !text-[12px] flex-1" onClick={() => open(k)}>Abrir</Btn>}
        <Btn kind="ghost" className="!min-h-[36px] !px-2 !text-[11px] flex-1 !bg-white/80 !text-[#131210]" onClick={() => { if (buyPack(k)) open(k); }}>{P.coins ? <Price coins={P.coins} size={12} /> : <Price gems={P.gems} size={12} />}</Btn>
      </div>
    </div>; })}</div>
    <Tabs value={tab} onChange={setTab} className="mb-4" items={[{ id: 'album', label: 'Páginas' }, { id: 'cambios', label: 'Cambios', badge: inc.length }]} />
    {tab === 'album' && <>
      {PAGES.map((p) => { const n = p.ids.filter((id) => own.has(id)).length; const done = n === p.ids.length; const got = (w.pages || []).includes(p.id);
        return <div key={p.id} className="brut mb-4 overflow-hidden" style={{ background: 'linear-gradient(180deg,#3b1d6e,#1a1036)' }}>
          <div className="flex items-center gap-2 px-3 py-2" style={{ background: p.color, color: p.ink }}>
            <div className="font-display font-black uppercase flex-1">{p.name}</div><span className="mono text-[11px]">{n}/{p.ids.length}</span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 p-3 text-white">{p.ids.map((id) => <Slot key={id} id={id} own={own.has(id)} dup={w.dupes?.[id] || 0} />)}</div>
          <div className="px-3 pb-3 flex items-center gap-2 text-white">
            <Gift size={16} /><span className="mono text-[11px] flex-1">Premio: {rewardLine(p.reward)}</span>
            {got ? <span className="mono text-[11px] flex items-center gap-1"><Check size={14} />Cobrado</span> : <Btn className="!min-h-[34px] !text-[12px]" disabled={!done} onClick={() => claimPage(p.id)}>{done ? 'Recoger' : `Faltan ${p.ids.length - n}`}</Btn>}
          </div>
        </div>; })}
      <div className="brut hard-sm bg-mostaza text-[#131210] p-3 flex items-center gap-3">
        <span className="text-[30px]">🏆</span><div className="flex-1"><div className="font-display font-black uppercase leading-none">Álbum completo</div><div className="mono text-[10px] mt-1">{rewardLine(ALBUM_REWARD)}</div></div>
        {(w.pages || []).includes('all') ? <span className="mono text-[11px]"><Check size={14} className="inline" /> Cobrado</span> : <Btn disabled={have < total} onClick={() => claimPage('all')}>{have < total ? `${total - have} más` : 'Recoger'}</Btn>}
      </div>
    </>}
    {tab === 'cambios' && <Trades go={go} />}
    <AnimatePresence>{opening && <PackOpening items={opening} kind={kind} onClose={() => setOpening(null)} />}</AnimatePresence>
  </div>;
}

function PackOpening({ items, kind, onClose }: { items: { id: string; isNew: boolean }[]; kind: 'b' | 'g'; onClose: () => void }) {
  const [shown, setShown] = useState(0);
  React.useEffect(() => { if (shown >= items.length) return; const t = setTimeout(() => setShown((x) => x + 1), shown === 0 ? 650 : 520); return () => clearTimeout(t); }, [shown]);
  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] bg-black/80 flex flex-col items-center justify-center p-4" onClick={() => shown >= items.length && onClose()}>
    <div className="font-display font-black uppercase text-white text-[26px] mb-4">{PACKS[kind].name}</div>
    <div className="flex flex-wrap justify-center gap-3 max-w-[560px]">{items.map((x, i) => { const it = ITEM[x.id]; const c = RARITY_C[it.rarity]; return <div key={i} className="w-[96px] h-[136px] [perspective:600px]">
      <motion.div initial={{ rotateY: 180, scale: 0.6, opacity: 0.3 }} animate={i < shown ? { rotateY: 0, scale: 1, opacity: 1 } : {}} transition={{ type: 'spring', stiffness: 160, damping: 14 }} className="w-full h-full rounded-2xl flex flex-col items-center justify-center gap-1 relative" style={{ background: i < shown ? '#FFF6EC' : 'linear-gradient(135deg,#7C3AED,#F97316)', border: `4px solid ${i < shown ? c : '#131210'}`, boxShadow: i < shown && it.rarity !== 'comun' ? `0 0 24px ${c}` : undefined }}>
        {i < shown ? <><Sticker id={x.id} size={70} /><span className="mono text-[8px] text-center px-1 leading-tight text-[#131210]">{it.name}</span><span className="mono text-[8px] font-bold" style={{ color: c }}>{RARITY_N[it.rarity].toUpperCase()}</span>
          <span className={cx('absolute -top-2.5 left-1/2 -translate-x-1/2 mono text-[9px] px-1.5 border-2 border-[#131210] whitespace-nowrap', x.isNew ? 'bg-[#A3E635] text-[#131210]' : 'bg-card')}>{x.isNew ? '¡NUEVO!' : 'REPE'}</span></>
          : <span className="text-[38px]">🎴</span>}
      </motion.div></div>; })}</div>
    {shown >= items.length && <div className="mt-5 text-white mono text-[12px]">{items.filter((x) => x.isNew).length} nuevos · {items.filter((x) => !x.isNew).length} repetidos (puedes cambiarlos) · toca para cerrar</div>}
  </motion.div>;
}

// Cambios: con tus amigos (y con bots si quieres probar). Das un repetido tuyo por uno repetido suyo que te falte.
function Trades({ go }: { go: (n: Nav) => void }) {
  const w = useStore((s) => s.wallet)!; const own = useStore((s) => ownedStickers(s));
  const friends = useStore((s) => friendsOf(s));
  const bots = useStore((s) => s.bots.slice(0, 4));
  const inc = useStore((s) => incomingTrades(s));
  const outs = Object.entries(w.trades || {}).filter(([, t]) => t.st === 'out');
  const myDupes = Object.keys(w.dupes || {}).filter((k) => (w.dupes![k] || 0) > 0);
  const partners = [...friends.filter((f) => !f.bot), ...bots];
  const [sel, setSel] = useState<PublicProfile | null>(null);
  const theirDupes = (p: PublicProfile) => (p.bot ? botDupes(p.uid) : p.dupes || []);
  return <>
    {inc.length > 0 && <><H n="!">Te proponen</H>
      <div className="flex flex-col gap-2 mb-4">{inc.map((t) => { const p = playerById(t.from); const canGive = (w.dupes?.[t.get] || 0) > 0; return <div key={t.tid} className="brut bg-mostaza text-[#131210] p-2.5">
        <div className="flex items-center gap-2 mb-2">{p && <Avatar dna={p.dna} size={30} />}<span className="font-display font-black uppercase truncate flex-1">{p?.nick || 'Un amigo'}</span></div>
        <div className="flex items-center justify-center gap-3 mb-2"><div className="text-center"><Sticker id={t.give} size={56} /><div className="mono text-[9px]">TE DA</div></div><Repeat size={20} /><div className="text-center"><Sticker id={t.get} size={56} /><div className="mono text-[9px]">LE DAS</div></div></div>
        <div className="flex gap-2"><Btn className="flex-1" disabled={!canGive} onClick={() => answerTrade(t.tid, true)}><Check size={16} />{canGive ? 'Aceptar' : 'No lo tienes repetido'}</Btn><Btn kind="ghost" onClick={() => answerTrade(t.tid, false)}><X size={16} />No</Btn></div>
      </div>; })}</div></>}
    {outs.length > 0 && <><H n="…">Esperando respuesta</H>
      <div className="flex flex-col gap-1.5 mb-4">{outs.map(([tid, t]) => <div key={tid} className="brut bg-card p-2 flex items-center gap-2 mono text-[11px]"><Sticker id={t.give} size={34} /><ArrowRight size={14} /><Sticker id={t.get} size={34} /><span className="flex-1 truncate">con {playerById(t.to)?.nick || 'tu amigo'}</span></div>)}</div></>}
    <H n="C">Proponer un cambio</H>
    <p className="font-serif text-ink2 text-[14px] mb-2">Tienes {myDupes.length} sticker{myDupes.length === 1 ? '' : 's'} repetido{myDupes.length === 1 ? '' : 's'}. Elige con quién cambiar: verás qué repetidos suyos te faltan.</p>
    {!partners.length && <p className="font-serif text-ink2">Añade amigos para cambiar stickers.</p>}
    <div className="flex flex-col gap-1.5">{partners.map((p) => { const can = theirDupes(p).filter((id) => !own.has(id)).length; return <button key={p.uid} onClick={() => setSel(p)} className="brut bg-card p-2 flex items-center gap-3 text-left lift">
      <Avatar dna={p.dna} size={36} /><div className="flex-1 min-w-0"><div className="font-display font-black truncate">{p.nick}{p.bot && <BotTag />}</div><div className="mono text-[10px] text-ink2">{can ? `Tiene ${can} que te faltan` : 'Nada nuevo para ti ahora'}</div></div><Repeat size={18} />
    </button>; })}</div>
    <TradeSheet p={sel} onClose={() => setSel(null)} theirs={sel ? theirDupes(sel) : []} myDupes={myDupes} own={own} />
  </>;
}

function TradeSheet({ p, onClose, theirs, myDupes, own }: { p: PublicProfile | null; onClose: () => void; theirs: string[]; myDupes: string[]; own: Set<string> }) {
  const [give, setGive] = useState<string | null>(null); const [get, setGet] = useState<string | null>(null);
  React.useEffect(() => { setGive(null); setGet(null); }, [p?.uid]);
  const want = theirs.filter((id) => !own.has(id));
  const theirOwn = new Set(p?.stickers || []);
  const offer = myDupes.filter((id) => p?.bot || !theirOwn.has(id)).concat(myDupes.filter((id) => !p?.bot && theirOwn.has(id)));
  return <Sheet open={!!p} onClose={onClose} title={p ? `Cambio con ${p.nick}` : ''}>
    {p && <div>
      <Label className="mb-1">Te puede dar (repetidos suyos que te faltan)</Label>
      {!want.length && <p className="font-serif text-ink2 text-[14px] mb-3">Ahora no tiene ninguno que te falte.</p>}
      <div className="flex flex-wrap gap-2 mb-3">{want.map((id) => <button key={id} onClick={() => setGet(id)} className={cx('brut p-1 rounded-xl', get === id ? 'bg-accent' : 'bg-card')}><Sticker id={id} size={52} /></button>)}</div>
      <Label className="mb-1">Le das (tus repetidos)</Label>
      {!offer.length && <p className="font-serif text-ink2 text-[14px] mb-3">No tienes repetidos. Abre sobres para conseguirlos.</p>}
      <div className="flex flex-wrap gap-2 mb-4">{offer.map((id) => <button key={id} onClick={() => setGive(id)} className={cx('brut p-1 rounded-xl relative', give === id ? 'bg-accent' : 'bg-card', !p.bot && theirOwn.has(id) && 'opacity-60')}><Sticker id={id} size={52} />{!p.bot && theirOwn.has(id) && <span className="absolute bottom-0 left-0 right-0 mono text-[8px] bg-black/60 text-white">ya lo tiene</span>}</button>)}</div>
      <Btn className="w-full" disabled={!give || !get} onClick={() => { proposeTrade(p.uid, give!, get!); onClose(); }}><Repeat size={16} />Proponer cambio</Btn>
      <p className="mono text-[10px] text-ink2 mt-2">Tu sticker queda reservado hasta que conteste (como mucho 48 h).</p>
    </div>}
  </Sheet>;
}
