import { Ico } from '../components/Ico';
import React, { useMemo, useState } from 'react';
import { Play, Swords, Lock, Trophy, Ghost } from 'lucide-react';
import { GAME, AVATAR_MODE_LABEL } from '../lib/games';
import { useStore, isUnlocked, unlockGame, gameBoard, friendIds, allPlayers } from '../lib/store';
import { localGhost } from '../lib/ghosts';
import { GAME_SRC } from './Play';
import { Cover } from '../components/Cover';
import { Sheet, Btn, Avatar, Label, BotTag, Price, cx } from '../components/ui';
import { Nav } from '../components/shell';
import { RivalPicker } from './Play';
import { fmt, newSeed } from '../lib/rng';

export function GameSheet({ id, onClose, go }: { id: string | null; onClose: () => void; go: (n: Nav) => void }) {
  const me = useStore((s) => s.me); const w = useStore((s) => s.wallet);
  const unlocked = useStore((s) => (id ? isUnlocked(id, s) : false), [id]);
  const board = useStore((s) => (id && GAME[id]?.kind === 'playable' ? gameBoard(id, 'global', s) : []), [id]);
  const [picker, setPicker] = useState(false);
  const fr = useStore((s) => friendIds(s));
  const ps = useStore((s) => allPlayers(s));
  const g = id ? GAME[id] : null;
  if (!g || !me || !w) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;
  const myRank = board.findIndex((r) => r.p.uid === me.uid);
  const play = () => { onClose(); if (g.kind === 'casino') go({ s: g.id as any }); else go({ s: 'play', p: { game: g.id, seed: newSeed(), ctx: { type: 'free' } } }); };
  return <Sheet open={!!id} onClose={onClose} title={g.name}>
    <div className="flex gap-3 mb-3">
      <Cover id={g.id} dna={me.dna} level={me.level} px={140} className="w-[140px] shrink-0 brut hard-sm" />
      <div className="min-w-0">
        <div className="mono text-[10px] text-ink2">{g.serial} · {g.kind === 'casino' ? 'CASINO · MONEDAS DEL JUEGO' : g.src ? 'MUNDICASH · GRÁFICOS ORIGINALES' : 'PLAYABLE · PLAYABLE STUDIO'}</div>
        <div className="font-display font-black uppercase text-[22px] leading-none my-1">{g.tagline}</div>
        <span className="inline-block mono text-[10px] px-1.5 py-0.5 border-2 border-[#131210] mb-2" style={{ background: g.color, color: g.ink }}>{AVATAR_MODE_LABEL[g.avatarMode]}</span>
        <p className="font-serif text-[14px] text-ink2">{g.how}</p>
      </div>
    </div>
    {!unlocked ? <div className="brut bg-card p-3 mb-3">
      <div className="flex items-center gap-2 font-display font-black uppercase mb-1"><Ico name="lock" size={22} />Bloqueado</div>
      <p className="font-serif text-ink2 mb-3">Se desbloquea en el nivel {g.unlockLevel} (vas por el {me.level}). O desbloquéalo ya con gemas.</p>
      <Btn onClick={() => unlockGame(g.id)} disabled={w.gems < g.unlockGems} className="w-full">Desbloquear por <Price gems={g.unlockGems} /></Btn>
    </div> : <div className="flex gap-2 mb-4">
      <Btn onClick={play} className="flex-1"><Play size={16} />Jugar</Btn>
      {g.kind === 'playable' && <Btn kind="ghost" onClick={() => setPicker(true)}><Swords size={16} />Retar</Btn>}
    </div>}
    {unlocked && GAME_SRC[g.id] && (() => {
      // Fantasmas: tu récord (si está grabado en este navegador) y los de tus amigos (y quien va por delante), con su semilla
      const mine = me.best[g.id]; const myG = mine && localGhost(g.id, mine.seed);
      const others = ps.filter((x) => x.uid !== me.uid && !x.bot && x.best[g.id]?.s).sort((a, b) => Number(fr.includes(b.uid)) - Number(fr.includes(a.uid)) || b.best[g.id].s - a.best[g.id].s).slice(0, 6);
      if (!myG && !others.length) return null;
      const race = (spec: any, seed: number) => { onClose(); go({ s: 'play', p: { game: g.id, seed, ctx: { type: 'free' }, ghost: spec } }); };
      return <div className="mb-4">
        <div className="flex items-center gap-1.5 mb-2"><Ghost size={14} /><Label>Corre contra un fantasma</Label></div>
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {myG && <button onClick={() => race({ uid: me.uid, nick: me.nick, dna: me.dna, level: me.level, data: myG }, mine.seed)} className="brut bg-card px-2 py-1.5 flex items-center gap-2 shrink-0 lift">
            <Avatar dna={me.dna} size={30} /><div className="text-left"><div className="font-display font-black text-[12px] uppercase leading-none">Tu récord</div><div className="mono text-[10px] tabular-nums">{fmt(mine.s)}</div></div></button>}
          {others.map((o) => <button key={o.uid} onClick={() => race({ uid: o.uid, nick: o.nick, dna: o.dna, level: o.level }, o.best[g.id].seed)} className="brut bg-card px-2 py-1.5 flex items-center gap-2 shrink-0 lift">
            <Avatar dna={o.dna} size={30} /><div className="text-left"><div className="font-display font-black text-[12px] uppercase leading-none truncate max-w-[90px]">{o.nick}</div><div className="mono text-[10px] tabular-nums">{fmt(o.best[g.id].s)}{fr.includes(o.uid) ? ' · amigo' : ''}</div></div></button>)}
        </div>
        <p className="mono text-[10px] text-ink2 mt-1">Misma pista que su récord: lo verás correr a tu lado.</p>
      </div>;
    })()}
    {g.kind === 'playable' && <>
      <div className="flex items-center justify-between mb-2"><Label>Ranking global</Label>{me.best[g.id] && <span className="mono text-[10px]">Tu mejor: {fmt(me.best[g.id].s)}{myRank >= 0 ? ` · ${myRank + 1}º` : ''}</span>}</div>
      <div className="flex flex-col gap-1.5">{board.slice(0, 5).map((r, i) => (
        <div key={r.p.uid} className={cx('brut px-2 py-1.5 flex items-center gap-2', r.p.uid === me.uid ? 'bg-accent text-accentInk' : 'bg-card')}>
          <span className="font-display font-black w-6 text-center">{i + 1}</span><Avatar dna={r.p.dna} size={28} /><span className="flex-1 truncate font-serif">{r.p.nick}{r.p.bot && <BotTag />}</span><span className="mono text-[12px] tabular-nums">{fmt(r.s)}</span>
        </div>))}</div>
      <button onClick={() => { onClose(); go({ s: 'social', p: { tab: 'ranking', game: g.id } }); }} className="mono text-[11px] text-accent mt-2 flex items-center gap-1"><Trophy size={12} />Ranking completo</button>
    </>}
    <RivalPicker open={picker} onClose={() => setPicker(false)} game={g.id} onPick={(uid, bet) => { setPicker(false); onClose(); go({ s: 'play', p: { game: g.id, seed: newSeed(), ctx: { type: 'chal-send', to: uid, msg: bet ? `Me juego ${bet} monedas` : '¿Lo superas?', bet } } }); }} />
  </Sheet>;
}
