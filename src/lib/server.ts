// Dirección del servidor de KITTGAMES HUB (Cloudflare). En el propio Worker, la misma dirección; en GitHub Pages,
// el de Cloudflare. Dentro de claude.ai se usa la base de datos del artefacto. Se puede forzar con localStorage.kgh_server.
export const CF = 'https://kittgames-hub.ivan-mardones.workers.dev';
export function serverBase(): string | null {
  try {
    const o = (window as any).KGH_SERVER || localStorage.getItem('kgh_server');
    if (o) return String(o).replace(/\/$/, '');
  } catch { /* */ }
  const h = location.hostname;
  if (h.endsWith('.workers.dev')) return location.origin;
  if (h.endsWith('github.io')) return CF;
  return null;
}
