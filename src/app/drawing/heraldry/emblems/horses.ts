/**
 * horses
 * Tête de cheval de profil ; avec une corne, c'est la licorne.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { GOLD, INK, toned } from '../tools/heraldry-colors.js';
import { smoothPath } from '../tools/heraldry-shapes.js';

/** Crinière au vent. */
function drawHorseMane(brush: HeraldryBrush, maneColor: string) {
  for (let i = 0; i < 9; i++) {
    const x = 6 + i * 1.25,
      y = -19 + i * 5.4;
    brush.shape(
      smoothPath(
        `${x - 5},${y - 3} ${x + 6},${y - 2} ${x + 11 - i * 0.3},${y + 7} | ${x + 11 - i * 0.3},${y + 7} ${x + 3},${y + 6.4} ${x - 4},${y + 5}`,
      ),
      toned(maneColor, i % 2 ? 0.12 : -0.06),
      { outline: 1, isMatte: true },
    );
    brush.line(smoothPath(`${x},${y} ${x + 5},${y + 1.6} ${x + 8},${y + 5}`), 0.6, 0.6);
  }
}

/** Corne torsadée de la licorne. */
function drawHorn(brush: HeraldryBrush) {
  brush.shape(smoothPath('-9.6,-16 -20,-34 | -20,-34 -4.6,-19'), GOLD, { outline: 1.2 });
  for (const share of [0.18, 0.4, 0.62])
    brush.line(
      [
        [-9.6 - 10.4 * share, -16 - 18 * share],
        [-8.4 - 10 * share, -19.4 - 14.6 * share],
        [-4.6 - 15.4 * share, -19 - 15 * share],
      ],
      0.85,
      0.85,
    );
}

/** Dessine une tête de cheval, ou de licorne avec sa corne. */
export function drawHorseHead(brush: HeraldryBrush, coat: string, maneColor: string, hasHorn?: boolean) {
  drawHorseMane(brush, maneColor);
  brush.shape(
    smoothPath(
      '2,-20 9,-17 14,-6 17,10 19,29 | 19,29 -9,29 | -9,29 -5,19 -4,10 -6,3 | -6,3 -12,7 -18,13.6 | -18,13.6 -24,14 -27,9 -25,3 | -25,3 -18,-7 -11,-16 -4,-20 2,-20',
    ),
    coat,
    { outline: 1.55, hatches: 9 },
  );
  brush.shape(smoothPath('0,-18 1,-28 6,-32 | 6,-32 9,-25 7,-16'), coat, { outline: 1.3 });
  brush.shape(smoothPath('3,-20 3.6,-26 5.8,-28.4 | 5.8,-28.4 7,-23 5.6,-18.6'), toned(coat, -0.35), {
    outline: 0.6,
    isMatte: true,
  });
  for (const written of ['6,-22 0,-21 -5,-17 -7,-12 | -7,-12 -2,-14 4,-15', '6,-20 2,-14 0,-8 | 0,-8 6,-11 9,-15'])
    brush.shape(smoothPath(written), maneColor, { outline: 1, isMatte: true });
  brush.shape(smoothPath('-11,-6.6 -7.6,-9 -4.4,-6.4 | -4.4,-6.4 -7.6,-4.6 -11,-6.6'), INK, {
    outline: 0.9,
    isMatte: true,
  });
  brush.line(smoothPath('-12.6,-8.6 -8,-11.4 -3.4,-8.4'), 1);
  brush.shape(smoothPath('-23.6,5.6 -21.6,4.4 -20.6,6.6 | -20.6,6.6 -22.4,8 -23.6,5.6'), INK, {
    outline: 0.5,
    isMatte: true,
  });
  brush.line(smoothPath('-24.6,11 -20,10.6 -16,8.6'), 1.1);
  for (const written of [
    '-5,2 -1,-1 1,-6',
    '-16,-1 -13,2 -14,6',
    '2,8 5,15 5,23',
    '-1,13 0,20 -2,26',
    '11,4 13,14 13.6,24',
    '-19,1 -17.6,-2',
  ])
    brush.line(smoothPath(written), 0.85, 0.65);
  if (hasHorn) {
    drawHorn(brush);
  }
}
