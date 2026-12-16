/**
 * settlement-walls
 * Les enceintes des lieux habités : rempart de pierre en arc (assises, créneaux, meurtrières),
 * châtelet de porte avec sa herse, et palissade de pieux du bourg.
 * Les enceintes sont centrées sur x = 0 et s'incurvent vers le bas en leur milieu.
 */
import { TAU } from '../../core/constants.js';
import { lightenOrDarken } from '../../core/utils/color.util.js';
import { fillShapeInMapStyle, rectPath, W_DARK, W_STONE, W_WOOD, wline } from '../watercolor.js';

/** Nombre de segments qui suivent la courbe d'un rempart. */
const WALL_SEGMENTS = 16;
/** Largeur visée d'un créneau (avec son vide) sur un rempart, et au moins tant de créneaux. */
const WALL_MERLON_SPACING = 2.1;
const MIN_WALL_MERLONS = 5;
/** Châtelet de porte : largeur, hauteur, et taille de l'arche. */
const GATEHOUSE_WIDTH = 7.2;
const GATEHOUSE_HEIGHT = 5.3;
const GATE_ARCH_WIDTH = 3.5;
const GATE_ARCH_HEIGHT = 3.9;
/** Demi-largeur de la porte de la palissade, laissée sans pieux. */
const PALISADE_GATE_HALF_WIDTH = 3.7;
/** Tronçons des lisses de la palissade. */
const PALISADE_RAIL_SEGMENTS = 18;

/** Une enceinte en arc : demi-largeur, pied et creux en son milieu. */
interface ArcWall {
  halfWidth: number;
  y: number;
  sag: number;
}

const xAlong = (wall: ArcWall, t: number) => -wall.halfWidth + 2 * wall.halfWidth * t;
const sagAlong = (wall: ArcWall, t: number) => 4 * wall.sag * t * (1 - t);

/** Dessine un rempart de pierre en arc. */
export function drawRampart(c: CanvasRenderingContext2D, halfWidth: number, y: number, height: number, sag: number) {
  const wall = { halfWidth, y, sag },
    topAt = (t: number) => y - height + sagAlong(wall, t),
    footAt = (t: number) => y + sagAlong(wall, t);
  const tracePath = () => {
    c.moveTo(xAlong(wall, 0), topAt(0));
    for (let i = 1; i <= WALL_SEGMENTS; i++) c.lineTo(xAlong(wall, i / WALL_SEGMENTS), topAt(i / WALL_SEGMENTS));
    c.lineTo(xAlong(wall, 1), footAt(1));
    for (let i = WALL_SEGMENTS - 1; i >= 0; i--) c.lineTo(xAlong(wall, i / WALL_SEGMENTS), footAt(i / WALL_SEGMENTS));
    c.closePath();
  };
  fillShapeInMapStyle(c, tracePath, W_STONE);
  shadeRampartFoot(c, wall, tracePath, height);
  const courses = [];
  for (const share of [0.38, 0.72])
    for (let i = 0; i < WALL_SEGMENTS; i++) {
      const t0 = i / WALL_SEGMENTS,
        t1 = (i + 1) / WALL_SEGMENTS;
      courses.push([xAlong(wall, t0), topAt(t0) + height * share, xAlong(wall, t1), topAt(t1) + height * share]);
    }
  wline(c, '#8a7862', 0.32, 0.42, courses);
  drawRampartBattlements(c, wall, topAt);
  c.fillStyle = W_DARK;
  for (const t of [0.22, 0.5, 0.78]) c.fillRect(xAlong(wall, t) - 0.45, topAt(t) + height * 0.55, 0.9, 2.1);
}

/** Bande d'ombre sur le bas du rempart, gardée dans sa forme. */
function shadeRampartFoot(c: CanvasRenderingContext2D, wall: ArcWall, tracePath: () => void, height: number) {
  const footAt = (t: number) => wall.y + sagAlong(wall, t);
  c.save();
  c.beginPath();
  tracePath();
  c.clip();
  c.globalAlpha = 0.16;
  c.fillStyle = '#4b3a2e';
  c.beginPath();
  c.moveTo(xAlong(wall, 0), footAt(0) - height * 0.42);
  for (let i = 1; i <= WALL_SEGMENTS; i++)
    c.lineTo(xAlong(wall, i / WALL_SEGMENTS), footAt(i / WALL_SEGMENTS) - height * 0.42);
  for (let i = WALL_SEGMENTS; i >= 0; i--) c.lineTo(xAlong(wall, i / WALL_SEGMENTS), footAt(i / WALL_SEGMENTS));
  c.closePath();
  c.fill();
  c.restore();
  c.globalAlpha = 1;
}

/** Créneaux répartis le long du haut du rempart. */
function drawRampartBattlements(c: CanvasRenderingContext2D, wall: ArcWall, topAt: (t: number) => number) {
  const count = Math.max(MIN_WALL_MERLONS, Math.round(wall.halfWidth / WALL_MERLON_SPACING)),
    merlonWidth = ((2 * wall.halfWidth) / count) * 0.58;
  fillShapeInMapStyle(
    c,
    () => {
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count;
        c.rect(xAlong(wall, t) - merlonWidth / 2, topAt(t) - 2.35, merlonWidth, 2.6);
      }
    },
    lightenOrDarken(W_STONE, 0.04),
  );
}

