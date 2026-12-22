/**
 * crate-fillings
 * Ce que l'on voit dans une caisse ou un tonneau ouvert : pommes, poissons rangés tête-bêche et bouteilles dans la paille.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import type { TradeHouseScene } from '../trade-house-scene.js';

export type CrateFilling = 'apples' | 'fish' | 'bottles';

/** Écart entre deux pommes, dans un rang et d'un rang à l'autre. */
const APPLE_STEP = 0.92;
const APPLE_ROW = 0.82;
/** Une pomme sur quatre est de l'autre couleur. */
const OTHER_APPLE_CHANCE = 0.25;
/** Écart entre deux poissons, et moitié de leur longueur en part de la caisse. */
const FISH_STEP = 0.74;
const FISH_REACH = 0.42;
/** Moitié droite d'un poisson, de la tête à la queue : largeur, puis place le long de lui. */
const FISH_SIDE: Point[] = [
  [0.33, -0.45],
  [0.27, 0.3],
  [0.07, 0.62],
  [0.34, 0.95],
];
const STRAWS = 40;
const BOTTLE_STEP = 1.12;
const BOTTLE: Point[] = [
  [-0.42, -1.15],
  [0.42, -1.15],
  [0.45, 0.3],
  [0.16, 0.75],
  [0.16, 1.4],
  [-0.16, 1.4],
  [-0.16, 0.75],
  [-0.45, 0.3],
];

/** Remplit un rectangle centré sur l'origine ; ce qui dépasse est à couper par l'appelant. */
export function drawCrateFilling(scene: TradeHouseScene, filling: CrateFilling, width: number, height: number) {
  if (filling === 'apples') drawApples(scene, width, height);
  else if (filling === 'fish') drawFishes(scene, width, height);
  else drawBottles(scene, width, height);
}

function drawApples({ pen, look }: TradeHouseScene, width: number, height: number) {
  const [mainColor, otherColor] = look.goods.apples;
  pen.fill(boxPoints(0, 0, width, height), pen.shade(0.5));
  for (let rowY = -height / 2 + 0.45, row = 0; rowY < height / 2; rowY += APPLE_ROW, row++)
    for (let columnX = -width / 2 + 0.4 + (row % 2) * 0.45; columnX < width / 2; columnX += APPLE_STEP) {
      const x = columnX + pen.random(-0.1, 0.1),
        y = rowY + pen.random(-0.1, 0.1);
      pen.disc(x, y, 0.53, pen.ink(0.9), 10);
      const color = pen.chance(OTHER_APPLE_CHANCE) ? otherColor : mainColor;
      pen.disc(x, y, 0.42, shiftTone(color, pen.random(-0.1, 0.12)), 10);
      pen.disc(x - 0.13, y - 0.14, 0.14, shiftTone(mainColor, 0.5), 6);
      pen.stroke([x, y], [x + 0.14, y - 0.2], 0.1, pen.ink(0.9), 0);
    }
}

function drawFishes({ pen, look }: TradeHouseScene, width: number, height: number) {
  pen.fill(boxPoints(0, 0, width, height), shiftTone(pen.look.stone, 0.35));
  for (let i = 0; i < Math.round(width / 0.72); i++)
    drawFish(
      pen,
      -width / 2 + 0.45 + i * FISH_STEP,
      pen.random(-0.25, 0.25),
      (i % 2 ? 1 : -1) * height * FISH_REACH,
      look.goods.fish,
    );
}

/** Un poisson debout ; `reach` va du milieu vers la queue, négatif s'il a la tête en bas. */
function drawFish(pen: SacredPen, x: number, y: number, reach: number, color: string) {
  const side = (sign: number) =>
      FISH_SIDE.map(([halfWidth, along]): Point => [x + sign * halfWidth, y + reach * along]),
    body: Point[] = [[x, y - reach], ...side(1), ...side(-1).reverse()];
  pen.fill(body, shiftTone(color, pen.random(-0.06, 0.22)));
  pen.outline(body, 0.17);
  pen.stroke([x, y - reach * 0.6], [x, y + reach * 0.5], 0.1, pen.ink(0.55), 0.03);
  pen.disc(x + 0.1, y - reach * 0.72, 0.09, pen.ink(), 5);
  pen.stroke([x - 0.28, y - reach * 0.5], [x + 0.28, y - reach * 0.5], 0.1, pen.ink(0.7), 0.2);
}

function drawBottles({ pen, look }: TradeHouseScene, width: number, height: number) {
  pen.fill(boxPoints(0, 0, width, height), shiftTone(look.straw, -0.12));
  for (let i = 0; i < STRAWS; i++) {
    const x = pen.random(-width / 2, width / 2),
      y = pen.random(-height / 2, height / 2),
      end: Point = [x + pen.random(-0.7, 0.7), y + pen.random(-0.6, 0.6)];
    pen.stroke([x, y], end, 0.13, i % 3 ? pen.ink(0.5) : shiftTone(look.straw, 0.4), 0.2);
  }
  const count = Math.floor(width / 1.15);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * BOTTLE_STEP,
      sense = i % 2 ? 1 : -1,
      bottle = BOTTLE.map(([dx, dy]): Point => [x + dx, dy * sense]);
    pen.castShadow(bottle, 0.3);
    pen.fill(bottle, look.goods.bottle);
    pen.stroke([x - 0.2, -0.8 * sense], [x - 0.2, 0.2 * sense], 0.16, shiftTone(look.goods.bottle, 0.55), 0);
    pen.outline(bottle, 0.2);
    pen.fill(boxPoints(x, 1.35 * sense, 0.38, 0.4), shiftTone(pen.look.wood, 0.35));
  }
}

/** Les grains d'un tonneau ouvert. */
export function drawGrain({ pen, look }: TradeHouseScene, x: number, y: number, radius: number) {
  pen.disc(x, y, radius, look.straw);
  pen.disc(x - radius * 0.15, y - radius * 0.15, radius * 0.55, shiftTone(look.straw, 0.3));
  for (let i = 0; i < 34; i++) {
    const angle = pen.random(0, TAU),
      distance = radius * pen.random(0, 0.95),
      grain: Point = [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance];
    pen.stroke(grain, [grain[0] + 0.2, grain[1] + 0.1], 0.13, pen.ink(0.55), 0);
  }
}
