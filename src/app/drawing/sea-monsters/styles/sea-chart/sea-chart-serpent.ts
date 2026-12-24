/**
 * sea-chart-serpent
 * Le serpent du style « bêtes de carte marine » : queue dressée, corps enroulé comme un cordage, cou couvert
 * d'épines qui sort des anneaux, puis la tête cornue, gueule ouverte. Tourné vers la droite, ligne d'eau en y = 8.
 */
import type { Point } from '../../../sea-waves/wave-brush.js';
import { bodyOutline, drawAboveWater, fillEllipse, offsetPoint, smoothCenterline } from '../style-brush.js';
import { closedOutline, drawnOnce, fillOutline, insideOutline, pointPairs, swellingLine } from '../outline-brush.js';
import {
  ChartTones,
  HATCH_INK,
  INK,
  MOUTH_COLOR,
  brushOutline,
  chartTones,
  engraveBody,
  engraveShape,
  engraveWaves,
} from './sea-chart-brush.js';
import { engraveEye, engraveFang, engraveFin, engraveSpine } from './sea-chart-details.js';

/** Le serpent est dessiné plus grand que les autres bêtes, puis réduit. */
const SERPENT_SCALE = 0.83;
const TAIL = pointPairs([-14, 13, -29, 9, -36, -2, -37, -17]);
const TAIL_FIN_TIPS = pointPairs([-47, -15, -49, -23, -43, -29, -35, -30, -30, -24]);
/** Anneaux du bas vers le haut : milieu, demi-largeur, demi-hauteur. */
const COILS = [
  [0, 6, 26, 7.4],
  [-1, -3.4, 20.5, 6.8],
  [1, -12, 15, 6.2],
];
const NECK = pointPairs([2, -8, -1, -18, -7, -27, -4, -37, 5, -42, 9, -50]);
/** Le cou est coupé à cette hauteur, au bord du trou de l'anneau du haut. */
const NECK_BASE_Y = -12.4;
const RUFF_TIPS = pointPairs([-6, -49, -9, -56, -4, -63, 4, -67, 10, -64]);
const MOUTH = closedOutline([13, -50, 24, -53, 36, -52, 31, -46, 22, -43.5, 14, -45]);
const TONGUE = pointPairs([17, -47.4, 25, -48, 33, -47, 38, -49.6, 42, -48.4]);
const TONGUE_FORK = pointPairs([36.4, -48.8, 41.5, -51.4]);
const LOWER_JAW = closedOutline([
  9, -49, 14, -45.6, 21, -43.6, 27, -42.6, 31.5, -42.4, 34.5, -44.4, 33.5, -40.4, 29, -38, 21, -38.4, 13, -40.4, 8, -44,
]);
const HEAD = closedOutline([
  6, -48, 5, -55, 10, -61, 17, -62, 22, -59.4, 28, -58.6, 34, -60.6, 39, -58.6, 40.5, -54.4, 38, -51.6, 31, -52.4, 24,
  -52, 17, -49.4, 12, -46.4,
]);
/** Crocs : racine, puis longueur. */
const LOWER_FANGS = [
  [18, -44.8, -2.6],
  [21.6, -43.7, -2.4],
  [25, -43, -2.9],
  [28.6, -42.6, -2.6],
  [32.4, -43.2, -4.6],
];
const UPPER_FANGS = [
  [19.6, -50.6, 2.8],
  [23, -51.8, 2.6],
  [26.6, -52.3, 3.2],
  [30.4, -52.4, 2.6],
  [35.4, -52.2, 5.2],
];
const HORNS = [pointPairs([12, -61, 5.9, -65.5, 3, -72]), pointPairs([16, -62, 10.9, -67, 9, -74])];

/** Serpent de mer du style « bêtes de carte marine ». */
export const drawSeaChartSerpent = drawnOnce('carte-marine/serpent', (c, waveTones) => {
  const tones = chartTones(waveTones);
  c.save();
  c.translate(-1, 1.4);
  c.scale(SERPENT_SCALE, SERPENT_SCALE);
  drawAboveWater(c, () => {
    engraveFin(c, [-37, -17], TAIL_FIN_TIPS, tones.fin);
    engraveBody(c, TAIL, (t) => 7 - 4.6 * t, tones.body);
    for (const coil of COILS) engraveCoil(c, coil, tones);
    fillEllipse(c, [1, -14.6], 9.2, 2.7, 0, MOUTH_COLOR);
    engraveNeck(c, tones);
    swellingLine(c, pointPairs([-8, -13.6, 1, -11.8, 10, -13.6]), 1, INK, 0.3);
  });
  engraveHead(c, tones);
  engraveWaves(c, -4, 36, 3);
  c.restore();
});

