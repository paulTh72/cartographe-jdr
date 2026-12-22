/**
 * world-bridge-models
 * Les modèles de ponts de la carte du monde : leur nom, et le dessin d'un pont à l'angle de la route.
 */
import type { ShipPen } from '../ships/ship-pen.js';
import { BridgeScene } from './bridge-scene.js';
import {
  buildDrawbridge,
  buildFortified,
  buildGreatArches,
  buildHumpback,
  buildInhabited,
  buildRuin,
} from './stone-bridge-designs.js';
import { buildBones, buildCovered, buildLogs, buildPontoons, buildRope, buildTrestle } from './wood-bridge-designs.js';

/** Un modèle de pont : son nom affiché, et la fonction qui ajoute ses pièces à la scène. */
export interface WorldBridgeModel {
  name: string;
  build: (scene: BridgeScene) => void;
}

export const WORLD_BRIDGE_MODELS: WorldBridgeModel[] = [
  { name: "Dos d'âne", build: buildHumpback },
  { name: 'Grandes arches', build: buildGreatArches },
  { name: 'Pont fortifié', build: buildFortified },
  { name: 'Pont habité', build: buildInhabited },
  { name: 'Pont-levis', build: buildDrawbridge },
  { name: 'Pont en ruine', build: buildRuin },
  { name: "Troncs d'arbres", build: buildLogs },
  { name: 'Bois sur chevalets', build: buildTrestle },
  { name: 'Pont couvert', build: buildCovered },
  { name: 'Pont suspendu', build: buildRope },
  { name: 'Pont de bateaux', build: buildPontoons },
  { name: 'Ossements de dragon', build: buildBones },
];

/** Dessine un pont centré sur l'origine : `angle` est celui de la route, `halfLength` sa demi-longueur. */
export function drawWorldBridgeModel(pen: ShipPen, model: WorldBridgeModel, angle: number, halfLength: number) {
  const scene = new BridgeScene(pen, angle, halfLength);
  model.build(scene);
  scene.draw();
}
