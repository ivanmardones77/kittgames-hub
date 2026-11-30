import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Shuffle, Lock, Camera, Wand2 } from 'lucide-react';
import { DNA, randomDNA } from '../lib/avatar/dna';
import { ITEMS, ITEM, Slot, SKIN, HAIR_C, EYE_C, CLOTH, BG, PAINT, Item } from '../lib/avatar/catalog';
import { avatarSVG, carSVG } from '../lib/avatar/render';
import { buildSpritePack } from '../lib/avatar/sprites';
import { localPick, claudePick } from '../lib/avatar/ai';
import { Avatar, Car, Btn, Tabs, cx, Label, Price, RarityPill } from '../components/ui';
import { buyItem, getState, toast, useStore } from '../lib/store';
import { newSeed } from '../lib/rng';
import { priceOf } from '../lib/economy';

type Cat = 'ia' | 'cara' | 'pelo' | 'ropa' | 'acc' | 'coche' | 'marco';
const CATS: { id: Cat; label: string }[] = [{ id: 'ia', label: '✦ Con IA' }, { id: 'cara', label: 'Cara' }, { id: 'pelo', label: 'Pelo' }, { id: 'ropa', label: 'Ropa' }, { id: 'acc', label: 'Complementos' }, { id: 'coche', label: 'Coche' }, { id: 'marco', label: 'Marco' }];

function Swatches({ colors, value, onPick, label }: { colors: string[]; value: number; onPick: (i: number) => void; label: string }) {
  return <div className="mb-3"><Label className="mb-1.5">{label}</Label><div className="flex flex-wrap gap-1.5">
    {colors.map((c, i) => <button key={i} aria-label={`${label} ${i + 1}`} onClick={() => onPick(i)} className={cx('w-8 h-8 border-2 border-[#131210]', value === i && 'outline outline-[3px] outline-offset-2 outline-[rgb(var(--accent))]')} style={{ background: c }} />)}
  </div></div>;
}

function ItemGrid({ slot, dna, set, owned, carry }: { slot: Slot; dna: DNA; set: (d: DNA) => void; owned: Set<string>; carry?: (d: DNA, id: string) => DNA }) {
  const items = ITEMS.filter((i) => i.slot === slot && (!i.pass || owned.has(i.id)));
  const key = slot === 'carBody' || slot === 'carDecal' || slot === 'carWheels' ? null : (slot as keyof DNA);
  const cur = key ? (dna as any)[key] : slot === 'carBody' ? dna.car.body : slot === 'carDecal' ? dna.car.decal : dna.car.wheels;
  const apply = (id: string): DNA => carry ? carry(dna, id) : ({ ...dna, [key as string]: id } as DNA);
  const head = ['hair', 'eyes', 'brows', 'mouth', 'extra', 'hat', 'glasses'].includes(slot);
  return <div className="grid grid-cols-4 gap-2 mb-4">
    {items.map((it) => {
      const d2 = apply(it.id); const has = owned.has(it.id);
      return <button key={it.id} onClick={() => set(d2)} className={cx('brut bg-card relative p-1 flex flex-col items-center', cur === it.id && 'outline outline-[3px] outline-offset-1 outline-[rgb(var(--accent))]')} aria-label={it.name + (has ? '' : ' (bloqueado)')}>
        <div className="w-full aspect-square flex items-center justify-center overflow-hidden bg-bg2">
          {slot.startsWith('car') ? <Car dna={d2} size={30} /> : <Avatar dna={d2} size={head ? 64 : 44} crop={head ? 'portrait' : 'full'} frame={slot === 'frame'} />}
        </div>
        <div className="mono text-[9px] mt-1 leading-tight text-center line-clamp-1">{it.name}</div>
        {!has && <div className="absolute top-1 right-1 bg-[#131210] text-[#EDE7D8] p-0.5"><Lock size={11} /></div>}
      </button>;
    })}
  </div>;
}

