/**
 * house-looks
 * Réglages de dessin des maisons d'un plan de ville pour chaque style de carte : encre, ombres, couleurs, et la façon
 * de dessiner chaque matière de toit.
 */
import type { HouseRoof } from '../../models/house-roof.model.js';
import type { Rgb } from '../ships/ship-tones.js';

/** Façon de dessiner un toit : lauzes, tuiles au lavis ou à la plume, tuiles peintes, chaume, palmes, bardeaux, planches, ardoises. */
export type RoofTexture =
  | 'stoneSlabs'
  | 'tiles'
  | 'paintedTiles'
  | 'thatch'
  | 'palms'
  | 'shingles'
  | 'planks'
  | 'slates';

/** Un toit : son dessin, et trois tons voisins pour que deux maisons se distinguent. */
export interface RoofLook {
  texture: RoofTexture;
  tones: string[];
}

/** Réglages d'un style de carte. */
export interface HouseLook {
  ink: Rgb;
  /** Épaisseur du contour et des traits de détail, en unités du plan. */
  outlineWidth: number;
  detailWidth: number;
  /** Ombre des pans : couleur et opacité ; opacité de la lumière sur les pans éclairés. */
  shade: Rgb;
  shadeAlpha: number;
  lightAlpha: number;
  /** Ombre portée au sol. */
  groundShadow: Rgb;
  groundShadowAlpha: number;
  /** Part des hachures dessinées dans les pans à l'ombre (0 : aucune). */
  hatchDensity: number;
  /** Auréoles de lavis sur les toits. */
  hasWashBlooms?: boolean;
  /** Style tout en gris : ni mousse ni tuiles rosées. */
  isGrey?: boolean;
  wood: string;
  stone: string;
  leaf: string;
  roofs: Partial<Record<HouseRoof, RoofLook>>;
}

const WATERCOLOR: HouseLook = {
  ink: [62, 42, 34],
  outlineWidth: 0.56,
  detailWidth: 0.2,
  shade: [72, 44, 72],
  shadeAlpha: 0.27,
  lightAlpha: 0.2,
  groundShadow: [60, 58, 70],
  groundShadowAlpha: 0.3,
  hatchDensity: 0,
  hasWashBlooms: true,
  wood: '#a27a55',
  stone: '#cfc6b4',
  leaf: '#7f9f5c',
  roofs: {
    pierre: { texture: 'stoneSlabs', tones: ['#a7a9a4', '#9a9c9b', '#b4b0a4'] },
    tuile: { texture: 'tiles', tones: ['#c4694b', '#cf8560', '#b95b45'] },
    foin: { texture: 'thatch', tones: ['#d8ba78', '#cdaa66', '#e0c78c'] },
  },
};

const BRIGANDINE: HouseLook = {
  ink: [28, 28, 28],
  outlineWidth: 0.88,
  detailWidth: 0.22,
  shade: [25, 25, 25],
  shadeAlpha: 0.27,
  lightAlpha: 0.16,
  groundShadow: [25, 25, 25],
  groundShadowAlpha: 0.3,
  hatchDensity: 0.9,
  isGrey: true,
  wood: '#9a9a96',
  stone: '#dcdcd8',
  leaf: '#8a8a86',
  roofs: {
    pierre: { texture: 'stoneSlabs', tones: ['#b4b4b0', '#a6a6a3', '#c0c0bc'] },
    tuile: { texture: 'tiles', tones: ['#868683', '#787875', '#929290'] },
    foin: { texture: 'thatch', tones: ['#d2d2cd', '#c6c6c1', '#dcdcd8'] },
  },
};

const BLACK_INK: HouseLook = {
  ink: [30, 22, 16],
  outlineWidth: 0.85,
  detailWidth: 0.24,
  shade: [70, 54, 38],
  shadeAlpha: 0.2,
  lightAlpha: 0.16,
  groundShadow: [60, 46, 32],
  groundShadowAlpha: 0.3,
  hatchDensity: 0.8,
  wood: '#b59a72',
  stone: '#ddd3bb',
  leaf: '#a9ab7c',
  roofs: {
    pierre: { texture: 'stoneSlabs', tones: ['#bdb6a8', '#b0a898', '#c9c2b2'] },
    tuile: { texture: 'tiles', tones: ['#c08e68', '#b5825c', '#ca9c78'] },
    foin: { texture: 'thatch', tones: ['#dcc591', '#d2b67c', '#e3cf9f'] },
    bois: { texture: 'shingles', tones: ['#c0a67c', '#b59a70', '#cbb184'] },
  },
};

const PAINTED: HouseLook = {
  ink: [44, 24, 30],
  outlineWidth: 0.55,
  detailWidth: 0.2,
  shade: [44, 16, 60],
  shadeAlpha: 0.33,
  lightAlpha: 0.3,
  groundShadow: [40, 22, 48],
  groundShadowAlpha: 0.36,
  hatchDensity: 0,
  wood: '#9b633a',
  stone: '#cbbfb0',
  leaf: '#6f9a45',
  roofs: {
    pierre: { texture: 'stoneSlabs', tones: ['#8e96ac', '#8088a0', '#9ca2b4'] },
    tuile: { texture: 'paintedTiles', tones: ['#d2603c', '#c44b42', '#dd7a48'] },
    foin: { texture: 'thatch', tones: ['#e2b850', '#d6a840', '#ecc868'] },
  },
};

const PIRATE: HouseLook = {
  ink: [53, 36, 22],
  outlineWidth: 0.72,
  detailWidth: 0.21,
  shade: [96, 62, 30],
  shadeAlpha: 0.33,
  lightAlpha: 0.18,
  groundShadow: [80, 52, 24],
  groundShadowAlpha: 0.33,
  hatchDensity: 0.35,
  wood: '#b08a58',
  stone: '#cdb98c',
  leaf: '#a3a05e',
  roofs: {
    pierre: { texture: 'stoneSlabs', tones: ['#b9ab8c', '#ab9c7c', '#c6b999'] },
    tuile: { texture: 'tiles', tones: ['#b56c42', '#a65f38', '#c27c50'] },
    foin: { texture: 'palms', tones: ['#c9ab63', '#bf9f56', '#d2b670'] },
    bois: { texture: 'planks', tones: ['#b3834f', '#a27042', '#c0935c'] },
  },
};

/** Réglages de chaque style, par identifiant de style. */
export const HOUSE_LOOKS: Record<string, HouseLook> = {
  aquarelle: WATERCOLOR,
  brigandine: BRIGANDINE,
  dnd_encre: BLACK_INK,
  dnd_atlas: PAINTED,
  pirate: PIRATE,
};
