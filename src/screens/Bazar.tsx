import React, { useMemo, useState } from 'react';
import { ShoppingBag, Clock, Check, Sparkles } from 'lucide-react';
import { useStore, buyItem, saveDNA } from '../lib/store';
import { ITEMS, ITEM, Item, Slot, SLOT_LABEL } from '../lib/avatar/catalog';
import { DNA } from '../lib/avatar/dna';
import { bazaarWeek, priceOf } from '../lib/economy';
import { Avatar, Car, Btn, Tabs, H, Label, Price, RarityPill, Sticker, cx } from '../components/ui';
import { Nav } from '../components/shell';
import { fmtLeft, endOfWeek } from '../lib/rng';
import { AdaptStrip } from './Editor';

const WEAR: Slot[] = ['top', 'bottom', 'shoes', 'hair', 'hat', 'glasses', 'acc', 'eyes', 'mouth', 'brows', 'extra', 'frame'];
const CAR: Slot[] = ['carBody', 'carDecal', 'carWheels'];
export function applyItem(d: DNA, it: Item): DNA {
  if (WEAR.includes(it.slot)) return { ...d, [it.slot]: it.id } as DNA;
  if (it.slot === 'carBody') return { ...d, car: { ...d.car, body: it.id } };
  if (it.slot === 'carDecal') return { ...d, car: { ...d.car, decal: it.id } };
  if (it.slot === 'carWheels') return { ...d, car: { ...d.car, wheels: it.id } };
  return d;
}

type Cat = 'ropa' | 'pelo' | 'cabeza' | 'coche' | 'marcos' | 'pegatinas' | 'emotes' | 'titulos';
const CATS: Record<Cat, Slot[]> = { ropa: ['top', 'bottom', 'shoes'], pelo: ['hair', 'eyes', 'brows', 'mouth', 'extra'], cabeza: ['hat', 'glasses', 'acc'], coche: CAR, marcos: ['frame'], pegatinas: ['sticker'], emotes: ['emote'], titulos: ['title'] };

