/**
 * fish
 * Les quatre bancs de poissons : banc qui file, poissons volants, boule qui tourne et chasse des mouettes.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { drawFlyingGull, drawSurf } from '../seamarks/surf.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { ellipseArc } from '../settlements/tools/shapes.js';
import { type Point, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { cssColor, rgbOf } from '../ships/ship-tones.js';

const SILVER = '#d3dde0';
const BLUE_BACK = '#6d93a8';
const GOLDEN_FIN = '#d9b566';
const GULL_WHITE = '#f6f2e6';
const GULL_GREY = '#9aa1a6';
/** Pente du piqué d'une mouette, en radians. */
const DIVE_ANGLE = -1.05;
/** Un poisson au fond du banc est noyé dans l'eau : son opacité, contre celle d'un poisson de devant. */
const DEEP_FISH_ALPHA = 0.55;

/** La place d'un poisson : sa demi-longueur, son cap en radians (0 : vers la gauche), et s'il est au fond. */
interface FishPlace {
  x: number;
  y: number;
  size: number;
  angle: number;
  isDeep?: boolean;
}

/** Eau plus sombre au-dessus du banc, aux bords fondus. */
function drawDeepWater(pen: SettlementPen, [x, y]: Point, radiusX: number, radiusY: number) {
  const { context } = pen,
    water = rgbOf(pen.style.water),
    pool = context.createRadialGradient(0, 0, 0, 0, 0, radiusX);
  pool.addColorStop(0, cssColor(water, 0.75));
  pool.addColorStop(0.6, cssColor(water, 0.5));
  pool.addColorStop(1, cssColor(water, 0));
  context.save();
  context.translate(x, y);
  context.scale(1, radiusY / radiusX);
  context.fillStyle = pool;
  context.fillRect(-radiusX, -radiusX, radiusX * 2, radiusX * 2);
  context.restore();
}

/** Dessine dans le repère d'un poisson : tête vers la gauche, ventre toujours en bas. */
function drawInFishFrame(pen: SettlementPen, { x, y, angle, isDeep }: FishPlace, draw: () => void) {
  const { context } = pen,
    isBackward = Math.cos(angle) < 0;
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(1, isBackward ? -1 : 1);
  if (isDeep) context.globalAlpha = DEEP_FISH_ALPHA;
  draw();
  context.restore();
}

/** Un poisson : dos bleu, ventre d'argent, nageoires, ouïe, écailles et œil. */
export function drawFish(pen: SettlementPen, place: FishPlace) {
  const { size } = place,
    at = (points: string) => pointsAround([0, 0], points, size),
    curve = (points: string) => smoothCurve(at(points), 4);
  drawInFishFrame(pen, place, () => {
    const body = curve(
        '-1,0.02 -0.78,-0.2 -0.35,-0.34 0.15,-0.27 0.68,-0.07 0.7,0.08 0.15,0.24 -0.35,0.31 -0.8,0.17 -1,0.02',
      ),
      tail = at('0.64,-0.05 0.84,-0.2 1.1,-0.42 0.98,-0.12 0.95,0.02 1.02,0.2 1.1,0.42 0.82,0.18 0.64,0.07');
    for (const fin of ['-0.3,-0.3 -0.02,-0.54 0.26,-0.5 0.2,-0.22', '-0.1,0.24 0.1,0.46 0.24,0.42 0.24,0.18']) {
      pen.fill(at(fin), pen.color(BLUE_BACK));
      pen.line(at(fin), size * 0.055, 1, 1);
    }
    pen.fill(tail, pen.color(BLUE_BACK));
    pen.line([...tail, tail[0]], size * 0.065, 1, 1);
    pen.fill(body, pen.color(SILVER));
    pen.fill(
      curve('-1,0.02 -0.78,-0.2 -0.35,-0.34 0.15,-0.27 0.68,-0.07 0.2,-0.08 -0.4,-0.1 -0.8,-0.04 -1,0.02'),
      pen.color(BLUE_BACK),
    );
    pen.fill(curve('0.7,0.08 0.15,0.24 -0.35,0.31 -0.8,0.17 -0.3,0.17 0.2,0.12 0.7,0.08'), pen.shadeColor(0.7));
    pen.taperedLine(at('-0.6,-0.02 -0.1,0 0.5,0.01'), size * 0.06, pen.light(0.8), 0.1);
    drawFishDetails(pen, at, size);
    pen.line(body, size * 0.085, 1, 1);
  });
}

