// Kit de la pose «runp» (generado por art/gen_pose.py). Lienzo 512x768, piezas alineadas al cuerpo base de esa pose.
import { LAYERS, Layer } from './layers';
import P0 from '../../assets/avatar_runp/a_alas.webp';
import P1 from '../../assets/avatar_runp/a_bufanda.webp';
import P2 from '../../assets/avatar_runp/a_capa.webp';
import P3 from '../../assets/avatar_runp/a_collar.webp';
import P4 from '../../assets/avatar_runp/a_mochila.webp';
import P5 from '../../assets/avatar_runp/p_cargo.webp';
import P6 from '../../assets/avatar_runp/p_chandal.webp';
import P7 from '../../assets/avatar_runp/p_corto.webp';
import P8 from '../../assets/avatar_runp/p_falda.webp';
import P9 from '../../assets/avatar_runp/p_mallas.webp';
import P10 from '../../assets/avatar_runp/p_vaqueros.webp';
import P11 from '../../assets/avatar_runp/s_altas.webp';
import P12 from '../../assets/avatar_runp/s_botas.webp';
import P13 from '../../assets/avatar_runp/s_mocasin.webp';
import P14 from '../../assets/avatar_runp/s_patines.webp';
import P15 from '../../assets/avatar_runp/s_zapatillas.webp';
import P16 from '../../assets/avatar_runp/t_americana.webp';
import P17 from '../../assets/avatar_runp/t_camisa.webp';
import P18 from '../../assets/avatar_runp/t_camiseta.webp';
import P19 from '../../assets/avatar_runp/t_chandal.webp';
import P20 from '../../assets/avatar_runp/t_chaqueta.webp';
import P21 from '../../assets/avatar_runp/t_kimono.webp';
import P22 from '../../assets/avatar_runp/t_kitt.webp';
import P23 from '../../assets/avatar_runp/t_neon.webp';
import P24 from '../../assets/avatar_runp/t_pase.webp';
import P25 from '../../assets/avatar_runp/t_piloto.webp';
import P26 from '../../assets/avatar_runp/t_rayas.webp';
import P27 from '../../assets/avatar_runp/t_sudadera.webp';
import P28 from '../../assets/avatar_runp/t_tirantes.webp';
import BASE from '../../assets/avatar_runp/base.webp';
import BASE_SKIN from '../../assets/avatar_runp/base_skin.webp';
export const RUNP_BASE = BASE, RUNP_BASE_SKIN = BASE_SKIN;
const RAW: Record<string, [string, number, number, number, number]> = {
  a_alas: [P0, 87, 316, 131, 106],
  a_bufanda: [P1, 87, 286, 262, 136],
  a_capa: [P2, 17, 289, 300, 131],
  a_collar: [P3, 220, 312, 97, 90],
  a_mochila: [P4, 126, 302, 180, 157],
  p_cargo: [P5, 78, 444, 198, 163],
  p_chandal: [P6, 118, 443, 226, 130],
  p_corto: [P7, 184, 444, 92, 87],
  p_falda: [P8, 156, 438, 157, 108],
  p_mallas: [P9, 176, 438, 169, 134],
  p_vaqueros: [P10, 111, 438, 242, 143],
  s_altas: [P11, 86, 506, 327, 101],
  s_botas: [P12, 65, 490, 350, 118],
  s_mocasin: [P13, 79, 504, 323, 102],
  s_patines: [P14, 51, 506, 370, 128],
  s_zapatillas: [P15, 83, 514, 309, 92],
  t_americana: [P16, 174, 314, 203, 162],
  t_camisa: [P17, 184, 315, 150, 132],
  t_camiseta: [P18, 184, 326, 144, 121],
  t_chandal: [P19, 178, 317, 196, 130],
  t_chaqueta: [P20, 178, 314, 197, 139],
  t_kimono: [P21, 169, 314, 227, 141],
  t_kitt: [P22, 181, 305, 151, 147],
  t_neon: [P23, 178, 297, 198, 155],
  t_pase: [P24, 178, 311, 198, 141],
  t_piloto: [P25, 175, 316, 200, 131],
  t_rayas: [P26, 178, 316, 197, 134],
  t_sudadera: [P27, 168, 294, 206, 156],
  t_tirantes: [P28, 184, 324, 123, 209],
};
export const RUNP_LAYERS: Record<string, Layer> = {};
for (const k in RAW) { const [src, x, y, w, h] = RAW[k]; const f = LAYERS[k]; RUNP_LAYERS[k] = { src, x, y, w, h, t: f ? f.t : null, z: f ? f.z : 5 }; }
