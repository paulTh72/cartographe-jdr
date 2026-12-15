/**
 * horror-serpent
 * Le serpent du style « horrifique », un poisson des abysses géant. Ordre du dessin : la queue sombre et sa
 * nageoire déchirée, les remous, les deux anneaux, le cou, puis la tête : fond rouge de la gueule, crocs en
 * aiguilles, mâchoire, crâne, trois yeux laiteux, leurre lumineux au bout d'une tige, filets de bave.
 * Tourné vers la droite, ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, smoothCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { drawEntryWater } from '../../engraved-water.js';
import { penLine } from '../../engraving-brush.js';
import { SERPENT_COILS, SERPENT_NECK, SERPENT_TAIL } from '../monster-poses.js';
import {
  WATERLINE,
  archCenterline,
  drawAboveWater,
  drawInside,
  fillDisc,
  fillPolygon,
  strokeCircle,
} from '../style-brush.js';
import { HorrorTones, drawDarkBody, drawDrool, drawMilkyEye, drawNeedleTeeth, horrorTones } from './horror-brush.js';

/** Crâne bas, à peine plus haut que l'œil. */
const SKULL: Point[] = [
  [20.5, -14],
  [21.5, -21],
  [26, -25],
  [32, -25.5],
  [38, -24],
  [43, -22.5],
  [43.5, -21],
  [37, -20.5],
  [30, -19.5],
  [25, -16.5],
  [23, -12],
];
/** Mâchoire du bas énorme, grande ouverte. */
const JAW: Point[] = [
  [23, -12],
  [27, -13.5],
  [33, -10.5],
  [40, -5.5],
  [44, -3.5],
  [43.5, -1.8],
  [36, -2.5],
  [28, -5.5],
  [22.5, -8],
];
/** Le fond de la gueule, chair rouge sombre. */
const MOUTH: Point[] = [
  [43, -21.2],
  [37, -20.5],
  [30, -19.5],
  [25, -15.5],
  [33, -10.5],
  [40, -5.5],
  [44, -3.8],
  [44, -12],
];
/** Le haut du crâne, plus clair. */
const SKULL_LIGHT: Point[] = [
  [22, -20],
  [26, -24.5],
  [32, -25.5],
  [38, -24],
  [32, -22.5],
  [25, -19],
];
/** Trois yeux de tailles inégales : centre et rayon. */
const EYES: [Point, number][] = [
  [[30, -22], 1.5],
  [[34.5, -22.5], 0.8],
  [[26.5, -21], 0.65],
];
/** La tige du leurre, qui part du front, et la lumière à son bout. */
const LURE_STALK: Point[] = [
  [33, -25.3],
  [36, -32],
  [42, -34.5],
  [46, -31],
];
const LURE: Point = [46, -30.4];
/** Filets de bave : point d'attache et longueur. */
const DROOLS: [Point, number][] = [
  [[36, -2.5], 6],
  [[40.5, -2.2], 8.5],
  [[31, -4.5], 4.5],
];
/** Les anneaux sont un peu plus minces que dans les autres styles : la bête paraît décharnée. */
const COIL_THINNING = 0.85;

/** Serpent des abysses. */
export function drawHorrorSerpent(c: CanvasRenderingContext2D, tones: WaveTones) {
  const horror = horrorTones(tones);
  drawDarkBody(
    c,
    horror,
    SERPENT_TAIL,
    (t) => 4.4 * (1 - t) + 0.4,
    (t) => (t < 0.7 ? 1.8 : 0),
    1,
  );
  drawEntryWater(c, tones, -38, WATERLINE, 7);
  for (const [centerX, radius, height, width] of SERPENT_COILS) {
    const finAt = (t: number) => (t > 0.12 && t < 0.88 ? 3 : 0);
    drawAboveWater(c, () =>
      drawDarkBody(
        c,
        horror,
        archCenterline(centerX, radius, height),
        () => width * COIL_THINNING,
        finAt,
        centerX + 40,
      ),
    );
    for (const side of [-1, 1]) drawEntryWater(c, tones, centerX + side * radius, WATERLINE, 7);
  }
  drawAboveWater(c, () =>
    drawDarkBody(
      c,
      horror,
      SERPENT_NECK,
      (t) => 7.6 - t * 2.4,
      (t) => (t > 0.1 ? 3 : 0),
      9,
    ),
  );
  drawEntryWater(c, tones, 15, WATERLINE, 9);
  drawHead(c, horror);
}

/** La tête : gueule ouverte, crocs, mâchoire et crâne, yeux, leurre, bave. */
function drawHead(c: CanvasRenderingContext2D, horror: HorrorTones) {
  drawGapingMouth(c, horror);
  drawJawAndSkull(c, horror);
  for (const [center, radius] of EYES) drawMilkyEye(c, horror, center, radius);
  drawLure(c, horror);
  for (const [start, length] of DROOLS) drawDrool(c, horror, start, length);
}

/** Le fond rouge de la gueule, plissé, et les deux rangées de crocs en aiguilles. */
function drawGapingMouth(c: CanvasRenderingContext2D, horror: HorrorTones) {
  fillPolygon(c, smoothCurve(MOUTH, 4), horror.gore);
  for (let fold = 0; fold < 4; fold++) {
    const mouthFold: Point[] = [
      [29 + fold * 2.5, -17.5 + fold * 1.5],
      [34 + fold * 2.5, -16 + fold * 2.2],
    ];
    thinLine(c, mouthFold, 0.25, horror.dark);
  }
  drawNeedleTeeth(c, horror, [42.5, -21], [27, -19], 9, 3.5, 1, 5);
  drawNeedleTeeth(c, horror, [27.5, -12.5], [43.5, -3.6], 10, 3.6, -1, 6);
}

/** Mâchoire et crâne sombres, ridés de veines pâles. */
function drawJawAndSkull(c: CanvasRenderingContext2D, horror: HorrorTones) {
  fillClosedCurve(c, JAW, horror.dark);
  drawInside(c, JAW, () => {
    for (let wrinkle = 0; wrinkle < 5; wrinkle++) {
      const jawWrinkle: Point[] = [
        [23 + wrinkle * 4, -7.5 + wrinkle * 1.2],
        [25 + wrinkle * 4, -10 + wrinkle * 1.4],
      ];
      penLine(c, jawWrinkle, 0.3, horror.vein);
    }
  });
  penLine(c, JAW.slice(2, 7), 0.7, horror.ink);
  fillClosedCurve(c, SKULL, horror.dark);
  drawInside(c, SKULL, () => {
    fillClosedCurve(c, SKULL_LIGHT, horror.flesh);
    for (let wrinkle = 0; wrinkle < 5; wrinkle++) {
      const skullWrinkle: Point[] = [
        [24 + wrinkle * 3.5, -24 + wrinkle * 0.3],
        [26 + wrinkle * 3.5, -21.5 + wrinkle * 0.3],
      ];
      penLine(c, skullWrinkle, 0.3, horror.vein);
    }
  });
  penLine(c, SKULL.slice(0, 7), 0.6, horror.ink);
}

/** Leurre lumineux au bout de sa tige, comme la baudroie. */
function drawLure(c: CanvasRenderingContext2D, horror: HorrorTones) {
  penLine(c, LURE_STALK, 0.45, horror.ink);
  fillDisc(c, LURE[0], LURE[1], 3, horror.halo);
  fillDisc(c, LURE[0], LURE[1], 1.2, horror.glow);
  strokeCircle(c, LURE[0], LURE[1], 1.2, 0.2, horror.ink);
}
