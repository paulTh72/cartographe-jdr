/**
 * water-basins
 * L'eau des places plus modestes : le long miroir d'eau à nénuphars, et le puits couvert d'un petit toit.
 */
import { TAU } from '../../core/constants.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { blendColors, fadeColor, shadeColor, vividOrPlain } from './plaza-colors.js';
import { discShape, polarPoint, polygonShape, rectangleAt } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

/** Miroir d'eau : longueur, largeur, et épaisseur de sa margelle. */
const POOL_WIDTH = 54;
const POOL_HEIGHT = 20;
const POOL_RIM = 2.5;
/** Largeur de l'ombre que la margelle jette sur l'eau. */
const POOL_INNER_SHADOW = 1.9;
/** Position des trois jets le long du bassin. */
const POOL_JETS = [-14, 0, 14];
/** Nénuphars : position et rayon. Les plus grands portent une fleur. */
const WATER_LILIES = [
  [-21, 4.4, 1.5],
  [-18.6, 5.6, 1.1],
  [21, -4, 1.4],
  [20, 4.8, 1.6],
  [7, 5.3, 1.3],
  [-7.5, -5, 1.2],
];
const FLOWERING_LILY_RADIUS = 1.35;
/** Toit du puits : hauteur du faîtage, demi-longueur, et nombre de brins de chaume dessinés. */
const WELL_RIDGE_Y = -3.6;
const WELL_ROOF_HALF_LENGTH = 12;
const THATCH_STRANDS = 34;
/** Seau posé à côté du puits. */
const BUCKET: Point = [11.6, 6.6];

/** Miroir d'eau : long bassin, margelle, nénuphars et jets. */
export function drawReflectingPool(pen: PlazaPen) {
  const { stone, water } = pen.tones,
    basin = rectangleAt(0, 0, POOL_WIDTH - POOL_RIM * 2, POOL_HEIGHT - POOL_RIM * 2),
    basinShape = polygonShape(basin);
  pen.block(rectangleAt(0, 0, POOL_WIDTH, POOL_HEIGHT), stone, 0.6, 1.8);
  drawPoolJoints(pen);
  pen.fillShape(basinShape, water[1]);
  pen.inside(basinShape, () => drawPoolWater(pen));
  pen.outline(basin, 0.5);
  for (const x of POOL_JETS) {
    pen.ripples(x, 0, 1.4, 4.6, 6);
    pen.drum(x, 0, 1.3, stone, 0.4);
    for (let i = 0; i < 7; i++) {
      const angle = (i * TAU) / 7;
      pen.curve([[x, 0], polarPoint(angle, 1.6, x), polarPoint(angle, 3, x)], 0.45, water[0], 0.2);
    }
  }
  for (const [x, y, radius] of WATER_LILIES) drawWaterLily(pen, x, y, radius);
}

/** Joints des dalles de la margelle. */
function drawPoolJoints(pen: PlazaPen) {
  const { hatch } = pen.tones,
    right = POOL_WIDTH / 2,
    bottom = POOL_HEIGHT / 2;
  for (let i = 1; i < 13; i++)
    for (const side of [-1, 1]) {
      const x = -right + (i * POOL_WIDTH) / 13;
      pen.line(
        [x + pen.random() * 0.8, side * bottom],
        [x + pen.random() * 0.8, side * (bottom - POOL_RIM)],
        0.28,
        hatch,
      );
    }
  for (let i = 1; i < 5; i++)
    for (const side of [-1, 1]) {
      const y = -bottom + (i * POOL_HEIGHT) / 5;
      pen.line([side * right, y], [side * (right - POOL_RIM), y + pen.random() * 0.4], 0.28, hatch);
    }
}

/** L'ombre de la margelle sur l'eau, puis les vaguelettes. */
function drawPoolWater(pen: PlazaPen) {
  const { water } = pen.tones,
    right = POOL_WIDTH / 2,
    bottom = POOL_HEIGHT / 2,
    inner = POOL_RIM + POOL_INNER_SHADOW,
    shadow: Point[] = [
      [-right, -bottom],
      [right, -bottom],
      [right, -bottom + inner],
      [-right + inner, -bottom + inner],
      [-right + inner, bottom],
      [-right, bottom],
    ];
  pen.fillPolygon(shadow, fadeColor(water[2], 0.55));
  for (let i = 0; i < 26; i++) {
    const x = -23 + pen.random() * 44,
      y = -6 + pen.random() * 13,
      length = 1.6 + pen.random() * 2.6;
    pen.curve(
      [
        [x, y],
        [x + length / 2, y - 0.5],
        [x + length, y],
        [x + length * 1.4, y + 0.3],
      ],
      0.36,
      i % 3 ? water[0] : water[2],
      0.1,
    );
  }
}

