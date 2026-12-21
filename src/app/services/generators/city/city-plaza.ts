/**
 * city-plaza
 * Génération d'une ville : l'aménagement d'une grande place (celle du marché, ou une autre grande place).
 *
 * Chaque place est tirée au hasard : une pièce au milieu (fontaine, statue, puits, arbre, ou rien),
 * des étals de marché, et quelques éléments en plus (puits, caisses, arbre, statue), posés à des endroits
 * libres de la place, d'autant plus nombreux que la place est vaste. Deux places n'ont donc presque jamais
 * le même aménagement.
 */
import { TAU } from '../../../core/constants.js';
import type { CityGen } from './city-context.js';

/** Pièce du milieu de la place, et sa chance d'être choisie (si le type de lieu le permet). */
const CENTERPIECES: [string, number][] = [
  ['fontaine', 0.35],
  ['statue', 0.2],
  ['puits', 0.2],
  ['arbre', 0.15],
  ['', 0.1],
];
/** Éléments en plus qu'on peut poser sur une place. */
const EXTRA_ITEMS = ['puits', 'caisses', 'arbre', 'statue'];
/** Surface de place pour un étal et pour un élément en plus (unités de dessin au carré) : plus petite, plus chargée. */
const AREA_PER_STALL = 3000;
const AREA_PER_EXTRA_ITEM = 4500;
/** Nombre maximal d'étals et d'éléments en plus, même sur une place immense : il faut pouvoir y marcher. */
const MAX_MARKET_STALLS = 9;
const MAX_EXTRA_ITEMS = 7;
/** Le nombre tiré vaut au moins cette part du nombre qui tient sur la place : une place immense n'est jamais vide. */
const MIN_FILL_SHARE = 0.4;
/** Chance qu'une grande place ait un marché (sinon c'est une place vide de marchands, comme une Grand-Place). */
const MARKET_CHANCE = 0.75;
/** Emprise de chaque élément sur la place, pour ne pas les superposer. */
const FOOTPRINTS: Record<string, number> = { fontaine: 14, statue: 7, puits: 7, arbre: 9, caisses: 9, marche: 20 };
/** Essais pour trouver une place libre pour un élément. */
const SPOT_ATTEMPTS = 20;

/** Une grande place à aménager : centre et demi-largeur, demi-hauteur. */
export interface PlazaArea {
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
}

/** Aménage une place au hasard, avec ou sans marché. Renvoie le nombre d'étals tirés. */
export function furnishPlaza(c: CityGen, area: PlazaArea, canHaveMarket = true): number {
  const placed: number[][] = [];
  const centerpiece = pickCenterpiece(c);
  if (centerpiece) placeOnPlaza(c, area, placed, centerpiece, true);
  const surface = 4 * area.halfWidth * area.halfHeight,
    hasMarket = canHaveMarket && c.profile.hasMarket && c.rand() < MARKET_CHANCE,
    stallCount = hasMarket ? drawItemCount(c, surface / AREA_PER_STALL, MAX_MARKET_STALLS) : 0;
  for (let i = 0; i < stallCount; i++) placeOnPlaza(c, area, placed, 'marche', false);
  const extras = EXTRA_ITEMS.filter((type) => type !== centerpiece && (type !== 'statue' || c.profile.hasStatue));
  const extraCount = drawItemCount(c, surface / AREA_PER_EXTRA_ITEM, MAX_EXTRA_ITEMS);
  for (let i = 0; i < extraCount; i++)
    placeOnPlaza(c, area, placed, extras[Math.floor(c.rand() * extras.length)], false);
  return stallCount;
}

/** Tire un nombre d'éléments, entre une part de ce qui tient sur la place et tout ce qui y tient. */
function drawItemCount(c: CityGen, fittingCount: number, maxCount: number): number {
  const most = Math.min(maxCount, Math.max(1, fittingCount));
  return Math.round(most * (MIN_FILL_SHARE + c.rand() * (1 - MIN_FILL_SHARE)));
}

/** La pièce du milieu, tirée selon les chances de CENTERPIECES, parmi celles que le type de lieu permet. */
function pickCenterpiece(c: CityGen): string {
  const { profile } = c;
  const allowed = CENTERPIECES.filter(
    ([type]) => (type !== 'fontaine' || profile.hasFountain) && (type !== 'statue' || profile.hasStatue),
  );
  let draw = c.rand() * allowed.reduce((total, [, chance]) => total + chance, 0);
  for (const [type, chance] of allowed) {
    draw -= chance;
    if (draw <= 0) return type;
  }
  return '';
}

/** Pose un élément sur la place : au milieu, ou à un endroit libre tiré au hasard. */
function placeOnPlaza(c: CityGen, area: PlazaArea, placed: number[][], type: string, atCenter: boolean) {
  const { addItem, rand } = c,
    footprint = FOOTPRINTS[type];
  for (let attempt = 0; attempt < SPOT_ATTEMPTS; attempt++) {
    const spread = atCenter ? 0.25 : 1,
      x = area.x + (rand() * 2 - 1) * Math.max(0, area.halfWidth - footprint) * spread,
      y = area.y + (rand() * 2 - 1) * Math.max(0, area.halfHeight - footprint) * spread;
    if (placed.some(([px, py, pr]) => Math.hypot(x - px, y - py) < pr + footprint)) continue;
    const rotation =
        type === 'marche' ? (rand() - 0.5) * 0.6 : type === 'arbre' || type === 'caisses' ? rand() * TAU : 0,
      scale = type === 'fontaine' ? 1.3 : 1;
    addItem(type, x, y, rotation, scale, footprint);
    placed.push([x, y, footprint]);
    return;
  }
}
