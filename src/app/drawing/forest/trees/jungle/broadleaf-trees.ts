/**
 * broadleaf-trees
 * Le grand feuillu de la jungle dans chaque style : grand arbre à lianes (aquarelle et DnD encre), banian aux racines
 * qui pendent (Brigandine), arbre en fleurs (DnD peint), palétuvier sur ses racines (pirate).
 */
import type { Point } from '../../../sea-waves/wave-brush.js';
import { BRIGANDINE_INK, drawGreyTuft, paintBrigandineShadow } from '../brigandine-trees.js';
import { DND_INK, drawInkGround, drawInkTuft } from '../ink-trees.js';
import { paintCrown, PAINTED_INK, paintPaintedShadow } from '../painted-trees.js';
import { drawCushion, drawPirateGround, PIRATE_INK } from '../pirate-trees.js';
import { leafTone, type LeafTones, type TreePen } from '../tree-pen.js';
import { type Branch, drawButtresses, drawFork, drawLimb, drawTrunk } from '../tree-trunks.js';
import type { TuftSpot } from '../tree-tufts.js';
import { paintWatercolorShadow, washCrown } from '../watercolor-trees.js';

const WATERCOLOR_TONES: LeafTones = { light: '#7fb266', mid: '#3f7d49', dark: '#1f4f38' };
const BRIGANDINE_TONES: LeafTones = { light: '#a2a29e', mid: '#6c6c69', dark: '#424240' };
const INK_TONES: LeafTones = { light: '#ece0c2', mid: '#d5c69f', dark: '#a89770' };
const PAINTED_TONES: LeafTones = { light: '#6fae3c', mid: '#38783a', dark: '#1c4a33' };
const PIRATE_TONES: LeafTones = { light: '#d9c58c', mid: '#b79a60', dark: '#83653a' };
const WATERCOLOR_BARK = '#6a5138';
const BRIGANDINE_BARK = '#6a6a67';
const INK_BARK = '#cdbd94';
const PAINTED_BARK = '#6a4a2e';
const PIRATE_BARK = '#a98a58';
/** Fleurs du feuillu peint : leur nombre, leur bord et leur cœur. */
const BLOSSOM_COUNT = 12;
const BLOSSOM_EDGE = '#a8324a';
const BLOSSOM_HEART = '#e8697a';

/** Touffes de la couronne qui penche d'un côté, et de la couronne équilibrée. */
interface CrownSpots {
  leaning: TuftSpot[];
  balanced: TuftSpot[];
}

const WATERCOLOR_CROWN: CrownSpots = {
  leaning: [
    [6, -98, 21, 14],
    [-18, -86, 21, 14],
    [30, -78, 19, 13],
    [-34, -66, 18, 12],
    [6, -72, 25, 14],
    [36, -58, 15, 10],
  ],
  balanced: [
    [0, -96, 20, 14],
    [-24, -80, 21, 14],
    [25, -82, 20, 14],
    [-36, -60, 17, 11],
    [36, -62, 18, 11],
    [0, -66, 25, 14],
  ],
};
const BRIGANDINE_CROWN: CrownSpots = {
  leaning: [
    [-8, -92, 25, 14],
    [22, -86, 23, 13],
    [-33, -76, 21, 13],
    [42, -68, 18, 11],
    [-44, -58, 15, 9],
    [2, -68, 28, 13],
  ],
  balanced: [
    [0, -94, 25, 14],
    [-27, -82, 22, 13],
    [28, -82, 22, 13],
    [-42, -64, 18, 11],
    [42, -64, 18, 11],
    [0, -68, 27, 13],
  ],
};
const INK_CROWN: CrownSpots = {
  leaning: [
    [7, -98, 20, 13],
    [-15, -90, 20, 13],
    [30, -82, 18, 13],
    [-34, -72, 18, 12],
    [38, -62, 14, 10],
    [3, -72, 24, 14],
  ],
  balanced: [
    [0, -98, 20, 13],
    [-22, -88, 20, 13],
    [23, -88, 20, 13],
    [-38, -68, 16, 12],
    [38, -68, 16, 12],
    [0, -72, 23, 14],
  ],
};
const PAINTED_CROWN: CrownSpots = {
  leaning: [
    [8, -96, 24, 16],
    [-18, -86, 23, 16],
    [32, -76, 21, 15],
    [-36, -66, 19, 14],
    [36, -56, 16, 12],
    [2, -66, 28, 16],
  ],
  balanced: [
    [0, -96, 24, 16],
    [-26, -80, 23, 16],
    [27, -80, 23, 16],
    [-38, -60, 18, 13],
    [38, -60, 18, 13],
    [0, -66, 27, 16],
  ],
};
const PIRATE_CROWN: CrownSpots = {
  leaning: [
    [5, -99, 21, 12],
    [-18, -90, 20, 12],
    [29, -84, 18, 12],
    [-36, -73, 17, 11],
    [40, -66, 14, 9],
    [2, -74, 26, 13],
  ],
  balanced: [
    [0, -99, 21, 12],
    [-24, -88, 20, 12],
    [24, -88, 20, 12],
    [-38, -70, 16, 11],
    [38, -70, 16, 11],
    [0, -74, 25, 13],
  ],
};

