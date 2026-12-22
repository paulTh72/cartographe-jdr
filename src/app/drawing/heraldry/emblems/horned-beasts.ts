/**
 * horned-beasts
 * Emblèmes de bêtes à cornes, têtes de face : cerf, taureau et bélier.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, GOLD, INK, toned } from '../tools/heraldry-colors.js';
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
import { drawEyes, drawNose } from './beast-parts.js';

/** Dessine une tête de taureau. */
export function drawBull(brush: HeraldryBrush) {
  const coat = '#7a4634';
  onBothSides((side) => {
    brush.ribbon(
      onSide(smoothPath('9,-15 19,-15 27,-19 27,-28 22,-32'), side),
      (share) => 7.6 * (1 - share) + 0.8,
      BONE,
      { outline: 1.3 },
    );
    for (let i = 0; i < 3; i++)
      brush.line(
        onSide(
          smoothPath(
            `${13 + i * 4},${-18.4 - i * 0.6} ${14.6 + i * 4},${-15 - i * 0.8} ${14 + i * 4},${-11.6 - i * 1.6}`,
          ),
          side,
        ),
        0.75,
        0.7,
      );
    brush.shape(onSide(smoothPath('10,-10 18,-12 26,-7 | 26,-7 20,-3 11,-4'), side), coat, { outline: 1.2 });
    brush.line(onSide(smoothPath('12,-7.4 17,-8 22,-6.8'), side), 0.9);
  });
  brush.shape(symmetricPath('0,-18 9,-17 13,-9 11.6,1 9,10 10,18 7,24 0,26'), coat, { outline: 1.5, hatches: 8 });
  brush.shape(symmetricPath('0,11 7,12 10.4,17.6 7.4,23.6 0,25.4'), toned(coat, 0.42), { outline: 1.1 });
  drawEyes(brush, 7.6, -3.4, 0.78, GOLD, 0.3);
  onBothSides((side) =>
    brush.shape(onSide(smoothPath('3,16 5.6,14.6 7.4,17 5,18.6 3,16'), side), INK, { outline: 0.5, isMatte: true }),
  );
  brush.ring(circlePoints(0, 22.6, 4.8, 28), circlePoints(0, 22.6, 3, 28), GOLD, 0.9, 0.7);
  for (const [x, y] of straightPath('-6,-17 -2,-18 2,-18 6,-17 -4,-13.6 0,-14 4,-13.6 0,-10'))
    brush.shape(moved(smoothPath('-2.6,-2.4 2.4,-2.6 2,2 0,5 | 0,5 -2.4,2 -2.6,-2.4'), x, y), toned(coat, -0.28), {
      outline: 0.75,
      isMatte: true,
    });
  brush.mirroredCurves(['3,-4 3.6,3 3,9', '8.6,3 7.4,8'], 0.85, 0.65);
}

/** Corne enroulée et ses anneaux. */
function drawCurledHorn(brush: HeraldryBrush, side: number) {
  const spiral: Point[] = [];
  for (let i = 0; i <= 46; i++) {
    const share = i / 46,
      angle = -2.5 + share * 7.6,
      radius = 13.4 * (1 - share * 0.74);
    spiral.push([16.4 + Math.cos(angle) * radius, -5 + Math.sin(angle) * radius * 1.08]);
  }
  brush.ribbon(onSide(spiral, side), (share) => 8.6 * (1 - share) + 1.6, '#c79a5c', { outline: 1.3 });
  for (let i = 3; i < 40; i += 3) {
    const [x, y] = spiral[i],
      [toX, toY] = spiral[i + 1],
      distance = Math.hypot(toX - x, toY - y),
      halfWidth = (8.6 * (1 - i / 46) + 1.6) * 0.42;
    brush.line(
      onSide(
        [
          [x - ((toY - y) / distance) * halfWidth, y + ((toX - x) / distance) * halfWidth],
          [x + ((toX - x) / distance) * 1, y + ((toY - y) / distance) * 1],
          [x + ((toY - y) / distance) * halfWidth, y - ((toX - x) / distance) * halfWidth],
        ],
        side,
      ),
      0.75,
      0.75,
    );
  }
}

