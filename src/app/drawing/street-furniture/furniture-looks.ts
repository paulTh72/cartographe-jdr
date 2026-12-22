/**
 * furniture-looks
 * Couleurs des puits, fontaines, statues et étals dans chaque style de carte. L'encre, les ombres, le bois et la
 * pierre sont ceux des maisons (city-houses/house-looks) ; l'or et l'eau, ceux des temples (sacred-buildings/sacred-pen).
 */
import type { Covering } from '../sacred-buildings/sacred-parts.js';
import type { GableLook } from '../trade-houses/trade-house-looks.js';

export interface FurnitureLook {
  /** Bronze patiné des statues et des gueules de fontaine (du bois sculpté en pirate). */
  bronze: string;
  /** Toile claire entre les rayures, et les trois couleurs des étals. */
  canvas: string;
  cloths: [string, string, string];
  fruits: string[];
  fish: string;
  bread: string;
  cheese: string;
  /** Terre cuite, grès et émail des pots. */
  pots: [string, string, string];
  rope: string;
  waterLily: string;
  /** Petit toit du puits à auvent. */
  wellRoof: Covering;
  gables: GableLook;
}

const WATERCOLOR: FurnitureLook = {
  bronze: '#8fa898',
  canvas: '#f0e4ca',
  cloths: ['#b8574a', '#6d9070', '#6886a6'],
  fruits: ['#c4553f', '#86a052', '#e0a546', '#84567a', '#d9824a'],
  fish: '#a9b7b8',
  bread: '#d39a55',
  cheese: '#e2bd6c',
  pots: ['#c98a5a', '#cfc6b4', '#6886a6'],
  rope: '#d2ba8a',
  waterLily: '#ecb5b3',
  wellRoof: { texture: 'tiles', color: '#c4694b' },
  gables: { start: 'halfHip', end: 'halfHip' },
};

const BRIGANDINE: FurnitureLook = {
  bronze: '#c4c4c0',
  canvas: '#e4e4e0',
  cloths: ['#6e6e6b', '#a3a39f', '#878783'],
  fruits: ['#777773', '#a9a9a5', '#d0d0cb', '#5f5f5c', '#92928e'],
  fish: '#c9c9c5',
  bread: '#c4c4c0',
  cheese: '#d6d6d1',
  pots: ['#b4b4b0', '#c4c4c0', '#a3a39f'],
  rope: '#d2d2ce',
  waterLily: '#eeeeea',
  wellRoof: { texture: 'slates', color: '#8c8c89' },
  gables: { gableStyle: 'stepped' },
};

const BLACK_INK: FurnitureLook = {
  bronze: '#cbbb98',
  canvas: '#f3e8ca',
  cloths: ['#a98d63', '#8d7a5c', '#c29a6c'],
  fruits: ['#b98d5c', '#a9a171', '#d8b878', '#8f6f50', '#c9a068'],
  fish: '#bdb398',
  bread: '#d39a55',
  cheese: '#e2bd6c',
  pots: ['#d3ab7a', '#ddd3bb', '#c29a6c'],
  rope: '#d2ba8a',
  waterLily: '#f2e1be',
  wellRoof: { texture: 'thatch', color: '#dcc591' },
  gables: { gableStyle: 'crossedBeams' },
};

const PAINTED: FurnitureLook = {
  bronze: '#62a893',
  canvas: '#f6e6c0',
  cloths: ['#c44b42', '#3f8f95', '#4d6fa6'],
  fruits: ['#d0473a', '#6fa53e', '#f0ae34', '#8a4a86', '#e87a34'],
  fish: '#a9b7b8',
  bread: '#d39a55',
  cheese: '#f0bc48',
  pots: ['#d9793c', '#cbbfb0', '#4d6fa6'],
  rope: '#d2ba8a',
  waterLily: '#ecb5b3',
  wellRoof: { texture: 'paintedTiles', color: '#4d6fa6' },
  gables: { start: 'halfHip', end: 'halfHip' },
};

const PIRATE: FurnitureLook = {
  bronze: '#bd9a68',
  canvas: '#ecdcae',
  cloths: ['#a5653a', '#8d7446', '#c08a4c'],
  fruits: ['#ae6438', '#96904e', '#cf9f4c', '#7c5136', '#bf7f42'],
  fish: '#b9a67c',
  bread: '#c98f4e',
  cheese: '#e2bd6c',
  pots: ['#c08a55', '#cdb98c', '#c08a4c'],
  rope: '#d2ba8a',
  waterLily: '#f2e1be',
  wellRoof: { texture: 'planks', color: '#b3834f' },
  gables: {},
};

/** Réglages de chaque style, par identifiant de style. */
export const FURNITURE_LOOKS: Record<string, FurnitureLook> = {
  aquarelle: WATERCOLOR,
  brigandine: BRIGANDINE,
  dnd_encre: BLACK_INK,
  dnd_atlas: PAINTED,
  pirate: PIRATE,
};
