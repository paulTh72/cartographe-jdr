/**
 * fountain-ornaments
 * Ce qui décore une fontaine : gueules de lion en bronze, pilier, poisson sur ses rochers, mur d'abreuvoir et rocaille.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround } from '../../trade-houses/hand-shapes.js';
import { addPlacedPiece, type FurnitureScene, type Placement } from '../furniture-scene.js';
import {
  drawRimmedDisc,
  drawVolume,
  smoothClosed,
  smoothSpine,
  strokeCurve,
  type TubePoint,
  tubeOutline,
} from '../shape-tools.js';
import { drawBoulder } from '../stonework.js';
import { drawWater } from '../water.js';

/** Mèches de la crinière d'une gueule de lion. */
const MANE_LOCKS = 9;
/** Le corps du poisson, de la queue à la bouche. */
const FISH_BODY: TubePoint[] = [
  [-3.2, -2.6, 0.35],
  [-2.2, -1.6, 0.8],
  [-0.6, -1.7, 1.35],
  [1, -1, 1.65],
  [1.9, 0.6, 1.6],
  [2.5, 2.1, 1.25],
  [3, 3.2, 0.6],
];
const FISH_TAIL = smoothClosed([
  [-2.7, -3.1],
  [-4.8, -4.4],
  [-4.2, -2.9],
  [-5.3, -1.3],
  [-3.4, -1.7],
]);
const FISH_FINS = [
  smoothClosed([
    [0.6, -2.2],
    [1.9, -3.7],
    [3, -2.6],
    [2.9, -1],
  ]),
  smoothClosed([
    [0.2, 0.9],
    [-1.3, 2.1],
    [-0.7, 2.9],
    [1.2, 2.2],
  ]),
];
/** Rochers sous le poisson : place et rayon. */
const FISH_ROCKS: [number, number, number][] = [
  [-2.4, 1.2, 1.5],
  [1.9, -1.6, 1.6],
  [-0.6, -2.6, 1.2],
  [2.6, 1.3, 1.2],
];
/** Rochers du bord d'un bassin de rocaille. */
const POND_ROCKS = 17;
/** Bosses du bord : chaque rocher est un peu plus près ou plus loin. */
const POND_BUMP = 0.07;

/** Une gueule de lion tournée vers le bas. */
function drawLionMask(pen: SacredPen, bronze: string) {
  const mane = Array.from({ length: MANE_LOCKS * 2 }, (_, i): Point => {
    const [x, y] = pointAround(0, 0, (i / MANE_LOCKS / 2) * TAU, i % 2 ? 1 : 1.2);
    return [x * 1.2, y * 1.05];
  });
  drawVolume(pen, mane, bronze, { outline: 0.48, rise: 0.6 });
  const muzzle = smoothClosed([
    [-0.65, -0.4],
    [0.65, -0.4],
    [0.4, 1.15],
    [-0.4, 1.15],
  ]);
  drawVolume(pen, muzzle, shiftTone(bronze, 0.27), { outline: 0.4, rise: 0 });
  for (const side of [-1, 1]) pen.disc(side * 0.29, 0.25, 0.13, pen.ink(), 6);
}

/** Ajoute une gueule de lion en bronze. */
export function addLionMask(scene: FurnitureScene, x: number, y: number) {
  addPlacedPiece(scene, { x, y }, { draw: () => drawLionMask(scene.pen, scene.look.bronze) });
}

/** Ajoute le pilier carré du milieu, avec une gueule de lion sur chaque face. */
export function addLionPillar(scene: FurnitureScene) {
  const { pen, look } = scene,
    { stone, outlineWidth } = pen.look,
    top = roundPoints(0, 0, 2, 4, Math.PI / 4);
  const draw = () => {
    for (const [side, lightness] of [
      [5.6, 0.05],
      [4.3, 0.25],
    ]) {
      const step = boxPoints(0, 0, side, side);
      pen.castShadow(step, 0.8);
      pen.fill(step, shiftTone(stone, lightness));
      pen.outline(step, outlineWidth * 0.6);
    }
    for (let face = 0; face < 4; face++) {
      const angle = (face * TAU) / 4,
        [x, y] = pointAround(0, 0, angle + TAU / 4, 2.6);
      pen.placed(x, y, angle, () => drawLionMask(pen, look.bronze));
    }
    // le chapeau en pointe : chaque pan selon la lumière
    top.forEach((from, i) => {
      const to = top[(i + 1) % top.length],
        shadow = pen.shadowOf(from[0] + to[0], from[1] + to[1]);
      pen.fill([[0, 0], from, to], shiftTone(stone, 0.4 - 0.52 * shadow));
      pen.stroke(from, [0, 0], 0.24, pen.ink(0.9));
    });
    pen.outline(top, outlineWidth * 0.5);
    drawRimmedDisc(pen, 0, 0, 0.45, 0.17, pen.accents.gold);
  };
  addPlacedPiece(scene, {}, { outlines: [boxPoints(0, 0, 3.8, 3.8)], rise: 3, draw });
}

