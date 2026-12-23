/**
 * reef-bed
 * Le fond sous les coraux : roche bosselée aux bords fondus, et les poissons qui nagent autour.
 */
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { boundsOf } from '../ships/ship-pen.js';
import { type Point, readPoints } from '../ships/ship-surfaces.js';
import { closedCurve, disc, ring, shifted } from './reef-shapes.js';
import type { ReefTones } from './reef-tones.js';
import { fillSoft } from './reef-water.js';

const FISH_COLOR = '#efd27a';
/** Contour de la roche : un trait tous les tant de points, long de tant de points, et part des traits dessinés. */
const EDGE_STROKE_STEP = 9;
const EDGE_STROKE_LENGTH = 7;
const EDGE_STROKE_SHARE = 0.75;

/** Roche du récif sous l'eau, avec `bumps` bosses. */
export function drawReefBed(pen: SettlementPen, tones: ReefTones, outline: Point[], bumps: number) {
  const { left, right, top, bottom } = boundsOf(outline);
  fillSoft(pen, shifted(outline, 0.8, 1.6), pen.shadeColor(2.2), 1.4, 0.8);
  fillSoft(pen, outline, pen.color(tones.bed), 0.9, 0.95);
  pen.clipTo(outline, () => {
    for (let i = 0; i < bumps; i++) {
      const center: Point = [pen.random(left, right), pen.random(top, bottom)],
        radius = pen.random(1, 2.6),
        bump = disc(pen, { center, radius, bumps: 7, hollow: 0.95, bump: 1.05, flatness: 0.7 });
      pen.fill(bump, i % 3 ? pen.shadeColor(0.45) : pen.light(0.2));
      pen.line(bump.slice(2, 16), 0.42, 0.6, 1);
    }
  });
  for (let i = 0; i < outline.length - EDGE_STROKE_LENGTH + 1; i += EDGE_STROKE_STEP)
    if (pen.random() < EDGE_STROKE_SHARE) pen.line(outline.slice(i, i + EDGE_STROKE_LENGTH), 0.6, 0.6, 1);
}

/** Poissons ; chacun est écrit [x, y, taille, sens (1 : vers la droite, -1 : vers la gauche)]. */
export function drawFish(pen: SettlementPen, shoal: number[][]) {
  for (const [x, y, size, direction] of shoal) {
    const at = (points: string) =>
        readPoints(points).map(([dx, dy]): Point => [x + dx * size * direction, y + (dy + dx * 0.12) * size]),
      body = closedCurve(at('1,0 0.4,-0.4 -0.35,-0.24 -1,-0.5 -0.8,0 -1,0.46 -0.35,0.22 0.4,0.36'), 4);
    pen.fill(shifted(body, 0.6, 1.3), pen.shadeColor(1));
    pen.fill(body, pen.color(FISH_COLOR));
    pen.line(ring(body), 0.5, 0.95, 1);
    pen.line(at('0.35,-0.3 0.25,0 0.35,0.28'), 0.35, 0.7, 3);
  }
}