/** Ouïe, bouche, œil, écailles et rayons de la queue. */
function drawFishDetails(pen: SettlementPen, at: (points: string) => Point[], size: number) {
  pen.line(at('-0.56,-0.2 -0.48,0 -0.56,0.18'), size * 0.055, 0.9, 4);
  pen.line(at('-0.97,0.05 -0.86,0.07 -0.8,0.04'), size * 0.04, 0.9, 3);
  for (const x of [-0.3, -0.12, 0.06, 0.24]) {
    pen.line(at(`${x},-0.16 ${x + 0.07},-0.06 ${x},0.05`), size * 0.035, 0.65, 3);
    pen.line(at(`${x + 0.08},0.02 ${x + 0.14},0.1 ${x + 0.07},0.18`), size * 0.03, 0.5, 3);
  }
  for (const ray of ['0.74,-0.08 1,-0.28', '0.76,0.08 1,0.28']) pen.line(at(ray), size * 0.03, 0.7, 1);
  pen.dot(at('-0.74,-0.05')[0], size * 0.075, pen.light(1));
  pen.dot(at('-0.75,-0.05')[0], size * 0.045);
}

/** Banc serré qui file dans le courant, en forme de flamme. */
export function drawSwiftSchool(pen: SettlementPen) {
  drawDeepWater(pen, [2, -8], 58, 27);
  const deep = '-20,-24 6,-27 32,-24 26,7 -2,9 48,-9',
    near = '-38,-6 -20,-14 -20,1 2,-17 -1,-6 4,4 22,-13 21,-1 40,-4 43,-16';
  readPoints(deep).forEach(([x, y], i) =>
    drawFish(pen, { x, y, size: 8.4, angle: courseAt(x) + (i % 2) * 0.08, isDeep: true }),
  );
  readPoints(near).forEach(([x, y], i) => drawFish(pen, { x, y, size: 11.4 - (i % 3) * 0.8, angle: courseAt(x) }));
}

/** Cap du banc : il plonge un peu à gauche et remonte à droite. */
function courseAt(x: number) {
  return -0.2 - x * 0.006;
}

/** Trois poissons volants qui jaillissent, ailes ouvertes, leurs traînées de gouttes derrière eux. */
export function drawFlyingFish(pen: SettlementPen) {
  drawDeepWater(pen, [0, 4], 54, 13);
  for (const [x, y, size, angle, splashX] of [
    [19, -36, 13, 0.1, 47],
    [-28, -24, 15, -0.18, -4],
    [11, -9, 9.4, 0.3, 30],
  ])
    drawLeaper(pen, { x, y, size, angle }, splashX);
}

/** Un poisson volant, et l'éclaboussure d'où il sort en (splashX, 3). */
function drawLeaper(pen: SettlementPen, place: FishPlace, splashX: number) {
  const { x, y, size } = place,
    foam = cssColor(rgbOf(pen.style.foam), 0.95);
  for (let i = 1; i < 8; i++) {
    const share = i / 8,
      dropX = x + size + (splashX - x - size) * share,
      dropY = y + (2 - y) * share ** 1.7 + pen.random(-1.6, 1.6),
      drop = pointsAround([dropX, dropY], '-0.5,-0.7 0.1,0 0.4,0.9', pen.random(0.9, 1.7));
    pen.taperedLine(drop, 2, pen.ink(0.75), 0.5, 3);
    pen.taperedLine(drop, 1.15, foam, 0.5, 3);
  }
  drawSplash(pen, splashX, 3, size * 0.42);
  drawWing(pen, place, true);
  drawFish(pen, place);
  drawWing(pen, place, false);
}

