/**
 * crests
 * Coiffes des capitales, une par style : couronne royale, couronne murale, casque à cornes, diadème ailé et tricorne.
 */
import { drawGem } from '../tools/gem.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BLUE, BONE, GOLD, IRON, RED, TEAL, toned } from '../tools/heraldry-colors.js';
import {
  boxPoints,
  moved,
  onBothSides,
  onSide,
  type Point,
  smoothPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';

/** Couronne royale à perles (aquarelle). */
export function drawRoyalCrown(brush: HeraldryBrush, y: number, width: number) {
  brush.shape(
    symmetricPath(
      `0,${y - 15} 5,${y - 10} | 5,${y - 10} ${width * 0.55},${y - 18} | ${width * 0.55},${y - 18} ${width * 0.62},${y - 9} | ${width * 0.62},${y - 9} ${width * 1.05},${y - 15} | ${width * 1.05},${y - 15} ${width * 0.86},${y} | ${width * 0.86},${y} 0,${y + 2}`,
    ),
    GOLD,
    { outline: 1.4, hatches: 5 },
  );
  for (const [x, rise, radius] of [
    [0, -17.4, 2.6],
    [width * 0.55, -20, 2.2],
    [-width * 0.55, -20, 2.2],
    [width * 1.05, -17, 2],
    [-width * 1.05, -17, 2],
  ])
    brush.bead(x, y + rise, radius, BONE, 0.8);
  brush.shape(
    smoothPath(
      `${-width * 0.88},${y - 1} 0,${y + 1.4} ${width * 0.88},${y - 1} | ${width * 0.88},${y - 1} ${width * 0.86},${y + 4.6} | ${width * 0.86},${y + 4.6} 0,${y + 7} ${-width * 0.86},${y + 4.6}`,
    ),
    toned(GOLD, 0.12),
    { outline: 1.2 },
  );
  for (const [x, gemColor] of [
    [-14, BLUE],
    [0, RED],
    [14, BLUE],
  ] as [number, string][])
    brush.shape(moved(smoothPath('-3,0 0,-2 3,0 0,2'), x, y + 3.4 - Math.abs(x) * 0.07), gemColor, {
      outline: 0.7,
      isMatte: true,
    });
}

/** Couronne murale en fer (Brigandine). */
export function drawMuralCrown(brush: HeraldryBrush, y: number, width: number) {
  const outline: Point[] = [[-width, y + 4]];
  for (let i = 0; i < 5; i++) {
    const toothX = -width + (i * 2 * width) / 5 + 0.8;
    outline.push(
      [toothX, y - 12],
      [toothX + width * 0.27, y - 12],
      [toothX + width * 0.27, y - 6.5],
      [toothX + width * 0.4 - 0.8, y - 6.5],
    );
  }
  outline.pop();
  outline.push([width, y + 4]);
  brush.shape(outline, IRON, { outline: 1.5, hatches: 7 });
  brush.shape(boxPoints(0, y + 2.6, 2 * width + 5, 4.6), toned(IRON, 0.14), { outline: 1.2 });
  for (let x = -width + 3; x < width; x += 7.4) brush.bead(x, y + 2.6, 1.1, toned(IRON, 0.35), 0.5);
  for (const x of [-width * 0.6, -width * 0.2, width * 0.2, width * 0.6]) {
    brush.segment([x, y - 4], [x + 0.1, y - 0.6], 1.7);
  }
}

/** Cornes du casque, striées à la base. */
function drawHelmetHorns(brush: HeraldryBrush, y: number) {
  onBothSides((side) => {
    brush.ribbon(
      onSide(smoothPath(`13,${y - 6} 25,${y - 7} 33,${y - 14} 33,${y - 25}`), side),
      (share) => 8.6 * (1 - share) + 0.8,
      BONE,
      { outline: 1.3 },
    );
    for (let i = 0; i < 4; i++)
      brush.line(
        onSide(
          smoothPath(
            `${18 + i * 4.4},${y - 10 - i * 1.6} ${20 + i * 3.8},${y - 7 - i * 2.4} ${20.4 + i * 3.6},${y - 4 - i * 2.6}`,
          ),
          side,
        ),
        0.75,
        0.7,
      );
  });
}

/** Casque à cornes (DnD encre). */
export function drawHornedHelmet(brush: HeraldryBrush, y: number) {
  drawHelmetHorns(brush, y);
  brush.shape(symmetricPath(`0,${y - 20} 9,${y - 17} 15,${y - 7} 16,${y + 4} | 16,${y + 4} 0,${y + 5}`), IRON, {
    outline: 1.5,
    hatches: 6,
  });
  brush.ribbon(
    [
      [0, y - 20],
      [0.3, y + 4],
    ],
    [4.6, 5],
    toned(IRON, 0.2),
    { outline: 1 },
  );
  brush.shape(
    smoothPath(`-17,${y} 0,${y + 2} 17,${y} | 17,${y} 17,${y + 5} | 17,${y + 5} 0,${y + 7} -17,${y + 5}`),
    toned(GOLD, -0.1),
    { outline: 1.2 },
  );
  for (const x of [-13, -7, 7, 13]) brush.bead(x, y + 3, 1.2, toned(GOLD, 0.3), 0.5);
  brush.bead(0, y - 21, 2.4, GOLD, 0.8);
}

/** Diadème ailé (DnD peint). */
export function drawWingedDiadem(brush: HeraldryBrush, y: number) {
  onBothSides((side) => {
    for (let i = 4; i >= 0; i--)
      brush.shape(
        onSide(
          moved(
            smoothPath(`0,-2 ${11 - i},-3.8 ${22 - i * 1.6},0 | ${22 - i * 1.6},0 ${11 - i},2.8 0,2`),
            13 - i * 0.8,
            y - 1 - i * 2.6,
            1,
            -0.2 - i * 0.25,
          ),
          side,
        ),
        toned(i % 2 ? '#f4ecd6' : '#e9dcb8', 0.05),
        { outline: 1 },
      );
  });
  brush.shape(
    symmetricPath(`0,${y - 26} 4,${y - 15} 10,${y - 9} 18,${y - 7} | 18,${y - 7} 16,${y + 3} | 16,${y + 3} 0,${y + 5}`),
    GOLD,
    { outline: 1.4 },
  );
  drawGem(brush, 0, y - 9, 5.4, 7.6, TEAL);
  for (const x of [-9.6, 9.6]) drawGem(brush, x, y - 2, 2.6, 3.2, RED);
  brush.bead(0, y - 27, 2.3, BONE, 0.7);
  brush.line(smoothPath(`-14,${y + 0.6} 0,${y + 2.4} 14,${y + 0.6}`), 0.8, 0.6);
}

/** Tricorne à plumes (pirate). */
export function drawTricorne(brush: HeraldryBrush, y: number) {
  brush.shape(symmetricPath(`0,${y - 21} 9,${y - 20} 16,${y - 12} 17,${y - 2} | 17,${y - 2} 0,${y}`), '#4d3a30', {
    outline: 1.4,
    hatches: 5,
  });
  brush.shape(
    smoothPath(
      `-33,${y - 8} -20,${y - 11} -8,${y - 5} 0,${y - 1} 8,${y - 5} 20,${y - 11} 33,${y - 8} | 33,${y - 8} 24,${y + 3} 10,${y + 7} 0,${y + 8} -10,${y + 7} -24,${y + 3} -33,${y - 8}`,
    ),
    '#5f4838',
    { outline: 1.5, hatches: 6 },
  );
  brush.curve(
    `-30,${y - 7} -19,${y - 8.6} -8,${y - 2.6} 0,${y + 1.4} 8,${y - 2.6} 19,${y - 8.6} 30,${y - 7}`,
    1.8,
    1,
    GOLD,
  );
  for (const [angle, length] of [
    [-1.15, 25],
    [-0.85, 27],
    [-0.55, 24],
  ])
    brush.shape(
      moved(
        smoothPath(`0,-1.6 ${length * 0.5},-5 ${length},-3 | ${length},-3 ${length * 0.6},2 0,1.6`),
        17,
        y - 6,
        1,
        angle,
      ),
      angle == -0.85 ? BONE : '#c0473a',
      { outline: 1 },
    );
  brush.bead(17, y - 5, 2.6, GOLD, 0.8);
}
