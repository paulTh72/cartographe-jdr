/**
 * wall-palette
 * Couleurs des murailles, des tours et des portes, dans le ton du style de la carte
 * (gris lavés de l'aquarelle, encre brune du pirate…).
 */
import { activeMapStyle, celColor, inkColor, paintColor } from '../../core/render-style.js';

/** Les tons d'une muraille : pierre (claire, moyenne, sombre), bois, ombre, contour et rehaut. */
export interface WallPalette {
  stone: string;
  stoneDark: string;
  walkway: string;
  merlon: string;
  highlight: string;
  joint: string;
  shadow: string;
  outline: string;
  wood: string;
  woodLight: string;
  woodDark: string;
  paving: string;
}

/** Vrai pour les styles dessinés à l'encre sur parchemin (pirate, encre). */
export function isInkStyle() {
  return activeMapStyle.current.icon === 'ink';
}

/** Une couleur ramenée au ton du style de la carte. */
function inMapStyle(color: string) {
  switch (activeMapStyle.current.icon) {
    case 'ink':
      return inkColor(color);
    case 'paint':
      return paintColor(color);
    case 'cel':
      return celColor(color);
    default:
      return color;
  }
}

/** Les couleurs de la muraille dans le style de la carte en cours. */
export function wallPalette(): WallPalette {
  const ink = isInkStyle();
  // À l'encre, les gris deviendraient un parchemin presque blanc : on part de pierres plus sombres.
  return {
    stone: inMapStyle(ink ? '#6a6355' : '#9d9484'),
    stoneDark: inMapStyle(ink ? '#4f493f' : '#7c7466'),
    walkway: inMapStyle(ink ? '#8f8775' : '#c6bdab'),
    merlon: inMapStyle(ink ? '#7d7564' : '#b4ab99'),
    highlight: ink ? '#f6eedb' : '#eee8da',
    joint: ink ? 'rgba(70,48,28,.5)' : 'rgba(55,48,40,.45)',
    shadow: ink ? 'rgba(70,45,20,.22)' : 'rgba(30,24,16,.28)',
    outline: ink ? '#3a2a1a' : '#3a332b',
    wood: inMapStyle('#8a6845'),
    woodLight: inMapStyle('#b98f60'),
    woodDark: inMapStyle('#5a4028'),
    paving: inMapStyle('#b9ae99'),
  };
}
