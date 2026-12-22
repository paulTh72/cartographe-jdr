/**
 * sea-animals
 * Emblèmes d'animaux de mer : pieuvre, crabe et dauphin.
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

/** Dessine un crabe. */
export function drawCrab(brush: HeraldryBrush) {
  const coat = '#c9583c';
  onBothSides((side) => {
    for (const [written] of [['12,4 22,2 27,9 28,16'], ['12,8 20,9 24,16 23,23'], ['10,11 16,15 18,22 15,28']])
      brush.ribbon(onSide(smoothPath(written), side), (share) => 4.4 * (1 - share) + 0.7, toned(coat, -0.08), {
        outline: 1.1,
      });
    brush.ribbon(onSide(smoothPath('12,-3 20,-5 23,-12'), side), [5.4, 4.6], coat, { outline: 1.2 });
    brush.shape(
      onSide(
        smoothPath(
          '19,-11 14.6,-18 17,-27 23,-32 | 23,-32 21.4,-25 23.6,-20.6 | 23.6,-20.6 27,-25 27.4,-30 | 27.4,-30 32,-22 29,-13 23.6,-9.4 19,-11',
        ),
        side,
      ),
      coat,
      { outline: 1.4, hatches: 3 },
    );
    for (const [x, y] of straightPath('18.4,-17 21,-14 26,-16')) brush.bead(x * side, y, 0.9, toned(coat, 0.45), 0.4);
    brush.ribbon(onSide(smoothPath('5,-5 6,-11 6.6,-14'), side), [2, 1.8], coat, { outline: 0.9 });
    brush.bead(6.8 * side, -15.6, 2.6, BONE, 1);
    brush.bead(6.6 * side, -15.4, 1.2, INK, 0.2);
  });
  brush.shape(symmetricPath('0,-8 9,-7 | 9,-7 12,-9 13,-5 | 13,-5 17,-5 17,0 | 17,0 16,8 9,15 0,16.6'), coat, {
    outline: 1.6,
    hatches: 8,
  });
  brush.line(smoothPath('-13,3 -6,-1.4 0,1 6,-1.4 13,3'), 0.9, 0.7);
  brush.mirroredCurves(['3,4 4.6,8 3.4,12', '2,-4 5,-3.4', '2,11.4 0,12'], 0.85, 0.7);
  for (const [x, y, radius] of [
    [-9, 5, 1.4],
    [9, 5, 1.4],
    [-6, 9, 1],
    [6.6, 9.4, 1],
    [0, 5, 1.2],
    [-11, 0, 1],
    [11, 0, 1],
  ])
    brush.shape(circlePoints(x, y, radius, 12), toned(coat, 0.4), { outline: 0.5, isMatte: true });
}

/** Dessine un dauphin qui saute. */
export function drawDolphin(brush: HeraldryBrush) {
  const coat = '#7fa0b4';
  brush.shape(smoothPath('4,-19 13,-28 22,-27 | 22,-27 16,-22 15,-13'), toned(coat, -0.12), { outline: 1.3 });
  brush.shape(smoothPath('13,16 22,16 29,23 | 29,23 20,23.6 | 20,23.6 20,31 | 20,31 11,27 9,20'), toned(coat, -0.08), {
    outline: 1.3,
  });
  brush.shape(
    smoothPath(
      '-31,-3 -24,-7 -18,-9 | -18,-9 -15,-17 -6,-21 5,-20 15,-13 20,-2 18,11 12,21 | 12,21 8,20 | 8,20 10,9 6,1 -2,-2 -12,-1 -20,0 | -20,0 -28,1 -31,-3',
    ),
    coat,
    { outline: 1.55, hatches: 7 },
  );
  brush.shape(
    smoothPath(
      '-30,-2 -22,-3 -14,-5 -4,-6 6,-2 11,7 10,17 | 10,17 8,19 | 8,19 10,9 6,1 -2,-2 -12,-1 -20,0 | -20,0 -28,1 -30,-2',
    ),
    BONE,
    { outline: 0.8 },
  );
  brush.shape(smoothPath('-5,-5 -8,3 -5,11 | -5,11 1,6 4,-3'), toned(coat, -0.18), { outline: 1.2 });
  brush.line(smoothPath('-3,-2 -4.6,3 -4,7'), 0.75, 0.7);
  brush.line(smoothPath('-30,-3 -23,-3.6 -17,-6'), 1.2);
  brush.bead(-12.4, -8.8, 1.7, INK, 0.4);
  brush.line(smoothPath('-15,-11 -12,-12.4 -9.4,-10.6'), 0.9);
  for (const written of [
    '-9,-18 -7,-16 -7,-13',
    '8,-14 13,-6 14,3',
    '2,-17 8,-14.6',
    '14,8 12,14',
    '15,18 21,20.4',
    '14,21 17,26.6',
    '12,-23 16,-25',
  ])
    brush.line(smoothPath(written), 0.8, 0.65);
  for (const written of ['-26,17 -19,13 -13,17 -7,13 -2,16', '-20,24 -14,20 -8,24 -2,20 3,23'])
    brush.line(smoothPath(written), 1.7, 0.95, BONE);
}

/** Dessine une pieuvre. */
export function drawOctopus(brush: HeraldryBrush, color: string) {
  onBothSides((side) => {
    for (const [written, width] of [
      ['3,3 8,12 5,22 9,29 14,27 13,23', 5],
      ['6,2 15,8 16,18 22,22 26,17 23,14', 5.4],
      ['7,0 19,1 26,8 31,3 28,-3 25,-1', 5.6],
      ['6,-4 16,-7 21,-14 28,-14 28,-20 24,-20', 5],
    ] as [string, number][]) {
      const spine = smoothPath(written);
      brush.ribbon(onSide(spine, side), (share) => width * (1 - share) + 0.9, color, { outline: 1.05 });
      for (let step = 3; step < spine.length * 0.72; step += 3)
        brush.bead(
          spine[step][0] * side,
          spine[step][1],
          1 * (1 - step / spine.length) + 0.35,
          toned(color, 0.55),
          0.3,
        );
    }
  });
  brush.shape(symmetricPath('0,-32 7,-30 12,-22 11,-12 8,-5 9,1 5,6 0,7'), color, { outline: 1.5, hatches: 6 });
  for (const [x, y, radius] of [
    [-4, -25, 1.6],
    [2, -27, 1.1],
    [5, -21, 1.7],
    [-6, -18, 1.2],
    [0, -20, 1.3],
    [-2, -14, 0.9],
  ])
    brush.shape(circlePoints(x, y, radius, 14), toned(color, 0.25), { outline: 0.5, isMatte: true });
  onBothSides((side) => {
    brush.shape(onSide(smoothPath('2.6,-6 6,-9 9,-6 | 9,-6 6,-3.4 2.6,-6'), side), BONE, {
      outline: 0.95,
      isMatte: true,
    });
    brush.bead(5.6 * side, -6.2, 1.2, INK, 0.2);
    brush.line(onSide(smoothPath('1.8,-8.6 6,-11.4 10,-8.4'), side), 1.2);
  });
}
