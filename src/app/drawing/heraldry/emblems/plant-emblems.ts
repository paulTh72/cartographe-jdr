/**
 * plant-emblems
 * Emblèmes de plantes : fleur de lys, chêne, rose et arbre aux runes.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { DARK_WOOD, GOLD, INK, LEAF, toned } from '../tools/heraldry-colors.js';
import {
  circlePoints,
  moved,
  onBothSides,
  onSide,
  type Point,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';

/** Dessine une fleur de lys. */
export function drawLily(brush: HeraldryBrush, color: string) {
  onBothSides((side) =>
    brush.shape(
      onSide(smoothPath('3,6 9,-2 11,-13 20,-19 28,-12 27,-2 20,2 | 20,2 22,-4 19,-9 15,-6 14,2 9,9 5,11'), side),
      color,
    ),
  );
  brush.shape(symmetricPath('0,-30 4,-22 9,-12 7,-1 4,9 0,12'), color);
  onBothSides((side) => {
    brush.shape(onSide(smoothPath('2,13 8,17 11,24 7,27 | 7,27 7,22 3,19 1,18'), side), color);
    brush.line(onSide(smoothPath('8,4 13,-6 19,-14 24,-9'), side), 0.7, 0.6);
  });
  brush.shape(symmetricPath('0,13 3,17 4,24 0,31'), color);
  brush.shape(symmetricPath('0,8 11,8 | 11,8 12,11 11,14 | 11,14 0,14'), toned(color, 0.15));
  brush.line(straightPath('0,-24 0.4,-10 0,5'), 0.8, 0.65);
  brush.line(straightPath('0,17 0,27'), 0.6, 0.6);
  for (const x of [-6, 0, 6]) brush.segment([x - 1.6, 11], [x + 1.6, 11.2], 0.7, 0.7);
}

/** Dessine un chêne à glands dorés. */
export function drawOak(brush: HeraldryBrush, leafColor: string) {
  const wood = DARK_WOOD;
  for (const written of ['1,20 9,27 17,28', '-1,20 -9,27 -18,27', '0,20 1,28 3,31'])
    brush.ribbon(smoothPath(written), [4, 0.7], wood, { outline: 0.9 });
  brush.ribbon(smoothPath('0,24 -1,10 0,-6'), [7.5, 3.4], wood, { outline: 1.1 });
  for (const written of ['0,8 8,2 14,-3', '0,5 -8,0 -15,-3', '0,-2 5,-9 7,-16', '0,-1 -5,-9 -8,-15'])
    brush.ribbon(smoothPath(written), [3, 1], wood, { outline: 0.8 });
  const clumps = [
    [-17, -7, 9],
    [17, -8, 9],
    [-9, -19, 9.5],
    [9, -20, 9.5],
    [0, -28, 7.5],
    [0, -13, 9],
  ];
  clumps.forEach(([x, y, radius], i) => {
    const outline = Array.from({ length: 44 }, (_, step): Point => {
      const angle = (step / 44) * TAU,
        reach = radius * (1 + 0.13 * Math.abs(Math.sin(angle * 3.5 + i)) - 0.05);
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.92];
    });
    brush.shape(outline, toned(leafColor, i % 2 ? 0.04 : -0.06), { outline: 1.05, hatches: 4 });
    for (let step = 0; step < 5; step++) {
      const veinX = x + brush.random(-0.6, 0.6) * radius,
        veinY = y + brush.random(-0.6, 0.5) * radius;
      brush.line(
        smoothPath(`${veinX - 1.7},${veinY + 0.6} ${veinX},${veinY - 1} ${veinX + 1.7},${veinY + 0.6}`),
        0.6,
        0.65,
      );
    }
  });
  for (const [x, y] of straightPath('-15,-4 13,-6 -6,-22 8,-15 1,-28 19,-12')) {
    brush.shape(circlePoints(x, y, 1.9, 14, 2.4), GOLD, { outline: 0.6, isMatte: true });
    brush.segment([x - 2, y - 1.4], [x + 2, y - 1.4], 1.3);
  }
}

