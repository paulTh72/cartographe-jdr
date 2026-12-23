/**
 * party-looks
 * Ce que chaque style de carte met dans le pion du groupe : étoffes, coiffes des trois aventuriers, emblème et matières.
 */
import type { PostOrnament } from '../border-posts/pieces/post-ornaments.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { Headgear } from './pieces/headgear.js';

/** Les choix d'un style. */
export interface PartyLook {
  /** Couleur du groupe : cape, bannière, liseré du socle. */
  cloth: string;
  secondCloth: string;
  thirdCloth: string;
  base: string;
  horse: string;
  mane: string;
  pawn: string;
  warriorHeadgear: Headgear;
  mageHeadgear: Headgear;
  scoutHeadgear: Headgear;
  hasRoundShield: boolean;
  ornament: PostOrnament;
  hasSkullEmblem: boolean;
}

const {
  red,
  darkRed,
  slate,
  blue,
  teal,
  gold,
  green,
  brown,
  wood,
  darkWood,
  stone,
  darkStone,
  hutWall,
  blackFlag,
  white,
} = SETTLEMENT_COLORS;

const WATERCOLOR: PartyLook = {
  cloth: red,
  secondCloth: blue,
  thirdCloth: green,
  base: stone,
  horse: '#a9774c',
  mane: darkWood,
  pawn: red,
  warriorHeadgear: 'plumedHelmet',
  mageHeadgear: 'pointedHat',
  scoutHeadgear: 'hood',
  hasRoundShield: false,
  ornament: 'ball',
  hasSkullEmblem: false,
};

const LOOKS: Record<string, PartyLook> = {
  aquarelle: WATERCOLOR,
  brigandine: {
    ...WATERCOLOR,
    cloth: darkRed,
    secondCloth: white,
    thirdCloth: slate,
    horse: white,
    mane: slate,
    pawn: darkStone,
    warriorHeadgear: 'greatHelm',
    mageHeadgear: 'hood',
    scoutHeadgear: 'kettleHat',
    ornament: 'spike',
  },
  dnd_encre: {
    ...WATERCOLOR,
    cloth: brown,
    secondCloth: hutWall,
    thirdCloth: white,
    base: wood,
    horse: white,
    mane: brown,
    pawn: hutWall,
    warriorHeadgear: 'hornedHelmet',
    hasRoundShield: true,
    ornament: 'dragon',
  },
  dnd_atlas: {
    ...WATERCOLOR,
    cloth: blue,
    secondCloth: gold,
    thirdCloth: teal,
    horse: white,
    mane: hutWall,
    pawn: blue,
    warriorHeadgear: 'spikedHelmet',
    mageHeadgear: 'turban',
    hasRoundShield: true,
    ornament: 'lantern',
  },
  pirate: {
    ...WATERCOLOR,
    cloth: darkRed,
    secondCloth: blackFlag,
    thirdCloth: hutWall,
    base: wood,
    horse: hutWall,
    pawn: brown,
    warriorHeadgear: 'tricorne',
    mageHeadgear: 'kettleHat',
    scoutHeadgear: 'bandana',
    hasRoundShield: true,
    ornament: 'skull',
    hasSkullEmblem: true,
  },
};

/** Les choix du style `styleId` ; un style inconnu prend ceux de l'aquarelle. */
export const partyLookOf = (styleId: string): PartyLook => LOOKS[styleId] ?? WATERCOLOR;
