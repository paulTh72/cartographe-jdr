/**
 * castle-looks
 * Couleurs des châteaux d'un plan de ville pour chaque style de carte. L'encre, les ombres et le bois sont ceux des
 * maisons (`city-houses/house-looks.ts`) : ce fichier n'ajoute que la pierre, le sol, l'eau et les toits des châteaux.
 */
import type { RoofLook } from '../city-houses/house-looks.js';
import type { RoofPart } from '../city-houses/house-parts.js';

/** Toits d'un château : corps nobles, dépendances, tours d'une autre couleur, et bâtiments de ferme. */
export type CastleRoof = 'noble' | 'common' | 'accent' | 'thatch';

export interface CastleLook {
  wall: string;
  rock: string;
  earth: string;
  grass: string;
  water: string;
  flag: string;
  dome: string;
  /** Pignons propres au style, comme sur ses maisons. */
  gableStyle?: RoofPart['gableStyle'];
  roofs: Record<CastleRoof, RoofLook>;
}

const WATERCOLOR: CastleLook = {
  wall: '#cfc7b6',
  rock: '#b3aa98',
  earth: '#d3c39d',
  grass: '#a9bd80',
  water: '#8db7c4',
  flag: '#b8483a',
  dome: '#d0a65c',
  roofs: {
    noble: { texture: 'tiles', tones: ['#7f94a6', '#71879a', '#8fa2b1'] },
    common: { texture: 'tiles', tones: ['#c4694b', '#cf8560', '#b95b45'] },
    accent: { texture: 'tiles', tones: ['#d2ab66', '#c79d57', '#dcb877'] },
    thatch: { texture: 'thatch', tones: ['#d8ba78', '#cdaa66', '#e0c78c'] },
  },
};

const BRIGANDINE: CastleLook = {
  wall: '#dededa',
  rock: '#a2a29e',
  earth: '#c6c6c1',
  grass: '#b0b0ab',
  water: '#8f908f',
  flag: '#4a4a4a',
  dome: '#a9a9a5',
  gableStyle: 'stepped',
  roofs: {
    noble: { texture: 'tiles', tones: ['#7c7c79', '#6f6f6c', '#8a8a87'] },
    common: { texture: 'stoneSlabs', tones: ['#b4b4b0', '#a6a6a3', '#c0c0bc'] },
    accent: { texture: 'tiles', tones: ['#a4a4a0', '#989894', '#b0b0ac'] },
    thatch: { texture: 'thatch', tones: ['#d2d2cd', '#c6c6c1', '#dcdcd8'] },
  },
};

const BLACK_INK: CastleLook = {
  wall: '#ddd3bb',
  rock: '#c9b994',
  earth: '#dcc89c',
  grass: '#cfc393',
  water: '#adb3a0',
  flag: '#a4523a',
  dome: '#cba568',
  gableStyle: 'crossedBeams',
  roofs: {
    noble: { texture: 'shingles', tones: ['#b99b6e', '#ac8e62', '#c6aa7c'] },
    common: { texture: 'thatch', tones: ['#dcc591', '#d2b67c', '#e3cf9f'] },
    accent: { texture: 'tiles', tones: ['#c08e68', '#b5825c', '#ca9c78'] },
    thatch: { texture: 'thatch', tones: ['#dcc591', '#d2b67c', '#e3cf9f'] },
  },
};

const PAINTED: CastleLook = {
  wall: '#d9cdbd',
  rock: '#a58e80',
  earth: '#d9ab6c',
  grass: '#9fae4c',
  water: '#4f9bb5',
  flag: '#d8403a',
  dome: '#e2a83c',
  roofs: {
    noble: { texture: 'paintedTiles', tones: ['#4468b4', '#3b5ba6', '#5679c2'] },
    common: { texture: 'paintedTiles', tones: ['#d2603c', '#c44b42', '#dd7a48'] },
    accent: { texture: 'paintedTiles', tones: ['#e0a13a', '#d69232', '#e9b352'] },
    thatch: { texture: 'thatch', tones: ['#e2b850', '#d6a840', '#ecc868'] },
  },
};

const PIRATE: CastleLook = {
  wall: '#d6c298',
  rock: '#bda577',
  earth: '#d9c08a',
  grass: '#bdb06c',
  water: '#aaad8c',
  flag: '#3b2a1e',
  dome: '#c98f4c',
  roofs: {
    noble: { texture: 'tiles', tones: ['#b56c42', '#a65f38', '#c27c50'] },
    common: { texture: 'planks', tones: ['#b3834f', '#a27042', '#c0935c'] },
    accent: { texture: 'tiles', tones: ['#cda05c', '#c1934f', '#d8af70'] },
    thatch: { texture: 'palms', tones: ['#c9ab63', '#bf9f56', '#d2b670'] },
  },
};

/** Couleurs de chaque style, par identifiant de style. */
export const CASTLE_LOOKS: Record<string, CastleLook> = {
  aquarelle: WATERCOLOR,
  brigandine: BRIGANDINE,
  dnd_encre: BLACK_INK,
  dnd_atlas: PAINTED,
  pirate: PIRATE,
};
