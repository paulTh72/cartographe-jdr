/**
 * settlement-palette
 * Les tirages de couleurs et de petits écarts des lieux habités : une famille de toits par lieu,
 * la couleur des flèches et des tours, et les bannières.
 * Tout passe par le hasard de l'icône, pour qu'un lieu se dessine toujours pareil.
 */
import { lightenOrDarken } from '../../core/utils/color.util.js';
import { iconRandom, W_BANNERS, W_SLATE } from '../watercolor.js';

/** Les familles de toits : un lieu n'en prend qu'une, pour que ses maisons s'accordent. */
const ROOF_FAMILIES = {
  redTiles: ['#b6553d', '#c3684b', '#a64a36', '#c97b57'],
  slate: ['#6e839a', '#7d8fa4', '#5f7389', '#8b9db0'],
  thatch: ['#c08a43', '#b07a39', '#c99a52', '#a06f35'],
  brownBrick: ['#9c624a', '#aa6d52', '#8c5741', '#b67a5d'],
};
/** Seuils du tirage de la famille : tuiles rouges les plus fréquentes, puis ardoise, chaume, brique. */
const RED_TILES_BELOW = 0.45;
const SLATE_BELOW = 0.64;
const THATCH_BELOW = 0.78;
/** Ardoises des clochers et des tours, quand elles ne reprennent pas la couleur des maisons. */
const SPIRE_SLATES = [W_SLATE, '#5f7389', '#6f8499'];
/** Assombrissement d'un toit de maison repris sur une flèche. */
const SPIRE_DARKENING = -0.06;

/** Tire un élément d'une liste avec le hasard de l'icône. */
export function pickRandomly<T>(choices: T[]): T {
  return choices[(iconRandom() * choices.length) | 0];
}

/** Tire un écart entre -amplitude et +amplitude. */
export function randomOffset(amplitude: number): number {
  return (iconRandom() - 0.5) * 2 * amplitude;
}

/** Tire la famille de toits du lieu. */
export function pickRoofFamily(): string[] {
  const roll = iconRandom();
  if (roll < RED_TILES_BELOW) return ROOF_FAMILIES.redTiles;
  if (roll < SLATE_BELOW) return ROOF_FAMILIES.slate;
  if (roll < THATCH_BELOW) return ROOF_FAMILIES.thatch;
  return ROOF_FAMILIES.brownBrick;
}

/**
 * Tire la couleur des flèches et des tours d'une ville : une ardoise (avec la chance donnée),
 * sinon la première couleur des maisons, un peu assombrie.
 */
export function pickTownSpireRoof(roofs: string[], slateChance: number, darkening = SPIRE_DARKENING): string {
  return iconRandom() < slateChance ? pickRandomly(SPIRE_SLATES) : lightenOrDarken(roofs[0], darkening);
}

/** Comme pour une ville, mais la couleur reprise est une maison prise au hasard (château, tour). */
export function pickKeepRoof(roofs: string[], slateChance: number): string {
  return iconRandom() < slateChance
    ? pickRandomly(SPIRE_SLATES)
    : lightenOrDarken(pickRandomly(roofs), SPIRE_DARKENING);
}

/** Tire la couleur des bannières du lieu. */
export function pickBannerColor(): string {
  return pickRandomly(W_BANNERS);
}
