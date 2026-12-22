/**
 * ink-shields
 * Les quatre écus du style DnD encre : boucliers du Nord, pierre à runes et peau tendue.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { CORD, HIDE, IRON, toned, WOOD } from '../tools/heraldry-colors.js';
import {
  circlePoints,
  insetOutline,
  mirrored,
  moved,
  onBothSides,
  onSide,
  type Point,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';
import { drawLashing, drawStitches, repeatAlong } from '../tools/trimmings.js';
import { drawHornedHelmet } from './crests.js';
import { drawPlanks, drawRivets, type PlaceSign } from './shield-parts.js';

/** Deux haches croisées derrière la rondache. */
function drawCrossedAxes(brush: HeraldryBrush) {
  for (const side of [1, -1]) {
    brush.pole([-31 * side, 46], [29 * side, -46], 3.6, 3.2);
    brush.shape(
      onSide(
        moved(
          mirrored(smoothPath('3,-4 -6,-6 -13,-13 | -13,-13 -17,-2 -13,9 | -13,9 -6,4 3,4 | 3,4 3,-4')),
          24,
          -38,
          1,
          0.58,
        ),
        side,
      ),
      IRON,
      { outline: 1.3, hatches: 4 },
    );
  }
}

/** Dessine la rondache du nord. */
export function drawNorthernRoundShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  drawCrossedAxes(brush);
  const outline = circlePoints(0, 2, 37, 64);
  brush.shape(outline, WOOD, {
    outline: 2,
    drawInside: () => {
      drawPlanks(brush, -37, 37, 8, WOOD);
      brush.clipTo(circlePoints(0, 2, 37, 64), () => {
        for (const angle of [0, Math.PI]) {
          const quarter: Point[] = [];
          for (let i = 0; i <= 20; i++) {
            const turn = angle + ((i / 20) * TAU) / 4;
            quarter.push([Math.cos(turn) * 40, 2 + Math.sin(turn) * 40]);
          }
          quarter.push([0, 2]);
          brush.faded(0.8, () => brush.flatFill(quarter, dye));
        }
        brush.line(straightPath('0,-36 0,40'), 1.1);
        brush.line(straightPath('-37,2 37,2'), 1.1);
      });
    },
  });
  brush.border(outline, 0, 5, '#a87a4c', 1.2, 2);
  drawStitches(brush, outline, 2.5, 5);
  brush.shape(circlePoints(0, 2, 23, 48), toned(dye, -0.12), { outline: 1.5, hatches: 4 });
  repeatAlong(circlePoints(0, 2, 23, 48), 2.4, 9, (x, y) => brush.bead(x, y, 1.1, IRON, 0.5));
  placeSign(0, 2, 0.7);
}

/** Dessine la pierre levée. */
export function drawRuneStone(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  const outline = smoothPath(
    '-28,48 -33,20 -34,-12 -27,-36 -10,-50 6,-51 22,-41 33,-18 34,14 30,49 | 30,49 0,52 -28,48',
  );
  brush.shape(outline, '#b3a994', { outline: 2, hatches: 14 });
  const fieldEdge = insetOutline(outline, 11);
  brush.border(outline, 3, 11, toned(dye, 0.12), 1.1);
  brush.outline(insetOutline(outline, 3), 1);
  let i = 0;
  repeatAlong(outline, 7, 8.2, (x, y, angle) => {
    const firstRune = [straightPath('0,-2.8 0,2.8'), straightPath('0,-2.2 2.2,-0.6'), straightPath('0,0.2 2.2,1.8')],
      secondRune = [
        straightPath('-1.4,-2.8 -1.4,2.8'),
        straightPath('1.4,-2.8 1.4,2.8'),
        straightPath('-1.4,-1 1.4,1'),
      ],
      thirdRune = [straightPath('0,2.8 0,-2.8'), straightPath('0,-2.8 2,-0.8'), straightPath('0,-2.8 -2,-0.8')];
    for (const stroke of [firstRune, secondRune, thirdRune][i % 3])
      brush.line(moved(stroke, x, y, 1, angle), 1.1, 0.95);
    i++;
  });
  brush.shape(fieldEdge, toned('#cfc6b2', 0.05), { outline: 1.1 });
  placeSign(0, 1, 0.62);
  brush.curve('-24,-31 -18,-24 -20,-17 -15,-11', 1.1, 0.8);
  brush.curve('27,31 21,35 22,41', 1, 0.8);
  for (const [x, y] of straightPath('-32,49 -25,51 24,51 32,49 4,53'))
    for (const blade of [-1.6, 0, 1.7])
      brush.line(
        smoothPath(`${x + blade * 0.5},${y + 2} ${x + blade},${y - 3} ${x + blade * 2.1},${y - 7}`),
        0.95,
        0.9,
      );
}

