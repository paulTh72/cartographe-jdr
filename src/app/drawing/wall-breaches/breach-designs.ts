/**
 * breach-designs
 * Les quatre brèches d'une muraille en ruine : mur écroulé, tour éventrée, brèche envahie par le lierre, brèche
 * barricadée. Chacune est dessinée du dessous au-dessus : poussière, fondations, bouts de mur, éboulis, puis ce qui la distingue.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import { drawBreachBush, drawGrassTuft, drawIvy } from './breach-plants.js';
import type { BreachScene } from './breach-scene.js';
import { drawBeam, drawNailedPlank, drawSpikedBeam, drawTrunkRow } from './breach-timber.js';
import { BREACH_HALF_LENGTH, type BrokenEnd, drawBrokenEnd, drawWholeWall } from './broken-wall.js';
import { layFooting, scatterStones, spreadDust, type StoneSpot } from './fallen-stones.js';
import { drawRuinedTower, TOWER_ALONG } from './ruined-tower.js';

/** Les bouts de mur cassés, un de chaque côté. */
const LEFT_END: BrokenEnd = { side: -1, standing: [21, 24, 22.5, 27, 25], footing: [12, 15.5, 11, 16, 13.5] };
const RIGHT_END: BrokenEnd = { side: 1, standing: [23, 20.5, 25, 22, 26], footing: [14, 10.5, 15, 12, 17] };

/** Une plante : sa place dans le repère de la brèche, et sa taille. */
type PlantSpot = [along: number, across: number, size: number];

/** Buissons et lierre de la vieille brèche. Le lierre s'arrête au bord du dessin : plus loin, le mur peut tourner. */
const OVERGROWN_BUSHES: PlantSpot[] = [
  [-12, -9, 4.6],
  [-17, -11, 3.2],
  [-9, 9, 3.6],
  [7, 11, 5],
  [13, 13, 3.5],
  [21, 12, 3],
  [2, -8, 2.8],
  [-1, 2, 2.6],
];
const IVY_STEMS: Point[][] = [
  [
    [-20, 6],
    [-26, 1],
    [-33, -2],
  ],
  [
    [-22, -6],
    [-29, -4],
    [-35, -7],
  ],
  [
    [19, 5],
    [25, 2],
    [30, -4],
  ],
  [
    [24, 7],
    [33, 5],
  ],
];

/** Pierres tombées des deux bouts : grosses au pied du mur, petites au milieu et au loin, surtout vers la campagne. */
function spilledFromEnds(scene: BreachScene, wallEnd: number, reach: number): () => StoneSpot {
  const { pen } = scene;
  return () => {
    const side = pen.random() < 0.5 ? -1 : 1,
      fromWall = pen.random() ** 1.4,
      direction = pen.random() < 0.7 ? 1 : -0.6,
      across = pen.jitter(9) + direction * pen.random() ** 1.3 * reach;
    return {
      along: side * (wallEnd - fromWall * (wallEnd + 2)) + pen.jitter(4),
      across,
      size: Math.max(0.12, 1 - fromWall * 0.55 - Math.abs(across) / (reach * 1.5)),
    };
  };
}

const plantTufts = (scene: BreachScene, spots: PlantSpot[]) =>
  spots.forEach(([along, across, scale]) => drawGrassTuft(scene.pen, scene.at(along, across), scale));

/** Mur écroulé : un large éboulis entre deux bouts de mur. */
function drawCollapsedWall(scene: BreachScene) {
  const { pen } = scene;
  spreadDust(scene, [
    [-13, 5, 17, 12],
    [13, 6, 18, 13],
    [0, 3, 14, 9],
  ]);
  layFooting(scene, -14, 15, 0.7);
  scatterStones(scene, 16, [0.6, 1.6], () => ({
    along: pen.jitter(70),
    across: pen.jitter(44) + 3,
    size: pen.random(),
  }));
  drawBrokenEnd(scene, LEFT_END);
  drawBrokenEnd(scene, RIGHT_END);
  scatterStones(scene, 62, [0.7, 4.1], spilledFromEnds(scene, 19, 14));
  plantTufts(scene, [
    [-29, 14, 0.8],
    [30, 15, 0.8],
    [4, -13, 0.8],
    [-6, 17, 0.8],
  ]);
}

