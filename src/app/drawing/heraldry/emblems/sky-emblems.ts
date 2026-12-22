/**
 * sky-emblems
 * Emblèmes du ciel : soleil, croissant de lune et abeille.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { BONE, INK, TEAL, toned } from '../tools/heraldry-colors.js';
import {
  circlePoints,
  moved,
  onBothSides,
  onSide,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';

/** Pattes, ailes et antennes. */
function drawBeeLimbs(brush: HeraldryBrush) {
  onBothSides((side) => {
    for (const written of ['5,-7 11,-12 12,-19', '6,-3 14,-3 19,1', '6,1 12,7 13,15'])
      brush.ribbon(onSide(smoothPath(written), side), [1.9, 0.8], INK, { outline: 0.4, isMatte: true });
    for (const [written, veins] of [
      ['4,-7 13,-19 26,-21 31,-13 24,-5 12,-3 4,-4', ['5,-6 15,-13 28,-15', '13,-11 18,-7 25,-7', '18,-14 23,-19']],
      ['4,-3 14,-1 22,5 21,12 13,11 6,4 3,0', ['5,-1 13,4 19,10', '12,3 18,4']],
    ] as [string, string[]][]) {
      brush.faded(0.9, () => brush.shape(onSide(smoothPath(written), side), '#eee7d2', { outline: 1.15 }));
      for (const vein of veins) brush.line(onSide(smoothPath(vein), side), 0.65, 0.65);
    }
    brush.ribbon(onSide(smoothPath('2,-20 4,-26 9,-29'), side), [1.4, 0.9], INK, { outline: 0.4, isMatte: true });
    brush.bead(9 * side, -29, 1.3, INK, 0.3);
  });
}

/** Dessine une abeille vue du dessus. */
export function drawBee(brush: HeraldryBrush) {
  const coat = '#e2ab3c';
  drawBeeLimbs(brush);
  const abdomen = symmetricPath('0,-1 7,1 10,9 8,18 3,25 0,29');
  brush.shape(abdomen, coat, {
    outline: 1.45,
    drawInside: () => {
      for (const y of [5.4, 12.4, 19.2]) {
        const written = smoothPath(
          `-14,${y - 2} 0,${y + 0.8} 14,${y - 2} | 14,${y - 2} 14,${y + 1.4} | 14,${y + 1.4} 0,${y + 4} -14,${y + 1.4}`,
        );
        brush.flatFill(written, '#4a3428');
      }
    },
  });
  brush.shape(symmetricPath('0,-13 6,-12 8.4,-6 6,0 0,1.6'), toned(coat, -0.25), { outline: 1.35 });
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * TAU,
      x = Math.cos(angle) * 5,
      y = -5.6 + Math.sin(angle) * 4.6;
    brush.segment([x, y], [x * 1.45, -5.6 + (y + 5.6) * 1.4], 0.9, 0.8, i % 2 ? BONE : undefined);
  }
  brush.shape(symmetricPath('0,-20 5,-19 6.6,-15 4,-11.6 0,-11'), '#5a4030', { outline: 1.2 });
  onBothSides((side) =>
    brush.shape(onSide(smoothPath('3,-18.4 6,-17.6 6.4,-14 4,-13 3,-18.4'), side), BONE, {
      outline: 0.7,
      isMatte: true,
    }),
  );
}

/** Dessine un soleil à visage (sans visage pour un bout de hampe). */
export function drawSun(brush: HeraldryBrush, color: string, look: { isFaceless?: boolean } = {}) {
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * TAU - TAU / 4,
      ray =
        i % 2
          ? smoothPath('10,-2.6 17,-4 22,1 28,-2 | 28,-2 23,4.4 17,1 10,2.6')
          : smoothPath('10,-3.6 20,-1.8 31,0 | 31,0 20,1.8 10,3.6');
    brush.shape(moved(ray, 0, 0, 1, angle), i % 2 ? toned(color, -0.12) : color, { outline: 1 });
    if (!(i % 2)) brush.line(moved(straightPath('13,0 24,0.2'), 0, 0, 1, angle), 0.6, 0.6);
  }
  brush.shape(circlePoints(0, 0, 12), toned(color, 0.12), { outline: 1.3, hatches: 5 });
  if (look.isFaceless) return;
  onBothSides((side) => {
    brush.shape(onSide(smoothPath('2.2,-2.4 4.6,-4 7,-2.4 | 7,-2.4 4.6,-1.2 2.2,-2.4'), side), INK, {
      outline: 0.4,
      isMatte: true,
    });
    brush.line(onSide(smoothPath('2,-5 4.6,-6.6 7.6,-5'), side), 0.85);
    brush.line(onSide(smoothPath('8,2 7.4,4 5.8,5.2'), side), 0.5, 0.5);
  });
  brush.line(smoothPath('.3,-3.4 -1.4,2 1,2.4'), 0.75);
  brush.line(smoothPath('-4.2,5 0,7.4 4.2,5'), 1);
  brush.line(smoothPath('-1.6,8.6 0,9.3 1.6,8.6'), 0.6, 0.6);
}

/** Dessine un croissant et trois étoiles. */
export function drawCrescent(brush: HeraldryBrush, color: string) {
  brush.shape(smoothPath('10,-25 -8,-26 -23,-12 -23,8 -9,23 10,22 | 10,22 -4,14 -9,-1 -4,-17 10,-25', 9), color, {
    outline: 1.5,
    hatches: 6,
  });
  for (const [x, y, angle] of [
    [-16, -10, -0.5],
    [-18, 0, 0],
    [-15, 10, 0.5],
  ]) {
    brush.shape(moved(smoothPath('-2.8,0 0,-3 2.8,0 0,3'), x, y, 1, angle), TEAL, { outline: 0.7 });
  }
  brush.line(smoothPath('-12,-19 -21,-8 -21,5'), 0.7, 0.5);
  const drawStarShape = (x: number, y: number, radius: number, count = radius > 9 ? 8 : 4) => {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU - TAU / 4,
        length = i % 2 ? radius * 0.55 : radius;
      for (const side of [1, -1])
        brush.shape(
          [
            [x, y],
            [
              x + Math.cos(angle + (side * TAU) / count / 2) * radius * (count > 4 ? 0.26 : 0.42),
              y + Math.sin(angle + (side * TAU) / count / 2) * radius * (count > 4 ? 0.26 : 0.42),
            ],
            [x + Math.cos(angle) * length, y + Math.sin(angle) * length],
          ],
          side > 0 ? toned(color, -0.2) : toned(color, 0.25),
          { outline: radius > 9 ? 0.6 : 0.75, isMatte: true, shade: 0.2 },
        );
    }
  };
  drawStarShape(10, -1, 14);
  drawStarShape(23, -18, 8.5);
  drawStarShape(22, 17, 7.5);
}