/** Rides d'eau au pied du palétuvier. */
const RIPPLES: Point[] = [
  [-8, 3],
  [14, 4],
  [28, 3],
];

/** Une liane : son point d'attache, puis sa longueur. */
type Liana = [number, number, number];

/** Touffes d'une silhouette : la première penche d'un côté, la deuxième est son reflet, la troisième est équilibrée. */
function crownOf(variant: number, { leaning, balanced }: CrownSpots): TuftSpot[] {
  if (variant === 2) return balanced;
  return leaning.map(([x, y, radiusX, radiusY]) => [variant === 1 ? -x : x, y, radiusX, radiusY]);
}

/** Côté vers lequel penche le tronc. */
const trunkSide = (variant: number) => (variant === 1 ? -1 : 1);

/** Branches parties d'un même point du tronc, coudées à la hauteur `kneeY`. */
function branchesFrom(start: Point, kneeY: number, ends: Point[], widths: [number, number]): Branch[] {
  return ends.map((end) => [[start, [end[0] * 0.5, kneeY], end], ...widths]);
}

/** Ligne d'une liane qui pend, un peu courbée de `bend`. */
const lianaLine = (x: number, y: number, length: number, bend: number): Point[] => [
  [x, y],
  [x + bend, y + length / 2],
  [x, y + length],
];

/** Grand arbre sombre de l'aquarelle, d'où pendent des lianes. */
export function drawWatercolorBroadleaf(pen: TreePen, variant: number) {
  const side = trunkSide(variant),
    trunk: Point[] = [
      [0, 1],
      [2 * side, -22],
      [0, -50],
      [2 * side, -84],
    ],
    branchEnds: Point[] = [
      [-24, -58],
      [25, -60],
      [3, -78],
    ];
  paintWatercolorShadow(pen, 38);
  drawTrunk(pen, trunk, { startWidth: 11, endWidth: 3, color: WATERCOLOR_BARK });
  for (const [points, startWidth, endWidth] of branchesFrom([0, -34], -46, branchEnds, [5, 2]))
    drawLimb(pen, points, startWidth, endWidth, WATERCOLOR_BARK);
  drawButtresses(pen, { feet: [-14, 13], top: -16, width: 4, color: WATERCOLOR_BARK });
  washCrown(pen, crownOf(variant, WATERCOLOR_CROWN), WATERCOLOR_TONES, { scallops: 11, dabs: 26, gaps: 7 });
  const lianas: Liana[] = [
    [-32, -52, 26],
    [-20, -56, 20],
    [20, -58, 24],
    [31, -50, 18],
  ];
  for (const [x, y, length] of lianas) brushLiana(pen, x * side, y, length);
}

