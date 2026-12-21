/**
 * sea-lighthouses
 * Les trois phares de mer, dessinés une fois pour toutes :
 *  - le phare du récif : tour blanche à bandes rouges sur un rocher, lanterne vitrée sous un dôme ;
 *  - la tour de granit : fût de pierre évasé, battu par les vagues, lanterne vitrée ;
 *  - le phare sur pilotis : cabane de bois sur des pieux croisés, avec son échelle.
 */
import { drawHatches, fillFace, insidePolygon, penStroke, type Point } from '../countryside/countryside-brush.js';
import { createVariantRandom } from '../grass/grass-brush.js';
import {
  fillPolygonFlat,
  HATCH_WIDTH,
  OUTLINE_WIDTH,
  type LighthouseTones,
  inkBeam,
  inkBeams,
  inkOutline,
} from './lighthouse-brush.js';
import { drawRock, drawSplash, drawSurf, type RockShape } from './lighthouse-ground.js';
import {
  drawDomeRoof,
  drawGallery,
  drawGlassRoom,
  drawLight,
  drawPointedRoof,
  drawRailing,
} from './lighthouse-lantern.js';
import { drawRoundTower, drawTowerDoor, drawTowerWindow, type TowerShape } from './lighthouse-tower.js';

/** Graine figée de chaque phare : ses pierres sont toujours les mêmes. */
const REEF_SEED = 9101;
const GRANITE_SEED = 9202;
/** Les rochers du récif : le petit à droite, derrière, puis le grand qui porte la tour. */
const REEF_ROCKS: RockShape[] = [
  {
    outline: [
      [4, 9.6],
      [9.4, 9.2],
      [8.2, 6.6],
      [6.4, 5.6],
      [4.4, 6.6],
    ],
    ridge: [
      [6.4, 5.6],
      [6.8, 7.4],
      [6.4, 9.6],
    ],
  },
  {
    outline: [
      [-8.6, 9.4],
      [-7.4, 6.6],
      [-5.6, 6],
      [-4.4, 4.2],
      [-1, 3.6],
      [3.6, 4],
      [5.2, 6.2],
      [6.2, 9.6],
      [-1, 10.6],
    ],
    ridge: [
      [1.6, 3.6],
      [2.2, 6],
      [1.4, 8.2],
      [2, 10.6],
    ],
  },
];
/** Le rocher à fleur d'eau au pied de la tour de granit. */
const GRANITE_ROCK: RockShape = {
  outline: [
    [-7.6, 9.2],
    [-6.6, 6.9],
    [-4.6, 6.4],
    [-3, 8],
    [-2.6, 9.8],
  ],
  ridge: [
    [-4.6, 6.4],
    [-4.9, 8],
    [-4.4, 9.8],
  ],
};

/** Le phare du récif. */
function drawReefLighthouse(c: CanvasRenderingContext2D, tones: LighthouseTones) {
  const random = createVariantRandom(REEF_SEED);
  const tower: TowerShape = {
    x: 0,
    baseY: 5.4,
    topY: -8,
    baseHalfWidth: 3.5,
    topHalfWidth: 2.1,
    flare: 1.3,
    material: tones.wall,
    bands: [
      [0.2, 0.42],
      [0.64, 0.85],
    ],
    courses: 0,
  };
  drawLight(c, tones, 0, -10.6, 10);
  drawSurf(c, tones, 0, 8.6, 10.5);
  for (const rock of REEF_ROCKS) drawRock(c, tones, rock);
  drawRoundTower(c, tones, random, tower);
  drawTowerDoor(c, tones, -0.8, 6, 0.75, 2.2);
  drawTowerWindow(c, tones, -0.5, 0.2);
  drawTowerWindow(c, tones, 0.2, -3.6);
  drawGallery(c, tones, 0, -8.4, 3.3, tones.stone);
  drawGlassRoom(c, tones, 0, -8.4, 1.8, 3.6);
  drawRailing(c, tones, 0, -8.4, 3.2);
  drawDomeRoof(c, tones, 0, -12, 2.2, 2.2, tones.band);
}

/** La tour de granit. */
function drawGraniteLighthouse(c: CanvasRenderingContext2D, tones: LighthouseTones) {
  const random = createVariantRandom(GRANITE_SEED);
  drawLight(c, tones, 0, -12.4, 9.5);
  drawSurf(c, tones, 0, 8.4, 9);
  drawRock(c, tones, GRANITE_ROCK);
  drawRoundTower(c, tones, random, {
    x: 0,
    baseY: 8.6,
    topY: -9.6,
    baseHalfWidth: 4.9,
    topHalfWidth: 2,
    flare: 2.6,
    material: tones.stone,
    courses: 12,
  });
  drawTowerDoor(c, tones, -0.7, 5.2, 0.7, 2.1);
  for (const [x, y] of [
    [-0.4, 0.4],
    [0.2, -4.4],
  ])
    drawTowerWindow(c, tones, x, y);
  drawSplash(c, tones, -4.6, 8.8, 1.15, 1);
  drawSplash(c, tones, 4.4, 9, 0.9, -1);
  drawGallery(c, tones, 0, -10, 3, tones.stone);
  drawGlassRoom(c, tones, 0, -10, 1.6, 3.4);
  drawRailing(c, tones, 0, -10, 2.9);
  drawDomeRoof(c, tones, 0, -13.4, 2, 1.7, tones.stone);
}

