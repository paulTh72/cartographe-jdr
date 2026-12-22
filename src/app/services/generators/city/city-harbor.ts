/**
 * city-harbor
 * Génération d'une ville : ponts, port, bateaux et marchandises.
 * Étapes du port : le quai le long de la rive, les pontons et leurs bateaux (city-piers), les entrepôts ;
 * puis les barques au mouillage, les barques échouées sur la plage et un tas de caisses près de l'eau.
 */
import { TAU } from '../../../core/constants.js';
import { distToPolyline, round1, newUniqueId } from '../../../core/utils/math.util.js';
import { BEACHED_BOAT, FISHING_BOAT, ROWBOAT } from '../../../drawing/city-harbor/small-boats.js';
import type { HarborSize } from '../../../models/city-automation.model.js';
import type { CityGen } from './city-context.js';
import { buildPiers, type HarborLayout } from './city-piers.js';
import { BEACHED, BOAT, placeVesselIfItFits } from './city-vessels.js';

/** Ponts là où les rues franchissent la rivière. */
export function addBridges(c: CityGen) {
  const { addItem, riverWidth, riverX, streets, water } = c;
  for (const s of water === 'riviere' ? streets : []) {
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i - 1],
        b = s.pts[i],
        fa = a[0] - riverX(a[1]),
        fb = b[0] - riverX(b[1]);
      if (fa * fb < 0) {
        const t = fa / (fa - fb),
          x = a[0] + (b[0] - a[0]) * t,
          y = a[1] + (b[1] - a[1]) * t;
        addItem('pont', x, y, Math.atan2(b[1] - a[1], b[0] - a[0]), 1.3 * (s.w || 1) * Math.max(1, riverWidth), 18);
      }
    }
  }
}

/** Hauteurs (en part de la carte) où l'on essaie de poser une barque sur la rivière, dans l'ordre. */
const RIVER_BOAT_HEIGHTS = [0.16, 0.84, 0.3, 0.7, 0.08, 0.92];
const RIVER_BOAT_COUNT = 2;
/** Une barque de rivière suit le courant, un peu de travers. */
const RIVER_BOAT_TILT = 0.08;

/** Deux barques sur la rivière, là où elles ne touchent ni un pont ni un ponton. */
function placeRiverBoats(c: CityGen) {
  let placed = 0;
  for (const share of RIVER_BOAT_HEIGHTS) {
    const y = c.heightPx * share,
      spot = { type: BOAT, variant: ROWBOAT, x: c.riverX(y), y, angle: Math.PI / 2 + RIVER_BOAT_TILT };
    if (placed < RIVER_BOAT_COUNT && placeVesselIfItFits(c, spot)) placed++;
  }
}

/** Le quai ne dépasse le rempart que de cette distance, au bout de la ville (en unités de dessin). */
const QUAY_MAX_DISTANCE_FROM_WALL = 60;

/** Garde le plus long morceau du quai qui longe le rempart : le quai ne file pas au-delà de la ville. */
function keepQuayAlongWall(c: CityGen, quay: number[][]) {
  if (c.profile.walls === 'none' || !c.wallPts) return;
  let best: number[][] = [],
    current: number[][] = [];
  for (const point of quay) {
    current = distToPolyline(point[0], point[1], c.wallPts) < QUAY_MAX_DISTANCE_FROM_WALL ? [...current, point] : [];
    if (current.length > best.length) best = current;
  }
  quay.splice(0, quay.length, ...best);
}

/** Port : quai de pierre le long de la rive, pontons et ce qui s'y amarre, entrepôts. */
export function buildHarbor(c: CityGen) {
  if (c.water === 'aucune') return;
  // Un hameau, un village ou un bourg n'a qu'un petit port, même au bord de la mer.
  const size: HarborSize = c.profile.hasSmallHarborOnly
      ? 'small'
      : c.water === 'mer'
        ? 'large'
        : c.water === 'lac'
          ? 'medium'
          : 'small',
    quay = traceQuay(c, size);
  if (quay.length <= 2) return;
  furnishHarbor(c, {
    size,
    quay,
    shorePointAt: (along, inland) => shorePointAt(c, along, inland),
    landwardAt: (x, y) => landwardAt(c, x, y),
  });
}

