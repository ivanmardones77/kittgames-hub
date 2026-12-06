// Mesas con amigos: invitar a tu mesa (póker, parchís o bingo) y crear mesas privadas.
// Una mesa privada es <juego>-<n>-<id> en el servidor: solo entra quien tiene la invitación o el enlace.
// La invitación llega como mensaje (tarjeta en el chat), ventana en la app y aviso al móvil (#mesa=...).
import React, { useState } from 'react';
import { UserPlus, Check, Link2, Lock } from 'lucide-react';
import { useStore, friendsOf, isActive, getState, toast } from '../lib/store';
import { serverBase } from '../lib/server';
import { Sheet, Btn, Avatar } from '../components/ui';

export const GAME_NAME: Record<string, string> = { poker: 'póker', parchis: 'parchís', bingo: 'bingo' };
export const newMesaId = () => Array.from(crypto.getRandomValues(new Uint8Array(10))).map((b) => (b % 36).toString(36)).join('');
export function parseMesa(mesa: string): { game: string; n: number; id: string | null; key: string } | null {
  const m = String(mesa || '').match(/^(poker|parchis|bingo)-([1-9])(?:-([a-z0-9]{6,24}))?$/); if (!m) return null;
  return { game: m[1], n: Number(m[2]), id: m[3] || null, key: m[3] ? `${m[2]}-${m[3]}` : m[2] };
}
export const canInvite = () => !!serverBase();

export async function inviteToMesa(to: string, mesa: string) {
  const b = serverBase(); const uid = getState().backend?.uid; if (!b || !uid) return false;
  try {
    const r = await fetch(b + '/api/social/mesa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid, key: localStorage.getItem('kgh.key') || '', to, mesa }) });
    return r.ok;
  } catch { return false; }
}

export function InviteSheet({ open, onClose, mesa, here }: { open: boolean; onClose: () => void; mesa: string; here?: string[] }) {
  const friends = useStore((s) => friendsOf(s).filter((p) => !p.bot).sort((a, b) => Number(isActive(b, s)) - Number(isActive(a, s))));
  const act = useStore((s) => friendsOf(s).filter((p) => isActive(p, s)).map((p) => p.uid).join(','));
  const [sent, setSent] = useState<Record<string, 'ok' | 'err' | 'busy'>>({});
  const info = parseMesa(mesa);
  const link = (typeof location !== 'undefined' ? location.origin + location.pathname : '') + '#mesa=' + mesa;
  const go = async (uid: string) => { setSent((x) => ({ ...x, [uid]: 'busy' })); const ok = await inviteToMesa(uid, mesa); setSent((x) => ({ ...x, [uid]: ok ? 'ok' : 'err' })); if (!ok) toast('No se ha podido enviar la invitación', 'warn'); };
  return <Sheet open={open} onClose={onClose} title={`Invita a tu mesa de ${GAME_NAME[info?.game || ''] || 'juego'}`}>
    {!canInvite() ? <p className="font-serif text-ink2">Las mesas con amigos necesitan la conexión con el servidor (la web en Cloudflare).</p> : <>
      <p className="font-serif text-ink2 mb-3">{info?.id ? <><Lock size={13} className="inline -mt-0.5" /> Mesa privada: solo entra quien invites. </> : ''}Les llega un mensaje y un aviso al móvil. Los asientos libres los ocupan bots hasta que lleguen.</p>
      {!friends.length && <p className="font-serif text-ink2 mb-3">Aún no tienes amigos. Añádelos con su código en Amigos, o mándales el enlace.</p>}
      <div className="flex flex-col gap-1.5 max-h-[42vh] overflow-y-auto mb-3">{friends.map((p) => { const st = sent[p.uid]; const sat = here?.includes(p.uid); return <div key={p.uid} className="brut bg-card p-2 flex items-center gap-3">
        <Avatar dna={p.dna} size={36} /><div className="flex-1 min-w-0"><div className="font-display font-black truncate">{p.nick}</div><div className="mono text-[10px] text-ink2">{sat ? 'Ya está en la mesa' : act.split(',').includes(p.uid) ? <span className="text-[#16A34A]">● Activo ahora</span> : `Nivel ${p.level}`}</div></div>
        <Btn kind={st === 'ok' || sat ? 'ghost' : 'primary'} className="!min-h-[36px] !px-3 !text-[12px]" disabled={st === 'busy' || st === 'ok' || sat} onClick={() => go(p.uid)}>{st === 'ok' ? <><Check size={14} />Invitado</> : <><UserPlus size={14} />Invitar</>}</Btn>
      </div>; })}</div>
      <Btn kind="ghost" className="w-full" onClick={async () => { try { await navigator.clipboard.writeText(link); toast('Enlace copiado: mándaselo a quien quieras'); } catch { toast(link); } }}><Link2 size={16} />Copiar enlace de la mesa</Btn>
    </>}
  </Sheet>;
}

// Botón «Invitar» para la cabecera de una mesa
export function InviteButton({ mesa, here, className = '' }: { mesa: string; here?: string[]; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!canInvite()) return null;
  return <>
    <button onClick={() => setOpen(true)} className={'flex items-center gap-1.5 rounded-full bg-[#F97316] text-white border-2 border-[#131210] px-3 h-9 mono text-[11px] shadow-[2px_2px_0_#131210] ' + className} aria-label="Invitar amigos a esta mesa"><UserPlus size={15} />Invitar</button>
    <InviteSheet open={open} onClose={() => setOpen(false)} mesa={mesa} here={here} />
  </>;
}
