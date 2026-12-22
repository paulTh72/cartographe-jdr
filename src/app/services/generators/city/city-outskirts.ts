/**
 * city-outskirts
 * Génération d'une ville : hors les murs (moulin, faubourgs, champs, arbres).
 */
import { TAU } from '../../../core/constants.js';
import { appState } from '../../../core/state.js';
import { densify, distToPolyline, round1, newUniqueId, shuffle } from '../../../core/utils/math.util.js';
import { distanceToRectangle } from './city-building-footprints.js';
import { findFirstCrossing } from './city-street-crossings.js';
import { distanceToPond } from './city-water.js';
import type { CityGen } from './city-context.js';

/** Les masures d'un faubourg restent à cette distance de l'étang (en unités de dessin). */
const FAUBOURG_POND_MARGIN = 6;

/** Essais pour poser les masures d'un faubourg, et nombre de masures au plus (faubourg de taille normale). */
const FAUBOURG_HOVEL_ATTEMPTS = 400;
const FAUBOURG_MAX_HOVELS = 70;
/** Un grand faubourg qui ne tient pas rapetisse par ce pas, jusqu'à la taille normale. */
const FAUBOURG_SHRINK_STEP = 0.25;

/** Un moulin hors les murs, du côté opposé à l'eau. */
export function placeMill(c: CityGen) {
  const { addItem, centerX, centerY, isFree, radius, rand, wallRadius } = c;
  for (let t = 0; t < 20; t++) {
    const a = Math.PI + (rand() - 0.5) * 1.4,
      d = Math.max(wallRadius(a), radius) * (1.15 + rand() * 0.25),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d;
    if (isFree(x, y, 16)) {
      addItem('moulin', x, y, 0, 1, 16, 'Moulin');
      break;
    }
  }
}

/** Un faubourg posé : centre, rayon, direction de la route, phase de son contour bosselé. */
interface Faubourg {
  x: number;
  y: number;
  r: number;
  a: number;
  ph: number;
}

/** Faubourg en cours de construction : sa route (points serrés), où elle sort des murs, et le test « dans le faubourg ». */
interface FaubourgSite {
  faubourg: Faubourg;
  road: number[][];
  exitIndex: number;
  /** Taille du faubourg comparée à un faubourg normal (plus grand dans une ville peuplée). */
  sizeScale: number;
  /** Le point est-il dans le faubourg (avec une marge), hors des murs, de l'eau et du bord de la carte ? */
  contains: (x: number, y: number, margin?: number) => boolean;
}

/**
 * Faubourgs pauvres hors les murs : masures sur terre battue, devant les portes, le long des routes.
 * Leur nombre est tiré au hasard, sauf si `wantedCount` le donne.
 */
export function buildFaubourgs(c: CityGen, wantedCount?: number) {
  const { axes, population, profile, streets } = c;
  const faubourgs: Faubourg[] = [];
  Object.assign(c, { faubourgs });
  if (!profile.hasFaubourgs && !population.forcesFaubourgs) return;
  // Ordre des routes mélangé au hasard (mélange de Fisher-Yates : un tri avec un comparateur
  // au hasard ne donne pas toujours le même résultat pour les mêmes tirages).
  const roadsOut = shuffle(
      streets
        .slice(0, axes.length)
        .map((s) => densify(s.pts, 6))
        .filter((dp) => dp.length > 12),
    ),
    faubourgCount = wantedCount ?? drawFaubourgCount(c);
  for (const road of roadsOut) {
    if (faubourgs.length >= faubourgCount) break;
    const site = chooseFaubourgSite(c, road, faubourgs);
    if (!site) continue;
    faubourgs.push(site.faubourg);
    paintFaubourgGround(c, site);
    traceFaubourgLanes(c, site);
    placeHovelsAndWell(c, site);
  }
}

/** Nombre de faubourgs voulus, au hasard et selon la population. */
const drawFaubourgCount = ({ population, rand }: CityGen) =>
  1 + ((rand() * 2) | 0) + (rand() < 0.35 ? 1 : 0) + population.extraFaubourgs;

/**
 * Place du faubourg sur une route, juste après sa sortie des murs, ou null s'il n'y tient pas.
 * Une ville peuplée veut un grand faubourg : s'il ne tient pas, il rapetisse avant d'y renoncer.
 */
