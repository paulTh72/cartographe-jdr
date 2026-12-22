/**
 * mill-timber
 * La charpente d'un moulin à vent, autour de son centre : poutre de queue, galerie à huit pans, croisée du pivot et
 * escalier de bois.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { strokeBar } from '../hand-shapes.js';
import { type TradeHouseScene, turnedBox } from '../trade-house-scene.js';

const GALLERY_SIDES = 8;
const PLANK_WIDTH = 1.05;
/** Poteaux de la rambarde, sur chaque côté de la galerie (en part de sa longueur). */
const RAIL_POSTS = [0, 0.33, 0.67];
/** Côté des dés de pierre sous la croisée. */
const FOOTING_SIZE = 2.7;
const STAIR_WIDTH = 2.7;
const STAIR_STEP = 1.1;

/** Ajoute la poutre de queue, qui sert à tourner le moulin face au vent, et le treuil à son bout. */
export function addTailPole(scene: TradeHouseScene, angle: number, length: number) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    winch = roundPoints(length - 0.6, 0, 1.35, 12);
  const draw = () =>
    pen.placed(0, 0, angle, () => {
      for (const side of [-1, 1]) strokeBar(pen, [2, side * 4.6], [length - 1, side * 0.3], 0.45, shiftTone(wood, 0.1));
      strokeBar(pen, [0, 0], [length, 0], 0.85, shiftTone(wood, 0.25));
      pen.fill(winch, shiftTone(wood, 0.3));
      for (let i = 0; i < 3; i++) pen.stroke(winch[i * 2], winch[i * 2 + 6], 0.2, pen.ink(0.8));
      pen.outline(winch, outlineWidth * 0.5);
    });
  const pole = turnedBox((Math.cos(angle) * length) / 2, (Math.sin(angle) * length) / 2, length, 0.8, angle);
  scene.add({ outlines: [pole], rise: 1.6, draw });
}

/** Ajoute une galerie de planches à huit pans, bordée d'une rambarde. */
export function addGallery(scene: TradeHouseScene, radius: number) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    corners = roundPoints(0, 0, radius, GALLERY_SIDES, Math.PI / GALLERY_SIDES),
    rail = roundPoints(0, 0, radius - 0.7, GALLERY_SIDES, Math.PI / GALLERY_SIDES);
  const draw = () => {
    pen.inside(corners, () => {
      pen.fill(corners, shiftTone(wood, 0.25));
      for (let side = 0; side < GALLERY_SIDES; side++)
        pen.placed(0, 0, (side * TAU) / GALLERY_SIDES, () => drawGalleryPlanks(pen, radius));
      for (const corner of corners) pen.stroke([0, 0], corner, outlineWidth * 0.45, pen.ink(0.9), 0);
    });
    rail.forEach((from, i) => pen.stroke(from, rail[(i + 1) % GALLERY_SIDES], 0.3, pen.ink(0.9), 0, 0.9));
    pen.outline(corners, outlineWidth * 0.85);
    corners.forEach((from, i) => {
      const to = corners[(i + 1) % GALLERY_SIDES];
      for (const share of RAIL_POSTS) {
        const postX = (from[0] + (to[0] - from[0]) * share) * 0.97,
          postY = (from[1] + (to[1] - from[1]) * share) * 0.97;
        pen.disc(postX, postY, 0.55, pen.ink(), 9);
        pen.disc(postX - 0.08, postY - 0.08, 0.3, shiftTone(wood, 0.45), 8);
      }
    });
  };
  scene.add({ outlines: [corners], rise: 2.4, draw });
}

/** Les planches d'un pan de la galerie, celui de droite. */
function drawGalleryPlanks(pen: SacredPen, radius: number) {
  const reach = radius + 1,
    spread = reach * Math.tan(Math.PI / GALLERY_SIDES),
    sector: Point[] = [
      [0, 0],
      [reach, -spread],
      [reach, spread],
    ];
  pen.inside(sector, () => {
    for (let plankX = radius * 0.45; plankX < radius; plankX += PLANK_WIDTH) {
      const plank = boxPoints(plankX + PLANK_WIDTH / 2, 0, PLANK_WIDTH, radius);
      pen.fill(plank, shiftTone(pen.look.wood, pen.random(0.08, 0.42)));
      pen.detail(plank[0], plank[3], 1.1, 0.75, 0.004);
    }
  });
}

/** Ajoute la croisée de poutres d'un moulin à pivot, posée sur quatre dés de pierre. */
export function addTrestle(scene: TradeHouseScene, length: number) {
  const { pen } = scene,
    { stone, wood, outlineWidth } = pen.look,
    angles = [0, Math.PI / 2];
  const drawBeam = () => {
    for (const side of [-1, 1]) {
      const footing = boxPoints(side * (length / 2 - 0.8), 0, FOOTING_SIZE, FOOTING_SIZE);
      pen.castShadow(footing, 0.6);
      pen.fill(footing, shiftTone(stone, 0.1));
      pen.outline(footing, outlineWidth * 0.55);
    }
    strokeBar(pen, [-length / 2, 0], [length / 2, 0], 1.3, shiftTone(wood, 0.08));
    pen.stroke([1 - length / 2, 0.1], [length / 2 - 1, -0.1], 0.16, pen.ink(0.6));
  };
  scene.add({
    outlines: angles.map((angle) => turnedBox(0, 0, length, 1.6, angle)),
    rise: 1,
    draw: () => angles.forEach((angle) => pen.placed(0, 0, angle, drawBeam)),
  });
}

/** Ajoute un escalier de bois qui descend vers le bas, `top` et `bottom` étant ses deux bouts. */
export function addWoodenStairs(scene: TradeHouseScene, x: number, top: number, bottom: number) {
  const { pen } = scene,
    { wood } = pen.look,
    height = bottom - top;
  const draw = () => {
    for (let stepY = top + 0.5; stepY < bottom; stepY += STAIR_STEP) {
      const step = boxPoints(x, stepY, STAIR_WIDTH, 0.8);
      pen.fill(step, shiftTone(wood, 0.38 - (0.25 * (stepY - top)) / height));
      pen.outline(step, 0.24);
    }
    for (const side of [-1.45, 1.45]) strokeBar(pen, [x + side, top], [x + side, bottom], 0.42, shiftTone(wood, 0.25));
  };
  scene.add({ outlines: [boxPoints(x, (top + bottom) / 2, 3, height)], rise: 1.4, draw });
}
