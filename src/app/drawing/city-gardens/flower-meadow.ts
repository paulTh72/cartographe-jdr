/**
 * flower-meadow
 * Le pré fleuri : ni haie ni parcelle, des nappes de fleurs sauvages qui se perdent dans l'herbe.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { fadeColor, vividOrPlain } from '../plazas/plaza-colors.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { drawGrassTuft } from '../wall-breaches/breach-plants.js';
import { drawFlower, drawGrassBlades, flowerColors } from './garden-plants.js';
import { clearanceIn, frameOf, shrinkToward } from './garden-shape.js';

/** Fond plus vert, en couches de plus en plus petites : le bord se fond dans l'herbe. */
const GROUND_LAYERS = [1, 0.92, 0.84, 0.76, 0.68];
const GROUND_OPACITY = 0.15;
/** Distance entre deux fleurs, et fleurs essayées par unité carrée. */
const FLOWER_SPACING = 2.7;
const TRIES_PER_AREA = 0.45;
/** Les fleurs sont de plus en plus rares à moins de cette distance du bord. */
const FADING_EDGE = 11;
/** Taille des nappes d'une même couleur, et part des fleurs qui gardent la couleur de leur nappe. */
const PATCH_WIDTH = 11;
const PATCH_HEIGHT = 9;
const PATCH_LOYALTY = 0.85;
const PATCH_SEED = 5;
/** Une fleur sur tant laisse sa place à une touffe d'herbe ; une sur tant pousse avec des brins. */
const TUFT_EVERY = 9;
const BLADES_EVERY = 3;

/** Places des fleurs, jamais trop serrées, plus rares au bord, du fond vers l'avant. */
function flowerPlaces(pen: PlazaPen, outline: Point[]): Point[] {
  const { left, right, top, bottom } = frameOf(outline),
    tries = (right - left) * (bottom - top) * TRIES_PER_AREA,
    places: Point[] = [];
  for (let i = 0; i < tries; i++) {
    const place: Point = [left + pen.random() * (right - left), top + pen.random() * (bottom - top)],
      isKept = clearanceIn(outline, place) > pen.random() * FADING_EDGE,
      isCrowded = places.some(([x, y]) => Math.hypot(x - place[0], y - place[1]) < FLOWER_SPACING);
    if (isKept && !isCrowded) places.push(place);
  }
  return places.sort((first, second) => first[1] - second[1]);
}

/** Couleur de la nappe où se trouve ce point. */
function patchColor(colors: string[], [x, y]: Point): string {
  const patch = randomAt(Math.floor((x + y * 0.5) / PATCH_WIDTH), Math.floor(y / PATCH_HEIGHT), PATCH_SEED);
  return colors[Math.floor(patch * colors.length)];
}

/** Dessine un pré fleuri dans ce contour, qui n'est pas tracé. */
export function drawFlowerMeadow(pen: PlazaPen, outline: Point[]) {
  const { left, right, top, bottom } = frameOf(outline),
    middle: Point = [(left + right) / 2, (top + bottom) / 2],
    colors = flowerColors(pen),
    [, , white] = colors,
    ground = fadeColor(vividOrPlain(pen.tones, '#8fb45c', pen.tones.meadow[2]), GROUND_OPACITY);
  for (const share of GROUND_LAYERS) pen.fillPolygon(shrinkToward(outline, middle, share), ground);
  flowerPlaces(pen, outline).forEach((place, i) => {
    if (i % TUFT_EVERY === 0) {
      drawGrassTuft(pen, place, 0.75);
      return;
    }
    if (i % BLADES_EVERY === 0) drawGrassBlades(pen, place);
    const color = pen.random() < PATCH_LOYALTY ? patchColor(colors, place) : white;
    drawFlower(pen, place, 1.1 + pen.random() * 0.4, color);
  });
}
