/**
 * illuminated-octopus
 * La pieuvre du style « bestiaire enluminé ». Ordre du dessin : huit bras rouges disposés comme un ornement,
 * chacun fini en volute et semé de ventouses d'or, l'eau en bandes, le corps en vase azur orné de bandes d'or,
 * la couronne à trois fleurons, puis le visage : grands yeux cerclés de rouge à pupille en barre, paupière
 * dorée, volutes sur les joues. Ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, spiralPoints, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import {
  WATERLINE,
  bodyBand,
  bodyOutline,
  drawAboveWater,
  drawInside,
  fillDisc,
  fillEllipse,
  fillPolygon,
  offsetPoint,
  smoothCenterline,
  strokeCircle,
} from '../style-brush.js';
import {
  IlluminatedTones,
  drawGilded,
  drawIlluminatedWaves,
  drawWhiteHatching,
  illuminatedTones,
  outlineShape,
} from './illuminated-brush.js';

/** Les bras de gauche, de leur base vers leur bout ; ceux de droite en sont le reflet exact. */
const ORNAMENT_ARMS: Point[][] = [
  [
    [-5, 7],
    [-9, 0],
    [-11, -8],
    [-10.5, -15],
  ],
  [
    [-6, 7.5],
    [-14, 4],
    [-19, -3],
    [-21, -10],
  ],
  [
    [-6.5, 8],
    [-17, 7.5],
    [-26, 3],
    [-30, -3],
  ],
  [
    [-6, 8.5],
    [-17, 10],
    [-29, 9],
    [-37, 5],
  ],
];
/** Rayon de la volute du premier bras ; chaque bras suivant a une volute un peu plus petite. */
const CURL_RADIUS = 2.6;
const CURL_SHRINK = 0.2;
const MANTLE: Point[] = [
  [-8, WATERLINE],
  [-10, -1],
  [-9.5, -10],
  [-6.5, -18],
  [0, -21.5],
  [6.5, -18],
  [9.5, -10],
  [10, -1],
  [8, WATERLINE],
];
const MANTLE_SHADE: Point[] = [
  [3, -21],
  [8, -16],
  [10.5, -6],
  [10.5, WATERLINE],
  [6, WATERLINE],
  [8, -8],
  [6, -17],
];
/** Bandes d'or du corps : hauteur et motif. */
const GOLD_BANDS: [number, 'zigzag' | 'pearls'][] = [
  [-15, 'zigzag'],
  [-10.5, 'pearls'],
  [4.5, 'zigzag'],
];
const BAND_HALF_HEIGHT = 1.1;
const CROWN: Point[] = [
  [-4.5, -20.3],
  [-5.2, -24],
  [-3, -22.4],
  [-1.4, -26],
  [0, -22.8],
  [1.6, -26],
  [3.2, -22.4],
  [5.3, -24],
  [4.6, -20.3],
  [0, -21.4],
];
const CROWN_POINTS: Point[] = [
  [-5.2, -24],
  [-1.4, -26],
  [1.6, -26],
  [5.3, -24],
];
/** Les deux yeux : position et sens (1 pour celui de gauche). */
const EYES: [number, 1 | -1][] = [
  [-4.2, 1],
  [4.4, -1],
];
const EYE_Y = -4.2;
/** Une ventouse toutes les tant de positions le long du bras. */
const SUCKER_EVERY = 4;

/** Pieuvre de bestiaire. */
export function drawIlluminatedOctopus(c: CanvasRenderingContext2D, waveTones: WaveTones) {
  const tones = illuminatedTones(waveTones, ['red', 'azure']);
  ORNAMENT_ARMS.forEach((arm, i) => {
    const radius = CURL_RADIUS - i * CURL_SHRINK,
      left = curledArm(arm, -1, radius),
      right = curledArm(
        arm.map(([x, y]): Point => [-x, y]),
        1,
        radius,
      );
    drawAboveWater(c, () => drawArm(c, tones, left, 1));
    drawAboveWater(c, () => drawArm(c, tones, right, -1));
  });
  drawIlluminatedWaves(c, tones, 42);
  drawMantle(c, tones);
  drawCrown(c, tones);
  for (const [x, side] of EYES) drawEye(c, tones, x, side);
}

/** Le bras suivi d'une volute qui s'enroule vers l'intérieur. */
function curledArm(points: Point[], turn: 1 | -1, radius: number): Point[] {
  const last = points[points.length - 1],
    before = points[points.length - 2],
    heading = Math.atan2(last[1] - before[1], last[0] - before[0]),
    centerX = last[0] + Math.cos(heading + (turn * Math.PI) / 2) * radius,
    centerY = last[1] + Math.sin(heading + (turn * Math.PI) / 2) * radius;
  return [
    ...points,
    ...spiralPoints(centerX, centerY, radius, heading - (turn * Math.PI) / 2, 0.9, turn, 0.6, 8).slice(1),
  ];
}

/** Largeur d'un bras, de la base à la pointe. */
function armWidth(t: number) {
  return 4.2 * (1 - t) + 0.6;
}

