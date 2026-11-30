import { DNA } from './dna';
import { SKIN, HAIR_C, EYE_C, CLOTH, BG, PAINT } from './catalog';

// Dibuja el avatar como SVG a partir del ADN. Todo sale de aquí: retrato, cuerpo entero, poses y coche.
export type Pose = 'idle' | 'run1' | 'run2' | 'jump' | 'win' | 'sit';
const O = '#131210';
const W = 2;
let uidc = 0;

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  r = f(r); g = f(g); b = f(b);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
const s = (fill: string, extra = '') => `fill="${fill}" stroke="${O}" ${/stroke-width=/.test(extra) ? '' : `stroke-width="${W}" `}stroke-linejoin="round" stroke-linecap="round" ${extra}`;

function faceHalf(d: DNA) { return d.face === 'oval' ? 22 : d.face === 'square' ? 24 : 25; }

function headShape(d: DNA, fill: string) {
  if (d.face === 'oval') return `<ellipse cx="50" cy="38" rx="22" ry="26" ${s(fill)}/>`;
  if (d.face === 'square') return `<rect x="26" y="13" width="48" height="50" rx="15" ${s(fill)}/>`;
  return `<circle cx="50" cy="38" r="25" ${s(fill)}/>`;
}

function hairBack(d: DNA) {
  const c = HAIR_C[d.hairColor];
  switch (d.hair) {
    case 'h_melena': return `<path d="M23 30 Q23 6 50 6 Q77 6 77 30 L81 76 Q68 82 61 72 L39 72 Q32 82 19 76 Z" ${s(c)}/>`;
    case 'h_afro': return `<circle cx="50" cy="30" r="34" ${s(c)}/>`;
    case 'h_coleta': return `<path d="M70 22 Q92 24 88 52 Q86 64 80 70 Q82 50 72 36 Z" ${s(c)}/>`;
    case 'h_mono': return `<circle cx="50" cy="6" r="10" ${s(c)}/>`;
    case 'h_rizos': return `<path d="M22 40 Q14 14 40 6 Q60 0 76 12 Q90 26 78 46 Z" ${s(c)}/>`;
    default: return '';
  }
}

function hairFront(d: DNA) {
  const c = HAIR_C[d.hairColor];
  switch (d.hair) {
    case 'h_calvo': return '';
    case 'h_rapado': return `<path d="M25 34 Q25 11 50 11 Q75 11 75 34 Q70 20 50 18 Q30 20 25 34 Z" fill="${c}" opacity=".75"/>`;
    case 'h_corto': return `<path d="M23 38 Q21 9 50 9 Q79 9 77 38 Q74 26 64 22 Q50 28 36 22 Q26 26 23 38 Z" ${s(c)}/>`;
    case 'h_flequillo': return `<path d="M23 42 Q21 8 50 8 Q79 8 77 42 L74 42 Q73 32 70 29 L30 29 Q27 32 26 42 Z" ${s(c)}/>`;
    case 'h_despeinado': return `<path d="M22 38 L19 22 L28 24 L27 10 L38 16 L43 3 L51 13 L61 3 L64 16 L74 10 L72 24 L81 22 L78 38 Q72 26 50 24 Q28 26 22 38 Z" ${s(c)}/>`;
    case 'h_rizos': {
      let out = `<path d="M24 36 Q24 12 50 12 Q76 12 76 36 Q66 22 50 22 Q34 22 24 36 Z" fill="${c}"/>`;
      for (let a = 195; a <= 345; a += 21) { const r = (a * Math.PI) / 180; out += `<circle cx="${(50 + Math.cos(r) * 25).toFixed(1)}" cy="${(34 + Math.sin(r) * 23).toFixed(1)}" r="7" ${s(c)}/>`; }
      return out;
    }
    case 'h_afro': return `<path d="M24 34 Q30 20 50 20 Q70 20 76 34 Q78 14 50 12 Q22 14 24 34 Z" fill="${shade(c, -0.15)}"/>`;
    case 'h_coleta': return `<path d="M23 38 Q21 9 50 9 Q79 9 77 38 Q70 22 44 24 Q30 26 23 38 Z" ${s(c)}/><rect x="70" y="20" width="7" height="6" rx="2" ${s(CLOTH[0])}/>`;
    case 'h_mono': return `<path d="M24 36 Q24 10 50 10 Q76 10 76 36 Q70 20 50 19 Q30 20 24 36 Z" ${s(c)}/>`;
    case 'h_melena': return `<path d="M23 46 Q20 8 50 8 Q80 8 77 46 Q76 26 62 20 Q46 30 30 26 Q24 32 23 46 Z" ${s(c)}/>`;
    case 'h_tupe': return `<path d="M24 36 Q22 14 34 12 Q32 -4 56 -2 Q76 0 72 14 Q79 20 76 36 Q72 24 50 22 Q30 24 24 36 Z" ${s(c)}/>`;
    case 'h_trenzas': {
      let out = `<path d="M23 40 Q21 8 50 8 Q79 8 77 40 Q74 22 50 16 Q26 22 23 40 Z" ${s(c)}/>`;
      for (let i = 0; i < 6; i++) { out += `<circle cx="${23 - i * 0.4}" cy="${44 + i * 7}" r="4.6" ${s(c)}/><circle cx="${77 + i * 0.4}" cy="${44 + i * 7}" r="4.6" ${s(c)}/>`; }
      return out;
    }
    case 'h_cresta': return `<path d="M26 34 Q26 14 50 14 Q74 14 74 34 Q66 22 50 22 Q34 22 26 34 Z" fill="${c}" opacity=".45"/><path d="M42 22 L39 0 L46 8 L50 -6 L54 8 L61 0 L58 22 Q50 19 42 22 Z" ${s(c)}/>`;
    default: return '';
  }
}

