// Kit de la pose «runb» (generado por art/gen_pose.py). Lienzo 512x768, piezas alineadas al cuerpo base de esa pose.
import { LAYERS, Layer } from './layers';
import P0 from '../../assets/avatar_runb/a_alas.webp';
import P1 from '../../assets/avatar_runb/a_bufanda.webp';
import P2 from '../../assets/avatar_runb/a_capa.webp';
import P3 from '../../assets/avatar_runb/a_collar.webp';
import P4 from '../../assets/avatar_runb/a_mochila.webp';
import P5 from '../../assets/avatar_runb/p_cargo.webp';
import P6 from '../../assets/avatar_runb/p_chandal.webp';
import P7 from '../../assets/avatar_runb/p_corto.webp';
import P8 from '../../assets/avatar_runb/p_falda.webp';
import P9 from '../../assets/avatar_runb/p_mallas.webp';
import P10 from '../../assets/avatar_runb/p_vaqueros.webp';
import P11 from '../../assets/avatar_runb/s_altas.webp';
import P12 from '../../assets/avatar_runb/s_botas.webp';
import P13 from '../../assets/avatar_runb/s_mocasin.webp';
import P14 from '../../assets/avatar_runb/s_patines.webp';
import P15 from '../../assets/avatar_runb/s_zapatillas.webp';
import P16 from '../../assets/avatar_runb/t_americana.webp';
import P17 from '../../assets/avatar_runb/t_camisa.webp';
import P18 from '../../assets/avatar_runb/t_camiseta.webp';
import P19 from '../../assets/avatar_runb/t_chandal.webp';
import P20 from '../../assets/avatar_runb/t_chaqueta.webp';
import P21 from '../../assets/avatar_runb/t_kimono.webp';
import P22 from '../../assets/avatar_runb/t_kitt.webp';
import P23 from '../../assets/avatar_runb/t_neon.webp';
import P24 from '../../assets/avatar_runb/t_pase.webp';
import P25 from '../../assets/avatar_runb/t_piloto.webp';
import P26 from '../../assets/avatar_runb/t_rayas.webp';
import P27 from '../../assets/avatar_runb/t_sudadera.webp';
import P28 from '../../assets/avatar_runb/t_tirantes.webp';
import BASE from '../../assets/avatar_runb/base.webp';
import BASE_SKIN from '../../assets/avatar_runb/base_skin.webp';
export const RUNB_BASE = BASE, RUNB_BASE_SKIN = BASE_SKIN;
const RAW: Record<string, [string, number, number, number, number]> = {
  a_alas: [P0, 49, 229, 148, 138],
  a_bufanda: [P1, 22, 279, 327, 118],
  a_capa: [P2, 7, 288, 312, 113],
  a_collar: [P3, 220, 296, 88, 88],
  a_mochila: [P4, 144, 317, 128, 135],
  p_cargo: [P5, 47, 424, 348, 202],
  p_chandal: [P6, 83, 424, 294, 189],
  p_corto: [P7, 163, 424, 138, 92],
  p_falda: [P8, 160, 424, 142, 86],
  p_mallas: [P9, 135, 409, 203, 136],
  p_vaqueros: [P10, 62, 423, 327, 196],
  s_altas: [P11, 43, 506, 386, 128],
  s_botas: [P12, 41, 481, 414, 154],
  s_mocasin: [P13, 46, 522, 380, 111],
  s_patines: [P14, 37, 491, 401, 144],
  s_zapatillas: [P15, 47, 519, 381, 114],
  t_americana: [P16, 123, 296, 249, 167],
  t_camisa: [P17, 181, 304, 125, 147],
  t_camiseta: [P18, 175, 313, 139, 138],
  t_chandal: [P19, 128, 303, 239, 148],
  t_chaqueta: [P20, 126, 302, 247, 149],
  t_kimono: [P21, 105, 304, 282, 150],
  t_kitt: [P22, 183, 311, 130, 140],
  t_neon: [P23, 127, 312, 245, 139],
  t_pase: [P24, 124, 289, 250, 163],
  t_piloto: [P25, 129, 305, 244, 146],
  t_rayas: [P26, 136, 314, 225, 137],
  t_sudadera: [P27, 127, 295, 244, 156],
  t_tirantes: [P28, 190, 312, 103, 198],
};
export const RUNB_LAYERS: Record<string, Layer> = {};
for (const k in RAW) { const [src, x, y, w, h] = RAW[k]; const f = LAYERS[k]; RUNB_LAYERS[k] = { src, x, y, w, h, t: f ? f.t : null, z: f ? f.z : 5 }; }
