// Catálogo de piezas. Cada pieza es también un producto del Bazar.
export type Slot = 'hair' | 'eyes' | 'brows' | 'mouth' | 'extra' | 'top' | 'bottom' | 'shoes' | 'hat' | 'glasses' | 'acc' | 'frame' | 'carBody' | 'carDecal' | 'carWheels' | 'sticker' | 'emote' | 'title';
export type Rarity = 'base' | 'comun' | 'rara' | 'epica' | 'legendaria';
export interface Item { id: string; slot: Slot; name: string; rarity: Rarity; coins?: number; gems?: number; tags?: string; pass?: boolean; text?: string; img?: string }

// Pegatinas de MundiCash (kittgames.github.io/mundicash-juegos)
const MCSG = import.meta.glob('../../assets/stickers/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const MCS: Record<string, string> = {};
for (const k in MCSG) MCS[k.split('/').pop()!.replace('.webp', '')] = MCSG[k];

export const SKIN = ['#FBE0C9', '#F3C9A4', '#E3AC80', '#C98C5E', '#A86E45', '#7E4E2E', '#5C3820', '#3E2416'];
export const HAIR_C = ['#131210', '#3B2416', '#6B3F1F', '#A0612B', '#D9A441', '#F2D27A', '#B3261E', '#E36414', '#9A9A9A', '#F4F1EA', '#2B45D8', '#E05FA4', '#3AB795', '#8E5BD6'];
export const EYE_C = ['#3B2A1A', '#2B6CB0', '#2F855A', '#6B7280', '#805AD5', '#C53030'];
export const CLOTH = ['#E5391B', '#E8B71A', '#2B45D8', '#1F6B45', '#C9A7E8', '#F2A0A0', '#131210', '#F4F1EA', '#6B7280', '#0EA5B7', '#F97316', '#7C3AED', '#A3E635', '#8B5E34'];
export const BG = ['#E8B71A', '#2B45D8', '#1F6B45', '#C9A7E8', '#F2A0A0', '#E5391B', '#0EA5B7', '#131210'];
export const PAINT = ['#E5391B', '#E8B71A', '#2B45D8', '#1F6B45', '#F4F1EA', '#131210', '#C9A7E8', '#0EA5B7', '#F97316', '#E05FA4', '#A3E635', '#9A9A9A'];

export const SKIN_NAMES = ['muy clara', 'clara', 'media clara', 'media', 'morena', 'oscura', 'muy oscura', 'ébano'];
export const HAIR_C_NAMES = ['negro', 'castaño oscuro', 'castaño', 'cobrizo', 'rubio oscuro', 'rubio', 'rojo', 'naranja', 'gris', 'blanco', 'azul', 'rosa', 'verde', 'morado'];
export const CLOTH_NAMES = ['rojo', 'mostaza', 'azul', 'verde', 'lila', 'rosa', 'negro', 'blanco', 'gris', 'turquesa', 'naranja', 'morado', 'lima', 'marrón'];

const I = (slot: Slot, id: string, name: string, rarity: Rarity, price: number | [number, 'g'] | 0, tags = '', extra: Partial<Item> = {}): Item => {
  const it: Item = { id, slot, name, rarity, tags, ...extra };
  if (Array.isArray(price)) it.gems = price[0]; else if (price) it.coins = price;
  return it;
};

export const ITEMS: Item[] = [
  // Pelo
  I('hair', 'h_calvo', 'Sin pelo', 'base', 0, 'calvo rapado cero sin pelo'),
  I('hair', 'h_rapado', 'Rapado', 'base', 0, 'rapado corto militar'),
  I('hair', 'h_corto', 'Corto', 'base', 0, 'corto liso normal clasico'),
  I('hair', 'h_flequillo', 'Flequillo', 'base', 0, 'flequillo liso bob'),
  I('hair', 'h_coleta', 'Coleta', 'base', 0, 'coleta ponytail recogido'),
  I('hair', 'h_melena', 'Melena', 'base', 0, 'largo melena liso suelto'),
  I('hair', 'h_despeinado', 'Despeinado', 'comun', 300, 'despeinado puntas revuelto'),
  I('hair', 'h_rizos', 'Rizos', 'comun', 300, 'rizado rizos ondulado'),
  I('hair', 'h_mono', 'Moño', 'comun', 300, 'moño recogido bun'),
  I('hair', 'h_tupe', 'Tupé', 'rara', 800, 'tupe rockero elvis quiff'),
  I('hair', 'h_afro', 'Afro', 'rara', 800, 'afro rizado grande voluminoso'),
  I('hair', 'h_trenzas', 'Trenzas', 'rara', 800, 'trenzas trenza largo'),
  I('hair', 'h_cresta', 'Cresta', 'epica', [25, 'g'], 'cresta punk mohicano'),
  // Ojos
  I('eyes', 'e_punto', 'Puntos', 'base', 0, 'simple'),
  I('eyes', 'e_grande', 'Grandes', 'base', 0, 'grandes expresivos'),
  I('eyes', 'e_feliz', 'Felices', 'base', 0, 'felices contentos sonrientes'),
  I('eyes', 'e_cansado', 'Cansados', 'comun', 200, 'cansado sueño serio'),
  I('eyes', 'e_guino', 'Guiño', 'comun', 200, 'guiño picaro'),
  I('eyes', 'e_estrella', 'Estrella', 'rara', 700, 'estrella brillo'),
  I('eyes', 'e_anime', 'Anime', 'epica', [20, 'g'], 'anime manga kawaii'),
  // Cejas
  I('brows', 'b_ninguna', 'Sin cejas', 'base', 0),
  I('brows', 'b_normal', 'Normales', 'base', 0),
  I('brows', 'b_alto', 'Sorpresa', 'base', 0, 'sorprendido'),
  I('brows', 'b_enfado', 'Enfadado', 'base', 0, 'enfadado serio duro'),
  I('brows', 'b_grueso', 'Gruesas', 'comun', 150, 'cejas gruesas pobladas'),
  // Boca
  I('mouth', 'm_sonrisa', 'Sonrisa', 'base', 0, 'sonrisa feliz'),
  I('mouth', 'm_neutra', 'Neutra', 'base', 0, 'serio'),
  I('mouth', 'm_abierta', 'Abierta', 'base', 0, 'risa'),
  I('mouth', 'm_dientes', 'Dientes', 'comun', 150, 'sonrisa dientes'),
  I('mouth', 'm_lengua', 'Lengua', 'comun', 150, 'burla lengua'),
  I('mouth', 'm_o', 'Sorpresa', 'comun', 150, 'sorpresa o'),
  // Extras de cara
  I('extra', 'x_ninguno', 'Nada', 'base', 0),
  I('extra', 'x_colorete', 'Colorete', 'base', 0, 'mejillas colorete'),
  I('extra', 'x_pecas', 'Pecas', 'base', 0, 'pecas'),
  I('extra', 'x_barba', 'Barba', 'base', 0, 'barba barbudo'),
  I('extra', 'x_bigote', 'Bigote', 'comun', 200, 'bigote'),
  I('extra', 'x_perilla', 'Barba corta', 'base', 0, 'barba corta perilla sombra'),
  I('extra', 'x_guerra', 'Pintura de guerra', 'rara', 600, 'pintura guerra rayas'),
  // Parte de arriba
  I('top', 't_camiseta', 'Camiseta', 'base', 0, 'camiseta basica'),
  I('top', 't_sudadera', 'Sudadera', 'base', 0, 'sudadera capucha hoodie'),
  I('top', 't_camisa', 'Camisa', 'base', 0, 'camisa formal'),
  I('top', 't_tirantes', 'Tirantes', 'comun', 250, 'tirantes deportivo verano'),
  I('top', 't_rayas', 'Jersey de rayas', 'comun', 300, 'rayas marinero jersey'),
  I('top', 't_chandal', 'Chándal', 'comun', 300, 'chandal deportivo'),
  I('top', 't_chaqueta', 'Chaqueta', 'rara', 700, 'chaqueta cazadora cuero'),
  I('top', 't_americana', 'Americana', 'rara', 900, 'traje americana corbata elegante'),
  I('top', 't_kimono', 'Kimono', 'rara', 900, 'kimono karate japon'),
  I('top', 't_kitt', 'Camiseta KITT', 'epica', [20, 'g'], 'kitt logo'),
  I('top', 't_piloto', 'Mono de piloto', 'epica', [30, 'g'], 'piloto carreras racing'),
  I('top', 't_neon', 'Armadura neón', 'legendaria', [60, 'g'], 'armadura neon futuro robot ciber'),
  // Parte de abajo
  I('bottom', 'p_vaqueros', 'Vaqueros', 'base', 0, 'vaqueros pantalon'),
  I('bottom', 'p_corto', 'Pantalón corto', 'base', 0, 'corto bermudas'),
  I('bottom', 'p_falda', 'Falda', 'base', 0, 'falda'),
  I('bottom', 'p_chandal', 'Chándal', 'comun', 200, 'chandal'),
  I('bottom', 'p_cargo', 'Cargo', 'comun', 250, 'cargo bolsillos'),
  I('bottom', 'p_mallas', 'Mallas', 'comun', 200, 'mallas leggins'),
  // Calzado
  I('shoes', 's_zapatillas', 'Zapatillas', 'base', 0, 'zapatillas deportivas'),
  I('shoes', 's_botas', 'Botas', 'base', 0, 'botas'),
  I('shoes', 's_altas', 'Bambas altas', 'comun', 250, 'altas bota baloncesto'),
  I('shoes', 's_mocasin', 'Mocasines', 'comun', 200, 'mocasines zapatos elegante'),
  I('shoes', 's_patines', 'Patines', 'epica', [25, 'g'], 'patines ruedas'),
  // Sombreros
  I('hat', 'g_ninguno', 'Nada', 'base', 0),
  I('hat', 'g_gorra', 'Gorra', 'base', 0, 'gorra'),
  I('hat', 'g_reves', 'Gorra al revés', 'comun', 250, 'gorra reves'),
  I('hat', 'g_lana', 'Gorro de lana', 'comun', 250, 'gorro lana invierno'),
  I('hat', 'g_bandana', 'Bandana', 'comun', 200, 'bandana cinta'),
  I('hat', 'g_fedora', 'Fedora', 'rara', 700, 'sombrero fedora'),
  I('hat', 'g_auris', 'Auriculares', 'rara', 800, 'auriculares cascos musica gamer'),
  I('hat', 'g_cuernos', 'Cuernos', 'epica', [20, 'g'], 'cuernos diablo demonio'),
  I('hat', 'g_casco', 'Casco de carreras', 'epica', [30, 'g'], 'casco piloto'),
  I('hat', 'g_corona', 'Corona', 'legendaria', [80, 'g'], 'corona rey reina oro'),
  // Gafas
  I('glasses', 'l_ninguna', 'Nada', 'base', 0),
  I('glasses', 'l_redondas', 'Redondas', 'base', 0, 'gafas redondas'),
  I('glasses', 'l_sol', 'De sol', 'comun', 250, 'gafas sol'),
  I('glasses', 'l_corazon', 'Corazón', 'rara', 600, 'gafas corazon'),
  I('glasses', 'l_pixel', 'Pixel 8 bits', 'epica', [25, 'g'], 'gafas pixel deal with it'),
  I('glasses', 'l_visera', 'Visera ciber', 'legendaria', [50, 'g'], 'visera ciber futuro'),
  // Complementos
  I('acc', 'a_ninguno', 'Nada', 'base', 0),
  I('acc', 'a_bufanda', 'Bufanda', 'base', 0, 'bufanda'),
  I('acc', 'a_collar', 'Cadena', 'comun', 300, 'cadena collar rapero'),
  I('acc', 'a_mochila', 'Mochila', 'comun', 300, 'mochila'),
  I('acc', 'a_capa', 'Capa', 'rara', 900, 'capa heroe superheroe'),
  I('acc', 'a_alas', 'Alas', 'legendaria', [70, 'g'], 'alas angel'),
  // Marcos del perfil
  I('frame', 'f_liso', 'Liso', 'base', 0),
  I('frame', 'f_rayas', 'Rayas', 'comun', 200),
  I('frame', 'f_cuadros', 'Cuadros', 'comun', 200),
  I('frame', 'f_estrellas', 'Estrellas', 'rara', 600),
  I('frame', 'f_fuego', 'Fuego', 'epica', [20, 'g']),
  I('frame', 'f_holo', 'Holográfico', 'legendaria', [45, 'g']),
  // Coche
  I('carBody', 'c_deportivo', 'Deportivo', 'base', 0),
  I('carBody', 'c_clasico', 'Clásico', 'comun', 400),
  I('carBody', 'c_buggy', 'Buggy', 'rara', 900),
  I('carBody', 'c_f1', 'Fórmula', 'epica', [35, 'g']),
  I('carDecal', 'd_ninguno', 'Sin vinilo', 'base', 0),
  I('carDecal', 'd_rayas', 'Rayas', 'base', 0),
  I('carDecal', 'd_numero', 'Dorsal', 'comun', 200),
  I('carDecal', 'd_rayo', 'Rayo', 'comun', 300),
  I('carDecal', 'd_cuadros', 'Cuadros', 'rara', 600),
  I('carDecal', 'd_llamas', 'Llamas', 'epica', [20, 'g']),
  I('carWheels', 'w_negras', 'Normales', 'base', 0),
  I('carWheels', 'w_doradas', 'Doradas', 'rara', 700),
  I('carWheels', 'w_neon', 'Neón', 'epica', [20, 'g']),
  // Pegatinas (álbum), emotes (chat) y títulos
  ...['Kitt', 'Racha', 'GG', 'Top 1', 'Bingo!', 'Combo', 'Turbo', 'Pixel', 'Torre', 'Jackpot', 'Parchís', 'Póker'].map((n, i) =>
    I('sticker', 'st_' + i, n, i < 4 ? 'base' : i < 8 ? 'comun' : i < 11 ? 'rara' : 'epica', i < 4 ? 0 : i < 8 ? 150 : i < 11 ? 400 : [15, 'g'] as [number, 'g'])),
  // Pegatinas MundiCash
  I('sticker', 'mcs_gg', 'GG', 'comun', 200 as any, 'mundicash ', { img: MCS['gg'] }),
  I('sticker', 'mcs_revancha', '¡Revancha!', 'comun', 200 as any, 'mundicash ', { img: MCS['revancha'] }),
  I('sticker', 'mcs_bien', 'Bien jugado', 'comun', 200 as any, 'mundicash ', { img: MCS['bien'] }),
  I('sticker', 'mcs_llamas', 'En llamas', 'rara', 600 as any, 'mundicash ', { img: MCS['llamas'] }),
  I('sticker', 'mcs_corona', 'Corona', 'rara', 600 as any, 'mundicash ', { img: MCS['corona'] }),
  I('sticker', 'mcs_ojo', 'Te he visto', 'rara', 600 as any, 'mundicash ', { img: MCS['ojo'] }),
  I('sticker', 'mcs_trofeo', 'Campeón', 'epica', [25, 'g'] as any, 'mundicash ', { img: MCS['trofeo'] }),
  I('sticker', 'mcs_calavera', 'Calavera', 'legendaria', [15, 'g'] as any, 'mundicash ', { img: MCS['calavera'] }),
  I('sticker', 'mcs_flor', 'Cempasúchil', 'legendaria', [15, 'g'] as any, 'mundicash ', { img: MCS['flor'] }),
  I('sticker', 'mcs_catrina', 'La Catrina', 'legendaria', [25, 'g'] as any, 'mundicash ', { img: MCS['catrina'] }),
  I('sticker', 'mcs_atreves', '¿Te atreves?', 'comun', 250 as any, 'mundicash reto', { img: MCS['atreves'] }),
  I('sticker', 'mcs_venapormi', 'Ven a por mí', 'comun', 250 as any, 'mundicash reto', { img: MCS['venapormi'] }),
  I('sticker', 'mcs_superame', 'Supérame si puedes', 'comun', 250 as any, 'mundicash reto', { img: MCS['superame'] }),
  I('sticker', 'mcs_miedo', '¿Miedo o qué?', 'comun', 250 as any, 'mundicash reto', { img: MCS['miedo'] }),
  I('sticker', 'mcs_duelo', 'Duelo al sol', 'comun', 250 as any, 'mundicash reto', { img: MCS['duelo'] }),
  I('sticker', 'mcs_calienta', 'Calienta, que sales', 'comun', 250 as any, 'mundicash reto', { img: MCS['calienta'] }),
  I('sticker', 'mcs_llorar', 'Prepárate para llorar', 'comun', 250 as any, 'mundicash reto', { img: MCS['llorar'] }),
  I('sticker', 'mcs_tomaya', '¡Toma ya!', 'comun', 250 as any, 'mundicash gane', { img: MCS['tomaya'] }),
  I('sticker', 'mcs_leyenda', 'Soy leyenda', 'comun', 250 as any, 'mundicash gane', { img: MCS['leyenda'] }),
  I('sticker', 'mcs_pancomido', 'Pan comido', 'comun', 250 as any, 'mundicash gane', { img: MCS['pancomido'] }),
  I('sticker', 'mcs_baile', 'Baile de la victoria', 'comun', 250 as any, 'mundicash gane', { img: MCS['baile'] }),
  I('sticker', 'mcs_despeinarme', 'Sin despeinarme', 'comun', 250 as any, 'mundicash gane', { img: MCS['despeinarme'] }),
  I('sticker', 'mcs_lloramas', 'Llora más fuerte', 'comun', 250 as any, 'mundicash gane', { img: MCS['lloramas'] }),
  I('sticker', 'mcs_denada', 'De nada', 'comun', 250 as any, 'mundicash gane', { img: MCS['denada'] }),
  I('sticker', 'mcs_suerte', 'Ha sido suerte', 'comun', 250 as any, 'mundicash perdi', { img: MCS['suerte'] }),
  I('sticker', 'mcs_dejadoganar', 'Me he dejado ganar', 'comun', 250 as any, 'mundicash perdi', { img: MCS['dejadoganar'] }),
  I('sticker', 'mcs_movillento', 'El móvil iba lento', 'comun', 250 as any, 'mundicash perdi', { img: MCS['movillento'] }),
  I('sticker', 'mcs_revanchaya', '¡Revancha ya!', 'comun', 250 as any, 'mundicash perdi', { img: MCS['revanchaya'] }),
  I('sticker', 'mcs_tramposo', '¡Tramposo!', 'comun', 250 as any, 'mundicash perdi', { img: MCS['tramposo'] }),
  I('sticker', 'mcs_arraso', 'Mañana te arraso', 'comun', 250 as any, 'mundicash perdi', { img: MCS['arraso'] }),
  I('emote', 'em_hola', 'Hola', 'base', 0, '', { text: '👋' }),
  I('emote', 'em_gg', 'GG', 'base', 0, '', { text: 'GG' }),
  I('emote', 'em_fuego', 'Fuego', 'base', 0, '', { text: '🔥' }),
  I('emote', 'em_risa', 'Risa', 'comun', 100, '', { text: '😂' }),
  I('emote', 'em_reto', 'Reto', 'comun', 100, '', { text: '⚔️' }),
  I('emote', 'em_corona', 'Corona', 'rara', 400, '', { text: '👑' }),
  I('emote', 'em_cohete', 'Cohete', 'epica', [10, 'g'], '', { text: '🚀' }),
  I('title', 'ti_novato', 'Novato', 'base', 0),
  I('title', 'ti_retador', 'Retador', 'comun', 300),
  I('title', 'ti_piloto', 'Piloto', 'rara', 600),
  I('title', 'ti_leyenda', 'Leyenda', 'legendaria', [60, 'g']),
  // Exclusivos del pase de temporada
  I('top', 't_pase', 'Chaqueta Temporada 1', 'epica', 0, 'temporada', { pass: true }),
  I('hat', 'g_pase', 'Gorra Temporada 1', 'rara', 0, 'temporada', { pass: true }),
  I('carDecal', 'd_pase', 'Vinilo Temporada 1', 'epica', 0, 'temporada', { pass: true }),
  I('frame', 'f_pase', 'Marco Temporada 1', 'epica', 0, 'temporada', { pass: true }),
  I('title', 'ti_temporada', 'Pionero T1', 'epica', 0, 'temporada', { pass: true }),
];

export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i])) as Record<string, Item>;
export const bySlot = (s: Slot) => ITEMS.filter((i) => i.slot === s);
export const BASE_ITEMS = ITEMS.filter((i) => i.rarity === 'base').map((i) => i.id);
export const RARITY_LABEL: Record<Rarity, string> = { base: 'Básico', comun: 'Común', rara: 'Rara', epica: 'Épica', legendaria: 'Legendaria' };
export const RARITY_COLOR: Record<Rarity, string> = { base: '#A89F8C', comun: '#E8B71A', rara: '#2B45D8', epica: '#C9A7E8', legendaria: '#E5391B' };
export const SLOT_LABEL: Record<Slot, string> = { hair: 'Pelo', eyes: 'Ojos', brows: 'Cejas', mouth: 'Boca', extra: 'Cara', top: 'Arriba', bottom: 'Abajo', shoes: 'Calzado', hat: 'Cabeza', glasses: 'Gafas', acc: 'Complemento', frame: 'Marco', carBody: 'Carrocería', carDecal: 'Vinilo', carWheels: 'Ruedas', sticker: 'Pegatina', emote: 'Emote', title: 'Título' };
