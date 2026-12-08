import { useRef, useSyncExternalStore } from 'react';
import { Backend, connectBackend } from './backend';
import { PublicProfile, Wallet, Challenge, ChatMsg, ClubDef, DirectMsg } from './model';
import { DNA, dnaItemIds, DEFAULT_DNA } from './avatar/dna';
import { BASE_ITEMS, ITEM } from './avatar/catalog';
import { botProfiles, botAnswer, botChallengesFor, botChat, botScore, botPlaysTournament, BOT_CLUBS } from './bots';
import { levelFromXp, playReward, leaguePoints, STREAK, Reward, passReward, PASS_TIERS, PASS_XP, PASS_PRICE_GEMS, GEM_PACKS, COIN_PACKS } from './economy';
import { GAME, verifyRun, RunReport } from './games';
import { activeTournaments, pastTournaments, Tournament } from './tournaments';
import { dayKey, weekKey, uid as mkUid, hashStr } from './rng';
import { friendCode, parseCode } from './friends';
import { WAR_CHEST, WAR_CONSOLATION, WAR_PTS, warPointsForRun, prevWeekKey, botOpponent, clubWarScore, weekBounds } from './war';
import { serverBase } from './server';
import { PAGES, ALBUM_IDS, ALBUM_REWARD, PACKS, rollPack, botDupes, isSticker } from './album';
import { dailyMissions, currentEvent, SEASON_MISSIONS, seasonKey, matches, MKind, MissionDef, rewardLine } from './missions';
import { registerSW, syncPush, enablePush, disablePush, setPushPrefs, testPush, pushSupport, pushSaved, permission, PushPrefs } from './push';

export type Toast = { id: string; text: string; kind?: 'ok' | 'warn' | 'reward' };
export interface Popup { kind: 'levelup' | 'streak' | 'reward' | 'info' | 'challenge'; title: string; body?: string; reward?: Reward; level?: number; chal?: Challenge }
interface State {
  ready: boolean; backend: Backend | null; me: PublicProfile | null; wallet: Wallet | null;
  others: PublicProfile[]; bots: PublicProfile[]; online: { uid: string; nick: string; screen?: string }[];
  toasts: Toast[]; popups: Popup[]; syncError: string | null; now: number;
  msgs: DirectMsg[]; chatWith: string | null; readAt: Record<string, number>; askPush: boolean;
  war: Record<string, string>; // rival de guerra de cada club por semana: 'semana|club' → club rival
}
function loadJSON0(k: string, d: any) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }
let state: State = { ready: false, backend: null, me: null, wallet: null, others: [], bots: botProfiles(), online: [], toasts: [], popups: [], syncError: null, now: Date.now(), msgs: [], chatWith: null, readAt: loadJSON0('kgh.dmread', {}), askPush: false, war: {} };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const setState = (p: Partial<State>) => { state = { ...state, ...p }; emit(); };
export const getState = () => state;
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
// deps: valores de props de los que depende el selector (además del estado)
export function useStore<T>(sel: (s: State) => T, deps: unknown[] = []): T {
  const key = deps.map(String).join('|');
  const ref = useRef<{ s: State | null; k: string; v: T }>({ s: null, k: '', v: undefined as any });
  const get = () => { if (ref.current.s !== state || ref.current.k !== key) ref.current = { s: state, k: key, v: sel(state) }; return ref.current.v; };
  return useSyncExternalStore(subscribe, get);
}

export function toast(text: string, kind: Toast['kind'] = 'ok') {
  const t = { id: mkUid(), text, kind }; setState({ toasts: [...state.toasts, t] });
  setTimeout(() => setState({ toasts: state.toasts.filter((x) => x.id !== t.id) }), 2600);
}
export const popup = (p: Popup) => setState({ popups: [...state.popups, p] });
export const closePopup = () => setState({ popups: state.popups.slice(1) });

