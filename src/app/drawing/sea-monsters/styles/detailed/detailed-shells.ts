/**
 * detailed-shells
 * La tortue et le crabe du style « détaillé », gravés comme des planches d'histoire naturelle. La tortue :
 * nageoire de devant, carapace aux écailles cernées de stries de croissance, bordure en plaques, tête
 * écaillée au bec crochu. Le crabe : pattes en segments velus, pinces à tubercules aux doigts noircis,
 * carapace grenue à bord denté, yeux sur leurs tiges. Ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, smoothCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { drawSplash, drawSwirlingWater } from '../../engraved-water.js';
import { engraveShape, penLine, tubeOutline } from '../../engraving-brush.js';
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
import { WATERLINE, drawInside, fillDisc, fixedSequence, shiftPoints } from '../style-brush.js';
import {
  DetailedTones,
  crossHatch,
  detailedTones,
  drawDetailedEye,
  drawDetailedWater,
  drawDrops,
  drawWetGlints,
  hatchInside,
} from './detailed-brush.js';
import {
  CRAB_CARAPACE_GLINT,
  CRAB_CARAPACE_HATCH_GUIDE,
  CRAB_CARAPACE_SHADOW,
  CRAB_CLAW_HATCH_GUIDE,
  CRAB_LOWER_MOUTH,
  CRAB_UPPER_MOUTH,
  TURTLE_BEAK,
  TURTLE_FLIPPER_HATCH_GUIDE,
  TURTLE_HEAD_PLATE_SPOTS,
  TURTLE_JAW_HATCH_GUIDE,
  TURTLE_NECK_HATCH_GUIDE,
  TURTLE_SHELL_GLINT,
  TURTLE_SHELL_HATCH_GUIDE,
  TURTLE_SHELL_SHADOW,
} from './detailed-beast-shapes.js';

/** Séparations des écailles de la carapace : entre la rangée du haut et celle du milieu, puis avec la bordure. */
const UPPER_SEAM = (x: number) => -1.5 + 0.011 * x * x;
const LOWER_SEAM = (x: number) => 5 + 0.006 * x * x;
/** Limites en x des écailles du haut et de celles du milieu. */
const UPPER_SCUTES = [-15, -5.5, 5.5, 15];
const MIDDLE_SCUTES = [-20.5, -11, 0, 11, 20.5];
/** Stries de croissance : chaque écaille est recopiée en plus petit autour de son centre. */
const GROWTH_RINGS = [0.74, 0.5];
const TURTLE_FLIPPER: Point[] = [
  [14, 4],
  [20, 4.5],
  [27, 7],
  [31.5, 10.5],
  [26, 10],
  [18, 9.5],
];

/** Tortue de mer gravée, à moitié dans l'eau. */
export function drawDetailedTurtle(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = detailedTones(waveTones);
  engraveShape(c, TURTLE_FLIPPER, tones, 0.6);
  hatchInside(c, TURTLE_FLIPPER, TURTLE_FLIPPER_HATCH_GUIDE, [0, -0.5], 7, tones.shade, 0.3, 0.1);
  drawTurtleHead(c, tones);
  drawShell(c, tones);
  drawSwirlingWater(c, tones, 34, WATERLINE);
  drawDetailedWater(c, tones, 30);
  drawSplash(c, tones, 24, WATERLINE, 4, 1);
  drawSplash(c, tones, -24, WATERLINE, 3, -1);
  drawDrops(c, tones, [33, WATERLINE - 4], 5, 5, 54);
}

