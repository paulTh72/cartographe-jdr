/**
 * settlement-towers
 * Les tours des lieux habités : corps de pierre de taille (assises, plinthe, archères),
 * tour à toit pointu et épi doré ou tour crénelée, clocher à flèche et croix, bannière.
 */
import { TAU } from '../../core/constants.js';
import { lightenOrDarken } from '../../core/utils/color.util.js';
import { circPath, fillShapeInMapStyle, polyPath, rectPath, W_DARK, W_GOLD, W_STONE, wline } from '../watercolor.js';

/** Hauteur du toit pointu d'une tour : tant de fois sa largeur, et au moins tant. */
const TOWER_ROOF_SHARE = 1.45;
const TOWER_ROOF_MIN = 5.2;
/** Hauteur de la flèche d'un clocher, en largeurs, quand l'appelant ne la donne pas. */
const SPIRE_HEIGHT_SHARE = 2.5;
/** Une assise de pierre tous les tant de hauteur de tour, et au moins deux. */
const STONE_COURSE_SPACING = 4;
/** Largeur visée d'un créneau (avec son vide) sur une tour. */
const MERLON_SPACING = 2.2;
/** Une tour plus large que cela a une seconde archère. */
const MIN_TWO_SLITS_WIDTH = 4.5;

/** Pierre de taille : ombre à droite, éclat clair à gauche, assises horizontales. */
export function drawCutStoneFace(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  courses = 3,
) {
  c.globalAlpha = 0.16;
  c.fillStyle = '#5a4632';
  c.fillRect(x + width * 0.62, y, width * 0.38, height);
  c.globalAlpha = 0.18;
  c.fillStyle = '#fff8e8';
  c.fillRect(x, y, Math.max(0.6, width * 0.15), height);
  c.globalAlpha = 1;
  const lines = [];
  for (let courseY = y + height / (courses + 1); courseY < y + height - 0.5; courseY += height / (courses + 1))
    lines.push([x + 0.35, courseY, x + width - 0.35, courseY]);
  wline(c, '#8a7862', 0.3, 0.42, lines);
}