/** Dessine le châtelet de porte posé par le milieu de son pied : corps crénelé, arche et herse. */
export function drawGatehouse(c: CanvasRenderingContext2D, x: number, y: number) {
  const width = GATEHOUSE_WIDTH,
    height = GATEHOUSE_HEIGHT;
  c.globalAlpha = 0.16;
  c.fillStyle = '#3d2f26';
  c.beginPath();
  c.ellipse(x, y + 0.4, width * 0.55, 1.5, 0, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  fillShapeInMapStyle(c, rectPath(c, x - width / 2, y - height, width, height), W_STONE);
  c.globalAlpha = 0.16;
  c.fillStyle = '#5a4632';
  c.fillRect(x + width * 0.12, y - height, width * 0.38, height);
  c.globalAlpha = 1;
  fillShapeInMapStyle(
    c,
    rectPath(c, x - width / 2 - 0.45, y - height - 0.25, width + 0.9, 1.15),
    lightenOrDarken(W_STONE, 0.07),
    false,
  );
  fillShapeInMapStyle(
    c,
    () => {
      for (let k = 0; k < 3; k++) c.rect(x - width / 2 + 0.35 + k * (width / 3), y - height - 2.25, width / 5.4, 2.05);
    },
    W_STONE,
  );
  drawPortcullisArch(c, x, y);
}

/** Arche sombre de la porte et barreaux de la herse. */
function drawPortcullisArch(c: CanvasRenderingContext2D, x: number, y: number) {
  const half = GATE_ARCH_WIDTH / 2,
    archCenter = y - GATE_ARCH_HEIGHT + half;
  const tracePath = () => {
    c.moveTo(x - half, y);
    c.lineTo(x - half, archCenter);
    c.arc(x, archCenter, half, Math.PI, 0);
    c.lineTo(x + half, y);
    c.closePath();
  };
  fillShapeInMapStyle(c, tracePath, '#3a2b22', false);
  wline(c, '#8a6a4a', 0.45, 0.7, [
    [x - 1.05, y, x - 1.05, y - 3.25],
    [x + 1.05, y, x + 1.05, y - 3.25],
    [x - 1.65, y - 1.25, x + 1.65, y - 1.25],
    [x - 1.65, y - 2.35, x + 1.65, y - 2.35],
  ]);
}

/** Dessine une palissade de pieux de hauteur inégale, ouverte en son milieu par une porte. */
export function drawPalisade(c: CanvasRenderingContext2D, halfWidth: number, y: number, sag: number, height: number) {
  const wall = { halfWidth, y, sag },
    footAt = (t: number) => y + sagAlong(wall, t);
  fillShapeInMapStyle(c, () => tracePalisadeStakes(c, wall, height), W_WOOD);
  const rails = [];
  for (let i = 0; i < PALISADE_RAIL_SEGMENTS; i++) {
    const t0 = i / PALISADE_RAIL_SEGMENTS,
      t1 = (i + 1) / PALISADE_RAIL_SEGMENTS;
    if (Math.abs(xAlong(wall, t0)) < 3.6 || Math.abs(xAlong(wall, t1)) < 3.6) continue;
    for (const share of [0.35, 0.68])
      rails.push([xAlong(wall, t0), footAt(t0) - height * share, xAlong(wall, t1), footAt(t1) - height * share]);
  }
  wline(c, '#5b4128', 0.5, 0.7, rails);
  const gateFoot = y + sag;
  wline(c, '#4a3524', 0.95, 0.9, [
    [-3.8, gateFoot + 0.5, -3.8, gateFoot - height * 1.22],
    [3.8, gateFoot + 0.5, 3.8, gateFoot - height * 1.22],
  ]);
}

/** Trace tous les pieux en une seule forme ; leur hauteur varie selon leur rang, sans tirage. */
function tracePalisadeStakes(c: CanvasRenderingContext2D, wall: ArcWall, height: number) {
  const count = Math.round(wall.halfWidth * 1.15);
  for (let k = 0; k < count; k++) {
    const t = (k + 0.5) / count,
      stakeX = xAlong(wall, t),
      stakeY = wall.y + sagAlong(wall, t);
    if (Math.abs(stakeX) < PALISADE_GATE_HALF_WIDTH) continue;
    const stakeHeight = height * (0.88 + ((k * 37) % 11) / 50);
    c.moveTo(stakeX - 0.9, stakeY);
    c.lineTo(stakeX - 0.9, stakeY - stakeHeight + 0.9);
    c.lineTo(stakeX, stakeY - stakeHeight);
    c.lineTo(stakeX + 0.9, stakeY - stakeHeight + 0.9);
    c.lineTo(stakeX + 0.9, stakeY);
    c.closePath();
  }
}