// v2 (dic-2026): se acaba el modo prueba para todos. Los monederos anteriores (con todo desbloqueado y saldo de
// sobra) vuelven al inicio; se conservan nivel, récords, amigos y retos.
const WALLET_V = 2;
let walletReset = false;
function newWallet(): Wallet {
  return {
    coins: 600, gems: 30, inv: [...BASE_ITEMS], unlocked: [], pass: { xp: 0, premium: false, claimed: [] },
    missions: { day: '', list: [] }, streak: { last: '', count: 0 }, tAttempts: {}, tClaimed: [], chalSeen: [], chalSettled: [],
    history: [], purchases: [], settings: { theme: 'mundi', sound: true, testAll: false }, created: Date.now(), v: WALLET_V,
  };
}
function fixWallet(w: any): Wallet {
  const n = newWallet();
  if (w && (Number(w.v) || 0) < WALLET_V) {
    walletReset = true;
    w = { ...w, coins: n.coins, gems: n.gems, inv: [...BASE_ITEMS], unlocked: [], pass: { ...n.pass }, purchases: [], tAttempts: {}, settings: { ...n.settings, ...(w.settings || {}), testAll: false }, v: WALLET_V };
  }
  const o = { ...n, ...(w || {}) };
  o.inv = Array.from(new Set([...(Array.isArray(o.inv) ? o.inv : []), ...BASE_ITEMS])).filter((i: string) => ITEM[i]);
  o.settings = { ...n.settings, ...(o.settings || {}) };
  o.pass = { ...n.pass, ...(o.pass || {}) };
  for (const k of ['tAttempts', 'dupes', 'trades']) o[k] = o[k] || {};
  o.packs = o.packs ? { b: 0, g: 0, ...o.packs } : { b: 1, g: 0 }; // un sobre de bienvenida para estrenar el álbum
  for (const k of ['pages', 'betPaid', 'warDone']) o[k] = Array.isArray(o[k]) ? o[k] : [];
  for (const k of ['tClaimed', 'chalSeen', 'chalSettled', 'history', 'purchases', 'unlocked']) o[k] = Array.isArray(o[k]) ? o[k] : [];
  return o.settings.testAll ? testWallet(o) : o;
}
// El avatar solo puede llevar piezas que tienes: las demás vuelven a las básicas.
function ownedDNA(d: DNA, inv: string[]): DNA {
  const o: any = { ...d, car: { ...d.car } }; const D: any = DEFAULT_DNA;
  for (const k of ['hair', 'eyes', 'brows', 'mouth', 'extra', 'top', 'bottom', 'shoes', 'hat', 'glasses', 'acc', 'frame']) if (!inv.includes(o[k])) o[k] = D[k];
  for (const k of ['body', 'decal', 'wheels']) if (!inv.includes(o.car[k])) o.car[k] = D.car[k];
  return o;
}
// Modo prueba (solo para desarrollo; se ve en Ajustes al abrir la web con #dev): todo desbloqueado y saldo de sobra.
export const devMode = () => { try { if (/[#&]dev\b/.test(location.hash)) localStorage.setItem('kgh.dev', '1'); return localStorage.getItem('kgh.dev') === '1'; } catch { return false; } };
function testWallet(o: Wallet): Wallet {
  return { ...o, inv: Object.keys(ITEM), unlocked: Object.keys(GAME), coins: Math.max(o.coins, 99999), gems: Math.max(o.gems, 9999), pass: { ...o.pass, premium: true } };
}
export function setTestAll(on: boolean) {
  const w = { ...state.wallet!, settings: { ...state.wallet!.settings, testAll: on } };
  if (on) { commit(null, testWallet(w)); toast('Modo prueba: todo desbloqueado', 'reward'); return; }
  const n = newWallet();
  const w2 = { ...w, coins: n.coins, gems: n.gems, inv: [...BASE_ITEMS], unlocked: [], pass: { ...n.pass } };
  const me = state.me!;
  commit({ ...me, dna: ownedDNA(me.dna, w2.inv), title: w2.inv.includes(me.title) ? me.title : 'ti_novato', showcase: [] }, w2);
  toast('Modo prueba desactivado: empiezas de cero');
}

// ---------- arranque ----------
let saveTimer: any = null;
function persist(pub: boolean, priv: boolean) {
  const b = state.backend; if (!b) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (pub && state.me) b.savePub({ ...state.me, updatedAt: Date.now() });
    if (priv && state.wallet) b.savePriv(state.wallet);
  }, 400);
}
function commit(me: PublicProfile | null, wallet: Wallet | null) {
  const p: Partial<State> = {};
  if (me) p.me = me; if (wallet) p.wallet = wallet;
  setState(p); persist(!!me, !!wallet);
}

export async function boot() {
  const b = await connectBackend();
  const [pub, priv] = await Promise.all([b.loadPub().catch(() => null), b.loadPriv().catch(() => null)]);
  const wallet = fixWallet(priv);
  let me0 = pub;
  if (walletReset && pub) {
    me0 = { ...pub, dna: ownedDNA(pub.dna, wallet.inv), title: wallet.inv.includes(pub.title) ? pub.title : 'ti_novato', showcase: [] };
  }
  setState({ backend: b, me: me0, wallet, ready: true });
  if (walletReset && pub) {
    persist(true, true);
    popup({ kind: 'info', title: 'Empieza la temporada', body: 'Se acabó el modo de pruebas: todos empezamos de cero con 600 monedas y 30 gemas. Conservas tu nivel, tus récords, tus amigos y tus retos.' });
  } else if (walletReset) persist(false, true);
  applyTheme(wallet.settings.theme);
  b.subscribePlayers((ps) => {
    // los perfiles buscados por código que aún no han llegado en la lista se conservan
    const got = ps.filter((p) => p.uid !== b.uid); const ids = new Set(got.map((p) => p.uid));
    setState({ others: [...got, ...state.others.filter((o) => !ids.has(o.uid) && (state.me?.friends || []).includes(o.uid))], syncError: null });
    settleChallenges(); syncFriends(); notifyMsgs();
  }, (msg) => setState({ syncError: msg }));
  if (b.dm) pollDm();
  // en Cloudflare no hay presencia en vivo: el perfil se «toca» cada 2 minutos para salir como activo
  if (b.mode === 'cf') setInterval(() => { if (state.me && document.visibilityState === 'visible') persist(true, false); }, 120000);
  if (b.room) {
    try {
      b.room.onPeers((peers: any[]) => setState({ online: peers.filter((p) => p && p.uid).map((p) => ({ uid: String(p.uid).slice(0, 80), nick: String(p.nick || '').slice(0, 18), screen: String(p.screen || '').slice(0, 20) })) }));
      b.room.on('ping', (d: any) => { if (d && d.to === b.uid && typeof d.text === 'string') toast(d.text.slice(0, 80), 'reward'); });
    } catch { /* sin sala */ }
  }
  setInterval(() => { setState({ now: Date.now(), bots: botProfiles() }); settleChallenges(); notifyMsgs(); }, 15000);
  if (b.mode === 'cf') { registerSW(onSwMessage); if (pub) setTimeout(() => syncPush(b.uid), 4000); }
  if (pub) onSessionStart();
  if (pub) setTimeout(() => { settleWar(); const c = getState().me?.club; if (c) fetchWar(c); }, 3000);
}
export function setPresence(screen: string) {
  const b = state.backend; if (!b?.room || !state.me) return;
  try { b.room.presence({ uid: b.uid, nick: state.me.nick, screen }); } catch { /* */ }
}
function onSessionStart() {
  const w = { ...state.wallet! };
  const dk = dayKey();
  if (w.missions.day !== dk) w.missions = { day: dk, list: dailyMissions(dk).map((m) => ({ id: m.id, prog: 0, claimed: false })) };
  renewMissions(w);
  if (w.streak.last !== dk) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    const count = w.streak.last === dayKey(y) ? w.streak.count + 1 : 1;
    w.streak = { last: dk, count };
    const rw = STREAK[(count - 1) % STREAK.length];
    applyReward(w, rw);
    popup({ kind: 'streak', title: `Racha de ${count} día${count > 1 ? 's' : ''}`, body: 'Recompensa diaria por entrar', reward: rw });
  }
  // la semana de liga se reinicia
  const me = { ...state.me! };
  if (me.week.k !== weekKey()) me.week = { k: weekKey(), s: {} };
  commit(me, w);
  settleChallenges();
}

function applyReward(w: Wallet, r: Reward) {
  if (r.coins) w.coins += r.coins;
  if (r.gems) w.gems += r.gems;
  if (r.item && !w.inv.includes(r.item)) w.inv = [...w.inv, r.item];
  if (r.pack || r.gpack) w.packs = { b: (w.packs?.b || 0) + (r.pack || 0), g: (w.packs?.g || 0) + (r.gpack || 0) };
}
function rewardText(r: Reward) { return [r.coins && `+${r.coins} monedas`, r.gems && `+${r.gems} gemas`, r.item && ITEM[r.item]?.name, r.pack && `+${r.pack} sobre`, r.gpack && `+${r.gpack} sobre dorado`].filter(Boolean).join(' · '); }

function addXp(me: PublicProfile, w: Wallet, xp: number) {
  const before = levelFromXp(me.xp).level;
  me.xp += xp; w.pass = { ...w.pass, xp: w.pass.xp + xp };
  const after = levelFromXp(me.xp).level; me.level = after;
  if (after > before) {
    const r: Reward = { coins: 100 * after, gems: after % 5 === 0 ? 15 : 3 };
    applyReward(w, r);
    const unlocked = Object.values(GAME).filter((g) => g.unlockLevel > before && g.unlockLevel <= after).map((g) => g.name);
    popup({ kind: 'levelup', title: `¡Nivel ${after}!`, body: unlocked.length ? 'Desbloqueado: ' + unlocked.join(', ') : 'Sigue jugando para desbloquear más juegos', reward: r, level: after });
  }
}

// Misiones: diarias (w.missions), evento (w.ev) y temporada (w.sm). Se renuevan solas al cambiar de día/evento/temporada.
function renewMissions(w: Wallet) {
  const ev = currentEvent();
  if (!w.ev || w.ev.k !== ev.key) w.ev = { k: ev.key, prog: {}, claimed: [] };
  if (!w.sm || w.sm.k !== seasonKey()) w.sm = { k: seasonKey(), prog: {}, claimed: [] };
}
function bumpMission(w: Wallet, kind: MKind | string, ctx: { game?: string; score?: number; n?: number } = {}) {
  const n = ctx.n || 1; const k = kind as MKind;
  renewMissions(w);
  const done: string[] = [];
  const defs = dailyMissions(w.missions.day || dayKey());
  w.missions = { ...w.missions, list: w.missions.list.map((m) => {
    const d = defs.find((x) => x.id === m.id); if (!d || m.prog >= d.goal || !matches(d, k, ctx)) return m;
    const prog = Math.min(d.goal, m.prog + (d.kind === 'score' ? 1 : n)); if (prog >= d.goal) done.push(d.text);
    return { ...m, prog };
  }) };
  const step = (pr: { k: string; prog: Record<string, number>; claimed: string[] }, list: MissionDef[]) => {
    const prog = { ...pr.prog };
    for (const d of list) { const cur = prog[d.id] || 0; if (cur >= d.goal || !matches(d, k, ctx)) continue; prog[d.id] = Math.min(d.goal, cur + (d.kind === 'score' ? 1 : n)); if (prog[d.id] >= d.goal) done.push(d.text); }
    return { ...pr, prog };
  };
  w.ev = step(w.ev!, currentEvent().def.missions);
  w.sm = step(w.sm!, SEASON_MISSIONS);
  done.slice(0, 2).forEach((t) => toast('Misión completada: ' + t, 'reward'));
}
export function missionsReady(s = state) {
  const w = s.wallet; if (!w) return 0;
  const dd = dailyMissions(w.missions.day); const ev = currentEvent(s.now);
  let n = w.missions.list.filter((m) => { const d = dd.find((x) => x.id === m.id); return d && !m.claimed && m.prog >= d.goal; }).length;
  if (w.ev && w.ev.k === ev.key) n += ev.def.missions.filter((d) => (w.ev!.prog[d.id] || 0) >= d.goal && !w.ev!.claimed.includes(d.id)).length + (ev.def.missions.every((d) => w.ev!.claimed.includes(d.id)) && !w.ev.claimed.includes('prize') ? 1 : 0);
  if (w.sm) n += SEASON_MISSIONS.filter((d) => (w.sm!.prog[d.id] || 0) >= d.goal && !w.sm!.claimed.includes(d.id)).length;
  return n;
}
export function trackMission(kind: MKind, ctx: { game?: string; score?: number; n?: number } = {}) { if (!state.wallet) return; const w = { ...state.wallet }; bumpMission(w, kind, ctx); commit(null, w); }

// ---------- perfil ----------
export function createProfile(nick: string, dna: DNA) {
  const b = state.backend!; const wk = weekKey();
  const me: PublicProfile = { uid: b.uid, nick: nick.trim().slice(0, 18), dna, xp: 0, level: 1, title: 'ti_novato', best: {}, week: { k: wk, s: {} }, tourn: {}, chal: [], resp: {}, chat: [], stats: { plays: 0, chalWon: 0, chalLost: 0, casinoWon: 0, trophies: 0 }, showcase: [], stickers: ['st_0'], updatedAt: Date.now() };
  const w = state.wallet || newWallet();
  commit(me, w);
  onSessionStart();
}
export function saveDNA(dna: DNA) {
  const w = state.wallet!; const missing = dnaItemIds(dna).filter((i) => !w.inv.includes(i));
  if (missing.length) { toast('Te faltan piezas: ' + missing.map((i) => ITEM[i]?.name).join(', '), 'warn'); return false; }
  commit({ ...state.me!, dna }, null); toast('Avatar guardado'); return true;
}
export function setNick(nick: string) { if (nick.trim().length < 3) return; commit({ ...state.me!, nick: nick.trim().slice(0, 18) }, null); }
export function setTitle(id: string) { if (!state.wallet!.inv.includes(id)) return; commit({ ...state.me!, title: id }, null); }
export function setShowcase(ids: string[]) { commit({ ...state.me!, showcase: ids.slice(0, 6) }, null); }
export function setTheme(t: Wallet['settings']['theme']) { applyTheme(t); commit(null, { ...state.wallet!, settings: { ...state.wallet!.settings, theme: t } }); }
export function setSound(on: boolean) { commit(null, { ...state.wallet!, settings: { ...state.wallet!.settings, sound: on } }); }
export function applyTheme(t: string) { document.documentElement.dataset.kgh = t; document.documentElement.dataset.skin = t === 'mundi' ? 'mundi' : 'brut'; }
export async function resetAll() { await state.backend?.reset(); try { localStorage.clear(); } catch { /* */ } location.reload(); }

// ---------- partidas ----------
export type PlayCtx = { type: 'free' } | { type: 'duel'; room: string | null; rival: string } | { type: 'tourn'; tid: string } | { type: 'chal-send'; to: string; msg?: string; bet?: number } | { type: 'chal-answer'; chal: Challenge };
export interface RunResult { ok: boolean; reason?: string; xp: number; coins: number; newBest: boolean; prevBest: number; rankBefore?: number; rankAfter?: number; chalOutcome?: 'win' | 'lose' | 'tie' | 'pending'; rivalScore?: number }

export function recordRun(r: RunReport, ctx: PlayCtx): RunResult {
  const me = { ...state.me!, best: { ...state.me!.best }, week: { ...state.me!.week, s: { ...state.me!.week.s } }, tourn: { ...state.me!.tourn }, resp: { ...state.me!.resp }, chal: [...state.me!.chal], stats: { ...state.me!.stats } };
  const w = { ...state.wallet!, history: [...state.wallet!.history] };
  const v = verifyRun(r);
  const rw = playReward(r.game, r.score, v.ok);
  const prevBest = me.best[r.game]?.s || 0;
  const rankBefore = gameRank(r.game, me.uid);
  const res: RunResult = { ok: v.ok, reason: v.reason, xp: rw.xp, coins: rw.coins, newBest: false, prevBest };
  me.stats.plays++;
  w.coins += rw.coins;
  w.history = [{ at: Date.now(), game: r.game, s: r.score, ok: v.ok, ctx: ctx.type }, ...w.history].slice(0, 40);
  if (v.ok) {
    if (r.score > prevBest) { me.best[r.game] = { s: r.score, seed: r.seed, at: Date.now() }; res.newBest = prevBest > 0; }
    if (me.week.k !== weekKey()) me.week = { k: weekKey(), s: {} };
    if (r.score > (me.week.s[r.game] || 0)) me.week.s[r.game] = r.score;
    if (ctx.type === 'tourn') { const cur = me.tourn[ctx.tid]?.s || 0; if (r.score > cur) me.tourn[ctx.tid] = { s: r.score, at: Date.now() }; bumpMission(w, 'tourn'); }
    if (ctx.type === 'chal-send') {
      const id = mkUid('ch_');
      let bet = BETS.includes(ctx.bet || 0) ? ctx.bet || 0 : 0;
      if (bet && w.coins < bet) { bet = 0; toast('No tenías monedas para la apuesta: el reto va sin apuesta', 'warn'); }
      if (bet) w.coins -= bet;
      me.chal = [...me.chal, { id, from: me.uid, to: ctx.to, game: r.game, seed: r.seed, s: r.score, at: Date.now(), msg: ctx.msg, ...(bet ? { bet } : {}) }].slice(-30);
      res.chalOutcome = 'pending'; bumpMission(w, 'chal_send');
      try { state.backend?.room?.emit('ping', { to: ctx.to, text: `${me.nick} te ha retado en ${GAME[r.game].name}` }); } catch { /* */ }
    }
    if (ctx.type === 'chal-answer') {
      me.resp[ctx.chal.id] = { s: r.score, at: Date.now() };
      res.rivalScore = ctx.chal.s; res.chalOutcome = r.score > ctx.chal.s ? 'win' : r.score < ctx.chal.s ? 'lose' : 'tie';
    }
  }
  if (v.ok) addWarPoints(me, w, warPointsForRun(r.score, GAME[r.game]?.par || 0));
  bumpMission(w, 'play'); bumpMission(w, 'play_game', { game: r.game }); bumpMission(w, 'score', { game: r.game, score: v.ok ? r.score : 0 });
  addXp(me, w, rw.xp);
  state = { ...state, me, wallet: w };
  res.rankAfter = gameRank(r.game, me.uid); res.rankBefore = rankBefore;
  commit(me, w);
  settleChallenges();
  return res;
}

// ---------- duelos en directo ----------
export const DUEL_ENTRY = 50;
export function duelPay(): boolean {
  if ((state.wallet?.coins || 0) < DUEL_ENTRY) return false;
  commit(state.me, { ...state.wallet!, coins: state.wallet!.coins - DUEL_ENTRY }); return true;
}
export function duelSettle(outcome: 'win' | 'lose' | 'tie', game: string, diff: number) {
  const w = { ...state.wallet!, history: [...state.wallet!.history] }; const me = { ...state.me!, stats: { ...state.me!.stats } };
  const prize = outcome === 'win' ? DUEL_ENTRY * 2 : outcome === 'tie' ? DUEL_ENTRY : 0;
  w.coins += prize;
  w.history = [{ at: Date.now(), game, s: prize - DUEL_ENTRY, ok: true, ctx: 'duelo' }, ...w.history].slice(0, 40);
  w.duel = { w: (w.duel?.w || 0) + (outcome === 'win' ? 1 : 0), l: (w.duel?.l || 0) + (outcome === 'lose' ? 1 : 0), t: (w.duel?.t || 0) + (outcome === 'tie' ? 1 : 0) };
  addXp(me, w, outcome === 'win' ? 40 : 15);
  bumpMission(w, 'duel'); if (outcome === 'win') bumpMission(w, 'duel_win');
  addWarPoints(me, w, WAR_PTS.duel + (outcome === 'win' ? WAR_PTS.duelWin : 0));
  commit(me, w);
  return prize;
}
export const refreshInbox = () => { if (state.backend?.dm) pollDm(); };

export function casinoRound(game: string, bet: number, win: number) {
  const w = { ...state.wallet! }; const me = { ...state.me!, stats: { ...state.me!.stats } };
  w.coins = w.coins - bet + win;
  if (win > bet) me.stats.casinoWon++;
  bumpMission(w, 'casino', { game }); addWarPoints(me, w, WAR_PTS.casino);
  addXp(me, w, win > bet ? 12 : 6);
  w.history = [{ at: Date.now(), game, s: win - bet, ok: true, ctx: 'casino' }, ...w.history].slice(0, 40);
  commit(me, w);
}
export const canAfford = (coins: number) => (state.wallet?.coins || 0) >= coins;

// ---------- retos ----------
export interface ChalView { c: Challenge; dir: 'in' | 'out'; rival: PublicProfile | undefined; mine?: number; theirs?: number; status: 'pending' | 'toplay' | 'win' | 'lose' | 'tie' | 'expired' }
// Apuestas en los retos: quien reta pone la apuesta al lanzarlo; quien lo recibe la iguala al aceptar. Quien gana se
// lleva las dos (en empate, cada uno recupera la suya). Si en 3 días nadie contesta, se devuelve.
export const BETS = [50, 100, 500];
export const BET_TTL = 3 * 86400000;
export function acceptBet(c: Challenge): boolean {
  const w = state.wallet!; if (!c.bet || w.betPaid?.includes(c.id)) return true;
  if (w.coins < c.bet) { toast(`Necesitas ${c.bet} monedas para aceptar la apuesta`, 'warn'); return false; }
  commit(null, { ...w, coins: w.coins - c.bet, betPaid: [...(w.betPaid || []), c.id].slice(-200) }); return true;
}
export function allPlayers(s = state): PublicProfile[] { return [...(s.me ? [s.me] : []), ...s.others, ...s.bots]; }
export const playerById = (id: string, s = state) => allPlayers(s).find((p) => p.uid === id);

export function challengeViews(s = state): ChalView[] {
  if (!s.me) return [];
  const me = s.me; const out: ChalView[] = [];
  for (const c of me.chal) {
    const rival = playerById(c.to, s);
    let theirs: number | undefined;
    if (rival?.bot) theirs = botAnswer(rival, c, s.now)?.s;
    else theirs = rival?.resp[c.id]?.s;
    out.push({ c, dir: 'out', rival, mine: c.s, theirs, status: theirs === undefined ? (c.bet && !rival?.bot && s.now - c.at > BET_TTL ? 'expired' : 'pending') : c.s > theirs ? 'win' : c.s < theirs ? 'lose' : 'tie' });
  }
  const incoming = [...s.others.flatMap((p) => p.chal.filter((c) => c.to === me.uid)), ...botChallengesFor(me.uid, s.bots, s.now)];
  for (const c of incoming) {
    const rival = playerById(c.from, s); const mine = me.resp[c.id]?.s;
    out.push({ c, dir: 'in', rival, mine, theirs: c.s, status: mine === undefined ? (c.bet && s.now - c.at > BET_TTL ? 'expired' : 'toplay') : mine > c.s ? 'win' : mine < c.s ? 'lose' : 'tie' });
  }
  return out.sort((a, b) => b.c.at - a.c.at);
}
function settleChallenges() {
  if (!state.me || !state.wallet) return;
  const done = challengeViews().filter((v) => (v.status === 'win' || v.status === 'lose' || v.status === 'tie' || (v.status === 'expired' && v.dir === 'out')) && !state.wallet!.chalSettled.includes(v.c.id));
  if (!done.length) return;
  const w = { ...state.wallet, chalSettled: [...state.wallet.chalSettled] }; const me = { ...state.me, stats: { ...state.me.stats } };
  for (const v of done) {
    w.chalSettled.push(v.c.id);
    // la apuesta cuenta si la pusiste tú (reto enviado) o la aceptaste (reto recibido)
    const bet = v.c.bet && (v.dir === 'out' || w.betPaid?.includes(v.c.id)) ? v.c.bet : 0;
    if (v.status === 'expired') { if (bet) { w.coins += bet; toast(`${v.rival?.nick || 'Tu rival'} no contestó: te devolvemos ${bet} monedas`, 'ok'); } continue; }
    if (v.status === 'win') { me.stats.chalWon++; w.coins += 120 + bet * 2; bumpMission(w, 'chal_win'); addWarPoints(me, w, WAR_PTS.chalWin); if (bet) bumpMission(w, 'bet_win'); if (v.dir === 'out' || bet) toast(`Has ganado el reto contra ${v.rival?.nick || 'tu rival'} · +${120 + bet * 2}`, 'reward'); }
    if (v.status === 'tie' && bet) w.coins += bet;
    if (v.status === 'lose') me.stats.chalLost++;
  }
  w.chalSettled = w.chalSettled.slice(-200);
  commit(me, w);
}

// ---------- rankings, ligas y torneos ----------
export function gameBoard(game: string, scope: 'global' | 'semana' | 'club' = 'global', s = state) {
  let ps = allPlayers(s);
  if (scope === 'club') ps = ps.filter((p) => p.club && p.club === s.me?.club);
  const rows = ps.map((p) => ({ p, s: scope === 'semana' ? (p.week.k === weekKey() ? p.week.s[game] || 0 : 0) : p.best[game]?.s || 0 })).filter((r) => r.s > 0);
  return rows.sort((a, b) => b.s - a.s);
}
export function gameRank(game: string, uid: string) { const i = gameBoard(game).findIndex((r) => r.p.uid === uid); return i < 0 ? undefined : i + 1; }
export function leagueBoard(s = state) {
  return allPlayers(s).map((p) => ({ p, lp: leaguePoints(p.week.k === weekKey() ? p.week.s : {}) })).sort((a, b) => b.lp - a.lp);
}
export function tournamentBoard(t: Tournament, s = state) {
  const rows: { p: PublicProfile; s: number }[] = [];
  for (const p of [...(s.me ? [s.me] : []), ...s.others]) if (p.tourn[t.id]) rows.push({ p, s: p.tourn[t.id].s });
  for (const b of s.bots) if (botPlaysTournament(b, t.id) && b.uid) rows.push({ p: b, s: botScore(b, t.game, 'T' + t.id) });
  return rows.sort((a, b) => b.s - a.s);
}
export function clubBoard(t: Tournament, s = state) {
  const rows = tournamentBoard(t, s); const by: Record<string, number[]> = {};
  for (const r of rows) if (r.p.club) (by[r.p.club] ||= []).push(r.s);
  return Object.entries(by).map(([club, arr]) => ({ club, s: arr.sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0), n: arr.length })).sort((a, b) => b.s - a.s);
}
export function enterTournament(t: Tournament): boolean {
  const w = { ...state.wallet!, tAttempts: { ...state.wallet!.tAttempts } };
  const used = w.tAttempts[t.id] || 0;
  if (used >= t.attempts) { toast('Ya has usado tus intentos', 'warn'); return false; }
  if (used === 0 && t.entry) { if (w.coins < t.entry) { toast('No tienes monedas para la inscripción', 'warn'); return false; } w.coins -= t.entry; }
  w.tAttempts[t.id] = used + 1; commit(null, w); return true;
}
export function claimTournament(t: Tournament) {
  const w = { ...state.wallet!, tClaimed: [...state.wallet!.tClaimed] }; const me = { ...state.me!, stats: { ...state.me!.stats } };
  if (w.tClaimed.includes(t.id)) return;
  let prize: Reward | undefined;
  if (t.kind === 'clubs') { const cb = clubBoard(t); if (me.club && cb[0]?.club === me.club && me.tourn[t.id]) prize = t.prizes[0]; }
  else { const i = tournamentBoard(t).findIndex((r) => r.p.uid === me.uid); if (i >= 0 && i < t.prizes.length) prize = t.prizes[i]; }
  w.tClaimed.push(t.id);
  if (prize) { applyReward(w, prize); me.stats.trophies++; popup({ kind: 'reward', title: '¡Premio del torneo!', body: t.name, reward: prize }); }
  else toast('Esta vez no hubo premio. ¡A por el siguiente!');
  commit(me, w);
}
export const claimableTournaments = (s = state) => pastTournaments(s.now).filter((t) => s.me?.tourn[t.id] && !s.wallet?.tClaimed.includes(t.id));

