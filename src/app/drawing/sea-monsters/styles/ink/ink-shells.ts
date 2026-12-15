/**
 * ink-shells
 * La tortue et le crabe du style « encre de Chine », au trait noir franc comme le dragon. La tortue : carapace
 * noire aux écailles cernées de blanc, bordure blanche, tête et nageoire noires. Le crabe : carapace noire semée
 * de grains blancs, pattes noires aux jointures blanches, pinces noires rehaussées de blanc, yeux en réserve.
 * Ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { flickLine, tubeOutline } from '../../engraving-brush.js';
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
import { drawInside, fillDisc, fixedSequence } from '../style-brush.js';
import { InkTones, inkTones } from './ink-brush.js';
import { drawReservedEye } from './ink-beasts.js';
import { drawSeaLines, drawStripedFin } from './ink-line-brush.js';
import {
  CRAB_CARAPACE_RIM,
  CRAB_CLAW_SHINE,
  CRAB_MOUTH,
  TURTLE_BEAK,
  TURTLE_HEAD_PLATE_SPOTS,
} from './ink-beast-shapes.js';

/** Séparations des écailles de la carapace : entre la rangée du haut et celle du milieu, puis avec la bordure. */
const UPPER_SEAM = (x: number) => -1.5 + 0.011 * x * x;
const LOWER_SEAM = (x: number) => 5.2 + 0.006 * x * x;
/** Limites en x des écailles du haut et de celles du milieu. */
const UPPER_SCUTES = [-15, -5.5, 5.5, 15];
const MIDDLE_SCUTES = [-21, -11, 0, 11, 21];
/** Les écailles sont recopiées en plus petit à l'intérieur : un filet blanc, comme sur une gravure. */
const INNER_RING = 0.62;
/** Une plaque de la bordure tous les tant d'unités. */
const RIM_PLATE_SPACING = 3;
/** Nageoire de devant levée et nageoire de derrière. */
const FRONT_FLIPPER_TIPS: Point[] = [
  [23, 7],
  [30.5, 9],
  [28, 11.5],
  [20, 11],
];
const BACK_FLIPPER_TIPS: Point[] = [
  [-25, 5],
  [-30, 8],
  [-25, 10],
];

/** La carapace noire pavée d'écailles à bord blanc, et les petites plaques du rebord. */
function drawPavedShell(c: CanvasRenderingContext2D, ink: InkTones) {
  fillClosedCurve(c, TURTLE_SHELL, ink.black);
  drawInside(c, TURTLE_SHELL, () => {
    for (let i = 1; i < UPPER_SCUTES.length; i++)
      drawScute(
        c,
        ink,
        scuteShape(UPPER_SCUTES[i - 1], UPPER_SCUTES[i], (x) => -9.5 + 0.022 * x * x, UPPER_SEAM),
      );
    for (let i = 1; i < MIDDLE_SCUTES.length; i++)
      drawScute(c, ink, scuteShape(MIDDLE_SCUTES[i - 1], MIDDLE_SCUTES[i], UPPER_SEAM, LOWER_SEAM));
    for (let x = -22; x < 22; x += RIM_PLATE_SPACING)
      flickLine(
        c,
        [
          [x, LOWER_SEAM(x) + 0.4],
          [x * 1.04, 10.5],
        ],
        0.35,
        ink.paper,
      );
  });
}

/** Tortue à l'encre noire : carapace pavée d'écailles cernées de blanc, nageoires striées. */
export function drawInkTurtle(c: CanvasRenderingContext2D, tones: WaveTones) {
  const ink = inkTones(tones);
  drawStripedFin(c, ink, [-19, 6], BACK_FLIPPER_TIPS, 5);
  fillClosedCurve(
    c,
    tubeOutline(TURTLE_NECK, () => 5.5),
    ink.black,
  );
  for (let fold = 0; fold < 3; fold++)
    flickLine(
      c,
      [
        [19 + fold * 2.5, 1.5],
        [18.5 + fold * 2.5, 5.5],
      ],
      0.3,
      ink.paper,
    );
  drawTurtleHead(c, ink);
  drawPavedShell(c, ink);
  drawStripedFin(c, ink, [16, 6.5], FRONT_FLIPPER_TIPS, 7);
  drawSeaLines(c, ink, 36);
}

/** Une écaille : entre deux bords donnés en fonction de x, de `left` à `right`. */
function scuteShape(left: number, right: number, upper: (x: number) => number, lower: (x: number) => number) {
  const top: Point[] = [],
    bottom: Point[] = [];
  for (let step = 0; step <= 8; step++) {
    const x = left + ((right - left) * step) / 8;
    top.push([x, upper(x)]);
    bottom.push([x, lower(x)]);
  }
  return [...top, ...bottom.reverse()];
}

