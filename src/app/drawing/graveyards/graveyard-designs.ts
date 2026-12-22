/**
 * graveyard-designs
 * Les cinq cimetières d'un plan de ville, les mêmes dans tous les styles de carte. Repère : centre de l'enclos, x vers
 * la droite, y vers le bas ; unités du plan de ville. Chacun est construit du sol vers le haut.
 */
import { TAU } from '../../core/constants.js';
import { boxPoints, type Point, roundPoints } from '../city-houses/house-pen.js';
import { pointAround } from '../trade-houses/hand-shapes.js';
import type { TradeHouseBuilder } from '../trade-houses/trade-house-builder.js';
import type { TradeHouseScene } from '../trade-houses/trade-house-scene.js';
import { addGraveyardWall, addLantern, addOpenGate, addPillar, addPostFence, addRailing } from './pieces/enclosure.js';
import { addCalvary, addRecumbentEffigy } from './pieces/grave-monuments.js';
import { addGravelPath, addLawn, addRubble, drawFlowers, drawTuft } from './pieces/grave-ground.js';
import { arcPoints, linePoints } from './pieces/grave-shapes.js';
import { addGrave, addMound, addSlab, addSmallGrave } from './pieces/graves.js';
import { addDeadTree, addGraveyardBush, addGraveyardTree } from './pieces/graveyard-plants.js';
import { addWoodenCross } from './pieces/headstones.js';
import { addMausoleum } from './pieces/mausoleum.js';
import { addOpenGrave } from './pieces/open-grave.js';

/** Demi-côtés d'un enclos rectangulaire. */
const SIDE = 9.8;
const FRONT = 8;
const CENTER: Point = [0, 0];
/** Longueur d'une tombe de la rangée du bas, coupée court par le muret. */
const SHORT_GRAVE = 2.1;

const addRectangularLawn = (scene: TradeHouseScene) => addLawn(scene, boxPoints(0, 0, 2 * SIDE, 2 * FRONT));

/** Un clos paroissial : huit tombes de part et d'autre d'un calvaire. */
export function buildCalvaryClose({ scene }: TradeHouseBuilder) {
  addRectangularLawn(scene);
  addGravelPath(scene, linePoints([0, FRONT + 0.6], [0, -1], 10), 2.6);
  addGravelPath(scene, linePoints([-8.4, 1.3], [8.4, 1.3], 14), 1.7);
  addGraveyardWall(scene, [-SIDE, -FRONT], [SIDE, -FRONT]);
  addGraveyardWall(scene, [-SIDE, -FRONT], [-SIDE, FRONT]);
  addGraveyardWall(scene, [SIDE, -FRONT], [SIDE, FRONT]);
  [-7.2, -3.9, 3.9, 7.2].forEach((x, i) => {
    addGrave(scene, x, -3.6, i, { hasFlowers: i === 1 });
    addGrave(scene, x, 4.9, i + 2, { length: SHORT_GRAVE, hasFlowers: i === 2 });
  });
  addCalvary(scene, 0, -1.6);
  addGraveyardWall(scene, [-SIDE, FRONT], [-2.6, FRONT]);
  addGraveyardWall(scene, [2.6, FRONT], [SIDE, FRONT]);
  for (const x of [-2.1, 2.1]) addPillar(scene, x, FRONT);
}

/** Cercle : rayon de l'enclos, demi-angle de l'entrée (en bas), pans du muret, tombes et leur distance au centre. */
const CIRCLE_RADIUS = 9.3;
const CIRCLE_GATE_ANGLE = 0.27;
const CIRCLE_SIDES = 20;
const CIRCLE_GRAVES = 9;
const CIRCLE_GRAVE_DISTANCE = 5.8;

