/**
 * ink-trees
 * Arbres du style DnD encre : plume brune sur parchemin. Vieux chêne aux touffes festonnées, pin aux branches frangées
 * d'aiguilles, bouleau aux feuilles dessinées une par une, peuplier en grappe serrée.
 */
import type { Point } from '../../sea-waves/wave-brush.js';
import { drawBoughs, drawConiferTip, type Bough } from './conifer-boughs.js';
import { bentLine, type LeafTones, type TreePen } from './tree-pen.js';
import { drawBirchMarks, drawFork, drawRoots, drawTrunk, type Branch } from './tree-trunks.js';
import { createTuft, drawLeaf, fillTuft, scallopLine, traceRoundTuft, type TuftSpot } from './tree-tufts.js';

export const DND_INK = '#241a12';
const TRUNK_COLOR = '#d8c9a4';
const BIRCH_BARK = '#faf4e2';
const OAK_TONES: LeafTones = { light: '#f6eed8', mid: '#ece0c0', dark: '#cdbf9b' };
const PINE_TONES: LeafTones = { light: '#efe5ca', mid: '#ddd0ac', dark: '#bcac86' };
const BIRCH_TONES: LeafTones = { light: '#faf4e2', mid: '#f1e7cc', dark: '#d6c9a6' };
const POPLAR_TONES: LeafTones = { light: '#f4ebd2', mid: '#e6d9b7', dark: '#c6b792' };
/** Force de l'ombre au sol : très légère, les traits du sol font le reste. */
const SHADOW_STRENGTH = 0.05;
const GROUND_LINES = 7;
/** Étages de branches du pin. */
const PINE_TIERS = 8;
/** Feuilles dessinées autour de chaque bout de branche du bouleau. */
const LEAVES_PER_BRANCH = 17;
/** Étages de touffes du peuplier. */
const POPLAR_TIERS = 8;

/** Sol : ombre légère et petits traits de plume à droite du pied. */
export function drawInkGround(pen: TreePen, width: number) {
  pen.groundShadow(width, DND_INK, SHADOW_STRENGTH);
  for (let i = 0; i < GROUND_LINES; i++) {
    const x = width * (0.1 + pen.random() * 0.95),
      length = 5 + pen.random() * 9,
      y = 1 + (i % 3) * 1.8;
    pen.stroke(
      [
        [x, y],
        [x + length / 2, y + 0.6],
        [x + length, y],
      ],
      1.2,
      DND_INK,
    );
  }
}

/** Touffe à la plume : aplat dégradé, festons repassés plus épais à l'ombre, bouclettes et plis. */
export function drawInkTuft(pen: TreePen, spot: TuftSpot, tones: LeafTones, look: { scallops: number; curls: number }) {
  const [centerX, centerY, radiusX, radiusY] = spot,
    tuft = createTuft(pen, spot, look.scallops, 0.42);
  traceRoundTuft(pen.context, tuft);
  const lightCorner: Point = [centerX - radiusX * 0.6, centerY - radiusY * 0.7];
  fillTuft(pen, lightCorner, [centerX + radiusX, centerY + radiusY], tones, 0.55);
  for (const scallop of tuft) {
    const [peakX, peakY] = scallop.peak,
      shade = ((peakX - centerX) / radiusX) * 0.4 + ((peakY - centerY) / radiusY) * 0.5;
    pen.stroke(scallopLine(scallop), 2.5 + shade * 1.2, DND_INK, 0.45);
  }
  for (let i = 0; i < look.curls; i++) drawCurl(pen, spot);
  for (let i = 0; i < 4; i++) {
    const angle = 0.15 + i * 0.27 + pen.random() * 0.12,
      x = centerX + Math.cos(angle) * radiusX * 0.86,
      y = centerY + Math.sin(angle) * radiusY * 0.86;
    const end: Point = [x - radiusX * 0.2 - pen.random() * 3, y - radiusY * 0.22 - pen.random() * 2];
    pen.stroke(bentLine([x, y], end, 0.15), 1.1, DND_INK, 0.2);
  }
}

