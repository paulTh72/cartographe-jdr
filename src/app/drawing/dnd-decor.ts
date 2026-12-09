/**
 * dnd-decor
 * Décor du terrain du style « DnD · peint », façon cartes de campagne peintes :
 * chaînes de montagnes brun-rouge serrées, forêts en houppiers ronds et touffus,
 * collines ocre, palmiers, dunes et marais en couleurs chaudes.
 */
import { fractalNoise, randomAt } from '../core/utils/math.util.js';
import { RangePal, mountainRange } from './brigandine-decor.js';
import { decorBlockSize, mountScale, mountShift } from './terrain-decor.js';

const ROCK: RangePal = {
  light: '#c98a5c',
  dark: '#7a3f28',
  snowL: '#f4f1ea',
  snowD: '#b7aea6',
  line: 'rgba(74,36,20,.55)',
  detail: 'rgba(74,36,20,.4)',
  ink: '#4a2414',
  hatch: false,
};

const VOLC: RangePal = { ...ROCK, light: '#8a6a5a', dark: '#3e2a24' };

/**
 * Sommet peint (sans contour noir) : versant éclairé en dégradé rose-ocre,
 * versant à l'ombre brun-rouge, arête en zigzag, reflets et ombre portée.
 */
function paintedPeak(c, cx, b, hw, h, seed, snowy) {
  const j = (k) => (randomAt(seed, k, 53) - 0.5) * 2,
    px = cx + j(1) * hw * 0.12,
    py = b - h;
  // silhouette : épaulements irréguliers
  const L1 = [cx - hw * 0.62, b - h * (0.45 + j(2) * 0.08)],
    R1 = [cx + hw * 0.5, b - h * (0.52 + j(3) * 0.08)];
  const sil = () => {
    c.beginPath();
    c.moveTo(cx - hw, b);
    c.lineTo(L1[0], L1[1]);
    c.lineTo(px - hw * 0.18, py + h * 0.22);
    c.lineTo(px, py);
    c.lineTo(px + hw * 0.16, py + h * 0.18);
    c.lineTo(R1[0], R1[1]);
    c.lineTo(cx + hw, b);
    c.closePath();
  };
  // ombre portée au pied
  c.fillStyle = 'rgba(70,35,15,.22)';
  c.beginPath();
  c.ellipse(cx + hw * 0.25, b, hw * 1.05, hw * 0.22, 0, 0, Math.PI * 2);
  c.fill();
  sil();
  const gd = c.createLinearGradient(px, py, cx + hw, b);
  gd.addColorStop(0, snowy ? '#b9c1cc' : '#7a3a24');
  gd.addColorStop(1, snowy ? '#8f8a8a' : '#5a2818');
  c.fillStyle = gd;
  c.fill();
  // versant éclairé : de la crête vers la gauche, arête en zigzag au milieu
  const zig = [
    [px, py],
    [px + hw * 0.06, py + h * 0.3],
    [px - hw * 0.04, py + h * 0.55],
    [px + hw * 0.1, py + h * 0.78],
    [px + hw * 0.02, b],
  ];
  c.save();
  sil();
  c.clip();
  c.beginPath();
  c.moveTo(cx - hw * 1.2, b + 2);
  c.lineTo(cx - hw * 1.2, py - 2);
  for (const [x, y] of zig) c.lineTo(x, y);
  c.closePath();
  const gl = c.createLinearGradient(px, py, cx - hw, b);
  gl.addColorStop(0, snowy ? '#ffffff' : '#ecc39a');
  gl.addColorStop(0.55, snowy ? '#e6eaf0' : '#c98658');
  gl.addColorStop(1, snowy ? '#c9b7a6' : '#a5603a');
  c.fillStyle = gl;
  c.fill();
  // ravines : reflets clairs côté soleil, traits sombres côté ombre
  c.lineCap = 'round';
  c.strokeStyle = snowy ? 'rgba(255,255,255,.7)' : 'rgba(255,225,190,.55)';
  c.lineWidth = 0.7;
  c.beginPath();
  for (let k = 0; k < 3; k++) {
    const t = 0.3 + k * 0.2;
    c.moveTo(px - hw * 0.05 - t * hw * 0.15, py + h * t);
    c.lineTo(px - hw * (0.3 + t * 0.35), py + h * (t + 0.22));
  }
  c.stroke();
  c.strokeStyle = 'rgba(50,20,10,.45)';
  c.beginPath();
  for (let k = 0; k < 3; k++) {
    const t = 0.28 + k * 0.22;
    c.moveTo(px + hw * 0.08, py + h * t);
    c.lineTo(px + hw * (0.3 + t * 0.3), py + h * (t + 0.25));
  }
  c.stroke();
  if (snowy) {
    // la neige s'arrête à mi-pente, en franges
    c.fillStyle = 'rgba(150,90,60,.55)';
    c.beginPath();
    c.moveTo(cx - hw * 1.2, b + 2);
    for (let k = 0; k <= 6; k++) c.lineTo(cx - hw + (k * hw * 2) / 6, b - h * (0.32 + (k % 2) * 0.1));
    c.lineTo(cx + hw * 1.2, b + 2);
    c.closePath();
    c.fill();
  }
  c.restore();
  // liseré brun discret sur la crête seulement
  c.strokeStyle = 'rgba(60,25,10,.45)';
  c.lineWidth = 0.5;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(L1[0], L1[1]);
  c.lineTo(px - hw * 0.18, py + h * 0.22);
  c.lineTo(px, py);
  c.lineTo(px + hw * 0.16, py + h * 0.18);
  c.lineTo(R1[0], R1[1]);
  c.stroke();
}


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

