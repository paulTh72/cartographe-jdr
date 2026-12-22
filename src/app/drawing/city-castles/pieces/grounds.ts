/**
 * grounds
 * Le sol d'un château : cours pavées, de terre ou d'herbe, allées, parterres à la française et potagers.
 */
import { drawGarden } from '../../city-houses/yard-details.js';
import { boxPoints, type HousePen, type Point } from '../../city-houses/house-pen.js';
import { boundsOf, insetPolygon, pointBetween } from '../castle-geometry.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';

export type CourtGround = 'paved' | 'earth' | 'grass';

/** Une marque (tache, touffe ou caillou) pour cette surface de cour. */
const MARK_AREA = 9;
/** Une marque sur trois est une tache de lavis. */
const STAIN_EVERY = 3;
/** Marge autour de chaque carré d'un parterre, largeur de sa haie, et coin coupé vers le rond-point. */
const FLOWERBED_MARGIN = 1.3;
const HEDGE_WIDTH = 0.75;
const FLOWERBED_CUT = 2.6;
/** Feuilles dessinées sur chaque haie, et fleurs de chaque carré. */
const HEDGE_LEAVES = 16;
const FLOWERS = 9;

/** Ajoute une cour. */
export function addCourt(scene: CastleScene, outline: Point[], ground: CourtGround) {
  const { pen, look } = scene;
  scene.onGround(() => {
    if (ground === 'paved') {
      scene.layStones(outline, shiftHex(look.wall, -0.04), { rowHeight: 1.9, stoneLength: 2.7, jointAlpha: 0.32 });
      return;
    }
    pen.fill(outline, look[ground]);
    pen.inside(outline, () => markGround(pen, outline, ground));
  });
}

/** Taches de lavis, touffes d'herbe ou cailloux semés dans une cour. */
function markGround(pen: HousePen, outline: Point[], ground: 'earth' | 'grass') {
  const { left, top, right, bottom } = boundsOf(outline),
    count = ((right - left) * (bottom - top)) / MARK_AREA;
  for (let mark = 0; mark < count; mark++) {
    const x = pen.random(left, right),
      y = pen.random(top, bottom);
    if (mark % STAIN_EVERY === 0)
      pen.disc(x, y, pen.random(1, 2.6), mark % 2 ? pen.shade(0.05) : 'rgba(255,250,230,.07)', 12);
    else if (ground === 'grass')
      for (const lean of [-0.35, 0, 0.35])
        pen.detail([x + lean, y], [x + lean * 1.9, y - pen.random(0.7, 1.1)], 0.8, 0.42, 0.2);
    else pen.detail([x, y], [x + pen.random(0.4, 1.3), y + pen.random(-0.2, 0.2)], 1, 0.35, 0.2);
  }
}

/** Ajoute une allée de terre le long de `line`. */
export function addPath(scene: CastleScene, line: Point[], width: number) {
  scene.onGround(() => {
    for (let i = 1; i < line.length; i++)
      scene.pen.stroke(line[i - 1], line[i], width, shiftHex(scene.look.earth, 0.16), 0.04, 0.85);
  });
}

/** Ajoute un potager. */
export function addGarden(scene: CastleScene, x: number, y: number, width: number, height: number) {
  scene.onGround(() => drawGarden(scene.pen, { kind: 'garden', x, y, width, height }));
}

/** Ajoute un parterre à la française : quatre carrés de buis fleuris autour d'un rond-point. */
export function addParterre(scene: CastleScene, x: number, y: number, width: number, height: number) {
  scene.onGround(() => {
    const ground = boxPoints(x, y, width, height);
    scene.pen.fill(ground, shiftHex(scene.look.earth, 0.25));
    for (const sideX of [-1, 1])
      for (const sideY of [-1, 1]) {
        const near: Point = [x + (sideX * FLOWERBED_MARGIN) / 2, y + (sideY * FLOWERBED_MARGIN) / 2],
          far: Point = [x + (sideX * (width - FLOWERBED_MARGIN)) / 2, y + (sideY * (height - FLOWERBED_MARGIN)) / 2];
        drawFlowerbed(scene, flowerbedOutline(near, far, sideX, sideY));
      }
    scene.pen.outline(ground, 0.3);
  });
}

/** Un carré de parterre, au coin `near` coupé. */
function flowerbedOutline(near: Point, far: Point, sideX: number, sideY: number): Point[] {
  return [
    [near[0] + sideX * FLOWERBED_CUT, near[1]],
    [far[0], near[1]],
    far,
    [near[0], far[1]],
    [near[0], near[1] + sideY * FLOWERBED_CUT],
  ];
}

/** Une haie de buis taillée autour d'une pelouse fleurie. */
function drawFlowerbed(scene: CastleScene, hedge: Point[]) {
  const { pen, look, houseLook } = scene,
    lawn = insetPolygon(hedge, HEDGE_WIDTH),
    { left, top, right, bottom } = boundsOf(lawn);
  pen.castShadow(hedge, 0.5);
  pen.fill(hedge, shiftHex(houseLook.leaf, -0.06));
  scene.thinOutline(hedge, 0.45);
  pen.fill(lawn, shiftHex(look.grass, 0.22));
  pen.outline(lawn, 0.2);
  for (let leaf = 0; leaf < HEDGE_LEAVES; leaf++) {
    const side = Math.floor(pen.random(0, hedge.length)),
      share = pen.random(),
      from = pointBetween(hedge[side], hedge[(side + 1) % hedge.length], share),
      to = pointBetween(lawn[side], lawn[(side + 1) % lawn.length], share);
    pen.detail(pointBetween(from, to, 0.15), pointBetween(from, to, 0.85), 1, 0.5, 0.2);
  }
  pen.inside(lawn, () => {
    for (let flower = 0; flower < FLOWERS; flower++) {
      const [x, y] = [pen.random(left, right), pen.random(top, bottom)];
      pen.disc(x, y, 0.36, shiftHex(flower % 3 ? look.flag : houseLook.leaf, 0.15), 7);
    }
  });
}
