// AMIGOS Y RIVALES: tu ficha, tu código para compartir, pegar el de un amigo, la lista con quién está activo,
// el cara a cara de retos con cada uno, el ranking entre amigos y tu gran rival.
import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Share2, ClipboardPaste, UserPlus, Swords, Check, ChevronRight, Crown, UserMinus, MessageCircle, Send, Bell, Smile, Zap, Users } from 'lucide-react';
import { openDuelSheet, acceptInvite, inviteSeen, INVITE_MS } from '../lib/duel';
import { GAME_NAME, parseMesa } from '../casino/Invite';
import { PlayChalButton, BetTag, BetChips } from './Bets';
import { useStore, friendsOf, myCode, headToHead, findByCode, addFriend, removeFriend, isActive, friendsBoard, bigRival, allPlayers, isFriend, challengeViews, toast, ChalView, FriendMetric, messagesWith, unreadFrom, unreadTotal, openChat, sendMessage, notifPermission, enableNotifications, avisos, playerById, tickNow, joinClub } from '../lib/store';
import { FRASES } from '../lib/model';
import { PublicProfile } from '../lib/model';
import { fmtCode, parseCode, inviteLink } from '../lib/friends';
import { GAME, PLAYABLES } from '../lib/games';
import { BG, ITEM } from '../lib/avatar/catalog';
import { Avatar, Btn, BotTag, Sheet, Tabs, cx, Sticker } from '../components/ui';
import { Cover } from '../components/Cover';
import { Nav } from '../components/shell';
import { fmt, newSeed } from '../lib/rng';

type Tab = 'amigos' | 'ranking' | 'retos';
const ago = (now: number, at: number) => { const m = Math.max(0, Math.round((now - at) / 60000)); return m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };

