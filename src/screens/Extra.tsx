import { Ico } from '../components/Ico';
import React, { useState } from 'react';
import { Lock, Check, Gift, Flame, Info } from 'lucide-react';
import { AvisosSettings } from './Avisos';
import { useStore, claimPass, passTier, buyPremiumPass, claimMission, missionsReady, buyGems, buyCoins, setTheme, setSound, setTestAll, resetAll, devMode } from '../lib/store';
import { PASS_TIERS, PASS_XP, PASS_PRICE_GEMS, passReward, SEASON, GEM_PACKS, COIN_PACKS, STREAK, Reward } from '../lib/economy';
import { dailyMissions, currentEvent, SEASON_MISSIONS, MissionDef, rewardLine } from '../lib/missions';
import { Tabs } from '../components/ui';
import { ITEM } from '../lib/avatar/catalog';
import { Avatar, Btn, H, Label, Bar, Price, Sticker, cx, Card, GemIcon, CoinIcon } from '../components/ui';
import { Nav } from '../components/shell';
import { fmt, fmtLeft, endOfDay } from '../lib/rng';
import { applyItem } from './Bazar';

function RewardBox({ r, dna }: { r: ReturnType<typeof passReward>; dna: any }) {
  if (r.item) { const it = ITEM[r.item]; return <div className="flex flex-col items-center gap-0.5">{it.slot === 'sticker' ? <Sticker id={it.id} size={34} /> : it.slot === 'emote' ? <span className="text-2xl">{it.text}</span> : ['top', 'hat', 'frame'].includes(it.slot) ? <Avatar dna={applyItem(dna, it)} size={34} frame={it.slot === 'frame'} /> : <Gift size={22} />}<span className="mono text-[8px] text-center leading-tight line-clamp-2">{it.name}</span></div>; }
  return <div className="flex flex-col items-center"><Price coins={r.coins} gems={r.gems} size={13} /></div>;
}

export function Pase() {
  const me = useStore((s) => s.me)!; const w = useStore((s) => s.wallet)!; const tier = useStore((s) => passTier(s)); const now = useStore((s) => s.now);
  const into = w.pass.xp - tier * PASS_XP;
  return <div className="max-w-[560px] mx-auto px-3 pb-28 pt-3">
    <div className="brut hard bg-accent text-accentInk p-4 mb-4 flex items-center gap-3">
      <div className="flex-1"><div className="mono text-[10px]">TERMINA EN {fmtLeft(SEASON.ends.getTime() - now).toUpperCase()}</div><div className="font-display font-black uppercase text-[28px] leading-none">{SEASON.name}</div>
        <div className="mt-2"><Bar value={tier >= PASS_TIERS ? PASS_XP : into} max={PASS_XP} color="#E8B71A" /><div className="mono text-[10px] mt-1">Nivel {tier}/{PASS_TIERS} · {tier >= PASS_TIERS ? 'completo' : `${into}/${PASS_XP} XP`}</div></div></div>
      <Avatar dna={{ ...me.dna, top: 't_pase', hat: 'g_corona' }} crop="full" pose="win" size={80} frame={false} />
    </div>
    {!w.pass.premium && <Card className="p-3 mb-4 flex items-center gap-3"><div className="flex-1 font-serif text-[14px]">El pase premium añade la <b>corona</b>, la <b>chaqueta T1</b>, ruedas neón y gemas en la fila de abajo.</div><Btn onClick={buyPremiumPass} disabled={w.gems < PASS_PRICE_GEMS}>Premium <Price gems={PASS_PRICE_GEMS} /></Btn></Card>}
    <p className="font-serif text-ink2 text-[14px] mb-3">Todo el XP que ganas jugando también hace subir el pase.</p>
    <div className="overflow-x-auto no-scrollbar -mx-3 px-3"><div className="flex gap-2 w-max pb-2">
      {Array.from({ length: PASS_TIERS }, (_, i) => i + 1).map((t) => {
        const reached = t <= tier;
        const cell = (premium: boolean) => { const key = (premium ? 'p' : 'f') + t; const got = w.pass.claimed.includes(key); const can = reached && !got && (!premium || w.pass.premium);
          return <button onClick={() => can && claimPass(t, premium)} disabled={!can} className={cx('w-[84px] h-[92px] brut flex items-center justify-center relative p-1', premium ? 'bg-lila text-[#131210]' : 'bg-card', can && 'outline outline-[3px] outline-mostaza lift')}>
            <RewardBox r={passReward(t, premium)} dna={me.dna} />
            {got && <span className="absolute inset-0 bg-[#131210]/60 flex items-center justify-center text-white"><Check /></span>}
            {!reached && <Lock size={12} className="absolute top-1 right-1 opacity-60" />}
            {premium && !w.pass.premium && <Lock size={12} className="absolute top-1 left-1" />}
          </button>; };
        return <div key={t} className="flex flex-col gap-1.5 items-center">
          <span className={cx('mono text-[10px] px-1.5 border-2 border-line', reached ? 'bg-accent text-accentInk' : 'bg-card')}>{t}</span>
          {cell(false)}{cell(true)}
        </div>;
      })}
    </div></div>
    <div className="flex gap-4 mono text-[10px] text-ink2 mt-2"><span>Arriba: gratis</span><span>Abajo: premium</span></div>
  </div>;
}

