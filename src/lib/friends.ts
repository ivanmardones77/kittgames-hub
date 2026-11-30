// Códigos de amigo: salen del uid (siempre el mismo para cada jugador) y se escriben «KITT-7F3-Q2A».
// Sin letras que se confunden (0/O, 1/I/L). El Worker usa esta misma función para buscar por código.
import { hashStr } from './rng';

const AL = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export function friendCode(uid: string): string {
  let a = hashStr('kgh-amigo:' + uid), b = hashStr(uid + ':kgh-amigo');
  let s = '';
  for (let i = 0; i < 6; i++) { if (i < 3) { s += AL[a % 31]; a = Math.floor(a / 31); } else { s += AL[b % 31]; b = Math.floor(b / 31); } }
  return s;
}
export const fmtCode = (c: string) => `KITT-${c.slice(0, 3)}-${c.slice(3, 6)}`;
// Acepta «kitt-7f3-q2a», «7F3Q2A», un enlace con #amigo=… o el texto pegado tal cual.
export function parseCode(t: string): string | null {
  const m = String(t || '').match(/amigo=([\w-]+)/i);
  let s = (m ? m[1] : String(t || '')).toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (s.startsWith('KITT')) s = s.slice(4);
  s = s.replace(/O/g, '0').replace(/[IL]/g, '1');
  return s.length === 6 && [...s].every((ch) => AL.includes(ch)) ? s : null;
}
export const inviteLink = (code: string) => {
  const base = location.hostname.endsWith('.workers.dev') || location.hostname.endsWith('github.io') ? location.origin + location.pathname : 'https://kittgames-hub.ivan-mardones.workers.dev/';
  return `${base}#amigo=${fmtCode(code)}`;
};