export function Bazar({ go }: { go: (n: Nav) => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!; const now = useStore((s) => s.now);
  const [cat, setCat] = useState<Cat>('ropa');
  const [sel, setSel] = useState<Item | null>(null);
  const wk = bazaarWeek();
  const featuredIds = new Set(wk.featured.map((i) => i.id));
  const preview = sel ? applyItem(me.dna, sel) : me.dna;
  const isCar = sel && CAR.includes(sel.slot);
  const owned = (id: string) => w.inv.includes(id);
  const price = (it: Item) => priceOf(it, featuredIds.has(it.id));
  const list = ITEMS.filter((i) => CATS[cat].includes(i.slot) && i.rarity !== 'base' && !i.pass);

  const buy = (it: Item, wear: boolean) => {
    if (!owned(it.id) && !buyItem(it.id, price(it))) return;
    if (wear && (WEAR.includes(it.slot) || CAR.includes(it.slot))) saveDNA(applyItem(me.dna, it));
  };

  const Tile = ({ it, badge }: { it: Item; badge?: string }) => {
    const d = applyItem(me.dna, it); const p = price(it); const has = owned(it.id);
    const head = ['hair', 'hat', 'glasses', 'eyes', 'mouth', 'brows', 'extra'].includes(it.slot);
    return <button onClick={() => setSel(it)} className={cx('brut bg-card text-left relative lift', sel?.id === it.id && 'outline outline-[3px] outline-offset-1 outline-[rgb(var(--accent))]')}>
      {badge && <span className="absolute top-1 left-1 z-10 mono text-[9px] bg-accent text-accentInk px-1">{badge}</span>}
      <div className="aspect-square bg-bg2 flex items-center justify-center overflow-hidden border-b-2 border-line">
        {it.slot === 'sticker' ? <Sticker id={it.id} size={70} /> : it.slot === 'emote' ? <span className="text-4xl">{it.text}</span> : it.slot === 'title' ? <span className="font-display font-black uppercase text-center px-1">{it.name}</span> : CAR.includes(it.slot) ? <Car dna={d} size={36} /> : <Avatar dna={d} crop={head ? 'portrait' : it.slot === 'frame' ? 'portrait' : 'full'} size={head || it.slot === 'frame' ? 86 : 58} frame={it.slot === 'frame'} />}
      </div>
      <div className="p-1.5"><div className="font-serif text-[13px] leading-tight truncate">{it.name}</div>
        <div className="flex items-center justify-between flex-wrap gap-1 mt-1"><RarityPill id={it.id} />{has ? <span className="mono text-[10px] flex items-center gap-0.5"><Check size={12} />Tuyo</span> : <Price {...p} size={12} />}</div></div>
    </button>;
  };

  return <div className="max-w-[560px] mx-auto px-3 pb-40 pt-3">
    <div className="flex items-end justify-between mb-3">
      <div><div className="mono text-[10px] text-ink2 flex items-center gap-1"><Clock size={11} />CAMBIA EN {fmtLeft(endOfWeek().getTime() - now).toUpperCase()}</div><h1 className="font-display font-black uppercase text-[40px] leading-none">Bazar</h1></div>
      <Btn kind="ghost" onClick={() => go({ s: 'tienda' })}>+ Gemas</Btn>
    </div>
    {/* Probador */}
    <div className="brut hard bg-card mb-5 relative overflow-hidden">
      <div className="absolute inset-0 stripes" />
      <div className="relative flex items-center">
        <div className="w-[150px] h-[200px] flex items-center justify-center">{isCar ? <Car dna={preview} level={me.level} size={80} /> : <Avatar dna={preview} crop="full" size={120} frame={false} className="bob" />}</div>
        <div className="flex-1 p-3 min-w-0">
          {sel ? <>
            <Label>{SLOT_LABEL[sel.slot]}</Label>
            <div className="font-display font-black uppercase text-[22px] leading-none mb-1">{sel.name}</div>
            <RarityPill id={sel.id} />
            <div className="mt-3 flex flex-col gap-2">
              {owned(sel.id) ? <Btn onClick={() => buy(sel, true)} disabled={!(WEAR.includes(sel.slot) || CAR.includes(sel.slot))}>Ponérmelo</Btn>
                : <><Btn onClick={() => buy(sel, true)}><ShoppingBag size={15} />Comprar <Price {...price(sel)} size={13} /></Btn>
                  {(WEAR.includes(sel.slot) || CAR.includes(sel.slot)) && <span className="mono text-[9px] text-ink2">Se compra y se pone a la vez</span>}</>}
            </div>
          </> : <><div className="font-display font-black uppercase text-[20px] leading-none mb-1">Probador</div><p className="font-serif text-[14px] text-ink2">Toca cualquier pieza para vértela puesta antes de comprar. Todo lo que compras sale en todos los juegos.</p></>}
        </div>
      </div>
      {sel && (WEAR.includes(sel.slot) || CAR.includes(sel.slot)) && <div className="relative border-t-2 border-line p-2 bg-card"><AdaptStrip dna={preview} level={me.level} /></div>}
    </div>

    <H n="01" right={<span className="mono text-[10px] text-accent">−25 %</span>}>Destacados</H>
    <div className="grid grid-cols-3 gap-2 mb-6">{wk.featured.map((it) => <Tile key={it.id} it={it} badge="−25 %" />)}</div>
    {wk.limited.length > 0 && <>
      <H n="02" right={<span className="mono text-[10px] flex items-center gap-1"><Sparkles size={12} />Solo esta semana</span>}>Edición limitada</H>
      <div className="grid grid-cols-2 gap-2 mb-6">{wk.limited.map((it) => <Tile key={it.id} it={it} badge="LIMITADA" />)}</div>
    </>}
    <H n="03">Catálogo</H>
    <Tabs value={cat} onChange={setCat} className="mb-3" items={[{ id: 'ropa', label: 'Ropa' }, { id: 'pelo', label: 'Pelo y cara' }, { id: 'cabeza', label: 'Accesorios' }, { id: 'coche', label: 'Coche' }, { id: 'marcos', label: 'Marcos' }, { id: 'pegatinas', label: 'Pegatinas' }, { id: 'emotes', label: 'Emotes' }, { id: 'titulos', label: 'Títulos' }]} />
    <div className="grid grid-cols-3 gap-2">{list.map((it) => <Tile key={it.id} it={it} badge={featuredIds.has(it.id) ? '−25 %' : undefined} />)}</div>
    <p className="mono text-[10px] text-ink2 mt-4">Precio a la vista y sin cajas sorpresa. Las piezas no se pueden revender ni cambiar por dinero.</p>
  </div>;
}
