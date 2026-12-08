import { Ico } from '../components/Ico';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Swords, Clock, Trophy, Users, Plus, Send, LogOut, Crown, ChevronUp, ChevronDown } from 'lucide-react';
import { warView, fetchWar } from '../lib/store';
import { WAR_CHEST, WAR_CONSOLATION, WAR_PTS } from '../lib/war';
import { rewardLine } from '../lib/missions';
import { useStore, challengeViews, gameBoard, leagueBoard, tournamentBoard, clubBoard, enterTournament, claimTournament, claimableTournaments, allClubs, joinClub, createClub, sendChat, clubChat, playerById, getState, friendsOf, sendMessage, toast } from '../lib/store';
import { activeTournaments, pastTournaments, Tournament } from '../lib/tournaments';
import { GAME, PLAYABLES } from '../lib/games';
import { DIVISIONS, divisionOf } from '../lib/economy';
import { BG, ITEM } from '../lib/avatar/catalog';
import { FRASES } from '../lib/model';
import { Cover } from '../components/Cover';
import { Avatar, Btn, Tabs, H, Label, Card, BotTag, Empty, Price, cx, Sheet, Sticker } from '../components/ui';
import { Nav } from '../components/shell';
import { RivalPicker } from './Play';
import { PlayChalButton, BetTag, BetChips } from './Bets';
import { fmt, fmtLeft, newSeed, endOfWeek } from '../lib/rng';

type Tab = 'retos' | 'torneos' | 'ranking' | 'ligas' | 'clubs';

export function Social({ go, p }: { go: (n: Nav) => void; p?: { tab?: Tab; game?: string } }) {
  const [tab, setTab] = useState<Tab>(p?.tab || 'retos');
  useEffect(() => { if (p?.tab) setTab(p.tab); }, [p?.tab]);
  const chals = useStore((s) => challengeViews(s));
  const claim = useStore((s) => claimableTournaments(s));
  const toPlay = chals.filter((c) => c.status === 'toplay').length;
  return <div className="max-w-[560px] mx-auto px-3 pb-28 pt-3">
    <Tabs value={tab} onChange={setTab} className="mb-4" items={[{ id: 'retos', label: 'Retos', badge: toPlay }, { id: 'torneos', label: 'Torneos', badge: claim.length }, { id: 'ranking', label: 'Ranking' }, { id: 'ligas', label: 'Ligas' }, { id: 'clubs', label: 'Clubs' }]} />
    {tab === 'retos' && <Retos go={go} />}
    {tab === 'torneos' && <Torneos go={go} />}
    {tab === 'ranking' && <Ranking go={go} initial={p?.game} />}
    {tab === 'ligas' && <Ligas go={go} />}
    {tab === 'clubs' && <Clubs go={go} />}
  </div>;
}