/** Une écaille en réserve : un bord blanc, un filet blanc plus fin à l'intérieur, un point au centre. */
function drawScute(c: CanvasRenderingContext2D, ink: InkTones, scute: Point[]) {
  const centerX = scute.reduce((sum, [x]) => sum + x, 0) / scute.length,
    centerY = scute.reduce((sum, [, y]) => sum + y, 0) / scute.length,
    inner = scute.map(([x, y]): Point => [centerX + (x - centerX) * INNER_RING, centerY + (y - centerY) * INNER_RING]);
  thinLine(c, [...scute, scute[0]], 0.4, ink.paper, 1);
  thinLine(c, [...inner, inner[0]], 0.2, ink.paper, 1);
  fillDisc(c, centerX, centerY, 0.35, ink.paper);
}

/** Tête noire : plaques du crâne en réserve, bec crochu, œil. */
function drawTurtleHead(c: CanvasRenderingContext2D, ink: InkTones) {
  fillClosedCurve(c, TURTLE_HEAD, ink.black);
  for (const [x, y] of TURTLE_HEAD_PLATE_SPOTS as Point[])
    thinLine(
      c,
      [
        [x - 1.1, y + 0.4],
        [x, y - 0.5],
        [x + 1.1, y + 0.4],
        [x, y + 1],
        [x - 1.1, y + 0.4],
      ],
      0.2,
      ink.paper,
      1,
    );
  flickLine(c, TURTLE_BEAK, 0.4, ink.paper);
  drawReservedEye(c, ink, [30.5, -0.9], 0.6);
}

/** Grains blancs de la carapace du crabe. */
const CARAPACE_GRAINS = 40;

/** Crabe à l'encre noire. */
export function drawInkCrab(c: CanvasRenderingContext2D, tones: WaveTones) {
  const ink = inkTones(tones);
  c.save();
  // Le crabe est un peu enfoncé : le bout de ses pattes trempe.
  c.translate(0, 1.5);
  for (const leg of CRAB_LEGS)
    for (const side of [leg, mirroredPoints(leg)]) drawBlackLeg(c, ink, side, (t) => 2.6 * (1 - t) + 0.5);
  for (const side of [1, -1]) drawBlackClaw(c, ink, side);
  for (const stalk of [CRAB_EYE_STALK, mirroredPoints(CRAB_EYE_STALK)]) drawBlackLeg(c, ink, stalk, () => 1.2);
  fillClosedCurve(c, CRAB_CARAPACE, ink.black);
  const grains = fixedSequence(81);
  drawInside(c, CRAB_CARAPACE, () => {
    for (let grain = 0; grain < CARAPACE_GRAINS; grain++)
      fillDisc(c, -14 + grains() * 28, -6 + grains() * 9, 0.15 + grains() * 0.25, ink.paper);
    thinLine(c, CRAB_CARAPACE_RIM, 0.3, ink.paper);
  });
  flickLine(c, CRAB_MOUTH, 0.4, ink.paper);
  for (const x of [-4, 4]) {
    fillDisc(c, x, -12.5, 1.3, ink.paper);
    fillDisc(c, x, -12.4, 0.65, ink.black);
  }
  c.restore();
  drawSeaLines(c, ink, 34);
}

/** Patte noire, une marque blanche à chaque jointure. */
function drawBlackLeg(c: CanvasRenderingContext2D, ink: InkTones, points: Point[], widthAt: (t: number) => number) {
  fillClosedCurve(c, tubeOutline(points, widthAt), ink.black);
  for (const [x, y] of points.slice(1, -1))
    flickLine(
      c,
      [
        [x - 1, y - 0.5],
        [x + 1, y + 0.4],
      ],
      0.3,
      ink.paper,
    );
}

/** Pince noire : bras, main et doigts, avec un reflet blanc et des dents en réserve. */
function drawBlackClaw(c: CanvasRenderingContext2D, ink: InkTones, side: number) {
  const place = (points: Point[]) => (side === 1 ? points : mirroredPoints(points));
  drawBlackLeg(c, ink, place(CRAB_ARM), (t) => 5 - t * 1.5);
  fillClosedCurve(
    c,
    tubeOutline(place(CRAB_FIXED_FINGER), (t) => 3.4 * (1 - t) + 0.4),
    ink.black,
  );
  fillClosedCurve(
    c,
    tubeOutline(place(CRAB_BITING_FINGER), (t) => 3 * (1 - t) + 0.4),
    ink.black,
  );
  fillClosedCurve(c, place(CRAB_CLAW_HAND), ink.black);
  flickLine(c, place(CRAB_CLAW_SHINE), 0.45, ink.paper);
  for (let tooth = 0; tooth < 3; tooth++) {
    const [x, y] = place([[-22.6 + tooth * 0.1, -25 - tooth * 2]])[0];
    fillDisc(c, x + side * 0.9, y, 0.3, ink.paper);
  }
}
