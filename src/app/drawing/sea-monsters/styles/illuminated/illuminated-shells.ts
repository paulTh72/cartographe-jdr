/**
 * illuminated-shells
 * La tortue et le crabe du style « bestiaire enluminé ». La tortue : carapace verte en losanges bordés d'or,
 * bordure blanche perlée, tête rouge. Le crabe : carapace rouge semée de points d'or, pinces dorées, pattes
 * rouges rehaussées de blanc, yeux en amande sur leurs tiges. Ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { tubeOutline } from '../../engraving-brush.js';
import {
  CRAB_ARM,
  CRAB_BITING_FINGER,
  CRAB_CARAPACE,
  CRAB_CLAW_HAND,
  CRAB_EYE_STALK,
  CRAB_FIXED_FINGER,
  CRAB_LEGS,
  TURTLE_HEAD,
  TURTLE_NECK,
  TURTLE_SHELL,
  mirroredPoints,
} from '../beast-poses.js';
import { drawInside, fillDisc } from '../style-brush.js';
import {
  IlluminatedTones,
  drawAlmondEye,
  drawGilded,
  drawIlluminatedWaves,
  illuminatedTones,
  outlineShape,
} from './illuminated-brush.js';
import {
  CRAB_CARAPACE_SHADE,
  CRAB_EYE_SPOTS,
  TURTLE_EYE,
  TURTLE_MOUTH,
  TURTLE_SHELL_SHADE,
  TURTLE_THROAT_SHADE,
} from './illuminated-beast-shapes.js';

/** Bordure blanche de la carapace, et l'écart entre deux lignes du treillis de losanges. */
const SHELL_RIM: Point[] = [
  [-23, 9],
  [-21, 4.5],
  [0, 6.5],
  [21, 4.5],
  [23, 9],
  [22.5, 11],
  [0, 11.5],
  [-22.5, 11],
];
const LATTICE_SPACING = 4.5;

/** Tortue de bestiaire. */
export function drawIlluminatedTurtle(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = illuminatedTones(waveTones, ['green']),
    neck = tubeOutline(TURTLE_NECK, () => 5.5);
  fillClosedCurve(c, neck, tones.rose);
  outlineShape(c, tones, neck, 0.5);
  fillClosedCurve(c, TURTLE_HEAD, tones.red);
  drawInside(c, TURTLE_HEAD, () => fillClosedCurve(c, TURTLE_THROAT_SHADE, tones.redDark));
  outlineShape(c, tones, TURTLE_HEAD, 0.6);
  thinLine(c, TURTLE_MOUTH, 0.45, tones.line);
  drawAlmondEye(c, tones, TURTLE_EYE, [30.3, -1.7], [0.5, 0.28]);
  fillClosedCurve(c, TURTLE_SHELL, tones.green);
  drawInside(c, TURTLE_SHELL, () => drawShellLattice(c, tones));
  outlineShape(c, tones, TURTLE_SHELL, 0.85);
  fillClosedCurve(c, SHELL_RIM, tones.white);
  outlineShape(c, tones, SHELL_RIM, 0.55);
  for (let x = -20; x <= 20; x += 2.5) fillDisc(c, x, 9.2 - Math.abs(x) * 0.05, 0.45, tones.red);
  for (let i = 0; i < 6; i++)
    thinLine(
      c,
      [
        [-16 + i * 2.4, -3.5 - i * 0.6],
        [-15 + i * 2.4, -2.3 - i * 0.6],
      ],
      0.3,
      tones.white,
    );
  drawIlluminatedWaves(c, tones, 38);
}

