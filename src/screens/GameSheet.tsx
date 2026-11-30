import { Ico } from '../components/Ico';
import React, { useMemo, useState } from 'react';
import { Play, Swords, Lock, Trophy } from 'lucide-react';
import { GAME, AVATAR_MODE_LABEL } from '../lib/games';
import { useStore, isUnlocked, unlockGame, gameBoard } from '../lib/store';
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
    {g.kind === 'playable' && <>
      <div className="flex items-center justify-between mb-2"><Label>Ranking global</Label>{me.best[g.id] && <span className="mono text-[10px]">Tu mejor: {fmt(me.best[g.id].s)}{myRank >= 0 ? ` · ${myRank + 1}º` : ''}</span>}</div>
      <div className="flex flex-col gap-1.5">{board.slice(0, 5).map((r, i) => (
        <div key={r.p.uid} className={cx('brut px-2 py-1.5 flex items-center gap-2', r.p.uid === me.uid ? 'bg-accent text-accentInk' : 'bg-card')}>
          <span className="font-display font-black w-6 text-center">{i + 1}</span><Avatar dna={r.p.dna} size={28} /><span className="flex-1 truncate font-serif">{r.p.nick}{r.p.bot && <BotTag />}</span><span className="mono text-[12px] tabular-nums">{fmt(r.s)}</span>
        </div>))}</div>
      <button onClick={() => { onClose(); go({ s: 'social', p: { tab: 'ranking', game: g.id } }); }} className="mono text-[11px] text-accent mt-2 flex items-center gap-1"><Trophy size={12} />Ranking completo</button>
    </>}
    <RivalPicker open={picker} onClose={() => setPicker(false)} game={g.id} onPick={(uid) => { setPicker(false); onClose(); go({ s: 'play', p: { game: g.id, seed: newSeed(), ctx: { type: 'chal-send', to: uid, msg: '¿Lo superas?' } } }); }} />
  </Sheet>;
}
