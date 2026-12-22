/**
 * world-water-shapes
 * Génération du monde, les mesures de l'eau qui servent à placer ses noms : distance à la terre,
 * baies fermées sur plusieurs côtés (golfes), passages étroits entre deux rives (détroits),
 * et la place qu'un nom prend sur l'eau. Aucun tirage au hasard.
 */
import { isWater } from '../../../models/terrain.model.js';
import type { WorldGen } from './world-context.js';

/** Directions regardées autour d'une case d'eau : seize, tous les 22,5 degrés. */
const RAY_DIRECTIONS: [number, number][] = Array.from({ length: 16 }, (_, k) => [
  Math.cos((k * Math.PI) / 8),
  Math.sin((k * Math.PI) / 8),
]);
/** Un golfe est fermé par la terre dans au moins tant des seize directions… */
const GULF_MIN_CLOSED_DIRECTIONS = 11;
/** … à moins de tant de cases de référence. */
const GULF_REACH = 14;
/** Un détroit fait au plus tant de cases de référence de large, d'une rive à l'autre… */
const STRAIT_MAX_WIDTH = 4;
/** … et l'eau s'ouvre sur au moins tant de cases de référence de chaque côté du passage. */
const STRAIT_MIN_OPENING = 5;
/** Les deux rives d'un détroit sont deux terres d'au moins tant de cases de référence : pas un simple îlot. */
const STRAIT_MIN_SHORE_AREA = 30;
/** Largeur moyenne d'une lettre écrite à la plume, en part de la taille du texte. */
const LETTER_WIDTH_SHARE = 0.5;
/** Écart d'angle négligeable (les directions sont calculées en nombres à virgule), en radians. */
const ANGLE_TOLERANCE = 1e-6;
/** Un nom posé sur l'eau doit y tenir sur tant de sa hauteur, de part et d'autre de sa ligne. */
const LABEL_HALF_HEIGHT_SHARE = 0.3;

/** Un passage étroit : sa largeur en cases, et l'angle (en radians) du chenal, où s'écrira le nom. */
export interface StraitShape {
  width: number;
  channelAngle: number;
}

/** Pour chaque case, le nombre de pas (sans diagonale) jusqu'à la terre la plus proche. */
export function measureDistanceToLand(c: WorldGen): Int32Array {
  const { width, height, cells } = c;
  const distance = new Int32Array(width * height).fill(-1),
    queue: number[] = [];
  for (let i = 0; i < width * height; i++)
    if (!isWater(cells[i])) {
      distance[i] = 0;
      queue.push(i);
    }
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k],
      x = i % width,
      y = (i / width) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nextX = x + dx,
        nextY = y + dy;
      if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height) continue;
      const j = nextY * width + nextX;
      if (distance[j] < 0) {
        distance[j] = distance[i] + 1;
        queue.push(j);
      }
    }
  }
  return distance;
}

/** La case à `step` pas de la case `i` dans la direction (dx, dy), ou -1 hors de la carte. */
function cellAlong(c: WorldGen, i: number, dx: number, dy: number, step: number): number {
  const x = Math.round((i % c.width) + dx * step),
    y = Math.round(((i / c.width) | 0) + dy * step);
  return x < 0 || y < 0 || x >= c.width || y >= c.height ? -1 : y * c.width + x;
}

/** Nombre de cases à parcourir depuis la case `i` dans la direction (dx, dy) avant la terre ; Infinity si l'eau continue. */
function stepsToLand(c: WorldGen, i: number, dx: number, dy: number, maxSteps: number): number {
  for (let step = 1; step <= maxSteps; step++) {
    const cell = cellAlong(c, i, dx, dy, step);
    if (cell < 0) return Infinity;
    if (!isWater(c.cells[cell])) return step;
  }
  return Infinity;
}

/** Les terres d'un seul tenant : le numéro de la terre de chaque case (-1 sur l'eau), et la taille de chaque terre. */
export interface Landmasses {
  landmassOfCell: Int32Array;
  areaOfLandmass: number[];
}

/** Repère les terres d'un seul tenant (îles, continents) de la carte. */
export function findLandmasses(c: Pick<WorldGen, 'width' | 'height' | 'cells'>): Landmasses {
  const { width, height, cells } = c,
    landmassOfCell = new Int32Array(width * height).fill(-1),
    areaOfLandmass: number[] = [];
  for (let start = 0; start < cells.length; start++) {
    if (landmassOfCell[start] >= 0 || isWater(cells[start])) continue;
    const landmass = areaOfLandmass.length,
      queue = [start];
    landmassOfCell[start] = landmass;
    for (let k = 0; k < queue.length; k++) {
      const x = queue[k] % width,
        y = (queue[k] / width) | 0;
      for (const [nextX, nextY] of [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ]) {
        const j = nextY * width + nextX;
        if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height) continue;
        if (landmassOfCell[j] >= 0 || isWater(cells[j])) continue;
        landmassOfCell[j] = landmass;
        queue.push(j);
      }
    }
    areaOfLandmass.push(queue.length);
  }
  return { landmassOfCell, areaOfLandmass };
}

