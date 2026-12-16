/**
 * city-piers
 * Génération d'une ville : les pontons du port et ce qui s'y amarre (choisis par Paul sur la planche de #120).
 * Étapes, pour chaque ponton : sa forme (droit, en T, en L ou coudé), sa tête, les navires à quai le long du
 * ponton, les barques serrées près de son pied. Puis la grue, sur le quai, au pied du plus long ponton d'un grand port.
 */
import { CRANE_JIB_END, FISHING_BOAT, ROWBOAT } from '../../../drawing/city-harbor/small-boats.js';
import type { CityGen } from './city-context.js';
import { BOAT, SHIP, drawnHalfWidthOf, placeVesselIfItFits, vesselHalfSize } from './city-vessels.js';
import { distToPolyline, newUniqueId, round1 } from '../../../core/utils/math.util.js';

/** Taille du port : petit port fluvial, port lacustre moyen ou grand port de mer. */
export type HarborSize = 'small' | 'medium' | 'large';

/** Ce que les pontons ont besoin de savoir du port. */
export interface HarborLayout {
  size: HarborSize;
  /** Points du quai, le long de la rive. */
  quay: number[][];
  /** Direction (unité) qui monte de l'eau vers la terre, en un point. */
  landwardAt: (x: number, y: number) => [number, number];
}

/** Un ponton posé : son pied sur le quai, sa direction vers le large, son premier tronçon droit. */
interface Pier {
  base: number[];
  quayIndex: number;
  directionX: number;
  directionY: number;
  /** Longueur du tronçon droit qui part du quai (tout le ponton s'il est droit). */
  straightLength: number;
  halfWidth: number;
}

/** Formes de ponton. */
type PierShape = 'straight' | 'tee' | 'ell' | 'bent';

/** Nombre de pontons : au moins, et en plus au hasard (grand port), ou fixe (port moyen, petit port). */
const LARGE_PIER_COUNT = [4, 3];
const MEDIUM_PIER_COUNT = 3;
const SMALL_PIER_COUNT = 2;
/** Longueur d'un ponton : au moins, et en plus au hasard. */
const PIER_LENGTH: Record<HarborSize, [number, number]> = { large: [70, 50], medium: [40, 25], small: [22, 0] };
/** Écart entre deux points du tracé d'un ponton. */
const PIER_POINT_SPACING = 20;
/** Épaisseur du tracé d'un ponton de grand port (les autres : 1). */
const LARGE_PIER_WIDTH = 1.2;
/** Le bout d'un ponton doit être au moins à cette profondeur. */
const PIER_END_DEPTH = 4;
/** Ponton coudé : part droite avant le coude, et angle du coude. */
const BEND_SHARE = 0.55;
const BEND_ANGLE = 0.45;
/** Tête d'un ponton en T (demi-longueur) ou en L (longueur). */
const TEE_HALF_LENGTH = 22;
const ELL_LENGTH = 30;
/** Navires à quai : nombre voulu dans un grand port (au moins, et en plus au hasard), chance par bord de ponton. */
const LARGE_HARBOR_SHIPS = [2, 3];
const MEDIUM_HARBOR_SHIP_CHANCE = 0.6;
const SHIP_PER_SIDE_CHANCE = 0.7;
/** Un navire laisse cet écart entre sa coque et le ponton, et entre ses bouts et ceux du tronçon. */
const MOORING_GAP = 3.5;
const MOORING_END_MARGIN = 6;
/** Barques au pied d'un ponton : nombre au plus, part de barques de pêche, écart entre deux barques. */
const BOATS_AT_PIER_BASE: Record<HarborSize, number> = { large: 3, medium: 3, small: 2 };
const FISHING_BOAT_SHARE = 0.35;
const BOAT_SPACING = 3;
/** Grue : décalage le long du quai depuis le pied du ponton, et rayon de son emprise. */
const CRANE_QUAY_OFFSET = 16;
const CRANE_FOOTPRINT = 9;

/** Pose les pontons du port, leurs navires et leurs barques, puis la grue d'un grand port. */
export function buildPiers(c: CityGen, harbor: HarborLayout) {
  const pierCount =
      harbor.size === 'large'
        ? LARGE_PIER_COUNT[0] + ((c.rand() * LARGE_PIER_COUNT[1]) | 0)
        : harbor.size === 'medium'
          ? MEDIUM_PIER_COUNT
          : SMALL_PIER_COUNT,
    shipsWanted = countShipsWanted(c, harbor.size),
    piers: Pier[] = [];
  let shipsPlaced = 0;
  for (let k = 0; k < pierCount; k++) {
    const quayIndex = Math.round(((k + 0.5) * (harbor.quay.length - 1)) / pierCount),
      pier = buildPier(c, harbor, quayIndex);
    if (!pier) continue;
    piers.push(pier);
    for (const side of [-1, 1])
      if (shipsPlaced < shipsWanted && c.rand() < SHIP_PER_SIDE_CHANCE && mooreShip(c, harbor.size, pier, side))
        shipsPlaced++;
    placeBoatsAtPierBase(c, harbor.size, pier);
  }
  if (harbor.size === 'large' && piers.length) placeCrane(c, harbor, piers);
}

