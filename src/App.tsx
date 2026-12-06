import React, { useEffect, useState } from 'react';
import { Zap, Trophy, Swords, ArrowLeft } from 'lucide-react';
import { useStore, boot, isUnlocked, setPresence, getState, enterTournament } from './lib/store';
import { TopBar, BottomNav, Toasts, Popups, Nav, Screen, Logo } from './components/shell';
import { Onboarding } from './screens/Onboarding';
import { Home } from './screens/Home';
import { Social } from './screens/Social';
import { Bazar } from './screens/Bazar';
import { Profile } from './screens/Profile';
import { Friends } from './screens/Friends';
import { Editor } from './screens/Editor';
import { PlayScreen } from './screens/Play';
import { GameSheet } from './screens/GameSheet';
import { Pase, Misiones, Tienda, Ajustes } from './screens/Extra';
import { Slots } from './casino/Slots';
import { Bingo } from './casino/Bingo';
import { Poker } from './casino/Poker';
import { Parchis } from './casino/Parchis';
import { Sheet, Btn, Avatar } from './components/ui';
import { AskPush } from './screens/Avisos';
import { DuelLayer } from './screens/Duel';
import { Plaza } from './screens/Plaza';
import { Album } from './screens/Album';
import { saveDNA, challengeViews } from './lib/store';
import { PLAYABLES, GAME } from './lib/games';
import { activeTournaments } from './lib/tournaments';
import { newSeed } from './lib/rng';
import { Cover } from './components/Cover';

const TITLES: Partial<Record<Screen, string>> = { album: 'Álbum', editor: 'Tu avatar', pase: 'Pase', misiones: 'Misiones', tienda: 'Tienda', ajustes: 'Ajustes', jugador: 'Jugador' };

