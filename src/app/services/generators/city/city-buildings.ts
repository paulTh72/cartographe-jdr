/**
 * city-buildings
 * Génération d'une ville : règles de pose, monuments, portes et tours (les maisons : city-houses).
 */
import { appState } from '../../../core/state.js';
import { densify, distToPolyline } from '../../../core/utils/math.util.js';
import { nameWithDe, randomName } from '../../names.service.js';
import type { CityGen } from './city-context.js';
import { furnishPlaza } from './city-plaza.js';
import { findParvis, pointsAroundSquare } from './city-squares.js';
import { distanceToRectangle, rectanglesTouch, rectanglesTouchPaths } from './city-building-footprints.js';
import type { MapPath } from '../../../models/map.model.js';

/** Demi-largeur de chaque type de tracé, pour garder les bâtiments hors des rues. */
const STREET_HALF_WIDTH: Record<string, number> = {
  rue: 8.5,
  ruelle: 4.5,
  rempart: 6,
  palissade: 2,
  quai: 7,
  ponton: 4.5,
};
/** Demi-largeur des autres tracés (routes, chemins…). */
const OTHER_PATH_HALF_WIDTH = 4;
/** Un élément rond peut mordre un peu sur son voisin : son emprise compte pour cette part. */
const ROUND_FOOTPRINT_SHARE = 0.8;
/** Les bâtiments touchent les rues jusqu'à cette part de leur rayon (élément rond). */
const ROUND_FOOTPRINT_STREET_SHARE = 0.72;
/** Écart gardé entre deux toits dans une ville de population normale, en unités de dessin. */
const ROOF_GAP = 2;
/** Facteur d'écart (houseGapFactor) où les toits se touchent, maisons mitoyennes : jamais superposés. */
const TERRACED_GAP_FACTOR = 0.76;
/** Écart gardé entre un toit et le bord d'une rue. */
const ROOF_STREET_GAP = 1;

/** Règles de pose : une place libre pour un élément rond ou pour un bâtiment, et le quartier d'un point. */
export function definePlacementRules(c: CityGen) {
  const isFree = (x: number, y: number, r: number) =>
    isInBuildableArea(c, x, y, r) &&
    c.paths.every(
      (path) =>
        path.t === 'riviere' || distToPolyline(x, y, path.pts) >= halfWidthOf(path) + r * ROUND_FOOTPRINT_STREET_SHARE,
    ) &&
    !touchesFootprints(c, x, y, r);
  const placeIfItFits =
    (avoidStreets: boolean) =>
    (t: string, x: number, y: number, r: number, s: number, footprint: number, label = '') => {
      if (!isInBuildableArea(c, x, y, footprint)) return null;
      const building = c.addItem(t, x, y, r, s, footprint, label);
      if (buildingFits(c, avoidStreets)) return building;
      c.items.pop();
      c.footprints.pop();
      c.footprintRectangles.pop();
      return null;
    };
  // Les monuments, posés après les rues, peuvent encore en couvrir une : ils évitent seulement les autres bâtiments.
  const tryPlaceBuilding = placeIfItFits(true),
    tryPlaceLandmark = placeIfItFits(false);
  const districtAt = (x: number, y: number) => findDistrict(c, x, y);
  Object.assign(c, { STREET_HALF_WIDTH, isFree, tryPlaceBuilding, tryPlaceLandmark, districtAt });
}

/** Demi-largeur dessinée d'un tracé (rue, rempart…), selon son épaisseur. */
function halfWidthOf(path: MapPath): number {
  return (STREET_HALF_WIDTH[path.t] || OTHER_PATH_HALF_WIDTH) * (path.w || 1);
}

/** Le point est-il constructible pour un élément de ce rayon : dans la carte, hors de la place, de l'eau et de l'étang ? */
function isInBuildableArea(c: CityGen, x: number, y: number, r: number): boolean {
  const { W, cityMap, heightPx, plaza, pond, shoreDistance, squareCells, widthPx } = c;
  if (x < r || y < r || x > widthPx - r || y > heightPx - r) return false;
  if (x > plaza.x0 - r * 0.7 && x < plaza.x1 + r * 0.7 && y > plaza.y0 - r * 0.7 && y < plaza.y1 + r * 0.7)
    return false;
  if (shoreDistance(x, y) < r) return false;
  if (squareCells.size && isOnSquare(c, x, y, r)) return false;
  if (pond) {
    const cell = Math.floor(y / appState.cellSize) * W + Math.floor(x / appState.cellSize);
    if (cityMap.cells[cell] === pond.code || Math.hypot(x - pond.x, y - pond.y) < pond.r * 0.9 + r) return false;
  }
  return true;
}

