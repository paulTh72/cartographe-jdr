/**
 * cannon-fountain
 * La petite fontaine de Pirate : un vieux canon sur son affût crache l'eau dans un bassin rond, ses boulets à côté.
 */
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import { addPlacedPiece, type FurnitureScene } from '../furniture-scene.js';
import { addBasin, addSpouts, roundBasin } from '../pieces/fountain-basins.js';
import { drawRimmedDisc } from '../shape-tools.js';

/** L'affût et ses quatre roues. */
const CARRIAGE = boxPoints(0, -6.8, 5.4, 7);
const WHEEL_X = 3.2;
const WHEEL_ROWS = [-9, -4.8];
/** Le canon, culasse en haut, bouche vers l'eau ; et ses cercles de renfort, en y. */
const BARREL: Point[] = [
  [-1.9, -10.6],
  [1.9, -10.6],
  [1.45, -0.6],
  [1.85, -0.5],
  [1.85, 0.6],
  [-1.85, 0.6],
  [-1.85, -0.5],
  [-1.45, -0.6],
];
const BARREL_BANDS = [-8.6, -5.4, -2.6];
const CANNONBALLS: Point[] = [
  [8.2, -8],
  [10.2, -8],
  [9.2, -9.7],
];
/** Le métal est plus foncé que le bronze du style. */
const IRON_DARKENING = -0.45;

/** Construit la fontaine au canon. */
export function buildCannonFountain(scene: FurnitureScene) {
  addBasin(scene, roundBasin(9.6), { y: 1, rimWidth: 1.9, hasGroove: true });
  addPlacedPiece(scene, {}, { outlines: [CARRIAGE], rise: 1.4, draw: () => drawCarriage(scene) });
  addPlacedPiece(scene, {}, { outlines: [BARREL], rise: 1.8, draw: () => drawBarrel(scene) });
  addSpouts(
    scene,
    [
      [
        [0, 0.7],
        [0, 6],
      ],
      [
        [-0.6, 0.7],
        [-2, 5],
      ],
      [
        [0.6, 0.7],
        [2, 5],
      ],
    ],
    1,
  );
  scene.addDetail(() => drawCannonballs(scene));
}

function drawCarriage({ pen }: FurnitureScene) {
  const { wood } = pen.look;
  for (const side of [-1, 1])
    for (const y of WHEEL_ROWS) {
      const wheel = boxPoints(side * WHEEL_X, y, 1.3, 2.3);
      pen.castShadow(wheel, 0.6);
      pen.fill(wheel, shiftTone(wood, -0.1));
      pen.outline(wheel, 0.4);
    }
  pen.castShadow(CARRIAGE, 1);
  pen.fill(CARRIAGE, shiftTone(wood, 0.15));
  pen.outline(CARRIAGE, 0.45);
}

function drawBarrel({ pen, look }: FurnitureScene) {
  const iron = shiftTone(look.bronze, IRON_DARKENING);
  drawRimmedDisc(pen, 0, -11.4, 0.75, 0.32, iron);
  pen.castShadow(BARREL, 1.3);
  pen.fill(BARREL, iron);
  pen.stroke([-0.75, -10], [-0.6, 0.2], 0.6, shiftTone(look.bronze, 0.25), 0, 0.8);
  for (const y of BARREL_BANDS) pen.stroke([-1.8, y], [1.8, y], 0.42, pen.ink(), 0, 0.95);
  pen.outline(BARREL, 0.5);
}

function drawCannonballs({ pen, look }: FurnitureScene) {
  for (const [x, y] of CANNONBALLS) {
    pen.castShadow(roundPoints(x, y, 1, 12), 0.7);
    drawRimmedDisc(pen, x, y, 0.92, 0.22, shiftTone(look.bronze, IRON_DARKENING));
    pen.disc(x - 0.3, y - 0.35, 0.26, shiftTone(look.bronze, 0.4), 8);
  }
}