// Cómo se adapta el avatar a cada tipo de juego
export function AdaptStrip({ dna, level = 1 }: { dna: DNA; level?: number }) {
  const [pix, setPix] = useState<string | null>(null);
  useEffect(() => { let on = true; const t = setTimeout(() => buildSpritePack(dna, '', level).then((p) => on && setPix(p.pixel.idle)).catch(() => {}), 250); return () => { on = false; clearTimeout(t); }; }, [JSON.stringify(dna)]);
  const Box = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="flex-1 min-w-0"><div className="brut bg-bg2 h-[92px] flex items-end justify-center overflow-hidden">{children}</div><div className="mono text-[9px] mt-1 text-center text-ink2">{label}</div></div>;
  return <div className="flex gap-2">
    <Box label="Personaje"><Avatar dna={dna} crop="full" pose="run1" size={58} frame={false} /></Box>
    <Box label="Coche"><div className="pb-2"><Car dna={dna} level={level} size={40} /></div></Box>
    <Box label="Plataformas">{pix ? <img src={pix} alt="Versión pixel" className="w-[52px] mb-2" style={{ imageRendering: 'pixelated' }} /> : <div className="mono text-[9px] mb-8">…</div>}</Box>
    <Box label="Ficha"><div className="mb-4 w-[58px] h-[58px] rounded-full border-[3px] border-[#131210] overflow-hidden"><Avatar dna={dna} size={58} /></div></Box>
  </div>;
}

