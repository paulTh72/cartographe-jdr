/**
 * woods
 * Le bois et les feuillages bas : buissons (rond, à baies, en fleurs), souches et bois mort (souche coupée, tronc
 * couché, tronc brisé) et arbres morts (tordu, au corbeau, foudroyé).
 */
import { bentLine, type TreePen } from '../forest/trees/tree-pen.js';
import type { TuftSpot } from '../forest/trees/tree-tufts.js';
import { fadeColor } from '../plazas/plaza-colors.js';
import { type Point, smoothCurve } from '../sea-waves/wave-brush.js';
import type { DecorationLook } from './decoration-looks.js';
import { dabMoss, drawFootBlades, paintMass, paintRoundPieces, type RoundPiece } from './decoration-pieces.js';

/** Touffes de chaque buisson, du fond vers l'avant. */
const BUSH_SPOTS: TuftSpot[][] = [
  [
    [-3, -30, 17, 12],
    [-19, -17, 15, 12],
    [18, -18, 16, 12],
    [0, -13, 18, 12],
  ],
  [
    [8, -35, 13, 11],
    [-10, -27, 14, 11],
    [21, -21, 13, 10],
    [-20, -12, 13, 10],
    [7, -13, 17, 11],
  ],
  [
    [-17, -18, 13, 9],
    [6, -21, 14, 10],
    [-33, -9, 12, 8],
    [28, -13, 14, 9],
    [-8, -9, 16, 9],
    [13, -7, 13, 7],
  ],
];
/** Baies ou fleurs d'un buisson. */
const FRUITS_PER_BUSH = 15;

/** Buissons : 0 rond, 1 à baies, 2 bas et en fleurs. */
export function drawBushes(pen: TreePen, look: DecorationLook, variant: number) {
  const spots = BUSH_SPOTS[variant];
  look.drawGround(pen, variant === 2 ? 42 : 33);
  const stems = [-9, -3, 4, 10].map(
    (x): RoundPiece => [
      [
        [x * 0.5, -1],
        [x * 0.8, -6],
        [x * 1.4, -14],
      ],
      3,
      1.6,
    ],
  );
  paintRoundPieces(pen, look, stems, look.wood);
  look.drawBush(pen, spots);
  if (variant) scatterFruits(pen, look, spots, variant === 2);
  drawFootBlades(pen, look, [
    [-24, 3],
    [22, 4],
  ]);
}

/** Sème baies rondes ou petites fleurs à cinq pétales, sans toucher le bord des touffes. */
function scatterFruits(pen: TreePen, look: DecorationLook, spots: TuftSpot[], isFlower: boolean) {
  const [color, lightColor] = look.accent,
    isUncolored = look.texture === 'pen' || look.texture === 'sepia' || look.texture === 'engraving';
  for (let i = 0; i < FRUITS_PER_BUSH; i++) {
    const [centerX, centerY, radiusX, radiusY] = spots[i % spots.length],
      [across, down] = pen.randomInDisk(),
      x = centerX + across * radiusX * 0.72,
      y = centerY + down * radiusY * 0.72;
    if (!isFlower) {
      pen.dab(x, y, 2.3, 2.3, 0, look.ink);
      pen.dab(x, y, 1.6, 1.6, 0, color);
      pen.dab(x - 0.5, y - 0.6, 0.6, 0.5, 0, lightColor);
      continue;
    }
    const petal = isUncolored ? look.bone.light : i % 3 ? '#f7eef0' : '#eeb7c2';
    for (let k = 0; k < 5; k++) {
      const angle = k * 1.257 + i,
        petalX = x + Math.cos(angle) * 1.9,
        petalY = y + Math.sin(angle) * 1.7;
      if (isUncolored) pen.dab(petalX, petalY, 1.9, 1.6, angle, look.ink);
      pen.dab(petalX, petalY, 1.35, 1.1, angle, petal);
    }
    pen.dab(x, y, 0.9, 0.9, 0, isUncolored ? look.ink : '#d9a43a');
  }
}