function Retos({ go }: { go: (n: Nav) => void }) {
  const views = useStore((s) => challengeViews(s)); const me = useStore((s) => s.me)!;
  const [pickGame, setPickGame] = useState(false); const [game, setGame] = useState<string | null>(null);
  const label = { pending: 'Esperando', toplay: 'Te toca', win: 'Ganado', lose: 'Perdido', tie: 'Empate', expired: 'Caducado' } as const;
  const color = { pending: 'bg-bg2', toplay: 'bg-mostaza text-[#131210]', win: 'bg-[#1F6B45] text-[#FFF6EC]', lose: 'bg-[#B3200C] text-white', tie: 'bg-lila text-[#131210]', expired: 'bg-bg2 opacity-60' } as const;
  return <>
    <Card className="p-4 mb-4"><div className="flex items-center gap-3">
      <div className="flex -space-x-3"><Avatar dna={me.dna} size={52} className="brut" /><div className="w-[52px] h-[52px] brut bg-accent text-accentInk flex items-center justify-center font-display font-black">VS</div></div>
      <div className="flex-1"><div className="font-display font-black uppercase leading-none">Reta a quien quieras</div><p className="font-serif text-[14px] text-ink2">Juegas tú primero; tu rival juega la misma partida (misma semilla). Ganar un reto: +120 monedas. Puedes apostar 50, 100 o 500: quien gana se lo lleva todo.</p></div>
    </div><Btn className="w-full mt-3" onClick={() => setPickGame(true)}><Swords size={16} />Nuevo reto</Btn></Card>
    <H n="R">Tus retos</H>
    {views.length === 0 && <Empty>Aún no tienes retos. Lanza uno o espera a que alguien te rete.</Empty>}
    <div className="flex flex-col gap-2">{views.map((v) => (
      <div key={v.c.id} className="brut bg-card p-2.5 flex items-center gap-3">
        <div className="relative"><Avatar dna={v.rival?.dna || me.dna} size={46} /><Cover id={v.c.game} dna={me.dna} level={me.level} px={60} className="absolute -bottom-1 -right-1 w-6 h-6 border-2 border-[#131210]" /></div>
        <div className="flex-1 min-w-0">
          <div className="font-display font-black truncate">{v.dir === 'in' ? 'De ' : 'A '}{v.rival?.nick || 'Jugador'}{v.rival?.bot && <BotTag />}<BetTag c={v.c} /></div>
          <div className="mono text-[10px] text-ink2 truncate">{GAME[v.c.game]?.name} · {v.dir === 'in' ? `marca ${fmt(v.c.s)}` : `tu marca ${fmt(v.c.s)}`}{v.theirs !== undefined && v.dir === 'out' ? ` · suya ${fmt(v.theirs)}` : ''}{v.mine !== undefined && v.dir === 'in' ? ` · tuya ${fmt(v.mine)}` : ''}</div>
          {v.c.msg && <div className="font-serif text-[13px] italic truncate">«{v.c.msg}»</div>}
        </div>
        {v.status === 'toplay'
          ? <PlayChalButton v={v} go={go} />
          : <span className={cx('mono text-[10px] px-2 py-1 border-2 border-line', color[v.status])}>{label[v.status]}</span>}
      </div>))}</div>
    <Sheet open={pickGame} onClose={() => setPickGame(false)} title="Elige el juego">
      <div className="grid grid-cols-3 gap-2">{PLAYABLES.map((g) => <button key={g.id} onClick={() => { setGame(g.id); setPickGame(false); }} className="brut bg-card p-1 lift"><Cover id={g.id} dna={me.dna} level={me.level} px={120} className="" /><div className="mono text-[10px] mt-1">{g.name}</div></button>)}</div>
    </Sheet>
    <RivalPicker open={!!game} game={game || undefined} onClose={() => setGame(null)} onPick={(uid, bet) => { const gid = game!; setGame(null); go({ s: 'play', p: { game: gid, seed: newSeed(), ctx: { type: 'chal-send', to: uid, msg: bet ? `Me juego ${bet} monedas` : '¿Lo superas?', bet } } }); }} />
  </>;
}

