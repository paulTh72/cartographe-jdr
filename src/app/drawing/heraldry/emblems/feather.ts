/**
 * feather
 * La plume des ailes et des queues d'oiseaux : une feuille courbe, sa nervure et ses barbes.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { moved, type Point, smoothPath } from '../tools/heraldry-shapes.js';

/** Réglages d'une plume. */
export interface FeatherLook {
  /** Plume de phénix, ondulée comme une flamme. */
  isFlaming?: boolean;
}

/** Dessine une plume qui part de (x, y) dans la direction `angle`. */
export function drawFeather(
  brush: HeraldryBrush,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  color: string,
  look: FeatherLook = {},
) {
  const outline = smoothPath(
    look.isFlaming
      ? `0,${-width * 0.3} ${length * 0.3},${-width * 0.62} ${length * 0.62},${-width * 0.2} ${length},${-width * 0.75} | ${length},${-width * 0.75} ${length * 0.72},${width * 0.42} ${length * 0.36},${width * 0.42} 0,${width * 0.3}`
      : `0,${-width * 0.35} ${length * 0.45},${-width * 0.55} ${length * 0.85},${-width * 0.4} ${length},0 | ${length},0 ${length * 0.8},${width * 0.45} ${length * 0.4},${width * 0.5} 0,${width * 0.35}`,
    5,
  );
  brush.shape(moved(outline, x, y, 1, angle), color, { outline: 1, shade: 0.5 });
  const alongFeather = (along: number, across: number): Point => [
    x + along * Math.cos(angle) - across * Math.sin(angle),
    y + along * Math.sin(angle) + across * Math.cos(angle),
  ];
  brush.line(
    [
      alongFeather(length * 0.08, 0),
      alongFeather(length * 0.5, width * 0.03),
      alongFeather(length * 0.88, look.isFlaming ? -width * 0.3 : 0),
    ],
    0.6,
    0.7,
  );
  for (const share of [0.45, 0.65])
    brush.line([alongFeather(length * share, 0), alongFeather(length * (share + 0.1), width * 0.3)], 0.45, 0.55);
}
