/**
 * pirate-trees
 * Arbres du style pirate : encre brune et lavis de sépia. Chêne aux coussins de feuillage hachurés, pin aux branches
 * festonnées, bouleau aux touffes dentelées d'où pendent des rameaux, peuplier en écailles penché par le vent de mer.
 */
import { blendColors } from '../../plazas/plaza-colors.js';
import { type Point, smoothCurve } from '../../sea-waves/wave-brush.js';
import { drawBoughs, drawConiferTip, type Bough } from './conifer-boughs.js';
import { bentLine, type LeafTones, type TreePen } from './tree-pen.js';
import { drawBirchMarks, drawFork, drawRoots, drawTrunk, type Branch } from './tree-trunks.js';
import {
  createTuft,
  drawLeaf,
  fillTuft,
  scallopLine,
  tracePointedTuft,
  traceRoundTuft,
  type TuftSpot,
} from './tree-tufts.js';

export const PIRATE_INK = '#3a2414';
const TRUNK_COLOR = '#a98a58';
const BIRCH_BARK = '#f3e8c8';
const OAK_TONES: LeafTones = { light: '#ead9a6', mid: '#d3bc80', dark: '#ab8e58' };
const PINE_TONES: LeafTones = { light: '#dcc78e', mid: '#c0a468', dark: '#937545' };
const BIRCH_TONES: LeafTones = { light: '#ecdcac', mid: '#d6c088', dark: '#b0945c' };
const POPLAR_TONES: LeafTones = { light: '#e2cf98', mid: '#c8ae72', dark: '#9c7f4c' };
const SHADOW_COLOR = '#5c3412';
/** Force de l'ombre au sol. */
const SHADOW_STRENGTH = 0.1;
const GROUND_LINES = 5;
/** Hachures possibles au bas de chaque coussin. */
const CUSHION_HATCHES = 8;
/** Étages de branches du pin. */
const PINE_TIERS = 7;
/** Petits traits dans chaque touffe du bouleau. */
const BIRCH_TICKS = 11;
/** Touffes du bouleau, pour chaque silhouette. */
const BIRCH_CROWNS: TuftSpot[][] = [
  [
    [7, -102, 9, 13],
    [-7, -88, 12, 11],
    [17, -82, 11, 12],
    [-19, -68, 10, 12],
    [5, -70, 12, 10],
    [22, -60, 9, 11],
  ],
  [
    [-4, -100, 9, 13],
    [9, -85, 12, 11],
    [-14, -80, 12, 12],
    [20, -64, 10, 12],
    [-1, -68, 11, 10],
    [-20, -57, 9, 11],
  ],
];
/** Étages d'écailles du peuplier. */
const POPLAR_TIERS = 8;

/** Sol : ombre brune et quelques traits de plume. */
export function drawPirateGround(pen: TreePen, width: number) {
  pen.groundShadow(width, SHADOW_COLOR, SHADOW_STRENGTH);
  for (let i = 0; i < GROUND_LINES; i++) {
    const x = -width * 0.4 + pen.random() * width * 1.3,
      length = 6 + pen.random() * 8,
      y = (i % 2) * 2;
    pen.stroke(
      [
        [x, y + 2],
        [x + length / 2, y + 1.2],
        [x + length, y + 2.4],
      ],
      1.3,
      PIRATE_INK,
    );
  }
}

