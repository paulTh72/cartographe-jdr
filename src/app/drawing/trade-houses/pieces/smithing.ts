/**
 * smithing
 * Les outils de la forge : enclume, soufflet, charbon, meule, râtelier d'armes, lingots, et le travail où l'on ferre les chevaux.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { cssColor, rgbOf } from '../../ships/ship-tones.js';
import { pointAround, roughRound, strokeBar, strokeLine } from '../hand-shapes.js';
import { IRON } from '../trade-house-looks.js';
import { type TradeHouseScene, turnedBox } from '../trade-house-scene.js';

/** L'enclume vue du dessus, sa corne vers la droite. */
const ANVIL: Point[] = [
  [-2, -0.72],
  [0.9, -0.72],
  [1.5, -0.5],
  [2.9, -0.04],
  [2.9, 0.08],
  [1.5, 0.5],
  [0.9, 0.72],
  [-2, 0.72],
];
const ANVIL_SHINE: Point[] = [
  [-1.8, -0.6],
  [1, -0.6],
  [2.3, -0.12],
  [-1.8, -0.1],
];
/** Le soufflet, sa buse vers la droite. */
const BELLOWS: Point[] = [
  [-2.2, 0],
  [-1.7, -1.15],
  [-0.5, -1.35],
  [0.7, -0.75],
  [1.4, -0.3],
  [1.4, 0.3],
  [0.7, 0.75],
  [-0.5, 1.35],
  [-1.7, 1.15],
];
const COAL_COLOR = '#4a4644';
const COAL_LUMPS = 20;
/** Écart entre deux armes du râtelier. */
const WEAPON_SPACING = 1.45;
/** Un tas de lingots, celui du dessus en dernier. */
const INGOTS: Point[] = [
  [-0.9, -0.7],
  [0.9, -0.7],
  [-0.9, 0.5],
  [0.9, 0.5],
  [0, -0.1],
];
/** Travail à ferrer : demi-profondeur, et brins de paille au sol. */
const SHOEING_HALF_DEPTH = 1.9;
const SHOEING_STRAWS = 26;

/** Ajoute une enclume sur son billot. */
export function addAnvil(scene: TradeHouseScene, x: number, y: number, angle: number) {
  const { pen } = scene,
    { wood, outlineWidth, isGrey } = pen.look,
    block = roundPoints(0, 0, 1.75, 14);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.fill(block, shiftTone(wood, 0.3));
      pen.outline(block, outlineWidth * 0.5);
      for (const ring of [1.35, 0.95]) pen.outline(roundPoints(0, 0, ring, 14), 0.12);
      pen.castShadow(ANVIL, 0.7, 1.3);
      pen.fill(ANVIL, shiftTone(IRON, isGrey ? -0.2 : 0.1));
      pen.fill(ANVIL_SHINE, shiftTone(IRON, 0.45));
      pen.stroke([1, -0.7], [1, 0.7], 0.18, pen.ink(0.9));
      pen.disc(-1.4, 0.25, 0.17, pen.ink(), 6);
      pen.outline(ANVIL, outlineWidth * 0.55);
    });
  scene.add({ outlines: [roundPoints(x, y, 1.5, 12)], rise: 1, draw });
}

/** Ajoute un soufflet, sa buse tournée vers `angle`. */
export function addBellows(scene: TradeHouseScene, x: number, y: number, angle: number) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look;
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.stroke([1.1, 0], [3, 0], 0.62, pen.ink(), 0, 0.8);
      pen.fill(BELLOWS, shiftTone(wood, 0.05));
      for (const foldX of [-1.4, -0.8, -0.2, 0.4]) {
        const reach = 1.25 - Math.max(0, foldX + 0.5) * 0.75;
        pen.stroke([foldX, -reach], [foldX, reach], 0.2, pen.ink(0.8), 0.05);
      }
      pen.outline(BELLOWS, outlineWidth * 0.55);
      pen.stroke([-2.1, 0], [-3.2, 0], 0.5, pen.ink());
      pen.stroke([-1.6, 0], [1, 0], 0.24, shiftTone(wood, 0.4), 0);
    });
  scene.add({ outlines: [turnedBox(x, y, 3.6, 1.8, angle)], rise: 0.8, draw });
}

/** Ajoute un tas de charbon. */
export function addCoal(scene: TradeHouseScene, x: number, y: number, radius: number) {
  const { pen } = scene;
  const draw = () => {
    pen.fill(roughRound(pen, x, y, radius * 1.05, radius * 0.9, 14, 0.1), pen.ink(0.75));
    for (let i = 0; i < COAL_LUMPS; i++) {
      const [lumpX, lumpY] = pointAround(x, y, pen.random(0, TAU), radius * 0.92 * Math.sqrt(pen.random())),
        size = pen.random(0.35, 0.62),
        lump = roughRound(pen, lumpX, lumpY, size, size * 0.85, 5, 0.2);
      pen.fill(lump, shiftTone(COAL_COLOR, pen.random(-0.1, 0.28)));
      pen.outline(lump, 0.17);
      const shine: Point = [lumpX - size * 0.4, lumpY - size * 0.4];
      pen.stroke(shine, [lumpX + size * 0.2, lumpY - size * 0.5], 0.13, shiftTone(COAL_COLOR, 0.5), 0.1);
    }
  };
  scene.add({ outlines: [roundPoints(x, y, radius, 12)], rise: 0.7, draw });
}

