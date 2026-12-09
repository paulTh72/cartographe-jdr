/**
 * brigandine-decor
 * Décor du terrain propre au style Brigandine (noir et blanc gravé) :
 * forêts de cyprès serrés, sapins étagés, palmiers, chaînes de montagnes
 * dentelées au versant hachuré, collines ombrées, dunes, marais.
 * Une case de décor fait 16 unités ; les dessins peuvent déborder sur les voisines.
 */
import { mountScale, mountShift } from './terrain-decor.js';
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

/** Hachures obliques dans une forme, du côté droit. */
function hatchIn(c, path: () => void, x0: number, y0: number, w: number, h: number, step = 1.3) {
  c.save();
  c.beginPath();
  path();
  c.clip();
  c.strokeStyle = 'rgba(20,20,20,.55)';
  c.lineWidth = 0.35;
  c.beginPath();
  for (let t = -h; t < w + h; t += step) {
    c.moveTo(x0 + t, y0);
    c.lineTo(x0 + t - h * 0.45, y0 + h);
  }
  c.stroke();
  c.restore();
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

/** Sapin étagé (taïga). */
function spruce(c, x, y, w, h) {
  const tiers = 3,
    path = () => {
      c.moveTo(x, y - h);
      for (let k = 1; k <= tiers; k++) {
        const yy = y - h + (h * k) / tiers,
          ww = (w / 2) * (0.45 + (0.55 * k) / tiers);
        c.lineTo(x + ww, yy);
        if (k < tiers) c.lineTo(x + ww * 0.45, yy);
      }
      for (let k = tiers; k >= 1; k--) {
        const yy = y - h + (h * k) / tiers,
          ww = (w / 2) * (0.45 + (0.55 * k) / tiers);
        if (k < tiers) c.lineTo(x - ww * 0.45, yy);
        c.lineTo(x - ww, yy);
      }
      c.closePath();
    };
  shadedShape(c, path, x, '#a6a6a2', '#4e4e4b', 0.55);
  c.strokeStyle = INK;
  c.lineWidth = 0.6;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y + 1.6);
  c.stroke();
}

/** Palmier (jungle, îles). */
function palm(c, x, y, h, lean) {
  c.strokeStyle = INK;
  c.lineWidth = 1.1;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + lean * 0.3, y - h * 0.5, x + lean, y - h);
  c.stroke();
  c.strokeStyle = '#9a9a96';
  c.lineWidth = 0.5;
  c.stroke();
  const tx = x + lean,
    ty = y - h;
  for (let k = 0; k < 6; k++) {
    const a = Math.PI + (k * Math.PI) / 5,
      ex = tx + Math.cos(a) * 5.2,
      ey = ty + Math.sin(a) * 2.6 + 2.2;
    const path = () => {
      c.moveTo(tx, ty);
      c.quadraticCurveTo((tx + ex) / 2, ty - 2 + (k === 0 || k === 5 ? 1 : 0), ex, ey);
      c.quadraticCurveTo((tx + ex) / 2, ty - 0.4, tx, ty);
    };
    c.beginPath();
    path();
    c.fillStyle = k > 2 ? '#5f5f5c' : '#a8a8a4';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 0.45;
    c.stroke();
  }
}

/** Chaîne de montagnes dentelée : un sommet principal et ses épaulements. */
/** Couleurs d'une chaîne de montagnes : versant éclairé, versant à l'ombre, traits, hachures. */
export interface RangePal {
  light: string;
  dark: string;
  snowL: string;
  snowD: string;
  line: string;
  detail: string;
  ink: string;
  hatch: boolean;
}

const GRAY_RANGE: RangePal = {
  light: '#cfcfcb',
  dark: '#6b6b68',
  snowL: '#f2f2f0',
  snowD: '#b4b4b0',
  line: 'rgba(20,20,20,.6)',
  detail: 'rgba(20,20,20,.45)',
  ink: INK,
  hatch: true,
};

export function mountainRange(c, cx, b, hw, h, snowy, seed, P: RangePal = GRAY_RANGE) {
  const j = (k) => (randomAt(seed, k, 91) - 0.5) * 2;
  const px = cx - hw * 0.08 + j(1) * hw * 0.08,
    py = b - h;
  const ridge = [
    [cx - hw, b],
    [cx - hw * 0.62, b - h * (0.42 + j(2) * 0.08)],
    [cx - hw * 0.45, b - h * (0.36 + j(3) * 0.06)],
    [px, py],
    [cx + hw * 0.3, b - h * (0.5 + j(4) * 0.08)],
    [cx + hw * 0.45, b - h * (0.44 + j(5) * 0.06)],
    [cx + hw, b],
  ];
  const outline = () => {
    c.moveTo(ridge[0][0], ridge[0][1]);
    for (const [x, y] of ridge.slice(1)) c.lineTo(x, y);
    c.closePath();
  };
  // versant éclairé
  c.beginPath();
  outline();
  c.fillStyle = snowy ? P.snowL : P.light;
  c.fill();
  // versant à l'ombre : du sommet vers la base, à droite de l'arête
  const shade = () => {
    c.moveTo(px, py);
    c.lineTo(ridge[4][0], ridge[4][1]);
    c.lineTo(ridge[5][0], ridge[5][1]);
    c.lineTo(cx + hw, b);
    c.lineTo(cx + hw * 0.12, b);
    c.lineTo(px + (cx + hw * 0.12 - px) * 0.55, py + h * 0.5 + j(6) * h * 0.08);
    c.closePath();
  };
  c.beginPath();
  shade();
  c.fillStyle = snowy ? P.snowD : P.dark;
  c.fill();
  if (!snowy && P.hatch) hatchIn(c, shade, cx - hw * 0.2, py, hw * 1.4, h, 1.15);
  // épaulement de gauche, ombré lui aussi
  c.strokeStyle = P.line;
  c.lineWidth = 0.4;
  c.beginPath();
  c.moveTo(ridge[1][0], ridge[1][1]);
  c.lineTo(ridge[1][0] + hw * 0.12, b - h * 0.12);
  c.moveTo(ridge[2][0], ridge[2][1]);
  c.lineTo(px - hw * 0.05, py + h * 0.3);
  c.stroke();
  if (snowy) {
    // neige : quelques coulures sous le sommet
    c.strokeStyle = P.detail;
    c.beginPath();
    c.moveTo(px - hw * 0.2, py + h * 0.28);
    c.lineTo(px - hw * 0.08, py + h * 0.2);
    c.lineTo(px + hw * 0.02, py + h * 0.3);
    c.stroke();
  }
  c.beginPath();
  outline();
  c.strokeStyle = P.ink;
  c.lineWidth = 0.75;
  c.lineJoin = 'round';
  c.stroke();
}