function TournamentCard({ t, go, past }: { t: Tournament; go: (n: Nav) => void; past?: boolean }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!; const now = useStore((s) => s.now);
  const board = useStore((s) => tournamentBoard(t, s), [t.id]); const clubs = useStore((s) => (t.kind === 'clubs' ? clubBoard(t, s) : []), [t.id]);
  const allC = useStore((s) => allClubs(s));
  const [open, setOpen] = useState(false);
  const used = w.tAttempts[t.id] || 0; const left = t.attempts - used;
  const rank = board.findIndex((r) => r.p.uid === me.uid);
  const play = () => { if (!enterTournament(t)) return; go({ s: 'play', p: { game: t.game, seed: t.seed, ctx: { type: 'tourn', tid: t.id } } }); };
  const claimable = past && me.tourn[t.id] && !w.tClaimed.includes(t.id);
  return <div className="brut bg-card hard-sm mb-3 overflow-hidden">
    <div className="flex">
      <Cover id={t.game} dna={me.dna} level={me.level} px={120} className="w-[96px] shrink-0 border-r-2 border-line" />
      <div className="flex-1 p-3 min-w-0">
        <div className="mono text-[10px] flex items-center gap-1" style={{ color: t.color }}><Clock size={11} />{past ? 'TERMINADO' : 'TERMINA EN ' + fmtLeft(t.end - now).toUpperCase()}</div>
        <div className="font-display font-black uppercase leading-none text-[19px]">{t.name}</div>
        <div className="mono text-[10px] text-ink2 mt-1">{GAME[t.game].name} · {t.entry ? <>inscripción {t.entry}</> : 'gratis'} · {t.attempts} intentos</div>
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <span className="mono text-[10px]">1º:</span><Price coins={t.prizes[0].coins} gems={t.prizes[0].gems} size={12} />
          {rank >= 0 && <span className="mono text-[10px] bg-accent text-accentInk px-1.5">Vas {rank + 1}º · {fmt(board[rank].s)}</span>}
        </div>
      </div>
    </div>
    <div className="flex border-t-2 border-line">
      <button onClick={() => setOpen(!open)} className="flex-1 mono text-[11px] py-2.5 bg-bg2 flex items-center justify-center gap-1">{open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}Clasificación</button>
      {past ? (claimable ? <button onClick={() => claimTournament(t)} className="flex-1 mono text-[11px] py-2.5 bg-mostaza text-[#131210]">Recoger premio</button> : <span className="flex-1 mono text-[11px] py-2.5 text-center text-ink2">{w.tClaimed.includes(t.id) ? 'Recogido' : 'No jugaste'}</span>)
        : <button onClick={play} disabled={left <= 0} className="flex-1 mono text-[11px] py-2.5 bg-accent text-accentInk disabled:opacity-50">{left > 0 ? `Jugar · ${left} intento${left > 1 ? 's' : ''}` : 'Sin intentos'}</button>}
    </div>
    {open && <div className="p-2 border-t-2 border-line">
      {t.kind === 'clubs' ? clubs.slice(0, 6).map((c, i) => { const d = allC.find((x) => x.id === c.club); return <div key={c.club} className={cx('flex items-center gap-2 px-2 py-1.5', c.club === me.club && 'bg-accent text-accentInk')}><span className="font-display font-black w-6">{i + 1}</span><span className="w-6 h-6 brut flex items-center justify-center font-display font-black text-[12px] text-[#131210]" style={{ background: BG[d?.color || 0] }}>{d?.emblem}</span><span className="flex-1 font-serif truncate">{d?.name || c.club}</span><span className="mono text-[11px]">{fmt(c.s)}</span></div>; })
        : board.slice(0, 10).map((r, i) => <div key={r.p.uid} className={cx('flex items-center gap-2 px-2 py-1', r.p.uid === me.uid && 'bg-accent text-accentInk')}><span className="font-display font-black w-6">{i + 1}</span><Avatar dna={r.p.dna} size={24} /><span className="flex-1 font-serif truncate">{r.p.nick}{r.p.bot && <BotTag />}</span><span className="mono text-[11px]">{fmt(r.s)}</span></div>)}
      {t.kind === 'clubs' && <p className="mono text-[10px] text-ink2 mt-2 px-2">Cuentan las 3 mejores marcas de cada club. El club ganador reparte el premio a quien haya jugado.</p>}
    </div>}
  </div>;
}

function Torneos({ go }: { go: (n: Nav) => void }) {
  const now = useStore((s) => s.now);
  return <>
    <H n="T">Activos</H>
    {activeTournaments(now).map((t) => <TournamentCard key={t.id} t={t} go={go} />)}
    <H n="T" className="mt-6">Terminados</H>
    {pastTournaments(now).map((t) => <TournamentCard key={t.id} t={t} go={go} past />)}
  </>;
}

