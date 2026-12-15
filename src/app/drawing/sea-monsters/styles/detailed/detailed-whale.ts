/**
 * detailed-whale
 * Le cachalot du style « détaillé », d'une seule pièce. Ordre du dessin : la queue, le souffle, le corps (traits
 * qui suivent sa forme, contre-hachures, peau ridée, cicatrices, bernacles), la nageoire, la mâchoire étroite
 * et ses dents, l'œil dans ses plis, puis les remous. Tourné vers la droite, ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { drawFangs, engraveShape, penLine } from '../../engraving-brush.js';
import { drawSplash } from '../../engraved-water.js';
import { WATERLINE, drawInside, fillDisc, fixedSequence, strokeCircle } from '../style-brush.js';
import {
  DetailedTones,
  crossHatch,
  detailedTones,
  drawDetailedEye,
  drawDetailedWater,
  drawDrops,
  hatchInside,
} from './detailed-brush.js';

/** Le long front arrondi continue le dos ; la mâchoire étroite est glissée dessous. */
const OUTLINE: Point[] = [
  [-31, -3],
  [-27, -6.5],
  [-18, -7.5],
  [-6, -11],
  [8, -14],
  [22, -15],
  [31, -13.5],
  [36, -9.5],
  [37.5, -4],
  [36, 0.5],
  [31, 2.5],
  [21, 3.6],
  [10, 6],
  [-2, 8.5],
  [-16, 9],
  [-25, 5],
];
const LOWER_JAW: Point[] = [
  [33, 2.4],
  [35, 3.4],
  [33, 4.6],
  [22, 6.2],
  [13, 7.6],
  [11.5, 6.4],
  [21, 3.8],
];
const FLUKES: Point[] = [
  [-30, -3],
  [-34, -7],
  [-37, -12],
  [-41, -16.5],
  [-46, -17.5],
  [-43.5, -14.5],
  [-41.5, -10],
  [-36.5, -5],
  [-33.5, -9],
  [-30, -14],
  [-29.5, -19.5],
  [-26.5, -15],
  [-27.5, -9],
  [-27, -5.5],
];
const FLIPPER: Point[] = [
  [12, 3.5],
  [9, 6.5],
  [7.5, 9.5],
  [9.5, 10],
  [12.5, 8],
  [15, 5],
];
/** Traits qui suivent le corps, du dos au ventre ; les plus bas sont plus sombres. */
const BODY_LINES = 20;
const DARK_BODY_LINES_FROM = 10;
/** Filets d'eau de chaque côté du souffle. */
const SPOUT_JETS = 9;

/** Guides des hachures de la queue, de la nageoire et de la mâchoire, et zone d'ombre croisée de la queue. */
const FLUKES_HATCH_GUIDE: Point[] = [
  [-48, -14],
  [-38, -6],
  [-26, -12],
];
const FLUKES_CROSS_SHADOW: Point[] = [
  [-48, -12],
  [-30, 0],
  [-26, -8],
  [-40, -9],
];
const FLIPPER_HATCH_GUIDE: Point[] = [
  [6, 10],
  [15, 6],
];
const JAW_HATCH_GUIDE: Point[] = [
  [11, 8],
  [22, 6.6],
  [34, 4.8],
];
/** Pli sous l'œil, en bas. */
const EYE_LOWER_FOLD: Point[] = [
  [15, 1.6],
  [17, 2],
  [19.5, 1.6],
];

/** Cachalot gravé en détail. */
export function drawDetailedWhale(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = detailedTones(waveTones);
  drawFlukes(c, tones);
  drawSpout(c, tones, [28, -14.8]);
  drawBody(c, tones);
  engraveShape(c, FLIPPER, tones, 0.5);
  hatchInside(c, FLIPPER, FLIPPER_HATCH_GUIDE, [0.2, -0.55], 7, tones.shade, 0.3, 0.1);
  engraveShape(c, LOWER_JAW, tones, 0.55);
  hatchInside(c, LOWER_JAW, JAW_HATCH_GUIDE, [0, -0.5], 4, tones.shade, 0.3, 0.1);
  drawFangs(c, [32.5, 2.5], [17, 4.6], 10, 1.2, -1, tones);
  drawEyeFolds(c, tones);
  drawDetailedWater(c, tones, 34);
  drawSplash(c, tones, -27, WATERLINE, 5, -1);
  drawSplash(c, tones, 33, WATERLINE, 4.5, 1);
  drawDrops(c, tones, [-28, WATERLINE - 4], 7, 7, 41);
}

/** La queue levée, hachurée et ombrée de hachures croisées. */
function drawFlukes(c: CanvasRenderingContext2D, tones: DetailedTones) {
  engraveShape(c, FLUKES, tones, 0.6);
  hatchInside(c, FLUKES, FLUKES_HATCH_GUIDE, [0, -0.45], 14, tones.shade, 0.32, 0.08);
  crossHatch(c, FLUKES, FLUKES_CROSS_SHADOW, 0.6, 0.6, tones.deepShade, 0.14);
}

/** Le petit œil enfoncé et les plis de peau autour. */
function drawEyeFolds(c: CanvasRenderingContext2D, tones: DetailedTones) {
  drawDetailedEye(c, tones, [17, 0.2], 0.75, false);
  for (let fold = 0; fold < 3; fold++) {
    const upperFold: Point[] = [
      [14.5 - fold * 0.4, -0.8 - fold * 0.6],
      [17, -1.3 - fold * 0.7],
      [19.8 + fold * 0.4, -0.8 - fold * 0.6],
    ];
    thinLine(c, upperFold, 0.16, tones.hatch);
  }
  thinLine(c, EYE_LOWER_FOLD, 0.16, tones.hatch);
}

