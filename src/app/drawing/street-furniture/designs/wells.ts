/**
 * wells
 * Les cinq modèles de puits. Emprise à respecter : un cercle de rayon 7.
 */
import type { FurnitureScene } from '../furniture-scene.js';
import { addGrassTufts, addIvy, addLooseStones } from '../pieces/greenery.js';
import {
  addBucket,
  addLogFrame,
  addSmallRoof,
  addWellLid,
  addWellRim,
  addWellSweep,
  addWinch,
} from '../pieces/well-pieces.js';

/** Margelle ronde, treuil en travers et seau posé sur le bord. */
export function buildWinchWell(scene: FurnitureScene) {
  addWellRim(scene, { radius: 5.3, innerRadius: 3.1, blockCount: 13 });
  addWinch(scene, 0, 5);
  addBucket(scene, 1.2, 4.6, 1.25);
}

/** Un petit toit abrite l'arrière du puits. */
export function buildRoofedWell(scene: FurnitureScene) {
  addWellRim(scene, { radius: 5.4, innerRadius: 3.2, blockCount: 12 });
  addBucket(scene, -3.9, 4.4, 1.2);
  addWinch(scene, 0.9, 4.4);
  addSmallRoof(scene, -2.9, 12.6, 5.6);
}

/** Une perche à contrepoids descend le seau. */
export function buildSweepWell(scene: FurnitureScene) {
  addWellRim(scene, { x: 1.4, y: 0.8, radius: 4.5, innerRadius: 2.8, blockCount: 11 });
  addWellSweep(scene, 10.6, { x: -2.6, y: -2.4, angle: 0.62 });
  addBucket(scene, 2.9, 1.9, 1.25);
  addGrassTufts(scene, [
    [-5.4, 3.6],
    [-3.6, 5.4, 0.8],
  ]);
}

/** Cuvelage carré de rondins, couvercle entrouvert. */
export function buildLogWell(scene: FurnitureScene) {
  addLogFrame(scene, 9);
  addWellLid(scene, 6, { x: 1.9, y: -1.9, angle: 0.22 });
  addBucket(scene, -3.7, 3.8, 1.3);
  addGrassTufts(scene, [
    [-5.6, -3.4, 0.8],
    [4.4, 6, 0.9],
  ]);
}

/** Vieille margelle mangée par le lierre, pierres tombées autour. */
export function buildMossyWell(scene: FurnitureScene) {
  addGrassTufts(scene, [
    [-5.6, 1.5],
    [5.8, -1.2],
    [1.5, -5.4, 0.8],
  ]);
  addWellRim(scene, { radius: 5.2, innerRadius: 3.2, blockCount: 9, isRough: true });
  addLooseStones(scene, [
    [4.9, 4.3, 1.35],
    [2.9, 5.9, 0.95, 0.1],
    [-5.7, -3.2, 1],
  ]);
  addIvy(scene, 4.8, 2.3, 5, 26);
  addIvy(scene, 4.5, -0.5, 0.3, 8);
  addGrassTufts(scene, [
    [5.9, 6, 0.9],
    [-3.6, 6.2],
  ]);
}
