/**
 * yard-pieces
 * Ce qui entoure la taverne ou la forge : cour de terre battue, auvent rayé, treille de vigne et charrette de foin.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround, roughRound, strokeBar } from '../hand-shapes.js';
import { type TradeHouseScene, turnedBox } from '../trade-house-scene.js';

/** Terre battue : écart entre deux points de son bord et leur flottement, surface par tache et par caillou. */
const EARTH_EDGE_STEP = 1.7;
const EARTH_WOBBLE = 0.3;
const STAIN_AREA = 14;
const PEBBLE_AREA = 7;
/** Largeur d'une rayure de l'auvent. */
const STRIPE_WIDTH = 1.5;
/** Treille : écart entre deux barres, feuilles par unité de surface, et grappes. */
const TRELLIS_STEP = 2.5;
const LEAVES_PER_AREA = 0.42;
const GRAPE_BUNCHES = 4;
const GRAPES: Point[] = [
  [-0.3, 0],
  [0.3, 0],
  [0, 0.45],
  [0, -0.1],
];
/** Brins de foin d'une charrette. */
const HAY_STRAWS = 26;

/** Ajoute une cour de terre battue, au bord irrégulier. */
export function addEarthYard(scene: TradeHouseScene, x: number, y: number, width: number, height: number) {
  const { pen, look } = scene;
  const draw = () => {
    const ground = earthOutline(pen, boxPoints(x, y, width, height)),
      anywhere = (): Point => [x + pen.random(-0.5, 0.5) * width, y + pen.random(-0.5, 0.5) * height];
    pen.fill(ground, look.earth);
    pen.inside(ground, () => {
      for (let i = 0; i < (width * height) / STAIN_AREA; i++)
        pen.fill(
          roughRound(pen, ...anywhere(), pen.random(1, 2.6), pen.random(0.6, 1.4), 10, 0.15),
          pen.chance(0.5) ? 'rgba(255,248,225,.09)' : pen.shade(0.09),
        );
      for (let i = 0; i < (width * height) / PEBBLE_AREA; i++) {
        const [markX, markY] = anywhere();
        if (pen.chance(0.6))
          pen.detail([markX, markY], [markX + pen.random(0.4, 1.3), markY + pen.random(-0.15, 0.15)], 1, 0.45, 0.2);
        else pen.fill(roughRound(pen, markX, markY, 0.28, 0.2, 6, 0.2), shiftTone(pen.look.stone, -0.1));
      }
    });
    ground.forEach((from, i) => {
      const to = ground[(i + 1) % ground.length];
      if (pen.chance(0.8)) pen.stroke(from, to, pen.look.outlineWidth * 0.42, pen.ink(0.8), 0.04);
    });
    drawGrassTufts(pen, x, y + height / 2, width);
  };
  scene.add({ outlines: [boxPoints(x, y, width, height)], rise: 0, draw });
}

/** Le bord de la terre, découpé en petits morceaux un peu décalés. */
const earthOutline = (pen: SacredPen, corners: Point[]): Point[] =>
  corners.flatMap(([fromX, fromY], i) => {
    const [toX, toY] = corners[(i + 1) % corners.length],
      count = Math.round(Math.hypot(toX - fromX, toY - fromY) / EARTH_EDGE_STEP);
    return Array.from({ length: count }, (_, step): Point => {
      const share = step / count,
        drift = () => (step ? pen.random(-EARTH_WOBBLE, EARTH_WOBBLE) : 0);
      return [fromX + (toX - fromX) * share + drift(), fromY + (toY - fromY) * share + drift()];
    });
  });

/** Quelques touffes d'herbe qui mordent sur le bas de la cour. */
function drawGrassTufts(pen: SacredPen, x: number, bottom: number, width: number) {
  const color = pen.look.isGrey ? pen.ink(0.7) : shiftTone(pen.look.leaf, -0.35);
  for (let i = 0; i < width / 5; i++) {
    const tuftX = x + pen.random(-0.48, 0.48) * width;
    for (const lean of [-0.35, 0, 0.35])
      pen.stroke([tuftX + lean * 0.6, bottom + 0.1], [tuftX + lean * 1.5, bottom - 0.9], 0.2, color, 0.2);
  }
}

/** Ajoute un auvent de toile rayée, au bord en festons. */
export function addStripedAwning(scene: TradeHouseScene, x: number, y: number, width: number, height: number) {
  const { pen, look } = scene,
    count = Math.round(width / STRIPE_WIDTH),
    stripe = width / count,
    [left, top, bottom] = [x - width / 2, y - height / 2, y + height / 2];
  const scallops = Array.from({ length: count }, (_, i): Point[] => [
      [left + width - i * stripe, bottom - 0.1],
      [left + width - (i + 0.5) * stripe, bottom + 0.75],
    ]).flat(),
    cloth: Point[] = [[left, top], [left + width, top], ...scallops, [left, bottom - 0.1]];
  const draw = () => {
    const shading = pen.context.createLinearGradient(0, top, 0, bottom + 0.7);
    shading.addColorStop(0, pen.shade(pen.look.shadeAlpha * 1.1));
    shading.addColorStop(0.3, pen.shade(0));
    shading.addColorStop(0.8, pen.shade(0));
    shading.addColorStop(1, pen.shade(pen.look.shadeAlpha * 0.9));
    pen.fill(cloth, look.canvas);
    pen.inside(cloth, () => {
      for (let i = 0; i < count; i += 2)
        pen.fill(
          boxPoints(left + (i + 0.5) * stripe, y, stripe, height + 3),
          shiftTone(look.cloth, pen.random(-0.05, 0.08)),
        );
      for (let i = 1; i < count; i++) pen.detail([left + i * stripe, top], [left + i * stripe, bottom], 1, 0.7);
      pen.context.fillStyle = shading;
      pen.context.fillRect(left, top, width, height + 1);
    });
    pen.outline(cloth, pen.look.outlineWidth * 0.6);
  };
  scene.add({ outlines: [boxPoints(x, y, width, height)], rise: 2, draw });
}

