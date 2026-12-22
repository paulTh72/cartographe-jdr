/**
 * land-monster-tones
 * Couleurs des monstres terrestres selon le style de la carte : chaque bête a les siennes sur l'aquarelle et
 * l'atlas, l'encre brune sur parchemin du pirate, l'encre noire des autres encres, les gris de la brigandine.
 */
import type { MapStyle } from '../../models/style.model.js';
import { recolorBeast } from './beast-recoloring.js';

/** Couleurs des parties du corps. */
interface BodyTones {
  base: string;
  /** Membres du fond, un peu plus sombres. */
  baseBehind: string;
  belly: string;
  horn: string;
  claw: string;
  tooth: string;
  tongue: string;
  eye: string;
  wing: string;
  wingBehind: string;
  /** Crinière et flammes du dragon chinois. */
  mane: string;
  /** Plumage clair de la tête et du poitrail du griffon. */
  plumage: string;
  /** Sable soulevé par le ver. */
  sand: string;
  /** Pagne, manche et massue, cheveux et poils sombres, lame et clous. */
  cloth: string;
  wood: string;
  hair: string;
  metal: string;
}

/** Encre et lavis, communs à toutes les bêtes d'un style. */
interface InkTones {
  ink: string;
  /** Traits posés sur le corps : l'encre, ou une couleur claire quand le corps est noir. */
  line: string;
  hatch: string;
  /** Lavis d'ombre et de lumière : rouge, vert, bleu. */
  shade: number[];
  glow: number[];
  mouth: string;
  groundShadow: string;
  /** Lueur autour des yeux, ou brume. */
  halo: string;
  grass: string;
  stone: string;
}

/** Toutes les couleurs d'une bête dans un style de carte. */
export type BeastTones = BodyTones & InkTones;
/** Nom d'une couleur du corps. */
export type BeastToneName = keyof BodyTones;
/** Les monstres terrestres ; ces noms sont ceux des couleurs, pas les clés enregistrées dans les cartes. */
export type BeastName =
  | 'dragon'
  | 'heraldicDragon'
  | 'chineseDragon'
  | 'griffin'
  | 'hydra'
  | 'giantWolf'
  | 'sandWorm'
  | 'giantSpider'
  | 'troll'
  | 'minotaur';

/** Parchemin et encre brune du pirate, sans autre couleur : l'ombre se fait au lavis et aux hachures. */
const PARCHMENT_BODY: BodyTones = {
  base: '#eadbb2',
  baseBehind: '#e1cea2',
  belly: '#f5ebcb',
  horn: '#f3e6c2',
  claw: '#f3e6c2',
  tooth: '#fbf4dc',
  tongue: '#b08a5c',
  eye: '#fbf0cc',
  wing: '#dfca99',
  wingBehind: '#d7c18f',
  mane: '#d2b57c',
  plumage: '#f3e8c8',
  sand: '#dcc58f',
  cloth: '#d2b57c',
  wood: '#d6bb84',
  hair: '#b7965f',
  metal: '#efe4c4',
};

/** Gris de la brigandine. */
const GREY_BODY: BodyTones = {
  base: '#dcdcd8',
  baseBehind: '#cbcbc7',
  belly: '#efefec',
  horn: '#ebebe8',
  claw: '#ebebe8',
  tooth: '#f8f8f6',
  tongue: '#8e8e8a',
  eye: '#f4f4f2',
  wing: '#c6c6c2',
  wingBehind: '#b8b8b4',
  mane: '#b0b0ac',
  plumage: '#eeeeeb',
  sand: '#c4c4c0',
  cloth: '#b4b4b0',
  wood: '#bcbcb8',
  hair: '#8c8c88',
  metal: '#ececea',
};

const PIRATE_INK: InkTones = {
  ink: '#352416',
  line: '#352416',
  hatch: 'rgba(74,50,28,.85)',
  shade: [96, 62, 30],
  glow: [255, 247, 220],
  mouth: '#2c1a10',
  groundShadow: 'rgba(96,66,32,.5)',
  halo: 'rgba(255,250,232,.4)',
  grass: '#6b4d2a',
  stone: '#d9c594',
};

const BLACK_INK: InkTones = {
  ink: '#241a12',
  line: '#241a12',
  hatch: 'rgba(36,26,18,.8)',
  shade: [70, 56, 42],
  glow: [255, 250, 232],
  mouth: '#1c140e',
  groundShadow: 'rgba(60,45,30,.42)',
  halo: 'rgba(255,250,232,.4)',
  grass: '#4a3c2c',
  stone: '#dccdaa',
};

const GREY_INK: InkTones = {
  ink: '#262626',
  line: '#262626',
  hatch: 'rgba(38,38,38,.75)',
  shade: [50, 50, 50],
  glow: [255, 255, 255],
  mouth: '#1c1c1c',
  groundShadow: 'rgba(30,30,30,.42)',
  halo: 'rgba(255,250,232,.4)',
  grass: '#4a4a48',
  stone: '#c8c8c4',
};

