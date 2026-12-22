/**
 * layered-conifers
 * Les conifères de l'aquarelle (petits coups de pinceau) et du pirate (branches dentelées à l'encre) : trois étages de
 * branches légèrement courbées, du plus large au plus haut.
 */
import { TAU } from '../../../core/constants.js';
import { leafTone, type LeafTones } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { lightToward } from '../foliage/clump-layouts.js';
import { tones } from '../plant-palettes.js';
import { type PlantPen, pointAt } from '../plant-pen.js';
import { type Bough, createBoughs } from './boughs.js';

const WATERCOLOR_TONES = tones('#7fae9c', '#4d8577', '#2f5f5c');
const WATERCOLOR_SPINE = '#24423f';
const PIRATE_TONES = tones('#c3ae72', '#927b45', '#5e4925');
/** Étages de chaque modèle, du bas vers la pointe : nombre de branches et longueur. */
const TIERS = [
  [
    [11, 9.6],
    [9, 6.7],
    [7, 3.9],
  ],
  [
    [9, 9.8],
    [8, 7.2],
    [6, 4.4],
  ],
  [
    [13, 9],
    [10, 6.6],
    [8, 4.2],
  ],
];
/** Où se trouve la pointe de l'arbre : le vent de mer couche les conifères du pirate. */
const WATERCOLOR_TOPS: Point[] = [
  [-0.3, -0.3],
  [0.4, -0.2],
  [-0.2, 0.3],
];
const PIRATE_TOP: Point = [-1.4, -1];
/** Dents de chaque côté d'une branche du pirate. */
const PIRATE_TEETH = 8;
/** Largeur gardée dans les creux entre deux dents : un peu plus en hauteur, pour des branches moins régulières. */
const NOTCH_WIDTH_X = 0.5;
const NOTCH_WIDTH_Y = 0.62;

/** Une branche prête à dessiner : sa nervure, sa demi-largeur et sa lumière. */
interface PlacedBough {
  angle: number;
  length: number;
  light: number;
  spine: Point[];
  spineAt: (t: number) => Point;
  widthAt: (t: number) => number;
}

/** Conifère de l'aquarelle, en petits coups de pinceau. */
export function drawWatercolorConifer(pen: PlantPen, variant: number) {
  const top = WATERCOLOR_TOPS[variant];
  for (const bough of placeBoughs(pen, variant, top)) brushBough(pen, bough);
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * TAU;
    pen.arc(top, pointAt(angle, 1.2, top), 0.1, 0.36, leafTone(WATERCOLOR_TONES, lightToward(angle) + 0.35));
  }
}

/** Conifère du pirate, aux branches dentelées. */
export function drawPirateConifer(pen: PlantPen, variant: number) {
  for (const bough of placeBoughs(pen, variant, PIRATE_TOP)) drawToothedBough(pen, bough, PIRATE_TONES);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * TAU + 0.2,
      color = leafTone(PIRATE_TONES, lightToward(angle) + 0.3);
    pen.leaf(PIRATE_TOP, angle, { length: 1.35, widthShare: 0.3, color, ink: pen.palette.ink, lineWidth: 0.17 });
  }
}

/** Tire les branches des trois étages, pose leur ombre, puis les rend une à une, prêtes à dessiner. */
function* placeBoughs(pen: PlantPen, variant: number, top: Point): Generator<PlacedBough> {
  const tiers = TIERS[variant].map(([count, length]) => createBoughs(pen, count, length, 0.12));
  pen.castShadow(1.5, (context) => {
    context.beginPath();
    for (const { angle, length } of tiers[0]) {
      context.moveTo(0, 0);
      context.lineTo(...pointAt(angle - 0.24, length * 0.62));
      context.lineTo(...pointAt(angle, length));
      context.lineTo(...pointAt(angle + 0.24, length * 0.62));
    }
    context.fill();
  });
  for (const [tier, boughs] of tiers.entries()) {
    const center: Point = [(top[0] * tier) / 2, (top[1] * tier) / 2];
    for (const bough of boughs) yield placeBough(pen, bough, tier, center);
  }
}