/** Colline arrondie, ombrée à droite. */
function hill(c, x, b, w, h) {
  const path = () => {
    c.moveTo(x - w / 2, b);
    c.bezierCurveTo(x - w * 0.35, b - h, x + w * 0.25, b - h, x + w / 2, b);
    c.closePath();
  };
  shadedShape(c, path, x + w * 0.05, '#bdbdb9', '#7a7a77', 0.6);
  hatchIn(c, path, x + w * 0.05, b - h, w * 0.5, h, 1.4);
}

/**
 * Décor Brigandine pour la case (x, y). Renvoie faux si le terrain garde
 * son décor ordinaire (prairie, champs…).
 */
export function brigandineDecor(c, ch: string, x: number, y: number) {
  const X = x * 16,
    Y = y * 16,
    r = randomAt(x, y, 1),
    q = randomAt(x, y, 2);
  switch (ch) {
    case 'f': {
      // bosquet serré de cyprès
      const n = 3 + ((r * 2.99) | 0),
        T = [];
      for (let k = 0; k < n; k++)
        T.push([X + 2 + randomAt(x, y, 10 + k) * 12, Y + 6 + randomAt(x, y, 20 + k) * 10, 3.6 + randomAt(x, y, 30 + k) * 1.4, 8 + randomAt(x, y, 40 + k) * 4]);
      T.sort((a, b) => a[1] - b[1]);
      for (const t of T) cypress(c, t[0], t[1], t[2], t[3]);
      return true;
    }
    case 't': {
      const n = 3 + ((r * 1.99) | 0),
        T = [];
      for (let k = 0; k < n; k++)
        T.push([X + 2 + randomAt(x, y, 10 + k) * 12, Y + 7 + randomAt(x, y, 20 + k) * 9, 5 + randomAt(x, y, 30 + k) * 1.5, 9 + randomAt(x, y, 40 + k) * 3]);
      T.sort((a, b) => a[1] - b[1]);
      for (const t of T) spruce(c, t[0], t[1], t[2], t[3]);
      return true;
    }
    case 'j': {
      palm(c, X + 4 + r * 3, Y + 14, 9 + q * 3, 2 + r * 2);
      if (q < 0.7) palm(c, X + 10 + q * 3, Y + 15, 8 + r * 3, -2 - q * 2);
      return true;
    }
    case 'm': {
      const k = mountScale(x, y),
        [sx, sy, skip] = mountShift(x, y);
      if (r < 0.94 && !skip) mountainRange(c, X + 8 + (q - 0.5) * 5 + sx, Y + 14 + sy, (12 + r * 4) * (0.72 + k * 0.28), (18 + q * 7) * k, false, x * 131 + y);
      return true;
    }
    case 'a': {
      const k = mountScale(x, y),
        [sx, sy] = mountShift(x, y);
      mountainRange(c, X + 8 + (q - 0.5) * 5 + sx, Y + 14 + sy, (12.5 + r * 4) * (0.72 + k * 0.28), (20 + q * 7) * k, true, x * 131 + y);
      return true;
    }
    case 'v':
      if (r < 0.5) {
        mountainRange(c, X + 8, Y + 13, 10, 13, false, x * 131 + y);
        c.fillStyle = 'rgba(60,60,60,.35)';
        c.beginPath();
        c.arc(X + 8, Y - 3, 2.6, 0, Math.PI * 2);
        c.arc(X + 10.5, Y - 6.5, 3.4, 0, Math.PI * 2);
        c.fill();
      }
      return true;
    case 'h':
      if (r < 0.55) hill(c, X + 8 + (q - 0.5) * 4, Y + 13, 11 + r * 4, 4.5 + q * 2);
      return true;
    case 'd':
      if (r < 0.6) {
        c.strokeStyle = INK;
        c.lineWidth = 0.6;
        c.beginPath();
        c.moveTo(X + 1, Y + 11);
        c.quadraticCurveTo(X + 7, Y + 5 + q * 2, X + 14, Y + 10);
        c.stroke();
        c.strokeStyle = 'rgba(20,20,20,.4)';
        c.lineWidth = 0.4;
        c.beginPath();
        for (let k = 0; k < 4; k++) {
          c.moveTo(X + 8 + k * 1.3, Y + 7 + q * 2 + k * 0.4);
          c.lineTo(X + 9 + k * 1.3, Y + 10);
        }
        c.stroke();
      }
      return true;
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