/** Tour éventrée : le mur s'arrête sur une tour à moitié tombée, dont les pierres ont roulé vers la campagne. */
function drawGuttedTower(scene: BreachScene) {
  const { pen } = scene;
  spreadDust(scene, [
    [-12, 6, 19, 14],
    [12, 5, 16, 11],
  ]);
  layFooting(scene, 0, 15, 0.75);
  drawBrokenEnd(scene, RIGHT_END);
  pen.inside(
    scene.shape([
      [-BREACH_HALF_LENGTH, -20],
      [TOWER_ALONG, -20],
      [TOWER_ALONG, 20],
      [-BREACH_HALF_LENGTH, 20],
    ]),
    () => drawWholeWall(scene),
  );
  drawRuinedTower(scene);
  scatterStones(scene, 52, [0.7, 3.9], () => {
    const angle = -0.5 + pen.random() * 2.1,
      distance = 11.5 + pen.random() ** 1.6 * 16;
    return {
      along: TOWER_ALONG + Math.cos(angle) * distance,
      across: Math.sin(angle) * distance * 0.85,
      size: Math.max(0.12, 1 - (distance - 11) / 22),
    };
  });
  scatterStones(scene, 22, [0.7, 3.3], () => ({
    along: 18 - pen.random() ** 1.5 * 16,
    across: pen.jitter(22) + 4,
    size: pen.random() * 0.8,
  }));
  plantTufts(scene, [
    [-36, 13, 0.8],
    [28, 14, 0.8],
    [6, -14, 0.8],
  ]);
}

/** Vieille brèche : peu de pierres, du lierre sur les murs, des buissons au milieu. */
function drawOvergrownBreach(scene: BreachScene) {
  const { pen } = scene;
  spreadDust(scene, [[0, 3, 24, 9]]);
  layFooting(scene, -15, 16, 0.85);
  drawBrokenEnd(scene, { ...RIGHT_END, side: -1, footing: LEFT_END.footing });
  drawBrokenEnd(scene, { ...LEFT_END, side: 1, footing: RIGHT_END.footing });
  scatterStones(scene, 34, [0.6, 3.1], spilledFromEnds(scene, 18, 12));
  for (const stem of IVY_STEMS) drawIvy(pen, scene.points(stem));
  for (const [along, across, radius] of OVERGROWN_BUSHES) drawBreachBush(pen, scene.at(along, across), radius);
  plantTufts(scene, [
    [-24, 13, 1],
    [-3, 14, 0.9],
    [10, -9, 1],
    [-6, -2, 0.8],
    [8, 1, 0.9],
    [29, 14, 0.9],
    [-34, 11, 0.8],
  ]);
}

/** Brèche barricadée : des troncs dressés, étayés côté ville, et des chevaux de frise côté campagne. */
function drawBarricadedBreach(scene: BreachScene) {
  spreadDust(scene, [
    [-13, 5, 16, 11],
    [14, 6, 17, 12],
  ]);
  layFooting(scene, -13, 14, 0.6);
  drawBrokenEnd(scene, LEFT_END);
  drawBrokenEnd(scene, RIGHT_END);
  scatterStones(scene, 34, [0.7, 3.3], spilledFromEnds(scene, 19, 15));
  for (const along of [-11, -4, 5, 13]) drawBeam(scene, [along, -4.7], [along - 2.3, -13.5], 1.9);
  drawTrunkRow(scene, -19, 20);
  drawNailedPlank(scene, [-18.5, -3.7], [-0.4, -3.4]);
  drawNailedPlank(scene, [0.6, -3.4], [19.5, -3.8]);
  drawSpikedBeam(scene, -9, 14, 0.12);
  drawSpikedBeam(scene, 9, 15, -0.1);
  plantTufts(scene, [
    [-30, 14, 0.8],
    [30, 14, 0.8],
  ]);
}

/** Les brèches, dans l'ordre de la planche : le nombre `v` d'une brèche enregistrée choisit la sienne. */
export const BREACH_DESIGNS: ((scene: BreachScene) => void)[] = [
  drawCollapsedWall,
  drawGuttedTower,
  drawOvergrownBreach,
  drawBarricadedBreach,
];
