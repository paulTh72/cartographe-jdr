/**
 * greenery
 * La verdure autour des puits et des fontaines : touffes d'herbe, lierre, nénuphars, et pierres tombées.
 */
import { TAU } from '../../../core/constants.js';
import { type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround } from '../../trade-houses/hand-shapes.js';
import { type FurnitureScene, movedOutline } from '../furniture-scene.js';
import { smoothClosed, strokeCurve } from '../shape-tools.js';
import { drawBoulder } from '../stonework.js';

/** Brins d'une touffe : de quel côté ils penchent. */
const BLADE_LEANS = [-0.7, -0.3, 0.1, 0.5, 0.8];
/** Une feuille de lierre pointue, de longueur 1. */
const IVY_LEAF: Point[] = [
  [1, 0],
  [0.35, 0.5],
  [-0.7, 0.35],
  [-0.7, -0.35],
  [0.35, -0.5],
];
const IVY_LEAF_SIZE = 0.62;
/** Un pétale de nénuphar, pour une fleur de rayon 0,8. */
const LILY_PETAL = smoothClosed(
  [
    [0.1, 0],
    [0.45, -0.22],
    [0.8, 0],
    [0.45, 0.22],
  ],
  2,
);
const LILY_PETALS = 6;
/** Ouverture de l'encoche d'une feuille de nénuphar, en radians. */
const PAD_NOTCH = 0.6;

/** Ajoute des touffes d'herbe ; la troisième valeur est leur taille. */
export function addGrassTufts(scene: FurnitureScene, tufts: [x: number, y: number, size?: number][]) {
  const { pen } = scene,
    { leaf, isGrey } = pen.look;
  scene.addDetail(() => {
    for (const [x, y, size = 1] of tufts)
      for (const lean of BLADE_LEANS) {
        const color = isGrey ? pen.ink(0.8) : shiftTone(leaf, lean > 0 ? -0.35 : -0.15),
          tip: Point = [x + lean * 1.3 * size, y - pen.random(0.8, 1.4) * size];
        pen.stroke([x + lean * 0.5 * size, y], tip, 0.25, color, 0.2, 0.2);
      }
  });
}

/** Ajoute des pierres isolées ; la dernière valeur éclaircit ou fonce la pierre. */
export function addLooseStones(scene: FurnitureScene, stones: [x: number, y: number, size: number, tone?: number][]) {
  scene.addDetail(() => {
    for (const [x, y, size, tone] of stones) drawBoulder(scene.pen, x, y, size, size * 0.8, tone);
  });
}

/** Ajoute du lierre le long d'un arc de cercle autour du centre. */
export function addIvy(scene: FurnitureScene, radius: number, startAngle: number, endAngle: number, leafCount: number) {
  const { pen } = scene;
  scene.addDetail(() => {
    const stem = Array.from({ length: 9 }, (_, i) =>
      pointAround(0, 0, startAngle + ((endAngle - startAngle) * i) / 8, radius * (1 + 0.06 * (i % 2))),
    );
    strokeCurve(pen, stem, 0.24, shiftTone(pen.look.leaf, -0.5));
    for (let i = 0; i < leafCount; i++) {
      const [x, y] = pointAround(0, 0, pen.random(startAngle, endAngle), radius * pen.random(0.8, 1.14));
      drawIvyLeaf(pen, x, y);
    }
  });
}

function drawIvyLeaf(pen: SacredPen, x: number, y: number) {
  const size = IVY_LEAF_SIZE * pen.random(0.75, 1.25),
    place = { x, y, angle: pen.random(0, TAU) },
    sized = (points: Point[]) =>
      movedOutline(
        points.map(([dx, dy]) => [dx * size, dy * size]),
        place,
      ),
    leaf = sized(IVY_LEAF),
    [veinStart, veinEnd] = sized([
      [-0.5, 0],
      [0.7, 0],
    ]);
  pen.castShadow(leaf, 0.25, 0.7);
  pen.fill(leaf, shiftTone(pen.look.leaf, pen.random(-0.2, 0.28)));
  pen.outline(leaf, pen.look.outlineWidth * 0.3);
  pen.stroke(veinStart, veinEnd, 0.12, pen.ink(0.6));
}

/** Une feuille de nénuphar : sa place, son rayon, et sa fleur. */
type LilyPad = [x: number, y: number, radius: number, hasFlower?: boolean];

/** Ajoute des nénuphars sur l'eau, certains en fleur. */
export function addWaterLilies(scene: FurnitureScene, pads: LilyPad[]) {
  const { pen } = scene;
  scene.addDetail(() =>
    pads.forEach(([x, y, radius, hasFlower], i) => {
      drawLilyPad(pen, x, y, radius, i);
      if (hasFlower) drawLilyFlower(scene, x, y);
    }),
  );
}

function drawLilyPad(pen: SacredPen, x: number, y: number, radius: number, rank: number) {
  // chaque encoche regarde ailleurs
  const start = rank * 1.7 + PAD_NOTCH / 2,
    sweep = TAU - PAD_NOTCH,
    pad: Point[] = [
      [x, y],
      ...Array.from({ length: 13 }, (_, i) => pointAround(x, y, start + (sweep * i) / 12, radius)),
    ];
  pen.castShadow(pad, 0.25);
  pen.fill(pad, shiftTone(pen.look.leaf, rank % 2 ? 0.12 : -0.05));
  for (let vein = 1; vein < 6; vein++)
    pen.stroke([x, y], pointAround(x, y, start + (sweep * vein) / 6, radius * 0.85), 0.12, pen.ink(0.6));
  pen.outline(pad, 0.22);
}

function drawLilyFlower({ pen, look }: FurnitureScene, x: number, y: number) {
  for (let i = 0; i < LILY_PETALS; i++) {
    const petal = movedOutline(LILY_PETAL, { x, y, angle: (i / LILY_PETALS) * TAU });
    pen.fill(petal, look.waterLily);
    pen.outline(petal, 0.15);
  }
  pen.fill(roundPoints(x, y, 0.2, 7), pen.accents.gold);
}