function Ranking({ go, initial }: { go: (n: Nav) => void; initial?: string }) {
  const [game, setGame] = useState(initial && GAME[initial]?.kind === 'playable' ? initial : PLAYABLES[0].id);
  const [scope, setScope] = useState<'global' | 'semana' | 'club'>('global');
  const me = useStore((s) => s.me)!;
  const rows = useStore((s) => gameBoard(game, scope, s), [game, scope]);
  const mine = rows.findIndex((r) => r.p.uid === me.uid);
  return <>
    <div className="flex gap-2 overflow-x-auto no-scrollbar mb-2">{PLAYABLES.map((g) => <button key={g.id} onClick={() => setGame(g.id)} className={cx('mono text-[11px] px-2.5 py-2 brut whitespace-nowrap', game === g.id ? 'text-[#131210]' : 'bg-card')} style={game === g.id ? { background: g.color, color: g.ink } : undefined}>{g.name}</button>)}</div>
    <Tabs value={scope} onChange={setScope} className="mb-3" items={[{ id: 'global', label: 'Histórico' }, { id: 'semana', label: 'Esta semana' }, { id: 'club', label: 'Mi club' }]} />
    {rows.length >= 3 && <div className="grid grid-cols-3 gap-2 items-end mb-4">
      {[1, 0, 2].map((i) => { const r = rows[i]; return <button key={i} onClick={() => go({ s: 'jugador', p: { uid: r.p.uid } })} className="flex flex-col items-center">
        <Avatar dna={r.p.dna} crop="full" pose={i === 0 ? 'win' : 'idle'} size={i === 0 ? 70 : 56} frame={false} />
        <div className={cx('w-full brut flex flex-col items-center justify-center text-[#131210]', i === 0 ? 'h-24 bg-mostaza' : i === 1 ? 'h-16 bg-[#D9D9D9]' : 'h-12 bg-[#E0A370]')}>
          <span className="font-display font-black text-xl leading-none">{i + 1}</span><span className="mono text-[9px] truncate max-w-full px-1">{r.p.nick}</span><span className="mono text-[10px]">{fmt(r.s)}</span>
        </div></button>; })}
    </div>}
    {rows.length === 0 && <Empty>Nadie ha jugado todavía aquí. ¡Sé el primero!</Empty>}
    <div className="flex flex-col gap-1.5">{rows.slice(3, 50).map((r, i) => (
      <button key={r.p.uid} onClick={() => go({ s: 'jugador', p: { uid: r.p.uid } })} className={cx('brut px-2 py-1.5 flex items-center gap-2 text-left', r.p.uid === me.uid ? 'bg-accent text-accentInk' : 'bg-card')}>
        <span className="font-display font-black w-7 text-center">{i + 4}</span><Avatar dna={r.p.dna} size={30} /><span className="flex-1 truncate font-serif">{r.p.nick}{r.p.bot && <BotTag />}</span><span className="mono text-[12px] tabular-nums">{fmt(r.s)}</span>
      </button>))}</div>
    {mine >= 50 && <div className="brut bg-accent text-accentInk px-2 py-1.5 mt-2 flex items-center gap-2"><span className="font-display font-black w-7 text-center">{mine + 1}</span><Avatar dna={me.dna} size={30} /><span className="flex-1">{me.nick}</span><span className="mono">{fmt(rows[mine].s)}</span></div>}
    <p className="mono text-[10px] text-ink2 mt-4">Solo cuentan las partidas verificadas. Las marcas «IA» son jugadores simulados del prototipo.</p>
  </>;
}

