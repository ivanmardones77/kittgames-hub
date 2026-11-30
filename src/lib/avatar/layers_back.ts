// Kit de la pose «back» (generado por art/gen_pose.py). Lienzo 512x768, piezas alineadas al cuerpo base de esa pose.
import { LAYERS, Layer } from './layers';
import P0 from '../../assets/avatar_back/a_alas.webp';
import P1 from '../../assets/avatar_back/a_bufanda.webp';
import P2 from '../../assets/avatar_back/a_capa.webp';
import P3 from '../../assets/avatar_back/a_collar.webp';
import P4 from '../../assets/avatar_back/a_mochila.webp';
import P5 from '../../assets/avatar_back/g_auris.webp';
import P6 from '../../assets/avatar_back/g_bandana.webp';
import P7 from '../../assets/avatar_back/g_casco.webp';
import P8 from '../../assets/avatar_back/g_corona.webp';
import P9 from '../../assets/avatar_back/g_cuernos.webp';
import P10 from '../../assets/avatar_back/g_fedora.webp';
import P11 from '../../assets/avatar_back/g_gorra.webp';
import P12 from '../../assets/avatar_back/g_lana.webp';
import P13 from '../../assets/avatar_back/g_pase.webp';
import P14 from '../../assets/avatar_back/g_reves.webp';
import P15 from '../../assets/avatar_back/h_afro.webp';
import P16 from '../../assets/avatar_back/h_coleta.webp';
import P17 from '../../assets/avatar_back/h_corto.webp';
import P18 from '../../assets/avatar_back/h_cresta.webp';
import P19 from '../../assets/avatar_back/h_despeinado.webp';
import P20 from '../../assets/avatar_back/h_flequillo.webp';
import P21 from '../../assets/avatar_back/h_melena.webp';
import P22 from '../../assets/avatar_back/h_mono.webp';
import P23 from '../../assets/avatar_back/h_rapado.webp';
import P24 from '../../assets/avatar_back/h_rizos.webp';
import P25 from '../../assets/avatar_back/h_trenzas.webp';
import P26 from '../../assets/avatar_back/h_tupe.webp';
import P27 from '../../assets/avatar_back/p_cargo.webp';
import P28 from '../../assets/avatar_back/p_chandal.webp';
import P29 from '../../assets/avatar_back/p_corto.webp';
import P30 from '../../assets/avatar_back/p_falda.webp';
import P31 from '../../assets/avatar_back/p_mallas.webp';
import P32 from '../../assets/avatar_back/p_vaqueros.webp';
import P33 from '../../assets/avatar_back/s_altas.webp';
import P34 from '../../assets/avatar_back/s_botas.webp';
import P35 from '../../assets/avatar_back/s_mocasin.webp';
import P36 from '../../assets/avatar_back/s_patines.webp';
import P37 from '../../assets/avatar_back/s_zapatillas.webp';
import P38 from '../../assets/avatar_back/t_americana.webp';
import P39 from '../../assets/avatar_back/t_camisa.webp';
import P40 from '../../assets/avatar_back/t_camiseta.webp';
import P41 from '../../assets/avatar_back/t_chandal.webp';
import P42 from '../../assets/avatar_back/t_chaqueta.webp';
import P43 from '../../assets/avatar_back/t_kimono.webp';
import P44 from '../../assets/avatar_back/t_kitt.webp';
import P45 from '../../assets/avatar_back/t_neon.webp';
import P46 from '../../assets/avatar_back/t_pase.webp';
import P47 from '../../assets/avatar_back/t_piloto.webp';
import P48 from '../../assets/avatar_back/t_rayas.webp';
import P49 from '../../assets/avatar_back/t_sudadera.webp';
import P50 from '../../assets/avatar_back/t_tirantes.webp';
import BASE from '../../assets/avatar_back/base.webp';
import BASE_SKIN from '../../assets/avatar_back/base_skin.webp';
export const BACK_BASE = BASE, BACK_BASE_SKIN = BASE_SKIN;
const RAW: Record<string, [string, number, number, number, number]> = {
  a_alas: [P0, 128, 291, 261, 135],
  a_bufanda: [P1, 167, 233, 169, 267],
  a_capa: [P2, 220, 286, 257, 230],
  a_collar: [P3, 215, 278, 75, 32],
  a_mochila: [P4, 198, 288, 107, 131],
  g_auris: [P5, 101, 13, 304, 241],
  g_bandana: [P6, 117, 149, 269, 98],
  g_casco: [P7, 122, 19, 260, 280],
  g_corona: [P8, 120, 9, 263, 131],
  g_cuernos: [P9, 121, 21, 262, 82],
  g_fedora: [P10, 88, 24, 333, 187],
  g_gorra: [P11, 120, 17, 263, 192],
  g_lana: [P12, 113, 11, 277, 243],
  g_pase: [P13, 108, 17, 289, 184],
  g_reves: [P14, 122, 17, 260, 195],
  h_afro: [P15, 122, 19, 260, 265],
  h_coleta: [P16, 121, 19, 261, 303],
  h_corto: [P17, 110, 15, 283, 273],
  h_cresta: [P18, 133, 1, 184, 297],
  h_despeinado: [P19, 86, 8, 333, 280],
  h_flequillo: [P20, 122, 19, 260, 303],
  h_melena: [P21, 122, 19, 260, 304],
  h_mono: [P22, 122, 19, 260, 263],
  h_rapado: [P23, 121, 19, 262, 268],
  h_rizos: [P24, 115, 16, 271, 258],
  h_trenzas: [P25, 122, 17, 261, 305],
  h_tupe: [P26, 122, 20, 258, 259],
  p_cargo: [P27, 169, 404, 163, 296],
  p_chandal: [P28, 181, 422, 141, 220],
  p_corto: [P29, 183, 422, 136, 100],
  p_falda: [P30, 173, 422, 157, 94],
  p_mallas: [P31, 183, 422, 136, 147],
  p_vaqueros: [P32, 179, 406, 140, 260],
  s_altas: [P33, 183, 495, 129, 236],
  s_botas: [P34, 179, 500, 134, 240],
  s_mocasin: [P35, 181, 511, 130, 222],
  s_patines: [P36, 185, 510, 137, 227],
  s_zapatillas: [P37, 184, 501, 128, 229],
  t_americana: [P38, 120, 276, 242, 228],
  t_camisa: [P39, 177, 276, 155, 148],
  t_camiseta: [P40, 159, 291, 174, 132],
  t_chandal: [P41, 121, 277, 240, 147],
  t_chaqueta: [P42, 121, 274, 239, 150],
  t_kimono: [P43, 100, 275, 276, 217],
  t_kitt: [P44, 162, 253, 173, 171],
  t_neon: [P45, 120, 269, 248, 155],
  t_pase: [P46, 119, 259, 243, 164],
  t_piloto: [P47, 122, 276, 242, 147],
  t_rayas: [P48, 122, 291, 240, 132],
  t_sudadera: [P49, 118, 275, 249, 163],
  t_tirantes: [P50, 189, 291, 126, 132],
};
export const BACK_LAYERS: Record<string, Layer> = {};
for (const k in RAW) { const [src, x, y, w, h] = RAW[k]; const f = LAYERS[k]; BACK_LAYERS[k] = { src, x, y, w, h, t: f ? f.t : null, z: k.startsWith('a_') ? 6.5 : (f ? f.z : 5) }; }