/** Conifère peint (taïga). */
function fir(c, x, y, w, h) {
  c.beginPath();
  c.moveTo(x, y - h);
  c.lineTo(x + w / 2, y);
  c.lineTo(x - w / 2, y);
  c.closePath();
  c.fillStyle = '#3f6a3e';
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = '#2a4a2c';
  c.fillRect(x, y - h, w, h);
  c.restore();
  c.strokeStyle = 'rgba(20,40,20,.6)';
  c.lineWidth = 0.45;
  c.stroke();
}

/** Palmier peint. */
function palm(c, x, y, h, lean) {
  c.strokeStyle = '#6b4a2a';
  c.lineWidth = 1.1;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + lean * 0.3, y - h * 0.5, x + lean, y - h);
  c.stroke();
  for (let k = 0; k < 5; k++) {
    const a = Math.PI + (k * Math.PI) / 4,
      tx = x + lean,
      ty = y - h;
    c.beginPath();
    c.moveTo(tx, ty);
    c.quadraticCurveTo(tx + Math.cos(a) * 3, ty - 2, tx + Math.cos(a) * 5.5, ty + Math.sin(a) * 2.4 + 2.4);
    c.strokeStyle = k % 2 ? '#3f7a32' : '#5f9a3a';
    c.lineWidth = 1.4;
    c.stroke();
  }
}


/** Décor peint de la case (x, y) ; faux si le terrain garde son décor ordinaire. */
export function dndDecor(c, ch: string, x: number, y: number) {
  const X = x * 16,
    Y = y * 16,
    r = randomAt(x, y, 1),
    q = randomAt(x, y, 2);
  switch (ch) {
    case 'm': {
      // tapis de sommets serrés : un sommet d'arrière-plan et un sommet principal par case
      const k = mountScale(x, y),
        [sx, sy, skip] = mountShift(x, y),
        cx = X + 8 + (q - 0.5) * 5 + sx,
        b = Y + 14 + sy,
        hw = (14 + r * 5) * (0.7 + k * 0.3),
        h = (19 + q * 9) * k;
      if (skip) return true;
      paintedPeak(c, cx + hw * 0.55, b - h * 0.18, hw * 0.7, h * 0.72, x * 97 + y + 5, false);
      paintedPeak(c, cx, b, hw, h, x * 131 + y, false);
      // petit contrefort devant, pour un massif bien serré
      if (q < 0.55) paintedPeak(c, cx - hw * 0.6, b + 2.5, hw * 0.5, h * 0.42, x * 53 + y + 9, false);
      return true;
    }
    case 'a': {
      const k = mountScale(x, y),
        [sx, sy] = mountShift(x, y),
        cx = X + 8 + (q - 0.5) * 5 + sx,
        b = Y + 14 + sy,
        hw = (15 + r * 5) * (0.7 + k * 0.3),
        h = (23 + q * 9) * k;
      paintedPeak(c, cx + hw * 0.55, b - h * 0.18, hw * 0.7, h * 0.72, x * 97 + y + 5, true);
      paintedPeak(c, cx, b, hw, h, x * 131 + y, true);
      return true;
    }
    case 'v':
      if (r < 0.5) {
        mountainRange(c, X + 8, Y + 13, 10, 13, false, x * 131 + y, VOLC);
        c.fillStyle = '#e8622c';
        c.beginPath();
        c.ellipse(X + 7.4, Y + 1.5, 2.2, 0.9, 0, 0, Math.PI * 2);
        c.fill();
      }
      return true;
    case 'f':
    case 'j': {
      const G = ch === 'f' ? ['#6f9a3a', '#7fa842', '#5f8a34', '#8aae4a'] : ['#4f8a34', '#3f7a2e', '#5f9a3a'],
        n = 3 + ((r * 2.99) | 0),
        T = [];
      for (let k = 0; k < n; k++)
        T.push([X + 2 + randomAt(x, y, 10 + k) * 12, Y + 4 + randomAt(x, y, 20 + k) * 10, 3 + randomAt(x, y, 30 + k) * 1.6, G[(randomAt(x, y, 40 + k) * G.length) | 0]]);
      T.sort((a, b) => a[1] - b[1]);
      for (const t of T) bushyTree(c, t[0], t[1], t[2], t[3]);
      if (ch === 'j' && q < 0.4) palm(c, X + 6 + r * 4, Y + 14, 9, 2);
      return true;
    }
    case 't': {
      const n = 3 + ((r * 1.99) | 0),
        T = [];
      for (let k = 0; k < n; k++) T.push([X + 2 + randomAt(x, y, 10 + k) * 12, Y + 7 + randomAt(x, y, 20 + k) * 9, 5 + randomAt(x, y, 30 + k) * 1.5, 9 + randomAt(x, y, 40 + k) * 3]);
      T.sort((a, b) => a[1] - b[1]);
      for (const t of T) fir(c, t[0], t[1], t[2], t[3]);
      return true;
    }
    case 'h':
      // collines : petits reliefs bruns épars, comme sur les cartes peintes
      if (r < 0.4) paintedPeak(c, X + 8 + (q - 0.5) * 6, Y + 13, 6 + r * 3, 5 + q * 3, x * 61 + y, false);
      return true;
    case 'p':
    case 's':
    case 'u':
    case 'd':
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
