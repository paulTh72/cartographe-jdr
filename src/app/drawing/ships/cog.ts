/**
 * cog
 * La cogue marchande : un mât, une grande voile rayée, et deux châteaux crénelés sur poteaux.
 * Ordre du dessin : eau, gréement et voile, châteaux, coque, gouvernail, écume.
 */
import { drawPlainHull } from './hull-parts.js';
import { paintSurface } from './paint-surface.js';
import { drawCrowsNest, drawShrouds, drawStays } from './rigging.js';
import { paintStripes } from './sail-emblems.js';
import { drawFlag, drawSquareSail } from './sails.js';
import type { ShipPen } from './ship-pen.js';
import { panel, partOf, type Point, pointBetween, pointsAround } from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';
import { drawFoam, drawWaterUnderShip } from './ship-water.js';

const { wood, darkWood, lightWood, sail, red } = SHIP_MATERIALS;

/** Château sur poteaux : de `left` à `right`, plancher à `floorY` ; son bord extérieur est relevé. */
interface PostCastle {
  left: number;
  right: number;
  floorY: number;
  raisedSide: 'left' | 'right';
}

const CASTLES: PostCastle[] = [
  { left: -37, right: -17, floorY: -25, raisedSide: 'left' },
  { left: 18.5, right: 34, floorY: -24, raisedSide: 'right' },
];
const CASTLE_POSTS = 4;
/** Relevé du bord extérieur d'un château. */
const CASTLE_RISE = 1.2;
/** Un merlon tous les `MERLON_SPACING`, qui prend cette part de la place. */
const MERLON_SPACING = 3.4;
const MERLON_SHARE = 0.62;
/** Places des bouts de poutres qui percent la coque. */
const BEAM_ENDS = [0.2, 0.34, 0.5, 0.66, 0.8];

/** Dessine la cogue marchande. */
export function drawCog(pen: ShipPen) {
  drawWaterUnderShip(pen, -32, 33);
  drawRig(pen);
  pen.pole([28, -15], [45, -29], 1.6, 0.9);
  for (const castle of CASTLES) drawPostCastle(pen, castle);
  const hull = drawPlainHull(pen, {
    top: '-34,-17 -20,-13 0,-11.4 18,-13 33,-18',
    bottom: '-26,0 -10,1 10,1 25,0',
    bowBulge: 2.4,
    sternBulge: 1.6,
    color: wood,
    planks: 8,
    joints: 14,
    wales: [
      [0, 0.1, lightWood],
      [0.36, 0.08, darkWood],
      [0.62, 0.07, darkWood],
    ],
  });
  for (const u of BEAM_ENDS)
    pen.shape(pointsAround(hull(u, 0.16), '-0.9,-0.7 0.9,-0.7 0.9,0.8 -0.9,0.8'), darkWood, { steps: 1, outline: 0.9 });
  paintSurface(pen, panel('-35.4,-16 -32.4,-16 -26.4,1 -30.4,1'), darkWood, {
    outline: 0.8,
    seams: { axis: 'u', count: 3, alpha: 0.5 },
  });
  for (const t of [0.25, 0.6]) pen.inkLine(pointsAround([5 * t, 17 * t], '-34.6,-16 -28,-16'), 0.9);
  drawFoam(pen, -27, 26);
}

/** Mât, haubans, voile rayée, hune et flamme. */
function drawRig(pen: ShipPen) {
  pen.pole([-1, -10], [-1, -72], 2.5, 1.5);
  drawShrouds(pen, [-1, -64], [-17, -13.5, -10], -10.5);
  drawShrouds(pen, [-1, -64], [10, 13.5], -10.5, 8);
  drawStays(pen, ['-1,-66 35,-23', '-1,-66 -33,-28'], 0.36);
  const mainSail = drawSquareSail(pen, 0, [-60, 18], [-23, 20], sail, {
    belly: 7,
    arch: 5,
    reefs: [0.17, 0.32],
    cloths: 9,
    emblem: (cloth) => paintStripes(pen, cloth, red, 4),
  });
  pen.rope(mainSail(0, 1), [-24, -21], 1);
  pen.rope(mainSail(1, 1), [26, -18], 1);
  drawCrowsNest(pen, [-1, -65.5], 4);
  pen.pole([-1, -68], [-1, -77], 1.1, 0.8);
  drawFlag(pen, [-1, -77.5], 17, 4.6, red, {
    wave: 1.5,
    emblem: (flag) => paintSurface(pen, partOf(flag, 0, 0.36, 1, 0.28), '#f1e4c2', { outline: 0.3 }),
  });
}

/** Château : poteaux reliés par des arcs, parapet de planches et créneaux. */
function drawPostCastle(pen: ShipPen, { left, right, floorY, raisedSide }: PostCastle) {
  const bay = (right - left - 2.8) / CASTLE_POSTS,
    leftTop: Point = [left, floorY - 5 - (raisedSide === 'left' ? CASTLE_RISE : 0)],
    rightTop: Point = [right, floorY - 5 - (raisedSide === 'right' ? CASTLE_RISE : 0)];
  for (let i = 0; i <= CASTLE_POSTS; i++) {
    const x = left + 1.4 + bay * i;
    pen.pole([x * 0.97, -13], [x, floorY + 1], 1, 1, darkWood);
    if (i < CASTLE_POSTS) pen.inkLine(pointsAround([x, floorY], `0,5 ${bay / 2},2.4 ${bay},5`), 0.7, 0.9, 5);
  }
  const parapet = panel([leftTop, rightTop, [right - 0.4, floorY + 1.8], [left + 0.4, floorY + 1.8]]);
  paintSurface(pen, parapet, lightWood, {
    seams: { axis: 'v', count: 4, alpha: 0.6, joints: 5 },
    hatchAxis: 'v',
  });
  drawMerlons(pen, leftTop, rightTop);
}

function drawMerlons(pen: ShipPen, from: Point, to: Point) {
  const count = Math.round((to[0] - from[0]) / MERLON_SPACING);
  for (let i = 0; i < count; i++) {
    const [leftX, leftY] = pointBetween(from, to, i / count),
      [rightX, rightY] = pointBetween(from, to, (i + MERLON_SHARE) / count);
    const merlon = `${leftX},${leftY - 2.8} ${rightX},${rightY - 2.8} ${rightX},${rightY + 0.4} ${leftX},${leftY + 0.4}`;
    paintSurface(pen, panel(merlon), lightWood, { outline: 0.6 });
  }
}
