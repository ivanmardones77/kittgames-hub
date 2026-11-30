// Kit «corriendo» (perfil): mismas piezas sobre el cuerpo base de perfil, alineadas al píxel. Lienzo 512x768.
import { LAYERS, Layer } from './layers';
import R0 from '../../assets/avatar_run/a_alas.webp';
import R1 from '../../assets/avatar_run/a_bufanda.webp';
import R2 from '../../assets/avatar_run/a_capa.webp';
import R3 from '../../assets/avatar_run/a_collar.webp';
import R4 from '../../assets/avatar_run/a_mochila.webp';
import R5 from '../../assets/avatar_run/g_auris.webp';
import R6 from '../../assets/avatar_run/g_bandana.webp';
import R7 from '../../assets/avatar_run/g_casco.webp';
import R8 from '../../assets/avatar_run/g_corona.webp';
import R9 from '../../assets/avatar_run/g_cuernos.webp';
import R10 from '../../assets/avatar_run/g_fedora.webp';
import R11 from '../../assets/avatar_run/g_gorra.webp';
import R12 from '../../assets/avatar_run/g_lana.webp';
import R13 from '../../assets/avatar_run/g_pase.webp';
import R14 from '../../assets/avatar_run/g_reves.webp';
import R15 from '../../assets/avatar_run/h_afro.webp';
import R16 from '../../assets/avatar_run/h_coleta.webp';
import R17 from '../../assets/avatar_run/h_corto.webp';
import R18 from '../../assets/avatar_run/h_cresta.webp';
import R19 from '../../assets/avatar_run/h_despeinado.webp';
import R20 from '../../assets/avatar_run/h_flequillo.webp';
import R21 from '../../assets/avatar_run/h_melena.webp';
import R22 from '../../assets/avatar_run/h_mono.webp';
import R23 from '../../assets/avatar_run/h_rapado.webp';
import R24 from '../../assets/avatar_run/h_rizos.webp';
import R25 from '../../assets/avatar_run/h_trenzas.webp';
import R26 from '../../assets/avatar_run/h_tupe.webp';
import R27 from '../../assets/avatar_run/l_corazon.webp';
import R28 from '../../assets/avatar_run/l_pixel.webp';
import R29 from '../../assets/avatar_run/l_redondas.webp';
import R30 from '../../assets/avatar_run/l_sol.webp';
import R31 from '../../assets/avatar_run/l_visera.webp';
import R32 from '../../assets/avatar_run/p_cargo.webp';
import R33 from '../../assets/avatar_run/p_chandal.webp';
import R34 from '../../assets/avatar_run/p_corto.webp';
import R35 from '../../assets/avatar_run/p_falda.webp';
import R36 from '../../assets/avatar_run/p_mallas.webp';
import R37 from '../../assets/avatar_run/p_vaqueros.webp';
import R38 from '../../assets/avatar_run/s_altas.webp';
import R39 from '../../assets/avatar_run/s_botas.webp';
import R40 from '../../assets/avatar_run/s_mocasin.webp';
import R41 from '../../assets/avatar_run/s_patines.webp';
import R42 from '../../assets/avatar_run/s_zapatillas.webp';
import R43 from '../../assets/avatar_run/t_americana.webp';
import R44 from '../../assets/avatar_run/t_camisa.webp';
import R45 from '../../assets/avatar_run/t_camiseta.webp';
import R46 from '../../assets/avatar_run/t_chandal.webp';
import R47 from '../../assets/avatar_run/t_chaqueta.webp';
import R48 from '../../assets/avatar_run/t_kimono.webp';
import R49 from '../../assets/avatar_run/t_kitt.webp';
import R50 from '../../assets/avatar_run/t_neon.webp';
import R51 from '../../assets/avatar_run/t_pase.webp';
import R52 from '../../assets/avatar_run/t_piloto.webp';
import R53 from '../../assets/avatar_run/t_rayas.webp';
import R54 from '../../assets/avatar_run/t_sudadera.webp';
import R55 from '../../assets/avatar_run/t_tirantes.webp';
import R56 from '../../assets/avatar_run/x_barba.webp';
import R57 from '../../assets/avatar_run/x_bigote.webp';
import R58 from '../../assets/avatar_run/x_guerra.webp';
import RUN_BASE from '../../assets/avatar_run/base.webp';
import RUN_BASE_SKIN from '../../assets/avatar_run/base_skin.webp';
export { RUN_BASE, RUN_BASE_SKIN };
const RAW: Record<string, [string, number, number, number, number]> = {
  a_alas: [R0, 124, 292, 108, 84],
  a_bufanda: [R1, 18, 250, 306, 122],
  a_capa: [R2, 15, 283, 275, 133],
  a_collar: [R3, 225, 302, 79, 63],
  a_mochila: [R4, 148, 313, 137, 119],
  g_auris: [R5, 198, 57, 116, 265],
  g_bandana: [R6, 77, 113, 297, 94],
  g_casco: [R7, 136, 72, 259, 241],
  g_corona: [R8, 132, 16, 222, 117],
  g_cuernos: [R9, 265, 34, 102, 113],
  g_fedora: [R10, 77, 53, 361, 171],
  g_gorra: [R11, 136, 75, 293, 156],
  g_lana: [R12, 70, 70, 304, 226],
  g_pase: [R13, 135, 61, 318, 174],
  g_reves: [R14, 71, 70, 301, 203],
  h_afro: [R15, 132, 63, 242, 244],
  h_coleta: [R16, 30, 95, 340, 211],
  h_corto: [R17, 128, 43, 258, 255],
  h_cresta: [R18, 122, 19, 258, 264],
  h_despeinado: [R19, 100, 24, 267, 283],
  h_flequillo: [R20, 135, 66, 241, 268],
  h_melena: [R21, 30, 64, 335, 281],
  h_mono: [R22, 107, 70, 260, 236],
  h_rapado: [R23, 136, 72, 216, 229],
  h_rizos: [R24, 135, 68, 240, 235],
  h_trenzas: [R25, 130, 70, 230, 275],
  h_tupe: [R26, 136, 18, 242, 277],
  l_corazon: [R27, 239, 175, 156, 88],
  l_pixel: [R28, 253, 180, 145, 83],
  l_redondas: [R29, 257, 170, 132, 100],
  l_sol: [R30, 203, 185, 181, 77],
  l_visera: [R31, 243, 165, 151, 99],
  p_cargo: [R32, 82, 419, 294, 182],
  p_chandal: [R33, 82, 421, 297, 188],
  p_corto: [R34, 161, 421, 149, 98],
  p_falda: [R35, 159, 418, 152, 100],
  p_mallas: [R36, 137, 353, 215, 201],
  p_vaqueros: [R37, 75, 410, 309, 205],
  s_altas: [R38, 43, 476, 396, 163],
  s_botas: [R39, 43, 504, 394, 135],
  s_mocasin: [R40, 46, 524, 376, 110],
  s_patines: [R41, 42, 506, 388, 135],
  s_zapatillas: [R42, 46, 514, 381, 121],
  t_americana: [R43, 121, 295, 255, 176],
  t_camisa: [R44, 185, 305, 122, 164],
  t_camiseta: [R45, 185, 305, 122, 160],
  t_chandal: [R46, 124, 303, 250, 169],
  t_chaqueta: [R47, 120, 298, 254, 167],
  t_kimono: [R48, 115, 307, 258, 158],
  t_kitt: [R49, 185, 290, 122, 174],
  t_neon: [R50, 122, 294, 252, 170],
  t_pase: [R51, 122, 286, 251, 178],
  t_piloto: [R52, 123, 307, 249, 158],
  t_rayas: [R53, 125, 314, 248, 150],
  t_sudadera: [R54, 122, 289, 254, 176],
  t_tirantes: [R55, 185, 315, 125, 154],
  x_barba: [R56, 270, 225, 116, 82],
  x_bigote: [R57, 353, 249, 32, 28],
  x_guerra: [R58, 283, 244, 64, 43],
};
export const RUN_LAYERS: Record<string, Layer> = {};
for (const k in RAW) { const [src, x, y, w, h] = RAW[k]; const f = LAYERS[k]; RUN_LAYERS[k] = { src, x, y, w, h, t: f ? f.t : null, z: f ? f.z : 5 }; }