/** Là où l'on bâtit un port. */
export interface HarborSite extends HarborLayout {
  /** Point à `inland` unités de la rive côté terre, à `along` unités du milieu du quai. */
  shorePointAt: (along: number, inland: number) => number[];
}

/** Bâtit le port à cet endroit : le quai, les pontons et leurs bateaux, les entrepôts. */
export function furnishHarbor(c: CityGen, site: HarborSite) {
  c.paths.push({ id: newUniqueId(), t: 'quai', pts: site.quay, w: 1 });
  buildPiers(c, site);
  placeWarehouses(c, site);
}

/** Longueur du quai, en part du rayon de la ville, selon la taille du port. */
export const QUAY_LENGTH: Record<HarborSize, number> = { large: 1.4, medium: 0.9, small: 0.75 };
/** Écart entre deux points du quai, et sa distance à la rive (côté terre). */
export const QUAY_POINT_SPACING = 18;
export const QUAY_SHORE_DISTANCE = 9;
/** Entrepôts derrière le quai, selon la taille du port. */
const WAREHOUSE_COUNT: Record<HarborSize, number> = { large: 3, medium: 2, small: 1 };

/** Point de la rive à `inland` unités côté terre, à `along` unités du centre le long de la rive. */
function shorePointAt(c: CityGen, along: number, inland: number): number[] {
  const { centerX, centerY, lake, water } = c;
  if (water === 'lac') {
    const angle = Math.atan2(centerY - lake.y, centerX - lake.x) + along / lake.r,
      distance = c.lakeRadiusAt(angle) + inland;
    return [lake.x + Math.cos(angle) * distance, lake.y + Math.sin(angle) * distance];
  }
  const y = centerY + along;
  return [(water === 'mer' ? c.coastX(y) : c.riverX(y) - 16 * c.riverWidth) - inland, y];
}

/** Direction (unité) qui monte de l'eau vers la terre, en ce point. */
export function landwardAt(c: CityGen, x: number, y: number): [number, number] {
  const gradientX = c.shoreDistance(x + 2, y) - c.shoreDistance(x - 2, y),
    gradientY = c.shoreDistance(x, y + 2) - c.shoreDistance(x, y - 2),
    length = Math.hypot(gradientX, gradientY) || 1;
  return [gradientX / length, gradientY / length];
}

/** Points du quai le long de la rive, dans la carte et le long du rempart. */
function traceQuay(c: CityGen, size: HarborSize): number[][] {
  const quayLength = c.radius * QUAY_LENGTH[size],
    quay: number[][] = [];
  for (let along = -quayLength / 2; along <= quayLength / 2; along += QUAY_POINT_SPACING) {
    const [x, y] = shorePointAt(c, along, QUAY_SHORE_DISTANCE);
    if (x > 20 && y > 60 && x < c.widthPx - 20 && y < c.heightPx - 20) quay.push([round1(x), round1(y)]);
  }
  keepQuayAlongWall(c, quay);
  return quay;
}

/** Entrepôts derrière le quai, chacun avec ses caisses de marchandises à côté. */
function placeWarehouses(c: CityGen, { size, shorePointAt }: HarborSite) {
  const { addItem, isFree, rand } = c,
    quayLength = c.radius * QUAY_LENGTH[size];
  for (let attempt = 0, placed = 0; attempt < 80 && placed < WAREHOUSE_COUNT[size]; attempt++) {
    const along = (rand() - 0.5) * quayLength * 0.9,
      [x, y] = shorePointAt(along, 24 + rand() * 16),
      [landwardX, landwardY] = landwardAt(c, x, y);
    if (!isFree(x, y, 18)) continue;
    addItem('entrepot', x, y, Math.atan2(landwardY, landwardX) + Math.PI / 2, 1, 22);
    placed++;
    const [crateX, crateY] = shorePointAt(along + 26, 20);
    if (isFree(crateX, crateY, 9)) addItem('caisses', crateX, crateY, rand() * TAU, 1, 9);
  }
}

/**
 * Barques au mouillage sur la mer ou le lac, toutes tournées dans le vent ; barques échouées sur la plage ;
 * barques sur la rivière ; un tas de caisses près de l'eau. Après le port, pour ne toucher aucun ponton.
 */
