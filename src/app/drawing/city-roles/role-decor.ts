/**
 * role-decor
 * Ce qu'une vocation ajoute à l'icône d'une ville : place forte, cité sainte, cité minière.
 * Les dessins suivent le style de la carte (aquarelle, encre, peint…).
 */
import { TAU } from '../../core/constants.js';
import { lightenOrDarken } from '../../core/utils/color.util.js';
import {
  ellipsePath,
  fillShapeInMapStyle,
  polyPath,
  rectPath,
  W_DARK,
  W_GOLD,
  W_RED,
  W_ROCK,
  W_ROCKS,
  W_SLATE,
  W_STONE,
  wbanner,
  wline,
  wtower,
  wwall,
} from '../watercolor.js';

/** Place forte : hauteur de l'enceinte devant la ville, en part du rayon, au ras des dernières maisons. */
const FORT_WALL_Y = 0.82;

/** Place forte, derrière la ville : donjon et oriflamme. */
export function drawFortBack(c, R: number, rank: number) {
  const k = 0.8 + rank * 0.07;
  wtower(c, 0, -R * 0.15, 9 * k, 15 * k, null);
  wbanner(c, 0, -R * 0.15 - 19 * k, W_RED);
}

/** Place forte, devant la ville : enceinte bastionnée et fossé. */
export function drawFortFront(c, R, rank) {
  const k = 0.8 + rank * 0.07,
    hw = R * 1.08,
    y = R * FORT_WALL_Y;
  wwall(c, hw, y, 5 * k, 3);
  for (const s of [-1, 1]) {
    // bastion en pointe
    const bx = s * hw;
    fillShapeInMapStyle(
      c,
      polyPath(c, [bx - 4 * k, y, bx, y + 4 * k, bx + 4 * k, y, bx + 3 * k, y - 6 * k, bx - 3 * k, y - 6 * k]),
      W_STONE,
    );
    wline(c, '#7d6c58', 0.4, 0.5, [[bx - 3 * k, y - 3 * k, bx + 3 * k, y - 3 * k]]);
  }
  // fossé
  c.globalAlpha = 0.35;
  c.strokeStyle = '#6f97a8';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-hw - 5, y + 2.5);
  c.quadraticCurveTo(0, y + 9, hw + 5, y + 2.5);
  c.stroke();
  c.globalAlpha = 1;
}

/** Halo doré, centré à cette hauteur. */
function drawHalo(c: CanvasRenderingContext2D, y: number, radius: number) {
  const gradient = c.createRadialGradient(0, y, 1, 0, y, radius);
  gradient.addColorStop(0, 'rgba(255,236,170,.55)');
  gradient.addColorStop(1, 'rgba(255,236,170,0)');
  c.fillStyle = gradient;
  c.beginPath();
  c.arc(0, y, radius, 0, TAU);
  c.fill();
}

/** Cité sainte : grande basilique à coupole dorée qui domine la ville, et un halo. */
export function drawSainteBack(c, R, rank) {
  const k = 0.85 + rank * 0.07,
    y = -R * 0.05;
  drawHalo(c, y - 14 * k, 18 * k);
  // nef
  fillShapeInMapStyle(c, rectPath(c, -8 * k, y - 8 * k, 16 * k, 8 * k), '#f2e8d2');
  // tambour et coupole
  fillShapeInMapStyle(c, rectPath(c, -4.5 * k, y - 12 * k, 9 * k, 4 * k), '#efe3c8');
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-5 * k, y - 12 * k);
      c.quadraticCurveTo(-5 * k, y - 20 * k, 0, y - 21 * k);
      c.quadraticCurveTo(5 * k, y - 20 * k, 5 * k, y - 12 * k);
      c.closePath();
    },
    W_GOLD,
  );
  wline(c, W_GOLD, 0.9, 1, [
    [0, y - 21 * k, 0, y - 25 * k],
    [-1.6 * k, y - 23.5 * k, 1.6 * k, y - 23.5 * k],
  ]);
  // clochetons
  for (const s of [-1, 1]) {
    fillShapeInMapStyle(c, rectPath(c, s * 8 * k - 1.6 * k, y - 13 * k, 3.2 * k, 13 * k), '#efe3c8');
    fillShapeInMapStyle(
      c,
      polyPath(c, [s * 8 * k - 2 * k, y - 13 * k, s * 8 * k, y - 17.5 * k, s * 8 * k + 2 * k, y - 13 * k]),
      W_SLATE,
    );
  }
  // rosace et portail
  c.fillStyle = 'rgba(60,75,90,.8)';
  c.beginPath();
  c.arc(0, y - 5 * k, 1.5 * k, 0, TAU);
  c.fill();
}

/** Cité minière, derrière la ville et sur le côté : le terril. */
export function drawMineBack(c, R, rank, side) {
  const k = 0.8 + rank * 0.06,
    s = side || -1,
    x = s * (R + 6 * k),
    y = R * 0.45;
  // terril
  fillShapeInMapStyle(
    c,
    polyPath(c, [x - 9 * k, y + 2, x - 2 * k, y - 8 * k, x + 2 * k, y - 7 * k, x + 9 * k, y + 2]),
    W_ROCKS,
  );
  fillShapeInMapStyle(
    c,
    polyPath(c, [x - 2 * k, y - 8 * k, x + 9 * k, y + 2, x + 2 * k, y + 2]),
    lightenOrDarken(W_ROCKS, -0.2),
    false,
  );
}

/** Cité minière, devant la ville et sur le côté : chevalement à molette, galerie et wagonnet. */
export function drawMineFront(c, R, rank, side) {
  const k = 0.8 + rank * 0.06,
    s = side || -1,
    x = s * (R + 2 * k),
    y = R * 0.8;
  // chevalement
  wline(c, '#5b4128', 1.1, 1, [
    [x - 4 * k, y, x, y - 13 * k],
    [x + 4 * k, y, x, y - 13 * k],
    [x - 2.6 * k, y - 5 * k, x + 2.6 * k, y - 5 * k],
  ]);
  c.strokeStyle = '#4a3a30';
  c.lineWidth = 0.9;
  c.beginPath();
  c.arc(x, y - 13 * k, 2.4 * k, 0, TAU);
  c.stroke();
  // entrée de galerie
  fillShapeInMapStyle(
    c,
    polyPath(c, [x - 3 * k, y + 1, x - 3 * k, y - 2.5 * k, x, y - 4 * k, x + 3 * k, y - 2.5 * k, x + 3 * k, y + 1]),
    W_DARK,
  );
  // wagonnet de minerai
  const wx = x - s * 7 * k;
  fillShapeInMapStyle(
    c,
    polyPath(c, [wx - 3 * k, y - 2.6 * k, wx + 3 * k, y - 2.6 * k, wx + 2.2 * k, y, wx - 2.2 * k, y]),
    '#6b6056',
  );
  fillShapeInMapStyle(c, ellipsePath(c, wx, y - 3 * k, 2.6 * k, 1.1 * k), W_ROCK, false);
  c.fillStyle = W_DARK;
  for (const d of [-1.4, 1.4]) {
    c.beginPath();
    c.arc(wx + d * k, y + 0.4, 0.8 * k, 0, TAU);
    c.fill();
  }
}
