/**
 * forest-beasts
 * Emblèmes de bêtes des bois, têtes de face : loup, ours, sanglier et renard.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, GOLD, INK, RED, toned } from '../tools/heraldry-colors.js';
import {
  circlePoints,
  onBothSides,
  onSide,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';
import { drawEyes, drawNose } from './beast-parts.js';

/** Dessine une tête d'ours. */
export function drawBear(brush: HeraldryBrush) {
  const coat = '#8f6340';
  onBothSides((side) => {
    brush.shape(onSide(circlePoints(16.4, -17, 7.4, 24), side), coat, { outline: 1.3 });
    brush.shape(onSide(circlePoints(16, -16.2, 4, 18), side), toned(coat, 0.35), { outline: 0.7, isMatte: true });
  });
  brush.shape(
    symmetricPath(
      '0,-21 10,-20 18,-12 | 18,-12 21,-6 | 21,-6 20,-1 | 20,-1 23,5 | 23,5 19.6,8 | 19.6,8 20,14 | 20,14 14,15 | 14,15 11,22 0,25',
    ),
    coat,
    { outline: 1.5, hatches: 9 },
  );
  brush.shape(symmetricPath('0,0 7,1 11,8 9,17 4,20 0,20.4'), toned(coat, 0.42), { outline: 1.1 });
  drawEyes(brush, 8.6, -4.6, 0.86);
  drawNose(brush, 1.6, 5.6, 6.4);
  brush.line(straightPath('0,8 0,13.4'), 1.1);
  brush.mirroredCurves(['0,13.4 3.6,15.4 7.4,12.6'], 1.2, 1);
  brush.mirroredCurves(
    [
      '3.6,-18 4,-15 3.6,-12',
      '8,-17 8.6,-14',
      '14,-10 16.6,-7',
      '14,2 18,3.6',
      '13.4,7 17,9',
      '12,12 15,13',
      '0,17.6 2,17.4',
      '1.4,-9 1.8,-4',
    ],
    0.9,
    0.7,
  );
  onBothSides((side) => brush.bead(6 * side, 11, 0.6, INK, 0));
}

/** Soies dressées sur la tête. */
function drawBristles(brush: HeraldryBrush, coat: string) {
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 3.4;
    brush.shape(
      smoothPath(
        `${x - 2.4},-15 ${x * 1.12 - 0.6},${-29 + Math.abs(i - 4) * 1.5} | ${x * 1.12 - 0.6},${-29 + Math.abs(i - 4) * 1.5} ${x + 2.4},-14`,
      ),
      toned(coat, i % 2 ? -0.3 : -0.15),
      { outline: 1, isMatte: true },
    );
  }
}

/** Défenses et groin. */
function drawTusksAndSnout(brush: HeraldryBrush) {
  onBothSides((side) => {
    brush.shape(
      onSide(smoothPath('7,17.6 14,16.6 17,10 15.6,3.4 | 15.6,3.4 20.4,9 18.4,17.6 10,21.6 | 10,21.6 7,17.6'), side),
      BONE,
      { outline: 1.2 },
    );
  });
  brush.shape(symmetricPath('0,10 7,10.6 10,15 8,20.6 0,22.4'), '#c98f7c', { outline: 1.25 });
  onBothSides((side) =>
    brush.shape(onSide(smoothPath('2,14.6 4.4,13 6.2,15.6 4.6,18 2.2,17.2 2,14.6'), side), INK, {
      outline: 0.5,
      isMatte: true,
    }),
  );
}

/** Dessine une hure de sanglier. */
export function drawBoar(brush: HeraldryBrush) {
  const coat = '#7d5a45';
  drawBristles(brush, coat);
  onBothSides((side) => {
    brush.shape(onSide(smoothPath('9,-13 13,-23 21,-26 | 21,-26 21,-16 14,-8 | 14,-8 9,-13'), side), coat, {
      outline: 1.3,
    });
    brush.line(onSide(smoothPath('12.6,-13 15,-18 19,-22.6'), side), 1, 0.8);
  });
  brush.shape(
    symmetricPath(
      '0,-18 10,-16 16,-7 | 16,-7 20,-2 | 20,-2 17,2 | 17,2 20,8 | 20,8 14.6,9.4 | 14.6,9.4 12,17 10.6,22 0,25',
    ),
    coat,
    { outline: 1.5, hatches: 8 },
  );
  drawEyes(brush, 8, -5.6, 0.8, RED, 0.35);
  drawTusksAndSnout(brush);
  brush.mirroredCurves(
    [
      '1.6,8.4 4,7.4 7,8.2',
      '1.4,5.6 4,4.6 6.6,5.2',
      '2,-14 2.4,-9 1.8,-3',
      '6,-15 6.6,-11',
      '12,0 15.4,1.6',
      '12,5 16,6.8',
    ],
    0.9,
    0.7,
  );
}