/** Dessine un arbre du monde. */
export function drawRuneTree(brush: HeraldryBrush, color: string) {
  for (const written of ['0,18 8,22 13,29 21,28', '0,18 -8,22 -13,29 -21,28', '0,18 3,25 3,31', '0,18 -3,25 -4,31'])
    brush.ribbon(smoothPath(written), [4.4, 0.7], color, { outline: 1 });
  brush.ribbon(smoothPath('0,23 .6,4 0,-16'), [7, 4], color, { outline: 1.2, hatches: 5 });
  for (const written of [
    '0,4 9,1 14,-7 11,-13 7,-10',
    '0,-4 10,-9 20,-10 24,-18 19,-21',
    '0,-12 6,-18 13,-22 12,-29 7,-28',
  ])
    onBothSides((side) => brush.ribbon(onSide(smoothPath(written), side), [3.8, 0.9], color, { outline: 1 }));
  brush.ribbon(smoothPath('0,-12 .4,-22 0,-31'), [4, 0.8], color, { outline: 1 });
  onBothSides((side) => {
    for (const [x, y, angle] of [
      [16, -3, 0.5],
      [23, -8, 0.2],
      [27, -15, -0.2],
      [17, -25, -0.4],
      [4.6, -22, -1],
      [7, -3, -0.9],
      [10, 6, 0.6],
    ])
      brush.shape(
        onSide(moved(smoothPath('0,0 2.6,-2.6 6.4,0 | 6.4,0 2.6,2.6 0,0'), x, y, 1, angle), side),
        toned(color, 0.25),
        { outline: 0.75, isMatte: true },
      );
  });
  for (const y of [-4, 3, 10, 16]) brush.line(smoothPath(`-1.6,${y} 0,${y + 4} -.8,${y + 7}`), 0.7, 0.65);
}

/** Dessine une rose héraldique. */
export function drawRose(brush: HeraldryBrush, color: string) {
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * TAU + TAU / 10 - TAU / 4;
    brush.shape(moved(smoothPath('14,-4 22,-3 31,0 | 31,0 22,4 14,4'), 0, 0, 1, angle), LEAF, { outline: 1 });
    brush.line(moved(straightPath('17,0 28,0'), 0, 0, 1, angle), 0.6, 0.6);
  }
  for (const [distance, radius, angleOffset, lightness] of [
    [13, 10, 0, 0],
    [7.5, 7, 0.6, 0.14],
  ])
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * TAU + angleOffset - TAU / 4,
        petal = smoothPath(
          `${-radius * 0.35},${-radius * 0.5} ${radius * 0.2},${-radius * 0.95} ${radius * 0.95},${-radius * 0.75} | ${radius * 0.95},${-radius * 0.75} ${radius * 0.75},0 ${radius * 0.95},${radius * 0.75} | ${radius * 0.95},${radius * 0.75} ${radius * 0.2},${radius * 0.95} ${-radius * 0.35},${radius * 0.5}`,
        );
      const onPetal = (points: Point[]) =>
        moved(points, Math.cos(angle) * distance, Math.sin(angle) * distance, 1, angle);
      brush.shape(onPetal(petal), toned(color, lightness), { outline: 1.2, hatches: 2 });
      brush.line(onPetal(smoothPath(`${-radius * 0.2},0 ${radius * 0.3},.6 ${radius * 0.65},0`)), 0.65, 0.6);
      brush.line(
        onPetal(
          smoothPath(
            `${radius * 0.1},${radius * 0.4} ${radius * 0.5},${radius * 0.5}  ${radius * 0.75},${radius * 0.45}`,
          ),
        ),
        0.5,
        0.5,
      );
    }
  brush.shape(circlePoints(0, 0, 5), GOLD, { outline: 1.1 });
  for (let i = 0; i < 8; i++) brush.bead(Math.cos(i) * 3, Math.sin(i) * 3, 0.6, INK, 0);
}