// ---------- economía ----------
export function buyItem(id: string, price: { coins?: number; gems?: number }) {
  const w = { ...state.wallet! }; const it = ITEM[id];
  if (!it || w.inv.includes(id)) return false;
  if (price.coins && w.coins < price.coins) { toast('Te faltan monedas', 'warn'); return false; }
  if (price.gems && w.gems < price.gems) { toast('Te faltan gemas', 'warn'); return false; }
  if (price.coins) w.coins -= price.coins; if (price.gems) w.gems -= price.gems;
  w.inv = [...w.inv, id]; bumpMission(w, 'buy');
  const me = it.slot === 'sticker' ? { ...state.me!, stickers: [...state.me!.stickers, id] } : null;
  commit(me, w); toast('Comprado: ' + it.name, 'reward'); return true;
}
export function unlockGame(gid: string) {
  const g = GAME[gid]; const w = { ...state.wallet! };
  if (w.gems < g.unlockGems) { toast('Te faltan gemas', 'warn'); return false; }
  w.gems -= g.unlockGems; w.unlocked = [...w.unlocked, gid]; commit(null, w); toast(g.name + ' desbloqueado', 'reward'); return true;
}
export const isUnlocked = (gid: string, s = state) => !!s.me && (!!s.wallet?.settings.testAll || s.me.level >= GAME[gid].unlockLevel || !!s.wallet?.unlocked.includes(gid));
export function buyGems(packId: string) {
  const p = GEM_PACKS.find((x) => x.id === packId)!; const w = { ...state.wallet! };
  w.gems += p.gems; w.purchases = [{ at: Date.now(), what: `${p.gems} gemas (${p.price}, simulado)`, gems: p.gems }, ...w.purchases].slice(0, 30);
  commit(null, w); popup({ kind: 'reward', title: 'Compra simulada', body: 'Prototipo: no se ha cobrado nada.', reward: { gems: p.gems } });
}
export function buyCoins(packId: string) {
  const p = COIN_PACKS.find((x) => x.id === packId)!; const w = { ...state.wallet! };
  if (w.gems < p.gems) { toast('Te faltan gemas', 'warn'); return; }
  w.gems -= p.gems; w.coins += p.coins; commit(null, w); toast(`+${p.coins} monedas`, 'reward');
}
export function claimMission(id: string, type: 'day' | 'ev' | 'season' = 'day') {
  const w = { ...state.wallet! }; const me = { ...state.me! }; renewMissions(w);
  let rw: Reward | null = null;
  if (type === 'day') {
    const d = dailyMissions(w.missions.day).find((m) => m.id === id); const m = w.missions.list.find((x) => x.id === id);
    if (!d || !m || m.claimed || m.prog < d.goal) return;
    w.missions = { ...w.missions, list: w.missions.list.map((x) => (x.id === id ? { ...x, claimed: true } : x)) }; rw = d.reward;
  } else if (type === 'ev') {
    const ev = currentEvent(); const pr = w.ev!;
    if (id === 'prize') { if (pr.claimed.includes('prize') || !ev.def.missions.every((d) => pr.claimed.includes(d.id))) return; rw = ev.def.prize; }
    else { const d = ev.def.missions.find((x) => x.id === id); if (!d || pr.claimed.includes(id) || (pr.prog[id] || 0) < d.goal) return; rw = d.reward; }
    w.ev = { ...pr, claimed: [...pr.claimed, id] };
  } else {
    const d = SEASON_MISSIONS.find((x) => x.id === id); const pr = w.sm!;
    if (!d || pr.claimed.includes(id) || (pr.prog[id] || 0) < d.goal) return;
    w.sm = { ...pr, claimed: [...pr.claimed, id] }; rw = d.reward;
  }
  applyReward(w, rw); if (rw.xp) addXp(me, w, rw.xp);
  commit(me, w); toast(rewardLine(rw) + (rw.xp ? ` · +${rw.xp} XP` : ''), 'reward');
}
export function passTier(s = state) { return Math.min(PASS_TIERS, Math.floor((s.wallet?.pass.xp || 0) / PASS_XP)); }
export function claimPass(tier: number, premium: boolean) {
  const w = { ...state.wallet!, pass: { ...state.wallet!.pass } }; const key = (premium ? 'p' : 'f') + tier;
  if (w.pass.claimed.includes(key) || tier > passTier() || (premium && !w.pass.premium)) return;
  const r = passReward(tier, premium); applyReward(w, r); w.pass.claimed = [...w.pass.claimed, key];
  const me = r.item && ITEM[r.item]?.slot === 'sticker' ? { ...state.me!, stickers: [...state.me!.stickers, r.item] } : null;
  commit(me, w); toast(rewardText(r), 'reward');
}
export function buyPremiumPass() {
  const w = { ...state.wallet!, pass: { ...state.wallet!.pass } };
  if (w.gems < PASS_PRICE_GEMS) { toast('Te faltan gemas', 'warn'); return; }
  w.gems -= PASS_PRICE_GEMS; w.pass.premium = true; commit(null, w); popup({ kind: 'info', title: 'Pase premium activado', body: 'Ya puedes recoger las recompensas premium de los niveles alcanzados.' });
}

