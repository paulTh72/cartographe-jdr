/**
 * illuminated-whale
 * La baleine du style « bestiaire enluminé », le grand poisson des bestiaires. Ordre du dessin : deux jets qui
 * retombent en volutes comme des fleurs de lys et un jet droit, puis (au-dessus de l'eau) la queue fourchue et
 * les nageoires du dos en éventail dorées, le corps azur couvert d'écailles, le ventre blanc à bandes roses, la
 * nageoire du flanc, la mâchoire à défenses, la tête bossue, l'oreille en feuille, l'œil ; enfin l'eau en bandes.
 * Tournée vers la droite, ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, smoothCurve, spiralPoints, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { penLine } from '../../engraving-brush.js';
import {
  bodyBand,
  bodyOutline,
  drawAboveWater,
  drawInside,
  fillDisc,
  fillPolygon,
  offsetLine,
  offsetPoint,
  smoothCenterline,
  tangentAt,
} from '../style-brush.js';
import {
  IlluminatedTones,
  drawAlmondEye,
  drawGilded,
  drawIlluminatedWaves,
  illuminatedTones,
  outlineShape,
} from './illuminated-brush.js';

/** Échine du poisson, de la queue levée jusqu'à la nuque. */
const FISH_SPINE: Point[] = [
  [-34, -7],
  [-27, 1],
  [-16, 3],
  [-3, -1],
  [10, -3],
  [18, -1.5],
];
const FISH_HEAD: Point[] = [
  [13, -10],
  [20, -13.5],
  [28, -13.5],
  [34, -10.5],
  [38, -6],
  [39, -2],
  [33, -1.2],
  [25, 0],
  [18, 2.5],
  [13, 3],
];
const HEAD_SHADE: Point[] = [
  [28, -13.5],
  [34, -10.5],
  [38, -6],
  [39, -2],
  [33, -1.5],
  [35, -7],
];
const FISH_JAW: Point[] = [
  [17, 3],
  [25, 1.4],
  [33, 0.6],
  [37.5, 2],
  [35, 5.5],
  [27, 7.5],
  [19, 7.5],
];
const MOUTH: Point[] = [
  [38.5, -1.8],
  [33, -1],
  [25, 0.4],
  [19, 2.6],
  [25, 1.8],
  [33, 1],
  [37, 2.2],
];
const EAR: Point[] = [
  [17, -10.5],
  [12, -16],
  [15, -15.5],
  [16, -18.5],
  [19.5, -12.5],
];
const BROW: Point[] = [
  [23, -8.2],
  [27.5, -10.6],
  [32, -8.8],
  [27.5, -9.2],
];
const EYE: Point[] = [
  [24.6, -6.6],
  [27.4, -8.2],
  [30.2, -6.6],
  [27.4, -5.3],
];
/** Les nageoires en éventail : point d'attache, bouts des rayons, graine des points d'or. */
const FINS_BEHIND: [Point, Point[], number][] = [
  [
    [-33, -6],
    [
      [-41, -12],
      [-44, -19],
      [-39, -15.5],
      [-35, -21],
      [-33.5, -14],
      [-29, -18],
    ],
    21,
  ],
  [
    [-12, -6],
    [
      [-16, -12],
      [-12.5, -14],
      [-9, -13],
      [-5.5, -10.5],
      [-4, -6.5],
    ],
    22,
  ],
  [
    [3, -9],
    [
      [0.5, -14],
      [3.5, -16],
      [7, -15],
      [9.5, -11],
    ],
    23,
  ],
];
const FLANK_FIN: [Point, Point[], number] = [
  [10, 1],
  [
    [6, 5],
    [5.5, 8],
    [8.5, 9],
    [11.5, 7.5],
  ],
  24,
];
/** Le pied des jets, sur le front. */
const SPOUT_X = 24;
const SPOUT_Y = -13.5;
const TEETH = 8;
/** Les deux défenses : position de leur pied. */
const TUSKS = [35, 29];

/** Largeur du poisson : fine à la queue, bombée au milieu, encore large à la nuque. */
function fishWidth(t: number) {
  return 3 + 16 * Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.62)) ** 1.2;
}

/** Baleine de bestiaire. */
export function drawIlluminatedWhale(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = illuminatedTones(waveTones, ['azure']),
    curve = smoothCenterline(FISH_SPINE, 8);
  drawSpouts(c, tones);
  drawAboveWater(c, () => {
    for (const [base, tips, seed] of FINS_BEHIND) drawFanFin(c, tones, base, tips, seed);
    drawScaledBody(c, tones, curve);
    drawFanFin(c, tones, ...FLANK_FIN);
    drawJaw(c, tones);
    drawHead(c, tones);
  });
  drawIlluminatedWaves(c, tones, 44);
}

/** Un jet bleu cerné d'encre. */
function drawJet(c: CanvasRenderingContext2D, tones: IlluminatedTones, jet: Point[]) {
  penLine(c, jet, 1.9, tones.line);
  penLine(c, jet, 1.2, tones.waterLight);
}

/** Deux jets qui retombent en volutes, comme des fleurs de lys, et un jet droit fini par une goutte d'or. */
function drawSpouts(c: CanvasRenderingContext2D, tones: IlluminatedTones) {
  for (const side of [-1, 1]) {
    const jet: Point[] = [
      [SPOUT_X, SPOUT_Y],
      [SPOUT_X + side * 1, -21],
      [SPOUT_X + side * 4, -26],
      [SPOUT_X + side * 7.5, -25],
      [SPOUT_X + side * 7.5, -21.5],
      [SPOUT_X + side * 5.5, -21.5],
    ];
    drawJet(c, tones, jet);
    fillDisc(c, SPOUT_X + side * 5.3, -20.5, 0.6, tones.gold);
  }
  drawJet(c, tones, [
    [SPOUT_X, SPOUT_Y],
    [SPOUT_X, -29],
  ]);
  fillDisc(c, SPOUT_X, -29.8, 1, tones.gold);
}

