/**
 * camps
 * La tente de peaux et le bivouac d'un plan de ville. Les tentes de toile fermées sont dans tents.ts.
 */
import { TAU } from '../../../core/constants.js';
import { type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround } from '../hand-shapes.js';
import { addBedroll, addCampfire, addSeatLog, addTroddenGround } from '../pieces/campsite.js';
import { addBigSack, drawRope } from '../pieces/goods-wrapping.js';
import { curvedHem, drawClothPanel, drawOpenFlap, drawSeam } from '../pieces/tent-cloth.js';
import { addGuyRopes, addTentShadow, drawKnob, drawPole } from '../pieces/tent-fittings.js';
import type { TradeHouseBuilder } from '../trade-house-builder.js';
import type { TradeHouseScene } from '../trade-house-scene.js';
import { patchesOf } from './tents.js';

const CENTER: Point = [0, 0];

/** Tente de peaux : son rayon, et pour chaque peau l'écart de son coin à ce rayon et sa nuance. */
const HIDE_RADIUS = 7.7;
const HIDE_CORNERS = [1, 0.95, 1.03, 0.97, 1.02, 0.94, 1.04, 0.98, 1];
const HIDE_TONES = [-0.12, 0.14, -0.02, 0.22, 0.04, -0.16, 0.12, 0, 0.18];
const HIDE_COUNT = HIDE_CORNERS.length;
const FIRST_HIDE_ANGLE = Math.PI / 2 + Math.PI / HIDE_COUNT;
/** Taches du pelage : direction, distance au sommet et rayon. */
const HIDE_SPOTS = [
  [0.2, 5.2, 1],
  [2.9, 4.9, 1.2],
  [4.4, 5.4, 0.9],
  [5.4, 4.6, 0.8],
];
/** Bivouac : demi-largeur de la toile, son bord au sol et son bord relevé. */
const SHELTER_REACH = 6.8;
const SHELTER_BACK = -7.4;
const SHELTER_FRONT = -1;

const hideAngle = (rank: number): number => (rank / HIDE_COUNT) * TAU + FIRST_HIDE_ANGLE;
const hideCorner = (rank: number): Point =>
  pointAround(0, 0, hideAngle(rank), HIDE_RADIUS * HIDE_CORNERS[rank % HIDE_COUNT]);

/** Une tente de peaux cousues sur des perches croisées, tenue au sol par des pierres. */
export function buildHideTent({ scene }: TradeHouseBuilder) {
  const corners = Array.from({ length: HIDE_COUNT }, (_, i) => hideCorner(i));
  addTroddenGround(scene, 0, 8, 3, 1.5);
  addTentShadow(scene, corners, 3.6);
  scene.addDetail(() => {
    const { pen, look } = scene,
      { hide } = look.goods;
    corners.forEach((corner, i) => drawAnchorStone(pen, corner, i));
    corners.forEach((corner, i) =>
      drawClothPanel(pen, {
        top: [CENTER],
        hem: curvedHem(corner, hideCorner(i + 1), CENTER, 0.55),
        color: shiftTone(hide, HIDE_TONES[i]),
        folds: 3,
      }),
    );
    for (const corner of corners) drawLacedSeam(pen, corner);
    for (const [angle, distance, radius] of HIDE_SPOTS) {
      const [x, y] = pointAround(0, 0, angle, distance),
        spot = Array.from({ length: 12 }, (_, i) => pointAround(x, y, (i / 12) * TAU, radius * pen.random(0.65, 1.1)));
      pen.fill(spot, shiftTone(hide, -0.28));
    }
    drawPaintedMarks(scene);
    drawHideEntrance(scene);
    drawSmokeHole(pen);
  });
}

/** Une pierre et la corde qui retient le coin d'une peau. */
function drawAnchorStone(pen: SacredPen, corner: Point, rank: number) {
  const place = pointAround(0, 0, hideAngle(rank), HIDE_RADIUS + 1),
    stone = roundPoints(...place, 0.62, 8, rank);
  pen.castShadow(stone, 0.4);
  pen.fill(stone, shiftTone(pen.look.stone, pen.random(-0.2, 0.1)));
  pen.outline(stone, 0.26);
  pen.stroke(corner, place, 0.24, pen.ink(0.9), 0);
}

/** La couture entre deux peaux, lacée à gros points. */
function drawLacedSeam(pen: SacredPen, corner: Point) {
  const angle = Math.atan2(corner[1], corner[0]);
  pen.stroke(CENTER, corner, 0.24, pen.ink(0.95), 0.02, 0.8);
  for (let distance = 2.2; distance < HIDE_RADIUS - 0.6; distance += 0.75) {
    const [x, y] = pointAround(0, 0, angle, distance);
    pen.stroke(pointAround(x, y, angle + 1.35, -0.42), pointAround(x, y, angle + 1.35, 0.42), 0.17, pen.ink(0.85), 0);
  }
}

