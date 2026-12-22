/**
 * water
 * L'eau des puits et des fontaines : surface ridée à l'ombre de sa margelle, filets qui tombent et éclaboussures.
 */
import { TAU } from '../../core/constants.js';
import { type Point, shiftTone } from '../city-houses/house-pen.js';
import type { SacredPen } from '../sacred-buildings/sacred-pen.js';
import { cssColor } from '../ships/ship-tones.js';
import { pointAround, roughRound } from '../trade-houses/hand-shapes.js';
import { strokeArc } from './shape-tools.js';

/** Largeur de l'ombre que la margelle fait sur l'eau. */
const RIM_SHADOW = 0.95;
/** Écart entre deux ronds de rides, en part du rayon. */
const RIPPLE_STEP = 0.17;
/** Petits reflets par unité de rayon. */
const GLINTS_PER_RADIUS = 1.3;
/** Eau du fond d'un puits, plus sombre que celle d'une fontaine. */
export const WELL_DEPTH = 0.32;

const GREY_FOAM = [238, 239, 239];

/** Couleur de l'écume ; en gris dans un style gris, où le blanc cassé ferait jaune. */
export const foamColor = ({ look, accents }: SacredPen, lightness: number): string =>
  look.isGrey ? cssColor(GREY_FOAM, 0.6 + 0.4 * lightness) : shiftTone(accents.water, lightness);

export interface WaterOptions {
  /** Assombrit l'eau. */
  depth?: number;
  hasRipples?: boolean;
}

/** Remplit un contour d'eau ; `radius` est la portée des rides autour de (x, y). */
export function drawWater(
  pen: SacredPen,
  outline: Point[],
  x: number,
  y: number,
  radius: number,
  { depth = 0, hasRipples = true }: WaterOptions = {},
) {
  const { water } = pen.accents,
    [lightX, lightY] = pen.light;
  pen.inside(outline, () => {
    pen.fill(outline, shiftTone(water, -0.3 - depth));
    pen.fill(
      outline.map(([px, py]): Point => [px - lightX * RIM_SHADOW, py - lightY * RIM_SHADOW]),
      shiftTone(water, -depth),
    );
    const litPart = roughRound(
      pen,
      x - lightX * radius * 0.3,
      y - lightY * radius * 0.3,
      radius * 0.55,
      radius * 0.45,
      16,
      0.1,
    );
    pen.fill(litPart, shiftTone(water, 0.14 - depth));
    if (hasRipples) drawRipples(pen, x, y, radius);
    drawGlints(pen, x, y, radius);
  });
  pen.outline(outline, pen.look.outlineWidth * 0.5);
}

/** Des arcs clairs et foncés, en ronds autour de l'endroit où l'eau tombe. */
function drawRipples(pen: SacredPen, x: number, y: number, radius: number) {
  for (let reach = radius * 0.34; reach < radius; reach += radius * RIPPLE_STEP) {
    const count = Math.round(3 + reach * 0.6);
    for (let i = 0; i < count; i++) {
      const color = pen.chance(0.62) ? foamColor(pen, 0.52) : shiftTone(pen.accents.water, -0.3);
      strokeArc(pen, x, y, reach, pen.random(0, TAU), pen.random(0.3, 0.75), pen.random(0.16, 0.3), color);
    }
  }
}

function drawGlints(pen: SacredPen, x: number, y: number, radius: number) {
  for (let i = 0; i < radius * GLINTS_PER_RADIUS; i++) {
    const start = pointAround(x, y, pen.random(0, TAU), radius * Math.sqrt(pen.random()) * 0.9),
      color = pen.chance(0.6) ? foamColor(pen, 0.6) : shiftTone(pen.accents.water, -0.25);
    pen.stroke(start, [start[0] + pen.random(0.5, 1.2), start[1]], 0.18, color, 0.15);
  }
}

/** L'éclaboussure d'un filet d'eau. */
export function drawSplash(pen: SacredPen, x: number, y: number, radius = 0.8) {
  for (let i = 0; i < 5; i++)
    strokeArc(pen, x, y, radius, (i / 5) * TAU + pen.random(0, 0.6), 0.7, 0.24, foamColor(pen, 0.78));
  pen.fill(roughRound(pen, x, y, radius * 0.45, radius * 0.4, 8, 0.2), foamColor(pen, 0.75));
}

/** Un filet d'eau qui jaillit de `from` et retombe en `to`. */
export function drawSpout(pen: SacredPen, from: Point, to: Point, width: number) {
  pen.stroke(from, to, width + 0.28, cssColor(pen.look.shade, 0.4), 0.1, 0.6);
  pen.stroke(from, to, width, foamColor(pen, 0.72), 0.04, 0.6);
  drawSplash(pen, ...to);
}
