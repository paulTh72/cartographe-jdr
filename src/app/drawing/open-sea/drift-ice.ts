/**
 * drift-ice
 * Les quatre glaces flottantes : plaques à la dérive, amas de blocs, grande plaque brisée et traîne de glaçons.
 */
import { drawSeaShade } from '../seamarks/surf.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, pointBetween, readPoints } from '../ships/ship-surfaces.js';
import { drawFloe, drawIceBlock, floeOutline } from './ice-shapes.js';

/** Plaques anguleuses qui dérivent ensemble, les plus grandes au milieu. */
export function drawDriftingFloes(pen: SettlementPen) {
  drawSeaShade(pen, -46, 48);
  const small: [number, number, number][] = [
    [-20, -25, 5],
    [4, -28, 6],
    [27, -24, 7],
    [42, -12, 4.4],
    [-42, -13, 5],
  ];
  for (const [x, y, size] of small) drawFloe(pen, floeOutline(pen, [x, y], size, size * 0.46, 6), { thickness: 1.7 });
  drawFloe(pen, '-34,-9 -28,-18 -14,-20 -5,-14 -8,-6 -20,-3', { cracks: ['-14,-20 -17,-14 -13,-10'] });
  drawFloe(pen, '0,-10 5,-19 19,-19 33,-13 32,-5 18,-1 6,-3', {
    cracks: ['19,-19 16,-13 21,-9 18,-5', '16,-13 10,-10'],
  });
  drawFloe(pen, '-24,5 -13,-1 2,2 7,9 -4,14 -18,12', { cracks: ['2,2 -4,6 -9,5'] });
  for (const [x, y, size] of [
    [22, 9, 8],
    [-37, 6, 6],
    [38, 5, 4.6],
    [14, 18, 4],
    [-24, 18, 3.6],
  ])
    drawFloe(pen, floeOutline(pen, [x, y], size, size * 0.46, 6), { thickness: 1.8 });
  drawIceBlock(pen, 11, -10, 3.4);
}

/** Amas de blocs dressés et basculés, débris d'un iceberg éclaté. */
export function drawBrashIce(pen: SettlementPen) {
  drawSeaShade(pen, -42, 44);
  drawFloe(pen, '-32,0 -25,-11 -8,-15 10,-14 27,-9 33,1 18,8 -6,10 -22,8', { thickness: 2.8 });
  for (const [x, y, size, isTall] of [
    [-13, -10, 7, 1],
    [3, -11, 9.5, 1],
    [16, -8, 6, 0],
    [-23, -3, 5.4, 0],
    [-6, -3, 6.4, 0],
    [24, -1, 5, 1],
    [9, 0, 7, 0],
    [-14, 4, 4.4, 0],
    [0, 6, 3.6, 0],
  ])
    drawIceBlock(pen, x, y, size, isTall > 0);
  for (const [x, y, size] of [
    [-41, -5, 4],
    [40, -9, 4.4],
    [-35, 12, 4.4],
    [34, 13, 5],
    [6, 19, 3.8],
    [-14, 19, 2.6],
  ]) {
    drawFloe(pen, floeOutline(pen, [x, y], size * 1.25, size * 0.55, 6), { thickness: 1.6 });
    drawIceBlock(pen, x, y - 0.4, size * 0.55);
  }
}

/** Une grande plaque qui vient de se rompre : les morceaux s'emboîtent encore. */
export function drawBrokenFloe(pen: SettlementPen) {
  drawSeaShade(pen, -48, 50);
  drawFloe(pen, '-44,-6 -38,-17 -22,-23 -13,-24 -15,-17 -9,-11 -13,-4 -24,-2 -34,0', {
    thickness: 3,
    cracks: ['-38,-17 -31,-13 -27,-15 -21,-10'],
  });
  drawFloe(pen, '-9,-24.5 7,-26 22,-24 24,-17 15,-11 5,-9 -5,-11.5 -11,-17', {
    thickness: 3,
    cracks: ['7,-26 9,-20 5,-16', '9,-20 15,-17'],
  });
  drawFloe(pen, '27,-22 38,-17 46,-8 41,0 30,1 19,-3 18,-10 28,-16', { thickness: 3, cracks: ['46,-8 38,-8 33,-4'] });
  drawFloe(pen, '-32,3.5 -22,1.5 -11,-0.5 -6,-8 4,-5.5 3,2 6,8 -4,14 -18,14 -28,10', {
    thickness: 3,
    cracks: ['-22,1.5 -17,6 -9,5 -4,14', '-17,6 -20,10'],
  });
  drawFloe(pen, '8,-5.5 15,-7 17,0 29,4.5 36,4 31,11 19,15 9,13 11,7 6.4,1', {
    thickness: 3,
    cracks: ['11,7 18,7 23,11'],
  });
  for (const [x, y, size] of [
    [-42, 9, 4],
    [44, 11, 4.4],
    [6, 21, 3.4],
    [-30, -26, 3.4],
  ])
    drawFloe(pen, floeOutline(pen, [x, y], size, size * 0.5, 6), { thickness: 1.7 });
}

/** Essais de placement des glaçons de la traîne ; ceux qui en touchent un autre sont écartés. */
const TRAIL_ATTEMPTS = 420;

/** Un glaçon de la traîne : sa place et sa demi-largeur. */
interface TrailPiece {
  x: number;
  y: number;
  size: number;
}

/** Longue traîne de glaçons étirée par le courant, du plus gros au plus petit. */
export function drawIceTrail(pen: SettlementPen) {
  const spine = readPoints('-40,3 -29,7 -15,5 -2,-3 11,-12 25,-18 39,-18 50,-12');
  const pieces: TrailPiece[] = [];
  for (let i = 0; i < TRAIL_ATTEMPTS; i++) {
    const piece = trailPiece(pen, spine),
      isFree = pieces.every(
        ({ x, y, size }) => Math.hypot(x - piece.x, (y - piece.y) * 1.8) > (size + piece.size) * 1.06 + 0.8,
      );
    if (isFree) pieces.push(piece);
  }
  pieces.sort((first, second) => first.y - second.y);
  pieces.forEach(({ x, y, size }, i) => {
    drawFloe(pen, floeOutline(pen, [x, y], size, size * 0.52, 6), { thickness: 0.9 + size * 0.17 });
    if (size > 4.6 && i % 2) drawIceBlock(pen, x - 0.5, y - 0.3, size * 0.42);
  });
}

/** Tire un glaçon le long du courant : gros au départ, de plus en plus petit. */
function trailPiece(pen: SettlementPen, spine: Point[]): TrailPiece {
  const place = pen.random() * (spine.length - 1.001),
    index = Math.floor(place),
    [x, y] = pointBetween(spine[index], spine[index + 1], place - index),
    remaining = 1 - place / spine.length;
  return { x, y: y + pen.random(-1, 1) * (5 + 9 * remaining), size: (2.2 + 8.6 * remaining) * pen.random(0.5, 1) };
}
