/**
 * stumps
 * Souches et bois mort : souche coupée, tronc couché, tronc brisé.
 */
import type { TreePen } from '../forest/trees/tree-pen.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { DecorationLook } from './decoration-looks.js';
import { dabMoss, drawFootBlades, paintMass, paintRoundPieces, type RoundPiece } from './decoration-pieces.js';
import { drawBark, drawMushrooms, drawRings } from './wood-details.js';

/** Points d'un ovale penché. */
const ovalPoints = ([x, y]: Point, radiusX: number, radiusY: number, count = 14): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2,
      wobble = 1 + Math.sin(i * 2.3) * 0.04;
    return [x + Math.cos(angle) * radiusX * wobble, y + Math.sin(angle) * radiusY * wobble];
  });

/** Souches et bois mort : 0 souche coupée, 1 tronc couché, 2 tronc brisé. */
export function drawStumps(pen: TreePen, look: DecorationLook, variant: number) {
  look.drawGround(pen, variant === 1 ? 50 : 32);
  if (variant === 0) drawCutStump(pen, look);
  else if (variant === 1) drawFallenLog(pen, look);
  else drawBrokenTrunk(pen, look);
}

/** Silhouette de la souche. */
const STUMP_OUTLINE: Point[] = [
  [-34, 4],
  [-22, -4],
  [-17, -14],
  [-16, -27],
  [0, -31],
  [16, -27],
  [17, -13],
  [23, -4],
  [36, 3],
  [21, 2],
  [12, 7],
  [6, 2],
  [-6, 8],
  [-12, 2],
];

/** Veines de l'écorce de la souche. */
const STUMP_VEINS: Point[][] = [
  [
    [-11, -21],
    [-12, -11],
    [-17, -3],
  ],
  [
    [-5, -20],
    [-6, -9],
    [-8, 1],
  ],
  [
    [3, -20],
    [2, -12],
    [4, -6],
  ],
  [
    [8, -20],
    [9, -9],
    [13, 0],
  ],
  [
    [13, -21],
    [13, -12],
    [18, -3],
  ],
];

function drawCutStump(pen: TreePen, look: DecorationLook) {
  paintMass(pen, look, { outline: STUMP_OUTLINE, tones: look.wood, smoothness: 5 });
  drawBark(pen, look, STUMP_VEINS);
  paintMass(pen, look, { outline: ovalPoints([0, -27], 16.5, 6.5), tones: look.cutWood, smoothness: 3 });
  drawRings(pen, look, [0, -27], 16.5, 6.5);
  dabMoss(pen, look, [-13, -10], 4, 6);
  drawMushrooms(pen, look, [
    [25, 4],
    [31, 6],
  ]);
  drawFootBlades(pen, look, [
    [-28, 7],
    [4, 9],
  ]);
}

/** Silhouette du tronc couché. */
const LOG_OUTLINE: Point[] = [
  [-46, -7],
  [-44, -13],
  [-20, -18],
  [8, -21],
  [34, -22],
  [38, -10],
  [34, 5],
  [8, 4],
  [-18, 2],
  [-38, -1],
];

/** Veines de l'écorce du tronc couché. */
const LOG_VEINS: Point[][] = [
  [
    [-36, -9],
    [-18, -12],
    [-4, -13],
  ],
  [
    [-28, -4],
    [-10, -5],
    [10, -6],
  ],
  [
    [4, -15],
    [14, -16],
    [24, -16],
  ],
  [
    [-12, 0],
    [4, 1],
    [20, 1],
  ],
  [
    [14, -8],
    [20, -8],
    [25, -9],
  ],
];

/** Branches cassées du tronc couché. */
const LOG_BRANCHES: RoundPiece[] = [
  [
    [
      [-10, -16],
      [-17, -27],
      [-27, -34],
    ],
    6,
    2.5,
  ],
  [
    [
      [-18, -28],
      [-17, -34],
      [-13, -39],
    ],
    3,
    1.2,
  ],
  [
    [
      [14, -17],
      [19, -26],
      [18, -33],
    ],
    5,
    3,
  ],
];

