// Duelo en directo: ventana para elegir juego y rival, pantalla de búsqueda/espera e invitaciones que llegan.
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Swords, X, Users } from 'lucide-react';
import { useStore, isUnlocked, friendsOf, isActive, allMsgs, getState, DUEL_ENTRY, playerById } from '../lib/store';
import { useDuel, quickDuel, inviteFriend, acceptInvite, cancelDuel, closeDuelSheet, dismissInvite, inviteSeen, canDuelOnline, DUEL_GAMES, INVITE_MS, DuelRival } from '../lib/duel';
import { GAME } from '../lib/games';
import { Sheet, Btn, Avatar, Label, BotTag, Price, cx } from '../components/ui';
import { Cover } from '../components/Cover';
import { Nav } from '../components/shell';
import { GAME_NAME, parseMesa } from '../casino/Invite';

export function DuelSheet() {
  const d = useDuel(); const me = useStore((s) => s.me); const w = useStore((s) => s.wallet);
  const friends = useStore((s) => friendsOf(s).filter((p) => !p.bot).sort((a, b) => Number(isActive(b, s)) - Number(isActive(a, s))));
  const active = useStore((s) => friendsOf(s).filter((p) => isActive(p, s)).map((p) => p.uid).join(','));
  const games = DUEL_GAMES.filter((g) => isUnlocked(g));
  const [game, setGame] = useState(games[0] || DUEL_GAMES[0]);
  const [pickFriend, setPickFriend] = useState(false);
  const friend = d.sheet?.friend;
  useEffect(() => { setPickFriend(false); }, [!!d.sheet]);
  if (!me || !w) return null;
  const online = canDuelOnline(); const poor = w.coins < DUEL_ENTRY;
  return <Sheet open={!!d.sheet} onClose={closeDuelSheet} title={friend ? `Duelo contra ${friend.nick}` : 'Duelo en directo'}>
    <p className="font-serif text-ink2 mb-3">Jugáis a la vez la misma partida y veis los puntos del otro en vivo. Entrada <Price coins={DUEL_ENTRY} />: quien gane se lleva <Price coins={DUEL_ENTRY * 2} />.</p>
    <Label>Elige juego</Label>
    <div className="grid grid-cols-5 gap-1.5 mt-1 mb-4">{DUEL_GAMES.map((g) => { const ok = games.includes(g); return <button key={g} disabled={!ok} onClick={() => setGame(g)} className={cx('brut p-0.5 lift relative', game === g ? 'bg-accent' : 'bg-card', !ok && 'opacity-35')}>
      <Cover id={g} dna={me.dna} level={me.level} px={90} className="" /><div className="mono text-[8px] mt-0.5 truncate">{GAME[g].name}</div>
      {!ok && <div className="absolute inset-0 flex items-center justify-center mono text-[9px] bg-black/40 text-white">NIVEL {GAME[g].unlockLevel}</div>}
    </button>; })}</div>
    {poor && <div className="brut bg-card p-2 mb-3 mono text-[11px]">Te faltan monedas: necesitas {DUEL_ENTRY} para entrar.</div>}
    {friend ? <Btn className="w-full" disabled={poor || !online} onClick={() => { closeDuelSheet(); inviteFriend(friend, game); }}><Swords size={16} />Retar a {friend.nick} ahora</Btn>
      : !pickFriend ? <div className="flex flex-col gap-2">
        <Btn disabled={poor} onClick={() => { closeDuelSheet(); quickDuel(game); }}><Zap size={16} />Duelo rápido</Btn>
        <div className="mono text-[10px] text-ink2 -mt-1 mb-1 text-center">{online ? 'Te emparejamos con quien esté buscando. Si en 20 s no hay nadie, juegas contra un bot.' : 'Sin conexión con el servidor: jugarás contra un bot.'}</div>
        {online && <Btn kind="ghost" disabled={poor} onClick={() => setPickFriend(true)}><Users size={16} />Retar a un amigo</Btn>}
      </div>
      : <div>
        <div className="flex items-center justify-between mb-1"><Label>¿A quién?</Label><button className="mono text-[11px] text-accent" onClick={() => setPickFriend(false)}>Volver</button></div>
        {!friends.length && <p className="font-serif text-ink2">Aún no tienes amigos. Añádelos con su código en Amigos.</p>}
        <div className="flex flex-col gap-1.5 max-h-[40vh] overflow-y-auto">{friends.map((p) => <button key={p.uid} onClick={() => { closeDuelSheet(); inviteFriend({ uid: p.uid, nick: p.nick, dna: p.dna, level: p.level }, game); }} className="brut bg-card p-2 flex items-center gap-3 text-left lift">
          <Avatar dna={p.dna} size={36} /><div className="flex-1 min-w-0"><div className="font-display font-black truncate">{p.nick}</div><div className="mono text-[10px] text-ink2">Nivel {p.level}{active.split(',').includes(p.uid) ? ' · ' : ''}{active.split(',').includes(p.uid) && <span className="text-[#22C55E]">● ACTIVO</span>}</div></div><Swords size={18} />
        </button>)}</div>
        <p className="mono text-[10px] text-ink2 mt-2">Le llega un aviso al móvil y tiene 2 minutos para entrar.</p>
      </div>}
  </Sheet>;
}

