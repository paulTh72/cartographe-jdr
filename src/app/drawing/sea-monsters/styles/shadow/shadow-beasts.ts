/**
 * shadow-beasts
 * Le monstre à gueule ouverte, le dauphin, la dorade, la tortue et le crabe du style « ombre sous l'eau » : on
 * devine la bête sombre sous la surface, vue de dessus, et seul un bout crève l'eau (mâchoires, nageoire du dos,
 * dos de la carapace, pinces), entouré de rides. Pour chacun : l'ombre, les reflets, ce qui sort de l'eau, le
 * sillage. Tête vers la droite.
 */
import { Point, fillClosedCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { penLine } from '../../engraving-brush.js';
import {
  ShadowTones,
  drawHump,
  drawRipples,
  drawSoftBlob,
  drawSoftShape,
  drawSurfaceGlints,
  drawWake,
  shadowTones,
} from './shadow-brush.js';
import {
  DOLPHIN_DORSAL_FIN,
  DOLPHIN_UNDERWATER_BODY,
  DORADO_FIN_TIP,
  DORADO_HEAD_TIP,
  GAPING_LOWER_JAW,
  GAPING_UNDERWATER_BODY,
  GAPING_UPPER_JAW,
  TURTLE_FLIPPER_CORNERS,
  TURTLE_UNDERWATER_HEAD,
} from './shadow-beast-shapes.js';

/** Une pointe qui sort de l'eau (mâchoire, nageoire, pince) : plein hachuré et contour à la plume. */
function drawPokingTip(c: CanvasRenderingContext2D, shadow: ShadowTones, tip: Point[]) {
  fillClosedCurve(c, tip, shadow.waves.hatch);
  penLine(c, tip, 0.45, shadow.waves.ink);
}

/** Monstre deviné sous l'eau : long corps, grosse tête ; ses deux mâchoires ouvertes crèvent la surface. */
export function drawShadowGapingMonster(c: CanvasRenderingContext2D, tones: WaveTones) {
  const shadow = shadowTones(tones);
  drawSoftShape(c, shadow, GAPING_UNDERWATER_BODY, (t) => 2.5 + 9 * t ** 0.8);
  drawSoftBlob(c, shadow, [16, -2], 8, 6, 0.1);
  for (const side of [-1, 1])
    drawSoftShape(
      c,
      shadow,
      [
        [6, -2 + side * 4],
        [2, -2 + side * 10],
        [-3, -2 + side * 12],
      ],
      (t) => 3 * (1 - t) + 0.5,
    );
  drawSurfaceGlints(c, shadow, [-42, -12], [28, 10], 9);
  drawRipples(c, shadow, [20, -1], 6);
  drawPokingTip(c, shadow, GAPING_UPPER_JAW);
  drawPokingTip(c, shadow, GAPING_LOWER_JAW);
  for (let tooth = 0; tooth < 4; tooth++) {
    const x = 20 + tooth * 1.2;
    thinLine(
      c,
      [
        [x, -3 - tooth * 1.5],
        [x + 1, -2.6 - tooth * 1.5],
      ],
      0.3,
      tones.engravedPaper,
    );
  }
  drawWake(c, shadow, [26, -2], 0, 16);
}

/** Dauphin deviné sous l'eau : seule sa nageoire du dos dépasse, en laissant un sillage. */
export function drawShadowDolphin(c: CanvasRenderingContext2D, tones: WaveTones) {
  const shadow = shadowTones(tones);
  drawSoftShape(c, shadow, DOLPHIN_UNDERWATER_BODY, (t) => 1.5 + 8 * Math.sin(Math.PI * t) ** 0.6);
  for (const side of [-1, 1]) {
    drawSoftShape(
      c,
      shadow,
      [
        [-30, 1],
        [-34, 1 + side * 4],
        [-36, 1 + side * 7],
      ],
      (t) => 3 * (1 - t) + 0.5,
    );
    drawSoftShape(
      c,
      shadow,
      [
        [10, side * 4],
        [5, side * 8],
        [2, side * 9],
      ],
      (t) => 2.4 * (1 - t) + 0.4,
    );
  }
  drawSurfaceGlints(c, shadow, [-36, -10], [30, 10], 10);
  drawRipples(c, shadow, [0, -0.5], 4);
  drawPokingTip(c, shadow, DOLPHIN_DORSAL_FIN);
  drawWake(c, shadow, [4, -0.5], 0, 18);
}

/** Dorade devinée sous l'eau : un banc de poissons sombres, l'un d'eux bondit et retombe dans des rides. */
const SCHOOL: [Point, number][] = [
  [[-22, -5], 0.7],
  [[-14, 5], 0.8],
  [[-2, -3], 1],
  [[10, 6], 0.75],
];

/** Dorade et son banc. */
export function drawShadowDorado(c: CanvasRenderingContext2D, tones: WaveTones) {
  const shadow = shadowTones(tones);
  for (const [[x, y], size] of SCHOOL) {
    drawSoftShape(
      c,
      shadow,
      [
        [x - 12 * size, y],
        [x - 2 * size, y - 0.5],
        [x + 8 * size, y],
      ],
      (t) => size * (0.8 + 6 * Math.sin(Math.PI * t) ** 0.6),
    );
    for (const side of [-1, 1])
      drawSoftShape(
        c,
        shadow,
        [
          [x - 11 * size, y],
          [x - 15 * size, y + side * 3 * size],
        ],
        (t) => size * (1.8 - t),
      );
  }
  drawSurfaceGlints(c, shadow, [-32, -10], [24, 12], 11);
  drawRipples(c, shadow, [22, -1], 3.5);
  drawRipples(c, shadow, [-2, -3], 2.2, 2);
  drawPokingTip(c, shadow, DORADO_HEAD_TIP);
  drawPokingTip(c, shadow, DORADO_FIN_TIP);
}

/** Tortue devinée sous l'eau : carapace ovale, quatre nageoires, tête ; le haut de la carapace affleure. */
export function drawShadowTurtle(c: CanvasRenderingContext2D, tones: WaveTones) {
  const shadow = shadowTones(tones);
  for (const [side, front] of TURTLE_FLIPPER_CORNERS)
    drawSoftShape(
      c,
      shadow,
      [
        [front * 8, side * 7],
        [front * 12, side * 14],
        [front * 9, side * 19],
      ],
      (t) => (front > 0 ? 5 : 3.5) * (1 - t) + 0.6,
    );
  drawSoftBlob(c, shadow, [0, 0], 16, 11);
  drawSoftShape(c, shadow, TURTLE_UNDERWATER_HEAD, () => 5);
  drawSurfaceGlints(c, shadow, [-24, -14], [28, 14], 12);
  drawRipples(c, shadow, [0, 0], 7);
  drawHump(c, shadow, [0, -0.5], 6);
  for (const x of [-3, 2.5])
    thinLine(
      c,
      [
        [x, -3.4],
        [x + 0.6, 0.6],
      ],
      0.3,
      tones.ink,
    );
}

/** Crabe deviné sous l'eau : carapace ronde, pattes en étoile ; ses deux pinces sortent de l'eau. */
export function drawShadowCrab(c: CanvasRenderingContext2D, tones: WaveTones) {
  const shadow = shadowTones(tones);
  for (let leg = 0; leg < 8; leg++) drawShadowCrabLeg(c, shadow, leg);
  drawSoftBlob(c, shadow, [0, 0], 12, 8);
  drawSurfaceGlints(c, shadow, [-26, -12], [26, 12], 13);
  for (const side of [-1, 1]) drawShadowCrabClaw(c, shadow, side);
}

/** Une patte du crabe sous l'eau : quatre de chaque côté, en éventail vers l'arrière et vers l'avant. */
function drawShadowCrabLeg(c: CanvasRenderingContext2D, shadow: ShadowTones, leg: number) {
  const side = leg < 4 ? -1 : 1,
    angle = side === 1 ? -0.9 + (leg % 4) * 0.55 : Math.PI + 0.9 - (leg % 4) * 0.55;
  drawSoftShape(
    c,
    shadow,
    [
      [Math.cos(angle) * 9, Math.sin(angle) * 6],
      [Math.cos(angle) * 17, Math.sin(angle) * 11 - 2],
      [Math.cos(angle) * 23, Math.sin(angle) * 14],
    ],
    (t) => 2.2 * (1 - t) + 0.4,
  );
}

/** Un bras du crabe sous l'eau, et sa pince ouverte qui crève la surface ; `side` -1 à gauche, 1 à droite. */
function drawShadowCrabClaw(c: CanvasRenderingContext2D, shadow: ShadowTones, side: number) {
  drawSoftShape(
    c,
    shadow,
    [
      [side * 8, -4],
      [side * 12, -9],
      [side * 14, -12],
    ],
    (t) => 3.5 - t,
  );
  drawRipples(c, shadow, [side * 14, -11.5], 3);
  drawPokingTip(c, shadow, [
    [side * 12.5, -11.5],
    [side * 12, -16],
    [side * 14, -19],
    [side * 14.2, -15.5],
    [side * 15.5, -11.5],
  ]);
  drawPokingTip(c, shadow, [
    [side * 14.6, -12.5],
    [side * 16.5, -15],
    [side * 16, -18],
    [side * 15, -15],
  ]);
}
