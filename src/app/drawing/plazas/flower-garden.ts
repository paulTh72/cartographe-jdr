/**
 * flower-garden
 * Le jardin de fleurs : quatre parterres bordés de buis, dans du gravier, autour d'un vase planté.
 */
import { TAU } from '../../core/constants.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { fadeColor, vividOrPlain } from './plaza-colors.js';
import { handDrawnRound, pointBetween, polarPoint, polygonShape, rectangleAt } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

const GARDEN_SIZE = 40;
const GRAVEL_GRAINS = 60;
/** Coins d'un parterre, du plus proche au plus loin du centre du jardin. */
const BED_NEAR = 2.6;
const BED_CORNER = 9.6;
const BED_FAR = 17.8;
/** Côté du vase, le parterre est échancré en rond : rayon de l'échancrure. */
const BED_NOTCH_RADIUS = 6.4;
/** Fleurs par parterre, et largeur d'une bande de même couleur. */
const FLOWERS_PER_BED = 46;
const FLOWER_BAND = 3.4;
/** Pas de fleur plus près du centre que cette distance (comptée en x plus y) : c'est l'allée ronde. */
const NEAREST_FLOWER = 12.6;
/** Longueur et renflement d'une feuille de buis dans la bordure. */
const BOX_LEAF_LENGTH = 1.9;
const BOX_LEAF_BULGE = 0.6;
/** Vase : rayon de sa plante, dents de son feuillage, bouquets et touffes de petites feuilles. */
const VASE_PLANT_RADIUS = 3.1;
const PLANT_EDGE_POINTS = 18;
const PLANT_CLUMPS = 9;
/** Angle entre deux bouquets (en radians) : proche de l'angle d'or, ils ne s'alignent jamais. */
const CLUMP_TURN = 2.4;

/** Couleurs des bandes de fleurs. */
const flowerColors = ({ tones }: PlazaPen) =>
  vividOrPlain(
    tones,
    ['#d9788a', '#e6c657', '#f2efe6', '#a685b5', '#cf5a44'],
    [tones.stone[0], tones.wall[0], tones.tile[2]],
  );

