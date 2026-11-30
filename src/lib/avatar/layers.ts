// Kit de piezas generado con Magnific (estilo 3D cartoon). Lienzo 512x768, todas las piezas alineadas al cuerpo base.
import L0 from '../../assets/avatar/a_alas.webp';
import L1 from '../../assets/avatar/a_bufanda.webp';
import L2 from '../../assets/avatar/a_capa.webp';
import L3 from '../../assets/avatar/a_collar.webp';
import L4 from '../../assets/avatar/a_mochila.webp';
import L5 from '../../assets/avatar/g_auris.webp';
import L6 from '../../assets/avatar/g_bandana.webp';
import L7 from '../../assets/avatar/g_casco.webp';
import L8 from '../../assets/avatar/g_corona.webp';
import L9 from '../../assets/avatar/g_cuernos.webp';
import L10 from '../../assets/avatar/g_fedora.webp';
import L11 from '../../assets/avatar/g_gorra.webp';
import L12 from '../../assets/avatar/g_lana.webp';
import L13 from '../../assets/avatar/g_pase.webp';
import L14 from '../../assets/avatar/g_reves.webp';
import L15 from '../../assets/avatar/h_afro.webp';
import L16 from '../../assets/avatar/h_coleta.webp';
import L17 from '../../assets/avatar/h_corto.webp';
import L18 from '../../assets/avatar/h_cresta.webp';
import L19 from '../../assets/avatar/h_despeinado.webp';
import L20 from '../../assets/avatar/h_flequillo.webp';
import L21 from '../../assets/avatar/h_melena.webp';
import L22 from '../../assets/avatar/h_mono.webp';
import L23 from '../../assets/avatar/h_rapado.webp';
import L24 from '../../assets/avatar/h_rizos.webp';
import L25 from '../../assets/avatar/h_trenzas.webp';
import L26 from '../../assets/avatar/h_tupe.webp';
import L27 from '../../assets/avatar/l_corazon.webp';
import L28 from '../../assets/avatar/l_pixel.webp';
import L29 from '../../assets/avatar/l_redondas.webp';
import L30 from '../../assets/avatar/l_sol.webp';
import L31 from '../../assets/avatar/l_visera.webp';
import L32 from '../../assets/avatar/p_cargo.webp';
import L33 from '../../assets/avatar/p_chandal.webp';
import L34 from '../../assets/avatar/p_corto.webp';
import L35 from '../../assets/avatar/p_falda.webp';
import L36 from '../../assets/avatar/p_mallas.webp';
import L37 from '../../assets/avatar/p_vaqueros.webp';
import L38 from '../../assets/avatar/s_altas.webp';
import L39 from '../../assets/avatar/s_botas.webp';
import L40 from '../../assets/avatar/s_mocasin.webp';
import L41 from '../../assets/avatar/s_patines.webp';
import L42 from '../../assets/avatar/s_zapatillas.webp';
import L43 from '../../assets/avatar/t_americana.webp';
import L44 from '../../assets/avatar/t_camisa.webp';
import L45 from '../../assets/avatar/t_camiseta.webp';
import L46 from '../../assets/avatar/t_chandal.webp';
import L47 from '../../assets/avatar/t_chaqueta.webp';
import L48 from '../../assets/avatar/t_kimono.webp';
import L49 from '../../assets/avatar/t_kitt.webp';
import L50 from '../../assets/avatar/t_neon.webp';
import L51 from '../../assets/avatar/t_pase.webp';
import L52 from '../../assets/avatar/t_piloto.webp';
import L53 from '../../assets/avatar/t_rayas.webp';
import L54 from '../../assets/avatar/t_sudadera.webp';
import L55 from '../../assets/avatar/t_tirantes.webp';
import L56 from '../../assets/avatar/x_barba.webp';
import L57 from '../../assets/avatar/x_bigote.webp';
import L58 from '../../assets/avatar/x_guerra.webp';
import BASE from '../../assets/avatar/base.webp';
import BASE_SKIN from '../../assets/avatar/base_skin.webp';

