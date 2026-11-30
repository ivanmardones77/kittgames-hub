// Kit de la pose «jump» (generado por art/gen_pose.py). Lienzo 512x768, piezas alineadas al cuerpo base de esa pose.
import { LAYERS, Layer } from './layers';
import P0 from '../../assets/avatar_jump/a_alas.webp';
import P1 from '../../assets/avatar_jump/a_bufanda.webp';
import P2 from '../../assets/avatar_jump/a_capa.webp';
import P3 from '../../assets/avatar_jump/a_collar.webp';
import P4 from '../../assets/avatar_jump/a_mochila.webp';
import P5 from '../../assets/avatar_jump/p_cargo.webp';
import P6 from '../../assets/avatar_jump/p_chandal.webp';
import P7 from '../../assets/avatar_jump/p_corto.webp';
import P8 from '../../assets/avatar_jump/p_falda.webp';
import P9 from '../../assets/avatar_jump/p_mallas.webp';
import P10 from '../../assets/avatar_jump/p_vaqueros.webp';
import P11 from '../../assets/avatar_jump/s_altas.webp';
import P12 from '../../assets/avatar_jump/s_botas.webp';
import P13 from '../../assets/avatar_jump/s_mocasin.webp';
import P14 from '../../assets/avatar_jump/s_patines.webp';
import P15 from '../../assets/avatar_jump/s_zapatillas.webp';
import P16 from '../../assets/avatar_jump/t_americana.webp';
import P17 from '../../assets/avatar_jump/t_camisa.webp';
import P18 from '../../assets/avatar_jump/t_camiseta.webp';
import P19 from '../../assets/avatar_jump/t_chandal.webp';
import P20 from '../../assets/avatar_jump/t_chaqueta.webp';
import P21 from '../../assets/avatar_jump/t_kimono.webp';
import P22 from '../../assets/avatar_jump/t_kitt.webp';
import P23 from '../../assets/avatar_jump/t_neon.webp';
import P24 from '../../assets/avatar_jump/t_pase.webp';
import P25 from '../../assets/avatar_jump/t_piloto.webp';
import P26 from '../../assets/avatar_jump/t_rayas.webp';
import P27 from '../../assets/avatar_jump/t_sudadera.webp';
import P28 from '../../assets/avatar_jump/t_tirantes.webp';
import BASE from '../../assets/avatar_jump/base.webp';
import BASE_SKIN from '../../assets/avatar_jump/base_skin.webp';
export const JUMP_BASE = BASE, JUMP_BASE_SKIN = BASE_SKIN;
const RAW: Record<string, [string, number, number, number, number]> = {
  a_alas: [P0, 40, 269, 165, 98],
  a_bufanda: [P1, 22, 272, 325, 131],
  a_capa: [P2, 1, 239, 296, 134],
  a_collar: [P3, 216, 303, 87, 93],
  a_mochila: [P4, 130, 305, 172, 156],
  p_cargo: [P5, 151, 379, 192, 156],
  p_chandal: [P6, 144, 379, 202, 141],
  p_corto: [P7, 157, 396, 96, 94],
  p_falda: [P8, 151, 396, 103, 98],
  p_mallas: [P9, 157, 382, 189, 108],
  p_vaqueros: [P10, 157, 379, 188, 146],
  s_altas: [P11, 194, 471, 151, 102],
  s_botas: [P12, 157, 485, 145, 134],
  s_mocasin: [P13, 197, 475, 146, 94],
  s_patines: [P14, 166, 471, 185, 123],
  s_zapatillas: [P15, 199, 467, 144, 102],
  t_americana: [P16, 111, 271, 317, 197],
  t_camisa: [P17, 175, 303, 151, 101],
  t_camiseta: [P18, 179, 306, 146, 98],
  t_chandal: [P19, 113, 269, 314, 135],
  t_chaqueta: [P20, 113, 274, 309, 131],
  t_kimono: [P21, 110, 265, 313, 141],
  t_kitt: [P22, 175, 293, 164, 112],
  t_neon: [P23, 112, 273, 313, 134],
  t_pase: [P24, 104, 270, 324, 135],
  t_piloto: [P25, 113, 271, 312, 134],
  t_rayas: [P26, 112, 274, 309, 130],
  t_sudadera: [P27, 89, 247, 365, 196],
  t_tirantes: [P28, 179, 314, 114, 91],
};
export const JUMP_LAYERS: Record<string, Layer> = {};
for (const k in RAW) { const [src, x, y, w, h] = RAW[k]; const f = LAYERS[k]; JUMP_LAYERS[k] = { src, x, y, w, h, t: f ? f.t : null, z: f ? f.z : 5 }; }