function chooseFaubourgSite(c: CityGen, road: number[][], faubourgs: Faubourg[]): FaubourgSite | null {
  const { insideWalls, population, radius, rand } = c;
  const exitIndex = road.findIndex((q) => !insideWalls(q[0], q[1], -34));
  if (exitIndex < 0 || exitIndex + 6 >= road.length) return null;
  const q = road[exitIndex + 6],
    q2 = road[Math.min(road.length - 1, exitIndex + 7)],
    roadAngle = Math.atan2(q2[1] - q[1], q2[0] - q[0]),
    baseRadius = radius * (0.24 + rand() * 0.1),
    phase = rand() * TAU;
  for (const scale of faubourgScales(population.faubourgSizeFactor)) {
    const faubourg = { x: q[0], y: q[1], r: baseRadius * scale, a: roadAngle, ph: phase };
    if (fitsFaubourg(c, faubourg, faubourgs))
      return {
        faubourg,
        road,
        exitIndex,
        sizeScale: scale,
        contains: (x, y, margin = 0) => isInFaubourg(c, faubourg, x, y, margin),
      };
  }
  return null;
}

/** Tailles à essayer pour un faubourg, de la plus grande voulue jusqu'à la taille normale (ou la seule voulue, si plus petite). */
function faubourgScales(wantedScale: number) {
  const scales = [wantedScale];
  while (scales[scales.length - 1] - FAUBOURG_SHRINK_STEP >= 1)
    scales.push(scales[scales.length - 1] - FAUBOURG_SHRINK_STEP);
  return scales;
}

/** Le faubourg n'est ni collé au bord de la carte, ni dans l'eau, ni sous le nom de la ville, ni sur un autre faubourg. */
function fitsFaubourg(c: CityGen, f: Faubourg, faubourgs: Faubourg[]) {
  const { centerX, centerY, heightPx, radius, shoreDistance, wallRadius, widthPx } = c;
  const edgeMargin = f.r * 0.7,
    titleY = Math.max(34, centerY - Math.max(wallRadius(-Math.PI / 2), radius) - 44);
  if (f.x < edgeMargin || f.y < edgeMargin || f.x > widthPx - edgeMargin || f.y > heightPx - edgeMargin) return false;
  if (shoreDistance(f.x, f.y) < 30) return false;
  if (Math.abs(f.x - centerX) < 260 && f.y - f.r < titleY + 24) return false;
  return !faubourgs.some((g) => Math.hypot(g.x - f.x, g.y - f.y) < g.r + f.r);
}

/** Le point est-il dans le contour bosselé du faubourg, hors des murs, de l'eau et du bord de la carte ? */
function isInFaubourg(c: CityGen, f: Faubourg, x: number, y: number, margin: number) {
  const { heightPx, insideWalls, shoreDistance, widthPx } = c;
  const t = Math.atan2(y - f.y, x - f.x),
    limit = f.r * (1 + 0.22 * Math.sin(3 * t + f.ph) + 0.1 * Math.sin(5 * t + 2 * f.ph));
  return (
    Math.hypot(x - f.x, y - f.y) < limit - margin &&
    !insideWalls(x, y, -16) &&
    shoreDistance(x, y) > 6 &&
    (!c.pond || distanceToPond(c.pond, x, y) > FAUBOURG_POND_MARGIN) &&
    x > 8 &&
    y > 8 &&
    x < widthPx - 8 &&
    y < heightPx - 8
  );
}

/** Terre battue sous le faubourg, dans le quartier populaire. */
function paintFaubourgGround(c: CityGen, site: FaubourgSite) {
  const { H, W, cityMap } = c;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const centerOfCellX = (x + 0.5) * appState.cellSize,
        centerOfCellY = (y + 0.5) * appState.cellSize;
      if (cityMap.cells[y * W + x] === 'g' && site.contains(centerOfCellX, centerOfCellY)) {
        cityMap.cells[y * W + x] = 'd';
        cityMap.dist[y * W + x] = '4';
      }
    }
}

/** Longueur d'un pas d'une venelle de faubourg, en unités de dessin. */
const LANE_STEP = 18;
/** Une venelle s'arrête à cette distance d'un toit (sa demi-largeur et un petit écart). */
const LANE_CLEARANCE_FROM_ROOFS = 4.5;
/** Écart entre deux points testés le long d'un pas de venelle. */
const LANE_TEST_SPACING = 3;

