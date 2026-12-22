/**
 * tent-fittings
 * Ce qui tient et décore une tente : haubans et piquets, perches, pommeaux dorés et fanions. L'ombre de la tente aussi.
 */
import { type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround, strokeBar } from '../hand-shapes.js';
import type { TradeHouseScene } from '../trade-house-scene.js';

/** Un hauban, de la toile à son piquet. */
export type GuyRope = [from: Point, to: Point];

/** Ajoute l'ombre d'une tente, dont la toile se dessine à part. */
export function addTentShadow(scene: TradeHouseScene, outline: Point[], rise: number) {
  scene.add({ outlines: [outline], rise, draw: () => {} });
}

/** Ajoute les haubans, chacun avec son ombre et son piquet penché. */
export function addGuyRopes(scene: TradeHouseScene, ropes: GuyRope[]) {
  const { pen, look } = scene;
  scene.addDetail(() => {
    for (const [from, to] of ropes) {
      const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
      pen.stroke([from[0] - pen.light[0] * 0.45, from[1] - pen.light[1] * 0.45], to, 0.2, pen.shade(0.25), 0.02, 0.9);
      pen.stroke(from, to, 0.27, pen.ink(0.95), 0.02, 0.9);
      pen.stroke(from, to, 0.1, shiftTone(look.straw, 0.35), 0.02, 0.9);
      drawPeg(pen, to, angle + 0.5);
    }
  });
}

function drawPeg(pen: SacredPen, [x, y]: Point, angle: number) {
  const color = shiftTone(pen.look.wood, 0.25);
  strokeBar(pen, pointAround(x, y, angle, -0.15), pointAround(x, y, angle, 0.7), 0.32, color, 0.28);
}

/** Une perche de bois clair. */
export function drawPole(pen: SacredPen, from: Point, to: Point, width: number) {
  strokeBar(pen, from, to, width, shiftTone(pen.look.wood, 0.28), 0.34);
}

/** Un pommeau doré au sommet d'un mât. */
export function drawKnob(pen: SacredPen, x: number, y: number, radius: number) {
  const { gold } = pen.accents;
  pen.disc(x - pen.light[0] * 0.5, y - pen.light[1] * 0.5, radius, pen.shade(0.3), 12);
  pen.disc(x, y, radius, pen.ink(), 14);
  pen.disc(x, y, radius * 0.66, gold, 12);
  pen.disc(x - 0.12, y - 0.12, radius * 0.25, shiftTone(gold, 0.6), 7);
}

/** Un fanion qui flotte dans le vent, du mât vers l'angle donné. */
export function drawPennant(pen: SacredPen, x: number, y: number, angle: number, color: string, length: number) {
  const pennant: Point[] = [
    [0, -0.75],
    [length * 0.35, -0.8],
    [length * 0.7, -0.5],
    [length, 0.05],
    [length * 0.7, 0.35],
    [length * 0.35, 0.6],
    [0, 0.7],
  ];
  pen.placed(x, y, angle, () => {
    pen.castShadow(pennant, 1.3);
    pen.fill(pennant, color);
    pen.stroke([length * 0.3, -0.7], [length * 0.38, 0.4], 0.45, pen.shade(0.2), 0.1);
    pen.stroke([length * 0.6, -0.4], [length * 0.62, 0.25], 0.14, pen.ink(0.6), 0.1);
    pen.stroke([0.4, 0], [length * 0.75, 0], 0.2, shiftTone(color, 0.4), 0.05);
    pen.outline(pennant, pen.look.outlineWidth * 0.5);
  });
}