export function Editor({ initial, onSave, saveLabel = 'Guardar avatar', compact }: { initial: DNA; onSave: (d: DNA) => void; saveLabel?: string; compact?: boolean }) {
  const wallet = useStore((s) => s.wallet); const backend = useStore((s) => s.backend); const level = useStore((s) => s.me?.level || 1);
  const owned = useMemo(() => new Set(wallet?.inv || []), [wallet?.inv]);
  const [dna, setDna] = useState<DNA>(initial);
  const [cat, setCat] = useState<Cat>('ia');
  const [view, setView] = useState<'cuerpo' | 'coche'>('cuerpo');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [canImg, setCanImg] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const sample = backend?.sample;
  useEffect(() => { sample?.limits?.().then((l: any) => setCanImg(!!l?.images)).catch(() => {}); }, [sample]);

  const missing = useMemo(() => [dna.hair, dna.extra, dna.top, dna.bottom, dna.shoes, dna.hat, dna.glasses, dna.acc, dna.frame, dna.car.body, dna.car.decal, dna.car.wheels].filter((i) => !owned.has(i)), [dna, owned]);
  const set = (d: DNA) => setDna(d);
  const surprise = () => {
    for (let i = 0; i < 30; i++) { const d = randomDNA(newSeed(), false); const ok = [d.hair, d.extra, d.top, d.bottom, d.shoes, d.hat, d.glasses, d.acc].every((x) => owned.has(x)); if (ok) { setDna({ ...d, car: dna.car, frame: dna.frame, bg: dna.bg }); return; } }
  };
  const runAI = async () => {
    if (!desc.trim() && !photo) { toast('Escribe cómo eres o cómo quieres ser', 'warn'); return; }
    setBusy(true); setNotes([]);
    try {
      if (sample) { const r = await claudePick(sample, desc || 'Hazlo parecido a la foto', owned, dna, photo || undefined); setDna(r.dna); setNotes(r.notes); }
      else { const r = localPick(desc, owned, dna); setDna(r.dna); setNotes(r.notes.length ? r.notes : ['Modo local: he elegido por palabras clave. Con Claude conectado la elección es más fina.']); }
    } catch (e: any) {
      const r = localPick(desc, owned, dna); setDna(r.dna); setNotes(['Claude no ha respondido; he elegido por palabras clave.', ...r.notes]);
    }
    setBusy(false);
  };
  const buyMissing = () => {
    for (const id of missing) { const it = ITEM[id]; buyItem(id, priceOf(it, false)); }
  };

  return <div className={cx('grid grid-cols-1 gap-4', !compact && 'md:grid-cols-[260px_1fr]')}>
    <div className="min-w-0">
      <div className="brut bg-card hard relative overflow-hidden">
        <div className="absolute inset-0 stripes" />
        <div className="relative flex items-center justify-center h-[300px]">
          {view === 'cuerpo' ? <Avatar dna={dna} crop="full" size={170} frame={false} className="bob" /> : <Car dna={dna} level={level} size={120} />}
        </div>
        <div className="relative flex border-t-2 border-line">
          {(['cuerpo', 'coche'] as const).map((v) => <button key={v} onClick={() => setView(v)} className={cx('flex-1 mono text-[11px] py-2', view === v ? 'bg-accent text-accentInk' : 'bg-card')}>{v === 'cuerpo' ? 'Avatar' : 'Coche'}</button>)}
        </div>
      </div>
      <div className="mt-3"><Label className="mb-1.5">Así se verá en cada juego</Label><AdaptStrip dna={dna} level={level} /></div>
    </div>
    <div className="min-w-0">
      <Tabs value={cat} onChange={setCat} items={CATS} className="mb-3" />
      {cat === 'ia' && <div className="brut bg-card p-3 mb-3">
        <div className="font-display font-black uppercase mb-1 flex items-center gap-2"><Wand2 size={18} /> La IA elige las piezas</div>
        <p className="font-serif text-[15px] text-ink2 mb-2">Descríbete (o cómo quieres ser) y la IA monta el avatar con piezas del catálogo. Nunca falla: el resultado siempre se puede animar y usar en todos los juegos.</p>
        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={600} rows={3} placeholder="Ej.: pelo rizado castaño, gafas redondas, barba, sudadera roja y gorra" className="w-full brut bg-bg2 p-2 font-serif text-[15px] mb-2" aria-label="Descripción del avatar" />
        <div className="flex flex-wrap gap-2">
          <Btn onClick={runAI} disabled={busy}><Sparkles size={16} />{busy ? 'Eligiendo…' : 'Que la IA elija'}</Btn>
          {sample && canImg && <>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
            <Btn kind="ghost" onClick={() => fileRef.current?.click()}><Camera size={16} />{photo ? 'Foto lista' : 'Desde una foto'}</Btn>
          </>}
          <Btn kind="ghost" onClick={surprise}><Shuffle size={16} />Sorpréndeme</Btn>
        </div>
        {photo && <p className="mono text-[10px] text-ink2 mt-2">La foto solo se usa para elegir piezas; no se guarda.</p>}
        {!sample && <p className="mono text-[10px] text-ink2 mt-2">Modo local: elección por palabras clave. En claude.ai la elige Claude.</p>}
        {notes.length > 0 && <ul className="mt-2 font-serif text-[14px] list-disc pl-5">{notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
      </div>}
      {cat === 'cara' && <>
        <Swatches label="Piel" colors={SKIN} value={dna.skin} onPick={(i) => set({ ...dna, skin: i })} />
        <Label className="mb-1.5">Ojos</Label><ItemGrid slot="eyes" dna={dna} set={set} owned={owned} />
        <Label className="mb-1.5">Cejas</Label><ItemGrid slot="brows" dna={dna} set={set} owned={owned} />
        <Label className="mb-1.5">Boca</Label><ItemGrid slot="mouth" dna={dna} set={set} owned={owned} />
        <Label className="mb-1.5">Detalles de la cara</Label><ItemGrid slot="extra" dna={dna} set={set} owned={owned} />
      </>}
      {cat === 'pelo' && <><Swatches label="Color" colors={HAIR_C} value={dna.hairColor} onPick={(i) => set({ ...dna, hairColor: i })} /><ItemGrid slot="hair" dna={dna} set={set} owned={owned} /></>}
      {cat === 'ropa' && <>
        <Label className="mb-1.5">Arriba</Label><ItemGrid slot="top" dna={dna} set={set} owned={owned} />
        <Swatches label="Color principal" colors={CLOTH} value={dna.topColor} onPick={(i) => set({ ...dna, topColor: i })} />
        <Swatches label="Color secundario" colors={CLOTH} value={dna.top2} onPick={(i) => set({ ...dna, top2: i })} />
        <Label className="mb-1.5">Abajo</Label><ItemGrid slot="bottom" dna={dna} set={set} owned={owned} />
        <Swatches label="Color" colors={CLOTH} value={dna.bottomColor} onPick={(i) => set({ ...dna, bottomColor: i })} />
        <Label className="mb-1.5">Calzado</Label><ItemGrid slot="shoes" dna={dna} set={set} owned={owned} />
        <Swatches label="Color" colors={CLOTH} value={dna.shoesColor} onPick={(i) => set({ ...dna, shoesColor: i })} />
      </>}
      {cat === 'acc' && <>
        <Label className="mb-1.5">Cabeza</Label><ItemGrid slot="hat" dna={dna} set={set} owned={owned} />
        <Swatches label="Color" colors={CLOTH} value={dna.hatColor} onPick={(i) => set({ ...dna, hatColor: i })} />
        <Label className="mb-1.5">Gafas</Label><ItemGrid slot="glasses" dna={dna} set={set} owned={owned} />
        <Label className="mb-1.5">Complemento</Label><ItemGrid slot="acc" dna={dna} set={set} owned={owned} />
      </>}
      {cat === 'coche' && <>
        <Label className="mb-1.5">Carrocería</Label><ItemGrid slot="carBody" dna={dna} set={set} owned={owned} carry={(d, id) => ({ ...d, car: { ...d.car, body: id } })} />
        <Swatches label="Pintura" colors={PAINT} value={dna.car.paint} onPick={(i) => set({ ...dna, car: { ...dna.car, paint: i } })} />
        <Swatches label="Segundo color" colors={PAINT} value={dna.car.paint2} onPick={(i) => set({ ...dna, car: { ...dna.car, paint2: i } })} />
        <Label className="mb-1.5">Vinilo</Label><ItemGrid slot="carDecal" dna={dna} set={set} owned={owned} carry={(d, id) => ({ ...d, car: { ...d.car, decal: id } })} />
        <Label className="mb-1.5">Ruedas</Label><ItemGrid slot="carWheels" dna={dna} set={set} owned={owned} carry={(d, id) => ({ ...d, car: { ...d.car, wheels: id } })} />
      </>}
      {cat === 'marco' && <><Swatches label="Fondo" colors={BG} value={dna.bg} onPick={(i) => set({ ...dna, bg: i })} /><ItemGrid slot="frame" dna={dna} set={set} owned={owned} /></>}

      {missing.length > 0 && <div className="brut bg-mostaza text-[#131210] p-3 mb-3">
        <div className="mono text-[11px] mb-1">TE LO ESTÁS PROBANDO</div>
        <div className="flex flex-wrap gap-2 mb-2">{missing.map((id) => <span key={id} className="inline-flex items-center gap-1.5 bg-[#FFF6EC] border-2 border-[#131210] px-2 py-1 text-[12px] font-serif">{ITEM[id].name} <RarityPill id={id} /> <Price {...priceOf(ITEM[id], false)} size={12} /></span>)}</div>
        <Btn kind="ghost" onClick={buyMissing} className="!bg-[#FFF6EC] !text-[#131210]">Comprar lo que falta</Btn>
      </div>}
      <div className="sticky bottom-[84px] z-10 pt-2">
        <Btn onClick={() => onSave(dna)} disabled={missing.length > 0} className="w-full">{saveLabel}</Btn>
      </div>
    </div>
  </div>;
}
