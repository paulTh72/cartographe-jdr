/**
 * wrecks
 * Les quatre épaves : proue dressée qui sombre, carcasse échouée sur un banc de sable, mâts qui dépassent de l'eau,
 * et navire brisé en deux. La ligne d'eau est à y = 0. Les coques sont celles des navires, en bois délavé.
 */
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { paintSurface } from '../ships/paint-surface.js';
import { drawCrowsNest, drawShrouds } from '../ships/rigging.js';
import { drawSquareSail } from '../ships/sails.js';
import {
  hullSurface,
  interpolate,
  type Point,
  pointsAround,
  readPoints,
  type Surface,
} from '../ships/ship-surfaces.js';
import { drawWaterUnderShip } from '../ships/ship-water.js';
import { deepWaterColor } from './limb.js';
import {
  drawAboveWater,
  drawDeepShadow,
  drawFloatingBarrel,
  drawFloatingPlank,
  drawFoamCollar,
  foamColor,
} from './peril-water.js';

const OLD_WOOD = '#8f6f50';
const DARK_OLD_WOOD = '#5f4835';
const PALE_OLD_WOOD = '#b89a72';
const BONE_WOOD = '#a88c68';
const RAGGED_SAIL = '#dfd2b0';
const SEAWEED = '#5f7c4e';
const WET_SAND = '#c9ae7c';
const DRY_SAND = '#e6d2a2';
const GULL_WHITE = '#f6f2e6';
/** Encre dans l'ombre d'une épave sous l'eau, et son opacité. */
const WRECK_SHADOW = { ink: 0.35, alpha: 0.65 };

function drawWreckShadow(pen: SettlementPen, x: number, half: number) {
  drawDeepShadow(pen, x, 2, half, deepWaterColor(pen, WRECK_SHADOW.ink, WRECK_SHADOW.alpha));
}

/** Coque entière d'une épave, plus profonde que celle d'un navire à flot : on en voit le dessous. */
const WRECK_HULL = hullSurface({
  top: '-46,-17 -24,-13 0,-11.4 22,-13 41,-20',
  bottom: '-40,8 -14,11 10,10 31,2',
  bowBulge: 3.4,
  sternBulge: 1.4,
});

/** Trou de la coque, en (u, v), et membrures qu'on y voit. */
interface Breach {
  edge: string;
  ribs: number[];
}

const BOW_BREACH: Breach = {
  edge: '0.62,0.4 0.65,0.24 0.69,0.3 0.72,0.18 0.76,0.3 0.81,0.27 0.8,0.45 0.84,0.56 0.78,0.66 0.76,0.8 0.71,0.7 0.66,0.76 0.66,0.58',
  ribs: [0.67, 0.725, 0.78],
};

/** Coque de planches délavées : cale sombre et membrures derrière les brèches, préceintes et algues devant. */
function drawWreckHull(pen: SettlementPen, hull: Surface, breaches: Breach[] = []) {
  for (const { edge, ribs } of breaches) {
    pen.shape(
      readPoints(edge).map(([u, v]) => hull(u, v)),
      '#241b16',
      { steps: 1, outline: 0 },
    );
    for (const u of ribs) drawRib(pen, [hull(u, 0.1), hull(u - 0.004, 0.5), hull(u, 0.9)], 1.2);
  }
  paintSurface(pen, hull, OLD_WOOD, {
    seams: { axis: 'v', count: 10, alpha: 0.65, width: 0.42, joints: 16 },
    hatchAxis: 'v',
    hatchCount: 50,
    undersideShade: 0.8,
    holes: breaches.map(({ edge }) => edge),
  });
  for (const [v, height, color] of [
    [0, 0.08, PALE_OLD_WOOD],
    [0.3, 0.055, DARK_OLD_WOOD],
  ] as [number, number, string][])
    if (!breaches.length || v === 0)
      paintSurface(pen, (a, b) => hull(a, v + height * b), color, { outline: 0.5, shade: 0.6 });
}

/** Membrure : une pièce de bois courbe entre deux bords d'encre. */
function drawRib(pen: SettlementPen, spine: Point[], width: number, color = BONE_WOOD) {
  pen.taperedLine(spine, width + 0.95 * pen.inkWidth, pen.style.ink, 0.8);
  pen.taperedLine(spine, width, pen.color(color), 0.8);
  pen.taperedLine(
    spine.map(([x, y]): Point => [x + width * 0.24, y]),
    width * 0.45,
    pen.shadeColor(0.9),
    0.6,
  );
}