/** Coussin de feuillage : dégradé de sépia, bas plus épais, hachures couchées par le vent. */
export function drawCushion(pen: TreePen, spot: TuftSpot, tones: LeafTones) {
  const [centerX, centerY, radiusX, radiusY] = spot,
    tuft = createTuft(pen, spot, 10, 0.34);
  traceRoundTuft(pen.context, tuft);
  const bottom: Point = [centerX + radiusX * 0.15, centerY + radiusY];
  fillTuft(pen, [centerX - radiusX * 0.2, centerY - radiusY], bottom, tones, 0.5);
  for (const scallop of tuft) pen.stroke(scallopLine(scallop), scallop.peak[1] > centerY ? 3 : 2.1, PIRATE_INK, 0.4);
  for (let i = 0; i < CUSHION_HATCHES; i++) {
    const across = -0.75 + (i / CUSHION_HATCHES) * 1.6 + (pen.random() - 0.5) * 0.12,
      length = radiusY * (0.45 + pen.random() * 0.55);
    if (pen.random() < 0.12) continue;
    const x = centerX + across * radiusX,
      y = centerY + radiusY * 0.82 * Math.sqrt(Math.max(0.05, 1 - across * across));
    pen.stroke(bentLine([x, y], [x + length * 0.75, y - length], -0.18), 1.35, PIRATE_INK, 0.12);
  }
}

/** Chêne large, aux branches ouvertes et aux racines visibles. */
export function drawPirateOak(pen: TreePen, variant: number) {
  const side = variant ? -1 : 1,
    trunk: Point[] = [
      [0, 1],
      [2 * side, -16],
      [-side, -34],
    ],
    branchEnds: Point[] = [
      [-27, -50],
      [27, -50],
      [-7, -62],
      [9, -62],
    ];
  drawPirateGround(pen, 32);
  drawRoots(pen, [-11, 11], 6, 3.6, TRUNK_COLOR, PIRATE_INK);
  const branches = branchEnds.map((end): Branch => [[[0, -22], [end[0] * 0.45, -37], end], 6.5, 2]);
  drawFork(pen, [[trunk, 13, 8], ...branches], TRUNK_COLOR, PIRATE_INK);
  const bark = { barkLines: 9, barkWidth: 1.3, barkColor: PIRATE_INK };
  drawTrunk(pen, trunk, { startWidth: 12, endWidth: 7, color: TRUNK_COLOR, ...bark });
  const spots: TuftSpot[] = variant
    ? [
        [4, -86, 20, 13],
        [-18, -76, 18, 13],
        [25, -73, 18, 13],
        [-31, -59, 15, 11],
        [35, -57, 13, 10],
        [0, -61, 22, 14],
      ]
    : [
        [-5, -86, 20, 13],
        [17, -78, 18, 13],
        [-26, -72, 17, 13],
        [32, -61, 16, 12],
        [-35, -56, 13, 10],
        [-1, -61, 22, 14],
      ];
  for (const spot of spots) drawCushion(pen, spot, OAK_TONES);
}

/** Pin aux branches lourdes, au bord festonné. */
export function drawPiratePine(pen: TreePen, variant: number) {
  drawPirateGround(pen, 22);
  const trunk: Point[] = [
    [0, 1],
    [variant ? 1.2 : -1, -50],
    [1, -101],
  ];
  drawTrunk(pen, trunk, { startWidth: 6, endWidth: 1, color: TRUNK_COLOR, ink: PIRATE_INK, barkLines: 4 });
  drawBoughs(pen, variant, PINE_TIERS, (bough) => drawScallopedBough(pen, bough));
  drawConiferTip(pen, PINE_TONES.light, PINE_TONES.dark, PIRATE_INK);
}

/** Une branche du pin : le dessous pend en festons, avec des hachures sur la plupart. */
function drawScallopedBough(pen: TreePen, { side, top, bottom, y, height }: Bough) {
  const { light, mid, dark } = PINE_TONES,
    isShaded = side > 0,
    scallops: Point[][] = [];
  for (let i = 0; i < bottom.length - 1; i += 3) {
    const from = bottom[i],
      to = bottom[Math.min(bottom.length - 1, i + 3)];
    scallops.push([from, [(from[0] + to[0]) / 2 + side * 0.8, (from[1] + to[1]) / 2 + 3.2], to]);
  }
  pen.traceOutline([...top, ...scallops.flat()]);
  pen.fillGradient(
    [0, y - 7],
    [0, y + height + 2],
    [
      [0, isShaded ? blendColors(light, mid, 0.5) : light],
      [1, isShaded ? dark : blendColors(mid, dark, 0.6)],
    ],
  );
  pen.stroke([top[4], top[14], top[21]], 2, PIRATE_INK, 0.45);
  for (const scallop of scallops) pen.stroke(scallop, 2.5, PIRATE_INK, 0.45);
  for (let i = 12; i > 2; i -= 2) {
    if (pen.random() < 0.15) continue;
    const [x, edgeY] = bottom[i],
      hatchTop: Point = [x - side * 2.6, edgeY - height * (0.4 + pen.random() * 0.2)];
    pen.stroke([[x, edgeY + 0.5], [x - side, edgeY - height * 0.25], hatchTop], 1.3, PIRATE_INK, 0.12);
  }
}