/** Nombre de navires voulus à quai : plusieurs dans un grand port, parfois un dans un port moyen. */
function countShipsWanted(c: CityGen, size: HarborSize): number {
  if (size === 'large') return LARGE_HARBOR_SHIPS[0] + ((c.rand() * LARGE_HARBOR_SHIPS[1]) | 0);
  if (size === 'medium') return c.rand() < MEDIUM_HARBOR_SHIP_CHANCE ? 1 : 0;
  return 0;
}

/** Forme d'un ponton : variée dans un grand port, droite ou en L dans un port moyen, droite sinon. */
function choosePierShape(c: CityGen, size: HarborSize): PierShape {
  if (size === 'small') return 'straight';
  const roll = c.rand();
  if (size === 'medium') return roll < 0.6 ? 'straight' : 'ell';
  return roll < 0.3 ? 'straight' : roll < 0.6 ? 'tee' : roll < 0.85 ? 'ell' : 'bent';
}

/** Trace un ponton depuis ce point du quai, s'il finit bien dans l'eau ; renvoie le ponton posé ou null. */
function buildPier(c: CityGen, harbor: HarborLayout, quayIndex: number): Pier | null {
  const base = harbor.quay[quayIndex],
    [landwardX, landwardY] = harbor.landwardAt(base[0], base[1]),
    directionX = -landwardX,
    directionY = -landwardY,
    [minimumLength, extraLength] = PIER_LENGTH[harbor.size],
    length = minimumLength + c.rand() * extraLength,
    shape = choosePierShape(c, harbor.size),
    bendSide = c.rand() < 0.5 ? -1 : 1,
    straightLength = shape === 'bent' ? length * BEND_SHARE : length,
    points = traceStraight(base, directionX, directionY, straightLength);
  if (shape === 'bent') {
    const bendAngle = Math.atan2(directionY, directionX) + bendSide * BEND_ANGLE;
    points.push(
      ...traceStraight(
        points[points.length - 1],
        Math.cos(bendAngle),
        Math.sin(bendAngle),
        length - straightLength,
      ).slice(1),
    );
  }
  if (!isInDeepWater(c, points[points.length - 1])) return null;
  const width = harbor.size === 'large' ? LARGE_PIER_WIDTH : 1;
  c.paths.push({ id: newUniqueId(), t: 'ponton', pts: points, w: width });
  if (shape === 'tee' || shape === 'ell')
    addPierHead(c, points[points.length - 1], directionX, directionY, shape, bendSide, width);
  return { base, quayIndex, directionX, directionY, straightLength, halfWidth: drawnHalfWidthOf(c, 'ponton', width) };
}

/** Points d'un tronçon droit, tous les PIER_POINT_SPACING. */
function traceStraight(start: number[], directionX: number, directionY: number, length: number): number[][] {
  const points: number[][] = [];
  const step = Math.min(PIER_POINT_SPACING, length);
  for (let distance = 0; distance <= length + 0.01; distance += step)
    points.push([round1(start[0] + directionX * distance), round1(start[1] + directionY * distance)]);
  return points;
}

/** Le point est-il dans la carte et assez loin dans l'eau pour le bout d'un ponton ? */
function isInDeepWater(c: CityGen, [x, y]: number[]): boolean {
  const margin = PIER_POINT_SPACING / 2;
  return (
    x > margin &&
    y > margin &&
    x < c.widthPx - margin &&
    y < c.heightPx - margin &&
    c.shoreDistance(x, y) < -PIER_END_DEPTH
  );
}

/** Tête en travers du bout du ponton : centrée (T) ou d'un seul côté (L), si elle reste dans l'eau. */
function addPierHead(
  c: CityGen,
  end: number[],
  directionX: number,
  directionY: number,
  shape: PierShape,
  side: number,
  width: number,
) {
  const normalX = -directionY * side,
    normalY = directionX * side,
    [backReach, forwardReach] = shape === 'tee' ? [TEE_HALF_LENGTH, TEE_HALF_LENGTH] : [0, ELL_LENGTH],
    start = [round1(end[0] - normalX * backReach), round1(end[1] - normalY * backReach)],
    finish = [round1(end[0] + normalX * forwardReach), round1(end[1] + normalY * forwardReach)];
  if (isInDeepWater(c, start) && isInDeepWater(c, finish))
    c.paths.push({ id: newUniqueId(), t: 'ponton', pts: [start, finish], w: width });
}

