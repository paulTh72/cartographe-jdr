/**
 * ink-octopus
 * La pieuvre au lavis du style « encre de Chine ». Ordre du dessin : la mer, huit bras d'un seul coup de pinceau
 * chacun, finis en crosse et semés de ventouses en points, puis le sac du corps en grosse tache ronde plus chargée
 * en haut à droite, ses taches, les deux yeux saillants. Ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, smoothCurve, spiralPoints, taperedStroke } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { flickLine } from '../../engraving-brush.js';
import { WATERLINE, drawAboveWater, fillDisc, fillEllipse, fixedSequence, offsetPoint } from '../style-brush.js';
import { InkTones, brushWidth, drawBrushSea, drawSplatter, drawWashStroke, inkTones } from './ink-brush.js';

/** Les huit bras, de leur base vers leur bout ; les quatre premiers partent à gauche. */
const ARMS: Point[][] = [
  [
    [-5, 3],
    [-11, -2],
    [-15, -11],
    [-13, -18],
  ],
  [
    [-6, 5],
    [-15, 2],
    [-23, -4],
    [-25, -11],
  ],
  [
    [-6, 7],
    [-17, 8],
    [-28, 4],
    [-33, -2],
  ],
  [
    [-4, 8],
    [-12, 12],
    [-25, 12.5],
    [-36, 9],
  ],
  [
    [4, 3],
    [10, -3],
    [13, -12],
    [11, -18],
  ],
  [
    [5, 5],
    [14, 1],
    [22, -5],
    [24, -12],
  ],
  [
    [6, 7],
    [16, 8],
    [27, 4],
    [32, -2],
  ],
  [
    [4, 8],
    [12, 12],
    [24, 12.5],
    [35, 9],
  ],
];
const SAC: Point[] = [
  [-8, 4],
  [-10, -4],
  [-9.5, -12],
  [-6, -18.5],
  [0, -21.5],
  [5.5, -19],
  [9.2, -12.5],
  [10, -4],
  [8, 4],
];
/** L'encre plus chargée en haut à droite du sac, puis plus sombre encore sur le bord. */
const SAC_SHADE: Point[] = [
  [-2, -20.5],
  [5.5, -19],
  [9.2, -12.5],
  [10, -4],
  [8, 4],
  [4, 4],
  [6, -6],
  [5, -14],
];
const SAC_DARK: Point[] = [
  [3, -20.5],
  [7.5, -16.5],
  [9.6, -9],
  [9.4, -2],
  [7.8, -2],
  [7.5, -10],
  [5.5, -16],
];
/** Bord droit du sac, d'un trait noir qui gonfle au milieu. */
const SAC_RIM: Point[] = [
  [-6, -18.5],
  [0, -21.6],
  [5.5, -19.1],
  [9.3, -12.5],
  [10.1, -4],
  [8.2, 3],
];
/** Bord gauche, plus léger. */
const SAC_LEFT_EDGE: Point[] = [
  [-9.8, -6],
  [-9.6, -12],
  [-7, -17],
];
/** Rayon de la crosse au bout d'un bras. */
const CURL_RADIUS = 2.8;
/** Une ventouse toutes les tant de positions du bras. */
const SUCKER_EVERY = 5;
const SKIN_SPOTS = 16;

/** Pieuvre au lavis. */
export function drawInkOctopus(c: CanvasRenderingContext2D, tones: WaveTones) {
  const ink = inkTones(tones);
  drawBrushSea(c, ink, 40, 88);
  ARMS.forEach((arm, i) => drawArm(c, ink, arm, i));
  drawSac(c, ink);
  drawEyes(c, ink);
  drawSplatter(c, ink, [0, -6], 14, 14, 92);
}

/** Le bras suivi d'une crosse qui s'enroule vers l'intérieur. */
function curledArm(points: Point[], turn: 1 | -1): Point[] {
  const last = points[points.length - 1],
    before = points[points.length - 2],
    heading = Math.atan2(last[1] - before[1], last[0] - before[0]),
    centerX = last[0] + Math.cos(heading + (turn * Math.PI) / 2) * CURL_RADIUS,
    centerY = last[1] + Math.sin(heading + (turn * Math.PI) / 2) * CURL_RADIUS;
  return [
    ...points,
    ...spiralPoints(centerX, centerY, CURL_RADIUS, heading - (turn * Math.PI) / 2, 0.75, turn, 0.55, 6).slice(1),
  ];
}