/** Le phare sur pilotis. */
function drawStiltLighthouse(c: CanvasRenderingContext2D, tones: LighthouseTones) {
  drawLight(c, tones, 0, -9.4, 9.5);
  drawSurf(c, tones, 0, 8.6, 7.6);
  drawStilts(c, tones);
  drawStiltCabin(c, tones);
  drawGallery(c, tones, 0.3, -7.2, 3.2, tones.wood);
  drawGlassRoom(c, tones, 0.3, -7.2, 1.9, 3.6);
  drawRailing(c, tones, 0.3, -7.2, 3.1);
  drawPointedRoof(c, tones, 0.3, -10.8, 2.9, 3.6, tones.tile);
}

/** Les pieux, leurs croix et l'échelle qui monte à la cabane. */
function drawStilts(c: CanvasRenderingContext2D, tones: LighthouseTones) {
  const legs: [Point, Point][] = [
    [
      [-2, 0],
      [-3, 8.4],
    ],
    [
      [3.2, 0],
      [4.2, 8.2],
    ],
    [
      [-3.4, 0],
      [-5.4, 9.4],
    ],
    [
      [1.4, 0],
      [1.8, 9.8],
    ],
    [
      [4.6, 0],
      [6, 9.2],
    ],
  ];
  const braces = [
    [-3.7, 1.2, 1.6, 8],
    [1.5, 1.4, -4.9, 7.4],
    [1.6, 1.4, 5.6, 7.6],
    [4.8, 1.2, 1.8, 7.8],
  ];
  inkBeams(c, braces, 0.42, tones.beam);
  for (const [top, foot] of legs) {
    inkBeam(c, top, foot, 1.05, tones.ink);
    inkBeam(c, [top[0] - 0.1, top[1]], [foot[0] - 0.1, foot[1] - 0.3], 0.5, tones.wood[1]);
  }
  const rungs: number[][] = [];
  for (let y = 1; y < 9; y += 1.1) rungs.push([-1.6, y, 0, y + 0.05]);
  inkBeams(c, [[-1.7, 0.6, -1.8, 9.4], [0.1, 0.6, 0.1, 9.5], ...rungs], 0.3, tones.ink);
}

/** La cabane de planches et son plancher débordant. */
function drawStiltCabin(c: CanvasRenderingContext2D, tones: LighthouseTones) {
  drawCabinWalls(c, tones);
  const deck: Point[] = [
    [-4.8, 0],
    [5.4, 0],
    [5.6, 0.9],
    [-4.6, 0.9],
  ];
  fillFace(c, tones, deck, tones.wood[0]);
  drawHatches(
    c,
    [-3, -1, 1, 3].map((x) => [x, 0, x + 0.1, 0.9]),
    HATCH_WIDTH,
    tones.ink,
  );
  inkOutline(c, tones, deck, OUTLINE_WIDTH);
}

/** Les murs de la cabane : face éclairée, flanc à l'ombre, ombre du toit, planches, porte et fenêtre. */
function drawCabinWalls(c: CanvasRenderingContext2D, tones: LighthouseTones) {
  const front: Point[] = [
      [-3.6, 0],
      [2.4, 0],
      [2.4, -6],
      [-3.2, -6],
    ],
    side: Point[] = [
      [2.4, 0],
      [4.6, -0.8],
      [4.2, -6.2],
      [2.4, -6],
    ],
    planks: number[][] = [];
  for (let x = -3; x < 5; x += 0.8) planks.push([x, 0.2, x + 0.1, -6.2]);
  fillFace(c, tones, side, tones.wood[2]);
  fillFace(c, tones, front, tones.wood[1]);
  insidePolygon(c, front, () => {
    fillPolygonFlat(
      c,
      [
        [-3.6, -6],
        [2.4, -6],
        [2.4, -5],
        [-3.4, -5],
      ],
      tones.wood[2],
    );
    penStroke(c, [-3, -4.8], [-3.2, -0.4], 0.5, tones.wood[0]);
  });
  drawHatches(c, planks, HATCH_WIDTH, tones.hatch);
  drawTowerDoor(c, tones, -0.8, 0, 0.8, 2.9);
  drawTowerWindow(c, tones, 1.4, -2);
  inkOutline(c, tones, front, OUTLINE_WIDTH);
  inkOutline(c, tones, side, OUTLINE_WIDTH);
}

/** Les trois phares de mer, dans l'ordre de la planche. */
export const SEA_LIGHTHOUSE_VARIANTS = [drawReefLighthouse, drawGraniteLighthouse, drawStiltLighthouse];
