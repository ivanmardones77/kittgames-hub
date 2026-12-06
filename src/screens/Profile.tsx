import React, { useState } from 'react';
import { Pencil, Settings, Swords, Trophy, Gamepad2, Dices, History, UserPlus, Users } from 'lucide-react';
import { useStore, playerById, gameRank, leagueBoard, setNick, setTitle, isFriend, addFriend, headToHead } from '../lib/store';
import { levelFromXp, divisionOf } from '../lib/economy';
import { GAME, PLAYABLES } from '../lib/games';
import { ITEMS, ITEM, BG } from '../lib/avatar/catalog';
import { Avatar, Btn, H, Label, Bar, BotTag, Sticker, Car, cx, Sheet } from '../components/ui';
import { Nav } from '../components/shell';
import { RivalPicker } from './Play';
import { BetChips } from './Bets';
import { fmt, newSeed } from '../lib/rng';
import { Cover } from '../components/Cover';

export function Profile({ go, uid }: { go: (n: Nav) => void; uid?: string }) {
  const meP = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!;
  const p = useStore((s) => (uid ? playerById(uid, s) : s.me), [uid]) || meP;
  const lb = useStore((s) => leagueBoard(s)); const clubs = useStore((s) => s.others);
  const isMe = p.uid === meP.uid;
  const friend = useStore((s) => isFriend(p.uid, s), [p.uid]); const h2h = useStore((s) => headToHead(p.uid, s), [p.uid]);
  const lv = levelFromXp(p.xp || 0);
  const lp = lb.find((r) => r.p.uid === p.uid)?.lp || 0; const div = divisionOf(lp);
  const [edit, setEdit] = useState(false); const [nick, setN] = useState(p.nick);
  const [pickGame, setPickGame] = useState(false); const [bet, setBet] = useState(0);
  const [game, setGame] = useState<string | null>(null);
  const stickerItems = ITEMS.filter((i) => i.slot === 'sticker');
  const titles = w.inv.filter((i) => ITEM[i]?.slot === 'title');
  const rare = isMe ? w.inv.filter((i) => ['rara', 'epica', 'legendaria'].includes(ITEM[i]?.rarity) && !['sticker', 'emote', 'title'].includes(ITEM[i]?.slot)) : [];
  return <div className="max-w-[560px] mx-auto px-3 pb-28 pt-3">
    <div className="brut hard overflow-hidden mb-4 relative" style={{ background: BG[p.dna.bg] }}>
      <div className="absolute inset-0 stripes" />
      <div className="relative flex items-end gap-2 p-3">
        <Avatar dna={p.dna} crop="full" size={128} frame={false} className="bob" />
        <div className="flex-1 min-w-0 pb-2 text-[#131210]">
          <div className="mono text-[10px]">{ITEM[p.title]?.name?.toUpperCase() || 'JUGADOR'}{p.bot ? ' · IA' : ''}</div>
          <div className={cx('font-display font-black uppercase leading-none break-all', p.nick.length > 12 ? 'text-[19px]' : p.nick.length > 8 ? 'text-[23px]' : 'text-[30px]')}>{p.nick}</div>
          <div className="mono text-[11px] mt-1">Nivel {p.level} · Liga {div.name}</div>
          {isMe && <div className="mt-2"><Bar value={lv.into} max={lv.need} color="#131210" /><div className="mono text-[9px] mt-0.5">{lv.into}/{lv.need} XP para el nivel {lv.level + 1}</div></div>}
        </div>
      </div>
    </div>
    {isMe ? <div className="grid grid-cols-3 gap-2 mb-5">
      <Btn onClick={() => go({ s: 'editor' })}><Pencil size={15} />Avatar</Btn>
      <Btn kind="ghost" onClick={() => { setN(p.nick); setEdit(true); }}>Nombre</Btn>
      <Btn kind="ghost" onClick={() => go({ s: 'ajustes' })}><Settings size={15} />Ajustes</Btn>
    </div> : <div className="mb-5">
      <div className="flex gap-2"><Btn className="flex-1" onClick={() => setPickGame(true)}><Swords size={16} />Retar a {p.nick}</Btn>
        {friend ? <Btn kind="ghost" onClick={() => go({ s: 'amigos' })}><Users size={16} />Amigos</Btn> : <Btn kind="ghost" onClick={() => addFriend(p.uid)}><UserPlus size={16} />Añadir amigo</Btn>}</div>
      {h2h.total > 0 && <div className="brut bg-card mt-2 px-3 py-2 flex items-center justify-between"><span className="mono text-[11px] text-ink2">TÚ CONTRA {p.nick.toUpperCase()}</span><span className="font-display font-black text-[20px] tabular-nums">{h2h.w} - {h2h.l}{h2h.t ? <span className="mono text-[11px] text-ink2 ml-1">({h2h.t} emp.)</span> : null}</span></div>}
    </div>}

    <div className="grid grid-cols-4 gap-2 mb-6 text-center">
      {[[<Gamepad2 size={16} key="g" />, 'Partidas', p.stats.plays], [<Swords size={16} key="s" />, 'Retos', `${p.stats.chalWon}-${p.stats.chalLost}`], [<Trophy size={16} key="t" />, 'Trofeos', p.stats.trophies], [<Dices size={16} key="d" />, 'Casino', p.stats.casinoWon]].map(([ic, l, v], i) => (
        <div key={i} className="brut bg-card p-2"><div className="flex justify-center text-ink2">{ic as any}</div><div className="font-display font-black text-xl leading-none mt-1">{v as any}</div><div className="mono text-[9px] text-ink2">{l as string}</div></div>
      ))}
    </div>

    <H n="01">Récords</H>
    <div className="flex flex-col gap-2 mb-6">{PLAYABLES.map((g) => { const b = p.best[g.id]; const r = b ? gameRank(g.id, p.uid) : undefined; return <div key={g.id} className="brut bg-card flex items-center gap-3 p-1.5">
      <Cover id={g.id} dna={p.dna} level={p.level} px={60} className="w-11 h-11 border-2 border-[#131210]" />
      <div className="flex-1 font-display font-black uppercase text-[14px]">{g.name}</div>
      <div className="text-right pr-2"><div className="font-display font-black tabular-nums">{b ? fmt(b.s) : '—'}</div>{r && <div className="mono text-[9px] text-ink2">{r}º global</div>}</div>
    </div>; })}</div>

    <H n="02">Garaje</H>
    <div className="brut bg-card p-3 mb-6 flex items-center gap-4"><Car dna={p.dna} level={p.level} size={56} /><div className="font-serif text-ink2 text-[14px]">{ITEM[p.dna.car.body]?.name} con vinilo {ITEM[p.dna.car.decal]?.name.toLowerCase()} y ruedas {ITEM[p.dna.car.wheels]?.name.toLowerCase()}. Es el coche que sale en TURBO KITT.</div></div>

    {isMe && rare.length > 0 && <><H n="03">Vitrina</H>
      <div className="grid grid-cols-4 gap-2 mb-6">{rare.slice(0, 12).map((id) => <div key={id} className="brut bg-card p-1 text-center"><div className="mono text-[9px] truncate">{ITEM[id].name}</div><div className="h-1 mt-1" style={{ background: { rara: '#2B45D8', epica: '#C9A7E8', legendaria: '#E5391B' }[ITEM[id].rarity as 'rara'] }} /></div>)}</div></>}

    <H n="04" right={<span className="mono text-[10px] text-ink2">{p.stickers.length}/{stickerItems.length}</span>}>Álbum de pegatinas</H>
    <div className="grid grid-cols-4 gap-2 mb-6">{stickerItems.map((s) => { const has = p.stickers.includes(s.id) || (isMe && w.inv.includes(s.id)); return <div key={s.id} className={cx('brut bg-card p-1 flex items-center justify-center aspect-square', !has && 'opacity-25 grayscale')}><Sticker id={s.id} size={60} /></div>; })}</div>

    {isMe && <><H n="05">Últimas partidas</H>
      <div className="flex flex-col gap-1.5">{w.history.slice(0, 10).map((h, i) => <div key={i} className="brut bg-card px-2 py-1.5 flex items-center gap-2 text-[14px]"><History size={14} className="text-ink2" /><span className="flex-1 font-serif">{GAME[h.game]?.name}</span><span className="mono text-[10px] text-ink2">{h.ctx}</span><span className={cx('mono tabular-nums', !h.ok && 'line-through text-ink2')}>{fmt(h.s)}</span></div>)}
        {w.history.length === 0 && <div className="font-serif text-ink2">Aún no has jugado.</div>}</div></>}

    <Sheet open={edit} onClose={() => setEdit(false)} title="Tu nombre y título">
      <Label className="mb-1">Nombre</Label>
      <input value={nick} onChange={(e) => setN(e.target.value.replace(/[<>]/g, '').slice(0, 18))} className="w-full brut bg-bg2 p-2 font-display font-black text-xl mb-3" aria-label="Nombre" />
      <Btn className="w-full mb-4" disabled={nick.trim().length < 3} onClick={() => { setNick(nick); setEdit(false); }}>Guardar nombre</Btn>
      <Label className="mb-1">Título</Label>
      <div className="flex flex-wrap gap-2">{titles.map((t) => <button key={t} onClick={() => setTitle(t)} className={cx('brut px-2 py-1 mono text-[11px]', meP.title === t ? 'bg-accent text-accentInk' : 'bg-card')}>{ITEM[t].name}</button>)}</div>
    </Sheet>
    <Sheet open={pickGame} onClose={() => setPickGame(false)} title={`Retar a ${p.nick}`}>
      <BetChips value={bet} onChange={setBet} className="mb-3" />
      <div className="grid grid-cols-3 gap-2">{PLAYABLES.map((g) => <button key={g.id} onClick={() => { setPickGame(false); go({ s: 'play', p: { game: g.id, seed: newSeed(), ctx: { type: 'chal-send', to: p.uid, msg: bet ? `Me juego ${bet} monedas` : '¿Lo superas?', bet } } }); }} className="brut bg-card p-1 lift"><Cover id={g.id} dna={meP.dna} level={meP.level} px={120} className="" /><div className="mono text-[10px] mt-1">{g.name}</div></button>)}</div>
    </Sheet>
  </div>;
}
