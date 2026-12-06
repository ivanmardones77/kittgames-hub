// Avisos: la pregunta en buen momento («¿Te aviso cuando te conteste?») y el apartado de Ajustes.
import React, { useState } from 'react';
import { Bell, BellOff, Share, PlusSquare, Send } from 'lucide-react';
import { useStore, avisos } from '../lib/store';
import { PushPrefs } from '../lib/push';
import { Sheet, Btn, H, cx } from '../components/ui';

function IOSHelp() {
  return <div className="brut bg-bg2 p-3 font-serif text-[14px]">
    <div className="font-display font-black uppercase text-[15px] mb-2">En iPhone, primero añádela al inicio</div>
    <ol className="flex flex-col gap-2">
      <li className="flex items-center gap-2"><span className="mono text-[11px] w-5">1</span>Pulsa <Share size={16} className="inline" /> <b>Compartir</b> en la barra de Safari.</li>
      <li className="flex items-center gap-2"><span className="mono text-[11px] w-5">2</span>Elige <PlusSquare size={16} className="inline" /> <b>Añadir a pantalla de inicio</b>.</li>
      <li className="flex items-center gap-2"><span className="mono text-[11px] w-5">3</span>Abre KITTGAMES desde su icono y activa los avisos.</li>
    </ol>
  </div>;
}

export function AskPush() {
  const open = useStore((s) => s.askPush);
  const sup = avisos.support();
  const [busy, setBusy] = useState(false);
  return <Sheet open={open} onClose={avisos.later} title="¿Te avisamos?">
    <div className="flex items-start gap-3 mb-4">
      <div className="w-12 h-12 brut bg-accent text-accentInk flex items-center justify-center shrink-0"><Bell size={24} /></div>
      <p className="font-serif text-[15px]">Te avisamos aunque no estés jugando cuando un amigo te escriba, te rete, conteste tu reto, supere tu récord o hablen en tu club.</p>
    </div>
    {sup === 'ios-install' ? <IOSHelp /> : <Btn className="w-full !min-h-[52px]" disabled={busy} onClick={async () => { setBusy(true); await avisos.enable(); setBusy(false); avisos.later(); }}><Bell size={18} />Sí, avísame</Btn>}
    <button onClick={avisos.later} className="w-full mt-3 mono text-[12px] text-ink2 py-2">Ahora no</button>
  </Sheet>;
}

const LABELS: [keyof PushPrefs, string, string][] = [
  ['msgs', 'Mensajes', 'Cuando un amigo te escribe o te manda un sticker'],
  ['retos', 'Retos', 'Te retan, contestan tu reto o ganas uno'],
  ['amigos', 'Amigos', 'Alguien te añade con tu código'],
  ['records', 'Récords', 'Un amigo supera tu récord en un juego'],
  ['club', 'Chat del club', 'Mensajes en el chat de tu club (en clubs grandes, como mucho uno cada 30 min)'],
];

export function AvisosSettings() {
  useStore((s) => s.now); // se repinta con el resto de la app
  const sup = avisos.support(); const perm = avisos.permission(); const saved = avisos.saved();
  const [busy, setBusy] = useState(false);
  const on = saved.on && perm === 'granted';
  const run = async (f: () => Promise<any>) => { setBusy(true); try { await f(); } finally { setBusy(false); } };
  return <>
    <H n="03">Avisos</H>
    <div className="brut bg-card p-3 mb-6">
      {sup === 'no-server' && <p className="font-serif text-[14px] text-ink2">Los avisos con la app cerrada funcionan en la web <b>kittgames-hub.ivan-mardones.workers.dev</b>. Aquí, en claude.ai, solo salen dentro de la app.</p>}
      {sup === 'unsupported' && <p className="font-serif text-[14px] text-ink2">Este navegador no admite avisos. Prueba con Chrome, Edge, Firefox o Safari actualizados.</p>}
      {sup === 'ios-install' && <IOSHelp />}
      {sup === 'ok' && <>
        <div className="flex items-center gap-3 mb-3">
          <div className={cx('w-11 h-11 brut flex items-center justify-center shrink-0', on ? 'bg-[#1F6B45] text-white' : 'bg-bg2')}>{on ? <Bell size={20} /> : <BellOff size={20} />}</div>
          <div className="flex-1 font-serif text-[14px]">{on ? 'Activados en este dispositivo. Te llegan aunque no estés jugando.' : perm === 'denied' ? 'Bloqueados en este navegador. Para activarlos, pulsa el candado junto a la dirección de la web y permite las notificaciones.' : 'Desactivados. Actívalos para enterarte de mensajes y retos aunque no estés jugando.'}</div>
        </div>
        {perm !== 'denied' && (on
          ? <div className="flex gap-2 mb-3"><Btn kind="ghost" disabled={busy} onClick={() => run(avisos.test)}><Send size={15} />Probar aviso</Btn><Btn kind="ghost" disabled={busy} onClick={() => run(avisos.disable)}><BellOff size={15} />Desactivar</Btn></div>
          : <Btn className="w-full mb-3" disabled={busy} onClick={() => run(() => avisos.enable())}><Bell size={16} />Activar avisos</Btn>)}
        <div className="flex flex-col gap-1.5">{LABELS.map(([k, t, d]) => <label key={k} className={cx('flex items-center gap-3 brut px-2.5 py-2', !on && 'opacity-50')}>
          <input type="checkbox" className="w-5 h-5 accent-[rgb(var(--accent))]" disabled={!on || busy} checked={saved.prefs[k]} onChange={(e) => run(() => avisos.prefs({ ...saved.prefs, [k]: e.target.checked }))} />
          <span className="flex-1"><span className="font-display font-black block leading-tight">{t}</span><span className="mono text-[10px] text-ink2">{d}</span></span>
        </label>)}</div>
      </>}
    </div>
  </>;
}
