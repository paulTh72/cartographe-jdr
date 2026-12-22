/**
 * pirate-shields
 * Les quatre écus du style pirate : roue de barre, fond de tonneau, voile rapiécée et carapace.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { CORD, DARK_WOOD, GOLD, IRON, LEAF, LEATHER, STEEL, toned, WOOD } from '../tools/heraldry-colors.js';
import {
  boxPoints,
  circlePoints,
  moved,
  onBothSides,
  onSide,
  type Point,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';
import { drawCloth, drawLashing, drawPatch, drawStitches } from '../tools/trimmings.js';
import { drawTricorne } from './crests.js';
import { paintWaves } from './field-divisions.js';
import { drawPlanks, drawRivets, paintField, type PlaceSign } from './shield-parts.js';

/** Dessine la roue de barre. */
export function drawShipWheelShield(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  for (let i = 0; i < 8; i++) {
    const turned = (points: Point[]) => moved(points, 0, 2, 1, (i * TAU) / 8 + TAU / 16);
    brush.ribbon(turned(straightPath('0,-34 0,-43')), [4, 4], WOOD, { outline: 1.2 });
    brush.shape(turned(smoothPath('-2.6,-43 -4.2,-49 -2.6,-56 0,-57.6 2.6,-56 4.2,-49 2.6,-43')), toned(WOOD, 0.1), {
      outline: 1.2,
    });
    brush.line(turned(straightPath('-3,-47 3,-47')), 0.7, 0.7);
  }
  const outline = circlePoints(0, 2, 37, 64);
  brush.shape(outline, WOOD, { outline: 2 });
  brush.border(outline, 0, 9.5, WOOD, 1.4, 2);
  for (let i = 0; i < 8; i++) {
    const turned = (points: Point[]) => moved(points, 0, 2, 1, (i * TAU) / 8);
    brush.line(turned(straightPath('0,-27.6 0.2,-37')), 1.2);
    for (const x of [-4, 4]) brush.bead(...turned([[x, -32]])[0], 1.2, GOLD, 0.6);
    brush.line(turned(smoothPath('8,-29 12,-28.6 15,-26.6')), 0.6, 0.55);
  }
  paintField(brush, circlePoints(0, 2, 28, 90), dye, () => {
    paintWaves(brush, dye);
  });
  placeSign(0, 1, 0.78);
}

/** Dessine le fond de tonneau. */
export function drawBarrelLid(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  for (const side of [1, -1]) {
    const tilted = (points: Point[]) => onSide(moved(points, 0, 6, 1, 0.9), side);
    brush.shape(tilted(smoothPath('-3,34 -4.6,8 -2,-26 6,-55 | 6,-55 6,-28 3.6,8 3,34')), STEEL, { outline: 1.3 });
    brush.line(tilted(smoothPath('0,30 -1,0 2,-34')), 0.8, 0.6);
    brush.shape(tilted(smoothPath('-9,33 0,36 9,33 | 9,33 9.6,37 | 9.6,37 0,40 -9.6,37')), GOLD, { outline: 1.1 });
    brush.ribbon(tilted(straightPath('0,38 0,48')), [4.4, 4], LEATHER, { outline: 1.1 });
  }
  const outline = circlePoints(0, 1, 38, 64);
  brush.shape(outline, WOOD, { outline: 2, drawInside: () => drawPlanks(brush, -38, 38, 7, WOOD) });
  brush.border(outline, 0, 5.6, IRON, 1.3, 2);
  drawRivets(brush, outline, 2.8, 20, toned(IRON, 0.45), 1.5);
  brush.faded(0.94, () => {
    brush.clipTo(circlePoints(0, 1, 32, 64), () =>
      brush.shape(
        symmetricPath('0,-25 27,-22 | 27,-22 27,4 16,21 0,28').map(([x, y], i) => [
          x + Math.sin(i * 2.1) * 0.9,
          y + Math.cos(i * 1.7) * 0.8,
        ]),
        dye,
        { outline: 0, shade: 0.4 },
      ),
    );
  });
  for (let i = 0; i < 14; i++) {
    const x = brush.random(-22, 22),
      y = brush.random(-24, 12);
    brush.segment([x, y], [x + 0.5, y + brush.random(4, 9)], 0.9, 0.8, '#c0935c');
  }
  placeSign(0, -2, 0.74);
}

