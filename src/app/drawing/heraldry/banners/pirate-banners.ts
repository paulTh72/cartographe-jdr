/**
 * pirate-banners
 * Les quatre bannières du style pirate : pavillons troués, voile rapiécée et flamme.
 */
import { drawShipWheel, drawSkull, drawWingedHourglass } from '../emblems/pirate-emblems.js';
import { drawOctopus } from '../emblems/sea-animals.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, CORD, IRON, RED, toned, WOOD } from '../tools/heraldry-colors.js';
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
import {
  cutHoles,
  drawBall,
  drawCrossbar,
  type DrawMotif,
  drawStaff,
  flyingCloth,
  hangingCloth,
} from './banner-parts.js';

/** Dessine le pavillon au crâne. */
export function drawSkullFlag(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, -41, -64, 72);
  drawBall(brush, -40.6, -67, 3.4);
  brush.onCloth(flyingCloth(-40, 1.25), () => {
    const outline = smoothPath(
      '-38,-57 0,-56 38,-58 | 38,-58 43,-46 | 43,-46 36,-41 | 36,-41 44,-29 | 44,-29 37,-22 | 37,-22 45,-9 | 45,-9 34,-6 | 34,-6 39,9 | 39,9 28,4 | 28,4 24,15 | 24,15 0,8 -38,10',
    );
    drawCloth(brush, outline, toned(dye, -0.45), { folds: 3, hatches: 10 });
    brush.placeAt(-1, -24, 0.94, drawMotif ?? (() => drawSkull(brush, BONE)));
    cutHoles(brush, [
      [30, -12, 2.8],
      [-30, -46, 2],
    ]);
    brush.curve('-32,-2 -28,2 -30,8', 1, 0.9);
  });
  for (const y of [-54, -33, -12, 6]) drawLashing(brush, -40.8, y, 6.4, 2);
}

/** Dessine la voile à la pieuvre. */
export function drawOctopusSail(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, 0, -66, 72, undefined, 4.6);
  drawCrossbar(brush, -52, 44);
  drawLashing(brush, 0, -55, 8, 4);
  onBothSides((side) => {
    brush.line(smoothPath(`${38 * side},-52 ${40 * side},-38 ${37 * side},-28`), 1.4, 1, CORD);
    brush.ribbon(onSide(smoothPath('38,-51 41,-38 38,-26'), side), [1.5, 1.5], CORD, { outline: 0.6, isMatte: true });
    brush.shape(moved(symmetricPath('0,-6 4.4,-3 4.4,3 0,6'), 38 * side, -21), WOOD, { outline: 1.2 });
    brush.bead(38 * side, -21, 1.8, IRON, 0.8);
  });
  for (let x = -33; x <= 33; x += 11) drawLashing(brush, x, -54, 5, 2);
  brush.onCloth(hangingCloth(1.6), () => {
    const outline = smoothPath(
      '-36,-48 -18,-45 0,-48 18,-45 36,-48 | 36,-48 32,-20 34,6 37,34 | 37,34 29,44 | 29,44 24,36 | 24,36 15,48 | 15,48 8,40 | 8,40 -2,50 | -2,50 -10,39 | -10,39 -19,47 | -19,47 -25,38 | -25,38 -36,42 | -36,42 -33,10 -32,-18 -36,-48',
    );
    drawCloth(brush, outline, dye, {
      folds: 3,
      hatches: 11,
      drawUnder: () => {
        for (const x of [-20, 4, 28]) brush.flatFill(boxPoints(x, 0, 12, 120), toned(dye, 0.42));
      },
    });
    brush.placeAt(0, -4, 1, drawMotif ?? (() => drawOctopus(brush, '#8a4f3c')));
    const patch = moved(boxPoints(0, 0, 13, 11), 25, 28, 1, -0.2);
    drawPatch(brush, patch, toned(dye, 0.5));
  });
}

/** Dessine le pavillon à la barre. */
export function drawWheelFlag(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, -40, -64, 72);
  brush.shape(circlePoints(-39.6, -67, 3.8, 20), WOOD, { outline: 1.1 });
  brush.onCloth(flyingCloth(-39, 1.2), () => {
    const outline = smoothPath('-37,-56 0,-55 40,-57 | 40,-57 36,-36 41,-14 38,8 | 38,8 0,10 -37,9');
    drawCloth(brush, outline, dye, {
      folds: 3,
      hatches: 8,
      drawUnder: () => {
        brush.flatFill(straightPath('-37,-60 -20,-60 42,-4 42,14 24,14 -37,-42'), toned(dye, 0.55));
        brush.flatFill(straightPath('42,-60 24,-60 -37,-4 -37,14 -20,14 42,-42'), toned(dye, 0.55));
        for (const seam of [
          straightPath('-20,-57 41,-4'),
          straightPath('-37,-42 22,10'),
          straightPath('24,-57 -37,-4'),
          straightPath('41,-42 -20,10'),
        ] as Point[][])
          brush.line(seam, 0.9, 0.8);
      },
    });
    drawStitches(brush, outline, 2.6, 3.6);
    brush.placeAt(1, -23, 0.88, drawMotif ?? (() => drawShipWheel(brush, WOOD)));
    const patch = moved(boxPoints(0, 0, 12, 11), -27, -46, 1, 0.15);
    drawPatch(brush, patch, toned(dye, 0.3));
  });
  for (const y of [-53, -32, -11, 5]) drawLashing(brush, -39.8, y, 6.4, 2);
}

/** Dessine la flamme au sablier. */
export function drawHourglassPennon(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, -46, -64, 72);
  brush.shape(moved(symmetricPath('0,-11 4,-3 0,3'), -45.6, -66), IRON, { outline: 1.1 });
  brush.onCloth(flyingCloth(-45, 1.2), () => {
    const outline = smoothPath(
      '-43,-56 -10,-54 20,-49 60,-52 | 60,-52 47,-41 | 47,-41 56,-31 | 56,-31 41,-27 | 41,-27 57,-12 | 57,-12 20,-6 -10,0 -43,4',
    );
    drawCloth(brush, outline, toned(dye, -0.12), {
      folds: 4,
      hatches: 10,
      drawUnder: () => {
        brush.flatFill(straightPath('-43,-60 60,-60 60,-46 20,-42 -43,-46'), toned(dye, 0.4));
        brush.flatFill(straightPath('-43,-6 20,-13 60,-20 60,0 -43,10'), toned(dye, 0.4));
      },
    });
    brush.placeAt(-12, -26, 0.72, drawMotif ?? (() => drawWingedHourglass(brush, RED)));
    cutHoles(brush, [[38, -34, 2.2]]);
  });
  for (const y of [-53, -26, -1]) drawLashing(brush, -45.8, y, 6.6, 2);
  brush.ribbon(smoothPath('-45,3 -40,12 -43,22 -39,30'), [1.6, 1.2], CORD, { outline: 0.6, isMatte: true });
}