function placeBough(pen: PlantPen, { angle, length }: Bough, tier: number, center: Point): PlacedBough {
  const base = pointAt(angle, 0.4, center),
    tip = pointAt(angle, length, center),
    middle = pointAt(angle + (pen.random() - 0.5) * 0.14, length * 0.55, center),
    width = (tier === 2 ? 0.24 : 0.2) * length + 0.35,
    along = (t: number, axis: 0 | 1) =>
      (1 - t) * (1 - t) * base[axis] + 2 * (1 - t) * t * middle[axis] + t * t * tip[axis];
  return {
    angle,
    length,
    light: lightToward(angle) + tier * 0.1,
    spine: [base, middle, tip],
    spineAt: (t) => [along(t, 0), along(t, 1)],
    widthAt: (t) => width * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)), 0.8) * (1.12 - t * 0.72),
  };
}

/** Une branche en coups de pinceau, plus clairs du côté de la lumière. */
function brushBough(pen: PlantPen, { angle, length, light, spine, spineAt, widthAt }: PlacedBough) {
  const sideLight = (Math.cos(angle) - Math.sin(angle)) * 0.22;
  for (let i = 0; i < 16 + length * 2.4; i++) {
    const t = 0.12 + 0.86 * pen.random(),
      side = pen.random() < 0.5 ? -1 : 1,
      reach = widthAt(t) * (0.8 + pen.random() * 0.5) * 1.25,
      start = spineAt(t),
      end = pointAt(angle + side * (0.75 - t * 0.25), reach, start),
      color = leafTone(WATERCOLOR_TONES, light - side * sideLight + (pen.random() - 0.5) * 0.55);
    pen.arc(start, end, side * 0.15, 0.42, fadeColor(color, 0.82), 0.25);
  }
  pen.stroke(spine, 0.2, fadeColor(WATERCOLOR_SPINE, 0.75));
}

/** Une branche dentelée, cernée d'encre, avec des nervures du côté de l'ombre. */
function drawToothedBough(pen: PlantPen, bough: PlacedBough, leafTones: LeafTones) {
  const { angle, light, spine, spineAt } = bough,
    { palette } = pen,
    { left, right } = traceBoughTeeth(pen, bough),
    [base, , tip] = spine,
    shadedEdge = Math.cos(angle) - Math.sin(angle) > 0 ? left : right;
  pen.traceOutline([base, ...left, tip, ...right.slice().reverse()]);
  pen.outlinePath(palette.ink, 0.42);
  pen.fillGradient(base, tip, [
    [0, leafTone(leafTones, light - 0.25)],
    [1, leafTone(leafTones, light + 0.18)],
  ]);
  for (let i = 1; i <= PIRATE_TEETH; i++) {
    const [veinX, veinY] = spineAt(0.02 + (i / PIRATE_TEETH) * 0.8),
      [toothX, toothY] = shadedEdge[i * 2 + 1];
    pen.arc([veinX, veinY], [(veinX + toothX * 2) / 3, (veinY + toothY * 2) / 3], 0.1, 0.2, palette.ink);
  }
  pen.stroke(spine, 0.24, palette.ink, 0.3);
}

/** Les dents d'une branche : un creux puis une pointe, de chaque côté. */
function traceBoughTeeth(pen: PlantPen, { angle, spineAt, widthAt }: PlacedBough) {
  const left: Point[] = [],
    right: Point[] = [],
    sides: [number, Point[]][] = [
      [1, left],
      [-1, right],
    ],
    normalX = -Math.sin(angle),
    normalY = Math.cos(angle);
  for (let i = 0; i <= PIRATE_TEETH; i++) {
    const t = 0.08 + (i / PIRATE_TEETH) * 0.8,
      [notchX, notchY] = spineAt(t),
      [toothX, toothY] = spineAt(Math.min(1, t + 0.13));
    for (const [side, edge] of sides) {
      // les dernières dents rétrécissent, pour finir en pointe
      const width = widthAt(t) * (0.8 + pen.random() * 0.35) * (1 - 0.9 * (i / PIRATE_TEETH) ** 3) * side;
      edge.push(
        [notchX + normalX * width * NOTCH_WIDTH_X, notchY + normalY * width * NOTCH_WIDTH_Y],
        [toothX + normalX * width * 1.2, toothY + normalY * width * 1.2],
      );
    }
  }
  return { left, right };
}