export function Friends({ go, p }: { go: (n: Nav) => void; p?: { code?: string; tab?: Tab; chat?: string } }) {
  const me = useStore((s) => s.me)!; const now = useStore((s) => s.now);
  const friends = useStore((s) => friendsOf(s));
  const chals = useStore((s) => challengeViews(s));
  const rival = useStore((s) => bigRival(s));
  const board = useStore((s) => friendsBoard('liga', s));
  const [tab, setTab] = useState<Tab>(p?.tab || 'amigos');
  const [retar, setRetar] = useState<PublicProfile | null>(null); const [retBet, setRetBet] = useState(0);
  const chatWith = useStore((s) => s.chatWith);
  const unread = useStore((s) => unreadTotal(s));
  const perm = useStore(() => notifPermission());
  const showBell = useStore(() => { const sup = avisos.support(); return sup === 'ok' || sup === 'ios-install' ? !avisos.saved().on && perm !== 'denied' : perm === 'default'; });
  useEffect(() => { if (p?.chat) openChat(p.chat); return () => openChat(null); }, [p?.chat]);
  const fids = new Set(friends.map((f) => f.uid));
  const vsFriends = chals.filter((v) => v.rival && fids.has(v.rival.uid));
  const won = vsFriends.filter((v) => v.status === 'win').length; const lost = vsFriends.filter((v) => v.status === 'lose').length;
  const toPlay = vsFriends.filter((v) => v.status === 'toplay').length;
  const myPos = board.findIndex((r) => r.p.uid === me.uid) + 1;

  return <div className="max-w-[560px] mx-auto px-3 pb-28 pt-3">
    {/* Tu ficha */}
    <div className="brut hard overflow-hidden mb-3 relative text-[#131210]" style={{ background: BG[me.dna.bg] }}>
      <div className="absolute inset-0 stripes opacity-60" />
      <div className="relative flex items-end gap-3 px-3 pt-3">
        <Avatar dna={me.dna} crop="full" size={92} frame={false} className="bob -mb-1" />
        <div className="flex-1 min-w-0 pb-3">
          <div className="mono text-[10px]">AMIGOS Y RIVALES</div>
          <div className="font-display font-black uppercase text-[26px] leading-none truncate">{me.nick}</div>
          <div className="mono text-[11px] mt-0.5">Nivel {me.level} · {ITEM[me.title]?.name || 'Jugador'}</div>
        </div>
      </div>
      <div className="relative grid grid-cols-4 border-t-2 border-[#131210] bg-[#FFF6EC]/85 text-center">
        {[[friends.length, 'Amigos'], [won, 'Ganados'], [lost, 'Perdidos'], [friends.length ? `${myPos}º` : '—', 'Ranking']].map(([v, l], i) => (
          <div key={i} className={cx('py-2', i > 0 && 'border-l-2 border-[#131210]')}><div className="font-display font-black text-[22px] leading-none">{v}</div><div className="mono text-[9px] mt-0.5">{l}</div></div>
        ))}
      </div>
    </div>

    {showBell && friends.length > 0 && <button onClick={enableNotifications} className="w-full brut bg-mostaza text-[#131210] p-2.5 mb-3 flex items-center gap-2 text-left lift">
      <Bell size={20} /><span className="flex-1 font-serif text-[14px]">Activa los avisos para enterarte de los mensajes y retos de tus amigos</span><span className="mono text-[11px] underline">Activar</span>
    </button>}

    <AddFriend initial={p?.code} />

    <Tabs value={tab} onChange={setTab} className="mb-3 mt-5" items={[{ id: 'amigos', label: `Amigos · ${friends.length}`, badge: unread }, { id: 'ranking', label: 'Ranking' }, { id: 'retos', label: 'Retos', badge: toPlay }]} />

    {tab === 'amigos' && <>
      {friends.length === 0 ? <Suggested /> : <div className="flex flex-col gap-2">
        {[...friends].sort((a, b) => unreadFrom(b.uid) - unreadFrom(a.uid) || Number(isActive(b)) - Number(isActive(a)) || headToHead(b.uid).toplay - headToHead(a.uid).toplay || (b.updatedAt || 0) - (a.updatedAt || 0)).map((f) => <FriendRow key={f.uid} f={f} now={now} go={go} onRetar={() => setRetar(f)} />)}
      </div>}
      {friends.length > 0 && <div className="mt-6"><Suggested compact /></div>}
    </>}
    {tab === 'ranking' && <FriendRanking go={go} />}
    {tab === 'retos' && <FriendChallenges rival={rival} views={vsFriends} go={go} onRetar={setRetar} />}

    <Sheet open={!!retar} onClose={() => setRetar(null)} title={retar ? `Retar a ${retar.nick}` : ''}>
      <p className="font-serif text-ink2 text-[14px] mb-3">Juegas tú primero. {retar?.nick} jugará la misma partida y gana quien haga más puntos.</p>
      <BetChips value={retBet} onChange={setRetBet} className="mb-3" />
      <div className="grid grid-cols-3 gap-2">{PLAYABLES.filter((g) => !g.src).map((g) => <button key={g.id} onClick={() => { const r = retar!; setRetar(null); go({ s: 'play', p: { game: g.id, seed: newSeed(), ctx: { type: 'chal-send', to: r.uid, msg: retBet ? `Me juego ${retBet} monedas` : '¿Lo superas?', bet: retBet } } }); }} className="brut bg-card p-1 lift text-left">
        <Cover id={g.id} dna={me.dna} level={me.level} px={120} className="" />
        <div className="mono text-[10px] mt-1 truncate">{g.name}</div>
        {retar?.best[g.id] && <div className="mono text-[9px] text-ink2">su mejor: {fmt(retar.best[g.id].s)}</div>}
      </button>)}</div>
    </Sheet>
    <ChatSheet uid={chatWith} onClose={() => openChat(null)} onRetar={(f) => { openChat(null); setRetar(f); }} />
  </div>;
}

