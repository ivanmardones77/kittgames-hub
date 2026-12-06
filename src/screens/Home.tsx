import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Lock, Trophy, Swords, Ticket, Target, Radio, ChevronRight } from 'lucide-react';
import { useStore, missionsReady, incomingTrades, ownedStickers, isUnlocked, challengeViews, leagueBoard, activeTournaments, tournamentBoard, allPlayers, passTier, friendsOf, friendsBoard, isActive, bigRival, unreadFrom, unreadTotal, allMsgs } from '../lib/store';
import { UserPlus, Zap, MapPin } from 'lucide-react';
import { openDuelSheet } from '../lib/duel';
import { GAMES, GameDef, GAME } from '../lib/games';
import { Cover } from '../components/Cover';
import { Ico } from '../components/Ico';
import { Avatar, cx, H, Label, Price, BotTag, CoinIcon } from '../components/ui';
import { Nav } from '../components/shell';
import { fmt, fmtLeft, hashStr } from '../lib/rng';
import { divisionOf, PASS_TIERS, bazaarWeek, SEASON } from '../lib/economy';
import { currentEvent } from '../lib/missions';
import { ALBUM_IDS } from '../lib/album';
import { DNA } from '../lib/avatar/dna';
import { ITEM } from '../lib/avatar/catalog';

export function Cartridge({ g, dna, level, onClick, small }: { g: GameDef; dna: DNA; level: number; onClick: () => void; small?: boolean }) {
  const unlocked = useStore((s) => isUnlocked(g.id, s), [g.id]);
  return <button onClick={onClick} className="cart-wrap relative pt-2 text-left lift group" aria-label={`${g.name}${unlocked ? '' : `, se desbloquea en el nivel ${g.unlockLevel}`}`}>
    <div className="cart-tab" />
    <div className="cart brut bg-[#131210] p-1.5 hard-sm">
      <Cover id={g.id} dna={dna} level={level} px={120} className="border-2 border-[#131210]" />
      <div className="mt-1.5 px-1.5 py-1 border-2 border-[#131210]" style={{ background: g.color, color: g.ink }}>
        <div className={cx('font-display font-black uppercase leading-none truncate', small ? 'text-[11px]' : 'text-[12px]')}>{g.name}</div>
        <div className="mono text-[8px] opacity-80 mt-0.5">{g.serial} · {g.kind === 'casino' ? 'CASINO' : g.src ? 'MUNDICASH' : 'PLAYABLE'}</div>
      </div>
      {!unlocked && <div className="absolute inset-0 bg-[#131210]/75 flex flex-col items-center justify-center gap-1 text-[#EDE7D8]">
        <Ico name="lock" size={30} /><span className="mono text-[10px]">NIVEL {g.unlockLevel}</span><span className="mono text-[9px] flex items-center gap-1 opacity-80">o {g.unlockGems} gemas</span>
      </div>}
    </div>
  </button>;
}

function useJackpot(now: number) {
  const base = 150000 + ((Math.floor(now / 1000) % 259200) * 2.7);
  const [v, setV] = useState(base);
  useEffect(() => { setV(base); const t = setInterval(() => setV((x) => x + 2.7 + Math.random() * 3), 1000); return () => clearInterval(t); }, [Math.floor(base / 1000)]);
  return v;
}