/** Un chevron peint sur chaque peau, sauf celle de l'entrée. */
function drawPaintedMarks({ pen, look }: TradeHouseScene) {
  for (let i = 0; i < HIDE_COUNT - 1; i++) {
    const start = hideAngle(i + 0.25),
      tip = pointAround(0, 0, start + 0.17, 3.8);
    pen.stroke(pointAround(0, 0, start, 3.1), tip, 0.34, look.goods.tentTrim, 0, 0.8);
    pen.stroke(tip, pointAround(0, 0, start + 0.35, 3.1), 0.34, look.goods.tentTrim, 0, 0.8);
  }
}

function drawHideEntrance({ pen, look }: TradeHouseScene) {
  const door: Point[] = [
    [0, 2.4],
    [1.7, 7],
    [-1.7, 7],
  ];
  pen.fill(door, pen.ink(0.88));
  for (const sign of [-1, 1]) {
    const flap: Point[] = [
      [0, 2.3],
      [sign * 0.9, 4.8],
      [sign * 1.3, 7.3],
      [sign * 2.9, 7.1],
      [sign * 1.9, 4.6],
    ];
    drawOpenFlap(
      pen,
      flap,
      shiftTone(look.goods.hide, 0.26),
      [
        [sign * 0.5, 3.4],
        [sign * 1.9, 6.9],
      ],
      0.52,
    );
  }
}

/** Le trou de fumée, et les perches liées qui en sortent. */
function drawSmokeHole(pen: SacredPen) {
  pen.disc(0, 0, 1.45, pen.ink(), 16);
  pen.disc(0.1, 0.1, 1.1, pen.shade(0.9), 14);
  for (const angle of [0.3, 1.1, 1.9, 2.7])
    drawPole(pen, pointAround(0, 0, angle, -2.5), pointAround(0, 0, angle + 0.08, 2.4), 0.42);
  drawRope(pen, [-0.75, -0.3], [0.75, 0.35], 0.42);
}

/** Une toile tendue en appentis au-dessus de trois couchages, devant un feu. */
export function buildBivouac({ scene }: TradeHouseBuilder) {
  const { tentTrim, secondTrim, hide } = scene.look.goods,
    [reach, back, front] = [SHELTER_REACH, SHELTER_BACK, SHELTER_FRONT];
  addTroddenGround(scene, 0.4, 3.6, 8.2, 4.9);
  addBedroll(scene, { x: -3.4, y: 0.7, angle: Math.PI / 2, width: 2.2, length: 5.2 }, tentTrim);
  addBedroll(scene, { x: 0.2, y: 0.8, angle: Math.PI / 2 + 0.07, width: 2.2, length: 5.2 }, secondTrim);
  addBedroll(scene, { x: 3.8, y: 0.7, angle: Math.PI / 2 - 0.05, width: 2.2, length: 5.2 }, hide);
  addGuyRopes(scene, [
    [
      [-reach, back],
      [-reach - 1.5, back - 1.1],
    ],
    [
      [reach, back],
      [reach + 1.5, back - 1.1],
    ],
    [
      [-reach, front],
      [-reach - 2, front + 2.4],
    ],
    [
      [reach, front],
      [reach + 2, front + 2.4],
    ],
  ]);
  addTentShadow(
    scene,
    [
      [-reach, back],
      [reach, back],
      [reach, front],
      [-reach, front],
    ],
    2.2,
  );
  scene.addDetail(() => drawShelterCloth(scene));
  addCampfire(scene, -1.2, 6.4, 1.7);
  addSeatLog(scene, 4.2, 6.3, -0.5);
  addBigSack(scene, -6, 5.2, 2.2, 1.15);
}

function drawShelterCloth(scene: TradeHouseScene) {
  const { pen, look } = scene,
    { tentCloth, secondTrim, hasPatches } = look.goods,
    [reach, back, front] = [SHELTER_REACH, SHELTER_BACK, SHELTER_FRONT],
    middle: Point = [0, back - 0.2];
  drawClothPanel(pen, {
    top: [
      [-reach, front],
      [reach, front],
    ],
    hem: [
      ...curvedHem([-reach, back], middle, CENTER, 0.35),
      ...curvedHem(middle, [reach, back], CENTER, 0.35).slice(1),
    ],
    color: tentCloth,
    folds: 10,
    // une vieille voile rapiécée n'a que des rayures passées
    stripes: { count: 7, color: hasPatches ? shiftTone(tentCloth, -0.1) : secondTrim },
    patches: patchesOf(scene, [
      [0.25, 0.5, 0.1],
      [0.72, 0.4, -0.2],
    ]),
  });
  for (const sign of [-1, 1]) drawSeam(pen, [sign * reach, back], [sign * reach, front], 0.6);
  drawPole(pen, [-reach - 0.6, front], [reach + 0.6, front], 0.46);
  for (let x = -reach + 0.7; x < reach; x += 1.5)
    pen.stroke([x, front - 0.45], [x + 0.2, front + 0.45], 0.22, pen.ink(0.85), 0);
  for (const sign of [-1, 1]) drawKnob(pen, sign * reach, front, 0.5);
}
