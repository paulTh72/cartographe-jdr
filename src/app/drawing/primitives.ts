/**
 * primitives
 * Primitives de dessin historiques (formes de base).
 */
import { TAU } from '../core/constants.js';

export function circlePath(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
}

export function tuft(c, x, y, col) {
  c.strokeStyle = col;
  c.lineWidth = 0.7;
  c.beginPath();
  c.moveTo(x - 2, y);
  c.lineTo(x - 2.6, y - 2.4);
  c.moveTo(x, y);
  c.lineTo(x, y - 3.2);
  c.moveTo(x + 2, y);
  c.lineTo(x + 2.6, y - 2.4);
  c.stroke();
}
