/**
 * harbor-palette
 * Couleurs du port : bois des pontons et des coques, toile des voiles, cordages, ombre sur l'eau.
 * Le bois garde sa couleur dans tous les styles, comme les autres bâtiments du plan ; seuls l'aquarelle
 * et le style peint la ramènent à leur ton, et les traits passent à l'encre brune sur les cartes à l'encre.
 */
import { activeMapStyle, celColor, paintColor } from '../../core/render-style.js';

/** Les tons d'un dessin du port. */
export interface HarborPalette {
  hull: string;
  hullDark: string;
  deck: string;
  deckLight: string;
  plank: string;
  sail: string;
  sailShade: string;
  rope: string;
  pile: string;
  wood: string;
  woodDark: string;
  outline: string;
  shadow: string;
  highlight: string;
  foam: string;
  flag: string;
}

/** Une couleur de bois ou de toile dans le ton du style (sauf à l'encre : le bois reste brun). */
function inMapStyle(color: string) {
  switch (activeMapStyle.current.icon) {
    case 'paint':
      return paintColor(color);
    case 'cel':
      return celColor(color);
    default:
      return color;
  }
}

/** Les couleurs du port dans le style de la carte en cours. */
export function harborPalette(): HarborPalette {
  const ink = activeMapStyle.current.icon === 'ink';
  return {
    hull: inMapStyle(ink ? '#5a3d24' : '#6e4b30'),
    hullDark: inMapStyle(ink ? '#3e2a18' : '#4a321f'),
    deck: inMapStyle('#b48d5e'),
    deckLight: inMapStyle('#cfab7a'),
    plank: 'rgba(70,45,22,.5)',
    sail: ink ? '#f3e8cc' : '#efe6cf',
    sailShade: ink ? '#d9c9a2' : '#d8ccb0',
    rope: ink ? 'rgba(60,40,20,.7)' : 'rgba(50,35,20,.55)',
    pile: inMapStyle('#4b3522'),
    wood: inMapStyle('#a9825a'),
    woodDark: inMapStyle('#6d4f33'),
    outline: ink ? '#3a2a1a' : '#2f261d',
    shadow: ink ? 'rgba(60,40,20,.25)' : 'rgba(15,30,40,.28)',
    highlight: '#f4ecd8',
    foam: 'rgba(240,248,250,.55)',
    flag: inMapStyle('#9a3a33'),
  };
}