const COLOR_INK: InkTones = {
  ink: '#33291f',
  line: '#33291f',
  hatch: 'rgba(56,42,34,.72)',
  shade: [62, 34, 44],
  glow: [255, 250, 228],
  mouth: '#431d1c',
  groundShadow: 'rgba(66,84,48,.55)',
  halo: 'rgba(255,250,232,.4)',
  grass: '#5e7d3a',
  stone: '#c3bfae',
};

/** Couleurs propres à chaque bête ; les parties qu'elle n'a pas gardent celles du parchemin. */
const BODY_COLORS: Record<BeastName, Partial<BodyTones>> = {
  dragon: {
    base: '#b4513c',
    baseBehind: '#a24838',
    belly: '#e8c583',
    horn: '#e9d9b0',
    claw: '#eadcb8',
    tongue: '#d98a6a',
    eye: '#f7d352',
    wing: '#d08a55',
    wingBehind: '#be7950',
  },
  heraldicDragon: {
    base: '#7d9a4e',
    baseBehind: '#708c49',
    belly: '#ecd08c',
    horn: '#e9d9b0',
    claw: '#eadcb8',
    tongue: '#c8443a',
    eye: '#f7d352',
    wing: '#c4553c',
    wingBehind: '#b14d38',
  },
  chineseDragon: {
    base: '#3f8f86',
    baseBehind: '#38817a',
    belly: '#f0d490',
    horn: '#e2c078',
    claw: '#f0e4c2',
    tongue: '#c8443a',
    eye: '#fbe07a',
    mane: '#d9643a',
  },
  griffin: {
    base: '#c99a5b',
    baseBehind: '#b98c52',
    belly: '#f1e3c0',
    horn: '#e6b04a',
    claw: '#4b3d30',
    tongue: '#c0605a',
    eye: '#f7c844',
    wing: '#a9713f',
    wingBehind: '#996638',
    plumage: '#f0e6cf',
  },
  hydra: {
    base: '#6f9468',
    baseBehind: '#638662',
    belly: '#dfd79a',
    horn: '#e4d9b0',
    claw: '#ece0ba',
    tongue: '#c65f58',
    eye: '#f6d04a',
  },
  giantWolf: {
    base: '#a09a94',
    baseBehind: '#918c87',
    belly: '#e4ddd0',
    horn: '#d9cba6',
    claw: '#4e453d',
    tongue: '#c0605a',
    eye: '#f2c14a',
  },
  sandWorm: {
    base: '#c8895f',
    baseBehind: '#b87c56',
    belly: '#edc49a',
    horn: '#efe0bb',
    claw: '#e9d9b0',
    tongue: '#b5483f',
    eye: '#f6d04a',
    sand: '#dcc188',
  },
  giantSpider: {
    base: '#6d5a5e',
    baseBehind: '#605056',
    belly: '#c08a4c',
    horn: '#cbb58d',
    claw: '#3a2c2a',
    tongue: '#c0605a',
    eye: '#e2553d',
  },
  troll: {
    base: '#8f9f78',
    baseBehind: '#81916e',
    belly: '#b9c199',
    horn: '#e6dab4',
    claw: '#5b5240',
    tongue: '#b5605a',
    eye: '#f4cb4a',
    cloth: '#a06a42',
    wood: '#9a7248',
    hair: '#4e4234',
  },
  minotaur: {
    base: '#9b6b48',
    baseBehind: '#8d6041',
    belly: '#c79a70',
    horn: '#eadcb6',
    claw: '#4a3c30',
    tongue: '#b5605a',
    eye: '#f05a34',
    cloth: '#a8473a',
    wood: '#8a6440',
    hair: '#5a3b28',
    metal: '#b9bdc0',
  },
};

/** Les couleurs d'origine d'une bête pour un style de carte. */
function originalTonesFor(beast: BeastName, style: MapStyle): BeastTones {
  if (style.mono) return { ...GREY_BODY, ...GREY_INK };
  if (style.icon === 'ink') return { ...PARCHMENT_BODY, ...(style.id === 'pirate' ? PIRATE_INK : BLACK_INK) };
  return { ...PARCHMENT_BODY, ...BODY_COLORS[beast], ...COLOR_INK };
}

/** Les couleurs d'une bête pour un style de carte, accordées à `bodyColor` (« #rrggbb ») si elle est choisie. */
export function beastTonesFor(beast: BeastName, style: MapStyle, bodyColor?: string): BeastTones {
  const tones = originalTonesFor(beast, style);
  return bodyColor ? recolorBeast(tones, bodyColor, style) : tones;
}