/** Bouclette de plume dans le creux d'une touffe, parfois doublée. */
function drawCurl(pen: TreePen, [centerX, centerY, radiusX, radiusY]: TuftSpot) {
  const angle = -0.35 + pen.random() * 2.3,
    distance = 0.35 + pen.random() * 0.45,
    x = centerX + Math.cos(angle) * radiusX * distance,
    y = centerY + Math.sin(angle) * radiusY * distance,
    width = 3.6 + pen.random() * 2.4,
    middle: Point = [x, y + width * 0.1];
  pen.stroke([[x - width, y - 1], [x - width * 0.6, y + width * 0.55], middle], 1.5, DND_INK, 0.25);
  if (pen.random() < 0.7)
    pen.stroke([middle, [x + width * 0.45, y + width * 0.6], [x + width * 0.9, y - 0.4]], 1.3, DND_INK, 0.2);
}

/** Vieux chêne tordu, avec ses racines et un trou dans le tronc. */
export function drawInkOak(pen: TreePen, variant: number) {
  const side = variant ? -1 : 1,
    trunk: Point[] = [
      [0, 0],
      [-6 * side, -12],
      [5 * side, -26],
      [0, -42],
    ],
    branchEnds: Point[] = [
      [-30, -48],
      [30, -46],
      [-10, -62],
      [8, -60],
    ];
  drawInkGround(pen, 34);
  drawRoots(pen, [-13, -7, 8, 14], 6.5, 4, TRUNK_COLOR, DND_INK);
  const branches = branchEnds.map((end): Branch => [[[2 * side, -26], [end[0] * 0.5, -40], end], 6.5, 2]);
  drawFork(pen, [[trunk, 13, 8], ...branches], TRUNK_COLOR, DND_INK);
  const bark = { barkLines: 10, barkWidth: 1.2, barkColor: DND_INK };
  drawTrunk(pen, trunk, { startWidth: 12, endWidth: 7, color: TRUNK_COLOR, ...bark });
  pen.dab(-2 * side, -17, 2.2, 3.4, 0.2, DND_INK);
  const spots: TuftSpot[] = variant
    ? [
        [-4, -84, 18, 14],
        [18, -76, 17, 13],
        [-27, -68, 17, 13],
        [34, -57, 15, 12],
        [-34, -52, 13, 10],
        [4, -62, 19, 13],
      ]
    : [
        [6, -86, 18, 14],
        [-17, -78, 17, 13],
        [28, -70, 17, 13],
        [-33, -59, 15, 12],
        [36, -52, 12, 10],
        [-2, -62, 19, 13],
      ];
  for (const spot of spots) drawInkTuft(pen, spot, OAK_TONES, { scallops: 9, curls: 6 });
}

/** Pin aux étages de branches souples, frangées d'aiguilles. */
export function drawInkPine(pen: TreePen, variant: number) {
  drawInkGround(pen, 22);
  const trunk: Point[] = [
    [0, 1],
    [variant ? 1 : -1, -50],
    [0, -101],
  ];
  drawTrunk(pen, trunk, { startWidth: 5.5, endWidth: 1, color: TRUNK_COLOR, ink: DND_INK, barkLines: 4 });
  drawBoughs(pen, variant, PINE_TIERS, (bough) => drawNeedledBough(pen, bough));
  drawConiferTip(pen, PINE_TONES.light, PINE_TONES.dark, DND_INK);
}

