/**
 * conifer-boughs
 * Étages de branches souples des pins à l'encre (DnD encre et pirate), et cime pointue des conifères cernés.
 */
import { type Point, smoothCurve } from '../../sea-waves/wave-brush.js';
import type { TreePen } from './tree-pen.js';

/** Points calculés entre deux points du bord d'une branche. */
const BOUGH_STEPS = 7;
/** Contour de la cime : une pousse pointue, un peu de travers. */
const TIP_OUTLINE: Point[] = [
  [-5.5, -93],
  [-2.6, -101],
  [0.6, -114],
  [2.8, -101],
  [5.5, -92.5],
  [2.4, -94.5],
  [0, -91.5],
  [-2.6, -94.5],
];

/** Une branche de pin vue de profil. */
export interface Bough {
  /** -1 à gauche, 1 à droite. */
  side: number;
  y: number;
  height: number;
  /** Place de l'étage : 0 en bas, 1 en haut. */
  share: number;
  /** Bord du dessus, du tronc vers le bout, puis bord du dessous, du bout vers le tronc. */
  top: Point[];
  bottom: Point[];
}

/** Dessine `tiers` étages de deux branches, de bas en haut ; d'un étage à l'autre, le côté de devant change. */
export function drawBoughs(pen: TreePen, variant: number, tiers: number, drawBough: (bough: Bough) => void) {
  for (let i = 0; i < tiers; i++)
    for (const side of (i + variant) % 2 ? [1, -1] : [-1, 1]) drawBough(createBough(pen, i / (tiers - 1), side));
}

/** Géométrie d'une branche, plus courte et plus fine vers la cime. */
function createBough(pen: TreePen, share: number, side: number): Bough {
  const reach = ((1 - share) * 27 + 4.5) * (0.82 + pen.random() * 0.32),
    y = -17 - share * 78 + (pen.random() - 0.5) * 3,
    height = 10.5 - share * 4,
    tip: Point = [side * reach, y + 7 - share * 3],
    root: Point = [-side * 5, y - 2.5];
  const top = smoothCurve([root, [side, y - 6], [side * reach * 0.45, y - 3.5], tip], BOUGH_STEPS),
    bottom = smoothCurve(
      [tip, [side * reach * 0.55, y - 2 + height], [side, y - 4 + height * 0.75], root],
      BOUGH_STEPS,
    );
  return { side, y, height, share, top, bottom };
}

/** Cime du pin, cernée et ombrée à droite. */
export function drawConiferTip(pen: TreePen, light: string, dark: string, ink: string) {
  pen.traceOutline(TIP_OUTLINE);
  pen.outlinePath(ink, 2.4);
  pen.fillGradient(
    [-4, 0],
    [5, 0],
    [
      [0, light],
      [1, dark],
    ],
  );
  const fold: Point[] = [
    [0.8, -108],
    [1, -102],
    [2, -97],
  ];
  pen.stroke(fold, 1.2, ink, 0.2);
}