/** Un enclos rond : les tombes rayonnent autour d'un grand arbre, stèle du côté du muret. */
export function buildTreeCircle({ scene }: TradeHouseBuilder) {
  const downwards = Math.PI / 2,
    { species, model } = scene.look.graveyard.circleTree,
    corners = arcPoints(
      CENTER,
      CIRCLE_RADIUS,
      downwards + CIRCLE_GATE_ANGLE,
      downwards + TAU - CIRCLE_GATE_ANGLE,
      CIRCLE_SIDES,
    );
  addLawn(scene, roundPoints(0, 0, CIRCLE_RADIUS, 40));
  addGravelPath(scene, linePoints([0, CIRCLE_RADIUS + 0.8], [0, 3], 5), 2.3);
  addGravelPath(scene, arcPoints(CENTER, 3.35, 0, TAU, 26), 1.5);
  for (let i = 1; i < corners.length; i++) addGraveyardWall(scene, corners[i - 1], corners[i], { overlap: 0.35 });
  for (let i = 0; i < CIRCLE_GRAVES; i++) {
    const angle = downwards + ((i + 1) / (CIRCLE_GRAVES + 1)) * TAU;
    addSmallGrave(scene, pointAround(0, 0, angle, CIRCLE_GRAVE_DISTANCE), angle + Math.PI / 2, i);
  }
  addGraveyardTree(scene, 0, -0.1, 0.35, species, model);
  for (const [x, y] of [corners[0], corners[CIRCLE_SIDES]]) addPillar(scene, x, y, 1.8);
}

/** Un mausolée derrière une grille, entre deux gisants. */
export function buildMausoleumGarden({ scene }: TradeHouseBuilder) {
  addRectangularLawn(scene);
  addGravelPath(scene, linePoints([0, FRONT + 0.6], [0, 1], 8), 3);
  addGravelPath(scene, linePoints([-8.6, 4.4], [8.6, 4.4], 14), 1.5);
  addRailing(scene, [-SIDE, -FRONT], [SIDE, -FRONT]);
  addRailing(scene, [-SIDE, -FRONT], [-SIDE, FRONT]);
  addRailing(scene, [SIDE, -FRONT], [SIDE, FRONT]);
  addMausoleum(scene, 0, -3);
  addRecumbentEffigy(scene, -7, -3.2, 'shield');
  addRecumbentEffigy(scene, 7, -3.2, 'sword');
  for (const x of [-7, 7]) addGraveyardBush(scene, x, 1.3, 0.27, 2);
  scene.addDetail(() => {
    for (const x of [-6.2, 6.2]) drawFlowers(scene, x, 6.2, 8, 2);
  });
  addRailing(scene, [-SIDE, FRONT], [-2.6, FRONT]);
  addRailing(scene, [2.6, FRONT], [SIDE, FRONT]);
  for (const x of [-SIDE, SIDE]) for (const y of [-FRONT, FRONT]) addPillar(scene, x, y, 1.9);
  addOpenGate(scene, -1.75, FRONT - 0.9, -1.85, 2.5);
  addOpenGate(scene, 1.75, FRONT - 0.9, -1.29, 2.5);
  for (const x of [-2.4, 2.4]) addPillar(scene, x, FRONT);
}

/** Le vieux cimetière : part de pierres moussues, et touffes d'herbes folles. */
const OLD_WALL = { mossShare: 0.4 };
const WILD_TUFTS: Point[] = [
  [-4.4, 1.6],
  [4.7, 6.3],
  [-8.2, -6],
  [8.4, 2.6],
  [-0.6, -6.2],
  [5.2, 2],
];