/** Le pas de venelle de (x0, y0) à (x1, y1) passerait-il sur un bâtiment déjà posé (maison bâtie le long de la route) ? */
function laneHitsBuilding(c: CityGen, x0: number, y0: number, x1: number, y1: number): boolean {
  const tests = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / LANE_TEST_SPACING);
  for (let i = 1; i <= tests; i++) {
    const x = x0 + ((x1 - x0) * i) / tests,
      y = y0 + ((y1 - y0) * i) / tests;
    for (const rectangles of c.footprintRectangles)
      if (rectangles?.some((rectangle) => distanceToRectangle(rectangle, x, y) < LANE_CLEARANCE_FROM_ROOFS))
        return true;
  }
  return false;
}

/** Deux venelles d'un même faubourg restent à cette distance l'une de l'autre : sinon elles se rejoignent en V. */
const LANE_MIN_SPACING = 26;

/** Ce que devient une venelle au bout d'un pas : elle continue, s'arrête en T sur une rue, ou est abandonnée. */
type LaneStep = { kind: 'continue' } | { kind: 'stop'; point?: number[] } | { kind: 'drop' };

/** Venelles de terre qui partent de la route : elles s'arrêtent avant une maison, ou sur une rue qu'elles croisent. */
function traceFaubourgLanes(c: CityGen, site: FaubourgSite) {
  const { paths, rand } = c,
    { road, exitIndex } = site,
    roadAngle = site.faubourg.a,
    faubourgLanes: number[][][] = [];
  const laneCount = 3 + ((rand() * 3) | 0);
  for (let l = 0; l < laneCount; l++) {
    const start = road[Math.max(exitIndex + 2, Math.min(road.length - 1, exitIndex + 2 + ((rand() * 14) | 0)))],
      side = rand() < 0.5 ? -1 : 1;
    let heading = roadAngle + side * (Math.PI / 2 + (rand() - 0.5) * 0.7),
      x = start[0],
      y = start[1],
      dropped = false;
    const pts = [[round1(x), round1(y)]];
    for (let step = 0; step < 8; step++) {
      heading += (rand() - 0.5) * 0.5;
      const nextX = x + Math.cos(heading) * LANE_STEP,
        nextY = y + Math.sin(heading) * LANE_STEP,
        laneStep = judgeLaneStep(c, site, [x, y], [nextX, nextY], faubourgLanes);
      if (laneStep.kind === 'drop') dropped = true;
      if (laneStep.kind === 'stop' && laneStep.point) pts.push([round1(laneStep.point[0]), round1(laneStep.point[1])]);
      if (laneStep.kind !== 'continue') break;
      x = nextX;
      y = nextY;
      pts.push([round1(x), round1(y)]);
    }
    if (dropped || pts.length <= 2) continue;
    faubourgLanes.push(pts);
    paths.push({ id: newUniqueId(), t: 'ruelle', pts, w: 0.75 });
  }
}

/**
 * Juge un pas de venelle : elle s'arrête au bord du faubourg ou avant une maison, en T sur une route ou une rue
 * qu'elle croise, et elle est abandonnée si elle coupe ou frôle une autre venelle du faubourg.
 */
function judgeLaneStep(
  c: CityGen,
  site: FaubourgSite,
  from: number[],
  to: number[],
  faubourgLanes: number[][][],
): LaneStep {
  const nearOtherLane = faubourgLanes.some((lane) => distToPolyline(to[0], to[1], lane) < LANE_MIN_SPACING);
  if (nearOtherLane || findFirstCrossing(from, to, faubourgLanes)) return { kind: 'drop' };
  if (!site.contains(to[0], to[1], 6) || laneHitsBuilding(c, from[0], from[1], to[0], to[1])) return { kind: 'stop' };
  const streets = c.paths.map((path) => path.pts).filter((pts) => !faubourgLanes.includes(pts));
  const crossing = findFirstCrossing(from, to, streets);
  return crossing ? { kind: 'stop', point: crossing } : { kind: 'continue' };
}