/** Un élément rond de ce rayon toucherait-il un élément déjà posé (son cercle, ou le dessin d'un bâtiment) ? */
function touchesFootprints(c: CityGen, x: number, y: number, r: number): boolean {
  const share = ROUND_FOOTPRINT_SHARE * c.population.houseGapFactor;
  return c.footprints.some(([fx, fy, fr], i) => {
    const rectangles = c.footprintRectangles[i];
    if (!rectangles) return Math.hypot(x - fx, y - fy) < (fr + r) * share;
    return rectangles.some((rectangle) => distanceToRectangle(rectangle, x, y) < r * share);
  });
}

/** Le dernier bâtiment posé ne touche-t-il ni une rue (si `avoidStreets`), ni un autre élément, d'après la forme de son dessin ? */
function buildingFits(c: CityGen, avoidStreets: boolean): boolean {
  const last = c.footprints.length - 1,
    rectangles = c.footprintRectangles[last],
    [x, y, radius] = c.footprints[last];
  if (!rectangles) return !touchesFootprints(c, x, y, radius);
  const streets = c.paths.filter((path) => path.t !== 'riviere');
  if (avoidStreets && rectanglesTouchPaths(rectangles, streets, halfWidthOf, ROOF_STREET_GAP)) return false;
  const roofGap =
      ROOF_GAP *
      Math.max(0, Math.min(1, (c.population.houseGapFactor - TERRACED_GAP_FACTOR) / (1 - TERRACED_GAP_FACTOR))),
    share = ROUND_FOOTPRINT_SHARE * c.population.houseGapFactor;
  for (let i = 0; i < last; i++) {
    const [otherX, otherY, otherRadius] = c.footprints[i],
      others = c.footprintRectangles[i];
    if (Math.hypot(otherX - x, otherY - y) > 2 * (radius + otherRadius) + 60) continue;
    const touches = others
      ? rectangles.some((rectangle) => others.some((other) => rectanglesTouch(rectangle, other, roofGap)))
      : rectangles.some((rectangle) => distanceToRectangle(rectangle, otherX, otherY) < otherRadius * share);
    if (touches) return false;
  }
  return true;
}

/** Une des autres places (parvis, petites places…) touche-t-elle un élément de ce rayon ? */
function isOnSquare(c: CityGen, x: number, y: number, r: number): boolean {
  const reach = r * 0.7;
  return [
    [x, y],
    [x - reach, y],
    [x + reach, y],
    [x, y - reach],
    [x, y + reach],
  ].some(([px, py]) =>
    c.squareCells.has(Math.floor(py / appState.cellSize) * c.W + Math.floor(px / appState.cellSize)),
  );
}

/** Quartier d'un point : celui du centre près de la place, sinon celui du quart (est, sud, ouest, nord) où il se trouve. */
function findDistrict(c: CityGen, x: number, y: number): string {
  const { centerX, centerY, profile, wallRadius, water } = c;
  const layout = profile.districts;
  if (!layout) return '';
  const d = Math.hypot(x - centerX, y - centerY);
  const a = Math.atan2(y - centerY, x - centerX);
  if (d < wallRadius(a) * layout.centerShare) return layout.center;
  if (Math.abs(a) < Math.PI / 4) return water === 'aucune' ? layout.eastWithoutWater : layout.east;
  if (a >= Math.PI / 4 && a <= (3 * Math.PI) / 4) return layout.south;
  if (Math.abs(a) > (3 * Math.PI) / 4) return layout.west;
  return layout.north;
}

/** Monuments : fontaine, marché, statue et puits sur la place, église, château et temple, selon le type de lieu. */
export function placeLandmarks(c: CityGen) {
  placePlazaFeatures(c);
  if (c.profile.hasChurch) placeChurch(c);
  if (c.profile.hasCastle) placeCastle(c);
  if (c.profile.hasTemple) placeTemple(c);
}

/** La grande place : aménagement tiré au hasard (un simple puits pour un hameau). Note s'il y a un marché, pour son nom. */
function placePlazaFeatures(c: CityGen) {
  const { addItem, plaza, profile } = c,
    centerX = (plaza.x0 + plaza.x1) / 2,
    centerY = (plaza.y0 + plaza.y1) / 2;
  if (!profile.hasMarket) {
    addItem('puits', centerX, centerY, 0, 1, 7);
    c.plazaHasMarket = false;
    return;
  }
  const area = { x: centerX, y: centerY, halfWidth: (plaza.x1 - plaza.x0) / 2, halfHeight: (plaza.y1 - plaza.y0) / 2 };
  c.plazaHasMarket = furnishPlaza(c, area) > 0;
}

