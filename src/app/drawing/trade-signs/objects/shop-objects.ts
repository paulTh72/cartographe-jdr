/**
 * shop-objects
 * Les marchandises communes à plusieurs enseignes : botte, tonneau, poisson, épi de blé, pièces de monnaie et crâne.
 */
import { BONE, GOLD, INK } from '../../heraldry/tools/heraldry-colors.js';
import { circlePoints, onBothSides } from '../../heraldry/tools/heraldry-shapes.js';
import { placed, sided, type TradePen } from '../tools/trade-pen.js';

/** Hauteurs des deux cercles d'un tonneau, et leur demi-largeur. */
const BARREL_HOOPS = [
  [-15, 20.5],
  [13, 21],
];
/** Places des écailles d'un poisson. */
const SCALE_PLACES = [
  [-4, -4],
  [3, -5],
  [0, 2],
  [7, 1],
  [12, -2],
  [-5, 5],
  [4, 6],
];
/** Paires de grains d'un épi, et écart entre deux paires. */
const GRAIN_PAIRS = 4;
const GRAIN_GAP = 6;
/** Hauteur d'une pièce dans une pile. */
const COIN_HEIGHT = 4.6;

/** Dessine une botte et sa semelle à talon. */
export function drawBoot(pen: TradePen, color: string, soleColor: string) {
  pen.piece('-14,-25 8,-25 | 8,-25 7,-4 9,5 21,10 27,17 27,22 | 27,22 -15,22 | -15,22 -16,8 -12,-6 -14,-25', color, {
    hatches: 7,
  });
  pen.piece('-16,21 28,21 | 28,21 28,26 4,26 | 4,26 3,24 -3,24 -4,28 | -4,28 -16,28 | -16,28 -16,21', soleColor, {
    outline: 1.9,
  });
}

/** Dessine un tonneau debout, cerclé deux fois. */
export function drawBarrel(pen: TradePen, color: string, hoopColor: string) {
  pen.symmetricPiece('0,-26 15,-26 | 15,-26 22,-10 22,10 15,26 | 15,26 0,26', color, { hatches: 7 });
  for (const x of [-9, 0, 9]) pen.stroke(`${x * 0.8},-25 ${x * 1.25},0 ${x * 0.8},25`, 1.2, 0.7);
  for (const [y, halfWidth] of BARREL_HOOPS) {
    const bottom = halfWidth + 0.6;
    pen.piece(
      `${-halfWidth},${y - 3} 0,${y - 1} ${halfWidth},${y - 3} | ${halfWidth},${y - 3} ${bottom},${y + 3} | ${bottom},${y + 3} 0,${y + 5} ${-bottom},${y + 3} | ${-bottom},${y + 3} ${-halfWidth},${y - 3}`,
      hoopColor,
      { outline: 1.7 },
    );
  }
}

/** Dessine un poisson, tête à gauche. */
export function drawFish(
  pen: TradePen,
  color: string,
  x: number,
  y: number,
  scale: number,
  angle: number,
  finColor = color,
) {
  const tilted = (path: string) => placed(path, x, y, scale, angle),
    [[eyeX, eyeY]] = tilted('-19,-1');
  pen.piece(tilted('17,0 28,-11 | 28,-11 25,0 28,11 | 28,11 17,0'), finColor, { outline: 2 });
  pen.piece(tilted('-6,-10 2,-18 12,-8 -6,-10'), finColor, { outline: 1.8 });
  pen.piece(tilted('-27,2 -16,-9 0,-12 19,-2 | 19,-2 19,2 2,11 -14,10 -27,2'), color, { hatches: 5 });
  pen.stroke(tilted('-14,-8 -10,1 -14,8'), 1.7);
  pen.disc(eyeX, eyeY, 2.2 * scale, INK, { outline: 0 });
  for (const [scaleX, scaleY] of SCALE_PLACES)
    pen.stroke(tilted(`${scaleX},${scaleY - 2.4} ${scaleX + 2.2},${scaleY} ${scaleX},${scaleY + 2.4}`), 1.2, 0.7);
}

/** Dessine un épi de blé. */
export function drawWheatEar(pen: TradePen, x: number, y: number, scale: number, angle: number, color: string) {
  const grainLook = { outline: 1.5, isMatte: true };
  pen.strip(placed('0,26 0,-14', x, y, scale, angle), 1.8, color, { outline: 1.4 });
  for (let i = 0; i < GRAIN_PAIRS; i++) {
    const [[grainX, grainY]] = placed([[0, 4 - i * GRAIN_GAP]], x, y, scale, angle);
    for (const side of [-1, 1])
      pen.piece(placed(sided('0,0 6,-3 7,-10 | 7,-10 1,-7 0,0', side), grainX, grainY, scale, angle), color, grainLook);
  }
  pen.piece(placed('0,-18 -3,-24 0,-31 3,-24 0,-18', x, y, scale, angle), color, grainLook);
}

/** Dessine une pièce de monnaie vue de face. */
export function drawCoin(pen: TradePen, x: number, y: number, radius: number) {
  pen.disc(x, y, radius, GOLD, { outline: 2 });
  pen.outline(circlePoints(x, y, radius * 0.68, 30), 1.1);
}

/** Dessine une pile de pièces ; (x, y) est la pièce du bas. */
export function drawCoinPile(pen: TradePen, x: number, y: number, count: number, radius: number, color = GOLD) {
  for (let i = 0; i < count; i++)
    pen.disc(x + (i % 2) * 1.2, y - i * COIN_HEIGHT, radius, color, { outline: 1.8 }, radius * 0.4);
}

/** Dessine un crâne. */
export function drawSkullFace(pen: TradePen, x: number, y: number, scale: number) {
  const hollow = { outline: 0, isMatte: true };
  pen.placeAt(x, y, scale, () => {
    pen.symmetricPiece('0,-20 13,-18 19,-8 17,3 10,7 | 10,7 10,16 | 10,16 0,18', BONE, { hatches: 4 });
    onBothSides((side) => pen.piece(sided('3.4,-4 8,-9 14,-5 12,2 5,3 3.4,-4', side), INK, hollow));
    pen.piece('0,2 3,7 -3,7 0,2', INK, hollow);
    for (const toothX of [-5, 0, 5]) pen.stroke(`${toothX},10 ${toothX},17`, 1.7);
  });
}
