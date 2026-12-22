/**
 * farmyard
 * La cour d'une grange ou d'un moulin : grande porte à deux battants, enclos et ses moutons, mangeoire, sacs de grain.
 */
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { cssColor } from '../../ships/ship-tones.js';
import { strokeBar, strokeLine } from '../hand-shapes.js';
import { type TradeHouseScene, turnedBox } from '../trade-house-scene.js';

/** Un battant de porte : longueur, et ouverture vers la cour, en radians. */
const DOOR_LEAF = 4;
const DOOR_OPENING = 1.05;
/** Écart entre deux poteaux de l'enclos, et entre ses deux lisses. */
const POST_STEP = 3.2;
const RAIL_GAP = 0.34;
/** Points du contour bouclé d'un mouton, et boucles de laine sur son dos. */
const FLEECE_POINTS = 22;
const FLEECE_CURLS = 8;
const FLEECE = '#f1e9d8';
const DARK_FLEECE = { colored: '#7d6a5c', grey: '#6a6a67' };
const SHEEP_HEAD: Point[] = [
  [1.3, -0.45],
  [2.2, -0.42],
  [2.75, -0.2],
  [2.75, 0.2],
  [2.2, 0.42],
  [1.3, 0.45],
];
/** Un sac couché, noué à droite. */
const SACK: Point[] = [
  [-1.35, -0.55],
  [-0.6, -0.95],
  [0.55, -0.85],
  [1, -0.35],
  [1.65, -0.6],
  [1.5, 0],
  [1.65, 0.55],
  [1, 0.32],
  [0.5, 0.9],
  [-0.7, 0.92],
  [-1.4, 0.5],
];

/** Ajoute une grande porte ouverte dans le mur du bas ; `width` est la largeur du passage. */
export function addBarnDoor(scene: TradeHouseScene, x: number, y: number, width: number) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    half = width / 2,
    leafPlace = (side: number): Point => [x + side * half, y];
  const draw = () => {
    pen.fill(boxPoints(x, y + 0.5, width - 0.3, 1.6), pen.ink(0.8));
    for (const side of [-1, 1])
      pen.placed(...leafPlace(side), side * DOOR_OPENING, () => {
        const leaf = boxPoints((side * DOOR_LEAF) / 2, 0.3, DOOR_LEAF, 1.3);
        pen.fill(leaf, shiftTone(wood, 0.15));
        for (let plank = 0.8; plank < DOOR_LEAF; plank += 0.8)
          pen.stroke([side * plank, -0.35], [side * plank, 0.95], 0.18, pen.ink(0.8), 0);
        pen.stroke([side * 0.3, 0.8], [side * 3.8, -0.2], 0.3, pen.ink(0.9), 0);
        pen.outline(leaf, outlineWidth * 0.6);
        pen.disc(0, 0.2, 0.4, pen.ink(), 7);
      });
  };
  const outlines = [-1, 1].map((side) => {
    const angle = side * DOOR_OPENING,
      [hingeX, hingeY] = leafPlace(side),
      reach = (side * DOOR_LEAF) / 2;
    return turnedBox(hingeX + Math.cos(angle) * reach, hingeY + Math.sin(angle) * reach, DOOR_LEAF, 0.8, angle);
  });
  scene.add({ outlines, rise: 1.6, draw });
}

/** Ajoute la barrière d'un enclos adossé à un bâtiment : rien du côté du haut. */
export function addFence(scene: TradeHouseScene, x: number, y: number, width: number, height: number) {
  const { pen } = scene,
    [topLeft, topRight, bottomRight, bottomLeft] = boxPoints(x, y, width, height);
  scene.addDetail(() => {
    for (const [from, to] of [
      [topRight, bottomRight],
      [bottomRight, bottomLeft],
      [bottomLeft, topLeft],
    ])
      drawFenceSide(pen, from, to);
  });
}

/** Un côté de barrière : l'ombre des lisses, les lisses, puis les poteaux. */
function drawFenceSide(pen: SacredPen, from: Point, to: Point) {
  const { wood, groundShadow, groundShadowAlpha } = pen.look,
    length = Math.hypot(to[0] - from[0], to[1] - from[1]),
    aside: Point = [((to[1] - from[1]) / length) * RAIL_GAP, (-(to[0] - from[0]) / length) * RAIL_GAP],
    shadowShift: Point = [-pen.light[0] * 0.8, -pen.light[1] * 0.8],
    moved = ([x, y]: Point, side: number, shift: Point = [0, 0]): Point => [
      x + aside[0] * side + shift[0],
      y + aside[1] * side + shift[1],
    ],
    shadowColor = cssColor(groundShadow, groundShadowAlpha),
    postCount = Math.round(length / POST_STEP);
  for (const side of [-1, 1])
    pen.stroke(moved(from, side, shadowShift), moved(to, side, shadowShift), 0.4, shadowColor, 0, 0.9);
  for (const side of [-1, 1]) strokeBar(pen, moved(from, side), moved(to, side), 0.24, shiftTone(wood, 0.3));
  for (let i = 0; i <= postCount; i++) {
    const postX = from[0] + ((to[0] - from[0]) * i) / postCount,
      postY = from[1] + ((to[1] - from[1]) * i) / postCount;
    pen.disc(postX, postY, 0.68, pen.ink(), 9);
    pen.disc(postX - 0.1, postY - 0.1, 0.4, shiftTone(wood, 0.4), 8);
  }
}