/** Amarre un navire le long du tronçon droit du ponton, de ce côté, proue vers le large ; renvoie s'il est posé. */
function mooreShip(c: CityGen, size: HarborSize, pier: Pier, side: number): boolean {
  const largestVariant = size === 'large' ? 2 : 0;
  for (let variant = Math.min(largestVariant, (c.rand() * (largestVariant + 1)) | 0); variant >= 0; variant--) {
    const [halfLength, halfBeam] = vesselHalfSize({ type: SHIP, variant }),
      room = pier.straightLength - 2 * (halfLength + MOORING_END_MARGIN);
    if (room < 0) continue;
    const along = halfLength + MOORING_END_MARGIN + c.rand() * room,
      offset = side * (pier.halfWidth + halfBeam + MOORING_GAP);
    const spot = {
      type: SHIP,
      variant,
      x: pier.base[0] + pier.directionX * along - pier.directionY * offset,
      y: pier.base[1] + pier.directionY * along + pier.directionX * offset,
      angle: Math.atan2(pier.directionY, pier.directionX),
    };
    if (placeVesselIfItFits(c, spot)) return true;
  }
  return false;
}

/** Barques côte à côte près du pied du ponton, perpendiculaires à lui, proue vers le ponton. */
function placeBoatsAtPierBase(c: CityGen, size: HarborSize, pier: Pier) {
  const side = c.rand() < 0.5 ? -1 : 1,
    count = 1 + ((c.rand() * BOATS_AT_PIER_BASE[size]) | 0);
  let along = 0;
  for (let attempt = 0, placed = 0; attempt < count * 3 && placed < count; attempt++) {
    const variant = c.rand() < FISHING_BOAT_SHARE ? FISHING_BOAT : ROWBOAT,
      [halfLength, halfBeam] = vesselHalfSize({ type: BOAT, variant }),
      offset = side * (pier.halfWidth + halfLength + MOORING_GAP);
    along += halfBeam + BOAT_SPACING;
    const spot = {
      type: BOAT,
      variant,
      x: pier.base[0] + pier.directionX * along - pier.directionY * offset,
      y: pier.base[1] + pier.directionY * along + pier.directionX * offset,
      angle: Math.atan2(-pier.directionX * side, pier.directionY * side),
    };
    if (placeVesselIfItFits(c, spot)) placed++;
    along += halfBeam;
  }
}

/** Grue sur le quai, à côté du pied du plus long ponton, sa flèche tendue vers l'eau. */
function placeCrane(c: CityGen, harbor: HarborLayout, piers: Pier[]) {
  const pier = piers.reduce((longest, other) => (other.straightLength > longest.straightLength ? other : longest)),
    previous = harbor.quay[Math.max(0, pier.quayIndex - 1)],
    next = harbor.quay[Math.min(harbor.quay.length - 1, pier.quayIndex + 1)],
    tangentLength = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1,
    angle = Math.atan2(pier.directionY, pier.directionX);
  for (const side of [1, -1]) {
    const shift = (side * (CRANE_QUAY_OFFSET + pier.halfWidth)) / tangentLength,
      x = pier.base[0] + (next[0] - previous[0]) * shift,
      y = pier.base[1] + (next[1] - previous[1]) * shift;
    if (!craneFits(c, x, y, angle)) continue;
    c.addItem('grue', x, y, angle, 1, CRANE_FOOTPRINT);
    return;
  }
}

/** La grue (sa plateforme et le bout de sa flèche) ne touche-t-elle ni un ponton ni un élément déjà posé ? */
function craneFits(c: CityGen, x: number, y: number, angle: number): boolean {
  const jibTip = [x + Math.cos(angle) * CRANE_JIB_END, y + Math.sin(angle) * CRANE_JIB_END],
    piers = c.paths.filter((path) => path.t === 'ponton');
  const touchesPier = [[x, y], jibTip].some(([pointX, pointY]) =>
    piers.some(
      (path) =>
        distToPolyline(pointX, pointY, path.pts) < drawnHalfWidthOf(c, 'ponton', path.w || 1) + CRANE_FOOTPRINT / 2,
    ),
  );
  return (
    !touchesPier &&
    c.footprints.every(
      ([otherX, otherY, otherRadius]) => Math.hypot(x - otherX, y - otherY) >= otherRadius + CRANE_FOOTPRINT,
    )
  );
}