/** Un cimetière à l'abandon : muret éboulé, stèles de travers, herbes folles et arbre mort. */
export function buildOldGraveyard({ scene }: TradeHouseBuilder) {
  addRectangularLawn(scene);
  const footpath: Point[] = [
    [-2.4, 8.6],
    [-2, 6.6],
    [-1.2, 5],
    [-0.9, 3.2],
    [0.2, 1.6],
    [1.6, 0.8],
    [3.2, 0.7],
  ];
  addGravelPath(scene, footpath, 1.6);
  addGraveyardWall(scene, [-SIDE, -FRONT], [1.2, -FRONT], OLD_WALL);
  addGraveyardWall(scene, [5.6, -FRONT], [SIDE, -FRONT], OLD_WALL);
  addGraveyardWall(scene, [-SIDE, -FRONT], [-SIDE, 0.2], OLD_WALL);
  addGraveyardWall(scene, [-SIDE, 4.6], [-SIDE, FRONT], OLD_WALL);
  addGraveyardWall(scene, [SIDE, -FRONT], [SIDE, FRONT], OLD_WALL);
  addRubble(scene, 3.4, -7.6);
  addRubble(scene, -9.6, 2.5);
  addOldGraves(scene);
  for (const [x, y] of WILD_TUFTS)
    scene.addDetail(() => {
      drawTuft(scene.pen, x, y, 1.7);
      drawTuft(scene.pen, x + 0.9, y + 0.3, 1.3);
    });
  addGraveyardBush(scene, -8, 6.4, 0.25, 1);
  addDeadTree(scene, 5.9, -3.3, 0.5);
  addGraveyardWall(scene, [-SIDE, FRONT], [-3.8, FRONT], OLD_WALL);
  addGraveyardWall(scene, [-0.6, FRONT], [SIDE, FRONT], OLD_WALL);
}

/** Les tombes de travers du vieux cimetière, et une dalle renversée. */
function addOldGraves(scene: TradeHouseScene) {
  addGrave(scene, -6.6, -3.4, 0, { angle: -0.16, cover: 'slab', hasBrokenSlab: true, isMossy: true });
  addGrave(scene, -2.7, -3.8, 1, { angle: 0.13, cover: 'grass', isMossy: true });
  addGrave(scene, 1.2, -3.1, 2, { angle: -0.1, cover: 'grass', isCracked: true });
  addGrave(scene, -6.4, 4.4, 3, { angle: 0.18, length: 2.4, cover: 'grass', isMossy: true });
  addGrave(scene, 2.5, 4.3, 0, { angle: -0.2, length: 2.5, cover: 'slab', hasBrokenSlab: true, isCracked: true });
  addSlab(scene, { x: 7.1, y: 5.2, width: 2.2, length: 3.4, angle: 1.1 }, { stone: 1, isBroken: true });
}

/** Champ des croix, rangée du haut : place et penchant de chaque croix. */
const CROSS_ROW = [
  { x: -7.3, y: -3.7, angle: -0.05 },
  { x: -3.7, y: -3.5, angle: 0.08 },
  { x: 0, y: -3.8, angle: 0 },
  { x: 3.7, y: -3.55, angle: -0.09 },
  { x: 7.3, y: -3.7, angle: 0.05 },
];

/** Un pauvre champ de croix de bois, et une fosse ouverte. */
export function buildFieldOfCrosses({ scene }: TradeHouseBuilder) {
  addRectangularLawn(scene);
  addGravelPath(scene, linePoints([-SIDE, 1], [9, 1], 16), 1.9);
  addPostFence(scene, [-SIDE, -FRONT], [SIDE, -FRONT]);
  addPostFence(scene, [SIDE, -FRONT], [SIDE, FRONT]);
  addPostFence(scene, [-SIDE, -FRONT], [-SIDE, -0.8]);
  addPostFence(scene, [-SIDE, 2.8], [-SIDE, FRONT]);
  CROSS_ROW.forEach(({ x, y, angle }, i) => {
    const decoration = { hasStoneRing: i % 2 === 0, hasFlowers: i === 1 || i === 4 };
    addMound(scene, { x, y: y + 1.95, width: 2.5, length: 3.5 }, decoration);
    addWoodenCross(scene, x, y, angle);
  });
  addMound(scene, { x: -7.3, y: 6, width: 2.5, length: 2.3 }, { hasFlowers: true });
  addWoodenCross(scene, -7.3, 4.9, -0.07);
  addMound(scene, { x: -3.7, y: 6, width: 2.5, length: 2.3 }, { hasStoneRing: true });
  addWoodenCross(scene, -3.7, 4.9, 0.1);
  addOpenGrave(scene, 0.2, 4.9);
  addGraveyardTree(scene, 7, 5, 0.3, scene.look.graveyard.fieldTree, 1);
  addPostFence(scene, [-SIDE, FRONT], [SIDE, FRONT]);
  addLantern(scene, -SIDE, -0.8);
}
