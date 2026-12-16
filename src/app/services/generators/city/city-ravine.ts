/**
 * city-ravine
 * Génération d'une ville bordée d'un ravin (#125, choisi par Paul sur la planche) : le ravin longe le rempart
 * sur un côté seulement, à l'opposé de l'eau, part du bord de la carte et se referme en pointe.
 * Le long du ravin, il n'y a pas de muraille : il protège la ville à sa place.
 * Étapes : tracer le ravin (après le rempart), ouvrir le rempart le long du ravin (après les portes et les tours),
 * puis à la fin poser des ponts là où les rues et les routes le franchissent, et ôter les ruelles qui le coupent.
 */
import { densify, newUniqueId, round1 } from '../../../core/utils/math.util.js';
import { RAVINE, type CityRelief } from '../../../models/city-relief.model.js';
import type { MapPath } from '../../../models/map.model.js';
import { nearestOnLine } from '../../city-relief/relief-geometry.js';
import { FORTIFICATIONS } from './city-buildings.js';
import { distanceToPond } from './city-water.js';
import type { CityGen } from './city-context.js';

/** Largeur du ravin. */
export const RAVINE_WIDTH = 38;
/** Côté du ravin (direction vue du centre) : à l'ouest, à l'opposé de l'eau qui est à l'est sur la carte de travail. */
const RAVINE_SIDE = Math.PI;
/** Le ravin longe le rempart sur cet angle de part et d'autre de son côté, et à cette distance au-dehors. */
const RAVINE_SPAN = 0.75;
const RAVINE_OFFSET = 46;
/** Pas en angle entre deux points du ravin. */
const RAVINE_ANGLE_STEP = 0.08;
/** Le ravin part du bord de la carte : on prolonge son premier bout de cette longueur. */
const RAVINE_LEAD_IN = 600;
/** Le rempart est ouvert sur cet angle de part et d'autre du côté du ravin. */
const WALL_GAP = 0.62;
/** Écart entre deux points de la ligne du ravin enregistrée. */
const RAVINE_LINE_STEP = 12;
/** Tracés que l'on garde en leur posant un pont ; les autres (ruelles, chemins) qui coupent le ravin disparaissent. */
const BRIDGED_PATH_TYPES = ['rue', 'route'];
const DROPPED_PATH_TYPES = ['ruelle', 'chemin'];
/** Un pont dépasse le ravin de cette longueur ; longueur d'un pont dessiné à l'échelle 1. */
const BRIDGE_OVERHANG = 18;
const DRAWN_BRIDGE_LENGTH = 30;
/** Emprise d'un pont, pour ne rien poser dessus. */
const BRIDGE_FOOTPRINT = 18;

/** Ligne adoucie (coins coupés trois fois), qui garde ses deux bouts. */
export function smoothLine(points: number[][]): number[][] {
  let line = points;
  for (let pass = 0; pass < 3; pass++) {
    const smoother = [line[0]];
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, ay] = line[i],
        [bx, by] = line[i + 1];
      smoother.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    smoother.push(line[line.length - 1]);
    line = smoother;
  }
  return line.map(([x, y]) => [round1(x), round1(y)]);
}

/** Une falaise ou un ravin reste à cette distance de l'eau (rivière, mer, lac, étang). */
const WATER_CLEARANCE = 12;
/** Une ligne de relief plus courte que ce nombre de points, une fois hors de l'eau, n'est pas gardée. */
const SHORTEST_RELIEF_LINE = 6;

/** Le point est-il dans l'eau ou trop près (rivière, mer, lac ou étang) ? */
function isNearWater(c: CityGen, x: number, y: number): boolean {
  return c.shoreDistance(x, y) < WATER_CLEARANCE || (!!c.pond && distanceToPond(c.pond, x, y) < WATER_CLEARANCE);
}

/**
 * Le plus long morceau de la ligne hors de l'eau : une falaise ou un ravin s'arrête au bord de l'eau au lieu
 * d'y entrer (il faudrait sinon une cascade). `reach` : la paroi descend de cette distance du côté `side`
 * de la ligne, elle doit rester hors de l'eau elle aussi. Renvoie null s'il ne reste presque rien.
 */
export function longestPieceOffWater(c: CityGen, line: number[][], reach: number, side: number): number[][] | null {
  let best: number[][] = [],
    piece: number[][] = [];
  line.forEach((point, i) => {
    const next = line[Math.min(line.length - 1, i + 1)],
      previous = line[Math.max(0, i - 1)],
      length = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1,
      footX = point[0] + (-(next[1] - previous[1]) / length) * reach * side,
      footY = point[1] + ((next[0] - previous[0]) / length) * reach * side;
    if (isNearWater(c, point[0], point[1]) || isNearWater(c, footX, footY)) piece = [];
    else {
      piece.push(point);
      if (piece.length > best.length) best = piece;
    }
  });
  return best.length >= SHORTEST_RELIEF_LINE ? best : null;
}