function eyes(d: DNA) {
  const ec = EYE_C[d.eyeColor];
  const L = 40, R = 60, Y = 41;
  const one = (x: number, kind: string) => {
    switch (kind) {
      case 'e_punto': return `<circle cx="${x}" cy="${Y}" r="3" fill="${O}"/>`;
      case 'e_feliz': return `<path d="M${x - 5} ${Y + 1} Q${x} ${Y - 5} ${x + 5} ${Y + 1}" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>`;
      case 'e_cansado': return `<ellipse cx="${x}" cy="${Y}" rx="5" ry="5.5" ${s('#fff')}/><circle cx="${x}" cy="${Y + 1.5}" r="2.8" fill="${ec}"/><path d="M${x - 5.5} ${Y} L${x + 5.5} ${Y}" stroke="${O}" stroke-width="2.4"/><path d="M${x - 5.6} ${Y - 0.5} Q${x} ${Y - 6} ${x + 5.6} ${Y - 0.5} Z" fill="${SKIN[d.skin]}"/>`;
      case 'e_estrella': return `<path d="M${x} ${Y - 6} L${x + 1.9} ${Y - 1.9} L${x + 6} ${Y - 1.6} L${x + 2.8} ${Y + 1.3} L${x + 3.8} ${Y + 5.5} L${x} ${Y + 3.2} L${x - 3.8} ${Y + 5.5} L${x - 2.8} ${Y + 1.3} L${x - 6} ${Y - 1.6} L${x - 1.9} ${Y - 1.9} Z" fill="${ec}" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>`;
      case 'e_anime': return `<ellipse cx="${x}" cy="${Y}" rx="5" ry="7.5" ${s('#fff')}/><ellipse cx="${x}" cy="${Y + 1}" rx="4" ry="6" fill="${ec}"/><circle cx="${x}" cy="${Y + 2}" r="2.4" fill="${O}"/><circle cx="${x - 1.6}" cy="${Y - 2.4}" r="1.8" fill="#fff"/><circle cx="${x + 1.6}" cy="${Y + 3.4}" r=".9" fill="#fff"/>`;
      default: return `<ellipse cx="${x}" cy="${Y}" rx="5" ry="6" ${s('#fff')}/><circle cx="${x}" cy="${Y + 0.8}" r="3.3" fill="${ec}"/><circle cx="${x}" cy="${Y + 0.8}" r="1.6" fill="${O}"/><circle cx="${x - 1.3}" cy="${Y - 1}" r="1.1" fill="#fff"/>`;
    }
  };
  if (d.eyes === 'e_guino') return one(L, 'e_grande') + one(R, 'e_feliz');
  return one(L, d.eyes) + one(R, d.eyes);
}

function brows(d: DNA) {
  const c = shade(HAIR_C[d.hairColor], -0.2);
  const st = `fill="none" stroke="${c === '#000000' ? O : c}" stroke-linecap="round"`;
  switch (d.brows) {
    case 'b_ninguna': return '';
    case 'b_alto': return `<path d="M34 30 Q40 25 45 29" ${st} stroke-width="2.4"/><path d="M55 29 Q60 25 66 30" ${st} stroke-width="2.4"/>`;
    case 'b_enfado': return `<path d="M34 31 L45 34" ${st} stroke-width="2.8"/><path d="M55 34 L66 31" ${st} stroke-width="2.8"/>`;
    case 'b_grueso': return `<path d="M34 33 Q40 29 46 32" ${st} stroke-width="4.4"/><path d="M54 32 Q60 29 66 33" ${st} stroke-width="4.4"/>`;
    default: return `<path d="M35 33 Q40 30 45 32" ${st} stroke-width="2.4"/><path d="M55 32 Q60 30 65 33" ${st} stroke-width="2.4"/>`;
  }
}

function mouth(d: DNA) {
  switch (d.mouth) {
    case 'm_neutra': return `<path d="M45 53 L55 53" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>`;
    case 'm_abierta': return `<path d="M43 50 Q50 52 57 50 Q57 59 50 59 Q43 59 43 50 Z" ${s('#7A1F1F')}/><path d="M46 56 Q50 54 54 56 Q52 58.5 50 58.5 Q48 58.5 46 56 Z" fill="#E36A6A"/>`;
    case 'm_dientes': return `<path d="M42 50 Q50 53 58 50 Q56 58 50 58 Q44 58 42 50 Z" ${s('#fff')}/><path d="M44 53.5 L56 53.5" stroke="${O}" stroke-width="1"/>`;
    case 'm_lengua': return `<path d="M43 51 Q50 56 57 51" fill="none" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/><path d="M48 53.6 Q48 60 51.5 60 Q55 60 54.5 53" ${s('#E36A6A', 'stroke-width="1.6"')}/>`;
    case 'm_o': return `<ellipse cx="50" cy="54" rx="3.4" ry="4" ${s('#7A1F1F')}/>`;
    default: return `<path d="M43 51 Q50 57 57 51" fill="none" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>`;
  }
}

