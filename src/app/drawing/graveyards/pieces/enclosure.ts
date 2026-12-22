/**
 * enclosure
 * Ce qui ferme un cimetière : muret de pierre, grille de fer forgé ou pieux de bois, piliers de l'entrée, vantaux
 * ouverts et lanterne.
 */
import { cssColor, rgbOf } from '../../ships/ship-tones.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { movedPoints, pointAround, pointBetween, roughRound, strokeBar } from '../../trade-houses/hand-shapes.js';
import { drawRope } from '../../trade-houses/pieces/goods-wrapping.js';
import { IRON } from '../../trade-houses/trade-house-looks.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';
import { segmentFrame } from './grave-shapes.js';

/** Longueurs d'ombre. */
const WALL_RISE = 1.25;
const FENCE_RISE = 1.1;
const RAILING_RISE = 1;
const PILLAR_RISE = 2;

const WALL_WIDTH = 1.35;
/** Part des pierres du muret qui sont moussues. */
const WALL_MOSS_SHARE = 0.14;
/** Écart voulu entre deux pieux. */
const POST_SPACING = 2.3;
const RAILING_WIDTH = 1.05;
const SPEAR_SPACING = 0.85;

interface WallOptions {
  mossShare?: number;
  /** Ce que le muret dépasse en tout de ses deux bouts, pour couvrir le coin. */
  overlap?: number;
}

/** Ajoute un muret, ou une clôture de pieux dans un style rustique. */
export function addGraveyardWall(
  scene: TradeHouseScene,
  from: Point,
  to: Point,
  { mossShare = WALL_MOSS_SHARE, overlap = WALL_WIDTH }: WallOptions = {},
) {
  if (scene.look.graveyard.isRustic) return addPostFence(scene, from, to);
  const { pen } = scene,
    { middle, length, angle } = segmentFrame(from, to),
    fullLength = length + overlap,
    outline = boxPoints(0, 0, fullLength, WALL_WIDTH);
  const draw = () =>
    pen.placed(...middle, angle, () => {
      pen.inside(outline, () => drawCopingStones(pen, fullLength, mossShare));
      pen.shadeAcross(outline, 0, 0, fullLength, WALL_WIDTH, 0.8);
      pen.outline(outline, pen.look.outlineWidth * 0.7);
    });
  scene.add({ outlines: [movedPoints(outline, ...middle, angle)], rise: WALL_RISE, draw });
}

/** Les pierres du dessus du muret, posées une par une. */
function drawCopingStones(pen: SacredPen, length: number, mossShare: number) {
  const { stone, leaf, isGrey } = pen.look,
    half = WALL_WIDTH / 2;
  for (let left = -length / 2; left < length / 2;) {
    const right = left + pen.random(1.05, 1.9),
      middle = (left + right) / 2;
    pen.fill(boxPoints(middle, 0, right - left, WALL_WIDTH), shiftTone(stone, pen.random(-0.13, 0.2)));
    pen.detail([right, -half], [right + pen.random(-0.1, 0.1), half], 1.25, 0.85);
    if (pen.chance(0.45)) pen.detail([left, pen.random(-0.15, 0.15)], [right, pen.random(-0.15, 0.15)], 0.8, 0.55);
    if (pen.chance(0.4)) {
      const shineY = -WALL_WIDTH * 0.3;
      pen.stroke([left + 0.2, shineY], [right - 0.3, shineY], 0.16, shiftTone(stone, 0.6));
    }
    if (!isGrey && pen.chance(mossShare))
      pen.fill(roughRound(pen, middle, WALL_WIDTH * 0.2, 0.65, 0.38, 9, 0.2), shiftTone(leaf, -0.02));
    left = right;
  }
}

/** Ajoute une clôture de pieux et de perches. */
export function addPostFence(scene: TradeHouseScene, from: Point, to: Point) {
  const { pen } = scene,
    { middle, length, angle } = segmentFrame(from, to),
    count = Math.max(2, Math.round(length / POST_SPACING));
  const draw = () => {
    strokeBar(pen, from, to, 0.55, shiftTone(pen.look.wood, 0.1));
    pen.detail(pointBetween(from, to, 0.1), pointBetween(from, to, 0.6), 0.8, 0.6);
    for (let i = 0; i <= count; i++) {
      const hasRope = scene.look.graveyard.isRustic && i < count && i % 2 === 0;
      drawPost(pen, pointBetween(from, to, i / count), i % 2 ? 0.58 : 0.68, hasRope);
    }
  };
  scene.add({ outlines: [movedPoints(boxPoints(0, 0, length, 0.55), ...middle, angle)], rise: FENCE_RISE, draw });
}

function drawPost(pen: SacredPen, [x, y]: Point, radius: number, hasRope: boolean) {
  const { wood, outlineWidth } = pen.look,
    rim = roundPoints(x, y, radius, 22);
  pen.castShadow(rim, 0.6);
  pen.fill(rim, shiftTone(wood, -0.05));
  pen.disc(x - 0.05, y - 0.05, 0.4, shiftTone(wood, 0.38), 10);
  pen.disc(x, y, 0.12, pen.ink(0.7), 6);
  pen.outline(rim, outlineWidth * 0.42);
  if (hasRope) drawRope(pen, [x - 0.3, y - 0.3], [x + 0.35, y + 0.3], 0.2);
}