/** Trace la ligne du ravin le long du rempart, du côté opposé à l'eau. */
export function traceRavine(c: CityGen) {
  const relief = c.relief;
  if (!relief || relief.kind !== RAVINE) return;
  const points: number[][] = [];
  for (let angle = RAVINE_SIDE - RAVINE_SPAN; angle <= RAVINE_SIDE + RAVINE_SPAN; angle += RAVINE_ANGLE_STEP) {
    const distance = c.wallRadius(angle) + RAVINE_OFFSET;
    points.push([c.centerX + Math.cos(angle) * distance, c.centerY + Math.sin(angle) * distance]);
  }
  const [first, second] = points,
    length = Math.hypot(first[0] - second[0], first[1] - second[1]) || 1,
    leadIn = [
      first[0] + ((first[0] - second[0]) / length) * RAVINE_LEAD_IN,
      first[1] + ((first[1] - second[1]) / length) * RAVINE_LEAD_IN,
    ];
  const line = densify(smoothLine([leadIn, ...points]), RAVINE_LINE_STEP),
    offOneSide = longestPieceOffWater(c, line, relief.size / 2, 1),
    offWater = offOneSide && longestPieceOffWater(c, offOneSide, relief.size / 2, -1);
  // Un ravin presque tout entier dans l'eau n'est pas gardé : la ville reste plate.
  if (offWater) relief.line = offWater;
  else c.relief = null;
}

/** La direction d'un point est-elle dans l'ouverture du rempart le long du ravin ? */
function isInWallGap(c: CityGen, x: number, y: number): boolean {
  return c.angleDiff(c.angleFromCenter(x, y), RAVINE_SIDE) < WALL_GAP;
}

/** Ouvre l'enceinte le long du ravin : murs, tours et portes ôtés de l'ouverture, une tour à chaque bout du mur. */
export function openWallAlongRavine(c: CityGen) {
  if (!c.relief || c.relief.kind !== RAVINE || c.profile.walls === 'none') return;
  const fortification = FORTIFICATIONS[c.profile.walls],
    kept = c.cityMap.objs.filter(
      (item) => !((item.t === fortification.tower || item.t === fortification.gate) && isInWallGap(c, item.x, item.y)),
    );
  c.cityMap.objs.splice(0, c.cityMap.objs.length, ...kept);
  const walls = c.paths.filter((path) => path.t === 'rempart' || path.t === 'palissade'),
    others = c.paths.filter((path) => !walls.includes(path));
  const pieces = walls.flatMap((wall) => splitWallAtGap(c, wall));
  c.paths.splice(0, c.paths.length, ...others, ...pieces);
  for (const piece of pieces)
    for (const [x, y] of [piece.pts[0], piece.pts[piece.pts.length - 1]])
      c.addItem(fortification.tower, x, y, 0, fortification.towerScale, fortification.towerFootprint);
}

/** Les morceaux d'une enceinte (boucle fermée) hors de l'ouverture du ravin. */
function splitWallAtGap(c: CityGen, wall: MapPath): MapPath[] {
  const loop = densify(wall.pts, 4).slice(0, -1),
    gapStart = loop.findIndex(([x, y]) => isInWallGap(c, x, y));
  if (gapStart < 0) return [wall];
  // On part d'un point de l'ouverture : aucun morceau ne fait le tour de la boucle.
  const ordered = [...loop.slice(gapStart), ...loop.slice(0, gapStart)],
    pieces: number[][][] = [];
  let piece: number[][] = [];
  for (const point of ordered) {
    if (isInWallGap(c, point[0], point[1])) {
      if (piece.length > 1) pieces.push(piece);
      piece = [];
    } else piece.push(point);
  }
  if (piece.length > 1) pieces.push(piece);
  return pieces.map((pts, index) => ({ ...wall, id: index ? newUniqueId() : wall.id, pts }));
}

/** Ponts sur le ravin là où passent les rues et les routes ; les ruelles et les chemins qui le coupent disparaissent. */
export function bridgeRavineCrossings(c: CityGen, relief: CityRelief) {
  const half = relief.size / 2,
    crossesRavine = (path: MapPath) =>
      path.pts.length > 1 && densify(path.pts, 3).some(([x, y]) => nearestOnLine(relief.line, x, y).distance < half);
  const kept = c.paths.filter((path) => !(DROPPED_PATH_TYPES.includes(path.t) && crossesRavine(path)));
  c.paths.splice(0, c.paths.length, ...kept);
  for (const path of c.paths) {
    if (!BRIDGED_PATH_TYPES.includes(path.t)) continue;
    const points = densify(path.pts, 2);
    for (let i = 0; i < points.length - 1; i++) {
      const here = nearestOnLine(relief.line, points[i][0], points[i][1]),
        next = nearestOnLine(relief.line, points[i + 1][0], points[i + 1][1]);
      if (here.side === next.side || here.distance > half) continue;
      const angle = Math.atan2(points[i + 1][1] - points[i][1], points[i + 1][0] - points[i][0]),
        scale = round1((relief.size + BRIDGE_OVERHANG) / DRAWN_BRIDGE_LENGTH);
      c.addItem('pont', points[i][0], points[i][1], angle, scale, BRIDGE_FOOTPRINT);
    }
  }
}