function RewardTag({ r }: { r: Reward }) {
  return <span className="flex items-center gap-1 flex-wrap justify-end">
    {r.coins ? <Price coins={r.coins} size={12} /> : null}{r.gems ? <Price gems={r.gems} size={12} /> : null}
    {r.pack ? <span className="mono text-[10px] brut bg-lila text-[#131210] px-1">🎴×{r.pack}</span> : null}
    {r.gpack ? <span className="mono text-[10px] brut bg-mostaza text-[#131210] px-1">🎴 DORADO×{r.gpack}</span> : null}
  </span>;
}
function MissionRow({ d, prog, claimed, onClaim }: { d: MissionDef; prog: number; claimed: boolean; onClaim: () => void }) {
  const done = prog >= d.goal;
  return <div className={cx('brut p-3', done && !claimed ? 'bg-mostaza text-[#131210] hard-sm' : 'bg-card')}>
    <div className="flex items-start justify-between gap-2 mb-2"><div className="font-display font-black uppercase leading-tight">{d.text}</div><RewardTag r={d.reward} /></div>
    <div className="flex items-center gap-3"><Bar value={prog} max={d.goal} className="flex-1" /><span className="mono text-[11px] tabular-nums">{fmt(Math.min(prog, d.goal))}/{fmt(d.goal)}</span>
      {claimed ? <span className="mono text-[11px] flex items-center gap-1"><Check size={14} />Hecho</span> : <Btn onClick={onClaim} disabled={!done}>Recoger</Btn>}</div>
  </div>;
}