// Conversación con un amigo: mensajes, frases rápidas y stickers.
function ChatSheet({ uid, onClose, onRetar }: { uid: string | null; onClose: () => void; onRetar: (p: PublicProfile) => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!;
  const f = useStore((s) => (uid ? playerById(uid, s) : undefined), [uid]);
  const msgs = useStore((s) => (uid ? messagesWith(uid, s) : []), [uid]);
  const active = useStore((s) => (f ? isActive(f, s) : false), [uid]);
  const [txt, setTxt] = useState(''); const [panel, setPanel] = useState<'frases' | 'stickers' | null>(null);
  const list = React.useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.scrollTo({ top: 1e9, behavior: 'smooth' }); }, [msgs.length, uid]);
  useEffect(() => { if (!uid) return; const t = setInterval(tickNow, 2000); return () => clearInterval(t); }, [uid]);
  const stickers = [...new Set([...w.inv.filter((i) => ITEM[i]?.slot === 'sticker'), ...me.stickers])].filter((i) => ITEM[i]);
  const send = (k: 'texto' | 'frase' | 'sticker', v: string) => { if (!uid) return; sendMessage(uid, k, v); if (k === 'texto') setTxt(''); setPanel(null); };
  const hora = (at: number) => new Date(at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  return <Sheet open={!!uid && !!f} onClose={onClose} title={f ? f.nick : ''}>
    {f && <div className="flex flex-col h-[64dvh] -m-4">
      <div className="flex items-center gap-3 px-4 py-2 border-b-2 border-line">
        <div className="relative"><Avatar dna={f.dna} size={40} /><span className={cx('absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#131210]', active ? 'bg-[#22C55E]' : 'bg-[#9CA3AF]')} /></div>
        <div className="flex-1 min-w-0"><div className="mono text-[10px] text-ink2 mb-0.5">{active ? 'ACTIVO AHORA' : 'LO LEERÁ AL ENTRAR'}</div><H2HChip uid={f.uid} /></div>
        {!f.bot && <Btn kind="ghost" className="!min-h-[36px] !px-2.5 !text-[12px]" onClick={() => { onClose(); openDuelSheet({ uid: f.uid, nick: f.nick, dna: f.dna, level: f.level }); }}><Zap size={14} />Duelo</Btn>}
        <Btn kind="ghost" className="!min-h-[36px] !px-2.5 !text-[12px]" onClick={() => onRetar(f)}><Swords size={14} />Retar</Btn>
      </div>
      <div ref={list} className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2">
        {msgs.length === 0 && <div className="m-auto text-center font-serif text-ink2 text-[14px] max-w-[260px]">Aún no os habéis escrito. Mándale un sticker o una frase para empezar.</div>}
        {msgs.map((m) => { const mine = m.from === me.uid; return <div key={m.id} className={cx('flex items-end gap-2', mine ? 'justify-end' : 'justify-start')}>
          {!mine && <Avatar dna={f.dna} size={26} />}
          {m.k === 'cambio' || m.k === 'cambio_ok' || m.k === 'cambio_no'
            ? (m.k === 'cambio' ? (() => { const [give, get] = m.v.split('|'); return <a href="#album" onClick={onClose} className="brut bg-lila text-[#131210] px-3 py-2 rounded-2xl max-w-[80%] block">
                <div className="mono text-[9px]">CAMBIO DE STICKERS</div>
                <div className="flex items-center gap-2 my-1"><Sticker id={give} size={40} /><span className="font-display font-black">⇄</span><Sticker id={get} size={40} /></div>
                <div className="mono text-[10px]">{mine ? 'Tu propuesta' : 'Te lo propone · ábrelo en el álbum'} · {hora(m.at)}</div></a>; })()
              : <div className="mono text-[10px] text-ink2 px-2 py-1 brut bg-bg2 rounded-full">{m.k === 'cambio_ok' ? '✓ Cambio aceptado' : '✗ Cambio rechazado'} · {hora(m.at)}</div>)
            : m.k === 'mesa'
            ? (() => { const mesa = m.v.split('|')[1] || ''; const mi = parseMesa(mesa); return <div className="brut bg-[#1F6B45] text-[#FFF6EC] px-3 py-2 rounded-2xl max-w-[80%]">
                <div className="mono text-[9px] text-[#F5C542]">MESA {mi?.id ? 'PRIVADA' : 'ONLINE'}</div>
                <div className="font-display font-black uppercase text-[14px] leading-tight">{mine ? 'Has invitado' : 'Te invita'} · {GAME_NAME[mi?.game || ''] || 'juego'}</div>
                {!mine && mi && Date.now() - m.at < 15 * 60000 ? <a href={'#mesa=' + mesa} onClick={onClose} className="inline-block mt-1.5 mono text-[11px] bg-accent text-accentInk px-2 py-1 border-2 border-[#FFF6EC]">Ir a la mesa</a> : <div className="mono text-[9px] opacity-70 mt-0.5">{mine ? 'Invitación enviada' : 'Caducada'} · {hora(m.at)}</div>}
              </div>; })()
            : m.k === 'duelo'
            ? (() => { const [room, gid] = m.v.split('|'); const fresh = Date.now() - m.at < INVITE_MS && !mine && !inviteSeen(room); return <div className="brut bg-[#131210] text-[#FFF6EC] px-3 py-2 rounded-2xl max-w-[80%]">
                <div className="mono text-[9px] text-[#F5C542] flex items-center gap-1"><Zap size={11} />DUELO EN DIRECTO</div>
                <div className="font-display font-black uppercase text-[14px] leading-tight">{mine ? 'Has retado' : 'Te reta'} · {GAME[gid]?.name || 'juego'}</div>
                {fresh ? <button onClick={() => { onClose(); acceptInvite(room, gid, { uid: f.uid, nick: f.nick, dna: f.dna, level: f.level }); }} className="mt-1.5 mono text-[11px] bg-accent text-accentInk px-2 py-1 border-2 border-[#FFF6EC]">Entrar al duelo</button> : <div className="mono text-[9px] opacity-70 mt-0.5">{mine ? 'Invitación enviada' : 'Caducado'} · {hora(m.at)}</div>}
              </div>; })()
            : m.k === 'club'
            ? (() => { const [cid, cname] = m.v.split('|'); return <div className="brut bg-[#5B21B6] text-[#FFF6EC] px-3 py-2 rounded-2xl max-w-[80%]">
                <div className="mono text-[9px] text-[#F5C542] flex items-center gap-1"><Users size={11} />INVITACION A CLUB</div>
                <div className="font-display font-black uppercase text-[14px] leading-tight">{mine ? 'Has invitado a' : 'Te invita a'} · {cname || 'su club'}</div>
                {!mine ? <button onClick={() => { onClose(); joinClub(cid); }} className="mt-1.5 mono text-[11px] bg-accent text-accentInk px-2 py-1 border-2 border-[#FFF6EC]">Unirme al club</button> : <div className="mono text-[9px] opacity-70 mt-0.5">Invitacion enviada · {hora(m.at)}</div>}
              </div>; })()
            : m.k === 'sticker'
            ? <div className="flex flex-col items-center"><Sticker id={m.v} size={84} /><span className="mono text-[8px] text-ink2">{hora(m.at)}</span></div>
            : <div className={cx('max-w-[75%] px-3 py-2 rounded-2xl brut', mine ? 'bg-accent text-accentInk rounded-br-sm' : 'bg-card rounded-bl-sm')}>
                <div className={cx('break-words', m.k === 'frase' ? 'font-display font-black' : 'font-serif text-[15px]')}>{m.v}</div>
                <div className={cx('mono text-[8px] mt-0.5 text-right', mine ? 'opacity-75' : 'text-ink2')}>{hora(m.at)}</div>
              </div>}
        </div>; })}
      </div>
      {panel === 'frases' && <div className="px-3 py-2 border-t-2 border-line flex flex-wrap gap-1.5 bg-bg2">{FRASES.map((t) => <button key={t} onClick={() => send('frase', t)} className="brut bg-card px-2.5 py-1.5 mono text-[11px] lift">{t}</button>)}</div>}
      {panel === 'stickers' && <div className="px-3 py-2 border-t-2 border-line grid grid-cols-5 gap-2 bg-bg2 max-h-[170px] overflow-y-auto">{stickers.map((id) => <button key={id} onClick={() => send('sticker', id)} className="lift flex items-center justify-center" aria-label={ITEM[id].name}><Sticker id={id} size={54} /></button>)}</div>}
      <form onSubmit={(e) => { e.preventDefault(); send('texto', txt); }} className="flex items-center gap-1.5 p-2 border-t-2 border-line bg-bg">
        <button type="button" onClick={() => setPanel(panel === 'stickers' ? null : 'stickers')} aria-label="Stickers" className={cx('w-11 h-11 brut flex items-center justify-center shrink-0', panel === 'stickers' ? 'bg-accent text-accentInk' : 'bg-card')}><Smile size={20} /></button>
        <button type="button" onClick={() => setPanel(panel === 'frases' ? null : 'frases')} aria-label="Frases rápidas" className={cx('h-11 px-2 brut mono text-[10px] shrink-0', panel === 'frases' ? 'bg-accent text-accentInk' : 'bg-card')}>FRASES</button>
        <input value={txt} onChange={(e) => setTxt(e.target.value.slice(0, 160))} placeholder="Escribe un mensaje" className="flex-1 min-w-0 brut bg-card h-11 px-3 font-serif outline-none" aria-label="Mensaje" />
        <button type="submit" disabled={!txt.trim()} aria-label="Enviar" className="w-11 h-11 brut bg-accent text-accentInk flex items-center justify-center shrink-0 disabled:opacity-40"><Send size={18} /></button>
      </form>
    </div>}
  </Sheet>;
}


