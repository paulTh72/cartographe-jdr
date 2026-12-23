/**
 * wreck-reef
 * Le récif aux naufrages : un navire éventré, la proue dressée, pris entre les rochers.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { pointBetween, pointsAround, readPoints, type Surface } from '../ships/ship-surfaces.js';
import { drawReefBoulder, drawReefRock, type ReefRock } from './reef-rocks.js';
import { blob, closedCurve, ring, shifted } from './reef-shapes.js';
import type { ReefTones } from './reef-tones.js';
import { drawFoam, drawRipples, drawShoal } from './reef-water.js';

const HULL_WOOD = '#8a6240';
const RAIL_WOOD = '#c0935c';
const PALE_WOOD = '#a87b4e';
const INNER_WOOD = '#5f4330';
const HOLD_DARKNESS = '#241d1b';
const SAILCLOTH = '#efe4c8';
const GREY_ROCK = '#7f7871';

/** Rochers derrière et devant l'épave. */
const BACK_ROCK: ReefRock = {
  outline: '16,-1 20,-13 25,-19 28,-27 32,-17 38,-11 42,-1',
  ridges: ['28,-27 27.5,-16 30,-8 28,-2'],
  color: GREY_ROCK,
  foam: 2.8,
};
const FRONT_ROCKS: ReefRock[] = [
  {
    outline: '-44,7 -41,-3 -37,-9 -34,-4 -30,-1 -27,7',
    ridges: ['-37,-9 -37.5,-2 -36,5'],
    color: GREY_ROCK,
    foam: 2.8,
  },
  {
    outline: '5,10 8,1 12,-2 15,-9 19,-1 24,3 27,10',
    ridges: ['15,-9 14.5,-1 16,5 15,9'],
    color: GREY_ROCK,
    foam: 3.2,
  },
];
/** Coque, de la proue à la cassure : le pont, la quille, et la cassure de haut en bas. */
const DECK = '-37,-23 -28,-17 -14,-11.5 0,-7.5 13,-4';
const KEEL = '-37,-23 -34,-9 -26,3 -10,8 12,10';
const BREAK = '9.5,-1.4 13.5,1.2 8,3.2 14,5 9,7 12,10';
const HULL_STEPS = 12;
/** Rangs de bordages, joints entre deux planches et veines du bois. */
const PLANK_ROWS = 7;
const PLANK_JOINTS = 22;
const WOOD_GRAINS = 20;
/** Trou dans le flanc, et les membrures qu'on y voit. */
const HULL_GAP = '-19,-3.5 -15,-5 -12.5,-2.6 -8,-4 -4,-1 -6,2.4 -9,2 -12,4.6 -15,1.8 -19.5,1';
const RIBS = [-16.5, -11.5, -6.8];

/** Récif aux naufrages. */
export function drawWreckReef(pen: SettlementPen, tones: ReefTones) {
  drawShoal(pen, tones, blob(pen, { center: [0, 4], radiusX: 52, radiusY: 14, unevenness: 0.12 }), 0.6);
  drawRipples(pen, [
    [-47, -3, 5],
    [48, -4, 5],
    [-34, 19, 6],
    [32, 18, 6],
  ]);
  drawReefRock(pen, BACK_ROCK);
  drawBrokenMast(pen);
  drawHull(pen);
  drawHullGap(pen);
  // beaupré, son cordage qui pend, et planches arrachées
  pen.pole([-33, -20], [-46, -31], 1.9, 1);
  pen.line('-45,-30.4 -44,-25 -45.4,-21', 0.4, 0.8, 4);
  pen.post([9, 1], [18, -2.5], 2.6, 1.5, HULL_WOOD);
  pen.post([10, 6], [19, 5], 2.6, 1.5, HULL_WOOD);
  for (const rock of FRONT_ROCKS) drawReefRock(pen, rock);
  drawFoam(pen, '-29,6 -20,9.5 -7,11.4 5,11', 3);
  drawReefBoulder(pen, [37, 7], 3.6, GREY_ROCK);
  pen.drawAt(-14, 17, 1, () => drawDriftingPlank(pen));
  pen.drawAt(27, 15, 1, () => drawDriftingBarrel(pen));
}

/** Mât penché, vergue et voile en lambeaux. */
function drawBrokenMast(pen: SettlementPen) {
  pen.pole([-9, 0], [-1, -42], 2.8, 1.6);
  pen.pole([-13, -31.5], [13, -26], 1.5, 1.1);
  const sail = [
    ...smoothCurve(readPoints('-11,-31 -1,-28.9 11,-26.3'), 6),
    ...readPoints('12,-19 10,-16 9.5,-19 7,-12.5 5,-17.5 3,-13 1,-19 -2,-14 -4,-20.5 -7,-17 -8.5,-24 -10.5,-22.5'),
  ];
  pen.face(sail, SAILCLOTH, {
    shade: 0.9,
    drawTexture: () => {
      for (const x of [-7, -3, 1, 5, 9]) pen.line(pointsAround([x, 0], '0,-31 -0.8,-22 -0.2,-12'), 0.45, 0.55, 4);
      pen.fill(closedCurve('2,-24.5 5,-25 5.6,-21.6 3,-20.8'), pen.shadeColor(2));
    },
  });
  pen.line(ring(sail), 0.9, 1, 1);
  pen.rope([-1, -41], [-33, -20], 2);
  pen.rope([-1, -41], [12, -4], 2);
  pen.rope([-13, -31], [-15, -14], -1, 0.35);
}