/** Hauteur du haut de la carapace en `x`, lue sur son contour. */
function shellTopAt(x: number): number {
  const top = smoothCurve(TURTLE_SHELL.slice(0, 7), 8);
  let best = top[0];
  for (const point of top) if (Math.abs(point[0] - x) < Math.abs(best[0] - x)) best = point;
  return best[1];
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

/** Carapace : fond, écailles cernées de stries, ombre du bas, bordure en plaques, reflets. */
function drawShell(c: CanvasRenderingContext2D, tones: DetailedTones) {
  engraveShape(c, TURTLE_SHELL, tones, 0.85);
  drawInside(c, TURTLE_SHELL, () => {
    const scutes: Point[][] = [];
    for (let i = 1; i < UPPER_SCUTES.length; i++)
      scutes.push(scuteShape(UPPER_SCUTES[i - 1], UPPER_SCUTES[i], (x) => shellTopAt(x) - 1, UPPER_SEAM));
    for (let i = 1; i < MIDDLE_SCUTES.length; i++)
      scutes.push(scuteShape(MIDDLE_SCUTES[i - 1], MIDDLE_SCUTES[i], UPPER_SEAM, LOWER_SEAM));
    for (const scute of scutes) drawScute(c, tones, scute);
    for (let x = -22; x < 22; x += 3.2)
      penLine(
        c,
        [
          [x, LOWER_SEAM(x)],
          [x * 1.04, 11],
        ],
        0.4,
        tones.ink,
      );
    hatchInside(c, TURTLE_SHELL, TURTLE_SHELL_HATCH_GUIDE, [0, -0.6], 9, tones.shade, 0.35, 0.1);
  });
  crossHatch(c, TURTLE_SHELL, TURTLE_SHELL_SHADOW, 0.5, 0.6, tones.deepShade, 0.13);
  penLine(c, TURTLE_SHELL.slice(0, 7), 0.9, tones.ink);
  drawWetGlints(c, tones, TURTLE_SHELL_GLINT);
}

/** Une écaille : son contour à l'encre et ses stries de croissance plus fines. */
function drawScute(c: CanvasRenderingContext2D, tones: DetailedTones, scute: Point[]) {
  const centerX = scute.reduce((sum, [x]) => sum + x, 0) / scute.length,
    centerY = scute.reduce((sum, [, y]) => sum + y, 0) / scute.length;
  thinLine(c, [...scute, scute[0]], 0.55, tones.ink, 1);
  for (const ring of GROWTH_RINGS) {
    const shrunk = scute.map(([x, y]): Point => [centerX + (x - centerX) * ring, centerY + (y - centerY) * ring]);
    thinLine(c, [...shrunk, shrunk[0]], 0.2, tones.hatch, 1);
  }
}

/** Tête de tortue : cou plissé, plaques sur le crâne, bec crochu, œil. */
function drawTurtleHead(c: CanvasRenderingContext2D, tones: DetailedTones) {
  const neck = tubeOutline(TURTLE_NECK, () => 6);
  engraveShape(c, neck, tones, 0.6);
  hatchInside(c, neck, TURTLE_NECK_HATCH_GUIDE, [0, -0.6], 6, tones.shade, 0.3, 0.1);
  engraveShape(c, TURTLE_HEAD, tones, 0.75);
  drawInside(c, TURTLE_HEAD, () => {
    for (const [x, y] of TURTLE_HEAD_PLATE_SPOTS)
      thinLine(
        c,
        [
          [x - 1.2, y + 0.5],
          [x, y - 0.6],
          [x + 1.2, y + 0.5],
          [x, y + 1.2],
          [x - 1.2, y + 0.5],
        ],
        0.2,
        tones.hatch,
        1,
      );
  });
  hatchInside(c, TURTLE_HEAD, TURTLE_JAW_HATCH_GUIDE, [0, -0.55], 5, tones.shade, 0.3, 0.1);
  penLine(c, TURTLE_BEAK, 0.55, tones.ink);
  drawDetailedEye(c, tones, [30.5, -1.6], 0.75, false);
}

/** Les pattes à segments, de la carapace à la pointe. */
const LEG_WIDTH = (t: number) => 2.8 * (1 - t) + 0.5;
/** Grains de la carapace. */
const CARAPACE_GRAINS = 70;

/** Crabe gravé, à moitié immergé, pinces levées. */
export function drawDetailedCrab(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = detailedTones(waveTones),
    sinkDepth = 5;
  c.save();
  c.beginPath();
  c.rect(-40, WATERLINE - 45, 80, 45);
  c.clip();
  c.translate(0, sinkDepth);
  for (const leg of CRAB_LEGS) for (const side of [leg, mirroredPoints(leg)]) drawLeg(c, tones, side);
  for (const side of [1, -1] as const) drawClaw(c, tones, side);
  for (const stalk of [CRAB_EYE_STALK, mirroredPoints(CRAB_EYE_STALK)]) drawLeg(c, tones, stalk, () => 1.5);
  drawCarapace(c, tones);
  for (const x of [-4, 4]) drawDetailedEye(c, tones, [x, -13], 1.3, false);
  c.restore();
  drawDetailedWater(c, tones, 30);
  drawSplash(c, tones, -16, WATERLINE, 4, -1);
  drawSplash(c, tones, 16, WATERLINE, 4, 1);
  drawDrops(c, tones, [-22, WATERLINE - 3], 5, 5, 55);
}

/** Une patte (ou une tige d'œil) : tube ombré, articulations marquées, poils fins. */
function drawLeg(c: CanvasRenderingContext2D, tones: DetailedTones, points: Point[], widthAt = LEG_WIDTH) {
  const outline = tubeOutline(points, widthAt);
  engraveShape(c, outline, tones, 0.55);
  hatchInside(c, outline, shiftPoints(points, 0, 0.6), [0, 0.35], 4, tones.shade, 0.3, 0.1);
  for (const [x, y] of points.slice(1, -1)) {
    thinLine(
      c,
      [
        [x - 1.4, y - 0.4],
        [x + 1.4, y + 0.4],
      ],
      0.35,
      tones.ink,
    );
    thinLine(
      c,
      [
        [x, y - 1.2],
        [x - 0.6, y - 2.2],
      ],
      0.12,
      tones.ink,
    );
  }
}

/** Une pince : bras ombré, main à tubercules, doigts aux bouts noircis et dentés. */
function drawClaw(c: CanvasRenderingContext2D, tones: DetailedTones, side: 1 | -1) {
  const place = (points: Point[]) => (side === 1 ? points : mirroredPoints(points));
  drawLeg(c, tones, place(CRAB_ARM), (t) => 5 - t * 1.5);
  for (const [finger, width] of [
    [CRAB_FIXED_FINGER, 3.4],
    [CRAB_BITING_FINGER, 3],
  ] as [Point[], number][]) {
    const outline = tubeOutline(place(finger), (t) => width * (1 - t) + 0.4);
    engraveShape(c, outline, tones, 0.55);
    drawInside(c, outline, () =>
      fillClosedCurve(
        c,
        tubeOutline(place(finger).slice(1), (t) => width * 0.6 * (1 - t) + 0.4),
        tones.shade,
      ),
    );
  }
  const hand = place(CRAB_CLAW_HAND);
  engraveShape(c, hand, tones, 0.75);
  hatchInside(c, hand, place(CRAB_CLAW_HATCH_GUIDE), [side * 0.55, 0], 8, tones.shade, 0.32, 0.1);
  const grains = fixedSequence(side === 1 ? 56 : 57);
  drawInside(c, hand, () => {
    for (let grain = 0; grain < 14; grain++)
      fillDisc(c, side * (-25 + grains() * 8), -24 + grains() * 9, 0.3 + grains() * 0.2, tones.ink);
  });
}

/** Carapace : fond, grains, ombre du bas en contre-hachures, bord denté, plis de la bouche. */
function drawCarapace(c: CanvasRenderingContext2D, tones: DetailedTones) {
  engraveShape(c, CRAB_CARAPACE, tones, 0.85);
  const grains = fixedSequence(58);
  drawInside(c, CRAB_CARAPACE, () => {
    for (let grain = 0; grain < CARAPACE_GRAINS; grain++)
      fillDisc(c, -15 + grains() * 30, -6 + grains() * 13, 0.15 + grains() * 0.25, tones.hatch);
    hatchInside(c, CRAB_CARAPACE, CRAB_CARAPACE_HATCH_GUIDE, [0, -0.55], 10, tones.shade, 0.35, 0.1);
  });
  crossHatch(c, CRAB_CARAPACE, CRAB_CARAPACE_SHADOW, 0.5, 0.6, tones.deepShade, 0.13);
  for (let tooth = -4; tooth <= 4; tooth++) {
    const x = tooth * 3.4,
      y = -6.4 + 0.022 * x * x;
    penLine(
      c,
      [
        [x - 1.2, y + 0.3],
        [x, y - 1],
        [x + 1.2, y + 0.3],
      ],
      0.4,
      tones.ink,
    );
  }
  penLine(c, CRAB_UPPER_MOUTH, 0.45, tones.ink);
  penLine(c, CRAB_LOWER_MOUTH, 0.3, tones.hatch);
  drawWetGlints(c, tones, CRAB_CARAPACE_GLINT);
}
