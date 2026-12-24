/**
 * enclosed-garden
 * Le jardin clos : une haie irrégulière autour de l'herbe, deux allées de gravier qui se croisent à un bassin, et un
 * massif de fleurs dans chaque quart. Tout s'adapte à la forme du jardin.
 * Étapes : choisir le milieu et les allées, peindre l'herbe et les allées, planter les massifs, poser le bassin et la haie.
 */
import { distToPolyline } from '../../core/utils/math.util.js';
import { fadeColor, vividOrPlain } from '../plazas/plaza-colors.js';
import { handDrawnRound, polygonShape } from '../plazas/plaza-geometry.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { drawBreachBush } from '../wall-breaches/breach-plants.js';
import { drawFlower, drawHedge, flowerColors, soilColor } from './garden-plants.js';
import { clearanceIn, frameOf } from './garden-shape.js';

/** Écart entre deux points essayés pour le milieu du jardin et ses massifs. */
const TRIAL_STEP = 2;
/** Le bassin et le rond de gravier tiennent si le milieu est au moins à cette distance de la haie. */
const SMALLEST_CENTER_CLEARANCE = 12;
/** Allées : du milieu (0) au bord du jardin (1), et leur écart à la ligne droite. */
const PATH_WAVES = [
  [0.3, -1],
  [0.65, 3],
  [1.1, -2],
];
const PATH_WIDTH = 4.8;
const PATH_EDGE = 0.4;
const ROUND_RADIUS = 7;
const GRAVEL_PER_STEP = 9;
/** Bassin : margelle et eau. */
const BASIN_RADIUS = 3.8;
const WATER_RADIUS = 2.4;
/** Un massif laisse cette place à la haie et à l'allée ; il est au moins aussi large, au plus aussi haut et allongé. */
const BED_MARGIN = 2.4;
const SMALLEST_BED = 2.6;
const TALLEST_BED = 8;
const LONGEST_BED_SHARE = 1.9;
const HEDGE_WIDTH = 1.9;

/** Un massif : son milieu, ses demi-largeur et demi-hauteur. */
interface FlowerBed {
  center: Point;
  radiusX: number;
  radiusY: number;
}

/** Points d'une grille qui couvre le contour. */
function trialPoints(outline: Point[]): Point[] {
  const { left, right, top, bottom } = frameOf(outline),
    points: Point[] = [];
  for (let y = top; y <= bottom; y += TRIAL_STEP) for (let x = left; x <= right; x += TRIAL_STEP) points.push([x, y]);
  return points;
}

/** Le milieu du jardin : assez loin de la haie, et le plus au centre possible. Null si le jardin est trop étroit. */
export function centerOfGarden(outline: Point[]): Point | null {
  const { left, right, top, bottom } = frameOf(outline),
    fromMiddle = ([x, y]: Point) => Math.hypot(x - (left + right) / 2, y - (top + bottom) / 2),
    places = trialPoints(outline).filter((point) => clearanceIn(outline, point) >= SMALLEST_CENTER_CLEARANCE);
  if (!places.length) return null;
  return places.reduce((best, point) => (fromMiddle(point) < fromMiddle(best) ? point : best));
}

/** Les deux allées, qui passent par le milieu et dépassent du jardin. */
function gardenPaths(outline: Point[], [x, y]: Point): Point[][] {
  const { left, right, top, bottom } = frameOf(outline),
    branch = (reach: number, bend: number, isAcross: boolean) =>
      PATH_WAVES.map(([share, wave]): Point =>
        isAcross ? [x + reach * share, y + bend * wave] : [x + bend * wave, y + reach * share],
      ),
    pathBetween = (before: number, after: number, isAcross: boolean) => [
      ...branch(before, 1, isAcross).reverse(),
      [x, y] as Point,
      ...branch(after, -1, isAcross),
    ];
  return [pathBetween(left - x, right - x, true), pathBetween(top - y, bottom - y, false)];
}

/** Trait large et souple qui suit les points. */
function strokePath({ context }: PlazaPen, points: Point[], width: number, color: string) {
  context.beginPath();
  context.moveTo(...points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i],
      [nextX, nextY] = points[i + 1];
    context.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
  }
  context.lineTo(...points.at(-1));
  context.lineWidth = width;
  context.lineJoin = context.lineCap = 'round';
  context.strokeStyle = color;
  context.stroke();
}

/** Allées de gravier et rond du milieu, bordés d'un trait. */
function layPaths(pen: PlazaPen, paths: Point[][], center: Point) {
  const { tones } = pen;
  for (const [edge, color] of [
    [2 * PATH_EDGE, tones.ink],
    [0, tones.wall[1]],
  ] as [number, string][]) {
    const opacity = edge ? 0.55 : 1;
    for (const path of paths) strokePath(pen, path, PATH_WIDTH + edge, fadeColor(color, opacity));
    pen.fillDisc(...center, ROUND_RADIUS + edge / 2, edge ? fadeColor(color, opacity) : color);
  }
  for (const path of paths)
    path.slice(1).forEach(([toX, toY], i) => {
      const [fromX, fromY] = path[i];
      for (let grain = 0; grain < GRAVEL_PER_STEP; grain++) {
        const share = pen.random();
        pen.fillDisc(
          fromX + (toX - fromX) * share + pen.jitter(3),
          fromY + (toY - fromY) * share + pen.jitter(3),
          0.25,
          tones.hatch,
        );
      }
    });
}