/** Vrai si la case d'eau `i` est au fond d'une baie : la terre la ferme dans la plupart des directions. */
export function isInsideGulf(c: WorldGen, i: number): boolean {
  const reach = GULF_REACH * c.scale;
  let closedDirections = 0;
  for (const [dx, dy] of RAY_DIRECTIONS) if (stepsToLand(c, i, dx, dy, reach) < Infinity) closedDirections++;
  return closedDirections >= GULF_MIN_CLOSED_DIRECTIONS;
}

/**
 * Le passage le plus étroit qui passe par la case d'eau `i`, s'il est assez étroit pour être un détroit ; sinon null.
 * Ses deux rives sont deux terres distinctes et plus grandes qu'un îlot.
 */
export function measureStrait(c: WorldGen, i: number, landmasses: Landmasses): StraitShape | null {
  const maxWidth = STRAIT_MAX_WIDTH * c.scale,
    opening = STRAIT_MIN_OPENING * c.scale;
  let narrowest: StraitShape | null = null;
  // une demi-couronne suffit : chaque direction est regardée avec son opposée
  for (const [dx, dy] of RAY_DIRECTIONS.slice(0, 8)) {
    const forward = stepsToLand(c, i, dx, dy, maxWidth),
      backward = stepsToLand(c, i, -dx, -dy, maxWidth),
      width = forward + backward;
    if (width > maxWidth || (narrowest && width >= narrowest.width)) continue;
    if (!areTwoLargeShores(c, landmasses, cellAlong(c, i, dx, dy, forward), cellAlong(c, i, -dx, -dy, backward)))
      continue;
    // le chenal file en travers des deux rives, et s'ouvre sur l'eau libre des deux côtés
    if (stepsToLand(c, i, -dy, dx, opening) < Infinity || stepsToLand(c, i, dy, -dx, opening) < Infinity) continue;
    narrowest = { width, channelAngle: uprightAngle(Math.atan2(dx, -dy)) };
  }
  return narrowest;
}

/** Vrai si les deux cases de rive sont sur deux terres différentes, chacune plus grande qu'un îlot. */
function areTwoLargeShores(c: WorldGen, landmasses: Landmasses, shore: number, otherShore: number): boolean {
  const { landmassOfCell, areaOfLandmass } = landmasses,
    landmass = landmassOfCell[shore],
    otherLandmass = landmassOfCell[otherShore],
    minArea = STRAIT_MIN_SHORE_AREA * c.scale * c.scale;
  if (landmass < 0 || otherLandmass < 0 || landmass === otherLandmass) return false;
  return areaOfLandmass[landmass] >= minArea && areaOfLandmass[otherLandmass] >= minArea;
}

/** L'angle ramené entre -90 (compris) et +90 degrés : un nom ne s'écrit pas la tête en bas. */
function uprightAngle(angle: number): number {
  // un nom vertical se lit de bas en haut, comme sur les cartes imprimées
  if (angle >= Math.PI / 2 - ANGLE_TOLERANCE) return angle - Math.PI;
  if (angle < -Math.PI / 2 - ANGLE_TOLERANCE) return angle + Math.PI;
  return angle;
}

/** Longueur approchée d'un nom écrit à la plume, en pixels, lettres espacées comprises. */
export function estimateLabelLength(text: string, size: number, letterSpacing: number): number {
  return text.length * size * (LETTER_WIDTH_SHARE + letterSpacing);
}

/** Vrai si un nom de `length` × `size` pixels, centré en (x, y) et tourné de `angle`, tient tout entier sur l'eau. */
export function labelFitsOnWater(
  c: WorldGen,
  x: number,
  y: number,
  angle: number,
  length: number,
  size: number,
): boolean {
  const { width, height, cells, cellSize } = c,
    alongX = Math.cos(angle),
    alongY = Math.sin(angle),
    halfHeight = size * LABEL_HALF_HEIGHT_SHARE;
  for (let along = -length / 2; along <= length / 2; along += cellSize / 2)
    for (const across of [-halfHeight, 0, halfHeight]) {
      const column = Math.floor((x + along * alongX - across * alongY) / cellSize),
        row = Math.floor((y + along * alongY + across * alongX) / cellSize);
      if (column < 0 || row < 0 || column >= width || row >= height) return false;
      if (!isWater(cells[row * width + column])) return false;
    }
  return true;
}
