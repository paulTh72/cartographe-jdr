/**
 * wild-signs
 * Signes des lieux sauvages sur un blason : ruine, grotte, mine et camp.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { INK, LEAF, toned, WOOD } from '../tools/heraldry-colors.js';
import { boxPoints, moved, type Point, smoothPath, straightPath } from '../tools/heraldry-shapes.js';
import { drawSlit, drawStoneJoints } from './sign-parts.js';

/** Lierre qui grimpe au mur. */
function drawIvy(brush: HeraldryBrush) {
  brush.ribbon(smoothPath('-24,20 -20,10 -23,2 -19,-6'), [1.4, 0.6], '#557843', { outline: 0.6, isMatte: true });
  for (const [x, y] of straightPath('-22,12 -20.6,7 -23,3 -20,-2 -19,-6 -23,17'))
    brush.shape(moved(smoothPath('0,0 2,-1.8 4.4,0 | 4.4,0 2,1.8 0,0'), x, y, 1, y * 0.2), LEAF, {
      outline: 0.7,
      isMatte: true,
    });
}

/** Dessine des murs écroulés sous le lierre. */
export function drawRuinSign(brush: HeraldryBrush, wallColor: string) {
  brush.shape(
    smoothPath(
      '-24,22 -23,-14 | -23,-14 -21,-20 | -21,-20 -17,-17 | -17,-17 -14,-25 | -14,-25 -10,-19 | -10,-19 -9,-10 | -9,-10 -10,22 | -10,22 -24,22',
    ),
    wallColor,
    { outline: 1.4, hatches: 6 },
  );
  brush.shape(smoothPath('-10,-10 -4,-16 3,-15 | 3,-15 5,-9 | 5,-9 -2,-8 -10,0'), wallColor, { outline: 1.3 });
  brush.shape(
    smoothPath('11,22 12,4 | 12,4 15,-1 | 15,-1 18,3 | 18,3 22,-4 | 22,-4 25,2 | 25,2 25,22 | 25,22 11,22'),
    wallColor,
    { outline: 1.4, hatches: 4 },
  );
  drawSlit(brush, -17, -4);
  drawSlit(brush, -17, 9);
  drawStoneJoints(brush, [
    [-20, -9, 4],
    [-13, -13, 5],
    [-14, 3, 5],
    [-20, 14, 5],
    [-13, 17, 4],
    [15, 9, 5],
    [21, 5, 5],
    [20, 15, 6],
    [-3, -12, 4],
  ]);
  for (const [x, y, width, height, angle] of [
    [1, 19, 9, 6, 0.1],
    [-5, 22, 6, 4, -0.1],
    [6.6, 22, 7, 4.6, 0.2],
    [3, 12.6, 6, 5, -0.35],
  ])
    brush.shape(moved(boxPoints(0, 0, width, height), x, y, 1, angle), toned(wallColor, -0.1), { outline: 1.1 });
  drawIvy(brush);
  brush.curve('-29,23.6 -8,25 10,23.6 29,24.4', 1.1, 0.75);
}

/** Stalactites et stalagmites. */
function drawCaveTeeth(brush: HeraldryBrush, wallColor: string) {
  for (const [x, y, height] of [
    [-8, -6.4, 8],
    [-2.6, -9, 6],
    [3.4, -9, 10],
    [8.6, -6, 6],
  ])
    brush.shape(
      [
        [x - 1.9, y],
        [x + 1.9, y],
        [x + 0.2, y + height],
      ],
      toned(wallColor, -0.12),
      { outline: 0.9, isMatte: true },
    );
  for (const [x, height] of [
    [-10, 7],
    [10.4, 9],
  ])
    brush.shape(
      [
        [x - 2.4, 23],
        [x + 2.4, 23],
        [x, 23 - height],
      ],
      toned(wallColor, -0.12),
      { outline: 0.9, isMatte: true },
    );
}

