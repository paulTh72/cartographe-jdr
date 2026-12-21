/**
 * giant-spider
 * L'araignée géante, velue, le dos zébré de bandes pâles.
 * Ordre du dessin : pattes du fond, abdomen, thorax, crochets, yeux, puis pattes de devant.
 */
import { BeastPoint, readPoints } from './engraving/beast-points.js';
import { drawClaw } from './engraving/beast-details.js';
import { drawBeastGround } from './engraving/beast-ground.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody } from './engraving/engrave-body.js';
import { closedShape, Tube, tube, TUBE_STEPS, tubePoint, Volume, withShaggyEdge } from './engraving/volumes.js';

/** Largeur des pattes, de la hanche au bout. */
const BACK_LEG_WIDTHS = [4.6, 4.4, 3.2, 1.4];
const FRONT_LEG_WIDTHS = [5.4, 5, 3.8, 1.6];
const BACK_LEG_DARKENING = 0.28;
/** Opacité des bandes pâles du dos : elles restent sous les poils. */
const STRIPE_ALPHA = 0.7;

/** Bandes du dos : départ, longueur et largeur. */
const BACK_STRIPES = [
  { x: -36.4, y: -8, length: 9, width: 1.6 },
  { x: -31, y: -14.6, length: 14, width: 2.2 },
  { x: -25, y: -18.6, length: 17, width: 2.6 },
  { x: -18.6, y: -20.4, length: 17.4, width: 2.6 },
  { x: -12.4, y: -18.6, length: 15, width: 2.2 },
  { x: -6.8, y: -14.4, length: 11, width: 1.7 },
];

/** Les huit yeux : position et rayon. */
const EYES: [x: number, y: number, radius: number][] = [
  [23.4, -5.6, 1.9],
  [26.6, -3, 1.5],
  [19.6, -8, 1.25],
  [16.4, -8.6, 0.95],
  [22, -1.6, 1.05],
  [25.2, 0.4, 0.85],
  [22.8, -9.2, 0.8],
  [18.6, -5, 0.8],
];

/** Dessine l'araignée géante. */
export function drawGiantSpider(pen: BeastPen) {
  drawBeastGround(pen, -46, 44);
  drawLeg(pen, '4,4 -6,-22 -18,-12 -24,21', true);
  drawLeg(pen, '8,3 4,-26 -4,-16 -7,23', true);
  drawLeg(pen, '12,2 20,-27 28,-14 27,22', true);
  drawLeg(pen, '15,3 30,-20 41,-8 44,19', true);
  drawAbdomen(pen);
  drawThorax(pen);
  drawFangs(pen);
  for (const [x, y, radius] of EYES) drawRoundEye(pen, x, y, radius);
  drawLeg(pen, '3,7 -14,-29 -36,-20 -49,27', false);
  drawLeg(pen, '7,9 -6,-17 -18,-4 -19,31', false);
  drawLeg(pen, '13,9 8,-13 2,-1 1,31', false);
  drawLeg(pen, '21,10 38,-21 49,-12 53,27', false);
}

/** Une patte velue, ses deux articulations claires et sa griffe. */
function drawLeg(pen: BeastPen, path: string, isBehind: boolean) {
  const points = readPoints(path),
    leg = tube(points, isBehind ? BACK_LEG_WIDTHS : FRONT_LEG_WIDTHS, {
      darkening: isBehind ? BACK_LEG_DARKENING : 0,
    }),
    [beforeLast, last] = points.slice(-2);
  engraveBody(pen, [withShaggyEdge(leg, { length: 1.5, spacing: 1.05 })], {
    tone: isBehind ? 'baseBehind' : 'base',
    furLength: 1.1,
    furSpacing: 0.8,
    smoothing: 1,
  });
  drawJoint(pen, leg, TUBE_STEPS);
  drawJoint(pen, leg, TUBE_STEPS * 2);
  drawClaw(pen, last, Math.atan2(last[1] - beforeLast[1], last[0] - beforeLast[0]), 2.6, 1.2);
}