function faceExtra(d: DNA) {
  const hc = HAIR_C[d.hairColor];
  const fh = faceHalf(d);
  switch (d.extra) {
    case 'x_colorete': return `<ellipse cx="34" cy="49" rx="4.5" ry="2.6" fill="#E9707A" opacity=".55"/><ellipse cx="66" cy="49" rx="4.5" ry="2.6" fill="#E9707A" opacity=".55"/>`;
    case 'x_pecas': return [[33, 47], [36, 49], [31, 50], [67, 47], [64, 49], [69, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="${shade(SKIN[d.skin], -0.45)}"/>`).join('');
    case 'x_barba': return `<path d="M${50 - fh + 1} 40 Q${50 - fh + 2} 66 50 68 Q${50 + fh - 2} 66 ${50 + fh - 1} 40 Q${50 + fh - 6} 56 56 57 Q50 60 44 57 Q${50 - fh + 6} 56 ${50 - fh + 1} 40 Z" ${s(hc)}/>`;
    case 'x_perilla': return `<path d="M${50 - fh + 3} 44 Q${50 - fh + 4} 64 50 65 Q${50 + fh - 4} 64 ${50 + fh - 3} 44 Q${50 + fh - 8} 57 50 60 Q${50 - fh + 8} 57 ${50 - fh + 3} 44 Z" fill="${hc}" opacity=".35"/>`;
    case 'x_bigote': return `<path d="M41 50 Q45 46 50 49 Q55 46 59 50 Q55 51 50 50.5 Q45 51 41 50 Z" ${s(hc, 'stroke-width="1.4"')}/>`;
    case 'x_guerra': return `<path d="M31 45 L39 45 M31 49 L38 49 M61 45 L69 45 M62 49 L69 49" stroke="${CLOTH[0]}" stroke-width="2.4" stroke-linecap="round"/>`;
    default: return '';
  }
}

function hat(d: DNA) {
  const c = CLOTH[d.hatColor];
  switch (d.hat) {
    case 'g_gorra': case 'g_pase': {
      const cc = d.hat === 'g_pase' ? '#E5391B' : c; const b = d.hat === 'g_pase' ? '#E8B71A' : shade(c, -0.25);
      return `<path d="M24 30 Q24 5 50 5 Q76 5 76 30 Z" ${s(cc)}/><path d="M22 30 Q52 21 84 31 Q86 37 77 36 Q52 30 24 36 Z" ${s(b)}/><circle cx="50" cy="6" r="2.6" ${s(b, 'stroke-width="1.4"')}/>${d.hat === 'g_pase' ? `<text x="50" y="24" font-family="Archivo,sans-serif" font-weight="900" font-size="11" text-anchor="middle" fill="#fff">T1</text>` : ''}`;
    }
    case 'g_reves': return `<path d="M24 30 Q24 5 50 5 Q76 5 76 30 Z" ${s(c)}/><path d="M58 9 Q72 -2 86 4 L82 12 Q70 8 62 15 Z" ${s(shade(c, -0.25))}/><rect x="40" y="26" width="20" height="5" rx="2" ${s(shade(c, -0.25), 'stroke-width="1.4"')}/>`;
    case 'g_lana': return `<path d="M23 32 Q23 3 50 3 Q77 3 77 32 Z" ${s(c)}/><rect x="21" y="24" width="58" height="10" rx="4" ${s(shade(c, -0.2))}/><circle cx="50" cy="1" r="7" ${s(CLOTH[7])}/>`;
    case 'g_bandana': return `<path d="M23 28 Q50 15 77 28 L77 21 Q50 9 23 21 Z" ${s(c)}/><path d="M76 24 L88 18 L86 28 Z M76 25 L86 34 L80 36 Z" ${s(c)}/>`;
    case 'g_fedora': return `<ellipse cx="50" cy="20" rx="35" ry="6" ${s(shade(c, -0.15))}/><path d="M31 19 Q30 -2 50 3 Q70 -2 69 19 Z" ${s(c)}/><path d="M31 15 L69 15 L69 19 L31 19 Z" fill="${O}"/>`;
    case 'g_auris': return `<path d="M21 40 Q21 2 50 2 Q79 2 79 40" fill="none" stroke="${O}" stroke-width="7" stroke-linecap="round"/><path d="M21 40 Q21 2 50 2 Q79 2 79 40" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/><rect x="14" y="32" width="11" height="18" rx="4" ${s(c)}/><rect x="75" y="32" width="11" height="18" rx="4" ${s(c)}/>`;
    case 'g_cuernos': return `<path d="M34 18 Q24 6 28 -6 Q36 4 42 14 Z" ${s('#B3261E')}/><path d="M66 18 Q76 6 72 -6 Q64 4 58 14 Z" ${s('#B3261E')}/>`;
    case 'g_casco': return `<path fill-rule="evenodd" d="M50 4 A30 30 0 1 1 49.9 4 Z M32 30 L68 30 Q72 30 72 36 L72 52 Q72 58 66 58 L34 58 Q28 58 28 52 L28 36 Q28 30 32 30 Z" ${s(c)}/><path d="M30 12 Q50 2 70 12" fill="none" stroke="${CLOTH[d.top2]}" stroke-width="4"/>`;
    case 'g_corona': return `<path d="M31 18 L28 -2 L39 7 L50 -7 L61 7 L72 -2 L69 18 Z" ${s('#F5C542')}/><circle cx="50" cy="10" r="3" fill="#E5391B" stroke="${O}" stroke-width="1.2"/><circle cx="38" cy="13" r="2" fill="#2B45D8"/><circle cx="62" cy="13" r="2" fill="#1F6B45"/>`;
    default: return '';
  }
}

function glasses(d: DNA) {
  switch (d.glasses) {
    case 'l_redondas': return `<circle cx="40" cy="41" r="7.5" fill="#fff" fill-opacity=".15" stroke="${O}" stroke-width="2.2"/><circle cx="60" cy="41" r="7.5" fill="#fff" fill-opacity=".15" stroke="${O}" stroke-width="2.2"/><path d="M47.5 41 L52.5 41 M32.5 40 L26 38 M67.5 40 L74 38" stroke="${O}" stroke-width="2"/>`;
    case 'l_sol': return `<path d="M31 36 L48 36 L47 44 Q46 48 40 48 Q33 48 32 44 Z M52 36 L69 36 L68 44 Q67 48 60 48 Q54 48 53 44 Z" ${s('#1D1B18')}/><path d="M48 37 L52 37 M31 37 L25 35 M69 37 L75 35" stroke="${O}" stroke-width="2"/><path d="M35 39 L39 39" stroke="#fff" stroke-width="1.6" opacity=".6"/>`;
    case 'l_corazon': { const h = (x: number) => `<path d="M${x} 47 L${x - 7} 40 Q${x - 9} 35 ${x - 4.5} 34 Q${x - 1} 34 ${x} 37 Q${x + 1} 34 ${x + 4.5} 34 Q${x + 9} 35 ${x + 7} 40 Z" ${s('#E05FA4', 'fill-opacity=".9"')}/>`; return h(40) + h(60) + `<path d="M47 38 L53 38" stroke="${O}" stroke-width="2"/>`; }
    case 'l_pixel': return `<path d="M28 36 H72 V40 H66 V44 H62 V46 H56 V42 H52 V40 H48 V42 H44 V46 H38 V44 H34 V40 H28 Z" fill="${O}"/><path d="M36 40 H38 V42 H36 Z M58 40 H60 V42 H58 Z" fill="#fff"/>`;
    case 'l_visera': return `<path d="M24 35 Q50 30 76 35 L75 45 Q50 49 25 45 Z" fill="#0EA5B7" fill-opacity=".75" stroke="${O}" stroke-width="2"/><path d="M30 38 L70 38" stroke="#BFF6FF" stroke-width="1.4" opacity=".9"/>`;
    default: return '';
  }
}

// Brazo/pierna con giro sobre el hombro/cadera
function limb(px: number, py: number, ang: number, w: number, len: number, fill: string, endFill: string, end: 'hand' | 'shoe', shoeKind = '', lower?: string) {
  let g = `<g transform="rotate(${ang} ${px} ${py})">`;
  if (lower) {
    g += `<rect x="${px - w / 2}" y="${py}" width="${w}" height="${len}" rx="${w / 2.4}" ${s(lower)}/>`;
    g += `<rect x="${px - w / 2}" y="${py}" width="${w}" height="${len * 0.5}" rx="${w / 3}" ${s(fill)}/>`;
  } else g += `<rect x="${px - w / 2}" y="${py}" width="${w}" height="${len}" rx="${w / 2.4}" ${s(fill)}/>`;
  if (end === 'hand') g += `<circle cx="${px}" cy="${py + len + 2}" r="5" ${s(endFill)}/>`;
  else {
    const y = py + len + 1;
    if (shoeKind === 's_botas') g += `<path d="M${px - 6} ${y - 7} L${px + 5} ${y - 7} L${px + 5} ${y} Q${px + 10} ${y} ${px + 10} ${y + 4} L${px - 6} ${y + 4} Z" ${s(endFill)}/>`;
    else if (shoeKind === 's_altas') g += `<path d="M${px - 6} ${y - 6} L${px + 5} ${y - 6} L${px + 5} ${y} Q${px + 11} ${y} ${px + 11} ${y + 3} L${px - 6} ${y + 3} Z" ${s(endFill)}/><path d="M${px - 6} ${y + 3} L${px + 11} ${y + 3}" stroke="#fff" stroke-width="2"/>`;
    else if (shoeKind === 's_patines') g += `<path d="M${px - 6} ${y - 4} L${px + 5} ${y - 4} Q${px + 10} ${y - 3} ${px + 10} ${y + 2} L${px - 6} ${y + 2} Z" ${s(endFill)}/><circle cx="${px - 3}" cy="${y + 5}" r="2.6" ${s('#E8B71A', 'stroke-width="1.4"')}/><circle cx="${px + 6}" cy="${y + 5}" r="2.6" ${s('#E8B71A', 'stroke-width="1.4"')}/>`;
    else if (shoeKind === 's_mocasin') g += `<path d="M${px - 6} ${y - 2} Q${px + 2} ${y - 4} ${px + 9} ${y} L${px + 9} ${y + 3} L${px - 6} ${y + 3} Z" ${s(endFill)}/>`;
    else g += `<path d="M${px - 6} ${y - 4} L${px + 4} ${y - 4} Q${px + 10} ${y - 2} ${px + 10} ${y + 2} L${px - 6} ${y + 2} Z" ${s(endFill)}/><path d="M${px - 6} ${y + 2} L${px + 10} ${y + 2}" stroke="#fff" stroke-width="2.2"/>`;
  }
  return g + '</g>';
}

const POSES: Record<Pose, { aL: number; aR: number; lL: number; lR: number; dy: number }> = {
  idle: { aL: 10, aR: -10, lL: 0, lR: 0, dy: 0 },
  run1: { aL: -40, aR: 40, lL: 28, lR: -28, dy: -2 },
  run2: { aL: 40, aR: -40, lL: -28, lR: 28, dy: 0 },
  jump: { aL: 140, aR: -140, lL: 22, lR: -8, dy: -4 },
  win: { aL: 155, aR: -155, lL: 8, lR: -8, dy: -3 },
  sit: { aL: 20, aR: -20, lL: 80, lR: -80, dy: 6 },
};

function torso(d: DNA) {
  const c = CLOTH[d.topColor], c2 = CLOTH[d.top2];
  const base = `M32 62 Q32 58 38 58 L62 58 Q68 58 68 62 L71 98 Q50 102 29 98 Z`;
  let out = '';
  switch (d.top) {
    case 't_sudadera': out = `<path d="M36 58 Q50 70 64 58 Q66 54 60 54 L40 54 Q34 54 36 58 Z" ${s(shade(c, -0.2))}/><path d="${base}" ${s(c)}/><path d="M38 82 L62 82 L60 94 L40 94 Z" fill="none" stroke="${O}" stroke-width="1.6"/><path d="M46 60 L45 72 M54 60 L55 72" stroke="${CLOTH[7]}" stroke-width="1.6"/>`; break;
    case 't_camisa': out = `<path d="${base}" ${s(c)}/><path d="M42 58 L50 66 L58 58 L56 56 L50 61 L44 56 Z" ${s('#F4F1EA', 'stroke-width="1.4"')}/>${[70, 78, 86, 94].map((y) => `<circle cx="50" cy="${y}" r="1.1" fill="${O}"/>`).join('')}<path d="M50 66 L50 99" stroke="${O}" stroke-width="1.2"/>`; break;
    case 't_tirantes': out = `<path d="M37 64 Q50 70 63 64 L68 98 Q50 102 32 98 Z" ${s(c)}/><path d="M38 58 L40 66 M62 58 L60 66" stroke="${O}" stroke-width="3"/>`; break;
    case 't_rayas': { out = `<path d="${base}" ${s(c)}/>`; for (let y = 66; y < 98; y += 7) out += `<path d="M30 ${y} L70 ${y}" stroke="${c2}" stroke-width="3"/>`; out += `<path d="${base}" fill="none" stroke="${O}" stroke-width="${W}"/>`; break; }
    case 't_chandal': out = `<path d="${base}" ${s(c)}/><path d="M50 58 L50 99" stroke="${O}" stroke-width="1.6"/><path d="M46 58 Q50 62 54 58" fill="none" stroke="${O}" stroke-width="1.6"/><path d="M32 64 L30 98 M68 64 L70 98" stroke="${c2}" stroke-width="3"/>`; break;
    case 't_chaqueta': out = `<path d="${base}" ${s(c)}/><path d="M44 58 L50 99 L56 58 Z" fill="#F4F1EA"/><path d="M44 58 L38 76 L46 74 Z M56 58 L62 76 L54 74 Z" ${s(shade(c, -0.25), 'stroke-width="1.4"')}/><path d="M44 58 L50 99 M56 58 L50 99" stroke="${O}" stroke-width="1.4"/>`; break;
    case 't_americana': out = `<path d="${base}" ${s(c)}/><path d="M44 58 L50 80 L56 58 Z" fill="#F4F1EA"/><path d="M48 60 L52 60 L53 76 L50 80 L47 76 Z" ${s(c2, 'stroke-width="1.2"')}/><path d="M44 58 L39 78 L47 72 Z M56 58 L61 78 L53 72 Z" ${s(shade(c, -0.3), 'stroke-width="1.4"')}/>`; break;
    case 't_kimono': out = `<path d="${base}" ${s(c)}/><path d="M40 58 L58 88 M60 58 L46 80" stroke="${O}" stroke-width="1.8"/><rect x="30" y="84" width="40" height="6" ${s(c2, 'stroke-width="1.6"')}/>`; break;
    case 't_kitt': out = `<path d="${base}" ${s(c)}/><path d="M44 58 Q50 63 56 58" fill="none" stroke="${O}" stroke-width="1.6"/><rect x="39" y="70" width="22" height="18" ${s('#F4F1EA', 'stroke-width="1.6"')}/><text x="50" y="84.5" font-family="Archivo,sans-serif" font-weight="900" font-size="14" text-anchor="middle" fill="#E5391B">K</text>`; break;
    case 't_piloto': out = `<path d="${base}" ${s(c)}/><path d="M30 76 L70 76 L70 82 L30 82 Z" fill="#F4F1EA"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<rect x="${30 + i * 4}" y="${i % 2 ? 79 : 76}" width="4" height="3" fill="${O}"/>`).join('')}<circle cx="60" cy="66" r="4" ${s(c2, 'stroke-width="1.2"')}/><path d="M50 58 L50 76" stroke="${O}" stroke-width="1.4"/>`; break;
    case 't_neon': out = `<path d="${base}" ${s('#1D1B2E')}/><path d="M36 64 L50 72 L64 64 M50 72 L50 98 M34 86 L44 86 M56 86 L66 86" fill="none" stroke="${c2}" stroke-width="2.4"/><circle cx="50" cy="72" r="3" fill="${c2}"/>`; break;
    case 't_pase': out = `<path d="${base}" ${s('#E5391B')}/><path d="M30 70 L70 86 L70 92 L30 76 Z" fill="#E8B71A"/><path d="M50 58 L50 99" stroke="${O}" stroke-width="1.6"/><path d="${base}" fill="none" stroke="${O}" stroke-width="${W}"/><text x="40" y="70" font-family="Archivo,sans-serif" font-weight="900" font-size="7" fill="#fff">T1</text>`; break;
    default: out = `<path d="${base}" ${s(c)}/><path d="M44 58 Q50 64 56 58" fill="none" stroke="${O}" stroke-width="1.6"/>`;
  }
  return out;
}

function sleeveColor(d: DNA) {
  if (d.top === 't_tirantes') return SKIN[d.skin];
  if (d.top === 't_neon') return '#1D1B2E';
  if (d.top === 't_pase') return '#E5391B';
  return CLOTH[d.topColor];
}

function accBack(d: DNA) {
  switch (d.acc) {
    case 'a_capa': return `<path d="M32 60 L16 124 Q50 132 84 124 L68 60 Z" ${s(shade(CLOTH[d.top2], -0.15))}/>`;
    case 'a_alas': return `<path d="M36 66 Q8 46 2 70 Q8 74 6 82 Q14 84 14 92 Q26 90 38 80 Z" ${s('#F4F1EA')}/><path d="M64 66 Q92 46 98 70 Q92 74 94 82 Q86 84 86 92 Q74 90 62 80 Z" ${s('#F4F1EA')}/>`;
    case 'a_mochila': return `<rect x="24" y="64" width="52" height="34" rx="8" ${s(shade(CLOTH[d.top2], -0.2))}/>`;
    default: return '';
  }
}
function accFront(d: DNA) {
  switch (d.acc) {
    case 'a_bufanda': return `<rect x="35" y="55" width="30" height="9" rx="4" ${s(CLOTH[d.top2])}/><path d="M56 62 L60 84 L66 82 L62 61 Z" ${s(CLOTH[d.top2])}/>`;
    case 'a_collar': return `<path d="M40 59 Q50 76 60 59" fill="none" stroke="#F5C542" stroke-width="2.6"/><circle cx="50" cy="70" r="3.4" ${s('#F5C542', 'stroke-width="1.4"')}/>`;
    case 'a_mochila': return `<path d="M37 59 L38 92 M63 59 L62 92" stroke="${shade(CLOTH[d.top2], -0.35)}" stroke-width="4" stroke-linecap="round"/>`;
    default: return '';
  }
}

function lowerBody(d: DNA, P: { lL: number; lR: number }) {
  const bc = CLOTH[d.bottomColor], sk = SKIN[d.skin], sh = CLOTH[d.shoesColor];
  const shoeCol = d.shoes === 's_mocasin' ? '#5A3A22' : sh;
  let legs = '';
  const kind = d.bottom;
  const legFill = kind === 'p_falda' ? sk : bc;
  const lower = kind === 'p_corto' ? sk : undefined;
  legs += limb(44, 97, P.lL, 11, 22, legFill, shoeCol, 'shoe', d.shoes, lower);
  legs += limb(56, 97, P.lR, 11, 22, legFill, shoeCol, 'shoe', d.shoes, lower);
  if (kind === 'p_chandal') legs += '';
  let hips = '';
  if (kind === 'p_falda') hips = `<path d="M31 92 L69 92 L75 112 Q50 116 25 112 Z" ${s(bc)}/>`;
  else hips = `<path d="M30 92 L70 92 L70 102 Q50 104 30 102 Z" ${s(bc)}/>${kind === 'p_cargo' ? `<rect x="33" y="95" width="7" height="6" fill="none" stroke="${O}" stroke-width="1.2"/><rect x="60" y="95" width="7" height="6" fill="none" stroke="${O}" stroke-width="1.2"/>` : ''}${kind === 'p_chandal' ? `<path d="M31 93 L31 102 M69 93 L69 102" stroke="#fff" stroke-width="2.4"/>` : ''}`;
  return legs + hips;
}

export interface RenderOpts { pose?: Pose; frame?: boolean; crop?: 'full' | 'portrait' | 'bust'; size?: number; noBg?: boolean }

// Cuerpo entero (100 x 150) o recortes
export function avatarSVG(d: DNA, o: RenderOpts = {}): string {
  const P = POSES[o.pose || 'idle'];
  const sk = SKIN[d.skin];
  const id = 'kg' + uidc++;
  const fh = faceHalf(d);
  let body = '';
  body += accBack(d);
  body += hairBack(d);
  body += lowerBody(d, P);
  body += limb(34, 64, P.aL, 10, 24, sleeveColor(d), sk, 'hand');
  body += limb(66, 64, P.aR, 10, 24, sleeveColor(d), sk, 'hand');
  body += `<rect x="45" y="56" width="10" height="8" ${s(sk, 'stroke-width="1.6"')}/>`;
  body += torso(d);
  body += accFront(d);
  // orejas + cabeza
  body += `<circle cx="${50 - fh}" cy="42" r="5" ${s(sk)}/><circle cx="${50 + fh}" cy="42" r="5" ${s(sk)}/>`;
  body += headShape(d, sk);
  body += faceExtra(d) + eyes(d) + brows(d) + mouth(d);
  body += hairFront(d) + glasses(d) + hat(d);
  const g = `<g transform="translate(0 ${P.dy})">${body}</g>`;
  const crop = o.crop || 'full';
  const vb = crop === 'portrait' ? '12 -4 76 76' : crop === 'bust' ? '4 -10 92 92' : '-2 -12 104 154';
  const bg = o.frame && !o.noBg ? frameSVG(d, id, vb) : '';
  const size = o.size ? `width="${o.size}" height="${crop === 'full' ? Math.round(o.size * 1.48) : o.size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" ${size}>${bg}${g}</svg>`;
}

function frameSVG(d: DNA, id: string, vb: string) {
  const [x, y, w, h] = vb.split(' ').map(Number);
  const c = BG[d.bg];
  let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  switch (d.frame) {
    case 'f_rayas': for (let i = -10; i < 20; i++) out += `<path d="M${x + i * 8} ${y + h} L${x + i * 8 + h} ${y}" stroke="#fff" stroke-opacity=".18" stroke-width="3"/>`; break;
    case 'f_cuadros': for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) out += `<rect x="${x + i * 10}" y="${y + j * 10}" width="10" height="10" fill="#000" fill-opacity=".1"/>`; break;
    case 'f_estrellas': for (let i = 0; i < 14; i++) { const sx = x + ((i * 37) % w), sy = y + ((i * 53) % h); out += `<path d="M${sx} ${sy - 3} L${sx + 1} ${sy - 1} L${sx + 3} ${sy} L${sx + 1} ${sy + 1} L${sx} ${sy + 3} L${sx - 1} ${sy + 1} L${sx - 3} ${sy} L${sx - 1} ${sy - 1} Z" fill="#fff" fill-opacity=".7"/>`; } break;
    case 'f_fuego': out += `<defs><linearGradient id="${id}f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#E5391B"/><stop offset=".5" stop-color="#F97316" stop-opacity=".8"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}f)"/>`; break;
    case 'f_holo': out += `<defs><linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C9A7E8"/><stop offset=".35" stop-color="#0EA5B7"/><stop offset=".65" stop-color="#A3E635"/><stop offset="1" stop-color="#F2A0A0"/></linearGradient></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}h)"/>`; break;
    case 'f_pase': out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#E5391B"/><path d="M${x} ${y + h * 0.7} L${x + w} ${y + h * 0.3} L${x + w} ${y + h * 0.45} L${x} ${y + h * 0.85} Z" fill="#E8B71A"/>`; break;
  }
  return out;
}

// Coche visto desde arriba (60 x 110). El piloto lleva el casco con los colores del avatar.
export function carSVG(d: DNA, level = 1, size?: number): string {
  const c = d.car; const p = PAINT[c.paint], p2 = PAINT[c.paint2];
  const id = 'kc' + uidc++;
  const wheel = c.wheels === 'w_doradas' ? '#F5C542' : c.wheels === 'w_neon' ? p2 : '#1D1B18';
  const wheelStroke = c.wheels === 'w_neon' ? `filter="url(#${id}g)"` : '';
  let bodyPath = '', extra = '', wheels = '';
  const W4 = (pos: number[][], w: number, h: number) => pos.map(([x, y]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" ${s(wheel)} ${wheelStroke}/>`).join('');
  switch (c.body) {
    case 'c_clasico': bodyPath = 'M12 8 Q12 4 18 4 L42 4 Q48 4 48 8 L50 100 Q50 106 44 106 L16 106 Q10 106 10 100 Z'; wheels = W4([[4, 18], [48, 18], [4, 76], [48, 76]], 8, 18);
      extra = `<rect x="14" y="2" width="32" height="4" rx="2" ${s('#D9D9D9', 'stroke-width="1.4"')}/><rect x="14" y="104" width="32" height="4" rx="2" ${s('#D9D9D9', 'stroke-width="1.4"')}/><rect x="16" y="36" width="28" height="34" rx="4" ${s(shade(p, -0.25))}/>`; break;
    case 'c_buggy': bodyPath = 'M18 14 L42 14 L46 40 L46 92 L14 92 L14 40 Z'; wheels = W4([[0, 14], [48, 14], [0, 74], [48, 74]], 12, 22);
      extra = `<path d="M14 40 L4 26 M46 40 L56 26 M14 84 L4 84 M46 84 L56 84" stroke="${O}" stroke-width="3"/><rect x="18" y="86" width="24" height="16" rx="3" ${s('#6B7280')}/>`; break;
    case 'c_f1': bodyPath = 'M27 4 L33 4 L36 40 L45 58 L43 94 L17 94 L15 58 L24 40 Z'; wheels = W4([[2, 16], [48, 16], [0, 72], [48, 72]], 10, 20);
      extra = `<rect x="6" y="4" width="48" height="7" rx="2" ${s(p2)}/><rect x="6" y="96" width="48" height="9" rx="2" ${s(p2)}/>`; break;
    default: bodyPath = 'M14 10 Q30 0 46 10 L50 32 L52 90 Q30 110 8 90 L10 32 Z'; wheels = W4([[4, 18], [48, 18], [4, 74], [48, 74]], 8, 18);
      extra = `<rect x="8" y="96" width="44" height="6" rx="2" ${s(p2)}/>`;
  }
  let decal = '';
  switch (c.decal) {
    case 'd_rayas': decal = `<rect x="24" y="0" width="4" height="110" fill="${p2}"/><rect x="32" y="0" width="4" height="110" fill="${p2}"/>`; break;
    case 'd_numero': decal = `<circle cx="30" cy="84" r="8" fill="#fff" stroke="${O}" stroke-width="1.4"/><text x="30" y="88" font-family="Archivo,sans-serif" font-weight="900" font-size="11" text-anchor="middle" fill="${O}">${Math.min(99, level)}</text>`; break;
    case 'd_rayo': decal = `<path d="M34 6 L22 34 L30 34 L24 56 L40 28 L32 28 L38 6 Z" fill="${p2}" stroke="${O}" stroke-width="1"/>`; break;
    case 'd_cuadros': for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) decal += `<rect x="${8 + i * 6}" y="${12 + j * 6}" width="6" height="6" fill="${O}"/>`; break;
    case 'd_llamas': decal = `<path d="M10 40 Q16 26 14 10 Q22 22 24 8 Q28 22 30 6 Q32 22 36 8 Q38 22 46 10 Q44 26 50 40 Q40 32 30 44 Q20 32 10 40 Z" fill="#F97316" stroke="#E5391B" stroke-width="1.4"/>`; break;
    case 'd_pase': decal = `<path d="M0 30 L60 60 L60 72 L0 42 Z" fill="#E8B71A"/><text x="30" y="96" font-family="Archivo,sans-serif" font-weight="900" font-size="10" text-anchor="middle" fill="#fff">T1</text>`; break;
  }
  const helmet = CLOTH[d.topColor], visor = '#131210';
  const cockpit = `<ellipse cx="30" cy="58" rx="10" ry="13" fill="#1D1B18" stroke="${O}" stroke-width="${W}"/><circle cx="30" cy="57" r="7.5" ${s(helmet)}/><path d="M24.5 53 Q30 49 35.5 53" fill="none" stroke="${visor}" stroke-width="3"/><path d="M30 49.5 L30 64.5" stroke="${HAIR_C[d.hairColor]}" stroke-width="2.2"/>`;
  const glass = c.body === 'c_buggy' || c.body === 'c_f1' ? '' : `<path d="M17 36 Q30 30 43 36 L41 44 L19 44 Z" fill="#2A3B4D" stroke="${O}" stroke-width="1.6"/>`;
  const sz = size ? `width="${size}" height="${Math.round(size * 110 / 60)}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 110" ${sz}><defs><clipPath id="${id}c"><path d="${bodyPath}"/></clipPath><filter id="${id}g"><feGaussianBlur stdDeviation="1.4"/></filter></defs>${wheels}<path d="${bodyPath}" ${s(p)}/><g clip-path="url(#${id}c)">${decal}</g>${extra}${glass}${cockpit}<path d="${bodyPath}" fill="none" stroke="${O}" stroke-width="${W}"/></svg>`;
}

// Sello de pegatina (para el álbum y el chat)
export function stickerSVG(name: string, idx: number) {
  const cols = ['#E8B71A', '#2B45D8', '#1F6B45', '#C9A7E8', '#F2A0A0', '#E5391B', '#0EA5B7'];
  const c = cols[idx % cols.length];
  const tc = ['#2B45D8', '#1F6B45', '#E5391B'].includes(c) ? '#FFF6EC' : '#131210';
  const safe = name.replace(/[&<>"']/g, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 4 L61 16 L77 12 L80 28 L95 36 L88 50 L95 64 L80 72 L77 88 L61 84 L50 96 L39 84 L23 88 L20 72 L5 64 L12 50 L5 36 L20 28 L23 12 L39 16 Z" fill="${c}" stroke="#131210" stroke-width="3" stroke-linejoin="round"/><text x="50" y="${safe.length > 6 ? 56 : 58}" font-family="Archivo,sans-serif" font-weight="900" font-size="${safe.length > 6 ? 14 : 19}" text-anchor="middle" fill="${tc}">${safe.toUpperCase()}</text></svg>`;
}