/** Jardin de fleurs à quatre parterres. */
export function drawFlowerGarden(pen: PlazaPen) {
  const { wall, hatch, stone } = pen.tones,
    flowers = flowerColors(pen);
  pen.block(rectangleAt(0, 0, GARDEN_SIZE, GARDEN_SIZE), wall, 0.5, 1.4, 0.2);
  pen.specks(0, 0, GRAVEL_GRAINS, GARDEN_SIZE - 2, 0.24, hatch);
  for (const [sideX, sideY] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    drawFlowerBed(pen, sideX, sideY, flowers);
  pen.drum(0, 0, 5.2, stone, 0.5, 1.2);
  pen.radialJoints({ inner: 3.6, outer: 5.2, count: 12 });
  drawVasePlant(pen);
  for (let i = 0; i < 7; i++) {
    const [x, y] = polarPoint(i * 0.9, 1.8);
    pen.fillDisc(x, y, 0.5, flowers[i % 2]);
  }
}

/** Contour d'un parterre, dans le coin (sideX, sideY) du jardin. */
function bedOutline(sideX: number, sideY: number): Point[] {
  const at = (x: number, y: number): Point => [sideX * x, sideY * y],
    notch = [0.15, 0.4, 0.65].map((share) => {
      const angle = (share * Math.PI) / 1.6 + 0.05;
      return at(BED_NEAR + Math.sin(angle) * BED_NOTCH_RADIUS, BED_NEAR + Math.cos(angle) * BED_NOTCH_RADIUS);
    });
  return [
    at(BED_CORNER, BED_NEAR),
    at(BED_FAR, BED_NEAR),
    at(BED_FAR, BED_FAR),
    at(BED_NEAR, BED_FAR),
    at(BED_NEAR, BED_CORNER),
    ...notch,
  ];
}

/** Un parterre : pelouse, bandes de fleurs et bordure de buis. */
function drawFlowerBed(pen: PlazaPen, sideX: number, sideY: number, flowers: string[]) {
  const { meadow } = pen.tones,
    bed = bedOutline(sideX, sideY),
    bedShape = polygonShape(bed),
    middle: Point = [sideX * 11.6, sideY * 11.6];
  pen.castShadow(bedShape, 1.2);
  pen.fillShape(bedShape, meadow[2]);
  pen.inside(bedShape, () => {
    pen.fillPolygon(
      bed.map((point) => pointBetween(middle, point, 0.78)),
      meadow[0],
    );
    for (let i = 0; i < FLOWERS_PER_BED; i++) {
      const x = sideX * (4.4 + pen.random() * 11.8),
        y = sideY * (4.4 + pen.random() * 11.8);
      if (Math.abs(x) + Math.abs(y) < NEAREST_FLOWER) continue;
      const band = Math.floor(Math.hypot(x, y) / FLOWER_BAND) + (sideX > 0 ? 1 : 0);
      drawFlower(pen, x, y, flowers[band % flowers.length]);
    }
  });
  drawBoxHedge(pen, bed, sideX * sideY);
}

/** Une fleur à quatre pétales et sa tige. */
function drawFlower(pen: PlazaPen, x: number, y: number, color: string) {
  pen.line([x, y + 0.9], [x + pen.jitter(), y], 0.26, pen.tones.meadow[2]);
  for (let petal = 0; petal < 4; petal++) {
    const [petalX, petalY] = polarPoint((petal * TAU) / 4, 0.42, x, y);
    pen.fillDisc(petalX, petalY, 0.4, color);
  }
  pen.fillDisc(x, y, 0.22, pen.tones.ink);
}

/** Bordure de buis : une suite de feuilles arrondies, renflées vers l'extérieur du parterre. */
function drawBoxHedge(pen: PlazaPen, bed: Point[], outward: number) {
  bed.forEach((from, i) => {
    const to = bed[(i + 1) % bed.length],
      length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1,
      count = Math.max(1, Math.round(length / BOX_LEAF_LENGTH)),
      bulgeX = ((to[1] - from[1]) / length) * BOX_LEAF_BULGE * outward,
      bulgeY = (-(to[0] - from[0]) / length) * BOX_LEAF_BULGE * outward;
    for (let leaf = 0; leaf < count; leaf++) {
      const [middleX, middleY] = pointBetween(from, to, (leaf + 0.5) / count);
      pen.curve(
        [
          pointBetween(from, to, leaf / count),
          [middleX + bulgeX, middleY + bulgeY],
          pointBetween(from, to, (leaf + 1) / count),
        ],
        0.5,
        pen.tones.ink,
        0.35,
      );
    }
  });
}

/** La plante du vase : masse de feuilles, bouquets clairs et sombres, contour dentelé. */
function drawVasePlant(pen: PlazaPen) {
  const { meadow, hatch } = pen.tones,
    radius = VASE_PLANT_RADIUS,
    edge = Array.from({ length: PLANT_EDGE_POINTS }, (_, i) =>
      polarPoint((i / PLANT_EDGE_POINTS) * TAU, radius * (0.93 + pen.random() * 0.15)),
    );
  pen.castShadow(polygonShape(edge), radius * 0.32);
  pen.fillSmooth([...edge, edge[0]], meadow[1]);
  for (let i = 0; i < PLANT_CLUMPS; i++) {
    const [x, y] = polarPoint(i * CLUMP_TURN, radius * (0.16 + 0.06 * i)),
      isLit = x + y < 0;
    pen.fillSmooth(
      handDrawnRound(x, y, radius * 0.3, pen.random, 0.14, 9),
      fadeColor(meadow[isLit ? 0 : 2], isLit ? 0.4 : 0.3),
    );
    pen.curve([polarPoint(0.2, 0.7, x, y), polarPoint(0.8, 1, x, y), polarPoint(1.4, 0.7, x, y)], 0.27, hatch);
  }
  edge.forEach((from, i) => {
    const to = edge[(i + 1) % PLANT_EDGE_POINTS],
      angle = ((i + 0.5) / PLANT_EDGE_POINTS) * TAU,
      [middleX, middleY] = pointBetween(from, to, 0.5),
      heaviness = 1 + 0.4 * Math.cos(angle - Math.PI / 4);
    pen.curve([from, polarPoint(angle, radius * 0.09, middleX, middleY), to], 0.5 * heaviness, pen.tones.ink, 0.3);
  });
}