/** Articulation : un anneau clair entre deux traits. */
function drawJoint(pen: BeastPen, leg: Tube, index: number) {
  for (const offset of [-1, 0, 1]) {
    const [x, y] = leg.centerline[index + offset],
      [normalX, normalY] = leg.normals[index],
      middle: BeastPoint = [x + normalY * 0.7, y - normalX * 0.7],
      ends = [tubePoint(leg, index + offset, -1), tubePoint(leg, index + offset, 1)];
    pen.line([ends[0], middle, ends[1]], 0.7, offset ? pen.tones.ink : pen.tones.belly);
  }
}

function drawAbdomen(pen: BeastPen) {
  const outline = '2,2 -3,-12 -14,-21 -28,-20 -39,-9 -41,5 -34,15 -20,19 -6,15 1,9',
    abdomen = closedShape(outline, { furAngle: Math.PI - 0.15, roundness: 18 }),
    spinneret = tube('-39,6 -45,9', [5, 1.6]);
  engraveBody(pen, [withShaggyEdge(abdomen, { length: 1.8, spacing: 1.2, seed: 4 })], {
    furLength: 1.7,
    furSpacing: 0.9,
    paintMarkings: () => paintBackStripes(pen),
  });
  engraveBody(pen, [withShaggyEdge(spinneret, { length: 0.8, spacing: 1 })], { furLength: 1 });
}

/** Zébrures pâles : elles suivent la rondeur du dos et s'effilent vers le ventre. */
function paintBackStripes(pen: BeastPen) {
  pen.context.globalAlpha = STRIPE_ALPHA;
  BACK_STRIPES.forEach(({ x, y, length, width }, stripe) => {
    const bend = (x + 20) * 0.16,
      ripple = (t: number) => 1 + 0.22 * Math.sin(t * 17 + stripe * 2),
      path: BeastPoint[] = [
        [x + 1.6, y - 1],
        [x + bend * 1.1, y + length * 0.36],
        [x + bend * 1.5, y + length * 0.7],
        [x + bend * 0.9 + 1, y + length],
      ];
    pen.line(path, (t) => width * (1 - t * 0.9) * ripple(t), pen.tones.belly);
  });
  pen.context.globalAlpha = 1;
}

function drawThorax(pen: BeastPen) {
  const outline = '-1,4 2,-7 10,-12 20,-11 27,-5 28,3 24,9 12,12 3,10',
    thorax = closedShape(outline, { furAngle: 2.9, roundness: 9 });
  engraveBody(pen, [withShaggyEdge(thorax, { length: 1.4, spacing: 1.1, seed: 7 })], {
    furLength: 1.4,
    furSpacing: 0.8,
  });
  // Sillons en étoile sur la carapace.
  for (let i = 0; i < 5; i++) {
    const fromMiddle = Math.abs(i - 2);
    pen.line(
      [
        [11, -3],
        [8 + i * 3.4, -6 + fromMiddle],
        [5 + i * 5, -9 + fromMiddle * 1.8],
      ],
      0.36,
    );
  }
}

function hairyLimb(points: string, widths: number[], darkening = 0): Volume {
  return withShaggyEdge(tube(points, widths, { darkening }), { length: 1, spacing: 1 });
}

/** Crochets à venin et patte-mâchoire. */
function drawFangs(pen: BeastPen) {
  engraveBody(pen, [hairyLimb('25,3 29,7 29.4,12', [7, 6.6, 4.4], 0.2)], { furLength: 1 });
  drawClaw(pen, [29.4, 13], 1.75, 8, 3);
  engraveBody(pen, [hairyLimb('21,3 25,7 25.4,12', [7, 6.6, 4.4])], { furLength: 1 });
  drawClaw(pen, [25.4, 13], 1.75, 8, 3);
  engraveBody(pen, [hairyLimb('26,2 34,-2 37,6 36,13', [3.4, 3.2, 2.8, 1.8])], { furLength: 1 });
}

/** Œil rond et brillant. */
function drawRoundEye(pen: BeastPen, x: number, y: number, radius: number) {
  pen.dot(x, y, radius + 0.45);
  pen.dot(x, y, radius, pen.tones.eye);
  pen.dot(x + radius * 0.2, y + radius * 0.2, radius * 0.55);
  pen.dot(x - radius * 0.3, y - radius * 0.4, radius * 0.26, pen.tones.tooth);
}
