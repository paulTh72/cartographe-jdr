/**
 * fallen-stones
 * Les pierres d'une muraille en ruine : la poussière de mortier, les pierres tombées, et les fondations restées en place.
 */
import { TAU } from '../../core/constants.js';
import { isInkStyle } from '../city-walls/wall-palette.js';
import { fadeColor } from '../plazas/plaza-colors.js';
import { handDrawnRound, polarPoint, polygonShape } from '../plazas/plaza-geometry.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { BreachScene } from './breach-scene.js';
import { drawWoodChunk } from './breach-timber.js';

/** Une pierre tombée : sa place dans le repère de la brèche, et sa grosseur de 0 (la plus petite) à 1. */
export interface StoneSpot {
  along: number;
  across: number;
  size: number;
}

/** Une tache de poussière : milieu, puis demi-largeur et demi-hauteur. */
type DustSpot = [along: number, across: number, radiusAlong: number, radiusAcross: number];

/** Une pierre a cinq ou six côtés, plus ou moins aplatis. */
const FEWEST_SIDES = 5;
const FLATTEST = 0.68;
const FLATNESS_SPREAD = 0.25;
/** Ombre portée d'une pierre : part de son rayon, et longueur au plus. */
const STONE_SHADOW_SHARE = 0.55;
const LONGEST_STONE_SHADOW = 1.8;
/** Contour d'une pierre côté ombre et côté lumière ; il s'affine sur les petites. */
const SHADED_OUTLINE = 0.62;
const LIT_OUTLINE = 0.4;
/** Deux pierres peuvent se toucher : elles gardent cette part de leurs rayons entre leurs milieux. */
const STONE_SPACING = 0.8;
/** Essais par pierre voulue, avant de se contenter de celles qui ont trouvé leur place. */
const ATTEMPTS_PER_STONE = 14;
/** La poussière est faite de couches de plus en plus petites, pour que ses bords se perdent. */
const DUST_LAYERS = 5;
const DUST_OPACITY = 0.14;
const DUST_OPACITY_ON_PARCHMENT = 0.12;
const DUST_GRAINS_PER_UNIT = 1.6;
/** Fondations : écart au milieu du mur, et longueur d'une pierre avec son joint. */
const FOOTING_OFFSET = 4.6;
const FOOTING_STEP = 4.1;

/** Contour d'une pierre irrégulière. */
function stoneOutline({ pen }: BreachScene, x: number, y: number, radius: number): Point[] {
  const sides = FEWEST_SIDES + Math.floor(pen.random() * 2),
    turn = pen.random() * TAU,
    flatness = FLATTEST + pen.random() * FLATNESS_SPREAD,
    cosine = Math.cos(turn),
    sine = Math.sin(turn);
  return Array.from({ length: sides }, (_, i) => {
    const [across, down] = polarPoint(
      turn + ((i + pen.jitter(0.35)) / sides) * TAU,
      radius * (0.86 + pen.random() * 0.24),
    );
    return [x + across * cosine - down * flatness * sine, y + across * sine + down * flatness * cosine];
  });
}

/** Une pierre, en ce point du dessin : ombre portée, aplat, ombre propre, arête claire et contour. En bois, une bûche. */
export function drawFallenStone(scene: BreachScene, [x, y]: Point, radius: number, color?: string) {
  if (scene.isWooden) {
    drawWoodChunk(scene, [x, y], radius);
    return;
  }
  const { palette, pen } = scene,
    outline = stoneOutline(scene, x, y, radius),
    shape = polygonShape(outline),
    colors = [palette.stone, palette.merlon, palette.walkway, palette.merlon];
  pen.castShadow(shape, Math.min(LONGEST_STONE_SHADOW, radius * STONE_SHADOW_SHARE));
  pen.fillShape(shape, color ?? colors[Math.floor(pen.random() * colors.length)]);
  pen.shade(shape, palette.stoneDark, 0.75);
  pen.inside(shape, () => {
    const litEdge: Point[] = [
      [x - radius * 0.75, y - radius * 0.1],
      [x - radius * 0.3, y - radius * 0.55],
      [x + radius * 0.35, y - radius * 0.6],
    ];
    pen.curve(litEdge, radius * 0.22, palette.highlight);
    if (radius > 2)
      pen.line([x - radius * 0.1, y - radius * 0.1], [x + radius * 0.45, y + radius * 0.5], 0.3, palette.joint);
  });
  outlineStone(scene, outline, [x, y], Math.min(1, 0.35 + radius * 0.24));
}