/** Bouleau aux touffes dentelées, avec des rameaux qui pendent. */
export function drawPirateBirch(pen: TreePen, variant: number) {
  const trunk: Point[] = variant
      ? [
          [3, 1],
          [6, -30],
          [-1, -64],
          [-4, -98],
        ]
      : [
          [-2, 1],
          [-5, -32],
          [2, -64],
          [6, -100],
        ],
    spots = BIRCH_CROWNS[variant],
    trunkCurve = smoothCurve(trunk, 8);
  drawPirateGround(pen, 20);
  for (const [x, y] of spots) {
    // chaque branche part du point du tronc le plus proche de 22 unités sous sa touffe
    const distanceTo = (point: Point) => Math.abs(point[1] - y - 22),
      fork = trunkCurve.reduce((nearest, point) => (distanceTo(point) < distanceTo(nearest) ? point : nearest));
    pen.stroke([fork, [x * 0.55, y + 11], [x, y]], 2.4, PIRATE_INK, 0.55);
  }
  drawTrunk(pen, trunk, { startWidth: 6.5, endWidth: 1.8, color: BIRCH_BARK, ink: PIRATE_INK, barkLines: 0 });
  drawBirchMarks(pen, trunk, 6.5, PIRATE_INK, 10);
  for (const spot of spots) {
    for (let i = 0; i < 3; i++) drawHangingTwig(pen, spot, -0.6 + i * 0.6);
    drawSerratedTuft(pen, spot);
  }
}

/** Rameau qui pend sous une touffe du bouleau, avec trois petites feuilles ; `across` va de -1 à 1. */
function drawHangingTwig(pen: TreePen, [centerX, centerY, radiusX, radiusY]: TuftSpot, across: number) {
  const x = centerX + (across + (pen.random() - 0.5) * 0.2) * radiusX,
    y = centerY + radiusY * 0.6,
    length = 9 + pen.random() * 6;
  pen.stroke(
    [
      [x, y],
      [x + 0.8, y + length * 0.6],
      [x + 2, y + length],
    ],
    1.2,
    PIRATE_INK,
    0.4,
  );
  for (let i = 1; i <= 3; i++) {
    const isLeft = i % 2 === 1,
      stem: Point = [x + i * 0.5, y + (length * i) / 3.4],
      shape = { length: 4.4, widthShare: 0.4, lineWidth: 0.95 };
    drawLeaf(pen, stem, isLeft ? 2.2 : 0.9, shape, isLeft ? BIRCH_TONES.mid : BIRCH_TONES.light, PIRATE_INK);
  }
}