function Ligas({ go }: { go: (n: Nav) => void }) {
  const me = useStore((s) => s.me)!; const board = useStore((s) => leagueBoard(s)); const now = useStore((s) => s.now);
  const myLp = board.find((r) => r.p.uid === me.uid)?.lp || 0; const div = divisionOf(myLp);
  const rows = board.filter((r) => divisionOf(r.lp).id === div.id);
  const myIdx = rows.findIndex((r) => r.p.uid === me.uid);
  const next = DIVISIONS[DIVISIONS.findIndex((d) => d.id === div.id) + 1];
  return <>
    <div className="brut hard p-4 mb-4 text-[#131210]" style={{ background: div.color }}>
      <div className="mono text-[10px]">LIGA SEMANAL · TERMINA EN {fmtLeft(endOfWeek().getTime() - now).toUpperCase()}</div>
      <div className="font-display font-black uppercase text-[40px] leading-none">{div.name}</div>
      <div className="font-serif">{myLp} puntos{next ? ` · ${next.min - myLp} para ${next.name}` : ' · la más alta'}</div>
    </div>
    <div className="flex gap-1 mb-4">{DIVISIONS.map((d) => <div key={d.id} className={cx('flex-1 h-3 border-2 border-line', d.id === div.id && 'h-5')} style={{ background: d.color }} title={d.name} />)}</div>
    <p className="font-serif text-ink2 text-[14px] mb-3">Los puntos de liga salen de tus mejores marcas de la semana en cada playable (máx. 300 por juego). Cuantos más juegos domines, más subes.</p>
    <div className="flex flex-col gap-1.5">{rows.slice(0, 30).map((r, i) => (
      <button key={r.p.uid} onClick={() => go({ s: 'jugador', p: { uid: r.p.uid } })} className={cx('brut px-2 py-1.5 flex items-center gap-2 text-left', r.p.uid === me.uid ? 'bg-accent text-accentInk' : 'bg-card')}>
        <span className="font-display font-black w-6 text-center">{i + 1}</span>
        {i < 3 && <ChevronUp size={14} className="text-[#22C55E]" />}{i >= rows.length - 3 && rows.length > 6 && <ChevronDown size={14} className="text-[#E5391B]" />}
        <Avatar dna={r.p.dna} size={28} /><span className="flex-1 truncate font-serif">{r.p.nick}{r.p.bot && <BotTag />}</span><span className="mono text-[12px]">{r.lp} LP</span>
      </button>))}</div>
    {myIdx < 0 && <Empty>Juega cualquier playable para entrar en la liga de esta semana.</Empty>}
  </>;
}

