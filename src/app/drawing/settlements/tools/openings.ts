/**
 * openings
 * Ouvertures des murs : fenêtres, portes de bois et grands portails à herse.
 */
import { type Point, type PointList, readPoints } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from './settlement-colors.js';
import type { SettlementPen } from './settlement-pen.js';

/** Fenêtre éclairée ou non, droite ou en arc. */
export interface WindowLook {
  lit?: boolean;
  arched?: boolean;
}

/** Lumière d'une fenêtre éclairée, et barreaux d'une herse. */
const LAMP_LIGHT = '#ffd773';
const PORTCULLIS_COLOR = '#a08a6c';
const PORTAL_SHADOW = '#2c2523';
/** À partir de cette largeur, une fenêtre a un montant au milieu. */
const MULLION_WIDTH = 2;
/** Contours d'arc : x en part de la largeur, y en part de la hauteur. */
const ARCHED_WINDOW = '-0.5,0 -0.5,-0.6 -0.3,-0.92 0,-1.08 0.3,-0.92 0.5,-0.6 0.5,0';
const ARCHED_DOOR = '-0.5,0 -0.5,-0.6 -0.3,-0.92 0,-1.04 0.3,-0.92 0.5,-0.6 0.5,0';
const ARCHED_PORTAL = '-0.5,0 -0.5,-0.55 -0.33,-0.87 0,-1 0.33,-0.87 0.5,-0.55 0.5,0';
const SQUARE_WINDOW = '-0.5,0 -0.5,-1 0.5,-1 0.5,0';

/** Contour écrit en parts, mis à la taille d'une ouverture dont le bas est centré en (x, y). */
function openingOutline(shape: PointList, x: number, y: number, width: number, height: number): Point[] {
  return readPoints(shape).map(([u, v]): Point => [x + u * width, y + v * height]);
}

/** Fenêtre et son appui ; (x, y) est le milieu du bas. */
export function drawWindow(pen: SettlementPen, x: number, y: number, width = 2, height = 3, look: WindowLook = {}) {
  const outline = openingOutline(look.arched ? ARCHED_WINDOW : SQUARE_WINDOW, x, y, width, height);
  pen.fill(outline, pen.color(look.lit ? LAMP_LIGHT : SETTLEMENT_COLORS.opening));
  pen.outline(outline, 0.45);
  if (width >= MULLION_WIDTH) pen.segment([x, y], [x, y - height], 0.35, 0.8);
  pen.segment([x - width * 0.75, y + 0.35], [x + width * 0.75, y + 0.35], 0.6, 0.9);
}

/** Porte de bois en arc ; (x, y) est le milieu du seuil. */
export function drawDoor(pen: SettlementPen, x: number, y: number, width: number, height: number) {
  const outline = openingOutline(ARCHED_DOOR, x, y, width, height);
  pen.fill(outline, pen.color(SETTLEMENT_COLORS.darkWood));
  for (const share of [-0.16, 0.18])
    pen.segment([x + width * share, y], [x + width * share, y - height * 0.85], 0.35, 0.8);
  pen.outline(outline, 0.75);
}

/** Grand portail sombre, fermé d'une herse. */
export function drawPortal(pen: SettlementPen, x: number, y: number, width: number, height: number) {
  const outline = openingOutline(ARCHED_PORTAL, x, y, width, height),
    left = x - width / 2,
    right = x + width / 2,
    color = pen.color(PORTCULLIS_COLOR);
  const bar = (from: Point, to: Point) => pen.taperedLine([from, to], 0.55, color, 1, 1);
  pen.fill(outline, pen.color(PORTAL_SHADOW));
  pen.clipTo(outline, () => {
    for (let i = 1; i < 5; i++) bar([left + (width * i) / 5, y], [left + (width * i) / 5, y - height]);
    for (const share of [0.35, 0.65]) bar([left, y - height * share], [right, y - height * share]);
  });
  pen.outline(outline, 1.2);
}
