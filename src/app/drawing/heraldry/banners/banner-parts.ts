/**
 * banner-parts
 * Pièces communes aux bannières : ondulation de la toile, hampes, traverses, fers de lance et trous d'usure.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush, type Warp } from '../tools/heraldry-brush.js';
import { CORD, GOLD, IRON, toned } from '../tools/heraldry-colors.js';
import {
  boxPoints,
  moved,
  onBothSides,
  onSide,
  type Point,
  smoothPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';

/** Dessine l'emblème choisi à la place de celui de la bannière. */
export type DrawMotif = () => void;

/** Ondulation d'une toile qui pend. */
export function hangingCloth(strength = 1): Warp {
  return ([x, y]) => [x + Math.sin(y * 0.055 + 0.8) * 1.5 * strength, y + Math.sin(x * 0.13 + 0.7) * 1.5 * strength];
}

/** Ondulation d'une toile au vent, de plus en plus forte en s'éloignant de la hampe. */
export function flyingCloth(poleX: number, strength = 1): Warp {
  return ([x, y]) => {
    const share = Math.max(0, (x - poleX) / 80);
    return [
      x - share * 3 * strength,
      y + Math.sin((x - poleX) * 0.085) * 4 * strength * Math.min(1, share * 2.4) - share * 5 * strength,
    ];
  };
}

/** Fer de lance au bout de la hampe. */
export function drawSpearhead(brush: HeraldryBrush, x: number, y: number, color = IRON) {
  brush.shape(moved(symmetricPath('0,-18 5,-6 3,1 0,3'), x, y), color, { outline: 1.2, hatches: 2 });
  brush.segment([x, y - 14], [x, y], 0.8, 0.7);
  brush.shape(boxPoints(x, y + 4.4, 4.6, 3), toned(color, -0.1), { outline: 0.9 });
}

/** Boule dorée au bout d'un bois. */
export function drawBall(brush: HeraldryBrush, x: number, y: number, radius = 3.4) {
  brush.shape(boxPoints(x, y + radius + 1, radius * 1.3, 2.6), toned(GOLD, -0.12), { outline: 0.8 });
  brush.bead(x, y, radius, GOLD, 1);
}

/** Passants de toile autour de la traverse. */
export function drawLoops(brush: HeraldryBrush, y: number, positions: number[], color: string) {
  for (const x of positions)
    brush.shape(
      smoothPath(
        `${x - 3},${y - 5} ${x},${y - 6.4} ${x + 3},${y - 5} | ${x + 3},${y - 5} ${x + 3},${y + 5} | ${x + 3},${y + 5} ${x - 3},${y + 5}`,
      ),
      color,
      { outline: 1 },
    );
}

/** Traverse où pend la toile. */
export function drawCrossbar(brush: HeraldryBrush, y: number, halfLength: number, color?: string) {
  brush.pole([-halfLength, y], [halfLength, y - 0.5], 3.6, 3.6, color);
}

/** Corde qui tient la traverse. */
export function drawHangingCord(brush: HeraldryBrush, halfLength: number, y: number, top: number) {
  return onBothSides((side) =>
    brush.ribbon(
      onSide(smoothPath(`${halfLength - 3},${y} ${halfLength * 0.5},${(y + top) / 2 + 2} 1,${top}`), side),
      [1.7, 1.7],
      CORD,
      { outline: 0.65, isMatte: true },
    ),
  );
}

/** Hampe, du haut vers le bas. */
export function drawStaff(brush: HeraldryBrush, x: number, top: number, bottom: number, color?: string, width = 4) {
  return brush.pole([x, bottom], [x + 0.4, top], width, width * 0.82, color);
}

/** Trous d'usure aux bords irréguliers. */
export function cutHoles(brush: HeraldryBrush, holes: number[][]) {
  for (const [x, y, radius] of holes) {
    const outline = Array.from({ length: 11 }, (_, i): Point => {
      const angle = (i / 11) * TAU,
        reach = radius * (1 + 0.28 * Math.sin(i * 2.3 + x) + 0.12 * Math.cos(i * 4.1));
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
    });
    brush.cutOut(outline);
  }
}
