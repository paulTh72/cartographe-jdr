/**
 * mangrove-trees
 * Le palétuvier : une gerbe de racines en échasses, posées à des profondeurs différentes, sous un dôme de feuilles.
 * Trois silhouettes : grand, penché et jeune. Le pied est en (0, 0), sur une centaine d'unités de haut.
 */
import type { TreePen } from '../../forest/trees/tree-pen.js';
import type { TuftSpot } from '../../forest/trees/tree-tufts.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { drawTreeFoot, drawWood, type MarshTreeHand, type WoodLimb } from './marsh-tree-hands.js';

/** Une silhouette de palétuvier. */
interface MangroveDesign {
  crown: TuftSpot[];
  branches: Point[];
  /** Abscisses des racines de derrière, puis de devant. */
  backRoots: number[];
  frontRoots: number[];
  /** Hauteur où les racines se rejoignent. */
  hubY: number;
  /** Grosseur du bois. */
  thickness: number;
  /** Racines qui tombent des branches : abscisse et longueur. */
  hangingRoots: [number, number][];
}

// prettier-ignore
const MANGROVES: MangroveDesign[] = [
  {
    crown: [[3, -92, 20, 12], [-20, -82, 20, 12], [24, -80, 20, 12], [-37, -66, 16, 10], [40, -63, 16, 10], [-12, -66, 20, 11], [16, -64, 20, 11]],
    branches: [[-32, -64], [34, -62], [-10, -76], [14, -78]],
    backRoots: [-36, -24, -12, 14, 27, 38], frontRoots: [-43, -29, -15, 6, 21, 34, 46],
    hubY: -34, thickness: 1, hangingRoots: [[-22, 17], [27, 20]],
  },
  {
    crown: [[-8, -84, 20, 12], [14, -78, 20, 12], [-28, -70, 17, 11], [34, -64, 15, 10], [4, -60, 22, 11], [-20, -56, 15, 8]],
    branches: [[-26, -66], [30, -60], [-4, -70]],
    backRoots: [-28, -15, 11, 25, 37], frontRoots: [-37, -22, -7, 16, 31, 43],
    hubY: -30, thickness: 1, hangingRoots: [[-22, 17], [27, 20]],
  },
  {
    crown: [[0, -66, 19, 11], [-20, -56, 16, 10], [21, -54, 17, 10], [1, -48, 19, 9]],
    branches: [[-18, -52], [19, -50]],
    backRoots: [-24, -11, 10, 22], frontRoots: [-31, -18, -4, 14, 29],
    hubY: -23, thickness: 0.8, hangingRoots: [],
  },
];

/** Une racine en échasse, du moyeu jusqu'à (x, footY) ; `startShift` décale son départ sur le tronc. */
function stiltRoot({ hubY, thickness }: MangroveDesign, x: number, footY: number, startShift: number): WoodLimb {
  return {
    line: [
      [x * 0.06, hubY + startShift],
      [x * 0.55, hubY * 0.78 + startShift * 0.4],
      [x * 0.9, hubY * 0.36],
      [x, footY],
    ],
    widthAt: (along) => (4.6 - 1.8 * along) * thickness,
  };
}

/** Palétuvier perché sur ses racines. */
export function drawMangroveTree(pen: TreePen, hand: MarshTreeHand, variant: number, isInWater: boolean) {
  const design = MANGROVES[variant],
    { backRoots, branches, crown, frontRoots, hangingRoots, hubY, thickness } = design;
  hand.paintShadow(pen, 40 * thickness);
  const behind = backRoots.map((x, i) => stiltRoot(design, x, -3 + (i % 2) * 1.6, -4 - (i % 3) * 4)),
    before = frontRoots.map((x, i) => stiltRoot(design, x, 2.5 + ((i * 2) % 3) * 1.4, 1 - (i % 3) * 5)),
    arms = branches.map(
      ([x, y]): WoodLimb => ({
        line: [
          [0, hubY - 4],
          [x * 0.42, hubY - 13],
          [x, y],
        ],
        widthAt: (along) => (5.2 - 2.6 * along) * thickness,
      }),
    ),
    trunk: WoodLimb = {
      line: [
        [0, hubY + 4],
        [1.5, hubY - 12],
        [0, hubY - 34],
      ],
      widthAt: (along) => (9 - 3 * along) * thickness,
    };
  drawWood(pen, hand, behind, hand.barkDark);
  drawWood(pen, hand, [...before, ...arms, trunk], hand.stilt);
  const drawRootLine = (x: number, startY: number, endY: number, width: number, ends: number) => {
    const line: Point[] = [
      [x, startY],
      [x + 1, (startY + endY) / 2],
      [x - 0.3, endY],
    ];
    pen.stroke(line, width, hand.line, ends);
  };
  for (const [x, length] of hangingRoots) drawRootLine(x, hubY - 22, hubY - 22 + length, hand.outline ? 2.6 : 2, 0.4);
  for (const x of [-2, 1.5]) drawRootLine(x, hubY + 1, hubY - 19, 1.3, 0.1);
  hand.paintLeaves(pen, crown, hand.mangroveLeaves);
  drawTreeFoot(pen, hand, 30 * thickness, isInWater);
}