/** Aile de nageoire en éventail, ses rayons dorés. */
function drawWing(pen: SettlementPen, place: FishPlace, isFar: boolean) {
  drawInFishFrame(pen, place, () => {
    const spread = isFar ? 0.86 : 1,
      at = (points: string) =>
        readPoints(points).map(
          ([dx, dy]): Point => [(dx * spread + (isFar ? -0.16 : 0)) * place.size, dy * spread * place.size],
        ),
      wing = at(
        '-0.42,-0.08 -0.2,-0.72 0.18,-1.24 0.5,-1.36 0.58,-1.06 0.76,-0.96 0.68,-0.7 0.78,-0.54 0.56,-0.38 0.56,-0.22 0.1,-0.02',
      );
    pen.fill(wing, pen.color(GOLDEN_FIN));
    pen.fill(wing, isFar ? pen.shadeColor(0.8) : pen.light(0.22));
    for (const ray of [
      '-0.36,-0.1 0.1,-0.8 0.5,-1.34',
      '-0.32,-0.08 0.2,-0.6 0.75,-0.94',
      '-0.24,-0.06 0.3,-0.34 0.76,-0.54',
      '-0.38,-0.12 -0.04,-0.72 0.22,-1.2',
      '-0.2,-0.05 0.2,-0.16 0.54,-0.24',
    ])
      pen.line(at(ray), 0.5, 0.85, 4);
    pen.line([...wing, wing[0]], 0.95, 1, 1);
  });
}

/** Gerbe d'eau en (x, y) : des langues d'eau courbes, plus hautes au milieu, dans leur collerette d'écume. */
function drawSplash(pen: SettlementPen, x: number, y: number, size: number) {
  const foam = cssColor(rgbOf(pen.style.foam), 0.97),
    tongues = [
      '-0.6,0.2 -0.9,-0.5 -1.5,-0.9',
      '0.6,0.2 1,-0.4 1.6,-0.7',
      '-0.35,0.2 -0.45,-0.8 -0.9,-1.5',
      '0.35,0.2 0.5,-0.7 1,-1.3',
      '0,0.2 -0.08,-1 0.12,-2',
    ].map((tongue) => smoothCurve(pointsAround([x, y], tongue, size), 6));
  for (const [margin, color] of [
    [0.9, pen.ink(0.85)],
    [0, foam],
  ] as [number, string][])
    for (const tongue of tongues) drawTongue(pen, tongue, size * 0.62 + margin, color);
  drawSurf(pen, x - size * 0.9, x + size * 0.9, y);
}

/** Langue d'eau, large au pied et arrondie à sa pointe. */
function drawTongue(pen: SettlementPen, spine: Point[], width: number, color: string) {
  const last = spine.length - 1;
  spine.forEach((point, i) => pen.dot(point, (width / 2) * (1 - 0.72 * (i / last)), color));
}

/** Orbites de la boule : demi-largeur, demi-hauteur, nombre de poissons, taille, et si elle est au fond. */
const ORBITS: [number, number, number, number, boolean][] = [
  [42, 21, 11, 9.4, true],
  [26, 12.4, 7, 10, false],
  [8, 3.4, 2, 9, false],
];

/** Banc qui tourne en rond sur lui-même, serré en boule. */
export function drawFishBall(pen: SettlementPen) {
  drawDeepWater(pen, [0, -9], 58, 31);
  ORBITS.forEach(([radiusX, radiusY, count, size, isDeep], orbit) => {
    pen.taperedLine(
      ellipseArc([0, -9], [radiusX + 5, radiusY + 5.4], orbit + 0.4, orbit + 3, 15),
      1,
      cssColor(rgbOf(pen.style.foam), 0.7),
      0.05,
      2,
    );
    for (let i = 0; i < count; i++) {
      const turn = ((i + pen.random(-0.12, 0.12)) / count) * Math.PI * 2 + orbit * 0.5,
        x = Math.cos(turn) * radiusX,
        y = -9 + Math.sin(turn) * radiusY,
        angle = Math.atan2(-Math.cos(turn) * radiusY, Math.sin(turn) * radiusX);
      drawFish(pen, { x, y, size: size * pen.random(0.9, 1.08), angle, isDeep });
    }
  });
}

