/**
 * primitives
 * Primitives de dessin historiques (formes de base).
 */
import { INK, TAU } from '../core/constants.js';
import { lightenOrDarken } from '../core/utils/color.util.js';

export function polygonPath(c, p) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
}

export function fillStroke(c, f, s?, lw?) {
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (s) {
    c.strokeStyle = s;
    c.lineWidth = lw || 0.9;
    c.stroke();
  }
}

export function circlePath(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
}

const ROOFS = ['#b6573d', '#a8492f', '#c46a45', '#6b7680', '#5d6a73', '#c9a45c', '#9a5a3c'];

export const roofOf = (o) => ROOFS[Math.floor((o.v || 0) * ROOFS.length) % ROOFS.length];

export function flag(c, x, y) {
  c.strokeStyle = INK;
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y - 8);
  c.stroke();
  polygonPath(c, [x, y - 8, x + 7, y - 6.2, x, y - 4.4]);
  fillStroke(c, '#b8402f', INK, 0.6);
}

export function pine(c, x, y, h, col) {
  col = col || '#335e46';
  polygonPath(c, [x, y - h * 1.6, x - h * 0.75, y, x + h * 0.75, y]);
  fillStroke(c, col, lightenOrDarken(col, -0.4), 0.6);
  polygonPath(c, [x, y - h * 1.6, x + h * 0.75, y, x + h * 0.1, y]);
  fillStroke(c, 'rgba(0,0,0,.14)');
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

export function tower(c, x, y, w, h, roof) {
  const r = w / 2;
  c.beginPath();
  c.rect(x - r, y - h, w, h);
  fillStroke(c, '#e4dac5');
  c.fillStyle = 'rgba(0,0,0,.14)';
  c.fillRect(x + r * 0.2, y - h, r * 0.8, h);
  c.beginPath();
  c.rect(x - r, y - h, w, h);
  fillStroke(c, null, INK, 0.75);
  c.fillStyle = INK;
  c.fillRect(x - 0.5, y - h * 0.62, 1, h * 0.18);
  if (roof) {
    polygonPath(c, [x - r - 1, y - h, x, y - h - w * 1.3, x + r + 1, y - h]);
    fillStroke(c, roof, INK, 0.75);
    polygonPath(c, [x, y - h - w * 1.3, x + r + 1, y - h, x + r * 0.2, y - h]);
    fillStroke(c, 'rgba(0,0,0,.18)');
  } else {
    c.beginPath();
    for (let k = x - r; k < x + r - 0.5; k += w / 3.5) c.rect(k, y - h - 1.8, w / 7, 1.8);
    fillStroke(c, '#e4dac5', INK, 0.6);
  }
}

export function gate(c, x, y) {
  c.beginPath();
  c.moveTo(x - 2.4, y);
  c.lineTo(x - 2.4, y - 3.2);
  c.arc(x, y - 3.2, 2.4, Math.PI, 0);
  c.lineTo(x + 2.4, y);
  c.closePath();
  fillStroke(c, '#2b231e');
}