// Tu código y el de tu amigo, en la misma tarjeta.
function AddFriend({ initial }: { initial?: string }) {
  const code = useStore((s) => myCode(s));
  const [txt, setTxt] = useState(initial || '');
  const [found, setFound] = useState<PublicProfile | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const already = useStore((s) => (found ? isFriend(found.uid, s) : false), [found?.uid]);
  const valid = !!parseCode(txt);

  const look = async (v: string) => {
    setFound(null); setMsg('');
    if (!parseCode(v)) { if (v.replace(/[^0-9a-z]/gi, '').length >= 6) setMsg('Ese código no es válido. Tiene esta forma: KITT-7F3-Q2A'); return; }
    setBusy(true); const r = await findByCode(v); setBusy(false);
    if (r.ok) setFound(r.p);
    else setMsg(r.why === 'yo' ? 'Ese es tu propio código.' : r.why === 'no-existe' ? 'No hay ningún jugador con ese código. Revisa que esté bien escrito.' : 'Ese código no es válido.');
  };
  useEffect(() => { const t = setTimeout(() => look(txt), 250); return () => clearTimeout(t); }, [txt]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(fmtCode(code)); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { toast('Copia el código a mano: ' + fmtCode(code)); }
  };
  const share = async () => {
    const link = inviteLink(code); const text = `Juega conmigo en KITTGAMES HUB. Mi código de amigo: ${fmtCode(code)}`;
    try { if ((navigator as any).share) { await (navigator as any).share({ title: 'KITTGAMES HUB', text, url: link }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(`${text}\n${link}`); toast('Enlace de invitación copiado'); } catch { toast(link); }
  };
  const paste = async () => {
    try { const t = await navigator.clipboard.readText(); if (t) setTxt(t.trim().slice(0, 120)); } catch { toast('Mantén pulsado en la casilla y elige «Pegar»', 'warn'); }
  };

  return <div className="brut hard bg-card overflow-hidden">
    <div className="p-3 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <div className="mono text-[10px] text-ink2">TU CÓDIGO DE AMIGO</div>
        <div className="font-display font-black text-[26px] leading-none tracking-wide mt-0.5 select-all">{fmtCode(code)}</div>
      </div>
      <button onClick={copy} aria-label="Copiar mi código" className="w-12 h-12 brut bg-bg2 flex flex-col items-center justify-center lift">{copied ? <Check size={18} /> : <Copy size={18} />}<span className="mono text-[8px]">{copied ? 'LISTO' : 'COPIAR'}</span></button>
      <button onClick={share} aria-label="Compartir invitación" className="w-12 h-12 brut bg-accent text-accentInk flex flex-col items-center justify-center lift"><Share2 size={18} /><span className="mono text-[8px]">ENVIAR</span></button>
    </div>
    <div className="border-t-2 border-line p-3 bg-bg2">
      <div className="mono text-[10px] text-ink2 mb-1.5">AÑADIR UN AMIGO</div>
      <div className="flex gap-2">
        <input value={txt} onChange={(e) => setTxt(e.target.value.slice(0, 120))} placeholder="KITT-XXX-XXX" autoCapitalize="characters" autoCorrect="off" spellCheck={false}
          className="flex-1 min-w-0 brut bg-card px-3 h-12 font-display font-black text-[18px] tracking-wide uppercase outline-none placeholder:text-ink2/50" aria-label="Código de tu amigo" />
        <button onClick={paste} className="brut bg-card px-3 h-12 flex items-center gap-1.5 mono text-[11px] lift"><ClipboardPaste size={16} />Pegar</button>
      </div>
      {busy && <div className="mono text-[11px] text-ink2 mt-2">Buscando…</div>}
      {msg && !busy && <div className="font-serif text-[13px] text-ink2 mt-2">{msg}</div>}
      {found && <div className="mt-2 brut bg-card p-2 flex items-center gap-3">
        <Avatar dna={found.dna} size={48} className="brut" />
        <div className="flex-1 min-w-0"><div className="font-display font-black truncate">{found.nick}{found.bot && <BotTag />}</div><div className="mono text-[10px] text-ink2">Nivel {found.level} · {found.stats.plays} partidas</div></div>
        {already ? <span className="mono text-[11px] flex items-center gap-1 px-2"><Check size={14} />Ya es tu amigo</span>
          : <Btn onClick={() => { addFriend(found.uid); setTxt(''); setFound(null); }}><UserPlus size={16} />Añadir</Btn>}
      </div>}
      {!found && !msg && !busy && !valid && <div className="font-serif text-[13px] text-ink2 mt-2">Pide a tu amigo su código y pégalo aquí. Si te manda un enlace de invitación, al abrirlo se añade solo.</div>}
    </div>
  </div>;
}

function H2HChip({ uid }: { uid: string }) {
  const h = useStore((s) => headToHead(uid, s), [uid]);
  if (!h.total) return <span className="mono text-[10px] text-ink2">Sin retos aún</span>;
  return <span className="mono text-[10px] flex items-center gap-1">
    <span className="px-1.5 py-0.5 bg-[#1F6B45] text-white">{h.w}G</span><span className="px-1.5 py-0.5 bg-[#B3200C] text-white">{h.l}P</span>{h.t > 0 && <span className="px-1.5 py-0.5 bg-lila text-[#131210]">{h.t}E</span>}
    {h.toplay > 0 && <span className="px-1.5 py-0.5 bg-mostaza text-[#131210]">TE TOCA</span>}
  </span>;
}

function FriendRow({ f, now, go, onRetar }: { f: PublicProfile; now: number; go: (n: Nav) => void; onRetar: () => void }) {
  const active = useStore((s) => isActive(f, s), [f.uid]);
  const unread = useStore((s) => unreadFrom(f.uid, s), [f.uid]);
  const last = useStore((s) => { const l = messagesWith(f.uid, s); return l[l.length - 1]; }, [f.uid]);
  const [menu, setMenu] = useState(false);
  return <div className="brut bg-card">
   <div className="flex items-center gap-3 p-2">
    <button onClick={() => go({ s: 'jugador', p: { uid: f.uid } })} className="relative shrink-0" aria-label={`Ver el perfil de ${f.nick}`}>
      <Avatar dna={f.dna} size={54} className="brut" />
      <span className={cx('absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-[#131210]', active ? 'bg-[#22C55E]' : 'bg-[#9CA3AF]')} />
    </button>
    <button onClick={() => go({ s: 'jugador', p: { uid: f.uid } })} className="flex-1 min-w-0 text-left">
      <div className="font-display font-black truncate leading-tight">{f.nick}{f.bot && <BotTag />}</div>
      <div className="mono text-[10px] text-ink2 mb-1 truncate">{active ? <span className="text-[#16A34A]">● Activo</span> : ago(now, f.updatedAt || 0)} · Nv {f.level}</div>
      {unread > 0 && last ? <div className={cx('font-serif text-[13px] truncate font-bold')}>{last.k === 'sticker' ? 'Te ha enviado un sticker' : last.k === 'duelo' ? 'Te reta a un duelo en directo' : last.k === 'mesa' ? 'Te invita a su mesa' : last.k === 'cambio' ? 'Te propone un cambio de stickers' : last.k === 'cambio_ok' ? 'Cambio aceptado' : last.k === 'cambio_no' ? 'Cambio rechazado' : last.k === 'club' ? 'Te invita a su club' : last.v}</div> : <H2HChip uid={f.uid} />}
    </button>
    {!f.bot && <button onClick={() => openDuelSheet({ uid: f.uid, nick: f.nick, dna: f.dna, level: f.level })} aria-label={`Duelo en directo contra ${f.nick}`} className="w-11 h-11 brut bg-[#F97316] text-white flex items-center justify-center shrink-0 lift"><Zap size={19} /></button>}
    <button onClick={() => openChat(f.uid)} aria-label={`Escribir a ${f.nick}`} className="relative w-11 h-11 brut bg-card flex items-center justify-center shrink-0 lift"><MessageCircle size={19} />{unread > 0 && <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-accent text-accentInk mono text-[10px] flex items-center justify-center border-2 border-[#131210]">{unread}</span>}</button>
    <Btn onClick={onRetar} className="!px-2.5 shrink-0" title={`Retar a ${f.nick}`}><Swords size={16} /><span className="hidden sm:inline">Retar</span></Btn>
    <button onClick={() => setMenu(!menu)} aria-label="Más opciones" className="w-6 h-10 -ml-1 flex items-center justify-center text-ink2 shrink-0"><ChevronRight size={16} className={cx('transition-transform', menu && 'rotate-90')} /></button>
   </div>
    {menu && <div className="border-t-2 border-line flex">
      <button onClick={() => go({ s: 'jugador', p: { uid: f.uid } })} className="flex-1 py-2 mono text-[11px]">Ver perfil</button>
      <button onClick={() => { removeFriend(f.uid); toast(`${f.nick} ya no está en tus amigos`); }} className="flex-1 py-2 mono text-[11px] border-l-2 border-line flex items-center justify-center gap-1 text-[#B3200C]"><UserMinus size={14} />Quitar de amigos</button>
    </div>}
  </div>;
}

// Sugerencias para no empezar con la lista vacía: gente activa de tu nivel.
function Suggested({ compact }: { compact?: boolean }) {
  const me = useStore((s) => s.me)!;
  const ps = useStore((s) => allPlayers(s).filter((p) => p.uid !== s.me?.uid && !isFriend(p.uid, s)));
  const list = useMemo(() => [...ps].sort((a, b) => Number(!!a.bot) - Number(!!b.bot) || Math.abs(a.level - me.level) - Math.abs(b.level - me.level)).slice(0, compact ? 4 : 6), [ps.length, me.level]);
  if (!list.length) return null;
  return <div>
    {!compact && <div className="brut border-dashed p-4 text-center mb-4"><div className="font-display font-black uppercase text-[18px]">Aún no tienes amigos aquí</div><p className="font-serif text-ink2 text-[14px] mt-1">Envía tu código con el botón «Enviar» o pega el de un amigo arriba. Mientras, puedes añadir a jugadores de tu nivel.</p></div>}
    <div className="mono text-[11px] text-ink2 mb-2">JUGADORES DE TU NIVEL</div>
    <div className="grid grid-cols-2 gap-2">{list.map((p) => <div key={p.uid} className="brut bg-card p-2 flex items-center gap-2">
      <Avatar dna={p.dna} size={40} />
      <div className="flex-1 min-w-0"><div className="font-display font-black text-[13px] truncate">{p.nick}{p.bot && <BotTag />}</div><div className="mono text-[9px] text-ink2">Nivel {p.level}</div></div>
      <button onClick={() => addFriend(p.uid)} aria-label={`Añadir a ${p.nick}`} className="w-9 h-9 brut bg-accent text-accentInk flex items-center justify-center lift"><UserPlus size={16} /></button>
    </div>)}</div>
  </div>;
}

function FriendRanking({ go }: { go: (n: Nav) => void }) {
  const me = useStore((s) => s.me)!;
  const [metric, setMetric] = useState<FriendMetric>('liga');
  const rows = useStore((s) => friendsBoard(metric, s), [metric]);
  const games = PLAYABLES.filter((g) => !g.src);
  const fmtV = (v: number) => metric === 'nivel' ? `Nv ${Math.floor(v / 100000)}` : metric === 'liga' ? `${fmt(v)} pts` : metric === 'retos' ? `${v} ganados` : v ? fmt(v) : '—';
  if (rows.length < 2) return <div className="brut border-dashed p-6 text-center font-serif text-ink2">Cuando añadas amigos, aquí verás quién va primero: liga de la semana, nivel, retos ganados y récord en cada juego.</div>;
  const medal = ['#F5C542', '#C9CED6', '#D9915A'];
  return <>
    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-2">
      {([['liga', 'Liga semanal'], ['nivel', 'Nivel'], ['retos', 'Retos ganados']] as const).map(([id, l]) => <button key={id} onClick={() => setMetric(id)} className={cx('mono text-[11px] px-3 py-2 brut whitespace-nowrap', metric === id ? 'bg-accent text-accentInk hard-sm' : 'bg-card')}>{l}</button>)}
      {games.map((g) => <button key={g.id} onClick={() => setMetric(g.id)} className={cx('mono text-[11px] px-3 py-2 brut whitespace-nowrap', metric === g.id ? 'bg-accent text-accentInk hard-sm' : 'bg-card')}>{g.name}</button>)}
    </div>
    {/* Podio */}
    <div className="grid grid-cols-3 gap-2 items-end mb-3">
      {[1, 0, 2].map((i) => rows[i] && <button key={rows[i].p.uid} onClick={() => go({ s: 'jugador', p: { uid: rows[i].p.uid } })} className="flex flex-col items-center">
        {i === 0 && <Crown size={20} className="text-[#F5C542] mb-0.5" />}
        <Avatar dna={rows[i].p.dna} crop="full" size={i === 0 ? 72 : 58} frame={false} />
        <div className="w-full brut text-center text-[#131210] px-1 pt-1" style={{ background: medal[i], height: i === 0 ? 70 : i === 1 ? 54 : 44 }}>
          <div className="font-display font-black text-[18px] leading-none">{i + 1}º</div>
          <div className="mono text-[9px] truncate">{rows[i].p.uid === me.uid ? 'Tú' : rows[i].p.nick}</div>
          <div className="mono text-[9px] truncate">{fmtV(rows[i].v)}</div>
        </div>
      </button>)}
    </div>
    <div className="flex flex-col gap-1.5">{rows.map((r, i) => <button key={r.p.uid} onClick={() => go({ s: 'jugador', p: { uid: r.p.uid } })} className={cx('brut flex items-center gap-3 px-2 py-1.5 text-left', r.p.uid === me.uid ? 'bg-accent text-accentInk' : 'bg-card')}>
      <span className="font-display font-black w-7 text-center">{i + 1}</span>
      <Avatar dna={r.p.dna} size={36} />
      <span className="flex-1 font-display font-black truncate">{r.p.uid === me.uid ? 'Tú' : r.p.nick}{r.p.bot && <BotTag />}</span>
      <span className="mono text-[12px] tabular-nums">{fmtV(r.v)}</span>
    </button>)}</div>
  </>;
}

function FriendChallenges({ rival, views, go, onRetar }: { rival: { p: PublicProfile; h: ReturnType<typeof headToHead> } | null; views: ChalView[]; go: (n: Nav) => void; onRetar: (p: PublicProfile) => void }) {
  const me = useStore((s) => s.me)!;
  const label = { pending: 'Esperando', toplay: 'Te toca', win: 'Ganado', lose: 'Perdido', tie: 'Empate', expired: 'Caducado' } as const;
  const color = { pending: 'bg-bg2', toplay: 'bg-mostaza text-[#131210]', win: 'bg-[#1F6B45] text-[#FFF6EC]', lose: 'bg-[#B3200C] text-white', tie: 'bg-lila text-[#131210]', expired: 'bg-bg2 opacity-60' } as const;
  const order = { toplay: 0, pending: 1, win: 2, lose: 2, tie: 2, expired: 3 } as const;
  return <>
    {rival && <div className="brut hard mb-4 overflow-hidden" style={{ background: 'linear-gradient(135deg,#2B45D8,#7C3AED)' }}>
      <div className="mono text-[10px] text-white/80 px-3 pt-2">TU GRAN RIVAL</div>
      <div className="flex items-center justify-between px-3 pb-3 text-white">
        <div className="flex flex-col items-center w-[90px]"><Avatar dna={me.dna} crop="full" size={64} frame={false} /><div className="mono text-[10px] mt-0.5">TÚ</div></div>
        <div className="text-center">
          <div className="font-display font-black text-[40px] leading-none tabular-nums">{rival.h.w}<span className="opacity-60 mx-1">-</span>{rival.h.l}</div>
          <div className="mono text-[10px] opacity-85">{rival.h.total} retos{rival.h.t ? ` · ${rival.h.t} empates` : ''}</div>
          <Btn className="mt-2 !min-h-[36px] !text-[12px]" onClick={() => onRetar(rival.p)}><Swords size={14} />Revancha</Btn>
        </div>
        <div className="flex flex-col items-center w-[90px]"><div className="-scale-x-100"><Avatar dna={rival.p.dna} crop="full" size={64} frame={false} /></div><div className="mono text-[10px] mt-0.5 truncate max-w-[90px]">{rival.p.nick.toUpperCase()}</div></div>
      </div>
    </div>}
    {views.length === 0 && <div className="brut border-dashed p-6 text-center font-serif text-ink2">Aún no hay retos con tus amigos. Pulsa «Retar» en cualquiera de ellos: juegas tú primero y él juega la misma partida.</div>}
    <div className="flex flex-col gap-2">{[...views].sort((a, b) => order[a.status] - order[b.status] || b.c.at - a.c.at).map((v) => (
      <div key={v.c.id} className="brut bg-card p-2.5 flex items-center gap-3">
        <div className="relative"><Avatar dna={v.rival?.dna || me.dna} size={46} /><Cover id={v.c.game} dna={me.dna} level={me.level} px={60} className="absolute -bottom-1 -right-1 w-6 h-6 border-2 border-[#131210]" /></div>
        <div className="flex-1 min-w-0">
          <div className="font-display font-black truncate">{v.dir === 'in' ? 'De ' : 'A '}{v.rival?.nick}<BetTag c={v.c} /></div>
          <div className="mono text-[10px] text-ink2 truncate">{GAME[v.c.game]?.name} · {v.mine !== undefined ? `tú ${fmt(v.mine)}` : 'tú —'} · {v.theirs !== undefined ? `${v.rival?.nick} ${fmt(v.theirs)}` : 'esperando'}</div>
        </div>
        {v.status === 'toplay'
          ? <PlayChalButton v={v} go={go} />
          : <span className={cx('mono text-[10px] px-2 py-1 border-2 border-line', color[v.status])}>{label[v.status]}</span>}
      </div>))}</div>
  </>;
}
