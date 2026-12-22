/**
 * bushes
 * Les buissons posés au pinceau : rond, à baies, bas et en fleurs. Chaque style peint les touffes à sa main.
 */
import type { TreePen } from '../forest/trees/tree-pen.js';
import type { TuftSpot } from '../forest/trees/tree-tufts.js';
import type { DecorationLook } from './decoration-looks.js';
import { drawFootBlades, isInkOnly, paintRoundPieces, type RoundPiece } from './decoration-pieces.js';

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
    isUncolored = isInkOnly(look);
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
