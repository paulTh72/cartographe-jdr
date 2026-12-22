/**
 * wood-details
 * Les détails du bois mort : cernes du bois coupé, veines de l'écorce, champignons.
 */
import type { TreePen } from '../forest/trees/tree-pen.js';
import { fadeColor } from '../plazas/plaza-colors.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { DecorationLook } from './decoration-looks.js';
import { isInkOnly, paintRoundPieces } from './decoration-pieces.js';

/** Cernes du bois coupé : anneaux ouverts, un peu décentrés, et une fente. */
export function drawRings(pen: TreePen, look: DecorationLook, [x, y]: Point, radiusX: number, radiusY: number) {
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

/** Veines de l'écorce, qui suivent la hauteur du bois entre deux abscisses. */
export function drawBark(pen: TreePen, look: DecorationLook, veins: Point[][]) {
  for (const vein of veins)
    pen.stroke(vein, 1.3, look.texture === 'wash' ? fadeColor(look.wood.dark, 0.8) : look.ink, 0.15);
}

/** Champignons au pied du bois mort. */
export function drawMushrooms(pen: TreePen, look: DecorationLook, feet: Point[]) {
  const isUncolored = isInkOnly(look),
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
