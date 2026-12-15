/**
 * detailed-serpent
 * Le serpent de mer du style « détaillé ». Ordre du dessin : la queue enroulée, deux anneaux inégaux, les cornes,
 * le cou, la collerette, puis la tête (mâchoire, crâne écailleux, gueule armée de crocs, œil, barbillons).
 * Tourné vers la droite, ligne d'eau en y = 8.
 */
import { Point, smoothCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { drawFangs, drawFin, engraveShape, flickLine, penLine } from '../../engraving-brush.js';
import { drawEntryWater, drawSplash } from '../../engraved-water.js';
import { SERPENT_NECK, SERPENT_TAIL } from '../monster-poses.js';
import {
  WATERLINE,
  archCenterline,
  bodyOutline,
  drawAboveWater,
  drawInside,
  fillPolygon,
  offsetPoint,
} from '../style-brush.js';
import { DetailedTones, detailedTones, drawDetailedEye, drawDrops, hatchInside } from './detailed-brush.js';
import { drawScaledBody } from './detailed-body.js';

/** Les deux anneaux, de tailles inégales : centre, demi-largeur, hauteur, épaisseur. */
const COILS: [number, number, number, number][] = [
  [-21, 6.8, 9.5, 6],
  [-1.5, 9.5, 15.5, 7.8],
];
/** Hauteur de la crête sur les anneaux et sur le cou. */
const CREST_HEIGHT = 2.6;
const SKULL: Point[] = [
  [20, -13],
  [20.5, -20],
  [24, -24.5],
  [30, -26],
  [36, -25],
  [41, -23.2],
  [44.5, -21.5],
  [44, -19.6],
  [38, -19],
  [31, -18],
  [26, -14.5],
  [23, -11.5],
];
const JAW: Point[] = [
  [24.5, -13],
  [30, -15.8],
  [36, -15],
  [41.5, -12.5],
  [41, -10.8],
  [35, -10.2],
  [28, -9.6],
  [23, -10],
];
const MOUTH: Point[] = [
  [44, -19.6],
  [38, -19],
  [31, -18],
  [27, -15],
  [30, -15.8],
  [36, -15],
  [41.5, -12.5],
];
const TONGUE: Point[] = [
  [32, -16.6],
  [38, -16.2],
  [43, -15.6],
  [47, -16.2],
];

/** Serpent de mer gravé en détail. */
export function drawDetailedSerpent(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = detailedTones(waveTones);
  drawScaledBody(
    c,
    tones,
    SERPENT_TAIL,
    (t) => 5.2 * (1 - t) + 0.6,
    (t) => (t < 0.75 ? 1.6 : 0),
  );
  drawEntryWater(c, tones, -38, WATERLINE, 7);
  for (const [centerX, radius, height, width] of COILS) {
    drawAboveWater(c, () =>
      drawScaledBody(
        c,
        tones,
        archCenterline(centerX, radius, height),
        (t) => width * (0.88 + 0.12 * t),
        (t) => (t > 0.12 && t < 0.88 ? CREST_HEIGHT : 0),
      ),
    );
    for (const side of [-1, 1]) drawEntryWater(c, tones, centerX + side * radius, WATERLINE, 7);
  }
  drawHorns(c, tones);
  drawAboveWater(c, () =>
    drawScaledBody(
      c,
      tones,
      SERPENT_NECK,
      (t) => 8.8 - t * 2.2,
      (t) => (t > 0.1 ? CREST_HEIGHT : 0),
    ),
  );
  drawEntryWater(c, tones, 15, WATERLINE, 9);
  drawSplash(c, tones, 19.5, WATERLINE, 4.5, 1);
  drawDrops(c, tones, [20, WATERLINE - 3], 7, 6, 3);
  drawFrill(c, tones);
  drawHead(c, tones);
}

/** Deux cornes balayées vers l'arrière, ombrées et annelées. */
function drawHorns(c: CanvasRenderingContext2D, tones: DetailedTones) {
  for (const [dx, dy] of [
    [0, 0],
    [3, 0.6],
  ]) {
    const horn: Point[] = [
        [26 + dx, -23 + dy],
        [22 + dx, -28 + dy],
        [17 + dx, -31.5 + dy],
        [13 + dx, -31.5 + dy],
      ],
      curve = smoothCurve(horn, 6),
      width = (t: number) => 2.6 * (1 - t) + 0.2,
      shape = bodyOutline(curve, width);
    engraveShape(c, shape, tones, 0.45);
    hatchInside(
      c,
      shape,
      [
        [12, -30],
        [20, -27],
        [28, -21],
      ],
      [0, -0.5],
      6,
      tones.shade,
      0.3,
      0.1,
    );
    for (let i = 2; i < curve.length - 3; i += 2)
      thinLine(
        c,
        [offsetPoint(curve, width, i, -1), offsetPoint(curve, width, i + 1, 0), offsetPoint(curve, width, i, 1)],
        0.2,
        tones.ink,
      );
  }
}

/** Collerette à rayons derrière la mâchoire. */
function drawFrill(c: CanvasRenderingContext2D, tones: DetailedTones) {
  drawFin(
    c,
    [22.5, -16],
    [
      [15.5, -23.5],
      [14, -19.5],
      [14, -15.5],
      [15.5, -12],
      [19, -9.5],
    ],
    tones,
  );
  for (let ray = 0; ray < 4; ray++)
    thinLine(
      c,
      [
        [22, -15.8],
        [16 + ray * 0.4, -21 + ray * 2.7],
      ],
      0.15,
      tones.hatch,
    );
}

/** Guides des hachures de la mâchoire et du crâne. */
const JAW_HATCH_GUIDE: Point[] = [
  [22, -8],
  [32, -8.6],
  [43, -10.5],
];
const SKULL_HATCH_GUIDE: Point[] = [
  [19, -11],
  [30, -16],
  [45, -19.2],
];

/** La tête : mâchoire hachurée et plissée, crâne écaillé, gueule, puis le visage. */
function drawHead(c: CanvasRenderingContext2D, tones: DetailedTones) {
  engraveShape(c, JAW, tones, 0.6);
  hatchInside(c, JAW, JAW_HATCH_GUIDE, [0, -0.45], 7, tones.shade, 0.32, 0.1);
  for (let fold = 0; fold < 4; fold++) {
    const jawFold: Point[] = [
      [26 + fold * 3, -9.7],
      [27 + fold * 3, -12.5 + fold * 0.2],
    ];
    thinLine(c, jawFold, 0.2, tones.hatch);
  }
  engraveShape(c, SKULL, tones, 0.75);
  drawInside(c, SKULL, () => drawHeadScales(c, tones));
  hatchInside(c, SKULL, SKULL_HATCH_GUIDE, [0, -0.45], 8, tones.shade, 0.35, 0.1);
  drawMouth(c, tones);
  drawFace(c, tones);
}

/** Écailles du crâne, en petits arcs alignés. */
function drawHeadScales(c: CanvasRenderingContext2D, tones: DetailedTones) {
  const rows = 6,
    columns = 9,
    size = 0.8;
  c.strokeStyle = tones.hatch;
  c.lineWidth = 0.18;
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const x = 21.5 + column * 2.2 + (row % 2) * 1.1,
        y = -24 + row * 1.6;
      c.beginPath();
      c.arc(x, y, size, Math.PI * 0.5, Math.PI * 1.5);
      c.stroke();
    }
}