/** Boucles de laine sur le front. */
function drawWoolCurls(brush: HeraldryBrush, coat: string) {
  for (const [x, y, radius] of [
    [-6, -13, 4.4],
    [6, -13, 4.4],
    [0, -16, 5],
    [-3, -10, 3.8],
    [3.4, -10, 3.8],
  ]) {
    brush.shape(
      Array.from({ length: 22 }, (_, step): Point => {
        const angle = (step / 22) * TAU,
          reach = radius * (1 + 0.1 * Math.sin(angle * 5));
        return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
      }),
      toned(coat, 0.25),
      { outline: 1 },
    );
    brush.line(
      smoothPath(`${x - 1.6},${y + 0.6} ${x - 0.4},${y - 1.4} ${x + 1.4},${y - 0.2} ${x + 0.2},${y + 1}`),
      0.7,
      0.7,
    );
  }
}

/** Dessine une tête de bélier. */
export function drawRam(brush: HeraldryBrush) {
  const coat = '#e6dcc4';
  onBothSides((side) => {
    drawCurledHorn(brush, side);
    brush.shape(onSide(smoothPath('7,-3 13,-1 17,5 | 17,5 11,5 7,2'), side), coat, { outline: 1 });
  });
  brush.shape(symmetricPath('0,-14 7,-12 9,-4 7.6,6 6.4,16 3,22 0,23'), coat, { outline: 1.45, hatches: 7 });
  drawEyes(brush, 5.6, -1.6, 0.7, GOLD, -0.1);
  drawWoolCurls(brush, coat);
  drawNose(brush, 16.6, 3.4, 3.6);
  brush.line(straightPath('0,20 0.2,21.6'), 0.8);
  brush.mirroredCurves(['3,4 3.6,9 3,14', '0,21.4 2.4,20.6'], 0.8, 0.65);
}

/** Dessine une tête de cerf. */
export function drawStag(brush: HeraldryBrush, color: string) {
  const antlerColor = toned(color, 0.25);
  onBothSides((side) => {
    const drawAntler = (written: string, width: [number, number]) =>
      brush.ribbon(onSide(smoothPath(written), side), width, antlerColor, { outline: 0.95 });
    drawAntler('13,-20 21,-23 23,-31', [2.8, 0.6]);
    drawAntler('17,-15 25,-13 30,-18', [2.8, 0.6]);
    drawAntler('9,-14 9,-22 5,-28', [2.6, 0.6]);
    drawAntler('4,-6 10,-12 17,-16 18,-25 13,-33', [4, 0.8]);
    brush.shape(onSide(smoothPath('6,-3 13,-9 21,-9 | 21,-9 19,-2 13,2 7,2'), side), color);
    brush.line(onSide(smoothPath('9,-1 13,-4 18,-7'), side), 0.8, 0.7);
  });
  brush.shape(symmetricPath('0,-8 6,-7 9,0 8,8 6,16 6,23 3,28 0,29'), color, { hatches: 7 });
  onBothSides((side) => {
    brush.shape(onSide(smoothPath('3.6,5 6,2.6 8,4 | 8,4 6.4,6.6 3.6,5'), side), INK, { outline: 0.5, isMatte: true });
    brush.line(onSide(smoothPath('3.4,2.6 6,.6 8.4,2'), side), 0.9);
    brush.line(onSide(smoothPath('2.6,9 3.8,15 3.4,20'), side), 0.7, 0.6);
    brush.line(onSide(straightPath('1.6,-4 1,1'), side), 0.7, 0.5);
  });
  brush.shape(symmetricPath('0,21 3.2,21.6 2.4,25 0,26'), INK, { outline: 0.5, isMatte: true });
  brush.line(straightPath('0,-5 0.3,0 0,4'), 0.8, 0.5);
}
