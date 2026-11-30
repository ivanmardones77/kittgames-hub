// Servidor de KITTGAMES HUB en Cloudflare: sirve el hub compilado (dist) y las mesas online.
//   /ws/mesa/<juego>-<n>        WebSocket de la mesa (póker-1..3, parchis-1)
//   /api/mesa/<juego>-<n>/info  cuántos jugadores hay (para el lobby)
//   /api/social/...             perfiles, comunidad y amigos por código (ver social.ts)
export { Mesa } from './mesa';
export { Social } from './social';

interface Env { ASSETS: { fetch(r: Request): Promise<Response> }; MESA: any; SOCIAL: any }
const MESA_RE = /^\/(ws|api)\/mesa\/((?:poker|parchis)-[1-9])(\/info)?$/;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const m = url.pathname.match(MESA_RE);
    if (m) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET', 'access-control-allow-headers': '*' } });
      const stub = env.MESA.get(env.MESA.idFromName(m[2]));
      return stub.fetch(req);
    }
    if (url.pathname.startsWith('/api/social/')) {
      if (req.method === 'OPTIONS') return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
      return env.SOCIAL.get(env.SOCIAL.idFromName('global')).fetch(req);
    }
    if (url.pathname === '/api/ping') return new Response('{"ok":true}', { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
    return env.ASSETS.fetch(req);
  },
};
