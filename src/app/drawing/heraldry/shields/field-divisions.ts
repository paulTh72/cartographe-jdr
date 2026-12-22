/**
 * field-divisions
 * Partitions du champ d'un écu, peintes dans deux tons de la couleur du royaume.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { GOLD, toned } from '../tools/heraldry-colors.js';
import { boxPoints, moved, type Point, straightPath } from '../tools/heraldry-shapes.js';
import { drawStar } from './shield-parts.js';

/** Bande sombre en haut, à trois étoiles. */
export function paintStarryChief(brush: HeraldryBrush, dye: string) {
  brush.flatFill(boxPoints(0, -42, 120, 34), toned(dye, -0.3));
  brush.line(straightPath('-60,-25 0,-24.4 60,-25'), 1.2);
  for (const x of [-20, 0, 20]) drawStar(brush, x, -34, 4.6, GOLD);
}

/** Deux moitiés, gauche et droite. */
export function paintHalves(brush: HeraldryBrush, dye: string) {
  brush.flatFill(straightPath('0,-80 60,-80 60,80 0,80'), toned(dye, -0.28));
  brush.line(straightPath('0,-60 0.5,0 0,60'), 1.1);
}

/** Quatre quartiers. */
export function paintQuarters(brush: HeraldryBrush, dye: string) {
  brush.flatFill(straightPath('0,-80 60,-80 60,0 0,0'), toned(dye, -0.3));
  brush.flatFill(straightPath('-60,0 0,0 0,80 -60,80'), toned(dye, -0.3));
  brush.line(straightPath('0,-60 0.5,0 0,60'), 1);
  brush.line(straightPath('-60,0 0,0.5 60,0'), 1);
}

/** Chevrons superposés. */
export function paintChevrons(brush: HeraldryBrush, dye: string) {
  for (const y of [-6, 20, 46])
    brush.flatFill(
      [
        [-60, y + 30],
        [0, y - 14],
        [60, y + 30],
        [60, y + 42],
        [0, y - 2],
        [-60, y + 42],
      ],
      toned(dye, y == 20 ? 0.3 : 0.24),
    );
  for (const y of [-6, 20, 46])
    for (const drop of [0, 12])
      brush.line(
        [
          [-50, y + 22.6 + drop],
          [0, y - 14 + drop],
          [50, y + 22.6 + drop],
        ],
        0.9,
      );
}

/** Bande claire en diagonale. */
export function paintBend(brush: HeraldryBrush, dye: string) {
  brush.flatFill(straightPath('-70,-62 -44,-62 70,46 70,72'), toned(dye, 0.32));
  brush.line(straightPath('-60,-77 60,37'), 1);
  brush.line(straightPath('-60,-53 60,62'), 1);
}

/** Huit rayons larges. */
export function paintGyrons(brush: HeraldryBrush, dye: string) {
  for (let i = 0; i < 8; i += 2) {
    const angle = (i / 8) * TAU + 0.39,
      nextAngle = angle + TAU / 8;
    brush.flatFill(
      [
        [0, 0],
        [Math.cos(angle) * 90, Math.sin(angle) * 90],
        [Math.cos(nextAngle) * 90, Math.sin(nextAngle) * 90],
      ],
      toned(dye, -0.27),
    );
  }
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * TAU + 0.39;
    brush.segment([0, 0], [Math.cos(angle) * 60, Math.sin(angle) * 60], 0.9);
  }
}

/** Rayons fins autour du centre. */
export function paintRays(brush: HeraldryBrush, dye: string) {
  for (let i = 0; i < 24; i += 2) {
    const angle = (i / 24) * TAU,
      nextAngle = angle + TAU / 24;
    brush.flatFill(
      [
        [0, 2],
        [Math.cos(angle) * 90, 2 + Math.sin(angle) * 90],
        [Math.cos(nextAngle) * 90, 2 + Math.sin(nextAngle) * 90],
      ],
      toned(dye, 0.15),
    );
  }
}

/** Vagues dans le bas. */
export function paintWaves(brush: HeraldryBrush, dye: string) {
  for (let y = 8; y < 60; y += 11) {
    const crest: Point[] = [];
    for (let x = -60; x <= 60; x += 3) crest.push([x, y + Math.sin(x * 0.28) * 2.6]);
    const trough = moved(crest, 0, 5.4);
    brush.flatFill([...crest, ...[...trough].reverse()], toned(dye, 0.28));
    brush.line(crest, 0.8);
    brush.line(trough, 0.7, 0.7);
  }
}