/** Ajoute une grille de fer forgé sur son soubassement, ou des pieux dans un style rustique. */
export function addRailing(scene: TradeHouseScene, from: Point, to: Point) {
  if (scene.look.graveyard.isRustic) return addPostFence(scene, from, to);
  const { pen } = scene,
    { middle, length, angle } = segmentFrame(from, to),
    outline = boxPoints(0, 0, length, RAILING_WIDTH),
    half = length / 2;
  const draw = () =>
    pen.placed(...middle, angle, () => {
      pen.fill(outline, shiftTone(pen.look.stone, -0.04));
      for (let x = -half + 1.4; x < half; x += 1.7) pen.detail([x, -0.5], [x, 0.5], 1, 0.7);
      pen.outline(outline, pen.look.outlineWidth * 0.5);
      pen.stroke([-half, 0], [half, 0], 0.36, pen.ink(), 0, 1);
      for (let x = -half + 0.7; x < half; x += SPEAR_SPACING) {
        drawSpear(pen, x, 0, 0.26, 0.46);
        pen.disc(x - 0.06, -0.1, 0.09, shiftTone(IRON, 0.6), 5);
      }
    });
  scene.add({ outlines: [movedPoints(outline, ...middle, angle)], rise: RAILING_RISE, draw });
}

/** Un fer de lance vu du dessus : un losange noir. */
function drawSpear(pen: SacredPen, x: number, y: number, halfWidth: number, halfHeight: number) {
  const spear: Point[] = [
    [x, y - halfHeight],
    [x + halfWidth, y],
    [x, y + halfHeight],
    [x - halfWidth, y],
  ];
  pen.fill(spear, pen.ink());
}

/** Ajoute un pilier carré surmonté d'une boule. */
export function addPillar(scene: TradeHouseScene, x: number, y: number, width = 2) {
  const { pen } = scene,
    { wood, stone, outlineWidth } = pen.look,
    color = scene.look.graveyard.isRustic ? wood : stone,
    base = boxPoints(x, y, width, width),
    top = boxPoints(x, y, width - 0.6, width - 0.6);
  const draw = () => {
    const [lightX, lightY] = pen.light;
    pen.fill(base, shiftTone(color, -0.05));
    pen.fill(top, shiftTone(color, 0.22));
    pen.shadeAcross(base, x, y, width, width);
    pen.outline(top, 0.2);
    pen.outline(base, outlineWidth * 0.7);
    pen.disc(x - lightX * 0.3, y - lightY * 0.3, width * 0.28, pen.shade(0.3));
    pen.disc(x, y, width * 0.27, pen.ink());
    pen.disc(x, y, width * 0.2, shiftTone(color, 0.35));
    pen.disc(x + lightX * 0.12, y + lightY * 0.12, width * 0.08, shiftTone(color, 0.75), 7);
  };
  scene.add({ outlines: [base], rise: PILLAR_RISE, draw });
}

/** Ajoute un vantail de grille ouvert, de son gond (x, y) vers `angle`. */
export function addOpenGate(scene: TradeHouseScene, x: number, y: number, angle: number, length: number) {
  const { pen } = scene;
  scene.addDetail(() => {
    const [endX, endY] = pointAround(x, y, angle, length),
      [shadowX, shadowY] = [-pen.light[0] * 0.6, -pen.light[1] * 0.6],
      color = scene.look.graveyard.isRustic ? shiftTone(pen.look.wood, 0.2) : pen.ink();
    pen.stroke([x + shadowX, y + shadowY], [endX + shadowX, endY + shadowY], 0.5, pen.shade(0.28), 0, 0.9);
    strokeBar(pen, [x, y], [endX, endY], 0.26, color, 0.3);
    for (let reach = 0.5; reach <= length; reach += 0.6) drawSpear(pen, ...pointAround(x, y, angle, reach), 0.24, 0.4);
  });
}

/** Halo de la lanterne : rayon, et couleur (presque blanche dans un style gris). */
const LANTERN_GLOW = 2.6;
const GLOW_COLOR = '#ffc460';
const GREY_GLOW_COLOR = '#fffff8';

/** Ajoute une lanterne allumée et son halo. */
export function addLantern(scene: TradeHouseScene, x: number, y: number) {
  const { pen } = scene,
    { flames } = pen.accents,
    glowTone = rgbOf(pen.look.isGrey ? GREY_GLOW_COLOR : GLOW_COLOR);
  scene.addDetail(() => {
    const { context } = pen,
      glow = context.createRadialGradient(x, y, 0, x, y, LANTERN_GLOW),
      frame = boxPoints(x, y, 1.15, 1.15);
    glow.addColorStop(0, cssColor(glowTone, 0.6));
    glow.addColorStop(1, cssColor(glowTone, 0));
    context.fillStyle = glow;
    context.fillRect(x - LANTERN_GLOW, y - LANTERN_GLOW, 2 * LANTERN_GLOW, 2 * LANTERN_GLOW);
    pen.castShadow(frame, 0.8);
    pen.fill(frame, shiftTone(IRON, -0.2));
    pen.outline(frame, 0.3);
    pen.disc(x, y, 0.36, flames[1], 9);
    pen.disc(x, y, 0.17, flames[2], 7);
  });
}
