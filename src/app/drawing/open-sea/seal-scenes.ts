/**
 * seal-scenes
 * Les quatre scènes de phoques sur la glace : la mère et son petit, la colonie, les morses et le trou de respiration.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { drawFlyingGull, drawSeaShade } from '../seamarks/surf.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { ellipseArc } from '../settlements/tools/shapes.js';
import { pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { cssColor, rgbOf } from '../ships/ship-tones.js';
import { DEEP_ICE_COLOR, drawFloe, drawIceBlock, floeOutline } from './ice-shapes.js';
import { drawSeal, drawSealHead, drawWalrus, PUP_WHITE, SEAL_BROWN, SEAL_GREY } from './seals.js';

/** Mère phoque et son petit au pelage blanc, sur leur plaque. */
export function drawSealAndPup(pen: SettlementPen) {
  drawSeaShade(pen, -44, 44);
  drawFloe(pen, '-41,-4 -32,-15 -12,-21 12,-21 33,-14 41,-4 32,7 10,12 -14,11 -33,6', {
    thickness: 3.4,
    cracks: ['33,-14 27,-10 29,-5 24,-2', '-14,11 -17,6 -13,3'],
  });
  drawIceBlock(pen, 28, 5, 4);
  drawSeal(pen, { x: 5, y: -4, size: 20 });
  drawSeal(pen, { x: -18, y: 7, size: 11.4, isMirrored: true }, PUP_WHITE);
  drawFloe(pen, floeOutline(pen, [44, 14], 5.4, 2.4), { thickness: 1.8 });
  drawFloe(pen, floeOutline(pen, [-43, 12], 4.4, 2), { thickness: 1.6 });
}

/** Colonie serrée sur une grande plaque, l'un des phoques se met à l'eau. */
export function drawSealColony(pen: SettlementPen) {
  drawSeaShade(pen, -48, 48);
  drawFloe(pen, '-45,-8 -36,-21 -14,-28 14,-28 37,-21 46,-8 36,6 14,12 -12,12 -35,6', {
    thickness: 3.4,
    cracks: ['14,-28 17,-22 12,-18', '-35,6 -29,2 -31,-3'],
  });
  const colony: [number, number, number, boolean, string][] = [
    [-15, -15, 11.6, false, SEAL_BROWN],
    [19, -13, 12.4, true, SEAL_GREY],
    [-19, -1, 13, false, SEAL_GREY],
    [17, 3, 12.4, false, SEAL_BROWN],
    [-4, 9, 9.4, true, PUP_WHITE],
  ];
  for (const [x, y, size, isMirrored, fur] of colony) drawSeal(pen, { x, y, size, isMirrored }, fur);
  drawSwimmer(pen, -39, 17, 8.4);
}

/** Tête qui nage, avec les ronds dans l'eau. */
function drawSwimmer(pen: SettlementPen, x: number, y: number, size: number) {
  pen.context.save();
  pen.context.globalAlpha = 0.6;
  pen.fill(ellipseArc([x, y + 0.6], [size * 1.7, size * 0.5], 0, Math.PI * 2, 21), pen.style.water);
  pen.context.restore();
  drawSealHead(pen, { x, y, size });
  const foam = cssColor(rgbOf(pen.style.foam), 0.95);
  pen.taperedLine(ellipseArc([x, y - 0.4], [size * 0.95, size * 0.3], Math.PI, 0, 9), 1.5, foam, 0.2, 2);
  pen.line(ellipseArc([x, y + 0.5], [size * 1.25, size * 0.42], Math.PI * 0.95, Math.PI * 0.1, 9), 0.6, 0.7, 2);
  pen.line(ellipseArc([x, y + 1.2], [size * 1.8, size * 0.6], Math.PI * 0.8, Math.PI * 0.3, 9), 0.5, 0.5, 2);
}

/** Trois morses vautrés, le plus vieux dressé au milieu. */
export function drawWalruses(pen: SettlementPen) {
  drawSeaShade(pen, -46, 48);
  drawFloe(pen, '-44,-4 -34,-16 -12,-22 16,-22 37,-15 45,-3 34,8 10,13 -14,12 -34,7', {
    thickness: 3.8,
    cracks: ['-34,-16 -28,-11 -31,-6', '34,8 28,4 31,-1 26,-4'],
  });
  drawWalrus(pen, { x: 23, y: -9, size: 15, isMirrored: true });
  drawWalrus(pen, { x: -7, y: -2, size: 21 });
  drawWalrus(pen, { x: 21, y: 6, size: 10.6 });
  drawFloe(pen, floeOutline(pen, [-44, 14], 5, 2.2), { thickness: 1.7 });
  drawFlyingGull(pen, 36, -42, 4.4);
  drawFlyingGull(pen, 27, -48, 3.2);
}

/** Trou dans la glace : une tête en sort, un autre phoque attend au bord. */
export function drawBreathingHole(pen: SettlementPen) {
  drawSeaShade(pen, -48, 48);
  drawFloe(pen, '-46,-6 -37,-20 -12,-27 16,-27 38,-19 47,-5 36,9 12,15 -14,14 -36,8', {
    thickness: 3.4,
    cracks: ['-46,-6 -38,-5 -34,-9 -29,-6', '12,15 9,11 13,9', '38,-19 31,-15 33,-10'],
  });
  const hole = smoothCurve(readPoints('-31,-2 -28,-8.6 -17,-11 -5,-8.4 -2,-2 -6,4.6 -17,7 -28,4.4 -31,-2'), 4);
  pen.fill(pointsAround([0, -1.4], hole), pen.color('#ffffff'));
  pen.fill(hole, pen.color(DEEP_ICE_COLOR));
  pen.clipTo(hole, () => {
    pen.fill(pointsAround([0.6, 2.8], hole), pen.style.water);
    pen.fill(pointsAround([1.6, 5], hole), pen.shadeColor(1.3));
    for (const flute of ['-27,-8.6 -27,-6', '-21,-10.4 -21,-7.6', '-14,-10.8 -14,-8', '-8,-9.4 -8,-6.6'])
      pen.line(flute, 0.5, 0.7, 1);
  });
  pen.line(hole, 1.15, 1, 1);
  drawSwimmer(pen, -16.5, 2.6, 14);
  drawSeal(pen, { x: 20, y: -5, size: 14.6 }, SEAL_BROWN);
  drawIceBlock(pen, 14, 7, 3.4);
}