/** Algues qui pendent d'un point. */
function drawHangingWeed(pen: SettlementPen, root: Point, length: number) {
  for (const [shift, share] of [
    [0, 1],
    [1.1, 0.6],
  ]) {
    const strand = pointsAround(
      [root[0] + shift, root[1]],
      [
        [0, 0],
        [0.35, length * share * 0.35],
        [-0.25, length * share * 0.7],
        [0.2, length * share],
      ],
    );
    pen.taperedLine(strand, 1.3, pen.ink(0.8), 0.25, 4);
    pen.taperedLine(strand, 0.75, pen.color(SEAWEED), 0.25, 4);
  }
}

/** Mouette posée, le bec à droite. */
function drawGull(pen: SettlementPen, x: number, y: number, size: number) {
  const at = (points: string) => pointsAround([x, y], points, size);
  pen.line(at('-0.1,-0.5 0,0'), 0.5);
  pen.shape(at('-2.2,-0.9 -0.9,-1.7 0.4,-2 0.8,-3 1.6,-3.1 2,-2.5 1.5,-1.2 0.4,-0.4 -0.9,-0.5'), GULL_WHITE, {
    outline: 0.9,
  });
  pen.shape(at('-2.8,-1 -1,-1.6 0.3,-1.2 -1,-0.7'), '#8f959a', { outline: 0.6 });
  pen.line(at('1.9,-2.7 2.8,-2.4'), 0.9, 1, 1);
  pen.dot(at('1.4,-2.7')[0], 0.22 * size);
}

/** Bout de mât brisé en esquilles, au point donné. */
function drawSplinters(pen: SettlementPen, place: Point, scale: number) {
  pen.shape(pointsAround(place, '-1.3,0.6 -1.2,-3 -0.6,-1.4 0,-4.6 0.5,-1.6 1,-3.2 1.2,0.6', scale), PALE_OLD_WOOD, {
    steps: 1,
    outline: 0.9,
  });
}

/** Voile en lambeaux : bord du bas arraché en longues bandes. */
const TATTERED_EDGE =
  '1,0.9 0.95,0.55 0.9,0.8 0.84,0.5 0.77,0.98 0.71,0.6 0.64,0.74 0.58,0.42 0.5,0.86 0.43,0.55 0.35,1 0.29,0.62 0.2,0.8 0.13,0.48 0.06,0.92 0,0.7';
const SAIL_HOLE = '0.3,0.2 0.36,0.14 0.42,0.22 0.4,0.34 0.33,0.36';

/** Pente de la coque qui sombre, en radians. */
const SINKING_ANGLE = 0.62;

/** La proue dressée vers le ciel : la poupe a déjà coulé, le mât penche avec ses haubans et sa voile en loques. */
export function drawSinkingBow(pen: SettlementPen) {
  const { context } = pen;
  drawWreckShadow(pen, 0, 50);
  drawAboveWater(pen, 0.5, () => {
    context.save();
    context.translate(-6, 0);
    context.rotate(-SINKING_ANGLE);
    pen.sparColor = OLD_WOOD;
    pen.pole([36, -16], [58, -29], 2, 0.9);
    pen.pole([4, -10], [2, -52], 3, 2.2);
    drawSplinters(pen, [2, -52], 1);
    drawShrouds(pen, [2.4, -46], [-10, -6, 13, 17], -12, 8);
    pen.rope([2.4, -50], [55, -27], 3);
    drawSquareSail(pen, 3, [-44, 13], [-17, 14], RAGGED_SAIL, {
      belly: 3,
      tilt: -2,
      cloths: 7,
      lowerEdge: TATTERED_EDGE,
      holes: [SAIL_HOLE],
    });
    drawWreckHull(pen, WRECK_HULL, [BOW_BREACH]);
    context.restore();
  });
  drawFoamCollar(pen, -3, 0.5, 23);
  drawFloatingPlank(pen, 37, 5, 6.5, 0.05);
  drawFloatingBarrel(pen, -38, 5, 2.4);
}