/** L'église (une cathédrale, plus grande, dans une capitale) et son cimetière : au bord du parvis, sinon à un coin de la place. */
function placeChurch(c: CityGen) {
  const { addItem, isFree, plaza, profile } = c;
  const scale = profile.landmarkScale,
    parvis = findParvis(c);
  const spots = parvis
    ? pointsAroundSquare(parvis, parvis.radius + 30 * scale)
    : [
        [plaza.x1 + 40 * scale, plaza.y0 - 32 * scale],
        [plaza.x0 - 40 * scale, plaza.y0 - 32 * scale],
        [plaza.x1 + 40 * scale, plaza.y1 + 32 * scale],
      ];
  for (const [x, y] of spots)
    if (isFree(x, y, 28 * scale)) {
      addItem(
        'eglise',
        x,
        y,
        0,
        scale,
        30 * scale,
        (scale > 1 ? 'Cathédrale Saint-' : 'Église Saint-') + randomName(2),
      );
      if (isFree(x + 60 * scale, y, 12)) addItem('tombes', x + 60 * scale, y, 0, 1, 12);
      break;
    }
}

/** Essais pour poser le château ou le temple : les rues de la ville organique laissent peu de grandes places libres. */
const LANDMARK_ATTEMPTS = 40;
/** Après les 12 premiers essais, on cherche de plus en plus loin de la direction prévue. */
const LANDMARK_FIRST_ATTEMPTS = 12;
const LANDMARK_SPREAD_GROWTH = 0.12;

/** Largeur (radians) de la zone où l'on cherche une place libre pour un monument, au t-ième essai. */
function landmarkSpread(attempt: number, firstSpread: number): number {
  return firstSpread + Math.max(0, attempt - LANDMARK_FIRST_ATTEMPTS) * LANDMARK_SPREAD_GROWTH;
}

/** Le château (un palais, plus grand, dans une capitale), au nord-ouest près de l'enceinte. */
function placeCastle(c: CityGen) {
  const { centerX, centerY, isFree, profile, rand, tryPlaceLandmark, wallRadius } = c;
  const scale = profile.landmarkScale;
  for (let t = 0; t < LANDMARK_ATTEMPTS; t++) {
    const a = -2.3 + (rand() - 0.5) * landmarkSpread(t, 0.5),
      d = wallRadius(a) * (0.72 + rand() * 0.06),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d;
    if (isFree(x, y, 28 * scale)) {
      const name = scale > 1 ? 'Palais ' + nameWithDe(randomName(2)) : 'Château ' + nameWithDe(randomName(2));
      if (tryPlaceLandmark('chateau', x, y, a + Math.PI / 2, scale, 30 * scale, name)) break;
    }
  }
}

/** Le temple, au sud-ouest, entre la place et l'enceinte. */
function placeTemple(c: CityGen) {
  const { centerX, centerY, isFree, rand, tryPlaceLandmark, wallRadius } = c;
  for (let t = 0; t < LANDMARK_ATTEMPTS; t++) {
    const a = 2.3 + (rand() - 0.5) * landmarkSpread(t, 0.6),
      d = wallRadius(a) * (0.32 + rand() * 0.1),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d;
    if (isFree(x, y, 26) && tryPlaceLandmark('temple', x, y, a, 1, 27, 'Temple ' + nameWithDe(randomName(2)))) break;
  }
}

/** Portes là où les grandes rues franchissent le rempart, et tours le long du rempart. */
export function placeGatesAndTowers(c: CityGen) {
  const { addItem, axes, profile, shoreDistance, streets, wallPointCount, wallPts } = c;
  if (profile.walls !== 'rampart') return;
  const gates = [];
  for (const s of streets.slice(0, axes.length)) {
    const dp = densify(s.pts, 4);
    let best = null,
      bd = 1e9;
    dp.forEach((q, i) => {
      const d = distToPolyline(q[0], q[1], wallPts);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best !== null && bd < 20) {
      const q = dp[best],
        nq = dp[Math.min(dp.length - 1, best + 1)],
        pq = dp[Math.max(0, best - 1)],
        a = Math.atan2(nq[1] - pq[1], nq[0] - pq[0]);
      addItem('porte', q[0], q[1], a + Math.PI / 2, 1, 15);
      gates.push(q);
    }
  }
  wallPts.slice(0, wallPointCount).forEach((q, i) => {
    if (
      i % 2 === 0 &&
      gates.every((g2) => Math.hypot(g2[0] - q[0], g2[1] - q[1]) > 44) &&
      shoreDistance(q[0], q[1]) > 8
    )
      addItem('tour', q[0], q[1], 0, 0.85, 10);
  });
}
