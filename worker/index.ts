// Servidor de KITTGAMES HUB en Cloudflare: sirve el hub compilado (dist) y las mesas online.
//   /ws/mesa/<juego>-<n>[-<id>] WebSocket de la mesa (poker-1..3, parchis-1, bingo-1..3; con -<id>, mesa privada)
//   /api/mesa/<juego>-<n>/info  cuántos jugadores hay (para el lobby)
//   /api/social/...             perfiles, comunidad y amigos por código (ver social.ts)
//   /ws/sala/cola · d-<id> · plaza-<n>   duelos en directo y plaza del lobby (ver sala.ts)
export { Mesa } from './mesa';
export { Social } from './social';
export { Sala } from './sala';

interface Env { ASSETS: { fetch(r: Request): Promise<Response> }; MESA: any; SOCIAL: any; SALA: any }
const MESA_RE = /^\/(ws|api)\/mesa\/((?:poker|parchis|bingo)-[1-9](?:-[a-z0-9]{6,24})?)(\/info)?$/;
const SALA_RE = /^\/(ws|api)\/sala\/(cola|d-[a-z0-9]{6,24}|plaza-[1-9])(\/info)?$/;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const m = url.pathname.match(MESA_RE);
    if (m) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET', 'access-control-allow-headers': '*' } });
      const stub = env.MESA.get(env.MESA.idFromName(m[2]));
      return stub.fetch(req);
    }
    const sm = url.pathname.match(SALA_RE);
    if (sm) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET', 'access-control-allow-headers': '*' } });
      return env.SALA.get(env.SALA.idFromName(sm[2])).fetch(req);
    }
    if (url.pathname.startsWith('/api/social/')) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
      return env.SOCIAL.get(env.SOCIAL.idFromName('global')).fetch(req);
    }
    if (url.pathname === '/api/ping') return new Response('{"ok":true}', { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
    return env.ASSETS.fetch(req);
  },
};