/** Dessine le bouclier long. */
export function drawLongShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  const outline = symmetricPath('0,-54 14,-46 25,-28 28,0 25,28 14,46 0,55');
  brush.shape(outline, WOOD, { outline: 2, drawInside: () => drawPlanks(brush, -28, 28, 6, WOOD) });
  for (const y of [-36, 40]) {
    brush.clipTo(outline, () => {
      brush.shape(
        smoothPath(
          `-34,${y - 6} 0,${y - 3} 34,${y - 6} | 34,${y - 6} 34,${y + 4} | 34,${y + 4} 0,${y + 7} -34,${y + 4}`,
        ),
        dye,
        {
          outline: 1.2,
          drawInside: () => {
            for (let x = -27; x < 28; x += 6)
              brush.line(
                [
                  [x, y + 4],
                  [x + 3, y - 3],
                  [x + 6, y + 4],
                ],
                0.8,
                0.8,
              );
          },
        },
      );
    });
  }
  brush.shape(symmetricPath('0,-24 13,-21 19,-8 19,14 12,27 0,30'), toned(dye, -0.1), { outline: 1.4, hatches: 5 });
  brush.border(outline, 0, 3.6, IRON, 1, 2);
  drawRivets(brush, outline, 1.9, 17, toned(IRON, 0.4), 1.2);
  placeSign(0, 3, 0.62);
}

/** Cadre de perches liées. */
function drawHideFrame(brush: HeraldryBrush) {
  onBothSides((side) => {
    brush.pole([31 * side, 50], [33 * side, -45], 3.6, 3.2);
  });
  brush.pole([-42, -35], [42, -36], 3.6, 3.6);
  brush.pole([-42, 42], [42, 43], 3.6, 3.6);
  onBothSides((side) => {
    drawLashing(brush, 32.4 * side, -38, 7);
    drawLashing(brush, 31.4 * side, 40, 7);
  });
}

/** Dessine la peau tendue. */
export function drawStretchedHide(brush: HeraldryBrush, dye: string, placeSign: PlaceSign, isCapital: boolean) {
  drawHideFrame(brush);
  const outline = smoothPath(
    '-24,-31 -10,-27 0,-29 12,-27 25,-31 | 25,-31 22,-18 24,0 21,18 25,37 | 25,37 10,33 0,36 -12,33 -25,37 | -25,37 -21,18 -24,2 -21,-14 -24,-31',
  );
  for (const [x, y, toX, toY] of [
    [-24, -30, -32, -36],
    [25, -30, 33, -36],
    [-24, 36, -32, 42],
    [25, 36, 32, 42],
    [-23, 2, -32, 3],
    [23, 2, 32, 3],
    [0, -29, 0, -35],
    [0, 35, 0, 42],
  ])
    brush.ribbon(
      [
        [x, y],
        [toX, toY],
      ],
      [1.6, 1.6],
      CORD,
      { outline: 0.7, isMatte: true },
    );
  brush.shape(outline, HIDE, { outline: 1.7, hatches: 10 });
  brush.faded(0.75, () => {
    brush.shape(circlePoints(0, 3, 23, 50), dye, { outline: 0, shade: 0.3 });
  });
  for (let i = 0; i < 30; i++) {
    const angle = (i / 30) * TAU;
    brush.segment(
      [Math.cos(angle) * 22.6, 3 + Math.sin(angle) * 22.6],
      [Math.cos(angle + 0.1) * (24 + brush.random(0, 2)), 3 + Math.sin(angle + 0.1) * (24 + brush.random(0, 2))],
      1.1,
      0.8,
    );
  }
  placeSign(0, 3, 0.72);
  if (isCapital) drawHornedHelmet(brush, -42);
}
