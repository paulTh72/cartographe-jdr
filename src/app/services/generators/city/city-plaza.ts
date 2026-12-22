/**
 * city-plaza
 * Génération d'une ville : l'aménagement d'une place, dans cet ordre :
 * 1. la pièce du milieu (fontaine, obélisque, kiosque, tilleul, halle…), choisie parmi celles qui tiennent sur la
 *    place et que la ville n'a pas encore ;
 * 2. les stands du marché, un par un, en rangées (city-market-stalls) ;
 * 3. des éléments en plus : tonneaux et charrettes autour d'un marché, arbres et jardins sur une place calme.
 * Une grande place reçoit donc de grands éléments, et deux places n'ont presque jamais le même aménagement.
 */
import { TAU } from '../../../core/constants.js';
import type { CityGen } from './city-context.js';
import { placeMarketStalls } from './city-market-stalls.js';
import {
  CENTERPIECES,
  MARKET_CENTERPIECES,
  MARKET_EXTRAS,
  pickPlazaItem,
  type PlazaItem,
  QUIET_EXTRAS,
} from './city-plaza-items.js';
import { isSpotFree, type PlazaArea } from './city-plaza-spots.js';

/** Un élément tient sur une place si son rayon ne dépasse pas cette part de la plus petite demi-largeur. */
const CENTERPIECE_MAX_SHARE = 0.62;
const EXTRA_MAX_SHARE = 0.36;
/** Surface de place pour un stand et pour un élément en plus (unités de dessin au carré) : plus petite, plus chargée. */
const AREA_PER_STALL = 1500;
const AREA_PER_EXTRA_ITEM = 4500;
/** Nombre maximal de stands et d'éléments en plus, même sur une place immense : il faut pouvoir y marcher. */
const MAX_MARKET_STALLS = 24;
const MAX_EXTRA_ITEMS = 8;
/** Un marché a au moins ce nombre de stands, s'ils tiennent. */
const MIN_MARKET_STALLS = 2;
/** Le nombre tiré vaut au moins cette part du nombre qui tient sur la place : une place immense n'est jamais vide. */
const MIN_FILL_SHARE = 0.4;
/** Chance qu'une grande place ait un marché (sinon c'est une place vide de marchands, comme une Grand-Place). */
const MARKET_CHANCE = 0.75;
/** La halle suffit à faire un marché, même sans stand autour. */
const MARKET_HALL = 'halle';
/** Essais pour trouver un endroit libre pour un élément en plus. */
const SPOT_ATTEMPTS = 20;

/** Aménage une place au hasard, avec ou sans marché. Renvoie vrai si un marché s'y tient : des stands, ou une halle. */
export function furnishPlaza(c: CityGen, area: PlazaArea, canHaveMarket = true): boolean {
  const placed: number[][] = [],
    surface = 4 * area.halfWidth * area.halfHeight,
    hasMarket = canHaveMarket && c.profile.hasMarket && c.rand() < MARKET_CHANCE;
  const centerpiece = placeCenterpiece(c, area, placed, hasMarket);
  const stallCount = hasMarket
    ? placeMarketStalls(
        c,
        area,
        placed,
        Math.max(MIN_MARKET_STALLS, drawItemCount(c, surface / AREA_PER_STALL, MAX_MARKET_STALLS)),
      )
    : 0;
  placeExtras(c, area, placed, hasMarket);
  return stallCount > 0 || centerpiece === MARKET_HALL;
}

/** Tire un nombre d'éléments, entre une part de ce qui tient sur la place et tout ce qui y tient. */
function drawItemCount(c: CityGen, fittingCount: number, maxCount: number): number {
  const most = Math.min(maxCount, Math.max(1, fittingCount));
  return Math.round(most * (MIN_FILL_SHARE + c.rand() * (1 - MIN_FILL_SHARE)));
}

/** Les éléments qui tiennent sur la place, où ils ne prennent pas plus que `maxShare` de sa demi-largeur. */
function itemsThatFit(items: PlazaItem[], { halfWidth, halfHeight }: PlazaArea, maxShare: number): PlazaItem[] {
  return items.filter(({ footprint, isLong }) => {
    const room = isLong ? Math.max(halfWidth, halfHeight) : Math.min(halfWidth, halfHeight);
    return footprint <= room * maxShare;
  });
}

/** Pose la pièce du milieu, de préférence une que la ville n'a pas encore. Renvoie son type (vide s'il n'y en a pas). */
function placeCenterpiece(c: CityGen, area: PlazaArea, placed: number[][], hasMarket: boolean): string {
  const fitting = itemsThatFit(
      hasMarket ? [...CENTERPIECES, ...MARKET_CENTERPIECES] : CENTERPIECES,
      area,
      CENTERPIECE_MAX_SHARE,
    ),
    unused = fitting.filter(({ type }) => !c.usedCenterpieces.has(type)),
    centerpiece = pickPlazaItem(unused, c.profile, c.rand) || pickPlazaItem(fitting, c.profile, c.rand);
  if (!centerpiece) return '';
  c.usedCenterpieces.add(centerpiece.type);
  addPlazaItem(c, area, placed, centerpiece, area.x, area.y);
  return centerpiece.type;
}

/** Pose les éléments en plus à des endroits libres tirés au hasard ; un grand élément ne vient qu'une fois. */
function placeExtras(c: CityGen, area: PlazaArea, placed: number[][], hasMarket: boolean) {
  let choices = itemsThatFit(hasMarket ? MARKET_EXTRAS : QUIET_EXTRAS, area, EXTRA_MAX_SHARE);
  const count = drawItemCount(c, (4 * area.halfWidth * area.halfHeight) / AREA_PER_EXTRA_ITEM, MAX_EXTRA_ITEMS);
  for (let i = 0; i < count; i++) {
    const extra = pickPlazaItem(choices, c.profile, c.rand);
    if (!extra) return;
    if (!extra.turnsFreely) choices = choices.filter((choice) => choice !== extra);
    for (let attempt = 0; attempt < SPOT_ATTEMPTS; attempt++) {
      const x = area.x + (c.rand() * 2 - 1) * Math.max(0, area.halfWidth - extra.footprint),
        y = area.y + (c.rand() * 2 - 1) * Math.max(0, area.halfHeight - extra.footprint);
      if (!isSpotFree(c, placed, x, y, extra.footprint)) continue;
      addPlazaItem(c, area, placed, extra, x, y);
      break;
    }
  }
}

/** Pose un élément, tourné comme il faut, et note la place qu'il prend. */
function addPlazaItem(c: CityGen, area: PlazaArea, placed: number[][], item: PlazaItem, x: number, y: number) {
  const { type, footprint, isLong, turnsFreely } = item,
    isTallArea = area.halfHeight > area.halfWidth,
    rotation = turnsFreely ? c.rand() * TAU : isLong && isTallArea ? TAU / 4 : 0;
  c.addItem(type, x, y, rotation, 1, footprint);
  placed.push([x, y, footprint]);
}
