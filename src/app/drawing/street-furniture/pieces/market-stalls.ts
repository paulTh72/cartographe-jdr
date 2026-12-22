/**
 * market-stalls
 * Ce qui fait un étal : comptoir, charrette, panier, tapis et coussin. Les toiles sont dans `market-canopies`.
 */
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround } from '../../trade-houses/hand-shapes.js';
import { addPlacedPiece, type FurnitureScene, type Placement } from '../furniture-scene.js';
import { drawVolume, smoothClosed, strokeCurve } from '../shape-tools.js';
import { DRAW_GOODS, drawFruit, type MarketGoods } from './market-goods.js';

const COUNTER_PLANK = 0.85;
/** Roue d'une charrette, vue par la tranche, et ses rayons. */
const WHEEL = { x: 0.6, width: 4.6, thickness: 0.95 };
const WHEEL_SPOKES = [-1.9, -0.95, 0, 0.95, 1.9];
const BASKET_WEAVE = 18;
const BASKET_FRUITS = 9;
/** Angle d'or, qui répartit les fruits sans les aligner. */
const GOLDEN_ANGLE = 2.4;
const FRINGE_STEP = 0.42;
const RUG_DIAMOND_STEP = 1.15;
const CUSHION = smoothClosed([
  [-1.4, -1.1],
  [0, -0.9],
  [1.4, -1.1],
  [1.2, 0],
  [1.4, 1.1],
  [0, 0.9],
  [-1.4, 1.1],
  [-1.2, 0],
]);

/** Un comptoir de planches et ses marchandises, autour de (0, 0). */
function drawCounter(scene: FurnitureScene, width: number, height: number, goods: MarketGoods) {
  const { pen } = scene,
    counter = boxPoints(0, 0, width, height);
  pen.castShadow(counter, 0.9);
  pen.fill(counter, shiftTone(pen.look.wood, 0.22));
  for (let jointY = COUNTER_PLANK - height / 2; jointY < height / 2; jointY += COUNTER_PLANK)
    pen.detail([-width / 2, jointY], [width / 2, jointY], 1, 0.7, 0.006);
  DRAW_GOODS[goods](scene, width - 0.8, height - 0.5);
  pen.outline(counter, pen.look.outlineWidth * 0.65);
}

/** Ajoute un comptoir garni. */
export function addCounter(
  scene: FurnitureScene,
  placement: Placement,
  width: number,
  height: number,
  goods: MarketGoods,
) {
  addPlacedPiece(scene, placement, {
    outlines: [boxPoints(0, 0, width, height)],
    rise: 0.9,
    draw: () => drawCounter(scene, width, height, goods),
  });
}

/** Ajoute une charrette garnie, brancards vers la gauche. */
export function addMarketCart(
  scene: FurnitureScene,
  placement: Placement,
  width: number,
  height: number,
  goods: MarketGoods,
) {
  const { pen } = scene,
    lightWood = shiftTone(pen.look.wood, 0.4);
  const draw = () => {
    for (const side of [-1, 1]) {
      drawShaft(pen, width / 2, side * (height / 2 - 0.9));
      drawWheel(pen, side, side * (height / 2 + 0.62));
    }
    drawCounter(scene, width, height, goods);
    for (const side of [-1, 1]) {
      const railY = side * (height / 2 - 0.18);
      pen.stroke([-width / 2, railY], [width / 2, railY], 0.55, pen.ink(), 0.002, 0.95);
      pen.stroke([-width / 2, railY], [width / 2, railY], 0.24, lightWood, 0.002, 0.95);
    }
  };
  addPlacedPiece(scene, placement, { outlines: [boxPoints(0, 0, width, height)], rise: 1.6, draw });
}

function drawShaft(pen: SacredPen, halfWidth: number, y: number) {
  const shaft: Point[] = [
    [-halfWidth + 0.4, y],
    [-halfWidth - 1.4, y * 0.9],
    [-halfWidth - 2.6, y * 0.72],
  ];
  strokeCurve(pen, shaft, 0.75);
  strokeCurve(pen, shaft, 0.36, shiftTone(pen.look.wood, 0.35));
}

function drawWheel(pen: SacredPen, side: number, y: number) {
  const wheel = boxPoints(WHEEL.x, y, WHEEL.width, WHEEL.thickness);
  pen.castShadow(wheel, 0.4);
  pen.fill(wheel, shiftTone(pen.look.wood, -0.12));
  for (const spokeX of WHEEL_SPOKES)
    pen.stroke([WHEEL.x + spokeX, y - 0.42], [WHEEL.x + spokeX, y + 0.42], 0.17, pen.ink(0.8));
  pen.outline(wheel, pen.look.outlineWidth * 0.52);
  pen.disc(WHEEL.x, y + side * 0.53, 0.32, pen.ink(), 8);
}