// ---------- clubs y chat ----------
export function allClubs(s = state): (ClubDef & { members: PublicProfile[] })[] {
  const defs: ClubDef[] = [...BOT_CLUBS];
  for (const p of [...(s.me ? [s.me] : []), ...s.others]) if (p.clubDef && !defs.find((d) => d.id === p.clubDef!.id)) defs.push(p.clubDef);
  const ps = allPlayers(s);
  return defs.map((d) => ({ ...d, members: ps.filter((p) => p.club === d.id) }));
}
export function joinClub(id: string | undefined) { commit({ ...state.me!, club: id }, null); if (id) { toast('Te has unido al club'); fetchWar(id); } }
export function createClub(name: string, color: number, emblem: string, motto: string) {
  const w = { ...state.wallet! }; if (w.coins < 500) { toast('Fundar un club cuesta 500 monedas', 'warn'); return; }
  w.coins -= 500;
  const def: ClubDef = { id: 'c_' + hashStr(state.me!.uid + name).toString(36), name: name.slice(0, 22), color, emblem: emblem.slice(0, 1).toUpperCase() || 'K', founder: state.me!.uid, motto: motto.slice(0, 60) };
  commit({ ...state.me!, clubDef: def, club: def.id }, w); toast('Club creado');
}
export function sendChat(t: ChatMsg['t'], v: string) {
  const me = state.me!; if (!me.club) return;
  const msg: ChatMsg = { id: mkUid('m_'), club: me.club, uid: me.uid, t, v: v.slice(0, 60), at: Date.now() };
  const w = { ...state.wallet! }; bumpMission(w, 'chat');
  commit({ ...me, chat: [...me.chat, msg].slice(-20) }, w);
  try { state.backend?.room?.emit('chat', msg); } catch { /* */ }
}
export function clubChat(clubId: string, s = state): ChatMsg[] {
  const real = [...(s.me ? [s.me] : []), ...s.others].flatMap((p) => p.chat.filter((m) => m.club === clubId).map((m) => ({ ...m, uid: p.uid })));
  return [...real, ...botChat(clubId, s.bots, s.now)].sort((a, b) => a.at - b.at).slice(-50);
}
export { activeTournaments, pastTournaments };

