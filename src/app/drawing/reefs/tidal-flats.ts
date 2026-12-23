/**
 * tidal-flats
 * Les dalles à marée basse : roches plates couvertes d'algues, flaques, étoiles de mer et un phoque.
 */
import { TAU } from '../../core/constants.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { boundsOf } from '../ships/ship-pen.js';
import { type Point, pointBetween, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { blob, closedCurve, frontEdge, pointOnEllipse, ring, shifted, shrunk } from './reef-shapes.js';
import { CORAL_COLORS, type ReefTones } from './reef-tones.js';
import { drawFoam, drawRipples, drawShoal } from './reef-water.js';

const SEAWEED_COLOR = '#7f9a55';
const SEAL_COLOR = '#6d625c';

/** Une dalle : ses coins, son épaisseur et sa couleur. */
interface Slab {
  corners: string;
  thickness: number;
  color: string;
}

/** Les dalles, du fond vers l'avant. */
const SLABS: Slab[] = [
  { corners: '-22,-11 -4,-15 12,-12 8,-7 -12,-5', thickness: 2.4, color: '#b7ac98' },
  { corners: '17,-10 33,-11 40,-6 27,-3 16,-5', thickness: 2.2, color: '#a89c88' },
  { corners: '-46,-3 -33,-8 -20,-5 -19,2 -36,5 -47,2', thickness: 2.8, color: '#c4b8a0' },
  { corners: '-14,-2 6,-5 20,-1 22,5 4,9 -15,6', thickness: 3.4, color: '#b7ac98' },
  { corners: '27,1 43,-2 49,3 39,8 27,6', thickness: 2.6, color: '#c4b8a0' },
  { corners: '-33,9 -20,7 -10,11 -20,15 -32,13', thickness: 2.2, color: '#a89c88' },
];
/** Flaques, écrites [x, y, rayon]. */
const POOLS = [
  [-36, -2, 5],
  [15.5, 2.2, 3.8],
  [-4, -10.5, 4],
];

/** Dalles à marée basse. */
export function drawTidalFlats(pen: SettlementPen, tones: ReefTones) {
  drawShoal(pen, tones, blob(pen, { center: [0, 2], radiusX: 55, radiusY: 20, unevenness: 0.12 }), 0.9);
  drawRipples(pen, [
    [-48, 13, 5],
    [48, 12, 5],
    [4, 22, 7],
  ]);
  for (const slab of SLABS) drawSlab(pen, slab);
  for (const [x, y, radius] of POOLS) drawPool(pen, tones, [x, y], radius);
  drawStarfish(pen, [-24, -1.5], 2.4, CORAL_COLORS.red);
  drawStarfish(pen, [36, 3], 2.3, CORAL_COLORS.orange);
  drawStarfish(pen, [-27, 11], 1.9, CORAL_COLORS.pink);
  pen.drawAt(-1, 1, 0.95, () => drawSeal(pen));
}

/** Une dalle : sa tranche rayée, son dessus et son écume. */
function drawSlab(pen: SettlementPen, { corners, thickness, color }: Slab) {
  const points = readPoints(corners),
    // des angles à peine arrondis : la courbe passe près de chaque coin, de part et d'autre
    top = closedCurve(
      points.flatMap((corner, i) => {
        const next = points[(i + 1) % points.length];
        return [pointBetween(corner, next, 0.12), pointBetween(corner, next, 0.88)];
      }),
      3,
    ),
    side = shifted(top, 0, thickness),
    front = frontEdge(side);
  pen.fill(side, pen.color(color));
  pen.fill(side, pen.shadeColor(1.9));
  for (let i = 0; i < front.length * 1.6; i++) {
    const [x, y] = front[Math.floor(pen.random(0, front.length))];
    pen.segment([x + pen.random(-1, 1), y - thickness * 0.9], [x + pen.random(-1, 1), y - 0.3], 0.45, 0.7);
  }
  pen.face(top, color, { shadeStart: 0.45, shade: 0.5, drawTexture: () => drawSlabSurface(pen, top) });
  pen.line(ring(top), 0.85, 0.95, 1);
  pen.line(front, 1.15, 1, 1);
  drawFoam(pen, front, 2.4);
}

/** Dessus d'une dalle : algues au bord bas, rides de la roche et une fissure. */
function drawSlabSurface(pen: SettlementPen, outline: Point[]) {
  const { left, right, top, bottom } = boundsOf(outline),
    width = right - left,
    middle = (top + bottom) / 2;
  drawSeaweedMat(pen, outline);
  for (let i = 0; i < width * 0.55; i++) {
    const place: Point = [pen.random(left, right), pen.random(top, bottom)];
    pen.line(pointsAround(place, '-1.4,0.1 -0.3,-0.25 1.3,0.1', pen.random(0.6, 1.5)), 0.42, 0.55, 3);
  }
  const x = left + width * pen.random(0.3, 0.6),
    crack: Point[] = [
      [x, top],
      [x + 1.5, middle - 1],
      [x - 0.5, middle + 1],
      [x + 2, bottom],
    ];
  pen.line(crack, 0.65, 0.85, 2);
}

/** Tapis d'algues, au bord bas à gauche. */
function drawSeaweedMat(pen: SettlementPen, outline: Point[]) {
  const { left, right, top, bottom } = boundsOf(outline),
    width = right - left,
    height = bottom - top;
  const mat: Point[] = [
    [left - 2, bottom + 3],
    [left, bottom - height * 0.3],
    [left + width * 0.2, bottom - height * 0.38],
    [left + width * 0.42, bottom - height * 0.12],
    [left + width * 0.7, bottom],
    [right, bottom + 3],
  ];
  pen.context.globalAlpha = 0.75;
  pen.fill(closedCurve(mat, 5), pen.color(SEAWEED_COLOR));
  pen.context.globalAlpha = 1;
  for (let i = 0; i < width * 0.5; i++) {
    const place: Point = [pen.random(left, left + width * 0.45), pen.random(bottom - height * 0.32, bottom)];
    pen.line(pointsAround(place, '-0.5,-0.9 0,0 0.1,0.9'), 0.42, 0.65, 3);
  }
}

/** Flaque : bord du haut à l'ombre, et un reflet. */
function drawPool(pen: SettlementPen, tones: ReefTones, center: Point, radius: number) {
  const outline = closedCurve(pointsAround(center, '-1,0 -0.6,-0.38 0.3,-0.42 1,-0.1 0.7,0.35 -0.3,0.42', radius), 6);
  pen.fill(outline, tones.pool);
  pen.line(frontEdge(outline), 0.5, 0.7, 1);
  pen.line(outline.slice(6, 24), 0.95, 1, 1);
  pen.taperedLine(pointsAround(center, '-0.5,0.05 0,-0.1 0.45,0.05', radius), 0.6, pen.style.foam, 0.2);
}

/** Étoile de mer. */
function drawStarfish(pen: SettlementPen, center: Point, radius: number, color: string) {
  const outline = closedCurve(
    Array.from({ length: 10 }, (_, i) => {
      const reach = radius * (i % 2 ? 0.4 : 1);
      return pointOnEllipse(center, reach, reach * 0.7, (i / 10) * TAU - Math.PI / 2 + 0.2);
    }),
    3,
  );
  pen.fill(outline, pen.color(color));
  pen.fill(shifted(shrunk(outline, center, 0.45), -0.2, -0.2), pen.light(0.35));
  pen.line(ring(outline), 0.62, 1, 1);
}

/** Taches du pelage du phoque. */
const SEAL_SPOTS = '-6,2 -3,1.4 -4.6,3.2 -0.6,0.6';

/** Phoque qui se chauffe sur la grande dalle, la tête levée vers la droite. */
function drawSeal(pen: SettlementPen) {
  const body = closedCurve(
      '-11.5,0.6 -8.5,2 -4,-0.6 0.5,-2.2 2.6,-5.4 4.4,-7.8 7,-8.2 9.4,-6.8 9.6,-5.6 7.4,-4.8 6.6,-2.4 7,1.4 5.6,4.6 -1,5.2 -7.5,4.6 -10.5,2.8',
      6,
    ),
    tail = closedCurve('-10.5,2 -13.5,-1.6 -15.8,-2.6 -14.6,0.2 -16.4,1.4 -13.4,2 -10.6,2.8', 4),
    belly = closedCurve('4,-3 7,-3.4 8,2 5,5.4 -4,5.6 1,3 3.4,0.6'),
    flipper = closedCurve('2,1.6 5,2.4 8.4,5.4 5.6,6 2.4,5 0.8,3', 4);
  pen.fill(closedCurve('-10,4 0,4 9,4.4 1,6.8 -7,6'), pen.shadeColor(1.3));
  pen.outlinedFace(tail, SEAL_COLOR, 0.8);
  pen.face(body, SEAL_COLOR, { shadeStart: 0.45, shade: 0.9 });
  pen.clipTo(body, () => pen.fill(belly, pen.light(0.4)));
  pen.line(ring(body), 1.05, 1, 1);
  pen.outlinedFace(flipper, SEAL_COLOR, 0.8);
  // œil, nez et moustaches
  pen.dot([6.6, -6.7], 0.55);
  pen.dot([9.3, -6.4], 0.45);
  pen.line('8.4,-5.7 10.4,-5.2', 0.3, 0.8, 1);
  pen.line('8.3,-5.5 10,-4.4', 0.3, 0.8, 1);
  pen.taperedLine('-8,1.8 -2,-0.4 2,-2.4 4.4,-6.4', 1, pen.light(0.5), 0.2);
  for (const [x, y] of readPoints(SEAL_SPOTS)) pen.segment([x, y], [x + 0.9, y - 0.2], 0.6, 0.6);
}