/** Un anneau couché, vu de trois quarts, avec ses écailles et son ombre à droite. */
function engraveCoil(c: CanvasRenderingContext2D, [x, y, halfWidth, halfHeight]: number[], tones: ChartTones) {
  const unit = [-1, 0, -0.86, -0.62, 0, -1, 0.86, -0.62, 1, 0, 0.8, 0.6, 0, 1, -0.8, 0.6],
    outline = closedOutline(unit.map((share, i) => (i % 2 ? y + share * halfHeight : x + share * halfWidth))),
    onCoil = (angle: number, depth: number): Point => [
      x + Math.sin(angle) * halfWidth * 0.985,
      y + Math.cos(angle) * halfHeight * depth - (1 - depth) * halfHeight * 0.25,
    ];
  engraveShape(c, outline, tones.body, { lineWidth: 0.9, shade: 0.12, hatchGap: 0 });
  insideOutline(c, outline, () => {
    for (let column = -14; column <= 14; column++) {
      const angle = (column / 14) * 1.5;
      for (const depth of column % 2 ? [0.28, 0.72] : [0.05, 0.5])
        swellingLine(
          c,
          [onCoil(angle - 0.055, depth), onCoil(angle, depth + 0.2), onCoil(angle + 0.055, depth)],
          0.34,
          HATCH_INK,
          0.35,
        );
      swellingLine(c, [onCoil(angle, 0.86), onCoil(angle + 0.03, 1.02)], 0.42, INK, 0.3);
    }
    for (let hatch = 0; hatch < 11; hatch++) {
      const angle = 0.75 + hatch * 0.075;
      swellingLine(c, [onCoil(angle, 0.1), onCoil(angle + 0.05, 0.6), onCoil(angle + 0.02, 1)], 0.32, HATCH_INK, 0.3);
    }
  });
  brushOutline(c, outline, 0.9);
}

/** Le cou et ses épines, coupés au bord du trou dont ils sortent. */
function engraveNeck(c: CanvasRenderingContext2D, tones: ChartTones) {
  const widthAt = (t: number) => 10 - 3 * t,
    curve = smoothCenterline(NECK);
  c.save();
  c.beginPath();
  c.rect(-90, -110, 180, 110 + NECK_BASE_Y);
  c.clip();
  for (let index = 3; index < curve.length - 3; index += 3) {
    const tipOffset = -1 - 8.8 / widthAt(index / curve.length),
      tip = offsetPoint(curve, widthAt, Math.max(0, index - 3), tipOffset);
    engraveSpine(c, offsetPoint(curve, widthAt, index, -0.95), tip, tones.spine);
  }
  engraveBody(c, NECK, widthAt, tones.body);
  c.restore();
}

function engraveHead(c: CanvasRenderingContext2D, tones: ChartTones) {
  engraveFin(c, [8, -52], RUFF_TIPS, tones.fin);
  fillOutline(c, MOUTH, MOUTH_COLOR);
  swellingLine(c, TONGUE, 1, INK, 0.35);
  swellingLine(c, TONGUE_FORK, 0.7, INK, 0.3);
  engraveShape(c, LOWER_JAW, tones.body, { lineWidth: 0.85, shade: 0.2, hatchGap: 0.9 });
  for (const [x, y, length] of LOWER_FANGS) engraveFang(c, [x, y], [0.5, length]);
  engraveShape(c, HEAD, tones.body, { lineWidth: 1, shade: 0.13, hatchGap: 0.95 });
  for (const [x, y, length] of UPPER_FANGS) engraveFang(c, [x, y], [-0.7, length]);
  engraveEye(c, [17.6, -57], 1.05);
  fillEllipse(c, [36.6, -57], 1.15, 0.65, -0.5, INK);
  for (let fold = 0; fold < 5; fold++) {
    const x = 24 + fold * 2.4,
      cheekX = 8 + fold * 1.7;
    swellingLine(c, pointPairs([x, -57.4 + Math.sin(fold) * 0.4, x + 1, -55.6, x + 0.8, -53.8]), 0.36, INK);
    swellingLine(c, pointPairs([cheekX, -49.4 + fold * 0.4, cheekX + 0.8, -51.6, cheekX, -54]), 0.34, INK);
  }
  for (const horn of HORNS) engraveHorn(c, horn, tones);
  for (let hair = 0; hair < 6; hair++) {
    const x = 12 + hair * 3;
    swellingLine(c, pointPairs([x, -40.4 + hair * 0.5, x - 1.4, -36.6, x, -32.6 + hair * 0.5]), 0.75, INK, 0.1);
  }
}

/** Corne effilée et annelée. */
function engraveHorn(c: CanvasRenderingContext2D, points: Point[], tones: ChartTones) {
  const curve = smoothCenterline(points),
    widthAt = (t: number) => 3 * (1 - t) + 0.25;
  engraveShape(c, bodyOutline(curve, widthAt), tones.body, { lineWidth: 0.7, shade: 0.2, hatchGap: 0.8 });
  for (let index = 2; index < curve.length - 4; index += 2) {
    const ring = [-1, 0, 1].map((side) => offsetPoint(curve, widthAt, index + (side ? 0 : 1), side));
    swellingLine(c, ring, 0.34, INK, 0.4);
  }
}