/** Dessine la voile rapiécée. */
export function drawPatchedSail(brush: HeraldryBrush, dye: string, placeSign: PlaceSign) {
  onBothSides((side) => brush.pole([37 * side, 55], [36 * side, -52], 4, 3.4));
  brush.pole([-46, -42], [46, -43], 4, 4);
  onBothSides((side) => drawLashing(brush, 36.4 * side, -45.6, 8, 4));
  const outline = smoothPath(
    '-30,-36 -15,-34 0,-36 14,-33 30,-36 | 30,-36 27,-15 29,8 26,30 | 26,30 20,38 | 20,38 15,33 | 15,33 9,43 | 9,43 3,36 | 3,36 -5,44 | -5,44 -11,35 | -11,35 -18,42 | -18,42 -28,33 | -28,33 -26,8 -28,-14 -30,-36',
  );
  for (const [x, y, toX, toY] of [
    [-29, -35, -36, -42],
    [29, -35, 36, -42],
    [-14, -34, -13, -42],
    [14, -33, 14, -42],
    [-26, 8, -36, 10],
    [28, 8, 36, 10],
    [-27, 32, -37, 40],
    [25, 30, 37, 40],
  ])
    brush.ribbon(
      [
        [x, y],
        [toX, toY],
      ],
      [1.7, 1.7],
      CORD,
      { outline: 0.75, isMatte: true },
    );
  drawCloth(brush, outline, dye, { folds: 3, hatches: 9 });
  for (const [x, y, width, height, angle] of [
    [-19, -23, 13, 12, 0.12],
    [19, 22, 13, 12, -0.15],
  ]) {
    const patch = moved(boxPoints(0, 0, width, height), x, y, 1, angle);
    drawPatch(brush, patch, toned(dye, 0.3));
  }
  placeSign(1, 1, 0.8);
  for (const x of [-28, -14, 0, 14, 28]) brush.bead(x, -34, 1.4, GOLD, 0.6);
}

/** Dessine la carapace. */
export function drawTurtleShell(brush: HeraldryBrush, dye: string, placeSign: PlaceSign, isCapital: boolean) {
  onBothSides((side) => {
    brush.shape(onSide(smoothPath('24,-20 36,-32 45,-33 48,-26 42,-16 31,-10'), side), LEAF, {
      outline: 1.4,
      hatches: 4,
    });
    brush.shape(onSide(smoothPath('23,34 33,38 38,47 31,50 20,43'), side), LEAF, { outline: 1.3 });
    for (const [x, y] of straightPath('36,-25 41,-28 40,-22 34,-20'))
      brush.line(onSide(smoothPath(`${x - 1.6},${y} ${x},${y + 1.6} ${x + 1.6},${y}`), side), 0.8, 0.7);
  });
  const outline = symmetricPath('0,-39 15,-37 29,-25 35,-4 32,20 20,40 0,51');
  brush.shape(outline, toned(DARK_WOOD, 0.05), {
    outline: 2,
    drawInside: () => {
      for (let i = 0; i < 13; i++) {
        const angle = (i / 13) * TAU - TAU / 4,
          x = Math.cos(angle),
          y = Math.sin(angle);
        brush.segment([x * 23, 5 + y * 30], [x * 40, 5 + y * 50], 1.2);
        const middleAngle = angle + TAU / 26;
        brush.line(
          smoothPath(
            `${Math.cos(middleAngle - 0.1) * 30},${5 + Math.sin(middleAngle - 0.1) * 38} ${Math.cos(middleAngle) * 31},${5 + Math.sin(middleAngle) * 39.5} ${Math.cos(middleAngle + 0.1) * 30},${5 + Math.sin(middleAngle + 0.1) * 38}`,
          ),
          0.7,
          0.6,
        );
      }
    },
  });
  const fieldEdge: Point[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * TAU;
    fieldEdge.push([Math.cos(angle) * 26, 4 + Math.sin(angle) * 31]);
  }
  brush.shape(fieldEdge, dye, { outline: 1.6, hatches: 7 });
  drawStitches(brush, fieldEdge, 2.2, 4.6, GOLD);
  placeSign(0, 3, 0.74);
  if (isCapital) drawTricorne(brush, -38);
}
