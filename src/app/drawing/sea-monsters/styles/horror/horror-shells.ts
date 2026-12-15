/**
 * horror-shells
 * La tortue et le crabe du style « horrifique ». La tortue : carapace noire fendue, hérissée de pointes d'os,
 * algues qui pendent, et une tête de crâne aux orbites luisantes. Le crabe : un crabe-araignée aux longues
 * pattes épineuses, carapace semée d'yeux laiteux, pinces dentées. Ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, taperedStroke, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { drawSplash, drawSwirlingWater } from '../../engraved-water.js';
import { penLine, tubeOutline } from '../../engraving-brush.js';
import { CRAB_CARAPACE, TURTLE_NECK, TURTLE_SHELL, mirroredPoints } from '../beast-poses.js';
import { WATERLINE, drawInside, fillDisc, fillPolygon, fixedSequence } from '../style-brush.js';
import { HorrorTones, drawMilkyEye, drawNeedleTeeth, horrorTones } from './horror-brush.js';
import { CRAB_RAW_FLESH, TURTLE_JAW, TURTLE_RAW_FLESH } from './horror-beast-shapes.js';

/** Pointes d'os sur le dos de la carapace : position et hauteur. */
const SHELL_SPIKES: [number, number][] = [
  [-15, 3],
  [-8, 4],
  [0, 4.5],
  [8, 4],
  [15, 3],
];
/** Fentes de la carapace, d'où suinte une lueur. */
const SHELL_CRACKS: Point[][] = [
  [
    [-6, -8],
    [-4.5, -4],
    [-7, -1],
    [-5.5, 3],
  ],
  [
    [9, -6],
    [7.5, -2],
    [10, 1.5],
  ],
];
const SKULL: Point[] = [
  [25, -3],
  [29, -5.5],
  [34, -4.5],
  [36, -1],
  [35, 1.5],
  [31, 2],
  [27, 3],
  [24.5, 1],
];
const ALGAE_STRANDS = 8;

/** Tortue morte qui nage encore. */
export function drawHorrorTurtle(c: CanvasRenderingContext2D, tones: WaveTones) {
  const horror = horrorTones(tones);
  fillClosedCurve(
    c,
    tubeOutline(TURTLE_NECK, () => 5),
    horror.flesh,
  );
  drawSkullHead(c, horror);
  fillClosedCurve(c, TURTLE_SHELL, horror.dark);
  drawInside(c, TURTLE_SHELL, () => {
    fillClosedCurve(c, TURTLE_RAW_FLESH, horror.flesh);
    for (const crack of SHELL_CRACKS) {
      penLine(c, crack, 1, horror.halo);
      penLine(c, crack, 0.4, horror.glow);
    }
  });
  penLine(c, TURTLE_SHELL.slice(0, 7), 0.7, horror.ink);
  for (const [x, height] of SHELL_SPIKES) {
    const baseY = shellTopAt(x);
    fillPolygon(
      c,
      [
        [x - 1.6, baseY + 1],
        [x + 0.4, baseY - height],
        [x + 1.6, baseY + 1],
      ],
      horror.bone,
    );
  }
  drawAlgae(c, horror);
  drawSwirlingWater(c, tones, 34, WATERLINE);
  drawSplash(c, tones, 22, WATERLINE, 4, 1);
}

/** Hauteur approchée du haut de la carapace en `x`. */
function shellTopAt(x: number) {
  return -9 + 0.025 * x * x;
}

/** Tête de crâne : os pâle, orbites noires où luit un point, bec à crocs. */
function drawSkullHead(c: CanvasRenderingContext2D, horror: HorrorTones) {
  fillClosedCurve(c, SKULL, horror.bone);
  penLine(c, SKULL.slice(0, 6), 0.5, horror.ink);
  fillDisc(c, 30, -1.8, 1.4, horror.dark);
  fillDisc(c, 30.2, -1.8, 0.4, horror.glow);
  fillDisc(c, 34.6, -1.6, 0.4, horror.dark);
  thinLine(c, TURTLE_JAW, 0.3, horror.dark);
  drawNeedleTeeth(c, horror, [35.5, 0], [29, 1.2], 6, 1.2, 1, 21);
}

/** Algues pâles qui pendent du haut de la carapace. */
function drawAlgae(c: CanvasRenderingContext2D, horror: HorrorTones) {
  const random = fixedSequence(22);
  for (let strand = 0; strand < ALGAE_STRANDS; strand++) {
    const x = -19 + strand * 5 + random() * 2,
      top = shellTopAt(x) + 0.5,
      length = 5 + random() * 6;
    // Les algues pendent par-dessus la carapace : elles semblent avoir poussé dessus.
    taperedStroke(
      c,
      [
        [x, top],
        [x + 0.8, top + length * 0.5],
        [x - 0.4, top + length],
      ],
      (s) => 0.8 * (1 - s) + 0.1,
      horror.vein,
    );
  }
}