/** Zones d'ombre croisée du ventre : une large, puis une plus serrée tout en bas. */
const BELLY_SHADOW: Point[] = [
  [-30, 2],
  [-10, 2],
  [10, -1],
  [30, -2],
  [40, 4],
  [10, 12],
  [-20, 12],
];
const LOWER_BELLY_SHADOW: Point[] = [
  [-30, 5],
  [10, 4],
  [30, 2],
  [30, 12],
  [-30, 12],
];

/** Le corps : fond, traits en long, contre-hachures du ventre, peau ridée, cicatrices, bernacles et contour. */
function drawBody(c: CanvasRenderingContext2D, tones: DetailedTones) {
  fillClosedCurve(c, OUTLINE, tones.engravedPaper);
  for (let line = 0; line < BODY_LINES; line++) {
    const down = line * 1.05,
      dark = line > DARK_BODY_LINES_FROM,
      guide: Point[] = [
        [-32, -6 + down],
        [-6, -11 + down * 0.95],
        [22, -15 + down * 0.9],
        [36, -10 + down * 0.6],
      ];
    hatchInside(c, OUTLINE, guide, [0, 0], 1, dark ? tones.shade : tones.hatch, dark ? 0.34 : 0.15, 0.15);
  }
  crossHatch(c, OUTLINE, BELLY_SHADOW, 0.45, 0.6, tones.deepShade, 0.16);
  crossHatch(c, OUTLINE, LOWER_BELLY_SHADOW, -0.6, 0.7, tones.deepShade, 0.14);
  drawInside(c, OUTLINE, () => drawWrinkles(c, tones));
  drawScars(c, tones);
  drawBarnacleCluster(c, tones, [31, -9], 6, 31);
  drawBarnacleCluster(c, tones, [6, -10.5], 5, 32);
  penLine(c, OUTLINE.slice(0, 10), 0.6, tones.ink);
  penLine(c, OUTLINE.slice(9), 1, tones.ink);
}

/** Peau ridée du cachalot : ondulations en travers, derrière la tête. */
function drawWrinkles(c: CanvasRenderingContext2D, tones: DetailedTones) {
  for (let x = -14; x < 14; x += 1.8) {
    const wrinkle: Point[] = [];
    for (let y = -13; y < 6; y += 1.4) wrinkle.push([x + Math.sin(y * 1.3 + x) * 0.35, y]);
    thinLine(c, wrinkle, 0.15, tones.hatch, 2);
  }
}

/** Cicatrices de combats sur le dos. */
function drawScars(c: CanvasRenderingContext2D, tones: DetailedTones) {
  const next = fixedSequence(21),
    scars = 7;
  for (let scar = 0; scar < scars; scar++) {
    const x = -4 + next() * 32,
      y = -11 + next() * 5;
    penLine(
      c,
      [
        [x - 1.6, y + 0.3],
        [x, y - 0.2],
        [x + 1.8, y + 0.5],
      ],
      0.25,
      tones.ink,
    );
  }
}

/** Un amas de bernacles autour d'un point. */
function drawBarnacleCluster(
  c: CanvasRenderingContext2D,
  tones: DetailedTones,
  [x, y]: Point,
  count: number,
  seed: number,
) {
  const next = fixedSequence(seed);
  for (let barnacle = 0; barnacle < count; barnacle++)
    drawBarnacle(c, tones, x + (next() - 0.5) * 4, y + (next() - 0.5) * 2.5, 0.4 + next() * 0.4);
}

/** Une bernacle : coquille claire cerclée, trou noir et petites côtes. */
function drawBarnacle(c: CanvasRenderingContext2D, tones: DetailedTones, x: number, y: number, size: number) {
  const ribs = 5;
  fillDisc(c, x, y, size, tones.engravedPaper);
  strokeCircle(c, x, y, size, 0.2, tones.ink);
  fillDisc(c, x + size * 0.1, y - size * 0.1, size * 0.35, tones.ink);
  for (let rib = 0; rib < ribs; rib++) {
    const angle = (rib / ribs) * Math.PI * 2;
    thinLine(
      c,
      [
        [x + Math.cos(angle) * size * 0.45, y + Math.sin(angle) * size * 0.45],
        [x + Math.cos(angle) * size, y + Math.sin(angle) * size],
      ],
      0.1,
      tones.hatch,
    );
  }
}

/** Souffle : deux gerbes de filets fins qui montent, s'ouvrent et retombent, puis des gouttes. */
function drawSpout(c: CanvasRenderingContext2D, tones: DetailedTones, [x, y]: Point) {
  for (const side of [-1, 1])
    for (let jet = 0; jet < SPOUT_JETS; jet++) {
      const spread = 2.5 + jet * 1.5,
        top = y - 19 + jet;
      penLine(
        c,
        [
          [x + side * 0.4, y],
          [x + side * (0.5 + jet * 0.25), y - 10],
          [x + side * spread * 0.6, top],
          [x + side * spread, top - 0.6],
          [x + side * (spread + 2.3), top + 1.6],
          [x + side * (spread + 3), top + 4 + jet * 0.8],
        ],
        0.45 - jet * 0.03,
        jet % 2 ? tones.hatch : tones.ink,
      );
    }
  drawDrops(c, tones, [x, y - 14], 14, 18, 55);
}