/** Ajoute un panier de fruits ; `fruitRank` choisit lesquels. */
export function addBasket(scene: FurnitureScene, x: number, y: number, radius: number, fruitRank: number) {
  const { pen, look } = scene,
    rim = roundPoints(0, 0, radius, 18);
  const draw = () => {
    pen.castShadow(rim, 0.6);
    pen.fill(rim, shiftTone(pen.look.wood, 0.3));
    for (let i = 0; i < BASKET_WEAVE; i++) {
      const angle = (i / BASKET_WEAVE) * 2 * Math.PI;
      pen.stroke(pointAround(0, 0, angle, radius * 0.74), pointAround(0, 0, angle + 0.14, radius), 0.16, pen.ink(0.85));
    }
    pen.disc(0, 0, radius * 0.74, pen.ink(0.8), 14);
    for (let i = 0; i < BASKET_FRUITS; i++) {
      const [fruitX, fruitY] = pointAround(0, 0, i * GOLDEN_ANGLE, radius * 0.5 * Math.sqrt(i / (BASKET_FRUITS - 1)));
      drawFruit(pen, fruitX, fruitY, radius * 0.23, look.fruits[fruitRank % look.fruits.length]);
    }
    pen.outline(rim, pen.look.outlineWidth * 0.5);
  };
  addPlacedPiece(scene, { x, y }, { outlines: [rim], rise: 0.7, draw });
}

/** Ajoute un tapis à franges, bordé de losanges ; `clothRank` choisit sa couleur. */
export function addRug(scene: FurnitureScene, x: number, y: number, width: number, height: number, clothRank: number) {
  const { pen, look } = scene,
    color = look.cloths[clothRank],
    rug = boxPoints(0, 0, width, height);
  const drawBand = (inset: number, lightness: number, outline: number) => {
    const band = boxPoints(0, 0, width - 2 * inset, height - 2 * inset);
    pen.fill(band, shiftTone(color, lightness));
    pen.outline(band, outline);
  };
  const draw = () => {
    pen.castShadow(rug, 0.25);
    for (const side of [-1, 1])
      for (let fringeY = 0.2 - height / 2; fringeY < height / 2; fringeY += FRINGE_STEP) {
        const tip: Point = [side * (width / 2 + 0.8), fringeY + pen.random(-0.12, 0.12)];
        pen.stroke([(side * width) / 2, fringeY], tip, 0.18, pen.ink(0.85), 0.1);
      }
    drawBand(0, 0.04, pen.look.outlineWidth * 0.55);
    drawBand(0.65, 0.36, 0.2);
    for (let diamondX = 1.2 - width / 2; diamondX < width / 2 - 0.6; diamondX += RUG_DIAMOND_STEP)
      for (const diamondY of [0.33 - height / 2, height / 2 - 0.33])
        pen.fill(roundPoints(diamondX, diamondY, 0.27, 4), shiftTone(look.canvas, 0.15));
    drawBand(1.05, -0.06, 0.18);
  };
  addPlacedPiece(scene, { x, y }, { draw });
}

/** Ajoute des marchandises posées à même le sol. */
export function addLaidGoods(
  scene: FurnitureScene,
  x: number,
  y: number,
  width: number,
  height: number,
  goods: MarketGoods,
) {
  addPlacedPiece(scene, { x, y }, { draw: () => DRAW_GOODS[goods](scene, width, height) });
}

/** Ajoute le coussin du marchand. */
export function addCushion(scene: FurnitureScene, x: number, y: number, clothRank: number) {
  const { pen, look } = scene;
  const draw = () => {
    drawVolume(pen, CUSHION, shiftTone(look.cloths[clothRank], 0.12), { outline: 0.5 });
    pen.stroke([-0.8, -0.6], [0.8, 0.6], 0.14, pen.ink(0.55), 0.1);
    pen.stroke([-0.8, 0.6], [0.8, -0.6], 0.14, pen.ink(0.55), 0.1);
    pen.disc(0, 0, 0.25, pen.accents.gold, 8);
  };
  addPlacedPiece(scene, { x, y }, { outlines: [CUSHION], rise: 0.4, draw });
}