/** Banc de sable aux bords mouillés. */
function drawSandbank(pen: SettlementPen) {
  drawWreckShadow(pen, 0, 62);
  const shore = '-54,2 -44,-3 -26,-5.4 -4,-6 20,-5.6 40,-3.6 54,1 46,6 26,9 0,10 -28,8.6 -46,6';
  const curve = smoothCurve(readPoints(`${shore} -54,2`), 6);
  // frange d'écume, plus large devant
  pen.fill(
    curve.map(([x, y]): Point => [x * 1.035, 1 + (y - 1) * 1.16 + pen.random(-0.25, 0.7)]),
    foamColor(pen),
  );
  pen.shape(shore, WET_SAND, { outline: 0, shade: 0.4 });
  pen.fill(
    curve.map(([x, y]): Point => [x * 0.9 + pen.random(-0.4, 0.4), 0.6 + (y - 1) * 0.72]),
    pen.color(DRY_SAND),
  );
  pen.line(curve.slice(5, 38), 0.8, 0.7, 1);
  pen.line(curve.slice(42, 64), 0.8, 0.7, 1);
  for (let i = 0; i < 22; i++) {
    const x = pen.random(-42, 42),
      ripple = pointsAround([x, pen.random(-1.5, 5.5)], '-2.4,0.3 0,-0.5 2.4,0.2');
    pen.line(ripple, 0.4, 0.45, 4);
  }
}

const RIBS_X = [-29, -21, -13, -5, 3, 11, 19, 26];
/** Hauteur d'une membrure, plus basse là où elle s'est cassée. */
const RIB_HEIGHTS = [27, 30, 19, 32, 31, 14, 29, 24];

/** La carcasse échouée : quille, étrave, étambot et membrures blanchies, avec quelques bordages encore cloués. */
export function drawStrandedCarcass(pen: SettlementPen) {
  drawSandbank(pen);
  RIBS_X.forEach((x, i) => {
    const height = RIB_HEIGHTS[(i + 3) % RIB_HEIGHTS.length] * 0.92;
    drawRib(
      pen,
      [
        [x + 3, -4],
        [x + 6.4, -height * 0.5 - 4],
        [x + 4.5, -height - 4],
      ],
      1.9,
      DARK_OLD_WOOD,
    );
  });
  pen.shape('-40,-2 -44,-14 -46,-27 -42,-28 -40,-15 -34,-3', BONE_WOOD);
  pen.shape('32,-3 41,-13 45,-27 48,-37 51.4,-36 50,-25 45,-11 37,-1', BONE_WOOD);
  for (const grain of ['-42.6,-24 -41.4,-14 -38,-5', '48.6,-33 46,-21 41,-10']) pen.line(grain, 0.5, 0.7);
  pen.shape('-40,-3 -20,-0.6 10,-0.4 37,-3 36,0.6 10,3.4 -20,3.2 -38,0.6', OLD_WOOD, { outline: 1 });
  RIBS_X.forEach((x, i) => {
    const height = RIB_HEIGHTS[i],
      tip: Point = [x - 0.6, -height + 2];
    drawRib(pen, [[x, 2], [x - 3.4, -height * 0.5 + 2], tip], 2.7);
    if (height < 20) drawSplinters(pen, tip, 0.8);
  });
  drawNailedPlanks(pen);
  drawGull(pen, 18.4, -27.2, 1.9);
  for (const [x, y] of [
    [-27, -9],
    [-10, -7],
    [13, -8],
  ])
    drawHangingWeed(pen, [x, y], 5);
  drawFloatingPlank(pen, -12, 7.4, 6, 0.04);
}

/** Bordages restés cloués sur les membrures, aux bouts brisés. */
function drawNailedPlanks(pen: SettlementPen) {
  const planks = [
    '-41,-6 -28,-5 -10,-4.4 8,-4 7,-2.6 9,-1.4 -10,-1.4 -28,-1.6 -39,-3',
    '-42,-11 -30,-10 -17,-9.2 -18,-7.6 -15.6,-6 -30,-6.4 -41,-7.6',
    '12,-7.8 24,-8.6 38,-11 36,-7.4 24,-5 14,-4.4 15,-6',
  ];
  for (const plank of planks) {
    pen.outlinedFace(plank, OLD_WOOD, 0.95);
    const [[left, top]] = readPoints(plank);
    pen.line(pointsAround([left, top], '3,1.8 9,2.4 16,2.8'), 0.45, 0.6);
  }
  for (const [x, y] of [
    [-30, -3.4],
    [-21, -3],
    [-14, -3],
    [-31, -8.4],
    [-22, -7.8],
    [18, -6.6],
    [27, -7],
  ])
    pen.dot([x, y], 0.5);
}