/** Contour d'une pierre, plus appuyé en bas à droite. */
function outlineStone({ palette, pen }: BreachScene, outline: Point[], [x, y]: Point, thickness: number) {
  outline.forEach((from, i) => {
    const to = outline[(i + 1) % outline.length],
      middle: Point = [(from[0] + to[0]) / 2 + 0.05, (from[1] + to[1]) / 2 + 0.05],
      isShaded = middle[0] - x + middle[1] - y > 0;
    pen.curve([from, middle, to], (isShaded ? SHADED_OUTLINE : LIT_OUTLINE) * thickness, palette.outline, 0.5);
  });
}

/** Terre et poussière de mortier au pied de l'éboulis. */
export function spreadDust(scene: BreachScene, spots: DustSpot[]) {
  const { palette, pen } = scene,
    opacity = isInkStyle() ? DUST_OPACITY_ON_PARCHMENT : DUST_OPACITY;
  for (const [along, across, radiusAlong, radiusAcross] of spots) {
    for (let layer = 0; layer < DUST_LAYERS; layer++) {
      const scale = 1.12 - layer * 0.15,
        edge = handDrawnRound(0, 0, scale, pen.random, 0.2, 13);
      pen.fillSmooth(
        edge.map(([x, y]) => scene.at(along + x * radiusAlong, across + y * radiusAcross)),
        fadeColor(palette.walkway, opacity),
      );
    }
    for (let grain = 0; grain < radiusAlong * DUST_GRAINS_PER_UNIT; grain++) {
      const [x, y] = polarPoint(pen.random() * TAU, Math.sqrt(pen.random())),
        place = scene.at(along + x * radiusAlong, across + y * radiusAcross);
      pen.fillDisc(...place, 0.22 + pen.random() * 0.3, pen.random() < 0.5 ? palette.stoneDark : palette.joint);
    }
  }
}

/** Éboulis de `count` pierres au plus, là où `pickSpot` les fait tomber, sans qu'elles se couvrent. */
export function scatterStones(
  scene: BreachScene,
  count: number,
  [smallest, largest]: number[],
  pickSpot: () => StoneSpot,
) {
  const { pen } = scene,
    stones: { x: number; y: number; radius: number }[] = [];
  for (let attempt = 0; attempt < count * ATTEMPTS_PER_STONE && stones.length < count; attempt++) {
    const { along, across, size } = pickSpot(),
      radius = smallest + (largest - smallest) * size * (0.35 + pen.random() * 0.65),
      [x, y] = scene.at(along, across);
    if (stones.some((stone) => Math.hypot(stone.x - x, stone.y - y) < (stone.radius + radius) * STONE_SPACING))
      continue;
    stones.push({ x, y, radius });
  }
  stones.sort((first, second) => first.y - second.y);
  for (const { x, y, radius } of stones) drawFallenStone(scene, [x, y], radius);
}

/** Fondations restées dans l'herbe d'un bout à l'autre : deux rangs de pierres plates, dont il reste la part `kept`. */
export function layFooting(scene: BreachScene, from: number, to: number, kept: number) {
  const { palette, pen } = scene;
  for (const row of [-FOOTING_OFFSET, FOOTING_OFFSET])
    for (let along = from; along < to; along += FOOTING_STEP) {
      if (pen.random() >= kept) continue;
      const half = (3 + pen.random() * 1.1) / 2,
        across = row + pen.jitter(0.9),
        slab = scene.points([
          [along - half, across - 1.3 + pen.jitter(0.5)],
          [along + half, across - 1.4],
          [along + half + pen.jitter(0.6), across + 1.4],
          [along - half, across + 1.3],
        ]);
      const shape = polygonShape(slab);
      pen.castShadow(shape, 0.8);
      pen.fillShape(shape, palette.merlon);
      pen.shade(shape, palette.stoneDark, 0.6);
      pen.outline(slab, 0.42);
    }
}