/** Cernes du bois coupé : anneaux ouverts, un peu décentrés, et une fente. */
function drawRings(pen: TreePen, look: DecorationLook, [x, y]: Point, radiusX: number, radiusY: number) {
  const color = fadeColor(look.ink, look.texture === 'wash' ? 0.55 : 0.8);
  for (let ring = 1; ring <= 3; ring++) {
    const share = ring * 0.25,
      start = pen.random() * 6,
      points = Array.from({ length: 12 }, (_, i): Point => {
        const angle = start + i * 0.48;
        return [x - 0.6 + Math.cos(angle) * radiusX * share, y + Math.sin(angle) * radiusY * share];
      });
    pen.stroke(points, 0.95, color, 0.2);
  }
  pen.stroke(
    [
      [x, y],
      [x + radiusX * 0.4, y + radiusY * 0.25],
      [x + radiusX * 0.88, y + radiusY * 0.3],
    ],
    1.4,
    color,
    0.1,
  );
}

/** Points d'un ovale penché. */
const ovalPoints = ([x, y]: Point, radiusX: number, radiusY: number, count = 14): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2,
      wobble = 1 + Math.sin(i * 2.3) * 0.04;
    return [x + Math.cos(angle) * radiusX * wobble, y + Math.sin(angle) * radiusY * wobble];
  });

/** Veines de l'écorce, qui suivent la hauteur du bois entre deux abscisses. */
function drawBark(pen: TreePen, look: DecorationLook, veins: Point[][]) {
  for (const vein of veins)
    pen.stroke(vein, 1.3, look.texture === 'wash' ? fadeColor(look.wood.dark, 0.8) : look.ink, 0.15);
}

/** Champignons au pied du bois mort. */
function drawMushrooms(pen: TreePen, look: DecorationLook, feet: Point[]) {
  const isUncolored = look.texture === 'pen' || look.texture === 'sepia' || look.texture === 'engraving',
    [cap, lightCap] = isUncolored ? [look.bone.mid, look.bone.light] : look.accent;
  feet.forEach(([x, y], i) => {
    const size = i % 2 ? 0.75 : 1;
    paintRoundPieces(
      pen,
      look,
      [
        [
          [
            [x, y],
            [x + 0.3, y - 6 * size],
          ],
          2 * size,
          1.8 * size,
        ],
      ],
      look.bone,
    );
    pen.context.beginPath();
    pen.context.ellipse(x + 0.3, y - 6 * size, 4.4 * size, 3.8 * size, 0, Math.PI, 0);
    pen.context.closePath();
    pen.outlinePath(look.ink, look.inkWidth);
    pen.context.fillStyle = cap;
    pen.context.fill();
    pen.dab(x - 1, y - 7.8 * size, 1.1 * size, 0.7 * size, -0.4, lightCap);
  });
}

/** Souches et bois mort : 0 souche coupée, 1 tronc couché, 2 tronc brisé. */
export function drawStumps(pen: TreePen, look: DecorationLook, variant: number) {
  look.drawGround(pen, variant === 1 ? 50 : 32);
  if (variant === 0) drawCutStump(pen, look);
  else if (variant === 1) drawFallenLog(pen, look);
  else drawBrokenTrunk(pen, look);
}