export function Home({ go, openGame }: { go: (n: Nav) => void; openGame: (id: string) => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!; const now = useStore((s) => s.now);
  const chals = useStore((s) => challengeViews(s)); const league = useStore((s) => leagueBoard(s));
  const players = useStore((s) => allPlayers(s)); const online = useStore((s) => s.online); const mode = useStore((s) => s.backend?.mode);
  const tier = useStore((s) => passTier(s));
  const [cat, setCat] = useState<'todos' | 'playable' | 'mundicash' | 'casino' | 'nuevos'>('todos');
  const [q, setQ] = useState('');
  const [slide, setSlide] = useState(0);
  const tours = activeTournaments(now);
  const sprint = tours[0];
  const sprintTop = tournamentBoard(sprint)[0];
  const bz = bazaarWeek();
  const limited = bz.limited[0];
  useEffect(() => { const t = setInterval(() => setSlide((s) => (s + 1) % 4), 6000); return () => clearInterval(t); }, []);
  const jackpot = useJackpot(now);
  const toPlay = chals.filter((c) => c.status === 'toplay').length;
  const mready = useStore((s) => missionsReady(s));
  const albumLine = useStore((s) => { const pk = (s.wallet?.packs?.b || 0) + (s.wallet?.packs?.g || 0); const inc = incomingTrades(s).length; return inc ? `${inc} cambio${inc > 1 ? 's' : ''}` : pk ? `${pk} sobre${pk > 1 ? 's' : ''}` : `${ALBUM_IDS.filter((id) => ownedStickers(s).has(id)).length}/${ALBUM_IDS.length}`; });
  const myLp = league.find((r) => r.p.uid === me.uid)?.lp || 0; const div = divisionOf(myLp);

  // Los juegos de MundiCash van solo en su pestaña (no salen en «Todos» ni en el resto); ahí se irán subiendo más.
  const list = GAMES.filter((g) => (cat === 'mundicash' ? !!g.src && !g.forge : (!g.src || !!g.forge) && (cat === 'todos' || (cat === 'nuevos' ? (!!g.forge || ['poker', 'parchis'].includes(g.id)) /*forge*/ : cat === 'playable' ? g.kind === 'playable' : g.kind === cat))) && (!q || g.name.toLowerCase().includes(q.toLowerCase())));
  const mcCount = GAMES.filter((g) => !!g.src && !g.forge).length;

  const ticker = useMemo(() => {
    const out: string[] = [];
    if (sprintTop) out.push(`${sprintTop.p.nick} lidera el ${sprint.name} con ${fmt(sprintTop.s)}`);
    players.slice(0, 40).forEach((p, i) => { const gid = Object.keys(p.best)[(hashStr(p.uid) + i) % Math.max(1, Object.keys(p.best).length)]; if (gid && p.best[gid]) out.push(`${p.nick} ha hecho ${fmt(p.best[gid].s)} en ${GAME[gid]?.name}`); });
    league.slice(0, 3).forEach((r, i) => out.push(`${r.p.nick} es ${i + 1}º de la liga semanal`));
    return out.slice(0, 14);
  }, [players.length, now]);

  const slides = [
    { key: 't', bg: sprint.color, ink: '#131210', eyebrow: `TORNEO · TERMINA EN ${fmtLeft(sprint.end - now).toUpperCase()}`, title: sprint.name, sub: `${GAME[sprint.game].name} · 1º: ${fmt(sprint.prizes[0].coins || 0)} monedas`, cta: 'Jugar torneo', act: () => go({ s: 'social', p: { tab: 'torneos' } }), art: <Cover id={sprint.game} dna={me.dna} level={me.level} px={120} className="w-[120px] h-[120px] brut" /> },
    { key: 'p', bg: '#E5391B', ink: '#FFF6EC', eyebrow: SEASON.name.toUpperCase(), title: 'Pase de temporada', sub: `Nivel ${tier}/${PASS_TIERS} · corona y chaqueta exclusivas`, cta: 'Ver el pase', act: () => go({ s: 'pase' }), art: <Avatar dna={{ ...me.dna, top: 't_pase', hat: 'g_corona' }} crop="full" pose="win" size={96} frame={false} /> },
    { key: 'b', bg: '#C9A7E8', ink: '#131210', eyebrow: 'BAZAR · EDICIÓN LIMITADA', title: limited ? ITEM[limited.id].name : 'Novedades', sub: 'Pruébatelo antes de comprar', cta: 'Ir al Bazar', act: () => go({ s: 'bazar' }), art: limited ? <Avatar dna={limited.slot === 'hat' ? { ...me.dna, hat: limited.id } : limited.slot === 'top' ? { ...me.dna, top: limited.id } : limited.slot === 'glasses' ? { ...me.dna, glasses: limited.id } : limited.slot === 'acc' ? { ...me.dna, acc: limited.id } : me.dna} crop="full" size={86} frame={false} /> : null },
    { key: 'r', bg: '#2B45D8', ink: '#FFF6EC', eyebrow: 'RETOS', title: toPlay ? `${toPlay} reto${toPlay > 1 ? 's' : ''} pendiente${toPlay > 1 ? 's' : ''}` : 'Reta a alguien', sub: 'Misma semilla para los dos: gana quien lo haga mejor', cta: 'Abrir retos', act: () => go({ s: 'social', p: { tab: 'retos' } }), art: <div className="flex -space-x-4"><Avatar dna={me.dna} size={64} className="brut" />{players[3] && <Avatar dna={players[3].dna} size={64} className="brut" />}</div> },
  ];
  const sl = slides[slide];

  // Comunidad + liga: en el móvil va al final; en pantallas anchas (≥1024 px) en la columna izquierda.
  // Con ≥1280 px se añade una columna derecha con el torneo y la liga.
  const community = <>
    <H n="02" right={<button onClick={() => go({ s: 'social', p: { tab: 'ranking' } })} className="mono text-[11px] text-accent">Ver ranking →</button>}>Comunidad</H>
    <div className="brut bg-card p-3 mb-3">
      <Label className="mb-2">{mode === 'cloud' ? `${online.length || 1} conectado${online.length === 1 ? '' : 's'} ahora` : mode === 'cf' ? `${players.filter((p) => !p.bot).length} jugadores en la comunidad` : 'Modo local · la comunidad real aparece al abrirlo en claude.ai'}</Label>
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 lg:grid lg:grid-cols-3 lg:overflow-visible">
        {players.filter((p) => p.uid !== me.uid).slice(0, 14).map((p) => <button key={p.uid} onClick={() => go({ s: 'jugador', p: { uid: p.uid } })} className="flex flex-col items-center gap-1 shrink-0 w-[58px] lg:w-auto">
          <div className="relative"><Avatar dna={p.dna} size={52} className="brut" />{online.some((o) => o.uid === p.uid) && <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#22C55E] border-2 border-[#131210]" />}</div>
          <span className="mono text-[10px] truncate w-full text-center">{p.nick}{p.bot && <BotTag />}</span>
        </button>)}
      </div>
    </div>
    <button onClick={() => go({ s: 'social', p: { tab: 'ligas' } })} className="w-full brut hard-sm lift bg-card p-3 flex items-center gap-3 text-left">
      <div className="w-12 h-12 brut flex items-center justify-center font-display font-black text-[#131210]" style={{ background: div.color }}>{div.name[0]}</div>
      <div className="flex-1"><div className="font-display font-black uppercase leading-none">Liga {div.name}</div><div className="mono text-[11px] text-ink2 mt-1">{myLp} puntos esta semana · se reinicia el lunes</div></div>
      <ChevronRight />
    </button>
  </>;
  const tBoard = tournamentBoard(sprint).slice(0, 5);

  return <div className="max-w-[560px] lg:max-w-[1320px] mx-auto px-3 pb-28 pt-3 lg:grid lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[minmax(260px,320px)_minmax(0,1fr)_minmax(260px,320px)] lg:gap-6 lg:items-start">
    {/* Columna izquierda (solo pantallas anchas): amigos y comunidad */}
    <aside className="hidden lg:flex flex-col sticky top-[72px]">
      <FriendsStrip go={go} />
      {community}
    </aside>
    <div className="min-w-0">
    {/* Carrusel */}
    <div className="relative h-[178px] mb-3">
      <AnimatePresence mode="wait">
        <motion.button key={sl.key} onClick={sl.act} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}
          className="absolute inset-0 brut hard flex items-stretch overflow-hidden text-left" style={{ background: sl.bg, color: sl.ink }}>
          <div className="flex-1 p-4 flex flex-col justify-between min-w-0">
            <div><div className="mono text-[10px] opacity-80 mb-1">{sl.eyebrow}</div><div className="font-display font-black uppercase text-[26px] leading-[0.95]">{sl.title}</div><div className="font-serif text-[14px] mt-1 opacity-90 line-clamp-2">{sl.sub}</div></div>
            <span className="self-start mono text-[11px] bg-[#131210] text-[#EDE7D8] px-2.5 py-1.5 border-2 border-[#131210]">{sl.cta} →</span>
          </div>
          <div className="w-[140px] flex items-center justify-center relative">{sl.art}</div>
        </motion.button>
      </AnimatePresence>
      <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">{slides.map((s, i) => <button key={s.key} aria-label={`Diapositiva ${i + 1}`} onClick={() => setSlide(i)} className={cx('h-2 border-2 border-line', i === slide ? 'w-6 bg-accent' : 'w-2 bg-card')} />)}</div>
    </div>

    {/* Tres accesos */}
    <div className="grid grid-cols-4 gap-2 mt-5 mb-3">
      {[
        { icon: <Ico name="target" size={34} />, t: 'Misiones', v: mready ? `${mready} por recoger` : currentEvent(now).def.name, c: '#E8B71A', a: () => go({ s: 'misiones' }) },
        { icon: <Ico name="swords" size={34} />, t: 'Retos', v: toPlay ? `${toPlay} nuevos` : 'Retar', c: '#F2A0A0', a: () => go({ s: 'social', p: { tab: 'retos' } }) },
        { icon: <span className="text-[30px] leading-[34px]">🎴</span>, t: 'Álbum', v: albumLine, c: '#C9A7E8', a: () => go({ s: 'album' }) },
        { icon: <Ico name="ticket" size={34} />, t: 'Pase', v: `Nv ${tier}`, c: '#0EA5B7', a: () => go({ s: 'pase' }) },
      ].map((m) => <button key={m.t} onClick={m.a} className="brut hard-sm lift p-2.5 text-left text-[#131210]" style={{ background: m.c }}>
        <div className="flex items-center justify-between">{m.icon}<ChevronRight size={14} /></div>
        <div className="font-display font-black uppercase text-[14px] mt-1 leading-none">{m.t}</div><div className="mono text-[10px] mt-0.5 truncate">{m.v}</div>
      </button>)}
    </div>

    {/* En directo: duelo y plaza */}
    <div className="grid grid-cols-2 gap-2 mb-4">
      <button onClick={() => openDuelSheet()} className="brut hard lift p-3 text-left text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg,#E5391B 0%,#F97316 100%)' }}>
        <Zap size={26} className="absolute right-2 top-2 opacity-90" />
        <div className="mono text-[9px] opacity-90">EN DIRECTO</div>
        <div className="font-display font-black uppercase text-[19px] leading-[0.95] mt-0.5">Duelo<br />relámpago</div>
        <div className="mono text-[10px] mt-1.5 opacity-95">Entrada 50 · gana 100</div>
      </button>
      <button onClick={() => go({ s: 'plaza' })} className="brut hard lift p-3 text-left text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg,#0EA5B7 0%,#1F6B45 100%)' }}>
        <MapPin size={26} className="absolute right-2 top-2 opacity-90" />
        <div className="mono text-[9px] opacity-90">EN DIRECTO</div>
        <div className="font-display font-black uppercase text-[19px] leading-[0.95] mt-0.5">La<br />plaza</div>
        <div className="mono text-[10px] mt-1.5 opacity-95">Pasea, saluda y reta</div>
      </button>
    </div>

    {/* Amigos y rivales (en pantallas anchas va en la columna izquierda) */}
    <div className="lg:hidden"><FriendsStrip go={go} /></div>

    {/* Cinta en vivo */}
    <div className="brut bg-card overflow-hidden flex items-center mb-4">
      <span className="mono text-[10px] bg-accent text-accentInk px-2 py-2 flex items-center gap-1 shrink-0 z-10"><Radio size={12} />EN VIVO</span>
      <div className="overflow-hidden flex-1"><div className="ticker whitespace-nowrap font-serif text-[14px] py-1.5 inline-block">{[...ticker, ...ticker].map((t, i) => <span key={i} className="mx-4">{t}</span>)}</div></div>
    </div>

    {/* Bote */}
    <button onClick={() => (isUnlocked('slots') ? go({ s: 'slots' }) : openGame('slots'))} className="w-full brut hard bg-[#131210] text-[#F5C542] p-3 mb-5 flex items-center justify-between lift">
      <div className="text-left"><div className="mono text-[10px] text-[#EDE7D8]">BOTE ACUMULADO · SLOTS KITT</div><div className="font-display font-black text-[30px] leading-none tabular-nums flex items-center gap-2"><Ico name="chest" size={40} />{fmt(jackpot)}</div></div>
      <div className="mono text-[10px] text-[#EDE7D8] text-right">5 caras tuyas<br />en línea</div>
    </button>

    {/* Categorías + buscador */}
    <div className="flex gap-2 mb-2 overflow-x-auto no-scrollbar">
      {([['todos', 'Todos'], ['playable', 'KITT'], ['casino', 'Casino'], ['nuevos', 'Nuevos']] as const).map(([id, l]) => <button key={id} onClick={() => setCat(id)} className={cx('mono text-[12px] px-3 py-2 brut whitespace-nowrap min-h-[40px]', cat === id ? 'bg-accent text-accentInk hard-sm' : 'bg-card')}>{l}</button>)}
      <button onClick={() => setCat('mundicash')} className={cx('mono text-[12px] px-3 py-2 brut whitespace-nowrap min-h-[40px] flex items-center gap-1.5', cat === 'mundicash' ? 'bg-[#00B72D] text-white hard-sm' : 'bg-card')}>MundiCash<span className={cx('min-w-[18px] h-[18px] px-1 rounded-full text-[10px] flex items-center justify-center', cat === 'mundicash' ? 'bg-white text-[#00B72D]' : 'bg-[#00B72D] text-white')}>{mcCount}</span></button>
      <button onClick={() => go({ s: 'social', p: { tab: 'torneos' } })} className="mono text-[12px] px-3 py-2 brut bg-card whitespace-nowrap flex items-center gap-1"><Ico name="trophy" size={18} />Torneos</button>
    </div>
    <label className="flex items-center gap-2 brut bg-bg2 px-3 h-11 mb-4"><Search size={16} className="text-ink2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca un juego" className="bg-transparent flex-1 outline-none font-serif text-[15px]" aria-label="Buscar juego" /></label>

    {cat === 'mundicash' && <div className="brut hard-sm mb-3 p-3 flex items-center gap-3" style={{ background: 'linear-gradient(135deg,#00B72D,#06623a)' }}>
      <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center font-display font-black text-white text-[18px]">MC</div>
      <div className="flex-1 text-white"><div className="font-display font-black uppercase leading-none">Juegos de MundiCash</div><div className="font-serif text-[13px] opacity-85">Una sección aparte. Aquí iremos subiendo más juegos.</div></div>
    </div>}
    <H n="01" right={<span className="mono text-[11px] text-ink2">{list.length} juegos</span>}>{cat === 'mundicash' ? 'MundiCash' : 'Tus juegos'}</H>
    <div className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-5 gap-x-2.5 gap-y-4 mb-7">{list.map((g) => <Cartridge key={g.id} g={g} dna={me.dna} level={me.level} onClick={() => openGame(g.id)} small />)}</div>

    {/* Online (en pantallas anchas va en la columna izquierda) */}
    <div className="lg:hidden">{community}</div>
    </div>

    {/* Columna derecha (solo pantallas muy anchas, ≥1280 px): torneo y liga */}
    <aside className="hidden xl:flex flex-col gap-4 sticky top-[72px]">
      <button onClick={() => go({ s: 'social', p: { tab: 'torneos' } })} className="brut hard text-left overflow-hidden lift" style={{ background: sprint.color, color: '#131210' }}>
        <div className="p-3 flex items-center gap-3">
          <Cover id={sprint.game} dna={me.dna} level={me.level} px={72} className="w-[72px] h-[72px] brut shrink-0" />
          <div className="min-w-0"><div className="mono text-[11px] opacity-80">TORNEO · TERMINA EN {fmtLeft(sprint.end - now).toUpperCase()}</div><div className="font-display font-black uppercase leading-none text-[18px]">{sprint.name}</div><div className="mono text-[11px] mt-1">{GAME[sprint.game].name}</div></div>
        </div>
        <div className="bg-[#131210]/85 text-[#EDE7D8] px-3 py-2 flex flex-col gap-1">
          {tBoard.length === 0 && <div className="font-serif text-[13px]">Nadie ha jugado aún. ¡Estrena el podio!</div>}
          {tBoard.map((r, i) => <div key={r.p.uid} className="flex items-center gap-2"><span className="mono text-[11px] w-4">{i + 1}</span><Avatar dna={r.p.dna} size={24} /><span className="flex-1 truncate font-display font-black text-[12px] uppercase">{r.p.uid === me.uid ? 'Tú' : r.p.nick}</span><span className="mono text-[11px] tabular-nums">{fmt(r.s)}</span></div>)}
        </div>
      </button>
      <div className="brut bg-card p-3">
        <Label className="mb-2">Liga semanal · top 5</Label>
        <div className="flex flex-col gap-1.5">{league.slice(0, 5).map((r, i) => <button key={r.p.uid} onClick={() => go({ s: 'jugador', p: { uid: r.p.uid } })} className={cx('flex items-center gap-2 text-left px-1 py-0.5', r.p.uid === me.uid && 'bg-accent/20')}>
          <span className="mono text-[11px] w-4">{i + 1}</span><Avatar dna={r.p.dna} size={28} /><span className="flex-1 truncate font-display font-black text-[13px] uppercase">{r.p.uid === me.uid ? 'Tú' : r.p.nick}{r.p.bot && <BotTag />}</span><span className="mono text-[11px] tabular-nums">{fmt(r.lp)}</span>
        </button>)}</div>
        <div className="mono text-[11px] text-ink2 mt-2">Tú: {myLp} puntos · Liga {div.name}</div>
      </div>
    </aside>
  </div>;
}

// Hueco de amigos en el lobby: quién está, si te toca algún reto y cómo vas entre ellos.
function FriendsStrip({ go }: { go: (n: Nav) => void }) {
  const me = useStore((s) => s.me)!;
  const friends = useStore((s) => friendsOf(s));
  const act = useStore((s) => new Set(friendsOf(s).filter((f) => isActive(f, s)).map((f) => f.uid)));
  const chals = useStore((s) => challengeViews(s));
  const pos = useStore((s) => friendsBoard('liga', s).findIndex((r) => r.p.uid === s.me?.uid) + 1);
  const rival = useStore((s) => bigRival(s));
  const unread = useStore((s) => unreadTotal(s));
  const unreadBy = useStore((s) => Object.fromEntries(friendsOf(s).map((f) => [f.uid, unreadFrom(f.uid, s)])));
  const lastIn = useStore((s) => allMsgs(s).filter((m) => m.to === s.me?.uid && unreadFrom(m.from, s) > 0).pop());
  const ids = new Set(friends.map((f) => f.uid));
  const toPlay = chals.filter((c) => c.status === 'toplay' && c.rival && ids.has(c.rival.uid));
  const sorted = [...friends].sort((a, b) => (unreadBy[b.uid] || 0) - (unreadBy[a.uid] || 0) || Number(act.has(b.uid)) - Number(act.has(a.uid)));
  const fromNick = lastIn ? friends.find((f) => f.uid === lastIn.from)?.nick : '';
  const line = unread && fromNick ? `${unread === 1 ? 'Mensaje nuevo' : `${unread} mensajes nuevos`} · ${fromNick}: ${lastIn!.k === 'sticker' ? 'sticker' : lastIn!.k === 'duelo' ? 'te reta a un duelo' : lastIn!.k === 'mesa' ? 'te invita a su mesa' : lastIn!.k === 'cambio' ? 'te propone un cambio' : lastIn!.v}`
    : toPlay.length ? `Te toca contra ${toPlay[0].rival!.nick}${toPlay.length > 1 ? ` y ${toPlay.length - 1} más` : ''}`
    : rival ? `Tu gran rival: ${rival.p.nick} (${rival.h.w}-${rival.h.l})`
    : friends.length ? `Vas ${pos}º de ${friends.length + 1} en la liga entre amigos` : 'Añade amigos con un código y retaos';
  return <div className="brut hard mb-4 overflow-hidden" style={{ background: 'linear-gradient(135deg,#7C3AED 0%,#2B45D8 100%)' }}>
    <button onClick={() => go({ s: 'amigos' })} className="w-full flex items-center justify-between gap-2 px-3 pt-2.5 text-left text-white">
      <div className="min-w-0"><div className="font-display font-black uppercase text-[18px] leading-none">Amigos y rivales</div><div className="mono text-[10px] opacity-85 mt-1 truncate max-w-[62vw] sm:max-w-[330px] lg:max-w-full">{line}</div></div>
      <span className="shrink-0 flex items-center gap-1 mono text-[10px] bg-white/15 px-2 py-1">{unread > 0 && <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-accentInk flex items-center justify-center mr-1">{unread}</span>}{act.size > 0 && <span className="w-2 h-2 rounded-full bg-[#22C55E]" />}{act.size ? `${act.size} activos` : `${friends.length} amigos`}<ChevronRight size={14} /></span>
    </button>
    <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-3 py-2.5">
      <button onClick={() => go({ s: 'amigos' })} className="flex flex-col items-center gap-1 shrink-0 w-[58px]" aria-label="Añadir amigo">
        <div className="w-[52px] h-[52px] brut bg-[#FFF6EC] text-[#131210] flex items-center justify-center border-dashed"><UserPlus size={22} /></div>
        <span className="mono text-[9px] text-white">Añadir</span>
      </button>
      {sorted.slice(0, 10).map((f) => { const t = toPlay.some((c) => c.rival?.uid === f.uid); const u = unreadBy[f.uid] || 0; return <button key={f.uid} onClick={() => go(u ? { s: 'amigos', p: { chat: f.uid } } : { s: 'jugador', p: { uid: f.uid } })} className="flex flex-col items-center gap-1 shrink-0 w-[58px]">
        <div className="relative"><Avatar dna={f.dna} size={52} className="brut" />
          <span className={cx('absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#131210]', act.has(f.uid) ? 'bg-[#22C55E]' : 'bg-[#9CA3AF]')} />
          {u > 0 && <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-accent text-accentInk mono text-[10px] flex items-center justify-center border-2 border-[#131210]">{u}</span>}
          {t && <span className="absolute -top-1.5 -left-1.5 bg-mostaza text-[#131210] mono text-[8px] px-1 border-2 border-[#131210]">RETO</span>}</div>
        <span className="mono text-[9px] truncate w-full text-center text-white">{f.nick}</span>
      </button>; })}
      {friends.length === 0 && <div className="flex-1 min-w-[180px] self-center font-serif text-[13px] text-white/90 pl-1">Comparte tu código o pega el de un amigo. Veréis quién gana más retos.</div>}
    </div>
  </div>;
}