/** Le plus grand massif qui tient dans chaque quart du jardin, s'il y en a un. */
function flowerBeds(outline: Point[], paths: Point[][], center: Point): FlowerBed[] {
  const freeAround = ([x, y]: Point) =>
      Math.min(
        clearanceIn(outline, [x, y]) - HEDGE_WIDTH / 2,
        Math.hypot(x - center[0], y - center[1]) - ROUND_RADIUS,
        ...paths.map((path) => distToPolyline(x, y, path) - PATH_WIDTH / 2),
      ) -
      BED_MARGIN / 2,
    places = trialPoints(outline)
      .map((point) => ({ point, free: freeAround(point) }))
      .filter(({ free }) => free >= SMALLEST_BED),
    beds: FlowerBed[] = [];
  for (const sideX of [-1, 1])
    for (const sideY of [-1, 1]) {
      const quarter = places.filter(
        ({ point }) => (point[0] - center[0]) * sideX > 0 && (point[1] - center[1]) * sideY > 0,
      );
      if (!quarter.length) continue;
      const possibleBeds = quarter.map(({ point, free }) => bedAt(point, free, freeAround));
      beds.push(possibleBeds.reduce((best, bed) => (sizeOf(bed) > sizeOf(best) ? bed : best)));
    }
  return beds;
}

const sizeOf = ({ radiusX, radiusY }: FlowerBed) => radiusX * radiusY;

/** Un massif centré ici, allongé tant que ses deux bouts restent libres. */
function bedAt(center: Point, free: number, freeAround: (point: Point) => number): FlowerBed {
  const radiusY = Math.min(TALLEST_BED, free),
    isFree = (reach: number) =>
      [-1, 1].every((side) => freeAround([center[0] + side * (reach - radiusY / 2), center[1]]) >= radiusY / 2);
  let radiusX = radiusY;
  while (radiusX < radiusY * LONGEST_BED_SHARE && isFree(radiusX + 1)) radiusX++;
  return { center, radiusX, radiusY };
}

/** Un massif : la terre, des fleurs d'une couleur au bord et d'une autre au milieu, et son contour. */
function plantBed(pen: PlazaPen, { center: [x, y], radiusX, radiusY }: FlowerBed, colorShift: number) {
  const colors = flowerColors(pen),
    edge = handDrawnRound(0, 0, 1, pen.random, 0.12, 12).map(([across, down]): Point => [
      x + across * radiusX,
      y + down * radiusY,
    ]);
  pen.fillSmooth(edge, fadeColor(soilColor(pen), 0.85));
  for (let down = -radiusY + 1.3; down < radiusY - 0.6; down += 2.6)
    for (let across = -radiusX + 1.4; across < radiusX - 0.8; across += 2.8) {
      const flowerX = across + pen.jitter(0.9),
        flowerY = down + pen.jitter(0.7);
      if (Math.hypot(flowerX / (radiusX - 1), flowerY / (radiusY - 0.8)) > 1) continue;
      const isAtEdge = Math.hypot(flowerX / radiusX, flowerY / radiusY) > 0.62,
        color = colors[(colorShift + (isAtEdge ? 0 : 2)) % colors.length];
      drawFlower(pen, [x + flowerX, y + flowerY], 1.2 + pen.random() * 0.25, color);
    }
  pen.curve(edge, 0.5, fadeColor(pen.tones.ink, 0.7), 0.8);
}

function drawBasin(pen: PlazaPen, [x, y]: Point) {
  const { tones } = pen;
  pen.drum(x, y, BASIN_RADIUS, tones.stone, 0.5, 1.2);
  pen.placed(x, y, 0, () => pen.radialJoints({ inner: WATER_RADIUS, outer: BASIN_RADIUS, count: 11 }));
  pen.drum(x, y, WATER_RADIUS, tones.water, 0.4);
}

/** Dessine un jardin clos dans ce contour, autour du milieu trouvé par `centerOfGarden`. */
export function drawEnclosedGarden(pen: PlazaPen, outline: Point[], center: Point) {
  const shape = polygonShape(outline),
    paths = gardenPaths(outline, center),
    beds = flowerBeds(outline, paths, center);
  pen.fillShape(shape, fadeColor(vividOrPlain(pen.tones, '#a5c274', pen.tones.meadow[0]), 0.9));
  pen.shade(shape, pen.tones.ink, 0.1);
  pen.inside(shape, () => layPaths(pen, paths, center));
  const firstColor = Math.floor(pen.random() * 5);
  beds.forEach((bed, i) => plantBed(pen, bed, firstColor + i));
  drawBasin(pen, center);
  drawHedge(pen, outline, HEDGE_WIDTH);
  for (const share of [0.12, 0.45, 0.8]) {
    const [x, y] = outline[Math.floor(outline.length * share)];
    drawBreachBush(pen, [x, y], 2.8 + pen.random() * 0.8);
  }
}