function drawCutStump(pen: TreePen, look: DecorationLook) {
  const outline: Point[] = [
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
  paintMass(pen, look, { outline, tones: look.wood, smoothness: 5 });
  drawBark(pen, look, [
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
  ]);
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

function drawFallenLog(pen: TreePen, look: DecorationLook) {
  paintRoundPieces(
    pen,
    look,
    [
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
    ],
    look.wood,
  );
  const outline: Point[] = [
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
  paintMass(pen, look, { outline, tones: look.wood, smoothness: 4 });
  drawBark(pen, look, [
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
  ]);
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

function drawBrokenTrunk(pen: TreePen, look: DecorationLook) {
  paintRoundPieces(
    pen,
    look,
    [
      [
        [
          [9, -30],
          [19, -39],
          [27, -40],
        ],
        5,
        2,
      ],
    ],
    look.wood,
  );
  const outline: Point[] = [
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
  paintMass(pen, look, { outline, tones: look.wood });
  pen.traceOutline([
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
  ]);
  pen.context.fillStyle = look.cutWood.mid;
  pen.context.fill();
  drawBark(pen, look, [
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
  ]);
  pen.dab(1, -22, 2.6, 4, 0.1, look.texture === 'wash' ? look.wood.dark : look.ink);
  dabMoss(pen, look, [-10, -8], 3.6, 7);
  paintRoundPieces(
    pen,
    look,
    [
      [
        [
          [24, 7],
          [34, 4],
          [44, 6],
        ],
        5,
        3,
      ],
    ],
    look.wood,
  );
  drawFootBlades(pen, look, [
    [-22, 7],
    [18, 8],
  ]);
}

/** Bois de chaque arbre mort : le tronc d'abord, puis les branches, des grosses aux petites. */
const DEAD_TREES: RoundPiece[][] = [
  [
    [
      [
        [0, -4],
        [-7, -16],
        [4, -34],
        [-2, -54],
      ],
      13,
      6,
    ],
    [
      [
        [2, -34],
        [18, -46],
        [24, -62],
        [40, -70],
      ],
      7,
      1.4,
    ],
    [
      [
        [-2, -50],
        [-16, -62],
        [-20, -78],
        [-34, -88],
      ],
      6,
      1.2,
    ],
    [
      [
        [-2, -52],
        [6, -68],
        [3, -84],
        [12, -98],
      ],
      5.5,
      1.2,
    ],
    [
      [
        [-4, -20],
        [-20, -30],
        [-32, -30],
        [-42, -40],
      ],
      5.5,
      1.2,
    ],
    [
      [
        [24, -60],
        [22, -74],
        [30, -84],
      ],
      3,
      0.8,
    ],
    [
      [
        [30, -66],
        [42, -62],
        [48, -54],
      ],
      2.4,
      0.8,
    ],
    [
      [
        [-20, -76],
        [-14, -88],
        [-17, -98],
      ],
      2.8,
      0.8,
    ],
    [
      [
        [-18, -68],
        [-32, -70],
        [-40, -66],
      ],
      2.4,
      0.8,
    ],
    [
      [
        [4, -78],
        [-5, -90],
        [-3, -100],
      ],
      2.4,
      0.8,
    ],
    [
      [
        [-30, -30],
        [-42, -26],
        [-48, -18],
      ],
      2.4,
      0.8,
    ],
  ],
  [
    [
      [
        [0, -3],
        [4, -20],
        [0, -46],
        [8, -74],
      ],
      11,
      4.5,
    ],
    [
      [
        [1, -44],
        [-14, -54],
        [-32, -56],
        [-48, -52],
      ],
      5.5,
      1.4,
    ],
    [
      [
        [6, -64],
        [22, -72],
        [32, -86],
      ],
      4.4,
      1,
    ],
    [
      [
        [8, -72],
        [2, -86],
        [8, -102],
      ],
      4,
      1,
    ],
    [
      [
        [3, -28],
        [18, -38],
        [24, -50],
      ],
      4.5,
      1.2,
    ],
    [
      [
        [-26, -56],
        [-32, -68],
        [-30, -78],
      ],
      2.6,
      0.8,
    ],
    [
      [
        [-14, -54],
        [-14, -68],
        [-22, -80],
      ],
      2.8,
      0.8,
    ],
    [
      [
        [22, -72],
        [36, -70],
        [44, -76],
      ],
      2.4,
      0.8,
    ],
    [
      [
        [20, -42],
        [32, -44],
        [38, -40],
      ],
      2.2,
      0.8,
    ],
    [
      [
        [4, -90],
        [-6, -94],
        [-10, -102],
      ],
      2,
      0.8,
    ],
  ],
  [
    [
      [
        [-1, -5],
        [2, -18],
        [-4, -40],
      ],
      16,
      11,
    ],
    [
      [
        [-4, -36],
        [-14, -50],
        [-15, -66],
        [-26, -80],
      ],
      8,
      1.6,
    ],
    [
      [
        [2, -28],
        [20, -34],
        [32, -30],
        [42, -16],
      ],
      6.5,
      2,
    ],
    [
      [
        [-15, -62],
        [-6, -74],
        [-6, -88],
      ],
      3.6,
      0.9,
    ],
    [
      [
        [-14, -52],
        [-28, -54],
        [-38, -62],
      ],
      3.6,
      0.9,
    ],
    [
      [
        [32, -30],
        [44, -34],
        [50, -30],
      ],
      2.4,
      0.8,
    ],
    [
      [
        [-24, -78],
        [-36, -78],
        [-42, -86],
      ],
      2.2,
      0.8,
    ],
  ],
];
/** Branchettes le long de chaque branche : plus il y en a, plus la couronne est touffue. */
const TWIGS_PER_BRANCH = 5;
/** Racines au pied : abscisse de leur bout. */
const DEAD_TREE_ROOTS = [-19, -10, 12, 21];

/** Arbres morts : 0 tordu, 1 au corbeau, 2 foudroyé. */
export function drawDeadTrees(pen: TreePen, look: DecorationLook, variant: number) {
  const pieces = DEAD_TREES[variant],
    roots = DEAD_TREE_ROOTS.map(
      (x, i): RoundPiece => [
        [
          [0, -9],
          [x * 0.55, -3],
          [x, i % 3 ? 3 : 1],
        ],
        6,
        1.4,
      ],
    );
  look.drawGround(pen, 30);
  drawTwigs(pen, look, pieces.slice(1));
  paintRoundPieces(pen, look, [...roots, ...pieces], look.wood);
  if (variant === 2) drawSplitWood(pen, look);
  const trunk = pieces[0][0],
    width = pieces[0][1];
  drawBark(
    pen,
    look,
    [-0.28, 0, 0.26].map((share, i) =>
      trunk.slice(0, 3).map(([x, y]): Point => [x + share * width, y * (0.9 - i * 0.12) - 4]),
    ),
  );
  if (variant === 0) pen.dab(0, -27, 2, 3.4, 0.3, look.texture === 'wash' ? look.wood.dark : look.ink);
  if (variant === 1) drawCrow(pen, look, [-37, -56]);
  drawFootBlades(pen, look, [
    [-24, 5],
    [25, 5],
  ]);
}

/** Fines branchettes nues, d'un côté puis de l'autre des branches, et au bout de chacune. */
function drawTwigs(pen: TreePen, look: DecorationLook, branches: RoundPiece[]) {
  const color = look.texture === 'wash' ? look.wood.dark : look.ink;
  for (const [points] of branches) {
    const curve = smoothCurve(points, 6);
    for (let i = 0; i < TWIGS_PER_BRANCH; i++) {
      const index = Math.round((0.45 + (i / TWIGS_PER_BRANCH) * 0.55) * (curve.length - 1)),
        [x, y] = curve[index],
        [beforeX, beforeY] = curve[index - 1],
        side = i % 2 ? 1 : -1,
        angle = Math.atan2(y - beforeY, x - beforeX) + side * (0.45 + pen.random() * 0.4),
        length = 7 + pen.random() * 6,
        tip: Point = [x + Math.cos(angle) * length, y + Math.sin(angle) * length - 1.5];
      pen.ribbon(bentLine([x, y], tip, side * 0.12), (t) => 1.7 * (1 - t * 0.85), color);
      const fork = bentLine([x, y], tip, side * 0.12)[1],
        forkAngle = angle - side * 0.8,
        forkTip: Point = [fork[0] + Math.cos(forkAngle) * length * 0.5, fork[1] + Math.sin(forkAngle) * length * 0.5];
      pen.ribbon(bentLine(fork, forkTip, 0.1), (t) => 1.2 * (1 - t * 0.85), color);
    }
  }
}

/** Éclats clairs du tronc fendu par la foudre. */
function drawSplitWood(pen: TreePen, look: DecorationLook) {
  const outline: Point[] = [
    [-5, -34],
    [-1, -50],
    [1, -42],
    [5, -57],
    [6, -43],
    [10, -47],
    [7, -30],
    [3, -20],
    [0, -12],
    [-1, -24],
  ];
  paintMass(pen, look, { outline, tones: look.cutWood });
  pen.stroke(
    [
      [3, -46],
      [3, -34],
      [1, -20],
    ],
    1.4,
    look.ink,
    0.1,
  );
}

/** Corbeau posé sur une branche, tourné vers la gauche. */
function drawCrow(pen: TreePen, look: DecorationLook, [x, y]: Point) {
  const color = look.texture === 'wash' ? '#3c3b40' : look.texture === 'paint' ? '#23242c' : look.ink;
  const body: Point[] = [
    [-9, -9.5],
    [-5, -12],
    [-1, -10],
    [4, -6],
    [13, 1],
    [8, 1],
    [1, -0.5],
    [-3, -3],
    [-5, -7.5],
  ];
  pen.traceOutline(body.map(([dx, dy]): Point => [x + dx, y + dy]));
  pen.context.fillStyle = color;
  pen.context.fill();
  pen.stroke(
    [
      [x, y - 6],
      [x + 5, y - 3],
      [x + 10, y],
    ],
    0.9,
    fadeColor(look.stone.light, 0.7),
    0.1,
  );
  pen.dab(x - 4.6, y - 10, 0.6, 0.6, 0, look.bone.light);
  pen.stroke(
    [
      [x, y - 1],
      [x + 0.5, y + 2],
    ],
    1,
    color,
    0.6,
  );
}
