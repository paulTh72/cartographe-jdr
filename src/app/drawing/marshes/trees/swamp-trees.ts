/**
 * swamp-trees
 * Les arbres du marécage : cyprès chauve au pied évasé (trois silhouettes) et arbre mort (deux silhouettes), tous deux
 * couverts de mousse pendante. Un arbre se dessine le pied en (0, 0), sur une centaine d'unités de haut.
 */
import type { TreePen } from '../../forest/trees/tree-pen.js';
import type { TuftSpot } from '../../forest/trees/tree-tufts.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { drawHangingMoss, drawTreeFoot, drawWood, type MarshTreeHand, type WoodLimb } from './marsh-tree-hands.js';

/** Une silhouette de cyprès. */
interface CypressDesign {
  topY: number;
  /** De combien le tronc penche. */
  lean: number;
  crown: TuftSpot[];
  /** Branches : bout (x, y), puis hauteur du départ sur le tronc. */
  branches: [number, number, number][];
  /** Mousse pendante : attache (x, y) et longueur. */
  moss: [number, number, number][];
}

// prettier-ignore
const CYPRESSES: CypressDesign[] = [
  {
    topY: -104, lean: 2,
    crown: [[2, -108, 15, 10], [-15, -95, 17, 9], [19, -90, 18, 9], [-26, -76, 17, 8], [29, -68, 16, 8], [-3, -80, 20, 10]],
    branches: [[-24, -72, -44], [27, -65, -40], [17, -86, -62], [-13, -90, -66]],
    moss: [[-31, -70, 20], [-19, -88, 13], [33, -62, 17], [20, -83, 17], [-8, -72, 14]],
  },
  {
    topY: -90, lean: -4,
    crown: [[-4, -96, 17, 10], [17, -84, 17, 9], [-24, -80, 18, 9], [32, -66, 13, 7], [4, -74, 18, 9]],
    branches: [[-22, -76, -46], [30, -63, -40], [15, -80, -56]],
    moss: [[-31, -74, 22], [-18, -73, 14], [35, -61, 16], [20, -77, 18]],
  },
  {
    topY: -108, lean: 5,
    crown: [[5, -112, 12, 10], [-11, -99, 13, 8], [20, -97, 14, 8], [-19, -81, 14, 8], [25, -79, 15, 8], [3, -86, 15, 9]],
    branches: [[-17, -78, -52], [23, -76, -50], [17, -93, -68]],
    moss: [[-23, -75, 18], [28, -73, 20], [15, -90, 12]],
  },
];
/** « Genoux » du cyprès, racines qui pointent autour du pied : place et hauteur. */
const CYPRESS_KNEES: [number, number, number][] = [
  [-27, 2, 8],
  [-20, 4.5, 5],
  [24, 3.5, 9],
  [31, 1.5, 5],
];
/** Abscisses des cannelures au pied du tronc. */
const CYPRESS_FLUTES = [-10, -5.5, -1, 4, 8.5, 12];

/** Cyprès chauve : pied évasé en cannelures, étages plats de feuillage et mousse pendante. */
export function drawCypress(pen: TreePen, hand: MarshTreeHand, variant: number, isInWater: boolean) {
  const { topY, lean, crown, branches, moss } = CYPRESSES[variant];
  hand.paintShadow(pen, 30);
  for (const [x, y, height] of CYPRESS_KNEES) {
    const line: Point[] = [
      [x, y],
      [x + 0.6, y - height * 0.6],
      [x + 0.2, y - height],
    ];
    drawWood(pen, hand, [{ line, widthAt: (along) => 5.4 * (1 - along * 0.75) }], hand.bark);
  }
  const trunk: Point[] = [
      [0, 3],
      [lean * 0.3, -20],
      [lean, -55],
      [lean * 0.6, topY],
    ],
    arms = branches.map(
      ([x, y, startY]): WoodLimb => ({
        line: [
          [lean, startY + 4],
          [x * 0.45, startY - 6],
          [x, y],
        ],
        widthAt: (along) => 4.4 - 2.8 * along,
      }),
    );
  const trunkWidth = (along: number) => 6 + 26 * (1 - along) ** 7 + 3 * (1 - along);
  drawWood(pen, hand, [...arms, { line: trunk, widthAt: trunkWidth }], hand.bark);
  drawCypressBark(pen, hand, lean);
  for (const [x, y, length] of moss) drawHangingMoss(pen, hand, [x, y], length);
  hand.paintLeaves(pen, crown, hand.cypressLeaves);
  drawTreeFoot(pen, hand, 19, isInWater);
}