export default function App() {
  const ready = useStore((s) => s.ready); const me = useStore((s) => s.me);
  const toPlay = useStore((s) => challengeViews(s).filter((c) => c.status === 'toplay').length);
  const [stack, setStack] = useState<Nav[]>([{ s: 'home' }]);
  const [gameSheet, setGameSheet] = useState<string | null>(null);
  const [playSheet, setPlaySheet] = useState(false);
  const [hashInvite, setHashInvite] = useState<{ room: string; game: string } | null>(null);
  useEffect(() => { boot(); }, []);
  const nav = stack[stack.length - 1];
  useEffect(() => { setPresence(nav.s); window.scrollTo(0, 0); }, [nav.s, !!me]);
  const go = (n: Nav) => setStack((st) => (['home', 'social', 'bazar', 'perfil', 'amigos'].includes(n.s) ? [{ s: 'home' }, ...(n.s === 'home' ? [] : [n])] : [...st, n]));
  const back = () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st));
  // Enlaces con #: invitación (#amigo=KITT-XXX-XXX) y los que abren los avisos (#chat=uid, #retos, #amigos, #juego=id).
  useEffect(() => {
    if (!me) return;
    const run = () => {
      const h = location.hash; if (!h || h === '#' || /^#dev$/.test(h)) return;
      const dm = h.match(/duelo=([a-z0-9]{6,24}):([\w-]+)/i);
      if (dm) { history.replaceState(null, '', location.pathname + location.search); if (GAME[dm[2]]) setHashInvite({ room: dm[1], game: dm[2] }); return; }
      const mm = h.match(/mesa=((poker|parchis|bingo)-[1-9](?:-[a-z0-9]{6,24})?)/i);
      if (mm) { history.replaceState(null, '', location.pathname + location.search); setStack([{ s: 'home' }, { s: mm[2] as any, p: { mesa: mm[1] } }]); return; }
      const m = h.match(/(amigo|chat|juego)=([\w-]+)/i); const k = m ? m[1].toLowerCase() : h.replace('#', '').toLowerCase();
      history.replaceState(null, '', location.pathname + location.search);
      if (k === 'amigo') setStack([{ s: 'home' }, { s: 'amigos', p: { code: decodeURIComponent(m![2]) } }]);
      else if (k === 'chat') setStack([{ s: 'home' }, { s: 'amigos', p: { chat: m![2] } }]);
      else if (k === 'amigos') setStack([{ s: 'home' }, { s: 'amigos' }]);
      else if (k === 'retos') setStack([{ s: 'home' }, { s: 'social', p: { tab: 'retos' } }]);
      else if (k === 'club') setStack([{ s: 'home' }, { s: 'social', p: { tab: 'clubs' } }]);
      else if (k === 'plaza') setStack([{ s: 'home' }, { s: 'plaza' }]);
      else if (k === 'album') setStack([{ s: 'home' }, { s: 'album' }]);
      else if (k === 'juego' && GAME[m![2]]) { setStack([{ s: 'home' }]); setGameSheet(m![2]); }
    };
    run(); window.addEventListener('hashchange', run);
    return () => window.removeEventListener('hashchange', run);
  }, [!!me]);

  if (!ready) return <div className="h-full flex flex-col items-center justify-center gap-4 grain"><div className="scale-150"><Logo /></div><div className="mono text-[11px] text-ink2">CONECTANDO CON LA COMUNIDAD…</div></div>;
  if (!me) return <><Onboarding /><Toasts /><Popups /></>;

  const full = ['play', 'slots', 'bingo', 'poker', 'parchis', 'plaza'].includes(nav.s);
  const tabRoot = ['home', 'social', 'bazar', 'perfil'].includes(nav.s);
  const quick = () => { const ok = PLAYABLES.filter((g) => isUnlocked(g.id) && !g.src); const g = ok[Math.floor(Math.random() * ok.length)]; setPlaySheet(false); go({ s: 'play', p: { game: g.id, seed: newSeed(), ctx: { type: 'free' } } }); };
  const sprint = activeTournaments(getState().now)[0];

  return <div className="min-h-full grain">
    {!full && <TopBar go={go} />}
    {!full && !tabRoot && <div className="max-w-[560px] mx-auto px-3 pt-3"><button onClick={back} className="mono text-[11px] flex items-center gap-1 text-ink2"><ArrowLeft size={14} />{TITLES[nav.s] ? 'Volver' : 'Volver'}</button></div>}
    <main>
      {nav.s === 'home' && <Home go={go} openGame={setGameSheet} />}
      {nav.s === 'social' && <Social go={go} p={nav.p} />}
      {nav.s === 'bazar' && <Bazar go={go} />}
      {nav.s === 'perfil' && <Profile go={go} />}
      {nav.s === 'amigos' && <Friends key={(nav.p?.code || '') + (nav.p?.chat || '') || 'f'} go={go} p={nav.p} />}
      {nav.s === 'jugador' && <Profile go={go} uid={nav.p?.uid} />}
      {nav.s === 'editor' && <div className="max-w-[560px] md:max-w-[860px] mx-auto px-3 pb-28 pt-2"><h1 className="font-display font-black uppercase text-[34px] leading-none mb-3">Tu avatar</h1><Editor initial={me.dna} onSave={(d) => { if (saveDNA(d)) back(); }} /></div>}
      {nav.s === 'album' && <Album go={go} />}
      {nav.s === 'pase' && <Pase />}
      {nav.s === 'misiones' && <Misiones />}
      {nav.s === 'tienda' && <Tienda />}
      {nav.s === 'ajustes' && <Ajustes />}
      {nav.s === 'play' && <PlayScreen key={JSON.stringify(nav.p)} p={nav.p} go={(n) => { back(); go(n); }} back={back} />}
      {nav.s === 'plaza' && <Plaza go={go} back={back} />}
      {nav.s === 'slots' && <Slots back={back} />}
      {nav.s === 'bingo' && <Bingo key={nav.p?.mesa || 'b'} back={back} p={nav.p} />}
      {nav.s === 'poker' && <Poker key={nav.p?.mesa || 'p'} back={back} p={nav.p} />}
      {nav.s === 'parchis' && <Parchis key={nav.p?.mesa || 'pa'} back={back} p={nav.p} />}
    </main>
    {!full && <BottomNav cur={nav.s} go={go} onPlay={() => setPlaySheet(true)} badge={toPlay} />}
    <GameSheet id={gameSheet} onClose={() => setGameSheet(null)} go={go} />
    <Sheet open={playSheet} onClose={() => setPlaySheet(false)} title="¿A qué jugamos?">
      <div className="grid grid-cols-3 gap-2 mb-4">
        <button onClick={quick} className="brut hard-sm lift bg-accent text-accentInk p-3 text-left"><Zap size={20} /><div className="font-display font-black uppercase mt-1 leading-none">Rápida</div><div className="mono text-[9px] mt-1">Juego al azar</div></button>
        <button onClick={() => { setPlaySheet(false); if (enterTournament(sprint)) go({ s: 'play', p: { game: sprint.game, seed: sprint.seed, ctx: { type: 'tourn', tid: sprint.id } } }); }} className="brut hard-sm lift bg-mostaza text-[#131210] p-3 text-left"><Trophy size={20} /><div className="font-display font-black uppercase mt-1 leading-none">Sprint</div><div className="mono text-[9px] mt-1">{GAME[sprint.game].name}</div></button>
        <button onClick={() => { setPlaySheet(false); go({ s: 'social', p: { tab: 'retos' } }); }} className="brut hard-sm lift bg-cobalto text-[#FFF6EC] p-3 text-left"><Swords size={20} /><div className="font-display font-black uppercase mt-1 leading-none">Retar</div><div className="mono text-[9px] mt-1">A quien quieras</div></button>
      </div>
      <div className="grid grid-cols-4 gap-2">{Object.values(GAME).filter((g) => isUnlocked(g.id) && !g.src).map((g) => <button key={g.id} onClick={() => { setPlaySheet(false); setGameSheet(g.id); }} className="brut bg-card p-1 lift"><Cover id={g.id} dna={me.dna} level={me.level} px={120} className="" /><div className="mono text-[8px] mt-1 truncate">{g.name}</div></button>)}</div>
    </Sheet>
    <DuelLayer hashInvite={hashInvite} clearHash={() => setHashInvite(null)} toPlay={(p) => setStack((st) => [...st.filter((n) => n.s !== 'play'), { s: 'play', p }])} openMesa={(mesa) => setStack([{ s: 'home' }, { s: mesa.split('-')[0] as any, p: { mesa } }])} />
    <AskPush />
    <Toasts /><Popups />
  </div>;
}
