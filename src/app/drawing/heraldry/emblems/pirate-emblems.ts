/**
 * pirate-emblems
 * Emblèmes de pirates : crâne aux sabres, roue de barre et sablier ailé.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, DARK_WOOD, GOLD, INK, LEATHER, STEEL, toned } from '../tools/heraldry-colors.js';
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
import { drawFeather } from './feather.js';

/** Dessine un crâne sur deux sabres. */
export function drawSkull(brush: HeraldryBrush, color: string) {
  for (const side of [1, -1]) {
    const tilted = (points: Point[]) => moved(points, 0, 6, 1, side * 1.02);
    brush.shape(tilted(smoothPath('-2.4,24 -3.6,0 -1,-18 6,-33 | 6,-33 4.4,-16 3,0 2.4,24')), STEEL, {
      outline: 1.1,
      shade: 0.5,
    });
    brush.line(tilted(smoothPath('0,20 -.8,0 2,-20')), 0.7, 0.6);
    brush.shape(tilted(smoothPath('-7,22 0,24.4 7,22 | 7,22 7.4,25.4 | 7.4,25.4 0,27.4 -7.4,25.4')), GOLD, {
      outline: 0.9,
    });
    brush.ribbon(tilted(smoothPath('0,26 -.6,30 1.4,34')), [3.6, 3], LEATHER, { outline: 0.9 });
    brush.ribbon(tilted(smoothPath('6,24 7.4,31 2.4,34.6')), [1.6, 1.2], GOLD, { outline: 0.75, isMatte: true });
  }
  brush.shape(symmetricPath('0,-24 9,-23 16,-16 17,-6 14,1 | 14,1 9,4 9,12 | 9,12 5,14 0,14.4'), color, {
    outline: 1.5,
    hatches: 8,
  });
  onBothSides((side) => {
    brush.shape(onSide(smoothPath('3,-6 7,-9.4 12.4,-7.4 13,-2 8.4,1.4 3.6,-.6 3,-6'), side), INK, {
      outline: 1,
      isMatte: true,
    });
    brush.line(onSide(smoothPath('2.4,-9.6 7,-12.6 13,-10.6'), side), 0.9);
    brush.line(onSide(smoothPath('9,5 11.6,3.4 13,.6'), side), 0.8, 0.7);
  });
  brush.shape(symmetricPath('0,0 2,4.4 .6,5.4 0,4.4'), INK, { outline: 0.7, isMatte: true });
  brush.line(smoothPath('-9,8.6 0,9.8 9,8.6'), 1);
  for (const x of [-6, -3, 0, 3, 6]) brush.segment([x, 6.8], [x * 1.02, 12.6], 0.85);
  brush.line(smoothPath('4,-23 2.4,-18 5,-15.4 3.6,-12'), 0.95);
  brush.line(straightPath('5,-15.4 8,-16'), 0.6);
  brush.line(smoothPath('-10,-19 -13.6,-14 -14,-9'), 0.6, 0.5);
}

/** Dessine une roue de barre. */
export function drawShipWheel(brush: HeraldryBrush, color: string) {
  for (let i = 0; i < 8; i++) {
    const turned = (points: Point[]) => moved(points, 0, 0, 1, (i * TAU) / 8 + 0.12);
    brush.ribbon(turned(straightPath('0,-4 0,-20')), [2.6, 2.6], color, { outline: 0.9 });
    brush.shape(turned(smoothPath('-1.6,-21 -2.6,-26 -1.2,-31 1.2,-31 2.6,-26 1.6,-21')), toned(color, 0.12), {
      outline: 1,
    });
  }
  brush.ring(circlePoints(0, 0, 22, 60), circlePoints(0, 0, 15.6, 60), color, 1.3, 1);
  for (let i = 0; i < 8; i++) {
    const turned = (points: Point[]) => moved(points, 0, 0, 1, ((i + 0.5) * TAU) / 8 + 0.12);
    brush.line(turned(straightPath('0,-15.6 0,-22')), 0.9);
    brush.line(turned(smoothPath('3,-17 4.6,-18.6 8,-17')), 0.5, 0.6);
    brush.bead(...turned([[-3, -18.4]])[0], 0.8, INK, 0);
    brush.bead(...turned([[3, -18.6]])[0], 0.8, INK, 0);
  }
  brush.shape(circlePoints(0, 0, 6.4), toned(color, 0.1), { outline: 1.2 });
  brush.shape(circlePoints(0, 0, 3), GOLD, { outline: 0.9 });
}

/** Ailes ouvertes du sablier. */
function drawHourglassWings(brush: HeraldryBrush) {
  onBothSides((side) => {
    for (let i = 0; i < 6; i++) {
      const startAngle = 0.95 - i * 0.36,
        x = 9 * side,
        y = -1 + i * 0.2;
      drawFeather(
        brush,
        x,
        y - i * 0.9,
        side > 0 ? startAngle : Math.PI - startAngle,
        18 + i * 1.5,
        5.2,
        i % 2 ? toned(BONE, -0.05) : BONE,
      );
    }
    brush.ribbon(onSide(smoothPath('7,0 12,-6 14,-14'), side), [6, 2.4], BONE, { outline: 1 });
  });
}

/** Dessine un sablier ailé. */
export function drawWingedHourglass(brush: HeraldryBrush, color: string) {
  drawHourglassWings(brush);
  brush.shape(symmetricPath('0,-19 9,-19 | 9,-19 9,-11 2,-1 2,2 9,12 9,20 | 9,20 0,20'), '#dfe4df', {
    outline: 1.2,
    shade: 0.5,
  });
  brush.shape(symmetricPath('0,-9 6.6,-9.4 | 6.6,-9.4 2,-2 0,-1'), color, { outline: 0.6, isMatte: true });
  brush.shape(symmetricPath('0,9 4,14 7.6,19 | 7.6,19 0,19'), color, { outline: 0.6, isMatte: true });
  brush.line(straightPath('0,-1 0,9'), 1, 1, color);
  brush.line(smoothPath('-6.6,-16 -6.6,-11 -3.6,-6'), 0.7, 0.4);
  for (const y of [-21.6, 22.4]) {
    brush.shape(
      smoothPath(
        `-12.6,${y - 2.2} 0,${y - 2.8} 12.6,${y - 2.2} | 12.6,${y - 2.2} 13,${y + 2.2} | 13,${y + 2.2} 0,${y + 2.6} -13,${y + 2.2}`,
      ),
      DARK_WOOD,
      { outline: 1.2 },
    );
    brush.segment([-9, y], [8, y + 0.2], 0.7, 0.6);
  }
  for (const x of [-11, 11])
    brush.ribbon(
      [
        [x, -19.4],
        [x * 1.02, 0],
        [x, 20],
      ],
      [2, 2],
      '#a87a4c',
      { outline: 0.9 },
    );
}