// Convierte una partida ya jugada en un reto (misma semilla y marca)
export function sendChallenge(game: string, seed: number, score: number, to: string, msg?: string, bet = 0) {
  const me = { ...state.me! }; const w = { ...state.wallet! };
  const id = mkUid('ch_');
  if (!BETS.includes(bet)) bet = 0;
  if (bet && w.coins < bet) { toast(`Te faltan monedas para apostar ${bet}`, 'warn'); return; }
  if (bet) w.coins -= bet;
  me.chal = [...me.chal, { id, from: me.uid, to, game, seed, s: score, at: Date.now(), msg: msg?.slice(0, 60), ...(bet ? { bet } : {}) }].slice(-30);
  bumpMission(w, 'chal_send'); commit(me, w);
  const rival = playerById(to);
  toast(`Reto enviado a ${rival?.nick || 'tu rival'}`, 'reward'); maybeAskPush();
  try { state.backend?.room?.emit('ping', { to, text: `${me.nick} te ha retado en ${GAME[game].name}` }); } catch { /* */ }
}
export function casinoPayout(game: string, amount: number) {
  if (amount <= 0) return;
  const w = { ...state.wallet! }; const me = { ...state.me!, stats: { ...state.me!.stats } };
  w.coins += amount; me.stats.casinoWon++; addXp(me, w, 10);
  w.history = [{ at: Date.now(), game, s: amount, ok: true, ctx: 'premio' }, ...w.history].slice(0, 40);
  commit(me, w);
}

