/**
 * ink-banners
 * Les quatre bannières du style DnD encre : étendard à languettes, peau de bête, tenture entre deux dragons, bande à
 * runes.
 */
import { TAU } from '../../../core/constants.js';
import { drawRaven } from '../emblems/birds.js';
import { drawSerpent } from '../emblems/dragons.js';
import { drawWolf } from '../emblems/forest-beasts.js';
import { drawRuneTree } from '../emblems/plant-emblems.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, HIDE, INK, IRON, PALE_CLOTH, toned, WOOD } from '../tools/heraldry-colors.js';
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
import { drawCloth, drawFringe, drawLashing, repeatAlong } from '../tools/trimmings.js';
import { drawCrossbar, drawLoops, type DrawMotif, drawStaff, hangingCloth } from './banner-parts.js';

/** Dessine l'étendard au corbeau. */
export function drawRavenBanner(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, -40, -64, 72);
  brush.shape(moved(smoothPath('-3,4 -5,-4 0,-13 5,-4 3,4'), -39.6, -66), IRON, { outline: 1.2 });
  brush.ribbon(smoothPath('-40,-52 -10,-54 20,-53 44,-54'), [3.6, 3], WOOD, { outline: 1.2 });
  brush.onCloth(hangingCloth(1), () => {
    const outline: Point[] = [[-38, -50]];
    for (let i = 0; i <= 30; i++) {
      const angle = ((i / 30) * TAU) / 4;
      outline.push([-38 + Math.cos(angle) * 79, -50 + Math.sin(angle) * 80]);
    }
    for (let i = 1; i < 9; i++) {
      const angle = ((i / 9) * TAU) / 4,
        onEdge = (points: Point[]) => moved(points, -38 + Math.cos(angle) * 78, -50 + Math.sin(angle) * 79, 1, angle);
      brush.shape(onEdge(smoothPath('0,-3.4 11,-4 17,-1 | 17,-1 10,3.6 0,3.4')), toned(dye, i % 2 ? -0.25 : 0.35), {
        outline: 1,
      });
    }
    drawCloth(brush, outline, dye, { folds: 3, hatches: 10 });
    brush.border(outline, 2.4, 6, toned(dye, 0.45));
    let count = 0;
    repeatAlong(outline, 4.2, 7, (x, y, angle) => {
      brush.line(moved(straightPath('-2,1.4 0,-1.4 2,1.4'), x, y, 1, angle), 0.9);
      count++;
    });
    brush.placeAt(-8, -19, 0.84, drawMotif ?? (() => drawRaven(brush, '#3b3430')));
  });
  for (const y of [-46, -24, 0, 24]) drawLashing(brush, -39.8, y, 6.4, 2);
}

/** Attaches de la peau, et leurs plumes qui pendent. */
function drawHideTies(brush: HeraldryBrush, dye: string) {
  onBothSides((side) => {
    drawLashing(brush, 33 * side, -52, 7, 2);
    for (const [x, length] of [
      [37, 17],
      [40, 12],
    ]) {
      brush.segment([x * side, -49], [x * side + 0.4, -49 + length], 1.1, 1);
      brush.shape(
        onSide(moved(smoothPath('0,-2 3,4 0,13 | 0,13 -3,4 0,-2'), x, -47 + length), side),
        x == 37 ? BONE : toned(dye, -0.1),
        { outline: 0.9 },
      );
    }
  });
}

/** Rond peint à la teinture du royaume, aux bords brossés. */
function paintDyedDisc(brush: HeraldryBrush, dye: string) {
  brush.faded(0.7, () => {
    brush.shape(circlePoints(0, -4, 25, 50), dye, { outline: 0, shade: 0.3 });
  });
  for (let i = 0; i < 30; i++) {
    const angle = (i / 30) * TAU;
    brush.segment(
      [Math.cos(angle) * 24, -4 + Math.sin(angle) * 24],
      [Math.cos(angle + 0.1) * 27.4, -4 + Math.sin(angle + 0.1) * 27.4],
      1.1,
      0.8,
    );
  }
}

/** Dessine la peau au loup. */
export function drawWolfHide(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, 0, -66, 72);
  drawCrossbar(brush, -50, 42);
  onBothSides((side) => {
    brush.ribbon(onSide(smoothPath('0,-60 9,-66 18,-66 22,-73'), side), (share) => 5 * (1 - share) + 0.8, BONE, {
      outline: 1.1,
    });
  });
  drawLashing(brush, 0, -54, 8, 4);
  drawHideTies(brush, dye);
  brush.onCloth(hangingCloth(1.1), () => {
    const outline = smoothPath(
      '-32,-46 -16,-42 0,-44 16,-42 32,-46 | 32,-46 27,-28 30,-8 26,12 34,27 | 34,27 25,30 | 25,30 27,44 | 27,44 17,36 | 17,36 9,50 | 9,50 0,58 -9,50 | -9,50 -16,36 | -16,36 -27,45 | -27,45 -24,30 | -24,30 -34,27 | -34,27 -26,12 -30,-8 -27,-28 -32,-46',
    );
    drawCloth(brush, outline, HIDE, { folds: 2, hatches: 12 });
    let count = 0;
    repeatAlong(outline, 0.6, 4.2, (x, y, angle) => {
      if (y > 20 || Math.abs(x) > 22)
        brush.line(
          moved(
            [
              [0, 0],
              [-1.6, -4.4 - (count++ % 3)],
            ],
            x,
            y,
            1,
            angle,
          ),
          1,
          0.85,
        );
    });
    paintDyedDisc(brush, dye);
    brush.placeAt(0, -4, 0.78, drawMotif ?? (() => drawWolf(brush, PALE_CLOTH)));
  });
}

