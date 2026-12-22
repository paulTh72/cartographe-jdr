/**
 * flag
 * L'étendard au sommet d'un donjon, vu du dessus : il flotte vers la droite.
 */
import type { Point } from '../../city-houses/house-pen.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';

/** Dessine un étendard planté en (x, y), avec deux plis : l'un à l'ombre, l'autre éclairé. */
export function drawFlag(scene: CastleScene, x: number, y: number) {
  const { pen, look } = scene,
    cloth: Point[] = [
      [x, y],
      [x + 2.4, y - 1],
      [x + 5.4, y - 0.3],
      [x + 4.3, y + 0.6],
      [x + 5, y + 1.7],
      [x + 2.3, y + 0.9],
    ],
    fold = (left: number): Point[] => [
      [x + left + 0.2, y - 2],
      [x + left + 1, y - 2],
      [x + left + 0.8, y + 2],
      [x + left, y + 2],
    ];
  pen.castShadow(cloth, 1.8);
  pen.fill(cloth, look.flag);
  pen.inside(cloth, () => {
    pen.fill(fold(1.4), pen.shade(0.25));
    pen.fill(fold(3.1), 'rgba(255,250,235,.28)');
  });
  scene.thinOutline(cloth, 0.5);
  pen.disc(x, y, 0.7, pen.ink());
  pen.disc(x - 0.1, y - 0.12, 0.36, shiftHex(look.wall, 0.4));
}