/** Liane au pinceau, avec ses petites feuilles. */
function brushLiana(pen: TreePen, x: number, y: number, length: number) {
  pen.context.globalAlpha = 0.75;
  pen.stroke(lianaLine(x, y, length, 1.5), 1.5, '#4c7a45', 0.5);
  for (let i = 1; i < 6; i++) {
    const color = leafTone(WATERCOLOR_TONES, 0.4 + pen.random() * 0.5);
    pen.dab(x + (i % 2 ? 1.8 : -1.2), y + (length * i) / 6, 1.8, 1.2, 0.6, color);
  }
  pen.context.globalAlpha = 1;
}

/** Banian de Brigandine : large couronne sombre posée sur un tronc et des racines qui pendent jusqu'au sol. */
export function drawBrigandineBroadleaf(pen: TreePen, variant: number) {
  const trunk: Point[] = [
      [0, 1],
      [2 * trunkSide(variant), -24],
      [0, -50],
    ],
    branchEnds: Point[] = [
      [-33, -58],
      [33, -58],
      [0, -74],
    ];
  paintBrigandineShadow(pen, 40);
  const hangingRoots = [-27, -18, -9, 10, 19, 28].map((x, i): Branch => {
    const middle: Point = [x * 0.92 + (i % 2) * 1.5, -30];
    return [[[x * 0.98, 1], middle, [x * 0.8, -64]], 3.2, 2.2];
  });
  const branches = branchesFrom([0, -36], -48, branchEnds, [6, 3]);
  drawFork(pen, [[trunk, 13, 10], ...hangingRoots, ...branches], BRIGANDINE_BARK, BRIGANDINE_INK);
  const bark = { barkLines: 11, barkColor: '#2c2c2a', barkWidth: 1.3 };
  drawTrunk(pen, trunk, { startWidth: 12, endWidth: 9, color: BRIGANDINE_BARK, ...bark });
  for (const spot of crownOf(variant, BRIGANDINE_CROWN)) drawGreyTuft(pen, spot, BRIGANDINE_TONES);
}

/** Grand arbre à la plume, avec ses racines et ses lianes. */
export function drawInkBroadleaf(pen: TreePen, variant: number) {
  const side = trunkSide(variant),
    trunk: Point[] = [
      [0, 1],
      [-3 * side, -20],
      [2 * side, -46],
    ],
    branchEnds: Point[] = [
      [-30, -58],
      [30, -58],
      [0, -74],
    ];
  drawInkGround(pen, 36);
  const roots = [-18, -10, 11, 19].map(
    (x): Branch => [
      [
        [0, -16],
        [x * 0.5, -5],
        [x, 1.5],
      ],
      4.5,
      2.5,
    ],
  );
  drawFork(pen, [[trunk, 13, 8], ...roots, ...branchesFrom([1, -34], -46, branchEnds, [6, 2.5])], INK_BARK, DND_INK);
  const bark = { barkLines: 12, barkColor: DND_INK, barkWidth: 1.2 };
  drawTrunk(pen, trunk, { startWidth: 12, endWidth: 7, color: INK_BARK, ...bark });
  const lianas: Liana[] = [
    [-30, -50, 30],
    [-22, -52, 21],
    [24, -52, 28],
    [33, -48, 19],
  ];
  for (const [x, y, length] of lianas) drawInkLiana(pen, x * side, y, length);
  for (const spot of crownOf(variant, INK_CROWN)) drawInkTuft(pen, spot, INK_TONES, { scallops: 13, curls: 8 });
}

/** Liane à la plume, une feuille d'un côté puis de l'autre. */
function drawInkLiana(pen: TreePen, x: number, y: number, length: number) {
  pen.stroke(lianaLine(x, y, length, 2), 1.6, DND_INK, 0.5);
  for (let i = 2; i < 6; i++) {
    const leafSide = i % 2 ? 1 : -1,
      leafY = y + (length * i) / 6;
    pen.stroke(
      [
        [x, leafY],
        [x + leafSide * 2.4, leafY + 1.4],
        [x + leafSide * 3.4, leafY + 4],
      ],
      2,
      DND_INK,
      0.2,
    );
  }
}