/** Montant sculpté en tête de dragon. */
function drawDragonPost(brush: HeraldryBrush, side: number) {
  brush.pole([41 * side, 72], [40 * side, -62], 4.4, 3.8);
  const onPost = (points: Point[]) => onSide(moved(points, 40, -62), side);
  brush.ribbon(onPost(smoothPath('0,4 0,-6 5,-12 12,-11')), [5, 4.4], WOOD, { outline: 1.2 });
  brush.shape(onPost(smoothPath('9,-14.6 17,-14 23,-8 | 23,-8 15,-9.4 | 15,-9.4 19,-5 | 19,-5 10,-7')), WOOD, {
    outline: 1.1,
  });
  brush.bead(...onPost([[13, -11.6]])[0], 1, INK, 0.2);
  for (const y of [-2, -6])
    brush.line(
      onPost([
        [-2, y],
        [2.4, y - 1],
      ]),
      0.8,
      0.8,
    );
}

/** Dessine la tenture au serpent. */
export function drawSerpentHanging(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  onBothSides((side) => {
    drawDragonPost(brush, side);
  });
  drawCrossbar(brush, -50, 44);
  onBothSides((side) => drawLashing(brush, 40.4 * side, -53, 8, 4));
  brush.onCloth(hangingCloth(1), () => {
    drawLoops(brush, -46, [-27, -14, 0, 14, 27], toned(dye, 0.35));
    const outline: Point[] = straightPath('-33,-43 33,-43 33,42 -33,42');
    drawFringe(brush, straightPath('-33,42 33,42'), 12, toned(dye, 0.35), 2.6);
    drawCloth(brush, outline, dye, {
      folds: 3,
      hatches: 9,
      drawUnder: () => {
        for (const y of [-36, 35]) {
          brush.flatFill(boxPoints(0, y, 70, 9), toned(dye, 0.45));
          brush.segment([-34, y - 4.5], [34, y - 4.5], 0.9);
          brush.segment([-34, y + 4.5], [34, y + 4.5], 0.9);
          for (let x = -30; x <= 30; x += 7.5) {
            brush.shape(moved(straightPath('-3,0 0,-3.2 3,0 0,3.2'), x, y), toned(dye, -0.3), {
              outline: 0.7,
              isMatte: true,
            });
          }
        }
      },
    });
    brush.placeAt(0, 0, 0.9, drawMotif ?? (() => drawSerpent(brush, PALE_CLOTH)));
  });
}

/** Dessine la bande à l'arbre. */
export function drawRuneTreeBanner(brush: HeraldryBrush, dye: string, drawMotif?: DrawMotif) {
  drawStaff(brush, 0, -66, 72);
  brush.shape(circlePoints(0, -68, 5.4, 24), BONE, { outline: 1.2 });
  brush.shape(circlePoints(0, -68, 2, 14), INK, { outline: 0.6, isMatte: true });
  drawCrossbar(brush, -50, 30);
  onBothSides((side) => drawLashing(brush, 20 * side, -52, 6, 2));
  brush.onCloth(hangingCloth(1), () => {
    const outline = symmetricPath(
      '0,-46 25,-46 | 25,-46 24,30 | 24,30 24,60 | 24,60 18,51 | 18,51 12,62 | 12,62 7,38 | 7,38 0,50',
    );
    drawCloth(brush, outline, dye, { folds: 2, hatches: 9 });
    for (const side of [-1, 1]) {
      brush.shape(onSide(straightPath('18.4,-46 24.9,-46 24.2,56 18.2,47'), side), toned(dye, 0.45), { outline: 1 });
      let i = 0;
      for (let y = -39; y < 44; y += 9) {
        const runes = [
          [straightPath('0,-3 0,3'), straightPath('0,-2.6 2,-0.8'), straightPath('0,0 2,1.8')],
          [straightPath('-1.4,-3 -1.4,3'), straightPath('1.4,-3 1.4,3'), straightPath('-1.4,1 1.4,-1')],
          [straightPath('0,3 0,-3'), straightPath('0,-3 2,-1'), straightPath('0,-3 -2,-1')],
          [straightPath('-1.6,-3 1.6,0 -1.6,3')],
        ][(i++ + (side > 0 ? 1 : 0)) % 4];
        for (const stroke of runes) brush.line(moved(stroke, 21.4 * side, y), 1.1, 0.95);
      }
    }
    brush.placeAt(0, -8, 0.7, drawMotif ?? (() => drawRuneTree(brush, PALE_CLOTH)));
  });
}
