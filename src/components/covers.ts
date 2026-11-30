import { DNA } from '../lib/avatar/dna';
import { avatarSVG, carSVG } from '../lib/avatar/render';
import { CLOTH, HAIR_C, PAINT } from '../lib/avatar/catalog';
import { GAME } from '../lib/games';

// Portadas personalizadas: cada cartucho se dibuja con TU avatar (o tu coche).
const nest = (svg: string, x: number, y: number, w: number, h: number, extra = '') => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" ${extra} `);
const O = '#131210';

export function coverSVG(gameId: string, d: DNA, level = 1): string {
  const g = GAME[gameId]; const bg = g?.color || '#E8B71A';
  let art = '';
  switch (gameId) {
    case 'kitt-run':
      art = `<rect x="0" y="0" width="120" height="120" fill="${bg}"/><circle cx="92" cy="30" r="18" fill="#E5391B" stroke="${O}" stroke-width="2"/>`
        + [[4, 46, 26], [32, 60, 22], [56, 40, 20], [78, 66, 24], [100, 50, 22]].map(([x, h, w]) => `<rect x="${x}" y="${90 - h}" width="${w}" height="${h}" fill="${O}" opacity=".18"/>`).join('')
        + `<rect x="0" y="90" width="120" height="30" fill="#EDE7D8" stroke="${O}" stroke-width="2"/><rect x="82" y="70" width="20" height="20" fill="#E8B71A" stroke="${O}" stroke-width="2"/><path d="M82 70 L102 90 M102 70 L82 90" stroke="${O}" stroke-width="1.4"/>`
        + nest(avatarSVG(d, { pose: 'run1' }), 14, 22, 60, 89);
      break;
    case 'turbo-kitt':
      art = `<rect width="120" height="120" fill="#1F6B45"/><rect x="28" y="0" width="64" height="120" fill="#3A3833"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="58" y="${i * 26}" width="4" height="14" fill="#EDE7D8"/>`).join('')}<rect x="24" y="0" width="4" height="120" fill="#E5391B"/><rect x="92" y="0" width="4" height="120" fill="#F4F1EA"/>`
        + `<rect x="66" y="10" width="18" height="34" rx="4" fill="#E8B71A" stroke="${O}" stroke-width="2"/>`
        + nest(carSVG(d, level), 34, 38, 34, 62);
      break;
    case 'torre-kitt': {
      const cols = ['#E8B71A', '#2B45D8', '#1F6B45', '#C9A7E8', '#E5391B'];
      art = `<rect width="120" height="120" fill="${bg}"/>` + cols.map((c, i) => `<rect x="${30 + (i % 2) * 4}" y="${104 - i * 14}" width="${60 - i * 3}" height="14" fill="${c}" stroke="${O}" stroke-width="2"/>`).join('')
        + `<rect x="60" y="20" width="44" height="14" fill="#0EA5B7" stroke="${O}" stroke-width="2"/>` + nest(avatarSVG(d, { pose: 'win' }), 38, 4, 40, 59);
      break;
    }
    case 'pixel-salto':
      art = `<rect width="120" height="120" fill="#0B1F14"/>` + [[14, 100, 30], [64, 82, 34], [24, 58, 28], [74, 34, 28], [30, 14, 22]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="5" fill="#A3E635" stroke="${O}" stroke-width="1.5"/>`).join('')
        + [[10, 20], [100, 12], [50, 40], [96, 70], [8, 80]].map(([x, y]) => `<rect x="${x}" y="${y}" width="2" height="2" fill="#1F6B45"/>`).join('')
        + nest(avatarSVG(d, { pose: 'jump' }), 40, 34, 36, 53, 'shape-rendering="crispEdges"') + `<text x="8" y="114" font-family="monospace" font-size="9" fill="#A3E635">8-BIT</text>`;
      break;
    case 'bloques-kitt': {
      const pal = [CLOTH[d.topColor], CLOTH[d.top2], CLOTH[d.bottomColor], HAIR_C[d.hairColor], PAINT[d.car.paint]];
      art = `<rect width="120" height="120" fill="${bg}"/><rect x="8" y="44" width="104" height="70" fill="${O}"/>`;
      for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) if ((x * 7 + y * 3) % 5 < 3) art += `<rect x="${11 + x * 12.5}" y="${47 + y * 13}" width="11" height="11.5" fill="${pal[(x + y) % pal.length]}" stroke="${O}" stroke-width="1"/>`;
      art += nest(avatarSVG(d, { crop: 'portrait', frame: true }), 8, 4, 36, 36) + `<rect x="8" y="4" width="36" height="36" fill="none" stroke="${O}" stroke-width="2"/>`;
      break;
    }
    case 'bingo':
      art = `<rect width="120" height="120" fill="${bg}"/>` + [[30, 40, 7, '#E8B71A'], [76, 34, 42, '#2B45D8'], [52, 78, 88, '#F4F1EA'], [94, 84, 15, '#1F6B45']].map(([x, y, n, c]) => `<circle cx="${x}" cy="${y}" r="17" fill="${c}" stroke="${O}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="${O}" stroke-width="1.4"/><text x="${x}" y="${(y as number) + 4}" font-family="Archivo,sans-serif" font-weight="900" font-size="11" text-anchor="middle" fill="${O}">${n}</text>`).join('')
        + `<circle cx="22" cy="92" r="18" fill="#F4F1EA" stroke="${O}" stroke-width="2"/>` + nest(avatarSVG(d, { crop: 'portrait' }), 8, 78, 28, 28);
      break;
    case 'slots':
      art = `<rect width="120" height="120" fill="${bg}"/><rect x="8" y="30" width="104" height="60" fill="${O}"/>` + [0, 1, 2].map((i) => `<rect x="${12 + i * 33}" y="34" width="30" height="52" fill="#F4F1EA"/>`).join('')
        + `<text x="27" y="68" font-family="Archivo,sans-serif" font-weight="900" font-size="24" text-anchor="middle" fill="#E5391B">7</text>` + nest(avatarSVG(d, { crop: 'portrait', frame: true }), 47, 46, 28, 28) + `<text x="93" y="68" font-family="Archivo,sans-serif" font-weight="900" font-size="24" text-anchor="middle" fill="#E5391B">7</text>`
        + `<rect x="30" y="8" width="60" height="16" fill="#E5391B" stroke="${O}" stroke-width="2"/><text x="60" y="20" font-family="Archivo,sans-serif" font-weight="900" font-size="10" text-anchor="middle" fill="#fff">JACKPOT</text><path d="M8 100 L112 100" stroke="${O}" stroke-width="2"/>`;
      break;
    case 'parchis':
      art = `<rect width="120" height="120" fill="#F4F1EA"/><rect x="0" y="0" width="50" height="50" fill="#E8B71A" stroke="${O}" stroke-width="2"/><rect x="70" y="0" width="50" height="50" fill="#2B45D8" stroke="${O}" stroke-width="2"/><rect x="0" y="70" width="50" height="50" fill="#1F6B45" stroke="${O}" stroke-width="2"/><rect x="70" y="70" width="50" height="50" fill="#E5391B" stroke="${O}" stroke-width="2"/><path d="M50 50 L70 50 L70 70 L50 70 Z" fill="${O}"/>`
        + `<circle cx="25" cy="95" r="15" fill="#1F6B45" stroke="${O}" stroke-width="2"/>` + nest(avatarSVG(d, { crop: 'portrait' }), 13, 83, 24, 24) + `<circle cx="95" cy="25" r="11" fill="#2B45D8" stroke="${O}" stroke-width="2"/><circle cx="25" cy="25" r="11" fill="#E8B71A" stroke="${O}" stroke-width="2"/><circle cx="95" cy="95" r="11" fill="#E5391B" stroke="${O}" stroke-width="2"/>`;
      break;
    case 'poker':
      art = `<rect width="120" height="120" fill="#1F6B45"/>` + [[-14, 26, 'A', '♠'], [0, 46, 'K', '♥'], [14, 66, 'Q', '♦']].map(([r, x, v, s]) => `<g transform="rotate(${r} ${(x as number) + 16} 90)"><rect x="${x}" y="40" width="34" height="50" rx="3" fill="#F4F1EA" stroke="${O}" stroke-width="2"/><text x="${(x as number) + 6}" y="56" font-family="Archivo,sans-serif" font-weight="900" font-size="13" fill="${s === '♠' ? O : '#E5391B'}">${v}</text><text x="${(x as number) + 17}" y="78" font-family="serif" font-size="18" text-anchor="middle" fill="${s === '♠' ? O : '#E5391B'}">${s}</text></g>`).join('')
        + nest(avatarSVG(d, { crop: 'portrait', frame: true }), 82, 6, 32, 32) + `<rect x="82" y="6" width="32" height="32" fill="none" stroke="${O}" stroke-width="2"/>`;
      break;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">${art}</svg>`;
}
