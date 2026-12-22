/**
 * heraldry-colors
 * Couleurs naturelles des blasons et des bannières (la plume les traduit dans la palette du style de la carte), et
 * teinture du royaume : adoucie à l'encre au lieu de disparaître dans les bruns.
 */
import { cssColor, mixColors, rgbOf } from '../../ships/ship-tones.js';
import { SettlementPen } from '../../settlements/tools/settlement-pen.js';

export const INK = '#2a201e';
export const GOLD = '#dca93c';
export const BONE = '#f3ead2';
export const RED = '#b3402f';
export const IRON = '#8d8b88';
export const WOOD = '#9c6b42';
export const DARK_WOOD = '#8a6240';
export const LEATHER = '#6f4a30';
export const CORD = '#cdb079';
export const LEAF = '#6f9150';
export const STEEL = '#d9d5c8';
export const ICE = '#8fcbd6';
export const TEAL = '#3f8f8c';
export const BLUE = '#3d6c9c';
export const HIDE = '#dcbf8a';
export const PALE_CLOTH = '#ece2c8';
export const WINDOW_BARS = '#b9a98c';

/** Une couleur qui commence par ce signe est la teinture du royaume. */
const DYE_MARK = '~';
/** Part de la teinture gardée à l'encre : assez pour reconnaître le royaume, sans couleur vive. */
const INK_DYE_SHARE = 0.42;
const PIRATE_DYE_SHARE = 0.5;
/** Encre brune du style pirate, qui supporte une teinture un peu plus forte. */
const PIRATE_INK = '#352416';
/** Vers quoi une couleur est éclaircie ou foncée. */
const LIGHT_END = [255, 246, 224];
const DARK_END = [34, 20, 28];

/** Marque la couleur d'un royaume comme teinture. */
export const realmDye = (hexColor: string): string => DYE_MARK + hexColor;

/** Couleur éclaircie (`amount` positif) ou foncée (négatif) ; une teinture reste une teinture. */
export function toned(color: string, amount: number): string {
  const isDye = color.startsWith(DYE_MARK),
    channels = mixColors(rgbOf(isDye ? color.slice(1) : color), amount > 0 ? LIGHT_END : DARK_END, Math.abs(amount)),
    digits = channels.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('');
  return (isDye ? DYE_MARK : '') + '#' + digits;
}

/** Plume des lieux habités, qui sait aussi teindre une toile aux couleurs d'un royaume. */
export class DyePen extends SettlementPen {
  /** Éclaircit toutes les couleurs, sauf le noir des yeux et des creux (0 : aucune). */
  paleness = 0;

  override color(color: string): string {
    const paled = this.paleness && color !== INK ? toned(color, this.paleness) : color;
    if (!paled.startsWith(DYE_MARK)) return super.color(paled);
    const dye = paled.slice(1);
    if (this.style.mode !== 'ink') return super.color(dye);
    const share = this.style.ink === PIRATE_INK ? PIRATE_DYE_SHARE : INK_DYE_SHARE;
    return cssColor(mixColors(rgbOf(super.color(dye)), rgbOf(dye), share));
  }
}
