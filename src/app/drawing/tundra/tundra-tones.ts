/**
 * tundra-tones
 * Couleurs du décor de la toundra selon le style de la carte : vert-gris et paille pour l'aquarelle, les mêmes un
 * peu éteints pour les cartes peintes, encre brune sur parchemin pour le pirate, encre noire pour les autres encres.
 */
import { activeMapStyle, paintColor } from '../../core/render-style.js';
import type { BladeTones } from '../grass/grass-brush.js';

/** Les tons d'un motif de toundra : brins, pierres, lichens, linaigrette, saule nain et neige. */
export interface TundraTones extends BladeTones {
  hatch: string;
  rockLight: string;
  rockMid: string;
  rockDark: string;
  rockInk: string;
  lichens: string[];
  cotton: string;
  cottonShade: string;
  leaves: string[];
  leafDark: string;
  wood: string;
  snow: string;
  snowShade: string;
  snowDeep: string;
  snowInk: string;
}

/** Toundra de l'aquarelle, telle que validée sur la planche. */
const WASH_TONES: TundraTones = {
  light: '#e2dcae',
  mid: '#a3a67a',
  dark: '#6e7454',
  ink: '#474c36',
  ground: 'rgba(70,80,55,.22)',
  hatch: 'rgba(55,60,45,.5)',
  rockLight: '#e4e2d8',
  rockMid: '#b2afa2',
  rockDark: '#7f7d72',
  rockInk: '#4a4840',
  lichens: ['#d2b452', '#d58c4c', '#b8c27c'],
  cotton: '#fdfcf6',
  cottonShade: '#cdd1cc',
  leaves: ['#9a8a3e', '#b4683a', '#7d8446'],
  leafDark: '#5f5a30',
  wood: '#5a4632',
  snow: '#fbfcfd',
  snowShade: '#cfdbe4',
  snowDeep: '#9fb2c2',
  snowInk: '#55687a',
};

/** Toundra à l'encre brune du pirate, telle que validée sur la planche. */
const PIRATE_TONES: TundraTones = {
  light: 'rgba(250,240,205,.75)',
  mid: 'rgba(120,85,45,.42)',
  dark: 'rgba(70,45,22,.7)',
  ink: '#3a2414',
  ground: 'rgba(90,60,25,.16)',
  hatch: 'rgba(58,36,20,.6)',
  rockLight: 'rgba(250,240,205,.8)',
  rockMid: 'rgba(160,120,70,.30)',
  rockDark: 'rgba(90,60,30,.45)',
  rockInk: '#3a2414',
  lichens: ['rgba(58,36,20,.55)'],
  cotton: 'rgba(252,244,214,.95)',
  cottonShade: 'rgba(150,110,60,.35)',
  leaves: ['rgba(120,85,45,.55)', 'rgba(90,60,30,.65)'],
  leafDark: 'rgba(58,36,20,.8)',
  wood: '#3a2414',
  snow: 'rgba(253,249,234,.95)',
  snowShade: 'rgba(200,175,130,.55)',
  snowDeep: 'rgba(120,85,45,.45)',
  snowInk: '#3a2414',
};

/** Toundra à l'encre noire des autres cartes à l'encre. */
const BLACK_INK_TONES: TundraTones = {
  ...PIRATE_TONES,
  mid: 'rgba(60,48,36,.4)',
  dark: 'rgba(36,26,18,.7)',
  ink: '#241a12',
  ground: 'rgba(60,45,30,.14)',
  hatch: 'rgba(36,26,18,.55)',
  rockMid: 'rgba(120,105,85,.25)',
  rockDark: 'rgba(60,48,36,.4)',
  rockInk: '#241a12',
  lichens: ['rgba(36,26,18,.5)'],
  cottonShade: 'rgba(90,75,60,.3)',
  leaves: ['rgba(60,48,36,.5)', 'rgba(36,26,18,.6)'],
  leafDark: 'rgba(36,26,18,.8)',
  wood: '#241a12',
  snow: 'rgba(253,251,244,.95)',
  snowShade: 'rgba(170,160,145,.5)',
  snowDeep: 'rgba(60,48,36,.4)',
  snowInk: '#241a12',
};

/** Les tons de l'aquarelle passés au filtre des cartes peintes (les couleurs pleines seulement). */
function paintedTones(): TundraTones {
  const painted = { ...WASH_TONES };
  for (const key of Object.keys(painted) as (keyof TundraTones)[]) {
    const tone = painted[key];
    if (Array.isArray(tone)) (painted[key] as string[]) = tone.map(paintColor);
    else if (tone.startsWith('#')) (painted[key] as string) = paintColor(tone);
  }
  return painted;
}

/** Les tons de la toundra dans le style courant. */
export function tundraTonesForCurrentStyle(): TundraTones {
  const style = activeMapStyle.current;
  if (style.icon === 'ink') return style.id === 'pirate' ? PIRATE_TONES : BLACK_INK_TONES;
  if (style.icon !== 'paint') return WASH_TONES;
  return paintedTones();
}