/** Corps d'une tour posée par le milieu de sa base : ombre, pierre, archères et plinthe. */
function drawTowerBody(c: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  const half = width / 2;
  c.globalAlpha = 0.16;
  c.fillStyle = '#3d2f26';
  c.beginPath();
  c.ellipse(x + half * 0.15, y + 0.5, width * 0.62, Math.max(1.2, width * 0.18), 0, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  fillShapeInMapStyle(c, rectPath(c, x - half, y - height, width, height), W_STONE);
  drawCutStoneFace(c, x - half, y - height, width, height, Math.max(2, Math.round(height / STONE_COURSE_SPACING)));
  c.fillStyle = W_DARK;
  c.fillRect(x - 0.55, y - height * 0.66, 1.1, height * 0.2);
  if (width > MIN_TWO_SLITS_WIDTH) c.fillRect(x - 0.5, y - height * 0.36, 1, height * 0.14);
  fillShapeInMapStyle(
    c,
    rectPath(c, x - half - 0.35, y - 1.15, width + 0.7, 1.15),
    lightenOrDarken(W_STONE, -0.14),
    false,
  );
}

/** Hauteur du sommet du toit pointu d'une tour. */
export function towerRoofApex(base: number, width: number, height: number) {
  return base - height - Math.max(width * TOWER_ROOF_SHARE, TOWER_ROOF_MIN);
}

/** Toit pointu : versant d'ombre, arête éclairée, épi doré. */
function drawPointedRoof(
  c: CanvasRenderingContext2D,
  x: number,
  base: number,
  width: number,
  height: number,
  roof: string,
) {
  const half = width / 2,
    eave = base - height,
    apex = towerRoofApex(base, width, height);
  fillShapeInMapStyle(c, polyPath(c, [x - half - 1.4, eave, x, apex, x + half + 1.4, eave]), roof);
  c.globalAlpha = 0.24;
  c.fillStyle = '#2a1f18';
  c.beginPath();
  c.moveTo(x, apex);
  c.lineTo(x + half + 1.4, eave);
  c.lineTo(x + half * 0.18, eave);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
  wline(c, lightenOrDarken(roof, 0.3), 0.45, 0.55, [[x, apex + 0.8, x - half * 0.55, eave - 0.35]]);
  wline(c, W_GOLD, 0.7, 0.95, [[x, apex, x, apex - 2]]);
  fillShapeInMapStyle(c, circPath(c, x, apex - 2.2, 0.62), W_GOLD, false);
}

/** Couronne de créneaux posée sur le haut d'une tour. */
function drawTowerBattlements(c: CanvasRenderingContext2D, x: number, base: number, width: number, height: number) {
  const count = Math.max(2, Math.round(width / MERLON_SPACING)),
    step = (width + 1.3) / count,
    merlonWidth = step * 0.58,
    left = x - width / 2 - 0.65;
  fillShapeInMapStyle(
    c,
    () => {
      for (let k = 0; k < count; k++)
        c.rect(left + k * step + (step - merlonWidth) / 2, base - height - 2.45, merlonWidth, 2.3);
    },
    W_STONE,
  );
}

/** Dessine une tour posée par le milieu de sa base : toit pointu de la couleur donnée, ou créneaux sans toit. */
export function drawTower(
  c: CanvasRenderingContext2D,
  x: number,
  base: number,
  width: number,
  height: number,
  roof: string | null,
) {
  drawTowerBody(c, x, base, width, height);
  fillShapeInMapStyle(
    c,
    rectPath(c, x - width / 2 - 0.55, base - height - 0.15, width + 1.1, 1.35),
    lightenOrDarken(W_STONE, 0.08),
    false,
  );
  if (roof) drawPointedRoof(c, x, base, width, height, roof);
  else drawTowerBattlements(c, x, base, width, height);
}

/** Baie en plein cintre du clocher, sous la flèche. */
function drawBelfryOpening(c: CanvasRenderingContext2D, x: number, base: number, width: number, height: number) {
  const openingWidth = Math.min(width * 0.3, 1.7),
    openingHeight = Math.min(height * 0.24, 2.6),
    sill = base - height + openingHeight + 0.6,
    archCenter = sill - openingHeight + openingWidth / 2;
  const tracePath = () => {
    c.moveTo(x - openingWidth / 2, sill);
    c.lineTo(x - openingWidth / 2, archCenter);
    c.arc(x, archCenter, openingWidth / 2, Math.PI, 0);
    c.lineTo(x + openingWidth / 2, sill);
    c.closePath();
  };
  fillShapeInMapStyle(c, tracePath, '#4b4038', false);
}

/** Dessine un clocher : tour, baie, flèche (de la hauteur donnée) et croix dorée. */
export function drawBelfry(
  c: CanvasRenderingContext2D,
  x: number,
  base: number,
  width: number,
  height: number,
  roof: string,
  spireHeight?: number,
) {
  const half = width / 2,
    eave = base - height,
    apex = eave - (spireHeight ?? width * SPIRE_HEIGHT_SHARE);
  drawTowerBody(c, x, base, width, height);
  drawBelfryOpening(c, x, base, width, height);
  fillShapeInMapStyle(
    c,
    rectPath(c, x - half - 0.55, eave - 0.15, width + 1.1, 1.3),
    lightenOrDarken(W_STONE, 0.06),
    false,
  );
  fillShapeInMapStyle(c, polyPath(c, [x - half - 0.85, eave, x, apex, x + half + 0.85, eave]), roof);
  c.globalAlpha = 0.26;
  c.fillStyle = '#2a1f18';
  c.beginPath();
  c.moveTo(x, apex);
  c.lineTo(x + half + 0.85, eave);
  c.lineTo(x + half * 0.15, eave);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
  wline(c, lightenOrDarken(roof, 0.3), 0.45, 0.5, [[x, apex + 0.8, x - half * 0.5, eave - 0.3]]);
  wline(c, W_GOLD, 0.9, 1, [
    [x, apex, x, apex - 3.4],
    [x - 1.35, apex - 2.1, x + 1.35, apex - 2.1],
  ]);
}

/** Dessine une bannière à deux pointes au bout de son mât (le mât descend de 4 sous `y`). */
export function drawBanner(c: CanvasRenderingContext2D, x: number, y: number, color: string) {
  wline(c, '#4a3a30', 0.85, 1, [[x, y + 4, x, y - 5.2]]);
  fillShapeInMapStyle(
    c,
    polyPath(c, [
      x,
      y - 5.2,
      x + 3.3,
      y - 4.9,
      x + 7.3,
      y - 4.1,
      x + 5.9,
      y - 2.9,
      x + 7.5,
      y - 1.6,
      x + 3.2,
      y - 1.75,
      x,
      y - 1.3,
    ]),
    color,
  );
  wline(c, lightenOrDarken(color, -0.38), 0.35, 0.55, [[x + 0.5, y - 3.1, x + 6.1, y - 3.0]]);
}

/** Dessine une tour d'enceinte, avec une bannière au sommet si on lui en donne une. */
export function drawTownTower(
  c: CanvasRenderingContext2D,
  x: number,
  base: number,
  width: number,
  height: number,
  roof: string | null,
  banner: string | null,
) {
  drawTower(c, x, base, width, height, roof);
  if (!banner) return;
  const top = roof ? towerRoofApex(base, width, height) : base - height - 2.45;
  drawBanner(c, x, top - 0.4, banner);
}
