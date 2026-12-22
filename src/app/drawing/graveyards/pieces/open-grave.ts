/**
 * open-grave
 * La fosse ouverte : le cercueil au fond, la terre remuée à côté et la pelle du fossoyeur.
 */
import { boxPoints, type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { movedPoints, roughRound, strokeBar } from '../../trade-houses/hand-shapes.js';
import { IRON } from '../../trade-houses/trade-house-looks.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';

/** Mottes du tas de terre. */
const CLODS = 16;
const COFFIN: Point[] = [
  [0, -1.5],
  [0.55, -1.45],
  [0.8, -0.6],
  [0.5, 1.6],
  [-0.3, 1.6],
  [-0.6, -0.6],
  [-0.35, -1.45],
];
/** Ombre des bords de la fosse, en haut et à gauche. */
const PIT_SHADE: Point[] = [
  [-1.05, -1.8],
  [1.15, -1.8],
  [1.15, -1.35],
  [-0.6, -1.35],
  [-0.6, 2],
  [-1.05, 2],
];
const SHOVEL_BLADE: Point[] = [
  [-0.5, -0.5],
  [0.5, -0.5],
  [0.5, 0.4],
  [0, 0.95],
  [-0.5, 0.4],
];

/** Ajoute la fosse autour de (x, y), son tas de terre à droite. */
export function addOpenGrave(scene: TradeHouseScene, x: number, y: number) {
  const { pen } = scene,
    { soil } = scene.look.graveyard;
  scene.addDetail(() =>
    pen.placed(x, y, 0, () => {
      drawSoilHeap(pen, soil);
      drawPit(pen, soil);
      drawShovel(pen);
    }),
  );
}

function drawSoilHeap(pen: SacredPen, soil: string) {
  const heap = roughRound(pen, 2.7, 0.2, 1.35, 2.1, 18, 0.1);
  pen.castShadow(heap, 0.8);
  pen.fill(heap, soil);
  pen.inside(heap, () => {
    pen.fill(roughRound(pen, 2.4, -0.3, 0.8, 1.3, 12, 0.15), shiftTone(soil, 0.2));
    for (let i = 0; i < CLODS; i++) {
      const [clodX, clodY] = [2.7 + pen.random(-1.3, 1.3), pen.random(-2, 2)];
      pen.fill(roughRound(pen, clodX, clodY, 0.24, 0.19, 6, 0.2), shiftTone(soil, i % 2 ? -0.25 : 0.32));
    }
  });
  pen.outline(heap, pen.look.outlineWidth * 0.5);
}

function drawPit(pen: SacredPen, soil: string) {
  const edge = boxPoints(0, 0, 2.7, 4.3);
  pen.fill(edge, shiftTone(soil, -0.25));
  pen.outline(edge, pen.look.outlineWidth * 0.65);
  pen.fill(boxPoints(0.1, 0.12, 2.1, 3.7), shiftTone(soil, -0.72));
  pen.fill(COFFIN, shiftTone(pen.look.wood, -0.1));
  pen.detail([0.1, -1.1], [0.1, 1], 1.5, 0.9);
  pen.detail([-0.3, -0.6], [0.5, -0.6], 1.5, 0.9);
  pen.outline(COFFIN, 0.26);
  pen.fill(PIT_SHADE, pen.shade(0.55));
}

/** La pelle, posée sur le tas de terre. */
function drawShovel(pen: SacredPen) {
  const blade = movedPoints(SHOVEL_BLADE, 2, 2, 0.4);
  strokeBar(pen, [2.2, 1.6], [3.7, -1.9], 0.36, shiftTone(pen.look.wood, 0.3), 0.32);
  pen.fill(blade, shiftTone(IRON, 0.15));
  pen.outline(blade, 0.3);
}
