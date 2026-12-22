/**
 * painted-shields
 * Les quatre écus du style DnD peint : or, ailes, volutes et cristal.
 */
import { TAU } from '../../../core/constants.js';
import { drawGem } from '../tools/gem.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, GOLD, ICE, RED, TEAL, toned } from '../tools/heraldry-colors.js';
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
import { repeatAlong } from '../tools/trimmings.js';
import { drawWingedDiadem } from './crests.js';
import { paintQuarters, paintRays, paintWaves } from './field-divisions.js';
import { layShield, type PlaceSign } from './shield-parts.js';

/** Aile de plumes blanches sur le flanc de l'écu. */
export function drawWing(brush: HeraldryBrush, side: number) {
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 7; i++) {
      const angle = -1.35 + i * 0.33,
        length = (row ? 17 : 27) - i * (row ? 1 : 1.7);
      brush.shape(
        onSide(
          moved(
            smoothPath(`0,-3 ${length * 0.5},-4.6 ${length},-.6 | ${length},-.6 ${length * 0.6},3.6 0,3`),
            26 + (row ? 0 : 5) * Math.cos(angle),
            -16 + i * 5 + (row ? 0 : 2) * Math.sin(angle),
            1,
            angle,
          ),
          side,
        ),
        row ? '#e6c878' : '#f4ecd6',
        { outline: 1, shade: 0.55 },
      );
      brush.line(
        onSide(
          moved(
            [
              [3, 0],
              [length * 0.8, -0.3],
            ],
            26,
            -16 + i * 5,
            1,
            angle,
          ),
          side,
        ),
        0.5,
        0.5,
      );
    }
  brush.ribbon(onSide(smoothPath('27,22 33,4 31,-14 23,-28'), side), [4, 6], GOLD, { outline: 1.2 });
}

/** Dessine l'écu ailé. */
export function drawWingedShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  onBothSides((side) => drawWing(brush, side));
  const outline = symmetricPath(
    '0,-41 10,-44 17,-40 | 17,-40 27,-42 32,-48 | 32,-48 34,-24 33,2 27,24 14,38 | 14,38 6,42 0,53',
  );
  layShield(brush, outline, GOLD, dye, paintRays, 5.8);
  placeSign(0, -2, 0.84);
  drawGem(brush, 0, -43, 5, 6.4, TEAL);
}

/** Dessine le bouclier-soleil. */
export function drawSunShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  const count = 16;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TAU - TAU / 4,
      length = i % 2 ? 47 : 55;
    brush.shape(
      moved(
        smoothPath(
          i % 2
            ? `30,-5 40,-5.6 ${length},1 | ${length},1 40,4 30,5`
            : `30,-5.4 42,-3 ${length},0 | ${length},0 42,3 30,5.4`,
        ),
        0,
        2,
        1,
        angle,
      ),
      toned(GOLD, i % 2 ? -0.14 : 0.06),
      { outline: 1.2 },
    );
  }
  const outline = circlePoints(0, 2, 36, 64);
  layShield(brush, outline, GOLD, dye, paintRays, 6.4);
  repeatAlong(outline, 3.2, 18.5, (x, y) => brush.bead(x, y, 2.1, RED, 0.7));
  placeSign(0, 2, 0.8);
}

/** Dessine le cartouche d'or. */
export function drawGoldenCartouche(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  const outline = symmetricPath(
    '0,-46 12,-44 20,-37 | 20,-37 30,-41 37,-33 | 37,-33 30,-22 34,-6 31,10 | 31,10 40,17 34,28 | 34,28 24,27 17,37 0,50',
  );
  layShield(brush, outline, GOLD, dye, paintWaves, 6);
  const drawVolute = (written: string, width: [number, number]) =>
    onBothSides((side) => brush.ribbon(onSide(smoothPath(written), side), width, toned(GOLD, 0.1), { outline: 1.15 }));
  drawVolute('19,-38 30,-47 42,-40 41,-29 32,-29 32,-35 36,-36', [5, 2]);
  drawVolute('30,12 41,9 47,19 40,29 32,25 35,19', [5, 2]);
  drawVolute('2,49 12,51 18,45 14,39 9,42', [4.6, 1.8]);
  drawVolute('2,-46 9,-53 17,-49 14,-43', [4, 1.6]);
  placeSign(0, -1, 0.78);
  drawGem(brush, 0, -47, 4.6, 6, RED);
  for (const side of [-1, 1]) brush.bead(side * 32, -8, 2, BONE, 0.7);
}

/** Un cristal pointu, avec sa facette éclairée ; `onCrystal` pose les points à sa place. */
function drawCrystal(brush: HeraldryBrush, length: number, width: number, onCrystal: (points: Point[]) => Point[]) {
  const ridge: Point[] = [
      [0, -width * 0.2],
      [length * 0.7, -width * 0.1],
      [length, 0],
    ],
    upperEdge: Point[] = [
      [0, -width],
      [length * 0.7, -width * 0.7],
    ];
  brush.shape(onCrystal([...upperEdge, [length, 0], [length * 0.7, width * 0.7], [0, width]]), toned(ICE, 0.05), {
    outline: 1.2,
  });
  brush.flatFill(onCrystal([...ridge, ...[...upperEdge].reverse()]), toned(ICE, 0.5));
  brush.line(onCrystal(ridge), 0.7, 0.6);
}

/** Cristaux dressés de chaque côté de l'écu. */
function drawCrystals(brush: HeraldryBrush) {
  onBothSides((side) => {
    for (const [x, y, angle, length, width] of [
      [29, -22, -0.55, 22, 6],
      [34, -4, -0.1, 24, 7],
      [29, 16, 0.4, 21, 6],
    ])
      drawCrystal(brush, length, width, (points) => onSide(moved(points, x, y, 1, angle), side));
  });
}

/** Dessine l'écu de cristal. */
export function drawCrystalShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign, isCapital: boolean) {
  drawCrystals(brush);
  const outline = symmetricPath('0,-42 24,-42 | 24,-42 38,-20 | 38,-20 33,22 | 33,22 0,52');
  layShield(brush, outline, GOLD, dye, paintQuarters, 6);
  for (const [x, y] of straightPath('-34,-20 34,-20 -29.6,20 29.6,20')) drawGem(brush, x, y, 3.4, 4.4, ICE);
  placeSign(0, 2, 0.84);
  if (isCapital) drawWingedDiadem(brush, -42);
}