/** Ajoute une treille : des barres claires où grimpe une vigne. */
export function addTrellis(scene: TradeHouseScene, x: number, y: number, width: number, height: number) {
  const { pen } = scene,
    { wood } = pen.look,
    [left, top, right, bottom] = [x - width / 2, y - height / 2, x + width / 2, y + height / 2];
  const draw = () => {
    for (let barX = left + 0.6; barX < right; barX += TRELLIS_STEP)
      strokeBar(pen, [barX, top - 0.6], [barX, bottom + 0.6], 0.42, shiftTone(wood, 0.25), 0.4);
    for (const barY of [top, bottom])
      strokeBar(pen, [left - 0.4, barY], [right + 0.4, barY], 0.62, shiftTone(wood, 0.25), 0.4);
    for (let i = 0; i < width * height * LEAVES_PER_AREA; i++)
      drawVineLeaf(pen, ...vinePlace(pen, x, y, width, height));
    for (let i = 0; i < GRAPE_BUNCHES; i++)
      drawGrapes(scene, x + pen.random(-0.45, 0.45) * width, y + pen.random(-0.4, 0.1) * height);
  };
  scene.add({ outlines: [top, y, bottom].map((barY) => boxPoints(x, barY, width, 0.5)), rise: 1.6, draw });
}

/** Où pousse une feuille : surtout du côté du mur et du pied de vigne, à gauche. */
function vinePlace(pen: SacredPen, x: number, y: number, width: number, height: number): Point {
  const across = pen.random(-0.5, 0.5),
    isNearRoot = across < -0.28,
    down = isNearRoot ? pen.random(-0.6, 0.6) : pen.chance(0.6) ? pen.random(-0.62, -0.2) : pen.random(-0.5, 0.6);
  return [x + across * width, y + down * height];
}

/** Une feuille de vigne à cinq pointes. */
function drawVineLeaf(pen: SacredPen, x: number, y: number) {
  const radius = pen.random(0.6, 1.05),
    turn = pen.random(0, TAU),
    leaf = Array.from({ length: 10 }, (_, i) => pointAround(x, y, turn + (i / 10) * TAU, radius * (i % 2 ? 0.62 : 1)));
  pen.castShadow(leaf, 0.45, 0.8);
  pen.fill(leaf, shiftTone(pen.look.leaf, pen.random(-0.16, 0.24)));
  pen.outline(leaf, pen.look.outlineWidth * 0.27);
  pen.stroke(pointAround(x, y, turn, -radius * 0.4), pointAround(x, y, turn, radius * 0.6), 0.13, pen.ink(0.6));
}

function drawGrapes({ pen, look }: TradeHouseScene, x: number, y: number) {
  for (const [dx, dy] of GRAPES) {
    pen.disc(x + dx, y + dy, 0.36, pen.ink(0.85), 8);
    pen.disc(x + dx - 0.04, y + dy - 0.05, 0.24, look.grape, 7);
  }
}

/** Ajoute une charrette chargée de foin, brancards vers la droite. */
export function addHayCart(scene: TradeHouseScene, x: number, y: number, angle: number) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    box = boxPoints(0, 0, 6, 3.6);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      for (const side of [-1, 1]) drawCartSide(pen, side);
      pen.stroke([-0.6, -2.8], [-0.6, 2.8], 0.5, pen.ink());
      pen.fill(box, shiftTone(wood, 0.18));
      for (let plank = -1.2; plank < 1.8; plank += 0.75) pen.detail([-3, plank], [3, plank], 1, 0.7);
      drawHay(scene);
      pen.outline(box, outlineWidth * 0.65);
    });
  scene.add({ outlines: [turnedBox(x, y, 6.4, 3.8, angle)], rise: 1.3, draw });
}

/** Un brancard et une roue. */
function drawCartSide(pen: SacredPen, side: number) {
  const { wood, outlineWidth } = pen.look,
    wheelY = side * 2.35,
    wheel = boxPoints(-0.6, wheelY, 3.6, 0.75);
  strokeBar(pen, [2.8, side * 0.9], [6.6, side * 0.65], 0.28, shiftTone(wood, 0.3), 0.34);
  pen.fill(wheel, shiftTone(wood, -0.15));
  pen.outline(wheel, outlineWidth * 0.5);
  for (let spokeX = -1.6; spokeX < 1; spokeX++)
    pen.stroke([spokeX, wheelY - 0.3], [spokeX, wheelY + 0.3], 0.16, pen.ink(0.7));
}

function drawHay({ pen, look }: TradeHouseScene) {
  const heap = roughRound(pen, -0.4, 0, 2.2, 1.35, 16, 0.1);
  pen.castShadow(heap, 0.5);
  pen.fill(heap, look.straw);
  pen.inside(heap, () => {
    for (let i = 0; i < HAY_STRAWS; i++) {
      const [[dx, dy]] = roundPoints(0, 0, pen.random(0, 0.9), 1, pen.random(0, TAU)),
        start: Point = [dx * 2.2 - 0.4, dy * 1.35];
      pen.stroke(start, [start[0] + pen.random(-0.8, 0.8), start[1] + pen.random(-0.4, 0.4)], 0.17, pen.ink(0.65), 0.1);
    }
  });
  pen.outline(heap, 0.28);
}