// ---------- amigos y rivales ----------
// La amistad se hace con el código del otro (sale de su uid). Cuenta si cualquiera de los dos tiene al otro en su
// lista; cuando alguien te añade, se te añade a ti también y te llega un aviso.
export const myCode = (s = state) => (s.me ? friendCode(s.me.uid) : '');
const hidden = (): string[] => { try { return JSON.parse(localStorage.getItem('kgh.fhide') || '[]'); } catch { return []; } };
export function friendIds(s = state): string[] {
  if (!s.me) return [];
  const set = new Set(s.me.friends || []);
  for (const p of s.others) if (p.friends?.includes(s.me.uid)) set.add(p.uid);
  set.delete(s.me.uid);
  const h = hidden(); return [...set].filter((id) => !h.includes(id));
}
export function friendsOf(s = state): PublicProfile[] { return friendIds(s).map((id) => playerById(id, s)).filter(Boolean) as PublicProfile[]; }
export const isFriend = (uid: string, s = state) => friendIds(s).includes(uid);
export function isActive(p: PublicProfile, s = state) {
  if (s.online.some((o) => o.uid === p.uid)) return true;
  if (p.bot) return hashStr(p.uid + Math.floor(s.now / 900000)) % 3 === 0;
  return s.now - (p.updatedAt || 0) < 5 * 60000;
}
export interface H2H { w: number; l: number; t: number; pending: number; toplay: number; total: number; views: ChalView[] }
export function headToHead(uid: string, s = state): H2H {
  const views = challengeViews(s).filter((v) => v.rival?.uid === uid);
  const n = (st: ChalView['status']) => views.filter((v) => v.status === st).length;
  return { w: n('win'), l: n('lose'), t: n('tie'), pending: n('pending'), toplay: n('toplay'), total: views.length, views };
}
export type FindResult = { ok: true; p: PublicProfile } | { ok: false; why: 'invalido' | 'yo' | 'no-existe' };
export async function findByCode(input: string): Promise<FindResult> {
  const code = parseCode(input); if (!code) return { ok: false, why: 'invalido' };
  if (state.me && friendCode(state.me.uid) === code) return { ok: false, why: 'yo' };
  const local = allPlayers().find((p) => friendCode(p.uid) === code);
  if (local) return { ok: true, p: local };
  const r = await state.backend?.lookupCode?.(code).catch(() => null);
  if (r) { if (!state.others.some((o) => o.uid === r.uid)) setState({ others: [...state.others, r] }); return { ok: true, p: r }; }
  return { ok: false, why: 'no-existe' };
}
export function addFriend(uid: string) {
  const me = state.me!; if (uid === me.uid) return;
  try { localStorage.setItem('kgh.fhide', JSON.stringify(hidden().filter((x) => x !== uid))); } catch { /* */ }
  const p = playerById(uid);
  if (!(me.friends || []).includes(uid)) { const w = { ...state.wallet! }; bumpMission(w, 'friend'); commit({ ...me, friends: [...(me.friends || []), uid].slice(-150) }, w); } else setState({});
  toast(`${p?.nick || 'Tu amigo'} ya está en tus amigos`, 'reward'); maybeAskPush();
  try { state.backend?.room?.emit('ping', { to: uid, text: `${me.nick} te ha añadido como amigo` }); } catch { /* */ }
}
export function removeFriend(uid: string) {
  const me = state.me!;
  try { localStorage.setItem('kgh.fhide', JSON.stringify([...hidden().filter((x) => x !== uid), uid].slice(-150))); } catch { /* */ }
  commit({ ...me, friends: (me.friends || []).filter((x) => x !== uid) }, null);
}
// Quien te ha añadido pasa a tu lista y te avisa (una vez).
function syncFriends() {
  const me = state.me; if (!me) return;
  const mine = me.friends || []; const h = hidden();
  const fresh = state.others.filter((p) => p.friends?.includes(me.uid) && !mine.includes(p.uid) && !h.includes(p.uid));
  if (!fresh.length) return;
  commit({ ...me, friends: [...mine, ...fresh.map((p) => p.uid)].slice(-150) }, null);
  for (const p of fresh) toast(`${p.nick} te ha añadido como amigo`, 'reward');
}
export type FriendMetric = 'liga' | 'nivel' | 'retos' | string;
export function friendsBoard(metric: FriendMetric, s = state): { p: PublicProfile; v: number }[] {
  if (!s.me) return [];
  const lb = metric === 'liga' ? leagueBoard(s) : [];
  const val = (p: PublicProfile) => metric === 'liga' ? (lb.find((r) => r.p.uid === p.uid)?.lp || 0) : metric === 'nivel' ? p.level * 100000 + (p.xp || 0) : metric === 'retos' ? p.stats.chalWon : (p.best[metric]?.s || 0);
  return [s.me, ...friendsOf(s)].map((p) => ({ p, v: val(p) })).sort((a, b) => b.v - a.v);
}
// El gran rival: el amigo con el que más retos tienes (y, a igualdad, el más igualado).
export function bigRival(s = state): { p: PublicProfile; h: H2H } | null {
  const rows = friendsOf(s).map((p) => ({ p, h: headToHead(p.uid, s) })).filter((r) => r.h.total > 0);
  rows.sort((a, b) => b.h.total - a.h.total || Math.abs(a.h.w - a.h.l) - Math.abs(b.h.w - b.h.l));
  return rows[0] || null;
}

