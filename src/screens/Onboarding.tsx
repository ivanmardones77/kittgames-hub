import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { DNA, randomDNA, DEFAULT_DNA } from '../lib/avatar/dna';
import { Editor } from './Editor';
import { Avatar, Btn, Label, Car } from '../components/ui';
import { Logo } from '../components/shell';
import { createProfile, useStore } from '../lib/store';
import { hashStr } from '../lib/rng';

const DEMO = [11, 23, 37, 41, 58, 63, 77].map((s) => randomDNA(hashStr('demo' + s), false));

export function Onboarding() {
  const [step, setStep] = useState(0);
  const [dna, setDna] = useState<DNA>(DEFAULT_DNA);
  const [nick, setNick] = useState('');
  const mode = useStore((s) => s.backend?.mode);
  const ok = nick.trim().length >= 3;
  return <div className="min-h-full grain">
    <div className="max-w-[560px] mx-auto px-4 py-5">
      <div className="flex items-center justify-between mb-6"><Logo /><span className="mono text-[10px] text-ink2">{mode === 'cloud' ? 'COMUNIDAD CONECTADA' : 'MODO LOCAL'} · PASO {step + 1}/3</span></div>
      {step === 0 && <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex -space-x-5 mb-6 overflow-hidden">{DEMO.map((d, i) => <div key={i} className="brut bg-card" style={{ transform: `rotate(${(i % 2 ? 1 : -1) * (2 + i)}deg)` }}><Avatar dna={d} size={72} /></div>)}</div>
        <h1 className="font-display font-black uppercase text-[44px] leading-[0.95] mb-3">Tu avatar juega por ti</h1>
        <p className="font-serif text-[18px] text-ink2 mb-5">Crea tu personaje una vez y úsalo en todos los juegos: corre con él, conduce su coche, salta en su versión pixel y pon su cara en tus fichas. Reta a la comunidad, entra en torneos y viste tu avatar en el Bazar.</p>
        <div className="grid grid-cols-3 gap-2 mb-6">
          {[['Personaje', <Avatar key="a" dna={DEMO[2]} crop="full" pose="run1" size={44} frame={false} />], ['Coche', <Car key="c" dna={DEMO[2]} size={30} />], ['Ficha', <div key="f" className="w-11 h-11 rounded-full border-[3px] border-[#131210] overflow-hidden"><Avatar dna={DEMO[2]} size={44} /></div>]].map(([l, el], i) => (
            <div key={i} className="brut bg-card p-2 flex flex-col items-center gap-1"><div className="h-[70px] flex items-end">{el as any}</div><span className="mono text-[10px]">{l as string}</span></div>
          ))}
        </div>
        <Btn onClick={() => setStep(1)} className="w-full">Crear mi avatar</Btn>
      </motion.div>}
      {step === 1 && <div>
        <h1 className="font-display font-black uppercase text-[30px] leading-none mb-1">Monta tu avatar</h1>
        <p className="font-serif text-ink2 mb-4">Descríbete y deja que la IA elija, o ve pieza a pieza. Lo puedes cambiar cuando quieras.</p>
        <Editor initial={dna} saveLabel="Siguiente" compact onSave={(d) => { setDna(d); setStep(2); }} />
      </div>}
      {step === 2 && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="flex justify-center mb-4"><Avatar dna={dna} crop="full" pose="win" size={130} frame={false} className="bob" /></div>
        <Label className="mb-1">Tu nombre de jugador</Label>
        <input value={nick} onChange={(e) => setNick(e.target.value.replace(/[<>]/g, '').slice(0, 18))} placeholder="Ej.: IvanTurbo" className="w-full brut bg-bg2 p-3 font-display font-black text-2xl mb-1" aria-label="Nombre de jugador" autoFocus />
        <p className="mono text-[10px] text-ink2 mb-5">3 a 18 caracteres. Es lo que verá la comunidad.</p>
        <div className="brut bg-card p-3 mb-5 font-serif text-[15px]">
          Empiezas con <b>600 monedas</b> y <b>30 gemas</b>. Las monedas se ganan jugando y sirven para el Bazar y los torneos. Las gemas desbloquean juegos antes de tiempo y piezas épicas.
        </div>
        <div className="flex gap-2"><Btn kind="ghost" onClick={() => setStep(1)}>Atrás</Btn><Btn disabled={!ok} onClick={() => createProfile(nick, dna)} className="flex-1">Entrar en KITTGAMES HUB</Btn></div>
      </motion.div>}
    </div>
  </div>;
}