/** Les mâts seuls hors de l'eau, hune et voile en loques, au-dessus d'une coque qu'on devine. */
export function drawSunkenMasts(pen: SettlementPen) {
  drawSunkenHullShape(pen);
  pen.sparColor = OLD_WOOD;
  drawAboveWater(pen, 0.5, () => {
    pen.pole([-27, 6], [-37, -40], 3, 1.9);
    drawSplinters(pen, [-37.2, -40], 0.95);
    drawShrouds(pen, [-35, -32], [-42, -18, -14], 3, 7);
    pen.pole([-46, -27], [-20, -33], 1.7, 1.2);
    pen.shape(
      '-44,-26.6 -34,-28.8 -23,-31.2 -22,-22 -25,-25 -28,-14 -31,-22 -34,-17 -37,-24 -41,-12 -42,-21',
      RAGGED_SAIL,
      {
        steps: 1,
      },
    );
    for (const fold of ['-41,-26 -41,-20 -40.6,-15', '-33,-28 -33,-23', '-27,-29 -28,-22 -28,-17'])
      pen.line(fold, 0.5, 0.55);
    pen.pole([10, 8], [16, -68], 4, 2);
    drawShrouds(pen, [14.6, -52], [-4, 0, 25, 29], 3, 11);
    drawSquareSail(pen, 14, [-46, 18], [-12, 19], RAGGED_SAIL, {
      belly: 4,
      tilt: 3.4,
      cloths: 9,
      lowerEdge: TATTERED_EDGE,
      holes: [SAIL_HOLE, '0.7,0.16 0.76,0.12 0.8,0.24 0.74,0.3'],
    });
    drawCrowsNest(pen, [14.8, -52], 5);
    pen.shape('16.4,-68 23,-70 29,-67 36,-69 32,-65 35,-61 28,-62 22,-64.6 16.2,-62', '#a5483a', { steps: 4 });
  });
  drawGull(pen, -23, -33, 1.7);
  drawFoamCollar(pen, -27, 0, 5);
  drawFoamCollar(pen, 10.6, 0, 6);
  drawFloatingBarrel(pen, 40, 6, 2.7);
  drawFloatingPlank(pen, -8, 8.5, 6.5, -0.04);
  drawFloatingPlank(pen, -46, 6, 4.4, 0.08);
}

/** Forme de la coque coulée, floue sous la surface. */
function drawSunkenHullShape(pen: SettlementPen) {
  drawWreckShadow(pen, 0, 60);
  const deck = '-48,4 -34,0.6 0,-1 30,0.4 50,4.6 30,8.6 0,10.4 -34,8.6';
  pen.fill(smoothCurve(readPoints(`${deck} -48,4`), 6), deepWaterColor(pen, 0.3, 0.6));
  for (const rail of ['-46,4.2 -32,1.4 0,0.2 28,1.4 47,4.6', '-44,5.6 -32,7.8 0,9.4 29,7.8 46,5.4'])
    pen.line(rail, 0.8, 0.4);
  for (const x of [-30, -20, -10, 2, 20, 30]) pen.line(pointsAround([x, 1.4], '0,0 1,3.4 0.4,6.6'), 0.5, 0.3);
}

/** Bord arraché d'une moitié de coque : part de la longueur gardée selon la hauteur. */
const TORN_EDGE = [0.98, 0.84, 1, 0.88, 0.95, 0.78, 0.92, 0.8, 0.96];

/** Longueur gardée à la hauteur `v`, en dents irrégulières. */
function tornReach(v: number): number {
  const place = Math.max(0, Math.min(1, v)) * (TORN_EDGE.length - 1),
    from = Math.min(TORN_EDGE.length - 2, Math.floor(place));
  return interpolate(TORN_EDGE[from], TORN_EDGE[from + 1], place - from);
}

