/**
 * fountains
 * Les cinq modèles de fontaine. Emprise à respecter : un cercle de rayon 11.
 */
import { yard } from '../../city-houses/house-parts.js';
import { boxPoints, type Point } from '../../city-houses/house-pen.js';
import { drawPaving } from '../../city-houses/yard-details.js';
import type { FurnitureScene } from '../furniture-scene.js';
import {
  addBasin,
  addBowl,
  addKnob,
  addSpouts,
  addWaterfall,
  longBasin,
  octagonalBasin,
  roundBasin,
  spoutsAround,
  starBasin,
} from '../pieces/fountain-basins.js';
import {
  addBronzeFish,
  addFountainWall,
  addLionMask,
  addLionPillar,
  addRockPile,
  addRockPond,
} from '../pieces/fountain-ornaments.js';
import { addGrassTufts, addWaterLilies } from '../pieces/greenery.js';
import { addBucket } from '../pieces/well-pieces.js';

/** Les trois gueules de l'abreuvoir, en x. */
const TROUGH_MASKS = [-4.6, 0, 4.6];

/** Une petite vasque festonnée déborde dans un grand bassin rond. */
export function buildTwoBowlFountain(scene: FurnitureScene) {
  addBasin(scene, roundBasin(10.4), { rimWidth: 1.9, hasGroove: true });
  addSpouts(scene, spoutsAround(8, 4.4, 6.6), 0.42);
  addBowl(scene, 4.7);
  addSpouts(scene, spoutsAround(6, 1.2, 2.6, 0.3), 0.36);
  addKnob(scene, 1.5);
}

/** Un pilier crache l'eau par quatre gueules de lion. */
export function buildFourLionFountain(scene: FurnitureScene) {
  addBasin(scene, octagonalBasin(10.6), { rimWidth: 1.9, hasGroove: true });
  addSpouts(scene, spoutsAround(4, 3.3, 6.2), 0.75);
  addLionPillar(scene);
}

/** Un poisson de bronze dans un bassin en étoile. */
export function buildFishFountain(scene: FurnitureScene) {
  const mouth: Point = [3.1, 3.4];
  addBasin(scene, starBasin(11), { rimWidth: 1.8, hasGroove: true });
  addBronzeFish(scene);
  addSpouts(
    scene,
    [
      [mouth, [4, 6.9]],
      [mouth, [1.2, 6.7]],
      [mouth, [6.4, 4.6]],
    ],
    0.6,
  );
}

/** Un abreuvoir en long contre son mur, pour les bêtes. */
export function buildTroughFountain(scene: FurnitureScene) {
  scene.add({
    outlines: [boxPoints(0, 1, 20.4, 15)],
    rise: 0,
    draw: () => drawPaving(scene.pen, yard('paving', 0, 1, 20.4, 15)),
  });
  addBasin(scene, longBasin(17.6, 9.6), { y: 1.6, rimWidth: 1.6, hasRipples: false });
  addFountainWall(scene, -5.4, 18, 3);
  for (const x of TROUGH_MASKS) addLionMask(scene, x, -3.9);
  addSpouts(
    scene,
    TROUGH_MASKS.map((x) => [
      [x, -2.7],
      [x, 0.6],
    ]),
    0.7,
  );
  addBucket(scene, -8, 7.6, 1.4);
  addBucket(scene, -5.2, 8, 1.15);
}

/** Une cascade tombe d'un tas de rochers dans un bassin aux nénuphars. */
export function buildRockFountain(scene: FurnitureScene) {
  const cascade = { x: -0.3, y: -2 };
  addGrassTufts(scene, [
    [-9.6, 4.5, 1.2],
    [9.4, -3, 1.2],
    [4.4, -9.2],
  ]);
  addRockPond(scene, 10);
  addWaterLilies(scene, [
    [5.2, 1.6, 1.35, true],
    [3.8, 4.6, 1.1],
    [-5.4, 2.8, 1.25],
    [-4.4, 5.2, 1, true],
  ]);
  addRockPile(scene, cascade, [
    [-3.6, -3.2, 1.8, -0.12],
    [1.8, -3.4, 1.9, -0.1],
    [-3.1, -0.6, 1.4, 0],
    [1.7, -0.9, 1.5, 0],
    [-1, -4, 2.1, 0.02],
    [-0.9, -2.2, 1.9, 0.12],
  ]);
  addWaterfall(scene, cascade);
  addGrassTufts(scene, [
    [8, 6.4, 1.1],
    [-6.4, 8.4, 1.1],
    [-8.6, -4.6],
  ]);
}
