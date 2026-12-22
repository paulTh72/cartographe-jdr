/**
 * dead-trees
 * Les arbres morts : tordu, au corbeau, foudroyé. Étapes : branchettes, racines et charpente, écorce, détails.
 */
import { bentLine, type TreePen } from '../forest/trees/tree-pen.js';
import { fadeColor } from '../plazas/plaza-colors.js';
import { type Point, smoothCurve } from '../sea-waves/wave-brush.js';
import { DEAD_TREES } from './dead-tree-shapes.js';
import type { DecorationLook } from './decoration-looks.js';
import { drawFootBlades, paintMass, paintRoundPieces, type RoundPiece } from './decoration-pieces.js';
import { drawBark } from './wood-details.js';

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