/** Treillis de losanges bordés d'or, avec un point blanc au milieu de chacun. */
function drawShellLattice(c: CanvasRenderingContext2D, tones: IlluminatedTones) {
  fillClosedCurve(c, TURTLE_SHELL_SHADE, tones.greenDark);
  for (let k = -8; k <= 8; k++) {
    thinLine(
      c,
      [
        [k * LATTICE_SPACING - 12, 12],
        [k * LATTICE_SPACING + 12, -12],
      ],
      0.55,
      tones.gold,
      1,
    );
    thinLine(
      c,
      [
        [k * LATTICE_SPACING + 12, 12],
        [k * LATTICE_SPACING - 12, -12],
      ],
      0.55,
      tones.gold,
      1,
    );
  }
  for (let row = 0; row < 6; row++)
    for (let column = -6; column <= 6; column++)
      fillDisc(
        c,
        column * LATTICE_SPACING + (row % 2) * (LATTICE_SPACING / 2),
        -8 + row * (LATTICE_SPACING / 2),
        0.35,
        tones.white,
      );
}

/** Crabe de bestiaire. */
export function drawIlluminatedCrab(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = illuminatedTones(waveTones, ['red']);
  c.save();
  // Le crabe est un peu enfoncé : le bas de sa carapace et ses pattes trempent.
  c.translate(0, 1.5);
  for (const leg of CRAB_LEGS)
    for (const side of [leg, mirroredPoints(leg)]) drawRedTube(c, tones, side, (t) => 2.8 * (1 - t) + 0.6);
  for (const side of [1, -1]) drawGoldenClaw(c, tones, side);
  for (const stalk of [CRAB_EYE_STALK, mirroredPoints(CRAB_EYE_STALK)]) drawRedTube(c, tones, stalk, () => 1.4);
  fillClosedCurve(c, CRAB_CARAPACE, tones.red);
  drawInside(c, CRAB_CARAPACE, () => {
    fillClosedCurve(c, CRAB_CARAPACE_SHADE, tones.redDark);
    for (let row = 0; row < 4; row++)
      for (let column = -4; column <= 4; column++)
        fillDisc(c, column * 3.2 + (row % 2) * 1.6, -4.5 + row * 2.6, 0.4, tones.gold);
    for (let i = 0; i < 5; i++)
      thinLine(
        c,
        [
          [-12 + i * 2.2, -2.8 - i * 0.5],
          [-11 + i * 2.2, -1.6 - i * 0.5],
        ],
        0.3,
        tones.white,
      );
  });
  outlineShape(c, tones, CRAB_CARAPACE, 0.85);
  for (const [x, side] of CRAB_EYE_SPOTS) {
    const eye: Point[] = [
      [x - 1.6, -12],
      [x, -13.4],
      [x + 1.6, -12],
      [x, -10.8],
    ];
    drawAlmondEye(c, tones, eye, [x + side * 0.2, -12.1], [0.6, 0.32]);
  }
  c.restore();
  drawIlluminatedWaves(c, tones, 36);
}

/** Patte ou tige rouge, rehaussée d'un filet blanc, cernée d'encre. */
function drawRedTube(
  c: CanvasRenderingContext2D,
  tones: IlluminatedTones,
  points: Point[],
  widthAt: (t: number) => number,
) {
  const outline = tubeOutline(points, widthAt);
  fillClosedCurve(c, outline, tones.red);
  thinLine(
    c,
    points.map(([x, y]): Point => [x, y - 0.6]),
    0.3,
    tones.white,
  );
  outlineShape(c, tones, outline, 0.5);
}

/** Pince : bras rouge, main et doigts dorés. */
function drawGoldenClaw(c: CanvasRenderingContext2D, tones: IlluminatedTones, side: number) {
  const place = (points: Point[]) => (side === 1 ? points : mirroredPoints(points));
  drawRedTube(c, tones, place(CRAB_ARM), (t) => 5 - t * 1.5);
  drawGilded(
    c,
    tones,
    tubeOutline(place(CRAB_FIXED_FINGER), (t) => 3.4 * (1 - t) + 0.4),
    41,
  );
  drawGilded(
    c,
    tones,
    tubeOutline(place(CRAB_BITING_FINGER), (t) => 3 * (1 - t) + 0.4),
    42,
  );
  drawGilded(c, tones, place(CRAB_CLAW_HAND), 43);
  const [handX, handY] = place(CRAB_CLAW_HAND)[3];
  thinLine(
    c,
    [
      [handX - 2, handY + 2.5],
      [handX, handY + 4.5],
    ],
    0.35,
    tones.white,
  );
}