/** Bras rouge, rose côté ventouses, sombre côté dos, rehaussé de blanc, semé de ventouses d'or cerclées. */
function drawArm(c: CanvasRenderingContext2D, tones: IlluminatedTones, points: Point[], side: 1 | -1) {
  const curve = smoothCenterline(points, 8),
    shape = bodyOutline(curve, armWidth);
  fillClosedCurve(c, shape, tones.red);
  drawInside(c, shape, () => {
    fillClosedCurve(c, bodyBand(curve, armWidth, side * 0.15, side * 1.1), tones.rose);
    fillClosedCurve(c, bodyBand(curve, armWidth, -side * 0.55, -side * 1.1), tones.redDark);
  });
  drawWhiteHatching(c, tones, curve, armWidth, { edge: -side * 0.35, step: 2, length: -side * 0.25, to: 0.85 });
  outlineShape(c, tones, shape, 0.65);
  for (let p = 5; p < curve.length - 4; p += SUCKER_EVERY) {
    const [x, y] = offsetPoint(curve, armWidth, p, side * 0.62),
      radius = armWidth(p / (curve.length - 1)) * 0.17;
    fillDisc(c, x, y, radius, tones.gold);
    strokeCircle(c, x, y, radius, 0.18, tones.line);
    fillDisc(c, x - radius * 0.25, y - radius * 0.25, radius * 0.3, tones.white);
  }
}

/** Le corps en vase : azur ombré à droite, bandes d'or ornées, rehauts blancs à gauche. */
function drawMantle(c: CanvasRenderingContext2D, tones: IlluminatedTones) {
  fillClosedCurve(c, MANTLE, tones.azure);
  drawInside(c, MANTLE, () => {
    fillClosedCurve(c, MANTLE_SHADE, tones.azureDark);
    for (const [y, pattern] of GOLD_BANDS) drawGoldBand(c, tones, y, pattern);
    for (let i = 0; i < 8; i++)
      thinLine(
        c,
        [
          [-8 + i * 0.15, -8 + i * 1.6],
          [-7 + i * 0.15, -8.8 + i * 1.6],
        ],
        0.3,
        tones.white,
      );
  });
  outlineShape(c, tones, MANTLE, 0.9);
}

/** Une bande d'or bordée de brun, ornée d'un zigzag rouge ou d'un rang de perles. */
function drawGoldBand(c: CanvasRenderingContext2D, tones: IlluminatedTones, y: number, pattern: 'zigzag' | 'pearls') {
  const top = y - BAND_HALF_HEIGHT,
    bottom = y + BAND_HALF_HEIGHT,
    halfWidth = 12;
  fillPolygon(
    c,
    [
      [-halfWidth, top],
      [halfWidth, top],
      [halfWidth, bottom],
      [-halfWidth, bottom],
    ],
    tones.gold,
  );
  thinLine(
    c,
    [
      [-halfWidth, top],
      [halfWidth, top],
    ],
    0.3,
    tones.goldDark,
    1,
  );
  thinLine(
    c,
    [
      [-halfWidth, bottom],
      [halfWidth, bottom],
    ],
    0.3,
    tones.goldDark,
    1,
  );
  if (pattern === 'zigzag') {
    const zigzag: Point[] = [];
    for (let x = -halfWidth; x <= halfWidth; x += 1.2) zigzag.push([x, y + ((x / 1.2) % 2 ? -0.6 : 0.6)]);
    thinLine(c, zigzag, 0.3, tones.redDark, 1);
  } else for (let x = -11; x <= 11; x += 1.6) fillDisc(c, x, y, 0.4, tones.white);
}

/** Couronne d'or à trois fleurons, perlée de blanc, une pierre rouge au milieu. */
function drawCrown(c: CanvasRenderingContext2D, tones: IlluminatedTones) {
  fillPolygon(c, CROWN, tones.gold);
  thinLine(c, [...CROWN, CROWN[0]], 0.4, tones.line, 1);
  for (const [x, y] of CROWN_POINTS) fillDisc(c, x, y - 0.4, 0.5, tones.white);
  fillDisc(c, 0, -21.8, 0.55, tones.red);
}

/** Grand œil cerclé de rouge, pupille en barre, paupière dorée lourde qui tombe, volute sur la joue. */
function drawEye(c: CanvasRenderingContext2D, tones: IlluminatedTones, x: number, side: 1 | -1) {
  fillDisc(c, x, EYE_Y, 2.9, tones.red);
  strokeCircle(c, x, EYE_Y, 2.9, 0.45, tones.line);
  fillDisc(c, x, EYE_Y, 2.1, tones.white);
  strokeCircle(c, x, EYE_Y, 2.1, 0.3, tones.line);
  fillEllipse(c, [x, -4.1], 1.3, 1.1, 0, tones.gold);
  fillPolygon(
    c,
    [
      [x - 1.15, -4.55],
      [x + 1.15, -4.55],
      [x + 0.9, -3.65],
      [x - 0.9, -3.65],
    ],
    tones.line,
  );
  // La paupière descend plus bas côté nez : le regard paraît lourd et rusé.
  const lid: Point[] = [
    [x - 2.4 * side, -5.9],
    [x, -6.9],
    [x + 2.4 * side, -5.2],
    [x + 1.6 * side, -4.6],
    [x, -5.3],
    [x - 1.8 * side, -5],
  ];
  drawGilded(c, tones, lid, 7);
  thinLine(c, spiralPoints(x - 1.2 * side, 0.3, 1.3, Math.PI / 2, 1, side, 0.7, 12), 0.35, tones.white);
}