/** Touffe dentelée du bouleau, avec de petits traits dans l'ombre. */
function drawSerratedTuft(pen: TreePen, spot: TuftSpot) {
  const [centerX, centerY, radiusX, radiusY] = spot,
    lightCorner: Point = [centerX - radiusX * 0.5, centerY - radiusY],
    darkCorner: Point = [centerX + radiusX * 0.5, centerY + radiusY];
  tracePointedTuft(pen.context, createTuft(pen, spot, 13, 0.55));
  pen.outlinePath(PIRATE_INK, 2.3);
  fillTuft(pen, lightCorner, darkCorner, BIRCH_TONES, 0.55);
  pen.context.save();
  pen.context.clip();
  for (let i = 0; i < BIRCH_TICKS; i++) {
    const [across, down] = pen.randomInDisk(),
      length = 3 + pen.random() * 2.2,
      x = centerX + across * radiusX * 0.8 + 1,
      y = centerY + down * radiusY * 0.8 + 1;
    // pas de trait en haut à gauche : c'est le côté éclairé
    if (across + down < -0.75) continue;
    pen.stroke(
      [
        [x, y],
        [x + length * 0.25, y + length * 0.6],
        [x + length * 0.8, y + length],
      ],
      1.35,
      PIRATE_INK,
    );
  }
  pen.context.restore();
}

/** Peuplier en écailles de feuillage, dont la cime penche sous le vent. */
export function drawPiratePoplar(pen: TreePen, variant: number) {
  drawPirateGround(pen, 16);
  drawTrunk(
    pen,
    [
      [-3, 1],
      [-3, -14],
    ],
    { startWidth: 6, endWidth: 5, color: TRUNK_COLOR, ink: PIRATE_INK, barkLines: 2 },
  );
  const spine: Point[] = variant
      ? [
          [-3, -10],
          [-5, -36],
          [0, -64],
          [14, -90],
        ]
      : [
          [-3, -10],
          [-2, -38],
          [-3, -68],
          [9, -96],
        ],
    axis = smoothCurve(spine, 10);
  for (let tier = POPLAR_TIERS - 1; tier >= 0; tier--) {
    const share = tier / (POPLAR_TIERS - 1),
      [x, y] = axis[Math.round(share * (axis.length - 1))],
      width = 13 * Math.pow(Math.sin(Math.PI * (0.27 + share * 0.62)), 0.8),
      sides = tier === POPLAR_TIERS - 1 ? [0] : tier % 2 ? [-1, 1] : [1, -1];
    for (const side of sides) {
      const root: Point = [x + side * width * 0.42, y + 5];
      drawPoplarScale(pen, root, width * (side ? 0.72 : 0.85), share, side);
    }
  }
}

/** Une écaille du peuplier, attachée en bas à `root` ; `share` va de 0 au pied à 1 à la cime. */
function drawPoplarScale(pen: TreePen, root: Point, width: number, share: number, side: number) {
  const [x, rootY] = root,
    y = rootY - 5,
    height = 24 - share * 3,
    { light, mid, dark } = POPLAR_TONES,
    // la pointe part vers la droite, sous le vent, d'autant plus qu'elle est haute dans l'arbre
    tip: Point = [x + side * width * 0.45 + 2 + share * 6, y - height];
  const leftEdge = smoothCurve([root, [x - width * 0.8, y + 1], [x - width * 0.75, y - height * 0.45], tip], 6),
    rightEdge = smoothCurve(
      [tip, [x + width * 0.95 + share * 3, y - height * 0.4], [x + width * 0.75, y + 1.5], root],
      6,
    );
  pen.traceOutline([...leftEdge, ...rightEdge]);
  pen.fillGradient(
    [x - width, 0],
    [x + width * 1.1, 0],
    [
      [0, side > 0 ? mid : light],
      [1, side > 0 ? dark : mid],
    ],
  );
  pen.stroke(leftEdge, 2.2, PIRATE_INK, 0.45);
  pen.stroke(rightEdge, 3, PIRATE_INK, 0.4);
  for (let i = 0; i < 3; i++) {
    const across = width * (-0.25 + i * 0.33 + (pen.random() - 0.5) * 0.15);
    const vein: Point[] = [
      [x + across, y + 1 - pen.random() * 3],
      [x + across * 1.1, y - height * 0.3],
      [x + across * 0.6 + (tip[0] - x) * 0.5, y - height * (0.5 + pen.random() * 0.2)],
    ];
    pen.stroke(vein, 1.3, PIRATE_INK, 0.12);
  }
}