export function Misiones() {
  const w = useStore((s) => s.wallet)!; const now = useStore((s) => s.now);
  const [tab, setTab] = useState<'day' | 'ev' | 'season'>('day');
  const defs = dailyMissions(w.missions.day);
  const ev = currentEvent(now); const evp = w.ev && w.ev.k === ev.key ? w.ev : { k: ev.key, prog: {}, claimed: [] as string[] };
  const sm = w.sm || { k: '', prog: {}, claimed: [] as string[] };
  const ready = useStore((s) => missionsReady(s));
  const nDay = w.missions.list.filter((m) => { const d = defs.find((x) => x.id === m.id); return d && !m.claimed && m.prog >= d.goal; }).length;
  const nEv = ev.def.missions.filter((d) => (evp.prog[d.id] || 0) >= d.goal && !evp.claimed.includes(d.id)).length;
  const nSe = SEASON_MISSIONS.filter((d) => (sm.prog[d.id] || 0) >= d.goal && !sm.claimed.includes(d.id)).length;
  const allEv = ev.def.missions.every((d) => evp.claimed.includes(d.id));
  return <div className="max-w-[560px] mx-auto px-3 pb-28 pt-3">
    <h1 className="font-display font-black uppercase text-[40px] leading-none mb-1">Misiones</h1>
    <div className="mono text-[11px] text-ink2 mb-3">{ready ? `${ready} premio${ready > 1 ? 's' : ''} por recoger` : 'Completa misiones para ganar monedas, gemas y sobres de stickers'}</div>
    <Tabs value={tab} onChange={setTab} className="mb-4" items={[{ id: 'day', label: 'Diarias', badge: nDay }, { id: 'ev', label: 'Evento', badge: nEv + (allEv && !evp.claimed.includes('prize') ? 1 : 0) }, { id: 'season', label: 'Temporada', badge: nSe }]} />
    {tab === 'day' && <>
      <div className="mono text-[10px] text-ink2 mb-2">NUEVAS EN {fmtLeft(endOfDay().getTime() - now).toUpperCase()}</div>
      <div className="flex flex-col gap-3 mb-6">{w.missions.list.map((m) => { const d = defs.find((x) => x.id === m.id); if (!d) return null;
        return <MissionRow key={m.id} d={d} prog={m.prog} claimed={m.claimed} onClaim={() => claimMission(m.id, 'day')} />; })}</div>
      <H n="R" right={<span className="mono text-[11px] flex items-center gap-1"><Ico name="flame" size={18} />{w.streak.count} días</span>}>Racha diaria</H>
      <div className="grid grid-cols-7 gap-1.5">{STREAK.map((r, i) => { const day = ((w.streak.count - 1) % 7); return <div key={i} className={cx('brut p-1 flex flex-col items-center gap-1', i <= day ? 'bg-accent text-accentInk' : 'bg-card')}><span className="mono text-[9px]">D{i + 1}</span>{r.gems ? <GemIcon size={16} /> : <CoinIcon size={16} />}<span className="mono text-[9px]">{r.gems || r.coins}</span></div>; })}</div>
      <p className="font-serif text-ink2 text-[14px] mt-2">Entra cada día para no perder la racha. El día 7 da 20 gemas.</p>
    </>}
    {tab === 'ev' && <>
      <div className="brut hard p-4 mb-4 relative overflow-hidden" style={{ background: ev.def.color, color: ev.def.ink }}>
        <div className="mono text-[10px] opacity-85">EVENTO · TERMINA EN {fmtLeft(ev.end - now).toUpperCase()}</div>
        <div className="font-display font-black uppercase text-[28px] leading-none mt-1">{ev.def.name}</div>
        <p className="font-serif text-[14px] mt-1 opacity-90">{ev.def.desc}</p>
        <div className="mt-3 flex items-center gap-2 mono text-[11px]">PREMIO FINAL: <span className="brut bg-[#131210] text-[#F5C542] px-2 py-0.5">{rewardLine(ev.def.prize)}</span></div>
      </div>
      <div className="flex flex-col gap-3 mb-4">{ev.def.missions.map((d) => <MissionRow key={d.id} d={d} prog={evp.prog[d.id] || 0} claimed={evp.claimed.includes(d.id)} onClaim={() => claimMission(d.id, 'ev')} />)}</div>
      <div className={cx('brut p-3 flex items-center gap-3', allEv && !evp.claimed.includes('prize') ? 'bg-mostaza text-[#131210] hard-sm' : 'bg-card')}>
        <Gift size={28} /><div className="flex-1"><div className="font-display font-black uppercase leading-none">Premio del evento</div><div className="mono text-[10px] mt-1">{rewardLine(ev.def.prize)} · completa las 3</div></div>
        {evp.claimed.includes('prize') ? <span className="mono text-[11px] flex items-center gap-1"><Check size={14} />Hecho</span> : <Btn disabled={!allEv} onClick={() => claimMission('prize', 'ev')}>Recoger</Btn>}
      </div>
      <p className="mono text-[10px] text-ink2 mt-3">Siguiente evento: {ev.next.name}. Cada evento dura 3 días.</p>
    </>}
    {tab === 'season' && <>
      <div className="mono text-[10px] text-ink2 mb-2">{SEASON.name.toUpperCase()} · TERMINA EN {fmtLeft(SEASON.ends.getTime() - now).toUpperCase()}</div>
      <div className="flex flex-col gap-3">{SEASON_MISSIONS.map((d) => <MissionRow key={d.id} d={d} prog={sm.prog[d.id] || 0} claimed={sm.claimed.includes(d.id)} onClaim={() => claimMission(d.id, 'season')} />)}</div>
    </>}
  </div>;
}

export function Tienda() {
  const w = useStore((s) => s.wallet)!;
  return <div className="max-w-[560px] mx-auto px-3 pb-28 pt-3">
    <h1 className="font-display font-black uppercase text-[40px] leading-none mb-1">Tienda</h1>
    <div className="brut bg-mostaza text-[#131210] p-2.5 mb-4 flex gap-2 items-start font-serif text-[14px]"><Info size={18} className="shrink-0 mt-0.5" />Prototipo: las compras son simuladas y no se cobra nada. Las monedas y gemas no se pueden cambiar por dinero.</div>
    <H n="01">Gemas</H>
    <div className="grid grid-cols-2 gap-2 mb-6">{GEM_PACKS.map((p, i) => <button key={p.id} onClick={() => buyGems(p.id)} className="brut hard-sm lift bg-card p-3 text-left relative">
      {p.tag && <span className="absolute -top-2 right-2 mono text-[9px] bg-accent text-accentInk px-1.5 border-2 border-line">{p.tag}</span>}
      <div className="flex items-center gap-1 mb-1">{Array.from({ length: i + 1 }).map((_, k) => <GemIcon key={k} size={22} />)}</div>
      <div className="font-display font-black text-[26px] leading-none">{fmt(p.gems)}</div><div className="mono text-[11px] mt-1">{p.price}</div>
    </button>)}</div>
    <H n="02">Monedas con gemas</H>
    <div className="grid grid-cols-3 gap-2">{COIN_PACKS.map((p) => <button key={p.id} onClick={() => buyCoins(p.id)} disabled={w.gems < p.gems} className="brut bg-card p-3 lift disabled:opacity-50 text-left">
      <div className="flex items-center gap-1"><CoinIcon size={20} /><span className="font-display font-black text-xl">{fmt(p.coins)}</span></div><div className="mt-1"><Price gems={p.gems} size={12} /></div>
    </button>)}</div>
  </div>;
}