/** Poissons qui affleurent, et les mouettes qui plongent dessus. */
export function drawGullHunt(pen: SettlementPen) {
  drawDeepWater(pen, [0, 2], 52, 17);
  readPoints('-30,-2 -8,-6 14,-5 34,-1 -18,9 24,9').forEach(([x, y]) =>
    drawFish(pen, { x, y, size: 8.4, angle: 0.1, isDeep: true }),
  );
  for (const [x, y, angle] of [
    [-20, 2, 0.5],
    [2, 4, -0.3],
    [30, 4, 0.45],
    [12, 11, 0.1],
    [-36, 7, -0.1],
  ])
    drawFish(pen, { x, y, size: 10, angle });
  for (const [x, size] of [
    [-10, 3.4],
    [21, 4],
    [-29, 3],
  ])
    drawSplash(pen, x, 3, size);
  drawDivingGull(pen, 24, -17, 13, false);
  drawDivingGull(pen, -15, -30, 14.4, true);
  drawFlyingGull(pen, 4, -47, 5);
  drawFlyingGull(pen, 34, -44, 4.2);
  drawFlyingGull(pen, -36, -45, 3.6);
}

/** Mouette qui plonge en piqué, ailes fauchées en arrière, le bec vers l'eau. */
function drawDivingGull(pen: SettlementPen, x: number, y: number, size: number, isMirrored: boolean) {
  const { context } = pen,
    curve = (points: string) => smoothCurve(pointsAround([0, 0], points, size), 5),
    farWing = curve('-0.38,0.06 -0.24,0.46 0.2,0.66 0.8,0.78 1.36,0.72 0.94,0.5 0.62,0.24 0.36,0.02 -0.38,0.06'),
    nearWing = curve(
      '-0.42,-0.06 -0.34,-0.52 0.06,-0.86 0.72,-1.12 1.56,-1.18 1.12,-0.86 0.8,-0.48 0.44,-0.04 -0.42,-0.06',
    ),
    body = curve(
      '-1,0.02 -0.84,-0.15 -0.5,-0.18 0.1,-0.19 0.66,-0.09 1.1,-0.16 1.06,0 1.1,0.14 0.6,0.1 0,0.17 -0.6,0.16 -1,0.02',
    );
  context.save();
  context.translate(x, y);
  context.scale(isMirrored ? -1 : 1, 1);
  context.rotate(DIVE_ANGLE);
  drawGullWing(pen, farWing, size, 1);
  drawGullWing(pen, nearWing, size, -1);
  pen.face(body, GULL_WHITE, { shade: 0.5 });
  pen.line(body, 0.95, 1, 1);
  const beak = pointsAround([0, 0], '-0.96,-0.07 -1.36,0.06 -0.96,0.09 -0.96,-0.07', size);
  pen.fill(beak, pen.color(GOLDEN_FIN));
  pen.line(beak, 0.75, 1, 1);
  pen.dot([-0.78 * size, -0.03 * size], size * 0.045);
  for (const feather of ['0.7,-0.03 1.02,-0.08', '0.7,0.03 1.02,0.06', '-0.3,0.08 0,0.1 0.3,0.07'])
    pen.line(pointsAround([0, 0], feather, size), 0.45, 0.7, 2);
  context.restore();
}

/** Aile grise, bout noir et rémiges ; `side` : -1 pour l'aile du dessus. */
function drawGullWing(pen: SettlementPen, wing: Point[], size: number, side: number) {
  pen.face(wing, GULL_GREY, {
    shade: 0.5,
    drawTexture: () => {
      const reach = side < 0 ? 1 : 0.66;
      pen.fill(
        pointsAround(
          [0, 0],
          `0.98,${side * 0.6 * reach} 1.9,${side * 0.7 * reach} 1.8,${side * 1.5 * reach} 1.02,${side * 1.6 * reach}`,
          size,
        ),
        pen.ink(0.88),
      );
      for (const along of [0.1, 0.34, 0.56, 0.76])
        pen.line(
          pointsAround(
            [0, 0],
            `${along - 0.24},${side * 0.24 * reach} ${along},${side * 0.5 * reach} ${along + 0.26},${side * 0.8 * reach}`,
            size,
          ),
          0.55,
          0.75,
          4,
        );
    },
  });
  pen.line(wing, 0.95, 1, 1);
}