/** Ajoute un mouton vu de dos, tête vers la droite avant d'être tourné. */
export function addSheep(scene: TradeHouseScene, x: number, y: number, angle: number, isDark = false) {
  const { pen } = scene,
    { isGrey, outlineWidth } = pen.look,
    wool = isDark ? (isGrey ? DARK_FLEECE.grey : DARK_FLEECE.colored) : FLEECE,
    fleece = roundPoints(0, 0, 1, FLEECE_POINTS).map(([dx, dy], i): Point => {
      const reach = i % 2 ? 0.9 : 1.08;
      return [dx * 1.8 * reach, dy * 1.2 * reach];
    });
  const draw = () =>
    pen.placed(x, y, angle, () => {
      for (const side of [-1, 1]) pen.stroke([1.75, side * 0.3], [1.5, side], 0.42, pen.ink(), 0.05, 0.6);
      pen.fill(SHEEP_HEAD, pen.ink(0.88));
      pen.fill(fleece, wool);
      for (let i = 0; i < FLEECE_CURLS; i++) {
        const curlX = Math.cos(i * 2.4) * (0.25 + i * 0.13) * 1.3,
          curlY = Math.sin(i * 2.4) * (0.25 + i * 0.13) * 0.85,
          curl: Point[] = [
            [curlX - 0.3, curlY],
            [curlX, curlY - 0.22],
            [curlX + 0.3, curlY],
          ];
        strokeLine(pen, curl, 0.17, pen.ink(0.65));
      }
      pen.disc(-pen.light[0] * 0.6, -pen.light[1] * 0.4, 0.8, pen.shade(0.12), 10);
      pen.outline(fleece, outlineWidth * 0.45);
    });
  scene.add({ outlines: [turnedBox(x, y, 3, 2, angle)], rise: 0.7, draw });
}

/** Ajoute une mangeoire de bois pleine de paille. */
export function addFeedTrough(scene: TradeHouseScene, x: number, y: number, length: number) {
  const { pen, look } = scene,
    trough = boxPoints(x, y, length, 1.7),
    inside = boxPoints(x, y, length - 0.8, 0.9);
  const draw = () => {
    pen.fill(trough, shiftTone(pen.look.wood, 0.15));
    pen.fill(inside, look.straw);
    for (let i = 0; i < length * 2; i++) {
      const strawX = x + pen.random(-0.4, 0.4) * length;
      pen.stroke(
        [strawX, y + pen.random(-0.3, 0.3)],
        [strawX + pen.random(-0.8, 0.8), y + pen.random(-0.3, 0.3)],
        0.18,
        shiftTone(look.straw, pen.chance(0.5) ? -0.32 : 0.3),
      );
    }
    pen.outline(inside, 0.22);
    pen.outline(trough, pen.look.outlineWidth * 0.55);
  };
  scene.add({ outlines: [trough], rise: 0.7, draw });
}

/** Ajoute des sacs de grain ou de farine, chacun couché dans un autre sens. */
export function addSacks(scene: TradeHouseScene, places: Point[]) {
  const { pen, look } = scene;
  const drawSack = () => {
    pen.castShadow(SACK, 0.4);
    pen.fill(SACK, shiftTone(look.sailCloth, -0.08));
    pen.disc(-0.35, -0.15, 0.6, shiftTone(look.sailCloth, 0.4), 10);
    pen.stroke([1, -0.4], [1, 0.38], 0.34, pen.ink(), 0);
    pen.stroke([0.8, 0], [-0.5, 0.15], 0.15, pen.ink(0.6), 0.1);
    pen.stroke([0.8, 0.2], [-0.1, 0.55], 0.13, pen.ink(0.6), 0.1);
    pen.outline(SACK, pen.look.outlineWidth * 0.48);
  };
  const draw = () => places.forEach(([x, y], i) => pen.placed(x, y, i * 1.7 + 0.3, drawSack));
  scene.add({ outlines: places.map(([x, y]) => roundPoints(x, y, 1.1, 10)), rise: 0.8, draw });
}
