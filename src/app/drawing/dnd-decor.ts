/**
 * dnd-decor
 * Décor du terrain du style « DnD · peint », façon cartes de campagne peintes :
 * chaînes de montagnes brun-rouge serrées, forêts en houppiers ronds et touffus,
 * palmiers et marais en couleurs chaudes.
 */
import { fractalNoise, randomAt } from '../core/utils/math.util.js';
import { decorBlockSize } from './terrain-decor.js';

/** Arbre touffu : trois houppiers ronds, ombrés en bas à droite. */
function bushyTree(c, x, y, R, col) {
  c.fillStyle = 'rgba(40,50,20,.28)';
  c.beginPath();
  c.ellipse(x + R * 0.3, y + R * 0.75, R * 1.1, R * 0.45, 0, 0, Math.PI * 2);
  c.fill();
  const lobes: [number, number, number][] = [
    [-0.5, 0.1, 0.72],
    [0.5, 0.12, 0.7],
    [0, -0.35, 0.82],
  ];
  for (const [dx, dy, r] of lobes) {
    const lx = x + dx * R,
      ly = y + dy * R,
      rr = r * R;
    c.beginPath();
    c.arc(lx, ly, rr, 0, Math.PI * 2);
    c.fillStyle = shade(col, -0.32);
    c.fill();
    c.save();
    c.clip();
    c.beginPath();
    c.arc(lx - rr * 0.18, ly - rr * 0.2, rr * 0.92, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
    c.beginPath();
    c.arc(lx - rr * 0.35, ly - rr * 0.38, rr * 0.38, 0, Math.PI * 2);
    c.fillStyle = shade(col, 0.28);
    c.fill();
    c.restore();
  }
  c.strokeStyle = 'rgba(30,50,20,.55)';
  c.lineWidth = 0.45;
  for (const [dx, dy, r] of lobes) {
    c.beginPath();
    c.arc(x + dx * R, y + dy * R, r * R, 0, Math.PI * 2);
    c.stroke();
  }
}

/** Assombrit (a < 0) ou éclaircit (a > 0) une couleur #rrggbb. */
function shade(h: string, a: number) {
  const n = parseInt(h.slice(1), 16),
    f = (v) => Math.max(0, Math.min(255, Math.round(a > 0 ? v + (255 - v) * a : v * (1 + a))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Décor peint de la case (x, y) ; faux si le terrain garde son décor ordinaire. */
export function dndDecor(c, ch: string, x: number, y: number) {
  const X = x * 16,
    Y = y * 16,
    r = randomAt(x, y, 1),
    q = randomAt(x, y, 2);
  switch (ch) {
    case 'p':
    case 'b':
      // dans les nappes verdoyantes des prairies, quelques buissons
      if (ch === 'p' && r < 0.16) {
        const f = decorBlockSize(),
          n = fractalNoise((x * f) / (14 * f), (y * f) / (14 * f), 404);
        if (n > 0.55) {
          bushyTree(c, X + 4 + q * 8, Y + 9, 1.9, '#7f9e44');
          return true;
        }
      }
      // plaines lisses : seulement un léger grain de peinture
      if (r < 0.25) {
        c.fillStyle = 'rgba(120,80,30,.18)';
        c.beginPath();
        c.ellipse(X + 3 + q * 10, Y + 4 + r * 30, 2.4, 0.9, 0, 0, Math.PI * 2);
        c.fill();
      }
      return true;
  }
  return false;
}