function drawFallenLog(pen: TreePen, look: DecorationLook) {
  paintRoundPieces(pen, look, LOG_BRANCHES, look.wood);
  paintMass(pen, look, { outline: LOG_OUTLINE, tones: look.wood, smoothness: 4 });
  drawBark(pen, look, LOG_VEINS);
  paintMass(pen, look, { outline: ovalPoints([35, -8.5], 7.5, 13), tones: look.cutWood, smoothness: 3 });
  drawRings(pen, look, [35, -8.5], 7.5, 13);
  dabMoss(pen, look, [-24, -14], 13, 2.8);
  dabMoss(pen, look, [4, -18], 7, 2);
  drawMushrooms(pen, look, [
    [-2, 6],
    [-8, 7],
    [4, 8],
  ]);
  drawFootBlades(pen, look, [
    [-40, 3],
    [20, 8],
    [46, 5],
  ]);
}

/** Silhouette du tronc brisé. */
const BROKEN_TRUNK_OUTLINE: Point[] = [
  [-28, 4],
  [-17, -4],
  [-13, -18],
  [-13, -46],
  [-10, -62],
  [-7, -49],
  [-3, -56],
  [0, -44],
  [4, -51],
  [8, -38],
  [12, -41],
  [12, -18],
  [17, -4],
  [30, 4],
  [16, 3],
  [8, 7],
  [2, 2],
  [-9, 7],
  [-13, 2],
];

/** Veines de l'écorce du tronc brisé. */
const BROKEN_TRUNK_VEINS: Point[][] = [
  [
    [-9, -40],
    [-9, -24],
    [-13, -6],
  ],
  [
    [-4, -33],
    [-5, -18],
    [-7, 0],
  ],
  [
    [1, -30],
    [0, -20],
    [1, -12],
  ],
  [
    [6, -29],
    [6, -14],
    [10, 0],
  ],
  [
    [-8, -56],
    [-7, -48],
    [-7, -42],
  ],
  [
    [4, -46],
    [4, -40],
    [3, -35],
  ],
];

/** Bois clair à nu, sous les échardes du tronc brisé. */
const SPLINTERED_WOOD: Point[] = [
  [-10, -58],
  [-7, -46],
  [-3, -53],
  [0, -41],
  [4, -48],
  [8, -35],
  [10, -37],
  [5, -30],
  [-4, -35],
  [-10, -42],
];

/** Branches du tronc brisé : celle qui tient encore, et celle tombée à son pied. */
const STANDING_BRANCH: RoundPiece = [
  [
    [9, -30],
    [19, -39],
    [27, -40],
  ],
  5,
  2,
];
const FALLEN_BRANCH: RoundPiece = [
  [
    [24, 7],
    [34, 4],
    [44, 6],
  ],
  5,
  3,
];

/** Remplit le bois clair à nu. */
function paintSplinteredWood(pen: TreePen, look: DecorationLook) {
  pen.traceOutline(SPLINTERED_WOOD);
  pen.context.fillStyle = look.cutWood.mid;
  pen.context.fill();
}

function drawBrokenTrunk(pen: TreePen, look: DecorationLook) {
  paintRoundPieces(pen, look, [STANDING_BRANCH], look.wood);
  paintMass(pen, look, { outline: BROKEN_TRUNK_OUTLINE, tones: look.wood });
  paintSplinteredWood(pen, look);
  drawBark(pen, look, BROKEN_TRUNK_VEINS);
  pen.dab(1, -22, 2.6, 4, 0.1, look.texture === 'wash' ? look.wood.dark : look.ink);
  dabMoss(pen, look, [-10, -8], 3.6, 7);
  paintRoundPieces(pen, look, [FALLEN_BRANCH], look.wood);
  drawFootBlades(pen, look, [
    [-22, 7],
    [18, 8],
  ]);
}