export function addBoatsAndCrates(c: CityGen) {
  if (c.water === 'mer' || c.water === 'lac') anchorBoats(c);
  if (c.water === 'mer') beachBoats(c);
  if (c.water === 'riviere') placeRiverBoats(c);
  placeCratesNearWater(c);
}

/** Barques au mouillage : nombre sur la mer et sur le lac, profondeur (plus près, plus loin), écart entre elles. */
const ANCHORED_BOATS: Record<string, number> = { mer: 7, lac: 5 };
const ANCHORAGE_DEPTH = [24, 160];
const ANCHORED_BOAT_SPACING = 40;
/** Une barque au mouillage s'écarte au plus de cet angle de la direction du vent. */
const ANCHOR_SWING = 0.4;
/** Barques de pêche parmi les barques au mouillage. */
const ANCHORED_FISHING_SHARE = 0.4;

/** Barques au mouillage, loin des autres éléments, toutes à peu près dans la même direction : celle du vent. */
function anchorBoats(c: CityGen) {
  const { footprints, rand, shoreDistance } = c,
    windAngle = rand() * TAU;
  for (let attempt = 0, placed = 0; attempt < 300 && placed < ANCHORED_BOATS[c.water]; attempt++) {
    const x = rand() * c.widthPx,
      y = rand() * c.heightPx,
      depth = -shoreDistance(x, y);
    if (depth < ANCHORAGE_DEPTH[0] || depth > ANCHORAGE_DEPTH[1]) continue;
    if (footprints.some(([otherX, otherY]) => Math.hypot(x - otherX, y - otherY) < ANCHORED_BOAT_SPACING)) continue;
    const variant = rand() < ANCHORED_FISHING_SHARE ? FISHING_BOAT : ROWBOAT,
      angle = windAngle + (rand() - 0.5) * 2 * ANCHOR_SWING;
    if (placeVesselIfItFits(c, { type: BOAT, variant, x, y, angle })) placed++;
  }
}

/** Barques échouées sur la plage : nombre au plus, essais, distance à la ville le long de la côte. */
const BEACHED_BOAT_COUNT = 3;
const BEACHED_BOAT_ATTEMPTS = 60;
const BEACH_REACH = 1.2;
/** Une barque échouée est tirée à cette distance de l'eau (au moins, et en plus au hasard). */
const BEACHED_INLAND = [4, 5];
/** Elle s'écarte au plus de cet angle de la perpendiculaire à la côte. */
const BEACHED_TILT = 0.5;

/** Barques tirées sur le sable, proue vers la terre, le long de la côte près de la ville. */
function beachBoats(c: CityGen) {
  const { rand } = c;
  for (let attempt = 0, placed = 0; attempt < BEACHED_BOAT_ATTEMPTS && placed < BEACHED_BOAT_COUNT; attempt++) {
    const y = c.centerY + (rand() - 0.5) * 2 * c.radius * BEACH_REACH,
      x = c.coastX(y) - BEACHED_INLAND[0] - rand() * BEACHED_INLAND[1],
      [landwardX, landwardY] = landwardAt(c, x, y),
      angle = Math.atan2(landwardY, landwardX) + (rand() - 0.5) * 2 * BEACHED_TILT;
    if (placeVesselIfItFits(c, { type: BEACHED, variant: BEACHED_BOAT, x, y, angle })) placed++;
  }
}

/** Un tas de caisses près de l'eau, dans les murs. */
function placeCratesNearWater(c: CityGen) {
  const { addItem, centerX, centerY, insideWalls, isFree, radius, rand, shoreDistance } = c;
  for (let attempt = 0; attempt < (c.water === 'aucune' ? 0 : 40); attempt++) {
    const y = centerY + (rand() - 0.5) * radius,
      x = centerX + (rand() - 0.2) * radius * 1.4;
    if (shoreDistance(x, y) > 26 || shoreDistance(x, y) < 12) continue;
    if (insideWalls(x, y, 14) && isFree(x, y, 9)) {
      addItem('caisses', x, y, rand() * TAU, 1, 9);
      break;
    }
  }
}
