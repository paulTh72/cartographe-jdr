/**
 * brigandine-decor
 * Décor du terrain propre au style Brigandine (noir et blanc gravé) :
 * forêts de cyprès serrés, sapins étagés, palmiers, chaînes de montagnes
 * dentelées au versant hachuré, marais.
 * Une case de décor fait 16 unités ; les dessins peuvent déborder sur les voisines.
 */
import { randomAt } from '../core/utils/math.util.js';

const INK = '#1c1c1c',
  LIGHT = '#c4c4c0',
  DARK = '#5a5a57';

/** Remplit la forme, ombre sa moitié droite (à partir de `sx`), puis la cerne. */
function shadedShape(c, path: () => void, sx: number, fill = LIGHT, shade = DARK, lw = 0.6) {
  c.beginPath();
  path();
  c.fillStyle = fill;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = shade;
  c.fillRect(sx, -1e4, 2e4, 2e4);
  c.restore();
  c.beginPath();
  path();
  c.strokeStyle = INK;
  c.lineWidth = lw;
  c.lineJoin = 'round';
  c.stroke();
}

/** Cyprès en obus (forêt tempérée), base au point (x, y). */
export function cypress(c, x, y, w, h) {
  const path = () => {
    c.moveTo(x - w / 2, y);
    c.bezierCurveTo(x - w / 2, y - h * 0.55, x - w * 0.22, y - h, x, y - h);
    c.bezierCurveTo(x + w * 0.22, y - h, x + w / 2, y - h * 0.55, x + w / 2, y);
    c.quadraticCurveTo(x, y + w * 0.25, x - w / 2, y);
  };
  shadedShape(c, path, x + w * 0.08, randomAt(x | 0, y | 0, 3) < 0.5 ? '#b2b2ae' : '#a2a29e', '#575754');
  // petites encoches de feuillage
  c.strokeStyle = 'rgba(20,20,20,.5)';
  c.lineWidth = 0.35;
  c.beginPath();
  for (let k = 1; k < 4; k++) {
    const yy = y - (h * k) / 4.2;
    c.moveTo(x - w * 0.28, yy);
    c.quadraticCurveTo(x - w * 0.15, yy - 0.8, x - w * 0.02, yy);
  }
  c.stroke();
}

/**
 * Décor Brigandine pour la case (x, y). Renvoie faux si le terrain garde
 * son décor ordinaire (prairie, champs…).
 */
export function brigandineDecor(c, ch: string, x: number, y: number) {
  const X = x * 16,
    Y = y * 16,
    r = randomAt(x, y, 1);
  switch (ch) {
    case 'w':
      c.fillStyle = '#f2f2f0';
      c.strokeStyle = INK;
      c.lineWidth = 0.5;
      c.beginPath();
      c.ellipse(X + 5 + r * 4, Y + 8, 3.4, 1.3, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.lineWidth = 0.6;
      c.beginPath();
      for (const [tx, ty] of [
        [X + 11, Y + 8],
        [X + 4, Y + 13],
      ])
        for (let k = -1; k <= 1; k++) {
          c.moveTo(tx, ty);
          c.lineTo(tx + k * 1.4, ty - 3 + Math.abs(k));
        }
      c.stroke();
      return true;
  }
  return false;
}
