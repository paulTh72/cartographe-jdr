/**
 * grass-tones
 * Couleurs des herbes selon le style de la carte : verts lavés pour l'aquarelle, verts un peu éteints pour les
 * cartes peintes, encre sur parchemin pour le pirate et l'encre, gris pour le noir et blanc.
 */
import { activeMapStyle, paintColor } from '../../core/render-style.js';

/** Les tons d'une herbe : clair (rehaut), moyen, foncé (ombre), trait, ombre au sol, fleurs, eau. */
export interface GrassTones {
  light: string;
  mid: string;
  dark: string;
  ink: string;
  ground: string;
  hatch: string;
  flowers: string[];
  flowerHeart: string;
  cattail: string;
  water: string;
}

/** Herbe de l'aquarelle, telle que validée sur la planche. */
const WASH_TONES: GrassTones = {
  light: '#c8dc98',
  mid: '#86a55c',
  dark: '#5a7a3a',
  ink: '#3f5a2a',
  ground: 'rgba(70,95,40,.22)',
  hatch: 'rgba(50,75,30,.45)',
  flowers: ['#f1d86a', '#ef9a9a', '#faf6ee', '#c7a0e0'],
  flowerHeart: '#e0a030',
  cattail: '#7a5535',
  water: 'rgba(80,130,150,.5)',
};

/** Herbe à l'encre brune du pirate, telle que validée sur la planche. */
const PIRATE_TONES: GrassTones = {
  light: 'rgba(250,240,205,.7)',
  mid: 'rgba(120,85,45,.45)',
  dark: 'rgba(70,45,22,.7)',
  ink: '#3a2414',
  ground: 'rgba(90,60,25,.16)',
  hatch: 'rgba(58,36,20,.55)',
  flowers: ['rgba(250,240,205,.9)'],
  flowerHeart: '#3a2414',
  cattail: '#3a2414',
  water: 'rgba(58,36,20,.45)',
};

/** Herbe à l'encre noire des autres cartes à l'encre. */
const BLACK_INK_TONES: GrassTones = {
  ...PIRATE_TONES,
  mid: 'rgba(60,48,36,.4)',
  dark: 'rgba(36,26,18,.7)',
  ink: '#241a12',
  ground: 'rgba(60,45,30,.14)',
  hatch: 'rgba(36,26,18,.5)',
  flowerHeart: '#241a12',
  cattail: '#241a12',
  water: 'rgba(36,26,18,.4)',
};

/** Les tons de l'herbe dans le style courant. */
export function grassTonesForCurrentStyle(): GrassTones {
  const style = activeMapStyle.current;
  if (style.icon === 'ink') return style.id === 'pirate' ? PIRATE_TONES : BLACK_INK_TONES;
  if (style.icon !== 'paint') return WASH_TONES;
  // cartes peintes : mêmes verts, un peu éteints (le noir et blanc passe ensuite en gris toute la carte)
  return {
    ...WASH_TONES,
    light: paintColor(WASH_TONES.light),
    mid: paintColor(WASH_TONES.mid),
    dark: paintColor(WASH_TONES.dark),
    ink: paintColor(WASH_TONES.ink),
  };
}
