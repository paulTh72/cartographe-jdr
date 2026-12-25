/**
 * city-water
 * Génération d'une ville : l'eau (rivière, mer, lac) et l'étang.
 */
import { TAU } from '../../../core/constants.js';
import { appState } from '../../../core/state.js';
import { round1, newUniqueId } from '../../../core/utils/math.util.js';
import type { CityGen } from './city-context.js';
import { CRESCENT, TWO_BANKS } from './city-layouts.js';

/** Deux rives : la rivière passe à cette part du rayon à l'est du centre (au moins, et en plus au hasard). */
const TWO_BANKS_RIVER_OFFSET = [0.38, 0.12];
/**
 * Croissant au bord de la mer : la côte est plus loin du centre (part du rayon, au moins), et se creuse en baie
 * devant la ville, de cette part du rayon, sur cette part du rayon de part et d'autre : la ville l'entoure.
 */
const CRESCENT_COAST_OFFSET = 1.05;
const CRESCENT_BAY_DEPTH = 0.75;
const CRESCENT_BAY_REACH = 0.65;
/** Croissant au bord d'un lac : le lac est plus près du centre (part du rayon, au moins), et plus petit. */
const CRESCENT_LAKE_DISTANCE = 1.3;
const CRESCENT_LAKE_SIZE = 0.8;

/** Distance du centre à la rivière ou à la côte, en part du rayon (le premier tirage de l'eau). */
function waterOffsetShare(c: CityGen, draw: number): number {
  if (c.layout === TWO_BANKS && c.water === 'riviere')
    return TWO_BANKS_RIVER_OFFSET[0] + draw * TWO_BANKS_RIVER_OFFSET[1];
  if (c.layout === CRESCENT && c.water === 'mer') return CRESCENT_COAST_OFFSET + draw * 0.14;
  return c.organic || c.water !== 'riviere' ? 0.72 + draw * 0.14 : 0.66;
}

/** Rivière, bord de mer ou lac : choisit sa forme, et la trace. */
export function layOutWater(c: CityGen) {
  shapeWater(c);
  paintWater(c);
}

/** Tire la forme de l'eau au hasard, à l'est de la ville, et la distance de chaque point au rivage. */
export function shapeWater(c: CityGen) {
  const { centerX, centerY, radius, rand, water } = c;
  const riverBaseX = centerX + radius * waterOffsetShare(c, rand()),
    isCrescent = c.layout === CRESCENT,
    bayDepth = isCrescent ? radius * CRESCENT_BAY_DEPTH : 0,
    shapePhase = rand() * 10,
    // largeur et tracé de la rivière : variés d'une ville à l'autre (tirés de ph, sans nouveau tirage)
    riverWidth = 0.8 + ((shapePhase * 7.31) % 1) * 0.55,
    riverAmplitude = 24 + ((shapePhase * 3.77) % 1) * 16,
    riverX = (y) =>
      riverBaseX + Math.sin(y / 140 + shapePhase) * riverAmplitude + Math.sin(y / 53 + shapePhase * 1.7) * 8,
    coastX = (y) =>
      riverBaseX +
      10 +
      Math.sin(y / 170 + shapePhase) * 42 +
      Math.sin(y / 61 + shapePhase * 2) * 14 -
      bayDepth * Math.exp(-(((y - centerY) / (radius * CRESCENT_BAY_REACH)) ** 2)),
    lake = {
      x: centerX + radius * ((isCrescent ? CRESCENT_LAKE_DISTANCE : 1.55) + rand() * 0.2),
      y: centerY + (rand() - 0.5) * radius * 0.6,
      r: radius * (1.0 + rand() * 0.2) * (isCrescent ? CRESCENT_LAKE_SIZE : 1),
    },
    lakeRadiusAt = (t) => lake.r * (1 + 0.12 * Math.sin(2 * t + shapePhase) + 0.07 * Math.sin(3 * t + shapePhase * 2));
  // Distance signée au bord de l'eau : positive sur la terre ferme, négative dans l'eau.
  const shoreDistance = (x, y) =>
    water === 'riviere'
      ? Math.abs(x - riverX(y)) - 16 * riverWidth
      : water === 'mer'
        ? coastX(y) - x
        : water === 'lac'
          ? Math.hypot(x - lake.x, y - lake.y) - lakeRadiusAt(Math.atan2(y - lake.y, x - lake.x))
          : 1e9;
  Object.assign(c, { riverWidth, riverX, coastX, lake, lakeRadiusAt, shoreDistance });
}

/** Le sable de la plage va de la mer jusqu'à cette distance. */
export const BEACH_WIDTH = 14;

