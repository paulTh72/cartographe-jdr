/**
 * stars
 * Les étoiles des enseignes de mage.
 */
import { moved, type Point, straightPath } from '../../heraldry/tools/heraldry-shapes.js';
import type { TradePen } from '../tools/trade-pen.js';

/** Rayon des creux d'une étoile à cinq branches, par rapport à ses pointes. */
const INNER_RADIUS_SHARE = 0.44;

/** Dessine un éclat à quatre pointes. */
export function drawSparkle(pen: TradePen, x: number, y: number, color: string) {
  const outline = straightPath('0,-5 1.4,-1.4 5,0 1.4,1.4 0,5 -1.4,1.4 -5,0 -1.4,-1.4');
  pen.piece(moved(outline, x, y, 1.1), color, { outline: 1.1, isMatte: true });
}

/** Dessine une étoile à cinq branches. */
export function drawStar(pen: TradePen, x: number, y: number, radius: number, color: string, tilt = 0) {
  const outline = Array.from({ length: 10 }, (_, i): Point => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5,
      pointRadius = i % 2 ? radius * INNER_RADIUS_SHARE : radius;
    return [Math.cos(angle) * pointRadius, Math.sin(angle) * pointRadius];
  });
  pen.piece(moved(outline, x, y, 1, tilt), color, { outline: 1.5 });
}