/** Coque brisée : l'intérieur sombre du bord opposé, puis le flanc et ses bordages. */
function drawHull(pen: SettlementPen) {
  const deck = smoothCurve(readPoints(DECK), HULL_STEPS),
    keel = smoothCurve(readPoints(KEEL), HULL_STEPS),
    last = deck.length - 1,
    // u : de la proue à la cassure ; v : du pont à la quille
    hull: Surface = (u, v) => pointBetween(deck[Math.round(u * last)], keel[Math.round(u * last)], v),
    broken = readPoints(BREAK),
    farRail = shifted(deck.slice(6), 1, -3.2),
    inside = [...farRail, ...deck.slice(6).reverse()];
  pen.fill(inside, pen.color(INNER_WOOD));
  pen.fill(inside, pen.shadeColor(1));
  pen.line(farRail, 0.8, 1, 1);
  pen.face([...deck, ...broken, ...[...keel].reverse()], HULL_WOOD, {
    shadeStart: 0.3,
    shade: 1,
    drawTexture: () => drawPlanks(pen, hull),
  });
  pen.line(deck, 1.7, 1, 1);
  pen.taperedLine(shifted(deck, 0, 0.9), 1.1, pen.color(RAIL_WOOD), 0.6, 1);
  pen.line(keel, 1.35, 1, 1);
  pen.line([deck[last], ...broken], 1, 1, 1);
}

/** Bordages qui suivent la coque, avec leurs joints et leurs veines. */
function drawPlanks(pen: SettlementPen, hull: Surface) {
  for (let row = 1; row < PLANK_ROWS; row++) {
    const seam = Array.from({ length: 21 }, (_, i) => hull(i / 20, row / PLANK_ROWS));
    pen.line(seam, 0.65, 0.9, 1);
    pen.taperedLine(shifted(seam, 0, 0.8), 0.5, pen.light(0.3), 0.4, 1);
  }
  for (let i = 0; i < PLANK_JOINTS; i++) {
    const u = pen.random(0.1, 0.95),
      row = Math.floor(pen.random(0, PLANK_ROWS));
    pen.segment(hull(u, row / PLANK_ROWS), hull(u, (row + 1) / PLANK_ROWS), 0.45, 0.75);
  }
  for (let i = 0; i < WOOD_GRAINS; i++) {
    const u = pen.random(0.08, 0.8),
      v = pen.random(0.05, 0.95);
    pen.line(
      [0, 0.04, 0.08, 0.12].map((step) => hull(u + step, v)),
      0.32,
      0.5,
      2,
    );
  }
}

/** Trou dans le flanc. */
function drawHullGap(pen: SettlementPen) {
  const gap = readPoints(HULL_GAP);
  pen.fill(gap, pen.color(HOLD_DARKNESS));
  pen.fill(gap, pen.ink(0.45));
  pen.clipTo(gap, () => {
    for (const x of RIBS) pen.post([x, -7], [x + 1.4, 7], 2.4, 1.3, PALE_WOOD);
  });
  pen.line(ring(gap), 1.05, 1, 1);
}

/** Planche qui flotte. */
function drawDriftingPlank(pen: SettlementPen) {
  pen.outlinedFace('-5,-0.6 5,-1.4 5.3,0.2 -4.8,1', HULL_WOOD, 0.8);
  pen.line('-3,0 0,-0.4 3,-0.5', 0.35, 0.6, 2);
  drawFoam(pen, '-6,0.8 -2,1.4 2,1.1 6.4,0', 1.2, 0.5);
}

/** Tonneau qui flotte. */
function drawDriftingBarrel(pen: SettlementPen) {
  const outline = closedCurve('-3.2,-1.6 0,-2.5 3.2,-1.8 3.8,0.2 3,1.8 -3,2 -3.8,0.2', 4);
  pen.face(outline, PALE_WOOD, { shade: 1 });
  pen.line('-1.6,-2.1 -1.9,0 -1.6,2', 0.8, 1, 3);
  pen.line('1.7,-2.2 2,0 1.7,2', 0.8, 1, 3);
  pen.line(ring(outline), 0.9, 1, 1);
  drawFoam(pen, '-5,1.2 -1.5,2.3 2,2.2 5,1', 1.4, 0.5);
}