/** Un bras : un coup de pinceau, puis deux rangées de ventouses en points qui rapetissent vers le bout. */
function drawArm(c: CanvasRenderingContext2D, ink: InkTones, arm: Point[], index: number) {
  const leftSide = index < 4,
    points = curledArm(arm, leftSide ? -1 : 1),
    behind = index % 4 === 0;
  drawAboveWater(c, () =>
    drawWashStroke(c, ink, points, 5.2 - (index % 4) * 0.35, {
      tone: behind ? ink.pale : ink.middle,
      seed: 30 + index,
    }),
  );
  const curve = smoothCurve(points, 12),
    count = curve.length,
    side = leftSide ? 1 : -1;
  for (let i = 10; i < count * 0.85; i += SUCKER_EVERY) {
    const radius = 0.4 * (1 - i / count) + 0.1;
    for (const fraction of [0.55, 0.2]) {
      const [x, y] = offsetPoint(curve, (t) => brushWidth(5, t), i + (fraction < 0.4 ? 2 : 0), side * fraction);
      if (y < WATERLINE) fillDisc(c, x, y, radius, fraction > 0.4 ? ink.black : ink.dark);
    }
  }
}

/** Le sac du corps : tache ronde, le bord gauche laissé « perdu », du blanc volant et des taches de peau. */
function drawSac(c: CanvasRenderingContext2D, ink: InkTones) {
  fillClosedCurve(c, SAC, ink.paper);
  fillClosedCurve(c, SAC, ink.pale);
  fillClosedCurve(c, SAC_SHADE, ink.middle);
  fillClosedCurve(c, SAC_DARK, ink.dark);
  taperedStroke(c, SAC_RIM, (t) => 1.5 * Math.sin(Math.PI * t) ** 0.4, ink.black, 8);
  flickLine(c, SAC_LEFT_EDGE, 0.5, ink.dark);
  drawSacTexture(c, ink);
}

/** Traînées de pinceau sec et taches de la peau du sac. */
function drawSacTexture(c: CanvasRenderingContext2D, ink: InkTones) {
  const flying = fixedSequence(90),
    streaks = 6;
  for (let streak = 0; streak < streaks; streak++) {
    const x = -5 + flying() * 11;
    const streakLine: Point[] = [
      [x, -17 + flying() * 3],
      [x + 1.2, -11 + flying() * 3],
      [x + 0.8, -5 + flying() * 2],
    ];
    flickLine(c, streakLine, 0.3, ink.flyingWhite);
  }
  const spots = fixedSequence(91);
  for (let spot = 0; spot < SKIN_SPOTS; spot++)
    fillDisc(c, -6 + spots() * 12, -17 + spots() * 15, 0.25 + spots() * 0.45, spots() < 0.5 ? ink.dark : ink.black);
}

/** Les deux yeux saillants, pupille en barre, sous une paupière d'un coup de pinceau. */
function drawEyes(c: CanvasRenderingContext2D, ink: InkTones) {
  for (const [x, facing] of [
    [-5.2, 1],
    [5.4, -1],
  ]) {
    fillDisc(c, x, 1, 1.4, ink.paper);
    fillEllipse(c, [x, 1.1], 1.05, 0.42, 0, ink.black);
    taperedStroke(
      c,
      [
        [x - 2.4 * facing, 0],
        [x - 0.4 * facing, -1.6],
        [x + 2.2 * facing, -0.4],
      ],
      (t) => 1.2 * Math.sin(Math.PI * t) ** 0.5,
      ink.black,
      6,
    );
    flickLine(
      c,
      [
        [x - 1.5 * facing, 2.6],
        [x + 1.6 * facing, 2.8],
      ],
      0.4,
      ink.dark,
    );
  }
}