export type Tint = 'hair' | 'top' | 'top2' | 'bottom' | 'shoes' | 'hat' | null;
export interface Layer { src: string; x: number; y: number; w: number; h: number; t: Tint; z: number }
export const W = 512, H = 768;
export const SKIN_REF = [236, 176, 148];
export { BASE, BASE_SKIN };
export const LAYERS: Record<string, Layer> = {
  a_alas: { src: L0, x: 1, y: 171, w: 509, h: 274, t: null, z: 0 },
  a_bufanda: { src: L1, x: 180, y: 319, w: 155, h: 103, t: 'top2', z: 6 },
  a_capa: { src: L2, x: 33, y: 324, w: 442, h: 237, t: 'top2', z: 0 },
  a_collar: { src: L3, x: 201, y: 326, w: 105, h: 96, t: null, z: 6 },
  a_mochila: { src: L4, x: 152, y: 317, w: 205, h: 198, t: 'top2', z: 6 },
  g_auris: { src: L5, x: 64, y: 6, w: 382, h: 270, t: 'hat', z: 9 },
  g_bandana: { src: L6, x: 101, y: 122, w: 324, h: 60, t: 'hat', z: 9 },
  g_casco: { src: L7, x: 89, y: 1, w: 331, h: 306, t: 'hat', z: 9 },
  g_corona: { src: L8, x: 103, y: 19, w: 302, h: 124, t: null, z: 9 },
  g_cuernos: { src: L9, x: 111, y: 33, w: 290, h: 99, t: null, z: 9 },
  g_fedora: { src: L10, x: 66, y: 16, w: 378, h: 202, t: 'hat', z: 9 },
  g_gorra: { src: L11, x: 107, y: 19, w: 293, h: 184, t: 'hat', z: 9 },
  g_lana: { src: L12, x: 93, y: 1, w: 323, h: 213, t: 'hat', z: 9 },
  g_pase: { src: L13, x: 107, y: 20, w: 294, h: 185, t: null, z: 9 },
  g_reves: { src: L14, x: 107, y: 20, w: 294, h: 183, t: 'hat', z: 9 },
  h_afro: { src: L15, x: 79, y: 7, w: 353, h: 334, t: 'hair', z: 7 },
  h_coleta: { src: L16, x: 109, y: 12, w: 295, h: 201, t: 'hair', z: 7 },
  h_corto: { src: L17, x: 107, y: 19, w: 295, h: 190, t: 'hair', z: 7 },
  h_cresta: { src: L18, x: 118, y: 20, w: 215, h: 147, t: 'hair', z: 7 },
  h_despeinado: { src: L19, x: 9, y: 1, w: 448, h: 240, t: 'hair', z: 7 },
  h_flequillo: { src: L20, x: 96, y: 16, w: 322, h: 343, t: 'hair', z: 7 },
  h_melena: { src: L21, x: 99, y: 22, w: 310, h: 454, t: 'hair', z: 7 },
  h_mono: { src: L22, x: 109, y: 1, w: 289, h: 211, t: 'hair', z: 7 },
  h_rapado: { src: L23, x: 106, y: 19, w: 297, h: 188, t: 'hair', z: 7 },
  h_rizos: { src: L24, x: 77, y: 1, w: 346, h: 218, t: 'hair', z: 7 },
  h_trenzas: { src: L25, x: 95, y: 10, w: 321, h: 466, t: 'hair', z: 7 },
  h_tupe: { src: L26, x: 108, y: 18, w: 291, h: 205, t: 'hair', z: 7 },
  l_corazon: { src: L27, x: 114, y: 166, w: 282, h: 64, t: null, z: 8 },
  l_pixel: { src: L28, x: 109, y: 179, w: 289, h: 51, t: null, z: 8 },
  l_redondas: { src: L29, x: 107, y: 158, w: 291, h: 72, t: null, z: 8 },
  l_sol: { src: L30, x: 111, y: 176, w: 285, h: 54, t: null, z: 8 },
  l_visera: { src: L31, x: 107, y: 176, w: 294, h: 54, t: null, z: 8 },
  p_cargo: { src: L32, x: 155, y: 433, w: 202, h: 288, t: 'bottom', z: 3 },
  p_chandal: { src: L33, x: 176, y: 487, w: 155, h: 220, t: 'bottom', z: 3 },
  p_corto: { src: L34, x: 172, y: 486, w: 160, h: 130, t: 'bottom', z: 3 },
  p_falda: { src: L35, x: 159, y: 486, w: 187, h: 108, t: 'bottom', z: 3 },
  p_mallas: { src: L36, x: 178, y: 554, w: 152, h: 143, t: 'bottom', z: 3 },
  p_vaqueros: { src: L37, x: 172, y: 464, w: 163, h: 196, t: 'bottom', z: 3 },
  s_altas: { src: L38, x: 155, y: 628, w: 196, h: 131, t: 'shoes', z: 4 },
  s_botas: { src: L39, x: 152, y: 644, w: 196, h: 114, t: 'shoes', z: 4 },
  s_mocasin: { src: L40, x: 163, y: 693, w: 175, h: 62, t: null, z: 4 },
  s_patines: { src: L41, x: 154, y: 632, w: 196, h: 122, t: 'shoes', z: 4 },
  s_zapatillas: { src: L42, x: 148, y: 644, w: 206, h: 112, t: 'shoes', z: 4 },
  t_americana: { src: L43, x: 94, y: 325, w: 318, h: 159, t: 'top', z: 5 },
  t_camisa: { src: L44, x: 152, y: 330, w: 203, h: 153, t: 'top', z: 5 },
  t_camiseta: { src: L45, x: 143, y: 334, w: 220, h: 149, t: 'top', z: 5 },
  t_chandal: { src: L46, x: 92, y: 325, w: 324, h: 158, t: 'top', z: 5 },
  t_chaqueta: { src: L47, x: 90, y: 324, w: 325, h: 159, t: 'top', z: 5 },
  t_kimono: { src: L48, x: 67, y: 323, w: 378, h: 161, t: 'top', z: 5 },
  t_kitt: { src: L49, x: 141, y: 310, w: 222, h: 174, t: null, z: 5 },
  t_neon: { src: L50, x: 92, y: 311, w: 322, h: 173, t: null, z: 5 },
  t_pase: { src: L51, x: 93, y: 312, w: 319, h: 172, t: null, z: 5 },
  t_piloto: { src: L52, x: 95, y: 325, w: 315, h: 159, t: 'top', z: 5 },
  t_rayas: { src: L53, x: 97, y: 333, w: 313, h: 150, t: 'top', z: 5 },
  t_sudadera: { src: L54, x: 92, y: 321, w: 321, h: 162, t: 'top', z: 5 },
  t_tirantes: { src: L55, x: 183, y: 335, w: 140, h: 149, t: 'top', z: 5 },
  x_barba: { src: L56, x: 127, y: 249, w: 252, h: 81, t: 'hair', z: 2 },
  x_bigote: { src: L57, x: 211, y: 252, w: 90, h: 35, t: 'hair', z: 2 },
  x_guerra: { src: L58, x: 136, y: 253, w: 237, h: 54, t: null, z: 2 },
};
