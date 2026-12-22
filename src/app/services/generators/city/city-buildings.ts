/**
 * city-buildings
 * Génération d'une ville : règles de pose, monuments, portes et tours (les maisons : city-houses).
 */
import { appState } from '../../../core/state.js';
import { densify, distToPolyline } from '../../../core/utils/math.util.js';
import { nameWithDe, randomName } from '../../names.service.js';
import type { CityGen } from './city-context.js';
import { furnishPlaza } from './city-plaza.js';
import { castleDistanceShare, TEMPLE_DISTANCE_SHARE } from './city-landmark-spots.js';
import { districtOfPoint } from './city-layouts.js';
import { findParvis, pointsAroundSquare } from './city-squares.js';
import { distanceToRectangle, rectanglesTouch, rectanglesTouchPaths } from './city-building-footprints.js';
import type { MapItem, MapPath } from '../../../models/map.model.js';
import { isOnReliefObstacle } from '../../city-relief/relief-geometry.js';

/** Demi-largeur de chaque type de tracé, pour garder les bâtiments hors des rues. */
const STREET_HALF_WIDTH: Record<string, number> = {
  rue: 8.5,
  ruelle: 4.5,
  sente: 2.5,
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
/** Un élément reste loin de la paroi d'une falaise ou du bord d'un ravin d'au moins cette part de son rayon. */
const RELIEF_OBSTACLE_MARGIN_SHARE = 0.8;
/** Le temple est cherché à cette distance, en part du rayon, de part et d'autre de sa place prévue… */
const TEMPLE_DISTANCE_SPREAD = 0.14;
/** … et, à chaque essai de plus, un peu plus loin du centre : une vaste place peut couvrir l'endroit prévu. */
const TEMPLE_DISTANCE_GROWTH = 0.006;

/** Règles de pose : une place libre pour un élément rond ou pour un bâtiment, et le quartier d'un point. */
export function definePlacementRules(c: CityGen) {
  const isFree = (x: number, y: number, r: number) =>
    isInBuildableArea(c, x, y, r) &&
    c.paths.every(
      (path) =>
        path.t === 'riviere' ||
        distToPolyline(x, y, path.pts) >= halfWidthOfPath(path) + r * ROUND_FOOTPRINT_STREET_SHARE,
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
  const districtAt = (x: number, y: number) => districtOfPoint(c, x, y);
  Object.assign(c, { STREET_HALF_WIDTH, isFree, tryPlaceBuilding, tryPlaceLandmark, districtAt });
}

/** Demi-largeur dessinée d'un tracé (rue, rempart…), selon son épaisseur. */
export function halfWidthOfPath(path: Pick<MapPath, 't' | 'w'>): number {
  return (STREET_HALF_WIDTH[path.t] || OTHER_PATH_HALF_WIDTH) * (path.w || 1);
}

/** Le point est-il constructible pour un élément de ce rayon : dans la carte, hors de la place, de l'eau et de l'étang ? */
export function isInBuildableArea(c: CityGen, x: number, y: number, r: number): boolean {
  const { W, cityMap, heightPx, plaza, pond, shoreDistance, squareCells, widthPx } = c;
  if (x < r || y < r || x > widthPx - r || y > heightPx - r) return false;
  if (x > plaza.x0 - r * 0.7 && x < plaza.x1 + r * 0.7 && y > plaza.y0 - r * 0.7 && y < plaza.y1 + r * 0.7)
    return false;
  if (shoreDistance(x, y) < r) return false;
  // ni sur la paroi d'une falaise, ni dans un ravin
  if (isOnReliefObstacle(c.relief, x, y, r * RELIEF_OBSTACLE_MARGIN_SHARE)) return false;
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
  if (avoidStreets && rectanglesTouchPaths(rectangles, streets, halfWidthOfPath, ROOF_STREET_GAP)) return false;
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
  c.plazaHasMarket = furnishPlaza(c, area);
}

/** Distances essayées entre le bord du parvis et le centre de l'église, de la plus proche à la plus lointaine. */
const CHURCH_PARVIS_DISTANCES = [22, 30, 40, 54];

/** L'église (une cathédrale, plus grande, dans une capitale) et son cimetière : au bord du parvis, sinon à un coin de la place. */
function placeChurch(c: CityGen) {
  const { addItem, isFree, plaza, profile } = c;
  const scale = profile.landmarkScale,
    parvis = findParvis(c);
  const spots = parvis
    ? CHURCH_PARVIS_DISTANCES.flatMap((distance) => pointsAroundSquare(parvis, parvis.radius + distance * scale))
    : [
        [plaza.x1 + 40 * scale, plaza.y0 - 32 * scale],
        [plaza.x0 - 40 * scale, plaza.y0 - 32 * scale],
        [plaza.x1 + 40 * scale, plaza.y1 + 32 * scale],
      ];
  const church = placeLandmarkOffStreets(c, 'eglise', scale, (attempt) => {
    const spot = spots[attempt];
    if (!spot || !isFree(spot[0], spot[1], 28 * scale)) return null;
    const name = (scale > 1 ? 'Cathédrale Saint-' : 'Église Saint-') + randomName(2);
    return { x: spot[0], y: spot[1], angle: 0, footprint: 30 * scale, name };
  });
  if (church && isFree(church.x + 60 * scale, church.y, 12))
    addItem('tombes', church.x + 60 * scale, church.y, 0, 1, 12);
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

/** Une place essayée pour un monument : centre, orientation, rayon d'emprise et nom. */
interface LandmarkSpot {
  x: number;
  y: number;
  angle: number;
  footprint: number;
  name: string;
}

/**
 * Pose un monument à la première place essayée où il ne couvre aucune rue ; s'il n'y en a pas, à la première
 * place libre (il couvre alors une rue, comme avant), pour qu'une ville garde toujours son château ou son temple.
 */
function placeLandmarkOffStreets(
  c: CityGen,
  type: string,
  scale: number,
  spotAt: (attempt: number) => LandmarkSpot | null,
): MapItem | null {
  let fallback: LandmarkSpot | null = null;
  for (let attempt = 0; attempt < LANDMARK_ATTEMPTS; attempt++) {
    const spot = spotAt(attempt);
    if (!spot) continue;
    const placed = c.tryPlaceBuilding(type, spot.x, spot.y, spot.angle, scale, spot.footprint, spot.name);
    if (placed) return placed;
    fallback ??= spot;
  }
  if (!fallback) return null;
  return c.tryPlaceLandmark(type, fallback.x, fallback.y, fallback.angle, scale, fallback.footprint, fallback.name);
}

/** Le château (un palais, plus grand, dans une capitale), du côté choisi pour lui, près de l'enceinte. */
function placeCastle(c: CityGen) {
  const { centerX, centerY, isFree, profile, rand, wallRadius } = c;
  const scale = profile.landmarkScale;
  placeLandmarkOffStreets(c, 'chateau', scale, (attempt) => {
    const a = c.sides.castle + (rand() - 0.5) * landmarkSpread(attempt, 0.5),
      d = wallRadius(a) * (castleDistanceShare(c) + rand() * 0.06),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d;
    if (!isFree(x, y, 28 * scale)) return null;
    const name = scale > 1 ? 'Palais ' + nameWithDe(randomName(2)) : 'Château ' + nameWithDe(randomName(2));
    return { x, y, angle: a + Math.PI / 2, footprint: 30 * scale, name };
  });
}

/** Le temple, du côté choisi pour lui (city-layouts), entre la place et l'enceinte. */
function placeTemple(c: CityGen) {
  const { centerX, centerY, isFree, rand, wallRadius } = c;
  placeLandmarkOffStreets(c, 'temple', 1, (attempt) => {
    const a = c.sides.temple + (rand() - 0.5) * landmarkSpread(attempt, 0.6),
      d =
        wallRadius(a) *
        (TEMPLE_DISTANCE_SHARE + (rand() - 0.5) * TEMPLE_DISTANCE_SPREAD + attempt * TEMPLE_DISTANCE_GROWTH),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d;
    if (!isFree(x, y, 26)) return null;
    return { x, y, angle: a, footprint: 27, name: 'Temple ' + nameWithDe(randomName(2)) };
  });
}

/** Ce que devient l'enceinte à ses portes et entre elles : rempart de pierre ou palissade de bois. */
/** Portes et tours de chaque enceinte. */
export const FORTIFICATIONS = {
  rampart: {
    gate: 'porte',
    tower: 'tour',
    towerScale: 0.85,
    towerFootprint: 10,
    towerEvery: 2,
    towerGateClearance: 44,
  },
  palisade: {
    gate: 'porte_palissade',
    tower: 'tour_guet',
    towerScale: 1,
    towerFootprint: 7,
    towerEvery: 4,
    towerGateClearance: 40,
  },
};
/** Une grande rue passe la porte si elle approche l'enceinte à moins de cette distance. */
const GATE_MAX_DISTANCE = 20;
/** Les tours restent à cette distance du rivage. */
const TOWER_SHORE_CLEARANCE = 8;

/** Portes là où les grandes rues franchissent l'enceinte, et tours (ou tours de guet) le long d'elle. */
export function placeGatesAndTowers(c: CityGen) {
  const { addItem, profile, shoreDistance, wallPointCount, wallPts } = c;
  if (profile.walls === 'none') return;
  const fortification = FORTIFICATIONS[profile.walls];
  const gates = findGatePoints(c);
  for (const { point, angle } of gates) addItem(fortification.gate, point[0], point[1], angle + Math.PI / 2, 1, 15);
  wallPts.slice(0, wallPointCount).forEach((q, i) => {
    if (
      i % fortification.towerEvery === 0 &&
      gates.every(({ point }) => Math.hypot(point[0] - q[0], point[1] - q[1]) > fortification.towerGateClearance) &&
      shoreDistance(q[0], q[1]) > TOWER_SHORE_CLEARANCE
    )
      addItem(fortification.tower, q[0], q[1], 0, fortification.towerScale, fortification.towerFootprint);
  });
}

/** Où chaque grande rue franchit l'enceinte : le point de la rue le plus proche du mur, et la direction de la rue. */
function findGatePoints(c: CityGen) {
  const gates: { point: number[]; angle: number }[] = [];
  for (const street of c.streets.slice(0, c.axes.length)) {
    const points = densify(street.pts, 4);
    let best = -1,
      bestDistance = Infinity;
    points.forEach((q, i) => {
      const distance = distToPolyline(q[0], q[1], c.wallPts);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    });
    if (best < 0 || bestDistance >= GATE_MAX_DISTANCE) continue;
    const next = points[Math.min(points.length - 1, best + 1)],
      previous = points[Math.max(0, best - 1)];
    gates.push({ point: points[best], angle: Math.atan2(next[1] - previous[1], next[0] - previous[0]) });
  }
  return gates;
}