/** Ajoute une meule à aiguiser sur son bâti, avec sa manivelle. */
export function addGrindstone(scene: TradeHouseScene, x: number, y: number, angle: number) {
  const { pen } = scene,
    { wood, stone, outlineWidth } = pen.look,
    wheel = boxPoints(0, 0, 3.2, 1);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      for (const side of [-1, 1]) {
        const rail = boxPoints(0, side, 3.8, 0.5);
        pen.fill(rail, shiftTone(wood, 0.2));
        pen.outline(rail, 0.24);
      }
      pen.stroke([0, -1.7], [0, 1.9], 0.34, pen.ink());
      pen.stroke([0, 1.9], [1, 1.9], 0.34, pen.ink());
      pen.fill(wheel, shiftTone(stone, 0.1));
      for (let groove = -1.3; groove < 1.5; groove += 0.5)
        pen.stroke([groove, -0.5], [groove + 0.1, 0.5], 0.13, pen.ink(0.6));
      pen.outline(wheel, outlineWidth * 0.5);
    });
  scene.add({ outlines: [turnedBox(x, y, 3, 1.4, angle)], rise: 1, draw });
}

/** Ajoute un râtelier où alternent les épées et les haches. */
export function addWeaponRack(scene: TradeHouseScene, x: number, y: number, width: number) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    rack = boxPoints(x, y, width, 1.7);
  const draw = () => {
    pen.fill(rack, shiftTone(wood, 0.22));
    pen.stroke([x - width / 2, y], [x + width / 2, y], 0.18, pen.ink(0.7));
    pen.outline(rack, outlineWidth * 0.5);
    for (let offset = 0.8, rank = 0; offset < width - 0.3; offset += WEAPON_SPACING, rank++)
      drawWeapon(pen, x - width / 2 + offset, y, rank % 2 === 1);
  };
  scene.add({ outlines: [rack], rise: 0.9, draw });
}

function drawWeapon(pen: SacredPen, x: number, y: number, isAxe: boolean) {
  pen.stroke([x, y - 1.3], [x, y + 1.6], 0.62, pen.ink(), 0, 0.45);
  pen.stroke([x, y - 1.1], [x, y + 1.4], 0.3, shiftTone(IRON, 0.6), 0, 0.45);
  if (!isAxe) return pen.stroke([x - 0.55, y - 0.65], [x + 0.55, y - 0.65], 0.34, pen.ink(), 0, 0.8);
  const blade: Point[] = [
    [x - 0.1, y - 1.3],
    [x + 0.75, y - 1.5],
    [x + 0.85, y - 0.4],
    [x - 0.1, y - 0.7],
  ];
  pen.fill(blade, shiftTone(IRON, 0.4));
  pen.outline(blade, 0.2);
}

/** Ajoute un petit tas de lingots. */
export function addIngots(scene: TradeHouseScene, x: number, y: number) {
  const { pen } = scene;
  const draw = () => {
    for (const [dx, dy] of INGOTS) {
      const ingot = boxPoints(x + dx, y + dy, 1.7, 0.9);
      pen.fill(ingot, shiftTone(IRON, 0.32));
      pen.stroke([x + dx - 0.6, y + dy - 0.2], [x + dx + 0.5, y + dy - 0.2], 0.16, shiftTone(IRON, 0.7), 0);
      pen.outline(ingot, 0.25);
    }
  };
  scene.add({ outlines: [boxPoints(x, y, 3.2, 2.4)], rise: 0.6, draw });
}

/** Ajoute un travail à ferrer : quatre poteaux, leurs traverses, une sangle, et de la paille au sol. */
export function addShoeingFrame(scene: TradeHouseScene, x: number, y: number, width: number) {
  const { pen, look } = scene,
    rails = [-1, 1].map((side) => boxPoints(x, y + side * SHOEING_HALF_DEPTH, width, 0.6)),
    strap: Point[] = [
      [x - 1.6, y - 1.7],
      [x - 1.4, y],
      [x - 1.6, y + 1.7],
    ];
  const draw = () => {
    pen.fill(boxPoints(x, y, width, 3.6), cssColor(rgbOf(look.straw), 0.6));
    for (let i = 0; i < SHOEING_STRAWS; i++) {
      const start: Point = [x + pen.random(-0.48, 0.48) * width, y + pen.random(-1.6, 1.6)];
      pen.stroke(start, [start[0] + pen.random(-1, 1), start[1] + pen.random(-0.4, 0.4)], 0.17, pen.ink(0.6));
    }
    drawShoeingBars(pen, x, y, width);
    strokeLine(pen, strap, 0.7);
    strokeLine(pen, strap, 0.35, shiftTone(pen.look.wood, -0.05));
  };
  scene.add({ outlines: rails, rise: 1.6, draw });
}

function drawShoeingBars(pen: SacredPen, x: number, y: number, width: number) {
  const { wood, outlineWidth } = pen.look,
    halfWidth = width / 2,
    barColor = shiftTone(wood, 0.25);
  for (const side of [-1, 1]) {
    const railY = y + side * SHOEING_HALF_DEPTH;
    strokeBar(pen, [x - halfWidth - 0.4, railY], [x + halfWidth + 0.4, railY], 0.6, barColor);
  }
  for (const place of [-1, 0.15, 1])
    strokeBar(pen, [x + place * halfWidth, y - 2.2], [x + place * halfWidth, y + 2.2], 0.6, barColor);
  for (const [postX, postY] of boxPoints(x, y, width, 2 * SHOEING_HALF_DEPTH)) {
    const post = roundPoints(postX, postY, 0.72, 13);
    pen.fill(post, shiftTone(wood, 0.4));
    pen.outline(post, outlineWidth * 0.5);
    pen.disc(postX, postY, 0.24, pen.ink(0.6), 7);
  }
}
