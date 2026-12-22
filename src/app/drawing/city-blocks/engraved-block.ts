/**
 * engraved-block
 * Îlot « gravé » : une masse d'un seul ton, hachurée à la plume comme sur un vieux plan, avec parfois une cour.
 */
import { insetPolygon, orientedBoxOf, polygonArea } from '../../core/utils/polygon.util.js';
import type { Point } from '../ships/ship-surfaces.js';
import type { BlockPen } from './block-pen.js';

/** Tons de la masse : terre cuite pâle en couleur, papier bis au trait. */
const MASS_COLORS = ['#c98a76', '#c2806a', '#cf967c', '#bd8672'];
const DRAWN_MASS = '#d6b684';
const YARD_COLOR = '#e6d6b0';
/** Direction des hachures (radians) et son écart d'un îlot à l'autre. */
const HATCH_ANGLE = -Math.PI * 0.3;
const HATCH_ANGLE_SPREAD = 0.12;
/** Écart entre deux hachures, et part de celles qui manquent. */
const HATCH_SPACING = [0.42, 0.72];
const MISSING_HATCH_SHARE = 0.07;
/** Part des hachures qui s'arrêtent avant le bord de l'îlot. */
const SHORT_HATCH_SHARE = 0.22;
/** Un îlot plus large que cela a une cour une fois sur deux environ ; elle s'arrête à cette part des bords. */
const YARD_MIN_WIDTH = 5;
const YARD_CHANCE = 0.45;
const YARD_MARGIN_SHARE = 0.33;
const YARD_MIN_AREA = 1.6;

/** Dessine un îlot gravé. */
export function drawEngravedBlock(pen: BlockPen, outline: Point[]) {
  const { center, length, width } = orientedBoxOf(outline);
  pen.fillBlock(outline, pen.isLineDrawing ? DRAWN_MASS : pen.pick(MASS_COLORS));
  pen.clipTo(outline, () => {
    shadeMass(pen, center, length);
    hatchMass(pen, center, length);
  });
  if (width > YARD_MIN_WIDTH && pen.random() < YARD_CHANCE)
    drawYard(pen, insetPolygon(outline, width * YARD_MARGIN_SHARE) as Point[]);
  pen.outline(outline, 0.55);
}

/** Lumière en haut à gauche, ombre douce en bas à droite. */
function shadeMass(pen: BlockPen, [centerX, centerY]: number[], length: number) {
  const half = length / 2,
    shading = pen.context.createLinearGradient(centerX - half, centerY - half, centerX + half, centerY + half);
  shading.addColorStop(0, pen.light(0.22));
  shading.addColorStop(0.5, pen.shadeColor(0));
  shading.addColorStop(1, pen.shadeColor(0.8));
  pen.context.fillStyle = shading;
  pen.context.fillRect(centerX - length, centerY - length, 2 * length, 2 * length);
}

/** Hachures à la plume : écarts, longueurs et trous irréguliers. */
function hatchMass(pen: BlockPen, [centerX, centerY]: number[], reach: number) {
  const angle = HATCH_ANGLE + pen.random(-HATCH_ANGLE_SPREAD, HATCH_ANGLE_SPREAD),
    directionX = Math.cos(angle),
    directionY = Math.sin(angle);
  for (let across = -reach; across < reach; across += pen.random(HATCH_SPACING[0], HATCH_SPACING[1])) {
    if (pen.random() < MISSING_HATCH_SHARE) continue;
    const at = (along: number, bow = 0): Point => [
      centerX - directionY * across + directionX * along + bow,
      centerY + directionX * across + directionY * along,
    ];
    const start = -reach * (pen.random() < SHORT_HATCH_SHARE ? 0.2 : 1),
      end = reach * (pen.random() < SHORT_HATCH_SHARE ? 0.25 : 1),
      bow = pen.random(-0.12, 0.12);
    pen.line(
      [at(start), at((start + end) / 2, bow), at(end)],
      pen.random(0.17, 0.3),
      pen.isLineDrawing ? 0.75 : 0.5,
      3,
    );
  }
}

/** Petite cour laissée claire au milieu de la masse. */
function drawYard(pen: BlockPen, yard: Point[]) {
  if (yard.length < 3 || polygonArea(yard) < YARD_MIN_AREA) return;
  pen.fill(yard, pen.color(YARD_COLOR));
  pen.outline(yard, 0.32);
}
