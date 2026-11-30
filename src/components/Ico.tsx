import React from 'react';
import TROPHY from '../assets/art/i_trophy.webp';
import SWORDS from '../assets/art/i_swords.webp';
import TARGET from '../assets/art/i_target.webp';
import TICKET from '../assets/art/i_ticket.webp';
import CHEST from '../assets/art/i_chest.webp';
import BAG from '../assets/art/i_bag.webp';
import PAD from '../assets/art/i_pad.webp';
import COIN from '../assets/art/i_coin.webp';
import GEM from '../assets/art/i_gem.webp';
import { g } from '../lib/gart';
const M = { trophy: TROPHY, swords: SWORDS, target: TARGET, ticket: TICKET, chest: CHEST, bag: BAG, pad: PAD, coin: COIN, gem: GEM, lock: g('ui_candado'), crown: g('ui_corona'), flame: g('ui_racha'), check: g('ui_verificada'), level: g('ui_nivel') };
export type IcoName = keyof typeof M;
// Iconos 3D generados con Magnific
export function Ico({ name, size = 28, className = '' }: { name: IcoName; size?: number; className?: string }) {
  return <img src={M[name]} alt="" width={size} height={size} className={'icon3d ' + className} style={{ width: size, height: size }} draggable={false} />;
}