/** Grand arbre peint, d'un vert profond, piqué de fleurs rouges. */
export function drawPaintedBroadleaf(pen: TreePen, variant: number) {
  const side = trunkSide(variant),
    trunk: Point[] = [
      [0, 1],
      [2 * side, -20],
      [0, -72],
    ],
    branches = branchesFrom(
      [0, -30],
      -42,
      [
        [-24, -56],
        [24, -56],
      ],
      [6.5, 4],
    );
  paintPaintedShadow(pen, 40);
  drawButtresses(pen, { feet: [-22, 21], top: -20, width: 6, color: PAINTED_BARK, ink: PAINTED_INK });
  drawFork(pen, [[trunk, 14, 8], ...branches], PAINTED_BARK, PAINTED_INK);
  const bark = { barkLines: 8, barkColor: '#9a6f42', barkWidth: 1.6 };
  drawTrunk(pen, trunk, { startWidth: 13, endWidth: 7, color: PAINTED_BARK, ...bark });
  const lianas: Liana[] = [
    [-34, -50, 22],
    [30, -50, 25],
  ];
  for (const [x, y, length] of lianas) {
    const line = lianaLine(x * side, y, length, 2);
    pen.stroke(line, 3.2, PAINTED_INK, 0.6);
    pen.stroke(line, 1.6, PAINTED_TONES.light, 0.6);
  }
  const spots = crownOf(variant, PAINTED_CROWN);
  paintCrown(pen, spots, PAINTED_TONES, { size: 5.6, dabs: 60 });
  for (let i = 0; i < BLOSSOM_COUNT; i++) paintBlossom(pen, spots[i % spots.length]);
}

/** Petite fleur rouge, au hasard dans une touffe. */
function paintBlossom(pen: TreePen, [centerX, centerY, radiusX, radiusY]: TuftSpot) {
  const [across, down] = pen.randomInDisk(),
    x = centerX + across * radiusX * 0.75,
    y = centerY + down * radiusY * 0.7;
  pen.dab(x, y, 2.6, 2.3, 0, BLOSSOM_EDGE);
  pen.dab(x - 0.5, y - 0.6, 1.5, 1.2, 0, BLOSSOM_HEART);
}

/** Palétuvier du pirate, perché sur ses racines au-dessus de quelques rides d'eau. */
export function drawPirateBroadleaf(pen: TreePen, variant: number) {
  const trunk: Point[] = [
      [0, -24],
      [2 * trunkSide(variant), -38],
      [0, -56],
    ],
    branchEnds: Point[] = [
      [-26, -62],
      [27, -62],
      [0, -76],
    ];
  drawPirateGround(pen, 34);
  const stilts = [-30, -20, -10, 9, 19, 30].map(
      (x): Branch => [
        [
          [0, -30],
          [x * 0.72, -22],
          [x, 1.5],
        ],
        4,
        2.6,
      ],
    ),
    branches = branchesFrom([0, -42], -52, branchEnds, [5.5, 2.5]);
  drawFork(pen, [[trunk, 9, 7], ...stilts, ...branches], PIRATE_BARK, PIRATE_INK);
  const bark = { barkLines: 7, barkColor: PIRATE_INK, barkWidth: 1.2 };
  drawTrunk(pen, trunk, { startWidth: 8, endWidth: 6, color: PIRATE_BARK, ...bark });
  for (const [x, y] of RIPPLES)
    pen.stroke(
      [
        [x - 8, y],
        [x, y + 1.6],
        [x + 8, y],
      ],
      1.4,
      PIRATE_INK,
    );
  for (const spot of crownOf(variant, PIRATE_CROWN)) drawCushion(pen, spot, PIRATE_TONES);
}