/** Un nénuphar : feuille ronde entaillée, et sa fleur s'il est grand. */
function drawWaterLily(pen: PlazaPen, x: number, y: number, radius: number) {
  const { context: c, tones } = pen;
  c.beginPath();
  c.moveTo(x, y);
  c.arc(x, y, radius, 0.5, TAU - 0.1);
  c.closePath();
  c.fillStyle = tones.meadow[1];
  c.fill();
  pen.ring(x, y, radius, 0.32, tones.ink, 0.5, TAU - 0.6);
  pen.line([x, y], [x - radius * 0.7, y - radius * 0.4], 0.22, tones.meadow[2]);
  if (radius <= FLOWERING_LILY_RADIUS) return;
  for (let petal = 0; petal < 5; petal++) {
    const [petalX, petalY] = polarPoint((petal * TAU) / 5, 0.42, x, y);
    pen.fillDisc(petalX, petalY, 0.36, vividOrPlain(tones, '#f1c4cc', tones.stone[0]));
  }
}

/** Puits couvert d'un petit toit de chaume, treuil et seau. */
export function drawCoveredWell(pen: PlazaPen) {
  const { stone, water, opening } = pen.tones,
    mouth = discShape(0, 0, 5.8);
  pen.drum(0, 0, 13.5, stone, 0.4, 1.2);
  pen.radialJoints({ inner: 10.6, outer: 13.5, count: 20 });
  pen.drum(0, 0, 8.6, [stone[0], stone[0], stone[2]], 0.65, 2);
  pen.radialJoints({ inner: 6, outer: 8.6, count: 15 });
  pen.fillShape(mouth, opening);
  pen.inside(mouth, () => {
    pen.fillDisc(0.7, 0.9, 5.2, water[2]);
    pen.ripples(0.8, 1, 1, 4.6, 6);
  });
  pen.ring(0, 0, 5.8, 0.5);
  drawWellRoof(pen);
  drawBucket(pen);
}

/** Le toit à deux pans du puits, son chaume et sa poutre faîtière. */
function drawWellRoof(pen: PlazaPen) {
  const { thatch, beam } = pen.tones,
    end = WELL_ROOF_HALF_LENGTH,
    roof = rectangleAt(0, -3.4, end * 2, 8.4);
  pen.castShadow(polygonShape(roof), 3.4);
  pen.fillPolygon([roof[0], roof[1], [end, WELL_RIDGE_Y], [-end, WELL_RIDGE_Y]], shadeColor(thatch[1], 0.1));
  pen.fillPolygon(
    [[-end, WELL_RIDGE_Y], [end, WELL_RIDGE_Y], roof[2], roof[3]],
    blendColors(thatch[1], thatch[2], 0.35),
  );
  for (let i = 0; i < THATCH_STRANDS; i++) {
    const x = -11.6 + i * 0.7 + pen.random() * 0.3,
      isUpperSide = i % 2 === 1,
      start: Point = [x, WELL_RIDGE_Y + (isUpperSide ? -0.6 : 0.6) + pen.random() * 0.6],
      endX = x + pen.jitter(0.7),
      endY = isUpperSide ? -7.4 + pen.random() * 0.5 : 0.6 - pen.random() * 0.5;
    pen.line(start, [endX, endY], 0.3, thatch[2]);
  }
  pen.outline(roof, 0.6);
  pen.line([-end - 0.6, WELL_RIDGE_Y], [end + 0.6, WELL_RIDGE_Y], 0.95, beam, 0.004);
  for (let i = 0; i < 6; i++) pen.line([-10 + i * 4, -4.5], [-9.2 + i * 4, -2.7], 0.4);
}

/** Le seau plein d'eau et sa corde. */
function drawBucket(pen: PlazaPen) {
  const [x, y] = BUCKET;
  pen.drum(x, y, 2, pen.tones.wood, 0.45, 1);
  pen.fillDisc(x, y, 1.3, pen.tones.water[1]);
  pen.ring(x, y, 1.35, 0.3);
  pen.curve(
    [
      [x - 1.6, y - 1.2],
      [x, y + 1],
      [x + 1.8, y + 1],
    ],
    0.36,
  );
}
