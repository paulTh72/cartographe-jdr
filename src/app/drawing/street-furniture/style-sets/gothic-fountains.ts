/**
 * gothic-fountains
 * Les deux fontaines de Brigandine : la grande, en rosace d'église autour d'une flèche, et la petite, à six pans et
 * contreforts.
 */
import { TAU } from '../../../core/constants.js';
import { type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround, pointBetween } from '../../trade-houses/hand-shapes.js';
import { addPlacedPiece, type FurnitureScene } from '../furniture-scene.js';
import { addSpouts, type BasinShape, addBasin, roundBasin, spoutsAround } from '../pieces/fountain-basins.js';
import { drawRimmedDisc, tubeOutline } from '../shape-tools.js';
import { drawStoneRing } from '../stonework.js';

/** Grande fontaine : rayon du bassin et nombre de pétales de la rosace. */
const ROSE_RADIUS = 18.4;
const ROSE_PETALS = 8;
/** Largeur des meneaux de la rosace. */
const TRACERY_WIDTH = 1.7;
/** Où commencent les rayons de la rosace, et où ils s'ouvrent en pétale. */
const MULLION_START = 5;
const PETAL_START = 11;
/** Bord d'un pétale, d'un rayon vers sa pointe : part de l'angle du pétale, puis distance au centre. */
const PETAL_SIDE: Point[] = [
  [0, PETAL_START],
  [0.06, 13.4],
  [0.25, 15.2],
];
const PETAL_TIP = 16.1;
/** Socle rond sous la flèche de la grande fontaine : dehors, puis dedans. */
const PLINTH_RADIUS = 6.2;
const PLINTH_HOLLOW = 4.4;
/** Petite fontaine : rayon du bassin et nombre de pans. */
const SMALL_RADIUS = 10;
const SMALL_SIDES = 6;
const STONES_PER_SIDE = 4;
/** Un contrefort, la pointe vers le dehors. */
const BUTTRESS: Point[] = [
  [-1.6, -1.3],
  [1.2, -1.3],
  [2.2, 0],
  [1.2, 1.3],
  [-1.6, 1.3],
];

/** Bassin à six pans, un coin en haut. */
const HEXAGONAL_BASIN: BasinShape = {
  outlineAt: (inset) => {
    const corners = roundPoints(0, 0, SMALL_RADIUS - inset, SMALL_SIDES, TAU / 12);
    return corners.flatMap((corner, i) =>
      Array.from({ length: STONES_PER_SIDE }, (_, stone) =>
        pointBetween(corner, corners[(i + 1) % SMALL_SIDES], stone / STONES_PER_SIDE),
      ),
    );
  },
  waterReach: 7.4,
  pointsPerBlock: 1,
};

/** Grande fontaine : l'eau brille entre les pétales d'une rosace. */
export function buildRoseFountain(scene: FurnitureScene) {
  addBasin(scene, roundBasin(ROSE_RADIUS), { rimWidth: 2.5 });
  scene.addDetail(() => drawRoseTracery(scene.pen));
  addSpouts(scene, spoutsAround(ROSE_PETALS, 4.6, 9.6, TAU / ROSE_PETALS / 2), 0.6);
  addPlinth(scene);
  addSpire(scene, 4, 8);
}

/** Petite fontaine à six pans : un contrefort à chaque coin, une flèche au milieu. */
export function buildSpireFountain(scene: FurnitureScene) {
  for (let side = 0; side < SMALL_SIDES; side++) addButtress(scene, (side / SMALL_SIDES + 1 / 12) * TAU);
  addBasin(scene, HEXAGONAL_BASIN, { rimWidth: 2.2 });
  addSpouts(scene, spoutsAround(SMALL_SIDES, 2.8, 5.4), 0.6);
  addSpire(scene, 3.5, SMALL_SIDES);
}

