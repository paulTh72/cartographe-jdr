/**
 * big-cats
 * Emblèmes de félins, têtes de face : lion et lynx.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, INK, toned } from '../tools/heraldry-colors.js';
import {
  circlePoints,
  onBothSides,
  onSide,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';
import { drawEyes, drawMane, drawNose } from './beast-parts.js';

/** Dessine une tête de lion. */
export function drawLion(brush: HeraldryBrush) {
  const coat = '#e3b65a',
    mane = '#b9743a';
  drawMane(brush, 0, 0, 19, 11, 19, 5, mane, 1.02);
  drawMane(brush, 0, 0, 13, 9.5, 15, 5, toned(mane, 0.16), 1.02);
  onBothSides((side) => {
    brush.shape(onSide(circlePoints(12.6, -12.6, 4.8, 20), side), coat, { outline: 1.1 });
    brush.shape(onSide(circlePoints(12.4, -12.2, 2.4, 14), side), toned(mane, -0.25), { outline: 0.5, isMatte: true });
  });
  brush.shape(symmetricPath('0,-16 8,-15 13,-8 13.4,1 11,8 9.4,16 4,20 0,20.6'), coat, { outline: 1.4, hatches: 5 });
  drawEyes(brush, 6.6, -4, 0.95);
  brush.shape(symmetricPath('0,3 6,4.6 9,10 6.6,14 2,14 0,12.6'), toned(coat, 0.45), { outline: 0.9 });
  brush.shape(symmetricPath('0,13.6 3,14.2 3.6,18 0,20.4'), toned(coat, 0.3), { outline: 0.8, isMatte: true });
  drawNose(brush, 1.4, 4.4, 5);
  brush.line(straightPath('0,6 0,12.6'), 1);
  brush.mirroredCurves(['0,12.6 3,14.4 7,12.4'], 1.1, 1);
  brush.mirroredCurves(['2.4,-13 2.8,-7 2.6,0', '6,-14 5.4,-11', '9.6,-1 11.4,2'], 0.8, 0.65);
  onBothSides((side) => {
    for (const [x, y] of straightPath('4.4,8.4 6.4,9.6 4.8,11.2')) brush.bead(x * side, y, 0.55, INK, 0);
    for (const written of ['7,9 13,7.6 18,8.6', '7,10.8 12,11.4 17,14'])
      brush.line(onSide(smoothPath(written), side), 0.55, 0.7);
  });
}

/** Dessine une tête de lynx. */
export function drawLynx(brush: HeraldryBrush) {
  const coat = '#c9a06a';
  onBothSides((side) => {
    brush.shape(onSide(smoothPath('5,-14 12,-21 17,-27 | 17,-27 19,-18 17,-8'), side), coat, { outline: 1.3 });
    brush.shape(
      onSide(smoothPath('10,-15 14,-20.4 15.6,-21.4 | 15.6,-21.4 16.6,-16 14.6,-11 | 14.6,-11 10,-15'), side),
      toned(coat, -0.4),
      { outline: 0.7, isMatte: true },
    );
    for (const offset of [-1.4, 0, 1.4])
      brush.line(onSide(smoothPath(`17,-26 ${18 + offset},-30 ${19 + offset * 1.6},-34`), side), 1.2, 1);
    brush.shape(
      onSide(
        smoothPath(
          '14,0 21,3 | 21,3 18.6,6 | 18.6,6 23,11 | 23,11 18,12 | 18,12 19,18 | 19,18 13,16.6 | 13,16.6 11.6,22 | 11.6,22 6,14',
        ),
        side,
      ),
      BONE,
      { outline: 1.1 },
    );
  });
  brush.shape(symmetricPath('0,-15 8,-14.6 15,-8 16.4,1 13,9 8,15 0,17.4'), coat, { outline: 1.5, hatches: 6 });
  drawEyes(brush, 7.4, -3, 0.96, '#9fae5a');
  brush.shape(symmetricPath('0,4 5,5 8.4,9.6 5.6,13.6 0,13'), BONE, { outline: 0.9 });
  drawNose(brush, 2.6, 3.2, 3.8);
  brush.line(straightPath('0,6.4 0,11'), 0.95);
  brush.mirroredCurves(['0,11 2.6,12.8 6,11'], 1, 1);
  brush.mirroredCurves(
    ['2.2,-13 2.6,-8.6', '5.6,-13 6.2,-9.4', '12.4,1.4 15.6,1', '12,4.4 15,5', '15,7 18,9', '13,11 16,14'],
    1.1,
    0.85,
  );
  onBothSides((side) => {
    for (const [x, y] of straightPath('4,8.4 5.8,9.6')) brush.bead(x * side, y, 0.5, INK, 0);
    for (const written of ['7,9 14,8 20,8.4', '7,10.6 13,11.6 19,14.4'])
      brush.line(onSide(smoothPath(written), side), 0.5, 0.7);
  });
}