/** Moitié de coque, de la poupe ou de la proue, son bord arraché vers le milieu. */
const sternHalf: Surface = (u, v) => WRECK_HULL(u * 0.52 * tornReach(v), v);
const bowHalf: Surface = (u, v) => WRECK_HULL(1 - (1 - u) * 0.5 * tornReach(v), v);

/** Entrailles d'une moitié : flanc du fond, ponts et bouts de membrures dans la cassure. */
function drawTornInside(pen: SettlementPen, towards: 1 | -1) {
  const inside = '-8,-13.4 -1,-13.6 0.6,-10 -0.6,-6 1.4,-1 -0.6,4 1,11 -8,12',
    at = (points: string) => readPoints(points).map(([x, y]): Point => [x * towards, y]);
  pen.shape(at(inside), DARK_OLD_WOOD, { steps: 1, shade: 1.6 });
  for (const deck of ['-8,-6 0,-6.4 4,-5.6', '-8,1.4 0,1 5,2']) {
    pen.taperedLine(at(deck), 2.4, pen.style.ink, 0.8);
    pen.taperedLine(at(deck), 1.4, pen.color(PALE_OLD_WOOD), 0.8);
  }
}

/** Navire brisé en deux : la poupe s'enfonce à gauche, la proue se dresse à droite, les mâts s'abattent entre elles. */
export function drawBrokenShip(pen: SettlementPen) {
  const { context } = pen;
  drawWreckShadow(pen, 0, 62);
  pen.sparColor = OLD_WOOD;
  drawWaterUnderShip(pen, -50, 50);
  const drawPiece = (x: number, y: number, angle: number, draw: () => void) => {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    draw();
    context.restore();
  };
  drawAboveWater(pen, 0.5, () => {
    drawPiece(-11, -4, 0.3, () => {
      pen.pole([-22, -10], [-24, -50], 2.8, 1.6);
      drawShrouds(pen, [-23.6, -42], [-34, -30, -12], -13, 7);
      drawTornInside(pen, 1);
      drawSternCabin(pen);
      drawWreckHull(pen, sternHalf);
    });
    drawPiece(11, -4, -0.36, () => {
      pen.pole([38, -17], [57, -30], 1.9, 0.9);
      pen.pole([20, -10], [17, -36], 2.8, 2.1);
      drawSplinters(pen, [17, -36], 1);
      pen.rope([17.4, -33], [54, -28], 3);
      drawTornInside(pen, -1);
      drawWreckHull(pen, bowHalf);
    });
    pen.pole([22, -22], [-12, -39], 2.4, 1.4);
    pen.shape('12,-27 4,-31 -6,-36 -8,-26 -5,-28 -3,-18 0,-26 3,-15 6,-24 9,-17', RAGGED_SAIL, { steps: 1 });
    for (const fold of ['-5,-34 -5.4,-28', '3,-30 3,-22', '8,-28 8.4,-22']) pen.line(fold, 0.5, 0.55);
  });
  drawFoamCollar(pen, -25, 0.5, 23);
  drawFoamCollar(pen, 25, 0.5, 21);
  drawFloatingPlank(pen, 2, 6, 6, 0.1);
  drawFloatingBarrel(pen, -2, 1.5, 1.9);
}

/** Château de poupe délabré, ses fenêtres crevées. */
function drawSternCabin(pen: SettlementPen) {
  const wall: Surface = (u, v) => [
    interpolate(-48 + 1.4 * v, -23 - tornReach(1 - v) * 2, u),
    interpolate(-28.6 + 2.6 * u, -15 + 2 * u, v),
  ];
  paintSurface(pen, wall, PALE_OLD_WOOD, {
    seams: { axis: 'v', count: 5, alpha: 0.6, joints: 6 },
    hatchAxis: 'v',
  });
  for (const u of [0.2, 0.46, 0.72]) {
    const pane = [wall(u, 0.28), wall(u + 0.13, 0.28), wall(u + 0.13, 0.68), wall(u, 0.68)];
    pen.shape(pane, '#2c221c', { steps: 1, outline: 1 });
    pen.line([wall(u, 0.6), wall(u + 0.13, 0.36)], 0.7);
  }
  paintSurface(pen, (u, v) => wall(u * 1.04 - 0.02, -0.12 + 0.13 * v), DARK_OLD_WOOD, { outline: 0.7 });
}