/** Nageoire dorée en éventail : rayons bruns, bouts perlés de blanc. */
function drawFanFin(c: CanvasRenderingContext2D, tones: IlluminatedTones, base: Point, tips: Point[], seed: number) {
  drawGilded(c, tones, smoothCurve([base, ...tips, base], 2), seed);
  for (const tip of tips) thinLine(c, [base, tip], 0.35, tones.goldDark);
  for (const [x, y] of tips) fillDisc(c, x, y, 0.35, tones.white);
}

/** Le corps azur couvert d'écailles, le ventre blanc à bandes roses. */
function drawScaledBody(c: CanvasRenderingContext2D, tones: IlluminatedTones, curve: Point[]) {
  const body = bodyOutline(curve, fishWidth);
  fillClosedCurve(c, body, tones.azure);
  drawInside(c, body, () => {
    for (let i = 2; i < curve.length - 1; i += 2) {
      // Une rangée sur deux est décalée : les écailles se chevauchent en quinconce.
      for (let edge = -0.95 + ((i / 2) % 2) * 0.15; edge < 0.3; edge += 0.3) drawFishScale(c, tones, curve, i, edge);
    }
    fillClosedCurve(c, bodyBand(curve, fishWidth, 0.35, 1.1), tones.white);
    for (let i = 2; i < curve.length; i += 3)
      thinLine(
        c,
        [offsetPoint(curve, fishWidth, i, 0.42), offsetPoint(curve, fishWidth, i, 1.05)],
        0.45,
        tones.rose,
        2,
      );
    thinLine(c, offsetLine(curve, fishWidth, 0.35), 0.4, tones.line, 2);
  });
  outlineShape(c, tones, body, 0.85);
}

/** Une écaille en demi-cercle bordée d'encre, sombre sur le dos, rehaussée d'un trait blanc. */
function drawFishScale(
  c: CanvasRenderingContext2D,
  tones: IlluminatedTones,
  curve: Point[],
  index: number,
  edge: number,
) {
  const width = fishWidth(index / (curve.length - 1)),
    [tangentX, tangentY] = tangentAt(curve, index),
    [x, y] = offsetPoint(curve, fishWidth, index, edge),
    radius = Math.max(0.9, width * 0.08);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(tangentY, tangentX));
  c.fillStyle = edge < -0.4 ? tones.azureDark : tones.azure;
  c.strokeStyle = tones.line;
  c.lineWidth = 0.2;
  c.beginPath();
  c.arc(0, 0, radius, Math.PI * 0.5, Math.PI * 1.5);
  c.fill();
  c.stroke();
  c.strokeStyle = tones.white;
  c.lineWidth = 0.18;
  c.beginPath();
  c.arc(radius * 0.25, 0, radius * 0.6, Math.PI * 1.1, Math.PI * 1.4);
  c.stroke();
  c.restore();
}

/** Mâchoire de bête : fond rouge, rangée de dents blanches, deux défenses qui remontent. */
function drawJaw(c: CanvasRenderingContext2D, tones: IlluminatedTones) {
  fillClosedCurve(c, FISH_JAW, tones.azureDark);
  outlineShape(c, tones, FISH_JAW, 0.65);
  fillPolygon(c, smoothCurve(MOUTH, 2), tones.redDark);
  for (let i = 0; i < TEETH; i++) {
    const x = 37 - i * 2.1,
      y = -1.6 + i * 0.38,
      tooth: Point[] = [
        [x, y],
        [x - 0.6, y + 1.5],
        [x - 1.2, y + 0.15],
      ];
    fillPolygon(c, tooth, tones.white);
    thinLine(c, [...tooth, tooth[0]], 0.15, tones.line, 1);
  }
  for (const x of TUSKS) {
    const tusk: Point[] = [
      [x, 1.2],
      [x + 0.4, -4],
      [x + 1.6, -6],
      [x + 1.4, -3.5],
      [x + 1.6, 1],
    ];
    fillClosedCurve(c, tusk, tones.white);
    outlineShape(c, tones, tusk, 0.35);
  }
}

/** Crâne bossu ombré à l'avant, oreille en feuille, arcade dorée, œil en amande, narine en volute. */
function drawHead(c: CanvasRenderingContext2D, tones: IlluminatedTones) {
  fillClosedCurve(c, FISH_HEAD, tones.azure);
  drawInside(c, FISH_HEAD, () => {
    fillClosedCurve(c, HEAD_SHADE, tones.azureDark);
    for (let i = 0; i < 7; i++)
      thinLine(
        c,
        [
          [15 + i * 2.8, -11.8 + i * 0.1],
          [16 + i * 2.8, -10.4 + i * 0.1],
        ],
        0.3,
        tones.white,
      );
  });
  outlineShape(c, tones, FISH_HEAD, 0.85);
  fillClosedCurve(c, EAR, tones.red);
  outlineShape(c, tones, EAR, 0.45);
  thinLine(
    c,
    [
      [17.5, -11],
      [15.3, -15.6],
    ],
    0.3,
    tones.gold,
  );
  drawGilded(c, tones, BROW, 25);
  drawAlmondEye(c, tones, EYE, [27.8, -6.7], [0.85, 0.45]);
  thinLine(c, spiralPoints(37, -6.5, 0.9, 0, 1.2, 1, 0.7, 12), 0.3, tones.line);
}