/** Ajoute un grand poisson de bronze, posé sur des rochers. */
export function addBronzeFish(scene: FurnitureScene) {
  const { pen, look } = scene,
    { bronze } = look,
    body = tubeOutline(FISH_BODY);
  const draw = () => {
    for (const [x, y, radius] of FISH_ROCKS) drawBoulder(pen, x, y, radius, radius * 0.85, -0.05);
    drawVolume(pen, FISH_TAIL, shiftTone(bronze, -0.05), { outline: 0.5, rise: 0.7 });
    for (const tip of [
      [-4.3, -3.8],
      [-4.1, -2.8],
      [-4.6, -1.8],
    ] satisfies Point[])
      pen.stroke([-2.9, -2.5], tip, 0.16, pen.ink(0.75), 0.1);
    for (const fin of FISH_FINS) drawVolume(pen, fin, shiftTone(bronze, -0.08), { outline: 0.45 });
    drawVolume(pen, body, bronze, { outline: 0.75, rise: 1.1, details: () => drawFishScales(pen, bronze) });
    drawFishFace(pen);
  };
  addPlacedPiece(scene, {}, { outlines: [body], rise: 2.6, draw });
}

/** Les écailles, par rangs en travers du corps, et le reflet du dos. */
function drawFishScales(pen: SacredPen, bronze: string) {
  const spine = smoothSpine(FISH_BODY);
  for (const [x, y, halfWidth] of spine.slice(3, -7))
    for (let across = -1; across <= 1; across += 0.5) {
      const left = x + pen.random(-0.1, 0.1),
        top = y + across * halfWidth;
      if (!pen.chance(0.75)) continue;
      const scale: Point[] = [
        [left - 0.3, top],
        [left + 0.1, top + 0.25],
        [left - 0.1, top + 0.55],
      ];
      strokeCurve(pen, scale, 0.17, pen.ink(0.65));
    }
  const [lightX, lightY] = pen.light,
    glint = spine
      .slice(4, -6)
      .map(([x, y, halfWidth]): Point => [x + lightX * halfWidth * 0.45, y + lightY * halfWidth * 0.45]);
  strokeCurve(pen, glint, 0.38, shiftTone(bronze, 0.5));
}

/** L'ouïe, l'œil et la bouche. */
function drawFishFace(pen: SacredPen) {
  strokeCurve(
    pen,
    [
      [1.75, -0.7],
      [2.2, 0.4],
      [1.5, 1.6],
    ],
    0.25,
    pen.ink(0.9),
  );
  drawRimmedDisc(pen, 2.58, 1.88, 0.23, 0.18, pen.accents.gold);
  strokeCurve(
    pen,
    [
      [2.4, 3.5],
      [2.9, 3],
      [3.6, 3.1],
    ],
    0.28,
  );
}

/** Ajoute un mur de pierre vu du dessus, avec un pilier à chaque bout. */
export function addFountainWall(scene: FurnitureScene, y: number, width: number, height: number) {
  const { pen } = scene,
    { stone, outlineWidth } = pen.look,
    wall = boxPoints(0, 0, width, height),
    right = width / 2;
  const draw = () => {
    pen.castShadow(wall, 1);
    for (let left = -right; left < right; ) {
      const end = Math.min(left + pen.random(1.6, 2.7), right);
      pen.fill(boxPoints((left + end) / 2, 0, end - left, height), shiftTone(stone, pen.random(-0.08, 0.32)));
      pen.detail([end, -height / 2], [end, height / 2], 1.3, 0.8, 0.04);
      left = end;
    }
    pen.shadeAcross(wall, 0, 0, width, height, 0.7);
    pen.outline(wall, outlineWidth * 0.75);
    for (const pillarX of [-right, right]) {
      const pillar = boxPoints(pillarX, 0, 2.5, height + 0.9),
        ball = roundPoints(pillarX, 0, 0.8, 16);
      pen.castShadow(pillar, 0.8);
      pen.fill(pillar, shiftTone(stone, 0.22));
      pen.outline(pillar, outlineWidth * 0.6);
      drawVolume(pen, ball, shiftTone(stone, 0.42), { outline: 0.45, rise: 0.4 });
    }
  };
  addPlacedPiece(scene, { y }, { outlines: [wall], rise: 2.6, draw });
}

/** Ajoute un bassin aux bords irréguliers, entouré de rochers. */
export function addRockPond(scene: FurnitureScene, radius: number) {
  const { pen } = scene,
    shoreRadius = radius - 1.2,
    bumpAt = (angle: number) => 1 + POND_BUMP * Math.sin(angle * 4),
    shore = Array.from({ length: 40 }, (_, i) => {
      const angle = (i / 40) * TAU;
      return pointAround(0, 0, angle, shoreRadius * bumpAt(angle));
    });
  const draw = () => {
    drawWater(pen, shore, -1, -1.4, radius - 2);
    for (let i = 0; i < POND_ROCKS; i++) {
      const angle = (i / POND_ROCKS) * TAU + pen.random(-0.07, 0.07),
        [x, y] = pointAround(0, 0, angle, shoreRadius * bumpAt(angle)),
        size = pen.random(1.3, 2);
      drawBoulder(pen, x, y, size, size * 0.82, pen.random(-0.12, 0.12));
    }
  };
  addPlacedPiece(scene, {}, { outlines: [roundPoints(0, 0, radius, 18)], rise: 1.2, draw });
}

/** Ajoute un tas de rochers : place, rayon et teinte de chacun, du plus bas au plus haut. */
export function addRockPile(
  scene: FurnitureScene,
  placement: Placement,
  rocks: [x: number, y: number, radius: number, tone: number][],
) {
  const { pen } = scene;
  addPlacedPiece(scene, placement, {
    outlines: rocks.map(([x, y, radius]) => roundPoints(x, y, radius * 0.9, 12)),
    rise: 1.8,
    draw() {
      for (const [x, y, radius, tone] of rocks) drawBoulder(pen, x, y, radius, radius * 0.85, tone);
    },
  });
}