// Capa global: búsqueda, espera, invitaciones y salto a la partida cuando empieza el duelo
const MESA_MS = 15 * 60000;
const mesaSeen = (id: string) => { try { return localStorage.getItem('kgh.mesa.' + id) === '1'; } catch { return false; } };
const mesaDismiss = (id: string) => { try { localStorage.setItem('kgh.mesa.' + id, '1'); } catch { /* */ } };
export function DuelLayer({ toPlay, hashInvite, clearHash, openMesa }: { toPlay: (p: any) => void; hashInvite: { room: string; game: string } | null; clearHash: () => void; openMesa: (mesa: string) => void }) {
  const d = useDuel(); const me = useStore((s) => s.me);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const k = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(k); }, []);
  // empieza: a jugar
  useEffect(() => { if (d.phase === 'listo' && d.seed !== undefined) toPlay({ game: d.game, seed: d.seed, ctx: { type: 'duel', room: d.room, rival: d.rival?.uid || '' } }); }, [d.phase, d.seed]);
  // invitación entrante (mensaje «duelo» de hace menos de 2 minutos que no has visto)
  const myUid = useStore((s) => s.backend?.uid || s.me?.uid);
  const inv = useStore((s) => allMsgs(s).filter((m) => m.k === 'duelo' && m.to === myUid && s.now - m.at < INVITE_MS + 30000).slice(-1)[0]);
  let invite: { room: string; game: string; from?: DuelRival; at?: number } | null = null;
  if (hashInvite && !inviteSeen(hashInvite.room)) invite = { ...hashInvite };
  else if (inv && Date.now() - inv.at < INVITE_MS) { const [room, game] = inv.v.split('|'); if (room && !inviteSeen(room) && GAME[game]) { const p = playerById(inv.from); invite = { room, game, at: inv.at, from: p ? { uid: p.uid, nick: p.nick, dna: p.dna, level: p.level } : { uid: inv.from, nick: 'Un amigo', dna: undefined, level: 1 } }; } }
  if (hashInvite && !invite?.from) { const m = allMsgs(getState()).find((x) => x.k === 'duelo' && x.v.startsWith(hashInvite.room + '|')); const p = m && playerById(m.from); if (p && invite) invite.from = { uid: p.uid, nick: p.nick, dna: p.dna, level: p.level }; }
  // invitación a una mesa (póker, parchís o bingo) de hace menos de 15 minutos
  const allM = useStore((s) => allMsgs(s));
  const minv = allM.filter((m) => m.k === 'mesa' && m.to === myUid && now - m.at < MESA_MS && !mesaSeen(m.id)).slice(-1)[0];
  const mi = minv ? parseMesa(minv.v.split('|')[1] || '') : null;
  const mfrom = minv ? playerById(minv.from) : undefined;
  if (!me) return null;
  const busy = d.phase === 'buscando' || d.phase === 'esperando';
  const left = d.until ? Math.max(0, Math.ceil((d.until - now) / 1000)) : 0;
  return <>
    <AnimatePresence>{busy && <motion.div key="busy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center p-5" style={{ background: 'radial-gradient(120% 70% at 50% 30%, #3b1d6e 0%, #1a1036 60%, #0f0a22 100%)' }}>
      <div className="w-full max-w-[360px] text-center text-[#FFF6EC]">
        <div className="mono text-[11px] text-[#C9A7E8]">DUELO EN DIRECTO · {GAME[d.game]?.name}</div>
        <div className="relative w-[200px] h-[200px] mx-auto my-6">
          {[0, 1, 2].map((i) => <motion.div key={i} className="absolute inset-0 rounded-full border-4 border-[#0EA5B7]" initial={{ scale: 0.4, opacity: 0.8 }} animate={{ scale: 1.25, opacity: 0 }} transition={{ duration: 2.1, repeat: Infinity, delay: i * 0.7 }} />)}
          <div className="absolute inset-0 flex items-center justify-center gap-2">
            <Avatar dna={me.dna} size={64} />
            {d.rival && <><span className="font-display font-black text-[22px] text-[#F5C542]">VS</span><Avatar dna={d.rival.dna} size={64} /></>}
          </div>
        </div>
        <div className="font-display font-black uppercase text-[26px] leading-none">{d.phase === 'buscando' ? 'Buscando rival…' : d.mode === 'amigo' ? `Esperando a ${d.rival?.nick || 'tu amigo'}…` : 'Entrando al duelo…'}</div>
        <div className="mono text-[12px] text-[#EDE7D8] mt-2 tabular-nums">{d.phase === 'buscando' ? `${left} s · si no aparece nadie, juegas contra un bot` : d.mode === 'amigo' ? `Le ha llegado el aviso · ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : ''}</div>
        <button onClick={cancelDuel} className="mt-6 mono text-[12px] border-2 border-[#EDE7D8] px-4 py-2 rounded-full inline-flex items-center gap-1"><X size={14} />Cancelar</button>
      </div>
    </motion.div>}</AnimatePresence>
    <Sheet open={!!invite && !busy && d.phase !== 'jugando' && d.phase !== 'listo'} onClose={() => { if (invite) dismissInvite(invite.room); clearHash(); }} title="¡Te retan a un duelo!">
      {invite && <div>
        <div className="flex items-center gap-3 mb-3">
          {invite.from?.dna ? <Avatar dna={invite.from.dna} size={64} /> : null}
          <div className="min-w-0"><div className="font-display font-black uppercase text-[22px] leading-none truncate">{invite.from?.nick || 'Un amigo'}</div>
            <div className="mono text-[11px] text-ink2 mt-1">{GAME[invite.game]?.name} · en directo, ahora mismo</div>
            {invite.at && <div className="mono text-[10px] text-ink2 tabular-nums">Caduca en {Math.max(0, Math.ceil((invite.at + INVITE_MS - now) / 1000))} s</div>}</div>
        </div>
        <p className="font-serif text-ink2 mb-3">Entrada <Price coins={DUEL_ENTRY} />. Quien gane se lleva <Price coins={DUEL_ENTRY * 2} />.</p>
        <div className="flex gap-2">
          <Btn className="flex-1" onClick={() => { const i = invite!; clearHash(); acceptInvite(i.room, i.game, i.from); }}><Swords size={16} />Aceptar</Btn>
          <Btn kind="ghost" onClick={() => { dismissInvite(invite!.room); clearHash(); }}>Ahora no</Btn>
        </div>
      </div>}
    </Sheet>
    <Sheet open={!!minv && !!mi && !invite && !busy && d.phase !== 'jugando' && d.phase !== 'listo'} onClose={() => { if (minv) { mesaDismiss(minv.id); setNow(Date.now()); } }} title="¡Te invitan a una mesa!">
      {minv && mi && <div>
        <div className="flex items-center gap-3 mb-3">
          {mfrom ? <Avatar dna={mfrom.dna} size={64} /> : null}
          <div className="min-w-0"><div className="font-display font-black uppercase text-[22px] leading-none truncate">{mfrom?.nick || 'Un amigo'}</div>
            <div className="mono text-[11px] text-ink2 mt-1">Te invita a jugar al {GAME_NAME[mi.game]} · {mi.id ? 'mesa privada' : 'su mesa'}</div></div>
        </div>
        <div className="flex gap-2">
          <Btn className="flex-1" onClick={() => { mesaDismiss(minv.id); openMesa(minv.v.split('|')[1]); setNow(Date.now()); }}><Users size={16} />Ir a la mesa</Btn>
          <Btn kind="ghost" onClick={() => { mesaDismiss(minv.id); setNow(Date.now()); }}>Ahora no</Btn>
        </div>
      </div>}
    </Sheet>
    <DuelSheet />
  </>;
}
