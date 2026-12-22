/**
 * grave-monuments
 * Les grandes pièces d'un cimetière : le calvaire sur ses marches et les gisants. Le mausolée est dans mausoleum.ts.
 */
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';
import { mirrored } from './grave-shapes.js';

/** Marches du calvaire, à huit pans : rayon de chacune. */
const CALVARY_STEPS = [2.5, 1.75];
const CALVARY_STEPS_RISE = 0.6;
const CALVARY_CROSS_RISE = 2.4;
/** La croix, couchée vers le haut pour qu'on la reconnaisse ; son pied est au centre des marches. */
const CALVARY_CROSS = mirrored([
  [-0.6, 0.7],
  [-0.42, 0],
  [-0.42, -1.9],
  [-1.75, -1.9],
  [-1.75, -2.75],
  [-0.42, -2.75],
  [-0.42, -4.2],
]);

/** Ajoute un calvaire : une grande croix au milieu de ses marches. */
export function addCalvary(scene: TradeHouseScene, x: number, y: number) {
  const { pen, look } = scene,
    steps = CALVARY_STEPS.map((radius) => roundPoints(x, y, radius, 8, Math.PI / 8)),
    cross = CALVARY_CROSS.map(([dx, dy]): Point => [x + dx, y + dy]),
    color = look.graveyard.isRustic ? shiftTone(pen.look.wood, 0.15) : look.graveyard.stones[0];
  scene.add({ outlines: [steps[0]], rise: CALVARY_STEPS_RISE, draw: () => drawCalvarySteps(pen, x, y, steps) });
  scene.add({ outlines: [cross], rise: CALVARY_CROSS_RISE, draw: () => drawCalvaryCross(pen, x, y, cross, color) });
}

function drawCalvarySteps(pen: SacredPen, x: number, y: number, [lower, upper]: Point[][]) {
  const { stone, outlineWidth } = pen.look;
  pen.fill(lower, shiftTone(stone, -0.1));
  pen.shadeAcross(lower, x, y, 5, 5, 0.6);
  pen.outline(lower, outlineWidth * 0.75);
  lower.forEach((corner, i) => pen.detail(corner, upper[i], 1, 0.7));
  pen.fill(upper, shiftTone(stone, 0.12));
  pen.shadeAcross(upper, x, y, 5, 5, 0.6);
  pen.outline(upper, outlineWidth * 0.45);
}

function drawCalvaryCross(pen: SacredPen, x: number, y: number, cross: Point[], color: string) {
  const { outlineWidth } = pen.look,
    side = cross.map(([cornerX, cornerY]): Point => [cornerX - pen.light[0] * 0.4, cornerY]);
  pen.fill(side, shiftTone(color, -0.35));
  pen.outline(side, outlineWidth * 0.5);
  pen.fill(cross, shiftTone(color, 0.12));
  pen.shadeAcross(cross, x, y - 1.7, 3.6, 5, 0.9);
  pen.outline(cross, outlineWidth * 0.68);
  pen.stroke([x - 0.18, y + 0.2], [x - 0.18, y - 3.9], 0.17, shiftTone(color, 0.7), 0.01);
  pen.disc(x, y - 2.32, 0.46, pen.ink(), 12);
  pen.disc(x, y - 2.32, 0.31, pen.accents.gold, 10);
}

const EFFIGY_RISE = 1.1;
const EFFIGY_BODY = mirrored([
  [-0.75, 2.05],
  [-0.95, 0.3],
  [-1.05, -0.75],
  [-0.55, -1.15],
]);
const SHIELD: Point[] = [
  [-0.62, -0.6],
  [0.62, -0.6],
  [0.6, 0.3],
  [0, 1.05],
  [-0.6, 0.3],
];
/** Moitié droite de l'écu, de l'autre couleur. */
const SHIELD_HALF: Point[] = [[0, -0.6], SHIELD[1], SHIELD[2], SHIELD[3]];

/** Ajoute un gisant sur son tombeau, qui tient son écu ou son épée. */
export function addRecumbentEffigy(scene: TradeHouseScene, x: number, y: number, holds: 'shield' | 'sword') {
  const { pen } = scene,
    [stone] = scene.look.graveyard.stones,
    { outlineWidth } = pen.look,
    tomb = boxPoints(0, 0, 3.2, 5.6),
    lid = boxPoints(0, 0, 2.5, 4.9);
  const draw = () =>
    pen.placed(x, y, 0, () => {
      pen.fill(tomb, shiftTone(stone, -0.2));
      pen.outline(tomb, outlineWidth * 0.72);
      pen.fill(lid, shiftTone(stone, -0.04));
      pen.outline(lid, 0.2);
      pen.castShadow(EFFIGY_BODY, 0.4);
      pen.fill(EFFIGY_BODY, shiftTone(stone, 0.25));
      pen.disc(0, -1.65, 0.72, pen.ink(), 12);
      pen.disc(0, -1.65, 0.55, shiftTone(stone, 0.4), 12);
      pen.outline(EFFIGY_BODY, 0.34);
      if (holds === 'shield') drawShield(scene);
      else drawSword(pen);
      pen.shadeAcross(tomb, 0, 0, 3.2, 5.6, 0.8);
    });
  scene.add({ outlines: [boxPoints(x, y, 3.2, 5.6)], rise: EFFIGY_RISE, draw });
}

function drawShield({ pen, look }: TradeHouseScene) {
  const [first, second] = look.graveyard.flowers;
  pen.fill(SHIELD, first);
  pen.fill(SHIELD_HALF, second);
  pen.outline(SHIELD, 0.3);
}

function drawSword(pen: SacredPen) {
  const parts: [Point, Point][] = [
    [
      [0, -0.9],
      [0, 1.7],
    ],
    [
      [-0.5, -0.35],
      [0.5, -0.35],
    ],
  ];
  for (const [from, to] of parts) {
    pen.stroke(from, to, 0.42, pen.ink(), 0, 0.8);
    pen.stroke(from, to, 0.2, shiftTone(pen.accents.gold, 0.2), 0, 0.8);
  }
}