/** Une branche du pin : aplat, dessus à la plume, frange d'aiguilles plus épaisse à droite. */
function drawNeedledBough(pen: TreePen, { side, top, bottom, share }: Bough) {
  const isShaded = side > 0;
  pen.traceOutline([...top, ...bottom]);
  pen.fillGradient(
    [0, top[14][1] - 3],
    [0, bottom[7][1]],
    [
      [0, PINE_TONES.light],
      [1, isShaded ? PINE_TONES.dark : PINE_TONES.mid],
    ],
  );
  pen.stroke([top[4], top[14], top[21]], (isShaded ? 2.4 : 1.9) * (1 - share * 0.2), DND_INK, 0.4);
  for (let i = 1; i < 15; i += share > 0.5 ? 2 : 1) {
    const [x, y] = bottom[i],
      length = (7 - share * 2.5) * (0.7 + pen.random() * 0.6);
    const needle: Point[] = [
      [x - side * 1.6, y - length * 0.75],
      [x - side * 0.2, y - length * 0.1],
      [x + side * 1.4, y + length * 0.45],
    ];
    pen.stroke(needle, (isShaded ? 1.7 : 1.25) * (1 - share * 0.25), DND_INK, 0.2);
  }
}

/** Bouleau au tronc clair marqué, aux feuilles dessinées une par une. */
export function drawInkBirch(pen: TreePen, variant: number) {
  const side = variant ? -1 : 1,
    trunk: Point[] = [
      [0, 1],
      [3 * side, -34],
      [-2 * side, -66],
      [2 * side, -98],
    ],
    branchEnds: Point[] = [
      [-20, -70],
      [21, -76],
      [-15, -92],
      [16, -98],
      [-22, -54],
      [23, -58],
      [2 * side, -110],
    ];
  drawInkGround(pen, 20);
  drawTrunk(pen, trunk, { startWidth: 7, endWidth: 2, color: BIRCH_BARK, ink: DND_INK, barkLines: 0 });
  drawBirchMarks(pen, trunk, 7, DND_INK, 10);
  for (const [x, y] of branchEnds)
    pen.stroke(
      [
        [side, y + 20],
        [x * 0.5, y + 7],
        [x, y],
      ],
      2,
      DND_INK,
      0.5,
    );
  for (const end of branchEnds) for (let i = 0; i < LEAVES_PER_BRANCH; i++) drawBirchLeaf(pen, end);
}

/** Une feuille du bouleau, au hasard autour du bout d'une branche, plus sombre en bas à droite. */
function drawBirchLeaf(pen: TreePen, [endX, endY]: Point) {
  const [across, down] = pen.randomInDisk(),
    angle = 1.2 + across * 0.6 + (pen.random() - 0.5) * 1.3,
    length = 6.2 + pen.random() * 2,
    isShaded = across * 0.4 + down * 0.6 > 0.25,
    color = isShaded ? BIRCH_TONES.dark : pen.random() < 0.5 ? BIRCH_TONES.light : BIRCH_TONES.mid;
  const stem: Point = [endX + across * 12.5, endY + down * 11 + 2];
  drawLeaf(pen, stem, angle, { length, widthShare: 0.42, lineWidth: 1.05 }, color, DND_INK);
}

/** Peuplier : étages de deux touffes serrées, de la cime au pied. */
export function drawInkPoplar(pen: TreePen, variant: number) {
  const side = variant ? 1 : -1;
  drawInkGround(pen, 16);
  drawTrunk(
    pen,
    [
      [0, 1],
      [0, -22],
    ],
    { startWidth: 6, endWidth: 5, color: TRUNK_COLOR, ink: DND_INK, barkLines: 4 },
  );
  for (let tier = POPLAR_TIERS - 1; tier >= 0; tier--) {
    const share = tier / (POPLAR_TIERS - 1),
      y = -24 - share * 74,
      halfWidth = 13 * Math.pow(Math.sin(Math.PI * (0.32 + share * 0.6)), 0.8) + 1.5;
    const spots: TuftSpot[] =
      tier === POPLAR_TIERS - 1
        ? [[0, y - 4, 4.5, 10]]
        : [
            [side * halfWidth * 0.45, y - 3, halfWidth * 0.72, 9],
            [-side * halfWidth * 0.45, y + 2, halfWidth * 0.72, 9],
          ];
    for (const spot of spots) drawInkTuft(pen, spot, POPLAR_TONES, { scallops: 7, curls: 2 });
  }
}
