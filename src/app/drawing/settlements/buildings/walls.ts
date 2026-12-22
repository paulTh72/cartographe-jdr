/**
 * walls
 * Remparts qui suivent une courbe, crénelés ou non, palissades de pieux et portes de ville.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointBetween, type PointList, readPoints, type Surface } from '../../ships/ship-surfaces.js';
import { drawPortal } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { drawMasonry } from '../tools/textures.js';
import { drawSquareTower } from './square-towers.js';

/** Réglages d'un rempart : couleur, part d'ombre, force de l'ombre vers la droite et créneaux. */
interface WallLook {
  color?: string;
  dark?: number;
  shade?: number;
  hasMerlons?: boolean;
}

/** Points posés entre deux points de passage. */
const WALL_STEPS = 14;
/** Écart entre deux merlons, et leur hauteur. */
const MERLON_SPACING = 5;
const MERLON_HEIGHT = 2.9;
const MERLON_SIDE = '#7d7262';
/** Hauteur d'une assise et longueur d'une pierre. */
const COURSE_HEIGHT = 3.4;
const STONE_LENGTH = 4.6;
/** Palissade : écart entre deux pieux et finesse de la courbe suivie. */
const STAKE_SPACING = 3.1;
const PALISADE_STEPS = 16;

/** Rempart dont le pied suit `path`, de gauche à droite. */
export function drawWall(pen: SettlementPen, path: PointList, height: number, look: WallLook = {}) {
  const { color = SETTLEMENT_COLORS.stone, dark = 0, shade = 0.7, hasMerlons = true } = look,
    base = smoothCurve(readPoints(path), WALL_STEPS),
    last = base.length - 1,
    top = base.map(([x, y]): Point => [x, y - height]),
    length = base.reduce((sum, [x, y], i) => sum + (i ? Math.hypot(x - base[i - 1][0], y - base[i - 1][1]) : 0), 0);
  const at: Surface = (u, v) => {
    const position = Math.max(0, Math.min(last - 1e-6, u * last)),
      i = Math.floor(position),
      [x, y] = pointBetween(base[i], base[i + 1], position - i);
    return [x, y - height * (1 - v)];
  };
  if (hasMerlons) drawWallMerlons(pen, at, length, color, { dark, shade });
  pen.face([...base, ...top.slice().reverse()], color, {
    dark,
    shade,
    drawTexture: () => {
      const rows = Math.max(2, Math.round(height / COURSE_HEIGHT));
      drawMasonry(pen, at, rows, Math.round(length / STONE_LENGTH), 0.42);
    },
  });
  pen.line(top, 1.1, 1, 1);
  pen.line(base, 1.5, 1, 1);
  pen.line(
    top.map(([x, y]): Point => [x, y + 1.8]),
    0.5,
    0.6,
    1,
  );
}

/** Merlons d'un rempart, de plus en plus à l'ombre vers la droite. */
function drawWallMerlons(
  pen: SettlementPen,
  at: Surface,
  length: number,
  color: string,
  { dark, shade }: { dark: number; shade: number },
) {
  const count = Math.round(length / MERLON_SPACING);
  for (let i = 0; i < count; i++) {
    const [left, leftY] = at((i + 0.2) / count, 0),
      [right, rightY] = at((i + 0.78) / count, 0),
      leftTop = leftY - MERLON_HEIGHT,
      rightTop = rightY - MERLON_HEIGHT,
      thickness: Point[] = [
        [right, rightY],
        [right, rightTop],
        [right + 1, rightTop - 0.5],
        [right + 1, rightY],
      ],
      front: Point[] = [
        [left, leftY + 0.4],
        [left, leftTop],
        [right, rightTop],
        [right, rightY + 0.4],
      ];
    pen.fill(thickness, pen.color(MERLON_SIDE));
    pen.outlinedFace(front, color, 0.8, { dark: dark + ((shade * i) / count) * 0.7, shade: 0.1 });
  }
}

/** Porte de ville : une tour crénelée basse, percée d'un portail ; (x, y) est le milieu du seuil. */
export function drawGate(
  pen: SettlementPen,
  x: number,
  y: number,
  width: number,
  height: number,
  wall: string = SETTLEMENT_COLORS.stone,
) {
  drawSquareTower(pen, x - width / 2, y, width, height, { depth: 5, wall, windows: 0 });
  drawPortal(pen, x, y, width * 0.52, height * 0.62);
}

/** Palissade de pieux taillés en pointe, tenus par une traverse. */
export function drawPalisade(pen: SettlementPen, path: PointList, height = 8) {
  const curve = smoothCurve(readPoints(path), PALISADE_STEPS);
  let lastX = -Infinity;
  for (const [x, y] of curve) {
    if (x - lastX < STAKE_SPACING) continue;
    lastX = x;
    const top = y - height - pen.random(-0.8, 0.8),
      stake: Point[] = [
        [x - 1.5, y],
        [x - 1.5, top],
        [x, top - 2.2],
        [x + 1.5, top],
        [x + 1.5, y],
      ];
    pen.outlinedFace(stake, SETTLEMENT_COLORS.wood, 0.85, { shade: 0.7 });
  }
  pen.line(
    curve.map(([x, y]): Point => [x, y - height * 0.55]),
    0.9,
    0.9,
    1,
  );
}