/** Masures serrées, orientées au hasard autour de la route (plus nombreuses dans un grand faubourg), puis un puits. */
function placeHovelsAndWell(c: CityGen, site: FaubourgSite) {
  const { addItem, isFree, rand, tryPlaceBuilding } = c,
    { faubourg: f, contains } = site;
  // Le nombre de masures suit la surface du faubourg, comparée à celle d'un faubourg de taille normale.
  const areaFactor = site.sizeScale ** 2,
    hovelAttempts = Math.round(FAUBOURG_HOVEL_ATTEMPTS * areaFactor),
    hovelMax = Math.round(FAUBOURG_MAX_HOVELS * areaFactor);
  for (let t = 0, n = 0; t < hovelAttempts && n < hovelMax; t++) {
    const a = rand() * TAU,
      d = Math.sqrt(rand()) * f.r * 1.3,
      x = f.x + Math.cos(a) * d,
      y = f.y + Math.sin(a) * d;
    if (!contains(x, y, 4)) continue;
    const type = rand() < 0.8 ? 'masure' : 'maison',
      footprint = type === 'masure' ? 8 : 11;
    if (!isFree(x, y, footprint)) continue;
    const rotation = f.a + (rand() < 0.5 ? 0 : Math.PI / 2) + (rand() - 0.5) * 0.6;
    if (tryPlaceBuilding(type, x, y, rotation, type === 'maison' ? 0.8 : 1, footprint)) n++;
  }
  for (let t = 0; t < 20; t++) {
    const x = f.x + (rand() - 0.5) * f.r,
      y = f.y + (rand() - 0.5) * f.r;
    if (contains(x, y, 10) && isFree(x, y, 7)) {
      addItem('puits', x, y, 0, 0.9, 7);
      break;
    }
  }
}

/** Champs, jardins et granges autour de la ville, arbres hors les murs et dans les jardins de la haute ville. */
export function addFieldsAndTrees(c: CityGen) {
  const {
    H,
    W,
    addItem,
    angleFromCenter,
    centerX,
    centerY,
    cityMap,
    isFree,
    organic,
    outerRadius,
    pond,
    radius,
    rand,
    shoreDistance,
    wallRadius,
  } = c;
  const isFarmlandCell = (x, y) => {
    const X = (x + 0.5) * appState.cellSize,
      Y = (y + 0.5) * appState.cellSize;
    const a = angleFromCenter(X, Y);
    return (
      Math.hypot(X - centerX, Y - centerY) > Math.max(wallRadius(a) + 22, organic ? outerRadius(a) + 10 : 0) &&
      shoreDistance(X, Y) > 10 &&
      cityMap.cells[y * W + x] !== 'd' &&
      !(pond && cityMap.cells[y * W + x] === pond.code)
    );
  };
  for (let f = 0; f < c.profile.fieldCount; f++) {
    const a = rand() * TAU,
      d = wallRadius(a) + radius * (0.2 + rand() * 0.6),
      fx = Math.floor((centerX + Math.cos(a) * d) / appState.cellSize),
      fy = Math.floor((centerY + Math.sin(a) * d) / appState.cellSize),
      fw = 3 + ((rand() * 4) | 0),
      fh = 2 + ((rand() * 3) | 0),
      code = rand() < 0.8 ? 'f' : 'k';
    for (let y = fy; y < fy + fh; y++)
      for (let x = fx; x < fx + fw; x++)
        if (x >= 0 && y >= 0 && x < W && y < H && isFarmlandCell(x, y)) cityMap.cells[y * W + x] = code;
    if (rand() < 0.4) {
      const gx = (fx - 1) * appState.cellSize,
        gy = (fy + fh / 2) * appState.cellSize;
      if (isFree(gx, gy, 20) && Math.hypot(gx - centerX, gy - centerY) > wallRadius(angleFromCenter(gx, gy)) + 20)
        c.tryPlaceBuilding('grange', gx, gy, Math.PI / 2, 1, 20);
    }
  }
  const isGrassAt = (x, y) => {
    const i = Math.floor(y / appState.cellSize) * W + Math.floor(x / appState.cellSize);
    return cityMap.cells[i] === 'g';
  };
  for (let k = 0; k < 12; k++) {
    const a = rand() * TAU,
      d = wallRadius(a) + radius * (0.15 + rand() * 0.7),
      gx = centerX + Math.cos(a) * d,
      gy = centerY + Math.sin(a) * d;
    for (let t = 0; t < 16; t++) {
      const x = gx + (rand() - 0.5) * 120,
        y = gy + (rand() - 0.5) * 120;
      if (
        Math.hypot(x - centerX, y - centerY) > wallRadius(angleFromCenter(x, y)) + 16 &&
        isGrassAt(x, y) &&
        isFree(x, y, 9)
      )
        addItem(rand() < 0.85 ? 'arbre' : 'buisson', x, y, rand() * TAU, 0.8 + rand() * 0.5, 9);
    }
  }
  for (let t = 0; t < 14; t++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.4,
      d = wallRadius(a) * (0.6 + rand() * 0.3),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d;
    if (isFree(x, y, 8)) addItem('arbre', x, y, rand() * TAU, 0.7, 8);
  }
}