/** Les longues pattes du crabe-araignée, côté gauche, de la carapace jusqu'à la pointe dans l'eau. */
const SPIDER_LEGS: Point[][] = [
  [
    [-12, 0],
    [-22, -9],
    [-33, -4],
    [-38, 9],
  ],
  [
    [-13, 3],
    [-24, -3],
    [-33, 3],
    [-35, 10],
  ],
  [
    [-13, 6],
    [-22, 3],
    [-28, 9],
  ],
];
const CLAW_ARM: Point[] = [
  [-10, -2],
  [-14, -10],
  [-13, -17],
];
/** La pince : les deux mâchoires dentées. */
const CLAW_UPPER: Point[] = [
  [-13, -17],
  [-17, -22],
  [-15, -28],
  [-11.5, -29],
];
const CLAW_LOWER: Point[] = [
  [-13, -17],
  [-10, -21],
  [-10.5, -25],
];
/** Les yeux de la carapace : centre et rayon. */
const CARAPACE_EYES: [Point, number][] = [
  [[-3.5, -2.5], 1.4],
  [[3.5, -2.5], 1.4],
  [[0, -5], 0.8],
  [[-7.5, 0], 0.7],
  [[7.5, 0], 0.7],
  [[0, 0.5], 0.6],
];

/** Crabe-araignée des abysses. */
export function drawHorrorCrab(c: CanvasRenderingContext2D, tones: WaveTones) {
  const horror = horrorTones(tones);
  for (const leg of SPIDER_LEGS) for (const side of [leg, mirroredPoints(leg)]) drawSpinyLeg(c, horror, side);
  for (const side of [1, -1]) drawJaggedClaw(c, horror, side);
  fillClosedCurve(c, CRAB_CARAPACE, horror.dark);
  drawInside(c, CRAB_CARAPACE, () => fillClosedCurve(c, CRAB_RAW_FLESH, horror.flesh));
  penLine(c, CRAB_CARAPACE.slice(0, 6), 0.6, horror.ink);
  for (const [center, radius] of CARAPACE_EYES) drawMilkyEye(c, horror, center, radius);
  drawNeedleTeeth(c, horror, [-3, 4], [3, 4], 6, 1.4, 1, 23);
  drawSwirlingWater(c, tones, 34, WATERLINE);
  drawSplash(c, tones, -16, WATERLINE, 4, -1);
  drawSplash(c, tones, 16, WATERLINE, 4, 1);
}

/** Patte longue et maigre, noire, avec des épines d'os à chaque articulation. */
function drawSpinyLeg(c: CanvasRenderingContext2D, horror: HorrorTones, points: Point[]) {
  taperedStroke(c, points, (t) => 1.8 * (1 - t) + 0.25, horror.dark, 6);
  for (const [x, y] of points.slice(1, -1)) {
    taperedStroke(
      c,
      [
        [x, y],
        [x, y - 2.2],
      ],
      (s) => 0.6 * (1 - s),
      horror.bone,
    );
    taperedStroke(
      c,
      [
        [x, y],
        [x + 1.4, y - 1.6],
      ],
      (s) => 0.5 * (1 - s),
      horror.bone,
    );
  }
}

/** Pince levée, aux deux mâchoires dentées comme une scie. */
function drawJaggedClaw(c: CanvasRenderingContext2D, horror: HorrorTones, side: number) {
  const place = (points: Point[]) => (side === 1 ? points : mirroredPoints(points));
  taperedStroke(c, place(CLAW_ARM), (t) => 3 - t, horror.dark, 6);
  taperedStroke(c, place(CLAW_UPPER), (t) => 4.2 * (1 - t) + 0.3, horror.dark, 6);
  taperedStroke(c, place(CLAW_LOWER), (t) => 3 * (1 - t) + 0.3, horror.dark, 6);
  const [upperBase, , , upperTip] = place(CLAW_UPPER),
    [lowerBase, , lowerTip] = place(CLAW_LOWER);
  drawNeedleTeeth(c, horror, [upperBase[0] + side * 0.5, upperBase[1] - 3], upperTip, 5, 1.2, 1, 24);
  drawNeedleTeeth(c, horror, [lowerBase[0] + side * 1, lowerBase[1] - 2], lowerTip, 4, 1, -1, 25);
  penLine(c, place(CLAW_UPPER), 0.4, horror.ink);
}