/** Les meneaux : d'abord tout le tour à l'encre, puis la pierre, pour que les croisements restent ouverts. */
function drawRoseTracery(pen: SacredPen) {
  drawTraceryPass(pen, TRACERY_WIDTH + pen.look.outlineWidth, pen.ink());
  drawTraceryPass(pen, TRACERY_WIDTH, shiftTone(pen.look.stone, 0.22));
  for (const [from, to] of spoutsAround(ROSE_PETALS, MULLION_START + 1, PETAL_START)) pen.detail(from, to, 1, 0.5);
}

function drawTraceryPass(pen: SacredPen, width: number, color: string) {
  for (let petal = 0; petal < ROSE_PETALS; petal++) {
    const angleAt = (share: number) => ((petal + share) / ROSE_PETALS) * TAU,
      thereSide = PETAL_SIDE.map(([share, reach]) => pointAround(0, 0, angleAt(share), reach)),
      backSide = PETAL_SIDE.map(([share, reach]) => pointAround(0, 0, angleAt(1 - share), reach)).reverse(),
      petalLine = [...thereSide, pointAround(0, 0, angleAt(0.5), PETAL_TIP), ...backSide];
    pen.stroke(pointAround(0, 0, angleAt(0), MULLION_START), thereSide[0], width, color, 0, 0.98);
    pen.fill(tubeOutline(petalLine.map(([x, y]) => [x, y, width / 2])), color);
  }
}

/** Le socle rond de la grande fontaine. */
function addPlinth(scene: FurnitureScene) {
  const { pen } = scene,
    outer = roundPoints(0, 0, PLINTH_RADIUS, 32),
    inner = roundPoints(0, 0, PLINTH_HOLLOW, 32);
  const draw = () => {
    pen.castShadow(outer, 1.2);
    drawStoneRing(pen, outer, inner, 2);
    pen.fill(inner, shiftTone(pen.look.stone, -0.3));
  };
  addPlacedPiece(scene, {}, { outlines: [outer], rise: 1.6, draw });
}

/** Une flèche de pierre vue du dessus : pans modelés par la lumière, arêtes, pinacles aux coins. */
function addSpire(scene: FurnitureScene, radius: number, sides: number) {
  const { pen } = scene,
    { stone } = pen.look,
    corners = roundPoints(0, 0, radius, sides, TAU / sides / 2);
  const draw = () => {
    pen.castShadow(corners, 1.8);
    corners.forEach((corner, i) => {
      const next = corners[(i + 1) % sides],
        [middleX, middleY] = pointBetween(corner, next, 0.5);
      pen.fill([[0, 0], corner, next], shiftTone(stone, 0.42 - 0.97 * pen.shadowOf(middleX, middleY)));
      pen.stroke([middleX * 0.35, middleY * 0.35], [middleX * 0.85, middleY * 0.85], 0.3, pen.ink(0.6), 0.03);
    });
    for (const [x, y] of corners) {
      pen.stroke([0, 0], [x, y], 0.45, pen.ink(), 0.01, 0.7);
      drawRimmedDisc(pen, x, y, radius * 0.13, 0.2, shiftTone(stone, 0.45));
    }
    pen.outline(corners);
    drawRimmedDisc(pen, 0, 0, radius * 0.17, 0.28, shiftTone(stone, 0.6));
  };
  addPlacedPiece(scene, {}, { outlines: [corners], rise: 2.8, draw });
}

/** Un contrefort au coin de la petite fontaine. */
function addButtress(scene: FurnitureScene, angle: number) {
  const { pen } = scene,
    [x, y] = pointAround(0, 0, angle, SMALL_RADIUS);
  const draw = () => {
    pen.castShadow(BUTTRESS, 1);
    pen.fill(BUTTRESS, shiftTone(pen.look.stone, 0.3));
    pen.outline(BUTTRESS, 0.45);
    pen.detail([-0.4, -1.2], [-0.4, 1.2], 1.2, 0.8);
  };
  addPlacedPiece(scene, { x, y, angle }, { draw });
}