/** Points de la rivière, d'un bord à l'autre de la carte. */
export function riverPoints(c: CityGen): number[][] {
  const points: number[][] = [];
  for (let y = -30; y <= c.heightPx + 30; y += 24) points.push([round1(c.riverX(y)), y]);
  return points;
}

/** La rivière tracée, ou les cases d'eau (et de sable au bord de la mer) peintes. */
function paintWater(c: CityGen) {
  const { H, W, cityMap, paths, riverWidth, shoreDistance, water } = c;
  if (water === 'riviere')
    paths.push({ id: newUniqueId(), t: 'riviere', pts: riverPoints(c), w: round1(riverWidth * 100) / 100 });
  else if (water !== 'aucune')
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const d = shoreDistance((x + 0.5) * appState.cellSize, (y + 0.5) * appState.cellSize);
        if (d < 0) cityMap.cells[y * W + x] = 'e';
        else if (d < BEACH_WIDTH && water === 'mer') cityMap.cells[y * W + x] = 's';
      }
}

/** Ville organique : parfois un étang dans le plus grand vide entre deux grandes rues, bordé de roseaux. */
export function addPond(c: CityGen) {
  const { H, W, angleDiff, axes, centerX, centerY, cityMap, heightPx, organic, radius, rand, water, widthPx } = c;
  // Obstacle naturel (étang ou butte rocheuse) dans le plus grand vide entre deux axes, loin de la rivière.
  let pond = null;
  if (organic) {
    const so = [...axes].map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b);
    let best = -1;
    for (let i = 0; i < so.length; i++) {
      const a = so[i],
        b = i + 1 < so.length ? so[i + 1] : so[0] + TAU,
        mid = (a + b) / 2;
      if (b - a > best && angleDiff(mid, 0) > 0.9) {
        best = b - a;
        pond = { a: mid };
      }
    }
    // Obstacle : uniquement un étang (pas de butte rocheuse), jamais pour une ville « Sans eau ».
    if (pond && water !== 'aucune' && rand() < (water === 'riviere' ? 0.6 : 0.3)) {
      pond.d = radius * (1.0 + rand() * 0.12);
      pond.r = radius * (0.24 + rand() * 0.12);
      pond.x = centerX + Math.cos(pond.a) * pond.d;
      pond.y = centerY + Math.sin(pond.a) * pond.d;
      pond.code = 'e';
      pond.ph = rand() * TAU;
    } else pond = null;
  }
  if (pond)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (distanceToPond(pond, (x + 0.5) * appState.cellSize, (y + 0.5) * appState.cellSize) < 0)
          cityMap.cells[y * W + x] = pond.code;
  if (pond) {
    // Habillage : rochers et pierres sur la butte, roseaux sur les rives de l'étang.
    cityMap.deco = cityMap.deco || [];
    const n = pond.code === 'r' ? 70 : 55;
    for (let k = 0; k < n; k++) {
      const t = rand() * TAU,
        d = pond.code === 'r' ? Math.sqrt(rand()) * pond.r * 0.95 : pond.r * (0.92 + rand() * 0.2),
        x = pond.x + Math.cos(t) * d,
        y = pond.y + Math.sin(t) * d,
        ty = pond.code === 'r' ? (rand() < 0.85 ? 'rocher' : 'buisson') : rand() < 0.8 ? 'roseaux' : 'herbes';
      if (x > 0 && y > 0 && x < widthPx && y < heightPx)
        cityMap.deco.push([ty, round1(x), round1(y), round1(1.6 + rand() * 1.2), round1(rand() * 1000) / 1000]);
    }
  }
  Object.assign(c, { pond });
}

/** Distance d'un point à la rive de l'étang (négative dans l'étang), d'après sa forme ondulée. */
export function distanceToPond(pond: { x: number; y: number; r: number; ph: number }, x: number, y: number): number {
  const angle = Math.atan2(y - pond.y, x - pond.x),
    shoreRadius = pond.r * (1 + 0.16 * Math.sin(3 * angle + pond.ph) + 0.08 * Math.sin(5 * angle + pond.ph * 2));
  return Math.hypot(x - pond.x, y - pond.y) - shoreRadius;
}

/** La rive de l'étang s'écarte de son centre d'au plus tant de fois son rayon (voir la forme dans `distanceToPond`). */
const POND_LARGEST_BULGE = 1.25;

/** Le point est-il à moins de `reach` de la rive de l'étang, ou dedans ? Loin de l'étang, la réponse est immédiate. */
export function isNearPond(
  pond: { x: number; y: number; r: number; ph: number },
  x: number,
  y: number,
  reach: number,
): boolean {
  const farthest = pond.r * POND_LARGEST_BULGE + reach,
    dx = x - pond.x,
    dy = y - pond.y;
  return dx * dx + dy * dy < farthest * farthest && distanceToPond(pond, x, y) < reach;
}
