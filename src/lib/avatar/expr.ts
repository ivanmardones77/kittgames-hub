// Expresiones de cara (frontal): rasgos sin teñir + piel que se tiñe con el tono del ADN.
import E0 from '../../assets/avatar_expr/e_feliz.webp';
import S0 from '../../assets/avatar_expr/e_feliz_s.webp';
import E1 from '../../assets/avatar_expr/e_punto.webp';
import S1 from '../../assets/avatar_expr/e_punto_s.webp';
import E2 from '../../assets/avatar_expr/e_cansado.webp';
import S2 from '../../assets/avatar_expr/e_cansado_s.webp';
import E3 from '../../assets/avatar_expr/e_guino.webp';
import S3 from '../../assets/avatar_expr/e_guino_s.webp';
import E4 from '../../assets/avatar_expr/e_estrella.webp';
import S4 from '../../assets/avatar_expr/e_estrella_s.webp';
import E5 from '../../assets/avatar_expr/e_anime.webp';
import S5 from '../../assets/avatar_expr/e_anime_s.webp';
import E6 from '../../assets/avatar_expr/b_ninguna.webp';
import S6 from '../../assets/avatar_expr/b_ninguna_s.webp';
import E7 from '../../assets/avatar_expr/b_alto.webp';
import S7 from '../../assets/avatar_expr/b_alto_s.webp';
import E8 from '../../assets/avatar_expr/b_enfado.webp';
import S8 from '../../assets/avatar_expr/b_enfado_s.webp';
import E9 from '../../assets/avatar_expr/b_grueso.webp';
import S9 from '../../assets/avatar_expr/b_grueso_s.webp';
import E10 from '../../assets/avatar_expr/m_neutra.webp';
import S10 from '../../assets/avatar_expr/m_neutra_s.webp';
import E11 from '../../assets/avatar_expr/m_abierta.webp';
import S11 from '../../assets/avatar_expr/m_abierta_s.webp';
import E12 from '../../assets/avatar_expr/m_dientes.webp';
import S12 from '../../assets/avatar_expr/m_dientes_s.webp';
import E13 from '../../assets/avatar_expr/m_lengua.webp';
import S13 from '../../assets/avatar_expr/m_lengua_s.webp';
import E14 from '../../assets/avatar_expr/m_o.webp';
import S14 from '../../assets/avatar_expr/m_o_s.webp';
export interface ExprLayer { src: string; skin: string; x: number; y: number; w: number; h: number }
export const EXPR: Record<string, ExprLayer> = {
  e_feliz: { src: E0, skin: S0, x: 142, y: 172, w: 224, h: 91 },
  e_punto: { src: E1, skin: S1, x: 142, y: 173, w: 224, h: 91 },
  e_cansado: { src: E2, skin: S2, x: 142, y: 173, w: 224, h: 91 },
  e_guino: { src: E3, skin: S3, x: 142, y: 172, w: 88, h: 91 },
  e_estrella: { src: E4, skin: S4, x: 162, y: 180, w: 187, h: 83 },
  e_anime: { src: E5, skin: S5, x: 137, y: 163, w: 236, h: 65 },
  b_ninguna: { src: E6, skin: S6, x: 145, y: 136, w: 220, h: 39 },
  b_alto: { src: E7, skin: S7, x: 142, y: 126, w: 225, h: 49 },
  b_enfado: { src: E8, skin: S8, x: 145, y: 134, w: 220, h: 52 },
  b_grueso: { src: E9, skin: S9, x: 126, y: 128, w: 254, h: 70 },
  m_neutra: { src: E10, skin: S10, x: 223, y: 264, w: 64, h: 27 },
  m_abierta: { src: E11, skin: S11, x: 205, y: 259, w: 101, h: 52 },
  m_dientes: { src: E12, skin: S12, x: 210, y: 261, w: 91, h: 44 },
  m_lengua: { src: E13, skin: S13, x: 216, y: 264, w: 79, h: 39 },
  m_o: { src: E14, skin: S14, x: 223, y: 263, w: 64, h: 41 },
};