export function Ajustes() {
  const w = useStore((s) => s.wallet)!; const b = useStore((s) => s.backend);
  const themes = [['mundi', 'Mundi', '#5B21B6', '#D946EF'], ['noche', 'Noche (cartucho)', '#131210', '#E5391B'], ['papel', 'Papel', '#EDE7D8', '#E5391B'], ['neon', 'Neón', '#1B1036', '#D946EF'], ['esmeralda', 'Esmeralda', '#0A2618', '#22C55E'], ['oro', 'Oro', '#18140C', '#F5B41E'], ['azul', 'Azul clásico', '#0C1430', '#2563EB']] as const;
  return <div className="max-w-[560px] mx-auto px-3 pb-28 pt-3">
    <h1 className="font-display font-black uppercase text-[40px] leading-none mb-4">Ajustes</h1>
    <H n="01">Tema</H>
    <div className="grid grid-cols-3 gap-2 mb-6">{themes.map(([id, n, bg, ac]) => <button key={id} onClick={() => setTheme(id as any)} className={cx('brut p-2 text-left lift', w.settings.theme === id && 'outline outline-[3px] outline-offset-2 outline-[rgb(var(--accent))]')} style={{ background: bg }}>
      <div className="h-8 border-2 border-[#131210]" style={{ background: ac }} /><div className="mono text-[11px] mt-1.5" style={{ color: id === 'papel' ? '#131210' : '#fff' }}>{n}</div></button>)}</div>
    <H n="02">Sonido</H>
    <div className="flex gap-2 mb-6"><Btn kind={w.settings.sound ? 'primary' : 'ghost'} onClick={() => setSound(true)}>Activado</Btn><Btn kind={!w.settings.sound ? 'primary' : 'ghost'} onClick={() => setSound(false)}>Silencio</Btn></div>
    {devMode() && <>
    <Label className="mb-2">Modo prueba (solo desarrollo)</Label>
    <p className="font-serif text-[14px] text-ink2 mb-2">Desbloquea todos los juegos, todo el Bazar y el pase premium, con saldo de sobra. Al volver a «Normal» empiezas de cero. Solo lo ves tú porque abriste la web con #dev.</p>
    <div className="flex gap-2 mb-6"><Btn kind={w.settings.testAll ? 'primary' : 'ghost'} onClick={() => setTestAll(true)}>Todo desbloqueado</Btn><Btn kind={!w.settings.testAll ? 'primary' : 'ghost'} onClick={() => setTestAll(false)}>Normal</Btn></div>
    </>}
    <AvisosSettings />
    <H n="04">Conexión</H>
    <div className="brut bg-card p-3 mb-6 font-serif text-[14px]">{b?.mode === 'cf' ? <>Conectado a la comunidad de KITTGAMES HUB. Tu perfil, tus marcas y tus amigos se guardan en el servidor; tu monedero se guarda en este dispositivo.</> : b?.mode === 'cloud' ? <>Conectado a la comunidad compartida de claude.ai. Tu perfil y tus marcas los ven los demás; tu monedero es privado.{!b.canWrite && <b className="block mt-1">Tienes acceso de solo lectura: pide permiso de colaborador para guardar.</b>}</> : <>Modo local: todo se guarda en este navegador y la comunidad son jugadores simulados (IA).</>}</div>
    <H n="05">Zona peligrosa</H>
    <Btn kind="ghost" onClick={() => { resetAll(); }}>Borrar perfil y empezar de cero</Btn>
    <p className="mono text-[10px] text-ink2 mt-6">KITTGAMES HUB · prototipo 0.1 · Tangelo Games</p>
  </div>;
}
