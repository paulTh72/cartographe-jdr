/**
 * quay-fittings
 * Ce qui équipe un quai : bittes d'amarrage de fer ou de pierre, poteaux et cordages, escalier taillé dans le bord,
 * échelle.
 */
import { fadeColor, shadeColor } from '../plazas/plaza-colors.js';
import { discShape, polarPoint } from '../plazas/plaza-geometry.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { QuayStrip } from './quay-strip.js';
import { quayMaterial } from './quay-tones.js';

/** Écart entre deux bittes d'amarrage le long d'un quai, et le long d'une jetée. */
const QUAY_MOORING_SPACING = 28;
const PIER_MOORING_SPACING = 34;
/** Place laissée au début du quai pour l'escalier, l'échelle ou la brèche, et à la fin. */
const FIRST_MOORING = 30;
const LAST_MOORING_MARGIN = 14;
/** Distance de la première bitte d'une jetée à son bout, et à son pied au moins. */
const PIER_END_DISTANCE = 3;
const PIER_FOOT_DISTANCE = 12;
/** Départ de l'escalier et de l'échelle : tout au bout du quai, là où ne débouche aucune jetée. */
const ACCESS_START = 6;
const STEP_COUNT = 6;
const STEP_LENGTH = 1.9;
const STAIRS_WIDTH = 4.2;
const LADDER_RUNGS = 4;
const LADDER_WIDTH = 2.6;
const ROPE_COLOR = '#cdb27c';
const ROPE_RADIUS = 2.15;
const ROPE_TURNS = 9;

/** Où poser les bittes le long de la bande : régulièrement sur un quai, à partir du bout sur une jetée. */
export function mooringSpots(strip: QuayStrip): number[] {
  const spots: number[] = [];
  if (strip.isPier)
    for (let along = strip.length - PIER_END_DISTANCE; along > PIER_FOOT_DISTANCE; along -= PIER_MOORING_SPACING)
      spots.push(along);
  else
    for (let along = FIRST_MOORING; along < strip.length - LAST_MOORING_MARGIN; along += QUAY_MOORING_SPACING)
      spots.push(along);
  return spots;
}

/** Bitte d'amarrage en fer. */
export function drawIronBollard({ pen }: QuayStrip, [x, y]: Point) {
  const color = { ink: '#6b4d30', mono: '#55554f', wash: '#4a4d50', atlas: '#4a4d50' }[pen.tones.mode],
    [light, middle, dark] = quayMaterial(color);
  pen.drum(x, y, 1.45, [light, middle, dark], 0.35, 1.3);
  pen.drum(x - 0.15, y - 0.15, 0.85, [light, shadeColor(color, 0.18), color], 0.22);
}

/** Bitte d'amarrage en pierre. */
export function drawStoneBollard(strip: QuayStrip, [x, y]: Point, color: string) {
  const { pen } = strip,
    stone = strip.tone(color);
  pen.drum(x, y, 1.6, quayMaterial(stone), 0.38, 1.3);
  pen.ring(x, y, 1, 0.2, pen.tones.hatch);
  pen.line([x - 0.7, y - 0.5], [x, y - 0.9], 0.3, fadeColor(shadeColor(stone, 0.4), 0.8));
}

/** Poteau de bois, avec ou sans cordage enroulé à son pied. */
export function drawMooringPost(strip: QuayStrip, [x, y]: Point, color: string, hasRope: boolean) {
  const { pen } = strip;
  if (hasRope) drawRopeAround(strip, [x, y]);
  pen.drum(x, y, 1.25, quayMaterial(strip.tone(color)), 0.36, 1.3);
  pen.ring(x, y, 0.6, 0.18, pen.tones.hatch);
}

/** Cordage enroulé autour d'un poteau, son bout libre posé à côté. */
function drawRopeAround(strip: QuayStrip, [x, y]: Point) {
  const { pen } = strip,
    rope = strip.tone(ROPE_COLOR),
    looseEnd: Point[] = [
      [x + 1.6, y + 1.3],
      [x + 2.9, y + 1.2],
      [x + 3.3, y + 2.3],
      [x + 4.3, y + 2.4],
    ];
  pen.castShadow(discShape(x, y, ROPE_RADIUS), 0.8);
  pen.fillDisc(x, y, ROPE_RADIUS, rope);
  pen.ring(x, y, ROPE_RADIUS, 0.26);
  pen.ring(x, y, 1.7, 0.18, pen.tones.hatch);
  for (let i = 0; i < ROPE_TURNS; i++) {
    const angle = i * 0.7;
    pen.line(polarPoint(angle, 1.3, x, y), polarPoint(angle + 0.25, 2.1, x, y), 0.18, pen.tones.hatch);
  }
  pen.curve(looseEnd, 0.75, pen.tones.ink, 0.6);
  pen.curve(looseEnd, 0.42, rope, 0.7);
}

/** Cordage lové, posé à plat sur le quai. */
export function drawRopeCoil(strip: QuayStrip, [x, y]: Point) {
  const { pen } = strip,
    rope = strip.tone(ROPE_COLOR);
  pen.castShadow(discShape(x, y, 2), 0.8);
  pen.fillDisc(x, y, 2, shadeColor(rope, -0.18));
  for (const radius of [1.75, 1.25, 0.75]) {
    pen.ring(x, y, radius, 0.42, rope);
    pen.ring(x, y, radius + 0.24, 0.16);
  }
}

/** Escalier taillé dans le bord d'un quai de pierre, qui descend jusqu'à l'eau. */
export function drawStairs(strip: QuayStrip, color: string) {
  const stone = strip.tone(color),
    top = strip.width - STAIRS_WIDTH,
    bottom = strip.width + 0.4,
    end = ACCESS_START + STEP_COUNT * STEP_LENGTH;
  if (strip.isPier || strip.length < end + LAST_MOORING_MARGIN) return;
  strip.fillArea([ACCESS_START - 0.5, top - 0.5, end + 2.4, bottom], shadeColor(stone, -0.3));
  for (let step = 0; step < STEP_COUNT; step++) {
    const start = ACCESS_START + step * STEP_LENGTH;
    // chaque marche est un peu plus sombre que la précédente : on descend
    strip.piece(
      strip.outlineOf([start, top, start + STEP_LENGTH, bottom], 0.08),
      shadeColor(stone, 0.06 - step * 0.055),
      { outline: 0.32, variation: 0.03, shade: 0.2, highlight: 0.9 },
    );
  }
  strip.fillArea([end, top, end + 2, bottom], strip.waterColor);
  strip.line([ACCESS_START - 0.5, top - 0.4, end + 2.2, top - 0.4], 0.6);
  strip.line([end + 2.2, top - 0.4, end + 2.2, bottom], 0.5);
}

/** Échelle de bois accrochée au bord du quai, qui descend dans l'eau. */
export function drawLadder(strip: QuayStrip, color: string) {
  if (strip.isPier) return;
  const wood = shadeColor(strip.tone(color), -0.4),
    top = strip.width - 0.5;
  for (const side of [0, LADDER_WIDTH])
    strip.line([ACCESS_START + side, top - 1.1, ACCESS_START + side, top + 4.1], 0.75, wood);
  for (let rung = 0; rung < LADDER_RUNGS; rung++) {
    const across = top + rung * 1.05;
    strip.line([ACCESS_START - 0.2, across, ACCESS_START + LADDER_WIDTH + 0.2, across], 0.5);
  }
}