/** Dessine une grotte. */
export function drawCaveSign(brush: HeraldryBrush, wallColor: string) {
  brush.shape(
    smoothPath(
      '-29,23 -27,6 -21,-3 | -21,-3 -18,-15 -8,-21 | -8,-21 0,-28 9,-22 | 9,-22 18,-17 21,-5 | 21,-5 27,3 29,23 | 29,23 -29,23',
    ),
    wallColor,
    { outline: 1.5, hatches: 11 },
  );
  brush.shape(smoothPath('-15,23 -15,6 -9,-6 1,-10 10,-5 15,7 15,23 | 15,23 -15,23'), INK, {
    outline: 1.4,
    isMatte: true,
  });
  drawCaveTeeth(brush, wallColor);
  for (const written of [
    '-21,-3 -17,2 -18,8',
    '-8,-21 -7,-16 -11,-12',
    '9,-22 11,-16 15,-12',
    '21,-5 18,0 20,7',
    '-25,10 -21,14',
    '25,12 21,16',
    '-3,-22 -1,-17',
  ])
    brush.curve(written, 0.95, 0.75);
  brush.curve('-31,24 -10,25.4 12,24 31,24.8', 1.1, 0.75);
}

/** Dessine deux pioches croisées. */
export function drawMineSign(brush: HeraldryBrush, wallColor: string, roofColor: string) {
  for (const side of [1, -1]) {
    const tilted = (points: Point[]) => moved(points, 0, 2, 1, side * 0.76);
    brush.shape(
      tilted(smoothPath('-1.9,28 -2,4 -1.6,-22 | -1.6,-22 1.6,-22 | 1.6,-22 2,4 1.9,28 | 1.9,28 -1.9,28')),
      WOOD,
      { outline: 1.15 },
    );
    brush.line(tilted(straightPath('0.3,-12 0.1,24')), 0.6, 0.55);
    brush.shape(
      tilted(smoothPath('-21,-13 -12,-21 0,-24.6 12,-21 21,-13 | 21,-13 11,-16.4 0,-18 -11,-16.4 -21,-13')),
      wallColor,
      { outline: 1.3, hatches: 3 },
    );
    brush.shape(tilted(boxPoints(0, -20.6, 5.6, 8.4)), toned(wallColor, -0.2), { outline: 1 });
    for (const y of [20, 23])
      brush.line(
        tilted([
          [-2, y + 0.6],
          [2, y - 0.6],
        ]),
        0.8,
        0.8,
      );
  }
  for (const [x, y, radius] of [
    [-5, 25, 4],
    [5.6, 25.4, 4.4],
    [0.4, 20.6, 4.2],
  ]) {
    brush.shape(moved(straightPath('-1,-0.2 -0.4,-1 0.5,-0.9 1,-0.1 0.6,0.8 -0.6,0.8'), x, y, radius), roofColor, {
      outline: 1,
    });
    brush.line(moved(straightPath('-0.4,-0.9 0,0 0.9,0'), x, y, radius), 0.6, 0.6);
    brush.line(moved(straightPath('0,0 -0.5,0.7'), x, y, radius), 0.6, 0.6);
  }
}

/** Dessine une tente. */
export function drawCampSign(brush: HeraldryBrush, wallColor: string, roofColor: string) {
  brush.line(straightPath('0,-22 0,-33'), 1.3);
  brush.shape(smoothPath('0,-33 6,-32 12,-34 | 12,-34 9.6,-30.4 12,-27.4 | 12,-27.4 6,-26.4 0,-27.4'), roofColor, {
    outline: 1,
  });
  for (const side of [-1, 1]) {
    brush.segment([side * 22, 14], [side * 30, 22], 1);
    brush.shape(moved(boxPoints(0, 0, 2, 6), side * 30, 21, 1, -side * 0.35), WOOD, { outline: 0.8 });
  }
  brush.shape(smoothPath('0,-23 -8,-6 -25,21 | -25,21 25,21 | 25,21 8,-6 0,-23'), wallColor, {
    outline: 1.5,
    hatches: 7,
    drawInside: () => {
      for (const written of ['0,-23 -5,-3 -17,22 -11,22 -3,-3 0,-23', '0,-23 5,-3 17,22 11,22 3,-3 0,-23'])
        brush.flatFill(smoothPath(written), roofColor);
    },
  });
  brush.shape(smoothPath('0,-6 -3,7 -8.6,21 | -8.6,21 8.6,21 | 8.6,21 3,7 0,-6'), INK, { outline: 1.1, isMatte: true });
  brush.shape(smoothPath('0,-6 3,7 8.6,21 | 8.6,21 13,18 | 13,18 6,5 0,-6'), toned(wallColor, 0.2), { outline: 1 });
  for (const written of ['-2,-12 -8,3 -18,20', '2,-12 9,4 18,20', '-1,-16 -3,-10']) brush.curve(written, 0.75, 0.6);
  brush.curve('-31,23 -10,24.4 10,23 31,24', 1.1, 0.75);
}