/** Cannelures du pied et fentes du fût. */
function drawCypressBark(pen: TreePen, hand: MarshTreeHand, lean: number) {
  for (const x of CYPRESS_FLUTES) {
    const flute: Point[] = [
      [x, 3],
      [x * 0.5, -9],
      [x * 0.2 + lean * 0.3, -26 - pen.random() * 14],
    ];
    pen.stroke(flute, x > 2 ? 1.9 : 1.3, hand.line, 0.1);
  }
  for (const [x, y] of [
    [1, -40],
    [-1.5, -52],
    [2, -62],
  ])
    drawSplit(pen, hand, x, y, 10);
}

/** Fente du bois, qui monte de (x, y). */
function drawSplit(pen: TreePen, hand: MarshTreeHand, x: number, y: number, height: number) {
  const split: Point[] = [
    [x, y],
    [x + 0.8, y - height / 2],
    [x * 0.6, y - height],
  ];
  pen.stroke(split, 1.2, hand.line, 0.1);
}

/** Les deux arbres morts : tronc cassé, puis branches de la plus grosse à la plus fine. */
// prettier-ignore
const DEAD_TREES: { trunk: Point[]; branches: Point[][] }[] = [
  {
    trunk: [[0, 3], [3, -24], [-2, -52], [2, -84]],
    branches: [
      [[1, -36], [-12, -48], [-25, -50], [-33, -60]], [[0, -52], [14, -62], [22, -76]],
      [[-1, -62], [-10, -74], [-12, -88]], [[-14, -49], [-20, -40], [-29, -38]], [[15, -63], [25, -64], [33, -71]],
    ],
  },
  {
    trunk: [[0, 3], [-3, -18], [3, -38], [-2, -62]],
    branches: [
      [[1, -30], [14, -40], [29, -41], [36, -51]], [[1, -42], [-13, -52], [-22, -66]],
      [[16, -41], [21, -52], [19, -61]], [[-12, -51], [-23, -51], [-30, -57]],
    ],
  },
];
/** Départ des fentes du bois mort. */
const DEAD_WOOD_SPLITS: Point[] = [
  [-3, -6],
  [2, -12],
  [-1, -28],
  [2, -42],
  [4, -4],
];

/** Arbre mort : fût fendu et cassé net, branches griffues et un lambeau de mousse. */
export function drawDeadTree(pen: TreePen, hand: MarshTreeHand, variant: number, isInWater: boolean) {
  const { trunk, branches } = DEAD_TREES[variant];
  hand.paintShadow(pen, 22);
  const limbs = branches.map(
    (line, i): WoodLimb => ({
      line,
      widthAt: (along) => (i < 3 ? 4.4 : 2.8) * (1 - along * 0.82),
    }),
  );
  limbs.push({ line: trunk, widthAt: (along) => 13 - 7 * along + 7 * (1 - along) ** 6 });
  drawWood(pen, hand, limbs, hand.bark);
  drawBrokenTop(pen, hand, trunk[trunk.length - 1]);
  for (const [x, y] of DEAD_WOOD_SPLITS) drawSplit(pen, hand, x, y, 15);
  pen.dab(1.4, -33, 1.8, 3.2, 0.1, hand.line);
  const [mossX, mossY] = branches[0][2];
  drawHangingMoss(pen, hand, [mossX, mossY + 1], 15);
  drawTreeFoot(pen, hand, 15, isInWater);
}

/** Cassure en échardes au sommet du tronc. */
function drawBrokenTop(pen: TreePen, hand: MarshTreeHand, [x, y]: Point) {
  const splinters = [-2.4, -0.4, 1.9],
    splinterLine = (offset: number, footY: number, tipY: number): Point[] => [
      [x + offset, y + footY],
      [x + offset * 1.1, y - 2],
      [x + offset * 1.3, y + tipY + Math.abs(offset) * 1.5],
    ];
  if (hand.outline) for (const offset of splinters) pen.stroke(splinterLine(offset, 4, -10), 5.6, hand.outline, 0.3);
  for (const offset of splinters)
    pen.stroke(splinterLine(offset, 5, -8), hand.outline ? 3 : 2.4, offset < 1 ? hand.bark : hand.barkDark, 0.3);
}