/** Les deux pointes de la langue fourchue. */
const TONGUE_FORKS: Point[][] = [
  [
    [47, -16.2],
    [49.2, -17.8],
  ],
  [
    [47, -16.2],
    [49.4, -15.4],
  ],
];
/** Arcade au-dessus de l'œil, narine, et les deux barbillons qui flottent vers l'arrière. */
const BROW: Point[] = [
  [26.5, -23.4],
  [30, -25],
  [34.5, -24.4],
  [36.5, -23],
];
const NOSTRIL: Point[] = [
  [41.2, -22.6],
  [42.3, -22.4],
  [42.8, -21.6],
];
const BARBELS: Point[][] = [
  [
    [42.5, -21],
    [39, -27],
    [33, -29.5],
    [28, -28.5],
  ],
  [
    [41.5, -12],
    [38, -7],
    [33, -5.5],
    [30.5, -7],
  ],
];

/** Gueule ouverte : fond sombre, palais strié, langue fourchue et crocs. */
function drawMouth(c: CanvasRenderingContext2D, tones: DetailedTones) {
  fillPolygon(c, MOUTH, tones.ink);
  for (let ridge = 0; ridge < 4; ridge++) {
    const palateRidge: Point[] = [
      [30 + ridge * 3, -17.4 + ridge * 0.1],
      [31 + ridge * 3, -16.2 + ridge * 0.4],
    ];
    thinLine(c, palateRidge, 0.16, tones.hatch);
  }
  // La langue est tracée deux fois : un trait noir large, puis un plus fin et plus clair par-dessus.
  for (const [color, width] of [
    [tones.ink, 1.1],
    [tones.hatch, 0.5],
  ] as [string, number][]) {
    penLine(c, TONGUE, width, color);
    for (const fork of TONGUE_FORKS) flickLine(c, fork, width * 0.7, color);
  }
  drawFangs(c, [43.6, -19.5], [29.5, -17.8], 10, 1.7, 1, tones);
  drawFangs(c, [29.5, -15.6], [41, -12.7], 8, 1.4, -1, tones);
}

/** Arcade, œil à pupille fendue, rides, narine et deux barbillons qui flottent vers l'arrière. */
function drawFace(c: CanvasRenderingContext2D, tones: DetailedTones) {
  penLine(c, BROW, 1.1, tones.ink);
  drawDetailedEye(c, tones, [31.5, -21.6], 1.05, true);
  for (let wrinkle = 0; wrinkle < 3; wrinkle++) {
    const eyeWrinkle: Point[] = [
      [27.5 - wrinkle, -20 + wrinkle * 0.9],
      [29 - wrinkle * 0.5, -18.9 + wrinkle * 0.8],
    ];
    thinLine(c, eyeWrinkle, 0.2, tones.ink);
  }
  penLine(c, NOSTRIL, 0.45, tones.ink);
  for (const barbel of BARBELS) penLine(c, barbel, 0.4, tones.ink);
}
