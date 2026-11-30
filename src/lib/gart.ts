// Arte de juegos generado con GPT 2.6 (Magnific). Cada pieza se carga por nombre desde src/assets/art/g/<nombre>.webp.
// Para regenerar una pieza: sustituye el archivo con el mismo nombre (ver scripts/art-manifest.json) y vuelve a compilar.
const mods = import.meta.glob('../assets/art/g/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
export const G: Record<string, string> = {};
for (const k in mods) G[k.split('/').pop()!.replace('.webp', '')] = mods[k];
export const g = (name: string) => G[name] || '';
export function pick(prefixes: string[]): Record<string, string> {
  const o: Record<string, string> = {};
  for (const k in G) if (prefixes.some((p) => k.startsWith(p))) o[k] = G[k];
  return o;
}