function Clubs({ go }: { go: (n: Nav) => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!; const clubs = useStore((s) => allClubs(s)); const lb = useStore((s) => leagueBoard(s));
  const [create, setCreate] = useState(false);
  const lpOf = (uid: string) => lb.find((r) => r.p.uid === uid)?.lp || 0;
  const ranked = clubs.map((c) => ({ ...c, lp: c.members.reduce((a, m) => a + lpOf(m.uid), 0) })).sort((a, b) => b.lp - a.lp);
  const mine = ranked.find((c) => c.id === me.club);
  if (mine) return <ClubView club={mine} rank={ranked.indexOf(mine) + 1} lpOf={lpOf} go={go} />;
  return <>
    <Card className="p-4 mb-4"><div className="font-display font-black uppercase">Únete a un club</div><p className="font-serif text-ink2 text-[14px] mb-3">Los clubs compiten cada semana en la guerra de clubes (el club ganador se lleva un cofre), juegan la Copa de clubs y tienen su chat. Crear uno cuesta 500 monedas.</p><Btn onClick={() => setCreate(true)}><Plus size={16} />Crear club</Btn></Card>
    <div className="flex flex-col gap-2">{ranked.map((c, i) => <div key={c.id} className="brut bg-card p-2.5 flex items-center gap-3">
      <span className="font-display font-black w-5">{i + 1}</span>
      <div className="w-11 h-11 brut flex items-center justify-center font-display font-black text-xl text-[#131210]" style={{ background: BG[c.color] }}>{c.emblem}</div>
      <div className="flex-1 min-w-0"><div className="font-display font-black truncate">{c.name}</div><div className="mono text-[10px] text-ink2">{c.members.length} miembros · {c.lp} LP</div></div>
      <Btn kind="ghost" onClick={() => joinClub(c.id)}>Unirme</Btn>
    </div>)}</div>
    <CreateClub open={create} onClose={() => setCreate(false)} coins={w.coins} />
  </>;
}

function CreateClub({ open, onClose, coins }: { open: boolean; onClose: () => void; coins: number }) {
  const [name, setName] = useState(''); const [motto, setMotto] = useState(''); const [color, setColor] = useState(0); const [emblem, setEmblem] = useState('');
  return <Sheet open={open} onClose={onClose} title="Nuevo club">
    <Label className="mb-1">Nombre</Label><input value={name} onChange={(e) => setName(e.target.value.replace(/[<>]/g, '').slice(0, 22))} className="w-full brut bg-bg2 p-2 font-display font-black text-xl mb-3" aria-label="Nombre del club" />
    <Label className="mb-1">Lema</Label><input value={motto} onChange={(e) => setMotto(e.target.value.replace(/[<>]/g, '').slice(0, 60))} className="w-full brut bg-bg2 p-2 font-serif mb-3" aria-label="Lema" />
    <Label className="mb-1">Emblema (una letra) y color</Label>
    <div className="flex gap-2 items-center mb-4"><input value={emblem} onChange={(e) => setEmblem(e.target.value.slice(0, 1).toUpperCase())} className="w-12 h-12 brut bg-bg2 text-center font-display font-black text-2xl" aria-label="Emblema" />
      {BG.map((c, i) => <button key={i} onClick={() => setColor(i)} aria-label={`Color ${i + 1}`} className={cx('w-8 h-8 border-2 border-[#131210]', color === i && 'outline outline-[3px] outline-offset-2 outline-[rgb(var(--accent))]')} style={{ background: c }} />)}</div>
    <Btn className="w-full" disabled={name.trim().length < 3 || coins < 500} onClick={() => { createClub(name.trim(), color, emblem || name[0], motto); onClose(); }}>Fundar por <Price coins={500} /></Btn>
  </Sheet>;
}

function ClubView({ club, rank, lpOf, go }: { club: any; rank: number; lpOf: (u: string) => number; go: (n: Nav) => void }) {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!;
  const chat = useStore((s) => clubChat(club.id, s), [club.id]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo({ top: 99999 }); }, [chat.length]);
  const emotes = w.inv.filter((i) => ITEM[i]?.slot === 'emote');
  const stickers = w.inv.filter((i) => ITEM[i]?.slot === 'sticker');
  const [panel, setPanel] = useState<'frases' | 'emotes' | 'pegatinas'>('frases');
  const [invite, setInvite] = useState(false);
  const friends = useStore((s) => friendsOf(s)).filter((f: any) => f.club !== club.id);
  return <>
    <div className="brut hard p-4 mb-4 flex items-center gap-3 text-[#131210]" style={{ background: BG[club.color] }}>
      <div className="w-16 h-16 brut bg-[#FFF6EC] flex items-center justify-center font-display font-black text-4xl">{club.emblem}</div>
      <div className="flex-1"><div className="mono text-[10px]">CLUB · {rank}º DE {''}LA TEMPORADA</div><div className="font-display font-black uppercase text-[26px] leading-none">{club.name}</div>{club.motto && <div className="font-serif italic text-[14px]">«{club.motto}»</div>}</div>
    </div>
    <WarCard />
    <H n="C" right={<button onClick={() => joinClub(undefined)} className="mono text-[11px] text-ink2 flex items-center gap-1"><LogOut size={12} />Salir</button>}>Miembros · {club.members.length}</H>
    <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 mb-4">{club.members.sort((a: any, b: any) => lpOf(b.uid) - lpOf(a.uid)).map((m: any, i: number) => <button key={m.uid} onClick={() => go({ s: 'jugador', p: { uid: m.uid } })} className="flex flex-col items-center w-[62px] shrink-0">
      <div className="relative"><Avatar dna={m.dna} size={52} className="brut" />{i === 0 && <Ico name="crown" size={24} className="absolute -top-3 -right-3" />}</div>
      <span className="mono text-[9px] truncate w-full text-center">{m.nick}</span><span className="mono text-[9px] text-ink2">{lpOf(m.uid)} LP</span></button>)}</div>
    <Btn kind="ghost" className="w-full mb-4" onClick={() => setInvite(true)}><Users size={16} />Invitar amigos al club</Btn>
    <Sheet open={invite} onClose={() => setInvite(false)} title="Invitar amigos">
      {friends.length === 0 ? <Empty>No tienes amigos a quien invitar todavia.</Empty> : <div className="flex flex-col gap-2">{friends.map((f: any) => <div key={f.uid} className="flex items-center gap-2 brut bg-card p-2">
        <Avatar dna={f.dna} size={36} /><span className="flex-1 font-serif truncate">{f.nick}</span>
        <Btn kind="ghost" onClick={() => { sendMessage(f.uid, 'club', club.id + '|' + club.name.slice(0, 22)); toast('Invitacion enviada'); }}>Invitar</Btn>
      </div>)}</div>}
    </Sheet>
    <H n="C">Chat del club</H>
    <div ref={box} className="brut bg-bg2 h-[280px] overflow-y-auto p-2 flex flex-col gap-2 mb-2">
      {chat.length === 0 && <div className="m-auto font-serif text-ink2">Nadie ha dicho nada aún.</div>}
      {chat.map((m) => { const p = playerById(m.uid); const mine = m.uid === me.uid; return <div key={m.id} className={cx('flex items-end gap-2', mine && 'flex-row-reverse')}>
        {p && <Avatar dna={p.dna} size={28} />}
        <div className={cx('brut px-2 py-1 max-w-[70%]', mine ? 'bg-accent text-accentInk' : 'bg-card')}>
          <div className="mono text-[9px] opacity-70">{p?.nick || 'Jugador'}{p?.bot ? ' · IA' : ''}</div>
          {m.t === 'emote' ? <span className="text-2xl">{ITEM[m.v]?.text || '✦'}</span> : m.t === 'sticker' ? <Sticker id={m.v} size={56} /> : <span className="font-serif">{m.v}</span>}
        </div></div>; })}
    </div>
    <Tabs value={panel} onChange={setPanel} className="mb-2" items={[{ id: 'frases', label: 'Frases' }, { id: 'emotes', label: 'Emotes' }, { id: 'pegatinas', label: 'Pegatinas' }]} />
    <div className="flex flex-wrap gap-2">
      {panel === 'frases' && FRASES.map((f) => <button key={f} onClick={() => sendChat('frase', f)} className="brut bg-card px-2.5 py-1.5 font-serif text-[14px] lift">{f}</button>)}
      {panel === 'emotes' && emotes.map((e) => <button key={e} onClick={() => sendChat('emote', e)} className="brut bg-card w-12 h-12 text-2xl lift" aria-label={ITEM[e].name}>{ITEM[e].text}</button>)}
      {panel === 'pegatinas' && stickers.map((s) => <button key={s} onClick={() => sendChat('sticker', s)} className="lift" aria-label={ITEM[s].name}><Sticker id={s} size={52} /></button>)}
    </div>
    <p className="mono text-[10px] text-ink2 mt-3">Chat seguro: frases, emotes y pegatinas. Sin texto libre en esta versión.</p>
  </>;
}

