// Avisos con la app cerrada (Web Push). Solo en la web de Cloudflare (o GitHub Pages, que usa ese servidor):
// en el artefacto de claude.ai no hay service worker. En iPhone solo funciona con la web añadida a la pantalla de inicio.
import { serverBase } from './server';

export type PushPrefs = { msgs: boolean; retos: boolean; amigos: boolean; records: boolean; club: boolean };
export const DEFAULT_PREFS: PushPrefs = { msgs: true, retos: true, amigos: true, records: true, club: true };
export type PushSupport = 'ok' | 'ios-install' | 'no-server' | 'unsupported';

export const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => { try { return matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true; } catch { return false; } };
export function pushSupport(): PushSupport {
  if (!serverBase()) return 'no-server';
  if (isIOS() && !isStandalone()) return 'ios-install';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') return 'unsupported';
  return 'ok';
}
export const permission = (): NotificationPermission | 'unsupported' => { try { return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission; } catch { return 'unsupported'; } };

const LS = 'kgh.push';
export function pushSaved(): { on: boolean; prefs: PushPrefs } {
  try { const v = JSON.parse(localStorage.getItem(LS) || 'null'); if (v) return { on: !!v.on, prefs: { ...DEFAULT_PREFS, ...(v.prefs || {}) } }; } catch { /* */ }
  return { on: false, prefs: { ...DEFAULT_PREFS } };
}
const save = (on: boolean, prefs: PushPrefs) => { try { localStorage.setItem(LS, JSON.stringify({ on, prefs })); } catch { /* */ } };
const secret = () => { try { return localStorage.getItem('kgh.key') || ''; } catch { return ''; } };
const unb64u = (s: string) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const same = (a: ArrayBuffer | null | undefined, b: Uint8Array) => { if (!a) return false; const x = new Uint8Array(a); return x.length === b.length && x.every((v, i) => v === b[i]); };

let regP: Promise<ServiceWorkerRegistration | null> | null = null;
export function registerSW(onMsg?: (m: any) => void) {
  if (regP) return regP;
  if (!serverBase() || !('serviceWorker' in navigator)) return (regP = Promise.resolve(null));
  if (onMsg) navigator.serviceWorker.addEventListener('message', (e) => onMsg(e.data));
  regP = navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).catch(() => null);
  return regP;
}

async function post(body: any) {
  const r = await fetch(serverBase() + '/api/social/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.ok;
}

// Pide permiso (si hace falta), suscribe este dispositivo y lo guarda en el servidor.
export async function enablePush(uid: string, prefs: PushPrefs = pushSaved().prefs, ask = true): Promise<'ok' | 'denied' | 'ios-install' | 'unsupported' | 'error'> {
  const sup = pushSupport(); if (sup === 'ios-install') return 'ios-install'; if (sup !== 'ok') return 'unsupported';
  let perm = permission();
  if (perm === 'default' && ask) perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'denied';
  try {
    const reg = await registerSW(); if (!reg) return 'error';
    const { key } = await (await fetch(serverBase() + '/api/social/vapid')).json();
    const appKey = unb64u(key);
    let sub = await reg.pushManager.getSubscription();
    if (sub && !same(sub.options?.applicationServerKey, appKey)) { await sub.unsubscribe().catch(() => {}); sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey });
    const ok = await post({ uid, key: secret(), sub: sub.toJSON(), prefs });
    if (!ok) return 'error';
    save(true, prefs); return 'ok';
  } catch (e) { console.warn('[kgh] avisos', e); return 'error'; }
}
export async function disablePush(uid: string) {
  const prefs = pushSaved().prefs; save(false, prefs);
  try { const reg = await registerSW(); const sub = await reg?.pushManager.getSubscription(); if (sub) { await post({ uid, key: secret(), off: true, endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); } } catch { /* */ }
}
export async function setPushPrefs(uid: string, prefs: PushPrefs) { save(pushSaved().on, prefs); if (pushSaved().on) await enablePush(uid, prefs, false); }
export async function testPush(uid: string) { try { return await post({ uid, key: secret(), test: true }); } catch { return false; } }
// Al arrancar: si ya estaban activados, renueva la suscripción (el navegador puede cambiarla) sin preguntar nada.
export async function syncPush(uid: string) { if (pushSaved().on && permission() === 'granted') await enablePush(uid, pushSaved().prefs, false); }