/** Dessine une tête de renard. */
export function drawFox(brush: HeraldryBrush) {
  const coat = '#d0743a';
  brush.shape(
    symmetricPath(
      '0,-13 6,-15 | 6,-15 12,-24 18,-29 | 18,-29 20.6,-20 19,-10 | 19,-10 25,1 | 25,1 20,1.4 | 20,1.4 22,7 | 22,7 14,8 7,16 3,23 0,24',
    ),
    coat,
    { outline: 1.5, hatches: 6 },
  );
  onBothSides((side) => {
    brush.shape(
      onSide(smoothPath('11,-16 14.6,-22 17,-24.6 | 17,-24.6 18,-17 16,-11.6 | 16,-11.6 11,-16'), side),
      toned(coat, -0.45),
      { outline: 0.8, isMatte: true },
    );
    brush.shape(
      onSide(
        smoothPath(
          '3,6 10,-.4 18,-1 23.4,1.4 | 23.4,1.4 19.6,2 21,6.4 | 21,6.4 13,7.4 6.4,15 2.6,21.6 | 2.6,21.6 1.6,14 3,6',
        ),
        side,
      ),
      BONE,
      { outline: 0.9 },
    );
  });
  drawEyes(brush, 8.6, -4, 0.86, GOLD, 0.42);
  drawNose(brush, 18.4, 3, 4.4);
  brush.mirroredCurves(
    ['0,-12 1.6,-6 1.4,2', '5,-13.6 5.6,-9', '13,2 17.4,3.4', '11,5 15,5.8', '3.4,8 4.4,13'],
    0.8,
    0.65,
  );
}

/** Mèches du pelage, d'un côté de la tête. */
function drawWolfFur(brush: HeraldryBrush, side: number) {
  for (const [x, y, toX, toY] of [
    [13, 1, 18, 2],
    [12, 6, 17, 8],
    [10, 11, 14, 14],
    [7, -12, 9, -15],
    [3, -9, 4, -13],
    [15, -4, 20, -4],
    [8, 16, 10, 18],
  ])
    brush.line(
      onSide(
        [
          [x, y],
          [(x + toX) / 2, (y + toY) / 2 + 0.7],
          [toX, toY],
        ],
        side,
      ),
      0.8,
      0.7,
    );
}

/** Dessine une tête de loup. */
export function drawWolf(brush: HeraldryBrush, color: string) {
  brush.shape(
    symmetricPath(
      '0,-13 4,-15 9,-19 14,-30 18,-19 19,-9 | 19,-9 25,-3 | 25,-3 20,-1 24,6 | 24,6 18,6 20,13 | 20,13 14,12 13,19 | 13,19 8,20 5,27 0,30',
    ),
    color,
    { outline: 1.5, hatches: 7 },
  );
  onBothSides((side) => {
    brush.shape(onSide(smoothPath('11,-17 14,-25 16,-15 | 16,-15 13,-12 11,-17'), side), toned(color, -0.3), {
      outline: 0.8,
      isMatte: true,
    });
    brush.shape(onSide(smoothPath('3.4,-3 8,-7 12.6,-6.4 | 12.6,-6.4 9.6,-2.4 3.4,-3'), side), GOLD, {
      outline: 1.05,
      isMatte: true,
    });
    brush.bead(8.2 * side, -4.7, 1.15, INK, 0.3);
    brush.line(onSide(smoothPath('2.8,-5 7,-9.6 13.4,-9.4'), side), 1.5);
    brush.line(onSide(smoothPath('4,2 5.6,9 4.6,15'), side), 0.85, 0.7);
    drawWolfFur(brush, side);
    brush.line(onSide(smoothPath('.4,20 3.4,21.6 7,18.4'), side), 1);
  });
  brush.shape(symmetricPath('0,11 4.4,11.6 4,15 1.4,17.4 0,17.6'), INK, { outline: 0.7, isMatte: true });
  brush.line(straightPath('0,17 0,20.6'), 1);
  onBothSides((side) =>
    brush.shape(onSide(straightPath('2.4,21.4 4.6,20.8 3.8,24.6'), side), BONE, { outline: 0.6, isMatte: true }),
  );
  brush.line(straightPath('0,-10 0.2,-2 0,6'), 0.7, 0.5);
}