// ---------- guerra de clubes ----------
function addWarPoints(me: PublicProfile, w: Wallet, n: number) {
  if (!me.club || n <= 0) return;
  const wk = weekKey();
  if (!me.cw || me.cw.k !== wk || me.cw.c !== me.club) { if (me.cw && me.cw.k !== wk) me.cwPrev = me.cw; me.cw = { k: wk, p: 0, c: me.club }; }
  me.cw = { ...me.cw, p: me.cw.p + n };
  bumpMission(w, 'war', { n });
}
const warKey = (wk: string, club: string) => wk + '|' + club;
export function warOpponent(club: string, wk = weekKey(), s = state) { return s.war[warKey(wk, club)] || botOpponent(club, wk); }
const warAsked = new Set<string>();
export async function fetchWar(club: string, wk = weekKey()) {
  const k = warKey(wk, club); if (state.war[k] || warAsked.has(k)) return;
  warAsked.add(k);
  const b = serverBase(); if (!b) return;
  try { const r = await fetch(`${b}/api/social/war?w=${encodeURIComponent(wk)}&c=${encodeURIComponent(club)}`); const j = await r.json(); if (typeof j.opp === 'string' && j.opp) setState({ war: { ...state.war, [k]: j.opp.slice(0, 40) } }); } catch { /* sin servidor: rival de bots */ }
}
export function warView(s = state) {
  const me = s.me; if (!me?.club) return null;
  const wk = weekKey(new Date(s.now)); const opp = warOpponent(me.club, wk, s); const ps = allPlayers(s).filter((p) => !p.bot);
  const mine = clubWarScore(me.club, wk, ps, s.now), theirs = clubWarScore(opp, wk, ps, s.now);
  const top = ps.map((p) => ({ p, v: p.cw && p.cw.k === wk && p.cw.c === me.club ? p.cw.p : 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  return { wk, club: me.club, opp, mine, theirs, myPts: me.cw && me.cw.k === wk && me.cw.c === me.club ? me.cw.p : 0, top, end: weekBounds(s.now).end };
}
// el lunes: cobra la guerra de la semana pasada (si jugaste)
export async function settleWar() {
  const me = state.me; const w = state.wallet; if (!me || !w) return;
  const pw = prevWeekKey(); if ((w.warDone || []).includes(pw)) return;
  const mine0 = me.cw?.k === pw ? me.cw : me.cwPrev?.k === pw ? me.cwPrev : null;
  if (!mine0 || !mine0.c || mine0.p <= 0) return;
  await fetchWar(mine0.c, pw);
  const st = getState(); if ((st.wallet!.warDone || []).includes(pw)) return;
  const opp = warOpponent(mine0.c, pw, st); const ps = allPlayers(st).filter((p) => !p.bot);
  const a = clubWarScore(mine0.c, pw, ps), b = clubWarScore(opp, pw, ps);
  const won = a >= b; const rw = won ? WAR_CHEST : WAR_CONSOLATION;
  const w2 = { ...st.wallet!, warDone: [...(st.wallet!.warDone || []), pw].slice(-20) }; applyReward(w2, rw); commit(null, w2);
  const name = (id: string) => allClubs(st).find((c) => c.id === id)?.name || 'el rival';
  popup({ kind: 'reward', title: won ? '¡Tu club ganó la guerra!' : 'Guerra de clubes perdida', body: `${name(mine0.c)} ${a} · ${b} ${name(opp)}. Tú aportaste ${mine0.p} puntos.`, reward: rw });
}

// ---------- álbum de stickers ----------
export function ownedStickers(s = state): Set<string> {
  const set = new Set<string>([...(s.wallet?.inv || []).filter(isSticker), ...(s.me?.stickers || []).filter(isSticker)]);
  return set;
}
// el perfil público dice qué stickers tienes y cuáles repetidos (para que tus amigos te propongan cambios)
function syncAlbum(me: PublicProfile, w: Wallet) {
  const own = new Set<string>([...w.inv.filter(isSticker), ...me.stickers.filter(isSticker)]);
  me.stickers = [...own].slice(0, 80);
  me.dupes = Object.keys(w.dupes || {}).filter((k) => (w.dupes![k] || 0) > 0).slice(0, 80);
}
function giveSticker(me: PublicProfile, w: Wallet, id: string): boolean {
  const own = w.inv.includes(id) || me.stickers.includes(id);
  if (own) { w.dupes = { ...(w.dupes || {}), [id]: ((w.dupes || {})[id] || 0) + 1 }; return false; }
  w.inv = [...w.inv, id]; me.stickers = [...me.stickers, id]; return true;
}
export function buyPack(kind: 'b' | 'g'): boolean {
  const P = PACKS[kind]; const w = { ...state.wallet! };
  if (P.coins && w.coins < P.coins) { toast('Te faltan monedas', 'warn'); return false; }
  if (P.gems && w.gems < P.gems) { toast('Te faltan gemas', 'warn'); return false; }
  w.coins -= P.coins; w.gems -= P.gems; w.packs = { b: w.packs?.b || 0, g: w.packs?.g || 0, [kind]: ((w.packs as any)?.[kind] || 0) + 1 };
  commit(null, w); return true;
}
export function openPack(kind: 'b' | 'g'): { id: string; isNew: boolean }[] | null {
  const w = { ...state.wallet!, inv: [...state.wallet!.inv] }; const me = { ...state.me!, stickers: [...state.me!.stickers] };
  if (!((w.packs as any)?.[kind] > 0)) return null;
  w.packs = { b: w.packs?.b || 0, g: w.packs?.g || 0, [kind]: (w.packs as any)[kind] - 1 };
  const got = rollPack(kind).map((id) => ({ id, isNew: giveSticker(me, w, id) }));
  bumpMission(w, 'pack'); syncAlbum(me, w); commit(me, w);
  return got;
}
export function pageDone(pageId: string, s = state) { const p = PAGES.find((x) => x.id === pageId); const own = ownedStickers(s); return !!p && p.ids.every((id) => own.has(id)); }
export function claimPage(pageId: string) {
  const w = { ...state.wallet! }; const me = { ...state.me! };
  if ((w.pages || []).includes(pageId)) return;
  let rw: Reward | undefined;
  if (pageId === 'all') { if (!ALBUM_IDS.every((id) => ownedStickers().has(id))) return; rw = ALBUM_REWARD; }
  else { const p = PAGES.find((x) => x.id === pageId); if (!p || !pageDone(pageId)) return; rw = p.reward; bumpMission(w, 'page'); }
  w.pages = [...(w.pages || []), pageId]; applyReward(w, rw!); commit(me, w);
  popup({ kind: 'reward', title: pageId === 'all' ? '¡Álbum completo!' : '¡Página completa!', body: pageId === 'all' ? 'Eres un coleccionista de verdad.' : PAGES.find((x) => x.id === pageId)!.name, reward: rw });
}
// Cambios: das un repetido tuyo (queda reservado) por un repetido suyo. Va por mensajes: cambio → cambio_ok / cambio_no.
export const TRADE_TTL = 48 * 3600000;
export function proposeTrade(to: string, give: string, get: string) {
  const w = { ...state.wallet!, dupes: { ...(state.wallet!.dupes || {}) }, trades: { ...(state.wallet!.trades || {}) } }; const me = { ...state.me! };
  if (!((w.dupes[give] || 0) > 0)) { toast('Ese sticker ya no lo tienes repetido', 'warn'); return; }
  const tid = mkUid('t').slice(0, 9);
  w.dupes[give]--; w.trades[tid] = { give, get, to, at: Date.now(), st: 'out' };
  syncAlbum(me, w); commit(me, w);
  sendMessage(to, 'cambio', `${give}|${get}|${tid}`);
  toast(`Cambio propuesto a ${playerById(to)?.nick || 'tu amigo'}`, 'reward');
}
export function incomingTrades(s = state) {
  const me = s.me; const w = s.wallet; if (!me || !w) return [];
  const myUid = s.backend?.uid || me.uid;
  return allMsgs(s).filter((m) => m.k === 'cambio' && m.to === myUid && m.from !== myUid && s.now - m.at < TRADE_TTL).map((m) => { const [give, get, tid] = m.v.split('|'); return { m, give, get, tid, from: m.from }; }).filter((t) => t.tid && !w.trades?.[t.tid] && ITEM[t.give] && ITEM[t.get]);
}
export function answerTrade(tid: string, ok: boolean) {
  const t = incomingTrades().find((x) => x.tid === tid); if (!t) return;
  const w = { ...state.wallet!, inv: [...state.wallet!.inv], dupes: { ...(state.wallet!.dupes || {}) }, trades: { ...(state.wallet!.trades || {}) } }; const me = { ...state.me!, stickers: [...state.me!.stickers] };
  if (ok && !((w.dupes[t.get] || 0) > 0)) { toast('Ya no tienes repetido el que te pide', 'warn'); ok = false; }
  w.trades[tid] = { give: t.get, get: t.give, to: t.from, at: Date.now(), st: ok ? 'in' : 'no' };
  if (ok) { w.dupes[t.get]--; const isNew = giveSticker(me, w, t.give); bumpMission(w, 'trade'); toast(`Cambio hecho: ${ITEM[t.give].name}${isNew ? ' (¡nuevo!)' : ''}`, 'reward'); }
  syncAlbum(me, w); commit(me, w);
  sendMessage(t.from, ok ? 'cambio_ok' : 'cambio_no', tid);
}
// respuestas a tus propuestas (y las que caducan)
function processTrades() {
  const w0 = state.wallet; const me0 = state.me; if (!w0 || !me0 || !w0.trades) return;
  const outs = Object.entries(w0.trades).filter(([, t]) => t.st === 'out'); if (!outs.length) return;
  const msgs = allMsgs({ ...state, now: Date.now() }); let changed = false;
  const w = { ...w0, inv: [...w0.inv], dupes: { ...(w0.dupes || {}) }, trades: { ...w0.trades } }; const me = { ...me0, stickers: [...me0.stickers] };
  for (const [tid, t] of outs) {
    const r = msgs.find((m) => m.from === t.to && (m.k === 'cambio_ok' || m.k === 'cambio_no') && m.v === tid);
    if (r?.k === 'cambio_ok') { const isNew = giveSticker(me, w, t.get); w.trades[tid] = { ...t, st: 'ok' }; bumpMission(w, 'trade'); toast(`${playerById(t.to)?.nick || 'Tu amigo'} aceptó el cambio: ${ITEM[t.get]?.name}${isNew ? ' (¡nuevo!)' : ''}`, 'reward'); changed = true; }
    else if (r?.k === 'cambio_no' || Date.now() - t.at > TRADE_TTL) { w.dupes[t.give] = (w.dupes[t.give] || 0) + 1; w.trades[tid] = { ...t, st: 'no' }; toast(r ? `${playerById(t.to)?.nick || 'Tu amigo'} rechazó el cambio` : 'Un cambio caducó: te devolvemos el sticker', 'ok'); changed = true; }
  }
  if (changed) { syncAlbum(me, w); commit(me, w); }
}
if (typeof window !== 'undefined') setInterval(() => { try { processTrades(); } catch { /* */ } }, 6000);

// ---------- mensajes y stickers entre amigos ----------
// En Cloudflare van por el servidor (privados). En el artefacto y en modo local, los que envías van en tu perfil
// (campo dm) y los de los demás se leen de sus perfiles. Los bots contestan con una frase o un sticker.
let dmSince = 0; let dmTimer: any = null;
async function pollDm() {
  const b = state.backend; if (!b?.dm) return;
  clearTimeout(dmTimer);
  if (state.me && (typeof document === 'undefined' || document.visibilityState !== 'hidden')) {
    const r = await b.dm.inbox(dmSince);
    if (r) {
      dmSince = r.now - 3000;
      if (r.msgs.length) { const map = new Map(state.msgs.map((m) => [m.id, m])); r.msgs.forEach((m) => map.set(m.id, m)); setState({ msgs: [...map.values()].sort((a, c) => a.at - c.at).slice(-600) }); notifyMsgs(); }
    }
  }
  processTrades();
  dmTimer = setTimeout(pollDm, state.chatWith ? 4000 : 15000);
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && state.backend?.dm) pollDm(); });

const BOT_STICKERS = Object.values(ITEM).filter((i: any) => i.slot === 'sticker' && i.img).map((i: any) => i.id as string).concat(['st_0', 'st_2']);
const BOT_SAYS = ['¡Hola!', '¡Buena partida!', '¿Una revancha?', 'Te reto', '¡Qué suerte!', 'Casi...', '¡Récord!', 'Gracias', 'Jajaja', '¡Vamos!'];
function botReplies(mine: DirectMsg[], me: PublicProfile, s: State): DirectMsg[] {
  const out: DirectMsg[] = [];
  for (const m of mine) {
    if (!m.to.startsWith('bot_')) continue;
    const h = hashStr(m.id); const at = m.at + 2500 + (h % 6000);
    if (at > s.now + 1) continue;
    if (m.k === 'cambio_ok' || m.k === 'cambio_no' || m.k === 'duelo' || m.k === 'mesa') continue;
    if (m.k === 'cambio') { const [, get, tid] = m.v.split('|'); const ok = h % 10 < 7 && botDupes(m.to, dayKey(new Date(m.at))).includes(get); out.push({ id: 'r' + m.id, from: m.to, to: me.uid, k: ok ? 'cambio_ok' : 'cambio_no', v: tid, at }); continue; }
    const sticker = h % 3 === 0;
    out.push({ id: 'r' + m.id, from: m.to, to: me.uid, k: sticker ? 'sticker' : 'frase', v: sticker ? BOT_STICKERS[h % BOT_STICKERS.length] : BOT_SAYS[h % BOT_SAYS.length], at });
  }
  return out;
}
export function allMsgs(s = state): DirectMsg[] {
  const me = s.me; if (!me) return [];
  if (s.backend?.dm) return [...s.msgs, ...botReplies(s.msgs.filter((m) => m.from === me.uid), me, s)].sort((a, b) => a.at - b.at);
  const mine = me.dm || [];
  const theirs = s.others.flatMap((p) => (p.dm || []).filter((m) => m.to === me.uid));
  return [...mine, ...theirs, ...botReplies(mine, me, s)].sort((a, b) => a.at - b.at);
}
export function messagesWith(uid: string, s = state) { return allMsgs(s).filter((m) => m.from === uid || m.to === uid); }
export function unreadFrom(uid: string, s = state) { const r = s.readAt[uid] || 0; return allMsgs(s).filter((m) => m.from === uid && m.to === s.me?.uid && m.at > r).length; }
export function unreadTotal(s = state) { const me = s.me?.uid; return allMsgs(s).filter((m) => m.to === me && m.at > (s.readAt[m.from] || 0) && isFriend(m.from, s)).length; }
export function markRead(uid: string) {
  const last = messagesWith(uid).reduce((a, m) => Math.max(a, m.at), Date.now());
  const readAt = { ...state.readAt, [uid]: last }; setState({ readAt });
  try { localStorage.setItem('kgh.dmread', JSON.stringify(readAt)); } catch { /* */ }
}
export function openChat(uid: string | null) { setState({ chatWith: uid }); if (uid) { markRead(uid); if (state.backend?.dm) pollDm(); } }
export function sendMessage(to: string, k: DirectMsg['k'], v: string) {
  const me = state.me; if (!me) return;
  v = v.replace(/[<>]/g, '').trim().slice(0, k === 'texto' ? 160 : (String(k).startsWith('cambio') || k === 'club') ? 80 : 40); if (!v) return;
  const m: DirectMsg = { id: mkUid('dm_'), from: me.uid, to, k, v, at: Date.now() };
  const b = state.backend;
  if (b?.dm) {
    setState({ msgs: [...state.msgs, m] });
    b.dm.send(m).then((ok) => { if (!ok) { setState({ msgs: state.msgs.filter((x) => x.id !== m.id) }); toast('No se ha podido enviar. Vuelve a intentarlo', 'warn'); } });
  } else commit({ ...me, dm: [...(me.dm || []), m].slice(-40) }, null);
  setState({ readAt: { ...state.readAt, [to]: m.at } }); maybeAskPush();
}

// Avisos de mensajes nuevos: dentro de la app (aviso arriba) y, si das permiso, del sistema cuando no estás mirando.
function notifiedAt(): number { const v = Number(loadJSON0('kgh.dmnot', 0)); if (!v) { try { localStorage.setItem('kgh.dmnot', String(Date.now())); } catch { /* */ } return Date.now(); } return v; }
function notifyMsgs() {
  const me = state.me; if (!me) return;
  const since = notifiedAt();
  const fresh = allMsgs().filter((m) => m.to === me.uid && m.at > since && m.from !== state.chatWith);
  if (!fresh.length) { if (state.chatWith) markReadQuiet(state.chatWith); return; }
  try { localStorage.setItem('kgh.dmnot', String(Math.max(...fresh.map((m) => m.at)))); } catch { /* */ }
  for (const m of fresh.slice(-3)) {
    const p = playerById(m.from); const nick = p?.nick || 'Un amigo';
    if (m.k === 'duelo' || m.k === 'mesa' || m.k === 'cambio_ok' || m.k === 'cambio_no') continue; // las invitaciones salen en su propia ventana
    if (m.k === 'cambio') { toast(`${playerById(m.from)?.nick || 'Un amigo'} te propone un cambio de stickers`, 'reward'); continue; }
    const body = m.k === 'sticker' ? 'te ha enviado un sticker' : m.v;
    toast(`${nick}: ${body}`, 'reward');
    systemNotify(nick, body);
  }
  if (state.chatWith) markReadQuiet(state.chatWith);
}
function markReadQuiet(uid: string) { const last = messagesWith(uid).reduce((a, m) => Math.max(a, m.at), 0); if (last > (state.readAt[uid] || 0)) markRead(uid); }
export function notifPermission(): 'granted' | 'denied' | 'default' | 'unsupported' {
  try { return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission; } catch { return 'unsupported'; }
}
// ---------- avisos con la app cerrada (Web Push) ----------
function onSwMessage(m: any) {
  if (!m || typeof m !== 'object') return;
  if (m.type === 'kgh:open' && typeof m.url === 'string') { try { location.hash = new URL(m.url).hash || ''; } catch { /* */ } return; }
  if (m.type !== 'kgh:push') return;
  if (m.kind === 'msgs') { if (state.backend?.dm) pollDm(); return; } // el chat ya avisa dentro de la app
  if (m.kind === 'retos' && /^#(duelo|mesa)=/.test(String(m.url || ''))) { if (state.backend?.dm) pollDm(); return; } // sale la ventana del duelo
  if (m.kind === 'amigos') return; // ya sale «X te ha añadido como amigo»
  toast(`${String(m.title || '').slice(0, 40)}: ${String(m.body || '').slice(0, 80)}`, 'reward');
}
export const avisos = {
  support: pushSupport, saved: pushSaved, permission,
  async enable(prefs?: PushPrefs) {
    const uid = state.backend?.uid; if (!uid) return 'error';
    const r = await enablePush(uid, prefs);
    if (r === 'ok') toast('Avisos activados en este dispositivo', 'reward');
    else if (r === 'denied') toast('Sin permiso: actívalo en los ajustes del navegador para esta web', 'warn');
    else if (r === 'ios-install') setState({ askPush: true });
    else if (r === 'error') toast('No se han podido activar los avisos. Vuelve a intentarlo', 'warn');
    setState({}); return r;
  },
  async disable() { const uid = state.backend?.uid; if (uid) await disablePush(uid); toast('Avisos desactivados en este dispositivo'); setState({}); },
  async prefs(p: PushPrefs) { const uid = state.backend?.uid; if (uid) await setPushPrefs(uid, p); setState({}); },
  async test() { const uid = state.backend?.uid; const ok = uid ? await testPush(uid) : false; toast(ok ? 'Aviso de prueba enviado: debería llegarte en unos segundos' : 'No se ha podido enviar el aviso de prueba', ok ? 'ok' : 'warn'); },
  later() { setState({ askPush: false }); },
};
// Pregunta en buen momento (al añadir un amigo, retar o escribir), como mucho cada 3 días.
function maybeAskPush() {
  const sup = pushSupport(); if (sup !== 'ok' && sup !== 'ios-install') return;
  if (pushSaved().on || permission() === 'denied') return;
  const last = Number(loadJSON0('kgh.pushask', 0)); if (Date.now() - last < 3 * 86400000) return;
  try { localStorage.setItem('kgh.pushask', String(Date.now())); } catch { /* */ }
  setTimeout(() => setState({ askPush: true }), 900);
}
export async function enableNotifications() {
  if (pushSupport() === 'ok' || pushSupport() === 'ios-install') { await avisos.enable(); return; }
  try { const r = await Notification.requestPermission(); setState({}); if (r === 'granted') { toast('Avisos activados'); systemNotify('KITTGAMES HUB', 'Así te llegarán los mensajes de tus amigos'); } else toast('Sin permiso para avisos. Puedes darlo en los ajustes del navegador', 'warn'); }
  catch { toast('Este navegador no permite avisos aquí', 'warn'); }
}
function systemNotify(title: string, body: string) {
  try {
    if (pushSaved().on) return; // ya llega por Web Push
    if (notifPermission() !== 'granted' || (typeof document !== 'undefined' && document.visibilityState === 'visible' && document.hasFocus())) return;
    const n = new Notification(title, { body, tag: 'kgh-dm', icon: undefined });
    n.onclick = () => { try { window.focus(); n.close(); } catch { /* */ } };
  } catch { /* */ }
}
export const tickNow = () => setState({ now: Date.now() });