// Guerra de clubes de la semana: marcador contra el club rival, lo que aportas y aviso al club
function WarCard() {
  const v = useStore((s) => warView(s)); const clubs = useStore((s) => allClubs(s)); const now = useStore((s) => s.now);
  useEffect(() => { if (v?.club) fetchWar(v.club); }, [v?.club]);
  if (!v) return null;
  const a = clubs.find((c) => c.id === v.club), b = clubs.find((c) => c.id === v.opp);
  const tot = Math.max(1, v.mine + v.theirs); const ahead = v.mine > v.theirs, tie = v.mine === v.theirs;
  const Emb = ({ c }: { c: any }) => <div className="w-14 h-14 brut flex items-center justify-center font-display font-black text-[26px] text-[#131210]" style={{ background: BG[c?.color || 0] }}>{c?.emblem || '?'}</div>;
  return <div className="brut hard mb-4 overflow-hidden" style={{ background: 'linear-gradient(160deg,#3b1d6e,#131210)' }}>
    <div className="flex items-center justify-between px-3 pt-2.5 text-white"><div className="font-display font-black uppercase text-[18px] flex items-center gap-1.5">⚔ Guerra de clubes</div><span className="mono text-[10px] text-[#F5C542]">ACABA EN {fmtLeft(v.end - now).toUpperCase()}</span></div>
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-3 text-white">
      <div className="flex flex-col items-center text-center"><Emb c={a} /><div className="font-display font-black uppercase text-[13px] mt-1 truncate max-w-full">{a?.name || 'Tu club'}</div><div className="font-display font-black text-[30px] leading-none tabular-nums">{fmt(v.mine)}</div></div>
      <div className="font-display font-black text-[20px] text-[#F5C542]">VS</div>
      <div className="flex flex-col items-center text-center"><Emb c={b} /><div className="font-display font-black uppercase text-[13px] mt-1 truncate max-w-full">{b?.name || 'Rival'}</div><div className="font-display font-black text-[30px] leading-none tabular-nums">{fmt(v.theirs)}</div></div>
    </div>
    <div className="mx-3 h-3 rounded-full overflow-hidden flex bg-white/10"><div style={{ width: `${(v.mine / tot) * 100}%`, background: '#22C55E' }} /><div style={{ width: `${(v.theirs / tot) * 100}%`, background: '#E5391B' }} /></div>
    <div className="px-3 py-2 text-white mono text-[11px] text-center" style={{ color: ahead ? '#86EFAC' : tie ? '#EDE7D8' : '#FCA5A5' }}>{ahead ? `VAIS GANANDO POR ${fmt(v.mine - v.theirs)}` : tie ? 'EMPATE' : `OS SACAN ${fmt(v.theirs - v.mine)} PUNTOS`}</div>
    <div className="bg-black/30 px-3 py-2.5 text-white flex items-center gap-2">
      <div className="flex-1 min-w-0"><div className="mono text-[10px] text-[#C9A7E8]">TÚ HAS APORTADO</div><div className="font-display font-black text-[20px] leading-none">{fmt(v.myPts)} pts</div></div>
      <Btn className="!min-h-[38px] !text-[12px]" onClick={() => sendChat('frase', ahead ? '⚔ ¡Vamos ganando! ¡No aflojéis!' : '⚔ ¡Nos están pasando! ¡A jugar!')}>📣 Avisar al club</Btn>
    </div>
    {v.top.length > 0 && <div className="px-3 py-2 flex gap-2 overflow-x-auto no-scrollbar">{v.top.slice(0, 8).map((t, i) => <div key={t.p.uid} className="flex flex-col items-center w-[54px] shrink-0 text-white"><div className="relative"><Avatar dna={t.p.dna} size={36} />{i === 0 && <span className="absolute -top-2 -right-2 text-[14px]">👑</span>}</div><span className="mono text-[9px] truncate w-full text-center">{t.p.nick}</span><span className="mono text-[9px] text-[#F5C542]">{t.v}</span></div>)}</div>}
    <div className="px-3 pb-3 text-white/80 font-serif text-[12px] leading-snug">Suman puntos todas tus partidas: juegos (10-30), casino ({WAR_PTS.casino}), duelos ({WAR_PTS.duel}, {WAR_PTS.duel + WAR_PTS.duelWin} si ganas) y retos ganados ({WAR_PTS.chalWin}). El domingo a las 23:59 gana el club con más puntos: cofre de {rewardLine(WAR_CHEST)} para quien haya jugado. Si perdéis: {rewardLine(WAR_CONSOLATION)}.</div>
  </div>;
}
