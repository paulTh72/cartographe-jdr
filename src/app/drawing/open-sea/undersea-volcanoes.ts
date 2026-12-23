/**
 * undersea-volcanoes
 * Les quatre volcans sous-marins : cratère qui affleure, cheminées noires, éruption et eau bouillonnante.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { drawSeaShade, drawSurf } from '../seamarks/surf.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { ellipseArc } from '../settlements/tools/shapes.js';
import { type Point, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { cssColor, rgbOf } from '../ships/ship-tones.js';
import { drawBoulder, drawCrag } from '../wild-places/rocks.js';
import { drawPuffs } from './billows.js';

const BASALT = '#7d7270';
const LAVA = '#e0662f';
const HOT_LAVA = '#f7c55a';
const STEAM = '#f1f3f0';
const SMOKE = '#b9b2ae';
const ASH = '#7b7270';
const WARM_WATER = '#d98a4c';
/** Remous de l'eau qui bout : demi-largeur, demi-hauteur, puis début et fin de l'arc, en radians. */
const BOIL_SWIRLS = [
  [44, 18, 0.3, 2.7],
  [44, 18, 3.5, 5.7],
  [33, 13, -0.6, 1.3],
  [33, 13, 2, 4.4],
  [22, 8.4, 0.6, 2.8],
  [22, 8.4, 3.6, 5.8],
];

/** Lueur fondue, à plat sur l'eau ou sur la roche. */
function drawGlow(
  pen: SettlementPen,
  [x, y]: Point,
  radiusX: number,
  radiusY: number,
  hexColor: string,
  alpha: number,
) {
  const { context } = pen,
    glow = context.createRadialGradient(0, 0, 0, 0, 0, radiusX),
    color = rgbOf(pen.color(hexColor));
  glow.addColorStop(0, cssColor(color, alpha));
  glow.addColorStop(0.5, cssColor(color, alpha * 0.5));
  glow.addColorStop(1, cssColor(color, 0));
  context.save();
  context.translate(x, y);
  context.scale(1, radiusY / radiusX);
  context.fillStyle = glow;
  context.fillRect(-radiusX, -radiusX, radiusX * 2, radiusX * 2);
  context.restore();
}

/** Coulée de lave : bords sombres, cœur clair. */
function drawLavaStream(pen: SettlementPen, points: string, width: number) {
  pen.taperedLine(points, width + 1.3, pen.style.ink, 0.6);
  pen.taperedLine(points, width, pen.color(LAVA), 0.6);
  pen.taperedLine(points, width * 0.42, pen.color(HOT_LAVA), 0.4);
}

/** Cône noir dont le cratère sort tout juste de l'eau, la lave au fond et la fumée au-dessus. */
export function drawEmergingCrater(pen: SettlementPen) {
  drawSeaShade(pen, -48, 48);
  drawGlow(pen, [0, 2], 50, 13, WARM_WATER, 0.6);
  drawPuffs(pen, '22,-58,5 14,-57,6.6 6,-54,8 11,-49,7 -2,-47,6.6 4,-43,7.6 -3,-36,6 3,-33,6.4 -2,-27,5', SMOKE);
  drawCrag(
    pen,
    {
      outline: '-40,3 -34,-5 -27,-9 -21,-18 -17,-24 -9,-26 0,-25 9,-27 16,-24 21,-16 28,-10 34,-6 41,3',
      ridges: ['-17,-22 -16,-14 -22,-7 -20,0', '16,-22 17,-13 22,-6 20,0', '-3,-18 -5,-11 -2,-3'],
      color: BASALT,
    },
    0,
  );
  const crater = smoothCurve(
    readPoints('-16,-23 -10,-26.4 0,-25.6 10,-27 16,-23 10,-18.6 0,-17.4 -10,-18.6 -16,-23'),
    4,
  );
  pen.fill(crater, pen.color(BASALT));
  pen.fill(crater, pen.shadeColor(2.2));
  pen.clipTo(crater, () => {
    pen.fill(ellipseArc([0, -19.4], [12, 3.4], 0, Math.PI * 2, 21), pen.color(LAVA));
    pen.fill(ellipseArc([-1, -18.8], [7.4, 1.8], 0, Math.PI * 2, 21), pen.color(HOT_LAVA));
    for (const x of [-12, -7, -1, 5, 10]) pen.segment([x, -26], [x * 0.94, -22.6], 0.6, 0.8);
  });
  pen.line(crater, 1.15, 1, 1);
  drawLavaStream(pen, '7,-19 9,-13 6,-8 9,-3 8,1', 2.6);
  drawPuffs(pen, '2,1,3.4 8,-1,4.4 14,1,3.4', STEAM, 0.6);
  drawSurf(pen, -40, 1, 2);
  drawSurf(pen, 15, 41, 2);
}

/** Trois cheminées dressées sous la surface, qui crachent une eau noire. */
export function drawBlackSmokers(pen: SettlementPen) {
  drawGlow(pen, [0, -14], 56, 36, '#33505c', 0.62);
  const plumes = [
    '-17,-47,5.6 -24,-42,5.6 -19,-37,4.8 -24,-33,4 -22,-28,3.4',
    '10,-60,6.4 1,-56,6.4 7,-50,5.8 1,-45,4.8 4,-39,3.8',
    '31,-39,5.2 24,-34,5 29,-29,4.2 24,-24,3.6 25,-19,3',
  ];
  for (const plume of plumes) drawPuffs(pen, plume, ASH, 0.6);
  pen.drawFaded(
    () => {
      drawChimney(pen, '-32,9 -30,-6 -27,-13 -28,-20 -26,-26 -20,-26 -19,-17 -15,-8 -11,9', '-23,-25 -22,-15 -24,-4');
      drawChimney(pen, '13,10 17,-2 21,-8 21,-18 28,-18 29,-9 33,-2 37,10', '25,-17 26,-8 24,1');
      drawChimney(pen, '-12,14 -8,-7 -4,-17 -5,-27 -1,-36 7,-36 8,-24 13,-12 18,14', '3,-35 1,-22 5,-9 3,3');
    },
    {
      from: [0, -10],
      to: [0, 15],
      stops: [
        [0, 1],
        [0.45, 0.85],
        [1, 0],
      ],
    },
  );
  for (const [x, y, size] of [
    [-37, 9, 4],
    [38, 10, 3.6],
  ])
    drawBoulder(pen, x, y, size, BASALT);
  drawTubeWorms(pen, -40, 3);
  drawTubeWorms(pen, 38, 3);
}

/** Une cheminée minérale, sa bouche rougeoyante en haut. */
function drawChimney(pen: SettlementPen, outline: string, ridge: string) {
  drawCrag(pen, { outline, ridges: [ridge], color: BASALT }, 0);
  const points = readPoints(outline),
    top = Math.min(...points.map(([, y]) => y)),
    [left, right] = points.filter(([, y]) => y === top).map(([x]) => x),
    mouth = ellipseArc([(left + right) / 2, top], [(right - left) / 2 + 0.6, 1.5], 0, Math.PI * 2, 17);
  pen.fill(mouth, pen.color(LAVA));
  pen.line(mouth, 1, 1, 1);
}

/** Touffe de vers tubicoles : tubes pâles qui ondulent, panache rouge en plume au bout. */
function drawTubeWorms(pen: SettlementPen, x: number, y: number) {
  for (const [dx, reach] of readPoints('-3.8,-5 -1.7,-10 0.6,-7 2.8,-11 4.8,-5.6')) {
    const tip: Point = [x + dx * 1.7, y + reach],
      tube: Point[] = [[x + dx * 0.5, y + 6], [x + dx * 1.5, y + 2 + reach * 0.4], tip],
      plume = smoothCurve(
        pointsAround(tip, '-0.7,0.4 -1.7,-1.6 -1.2,-3.6 0,-4.6 1.3,-3.4 1.7,-1.4 0.7,0.4 -0.7,0.4'),
        4,
      );
    pen.taperedLine(tube, 2.2, pen.style.ink, 0.8);
    pen.taperedLine(tube, 1.2, pen.color(STEAM), 0.8);
    pen.face(plume, LAVA, { shade: 0.7 });
    for (const barb of ['0,0 0,-3.8', '0,-0.8 -0.9,-2.6', '0,-0.8 0.9,-2.4'])
      pen.line(pointsAround(tip, barb), 0.4, 0.8, 1);
    pen.line(plume, 0.75, 1, 1);
  }
}

/** Éruption qui crève la surface : gerbes de cendre, bombes de lave et colonne de vapeur. */
export function drawSeaEruption(pen: SettlementPen) {
  drawSeaShade(pen, -48, 48);
  drawGlow(pen, [0, 3], 52, 14, WARM_WATER, 0.7);
  drawPuffs(
    pen,
    '2,-64,9 -12,-60,8.6 16,-60,8.6 -24,-52,7.6 27,-51,7.6 -9,-51,9.6 10,-52,9.6 -17,-44,7.4 19,-43,7.4 1,-45,9',
    SMOKE,
  );
  drawPuffs(pen, '-9,-34,7 6,-35,7.6 -2,-26,7.4 -16,-10,7 14,-12,7.4 0,-14,8.6', STEAM);
  const jets: string[] = [
    '-8,2 -14,-12 -23,-23 -34,-28',
    '-5,2 -10,-17 -17,-31 -26,-40',
    '7,2 13,-13 22,-24 34,-29',
    '4,2 10,-18 17,-32 27,-40',
    '-2,2 -4,-20 -7,-34 -11,-45',
    '2,2 3,-21 4,-36 7,-48',
  ];
  for (const jet of jets) drawAshJet(pen, jet);
  drawLavaBombs(pen);
  drawPuffs(pen, '-29,0,5 -20,-3,6.4 21,-3,6.6 30,0,5 -10,-3,6.6 11,-2,6.4 0,-3,7', STEAM);
  drawSurf(pen, -35, 36, 3);
}

/** Gerbe de cendre : une plume courbe, large au pied, frangée vers le bas, la lave en son cœur. */
function drawAshJet(pen: SettlementPen, points: string) {
  const spine = smoothCurve(readPoints(points), 6),
    last = spine.length - 1,
    halfAt = (i: number) => 4.4 * (1 - i / last) ** 0.7 * (1 + 0.16 * Math.sin(i * 1.7)),
    edge = (sign: number) => spine.map(([x, y], i): Point => [x + sign * halfAt(i), y + sign * halfAt(i) * 0.15]),
    left = smoothCurve(edge(-1), 3),
    right = smoothCurve(edge(1), 3);
  for (let i = 3; i < last; i += 2)
    for (const sign of [-1, 1]) {
      const [x, y] = spine[i],
        from: Point = [x + sign * halfAt(i) * 0.7, y - 1];
      pen.taperedLine(
        [from, [from[0] + sign * 1.6, from[1] - 0.6], [from[0] + sign * 2.6, from[1] + 2.2]],
        1.3,
        pen.ink(0.9),
        0.15,
        3,
      );
    }
  const jet = [...left, ...[...right].reverse()];
  pen.fill(jet, pen.color(ASH));
  pen.fill([...smoothCurve(spine, 3), ...[...right].reverse()], pen.shadeColor(0.8));
  pen.line(left, 0.9, 1, 1);
  pen.line(right, 1.1, 1, 1);
  pen.taperedLine(spine.slice(0, Math.round(last * 0.6)), 2.4, pen.color(LAVA), 0.1, 2);
  pen.taperedLine(spine.slice(0, Math.round(last * 0.42)), 1, pen.color(HOT_LAVA), 0.1, 2);
}

/** Bombes de lave qui retombent, leur traîne derrière elles. */
function drawLavaBombs(pen: SettlementPen) {
  for (const [x, y, size, drift] of [
    [-38, -20, 2, -1],
    [-32, -36, 1.7, -0.6],
    [39, -19, 2.2, 1],
    [33, -36, 1.6, 0.6],
    [-44, -7, 1.5, -1],
    [45, -6, 1.6, 1],
  ]) {
    pen.taperedLine(
      [
        [x - drift * 4.4, y - 5.4],
        [x - drift * 1.6, y - 3],
        [x, y],
      ],
      size * 1.4,
      pen.color(LAVA),
      0,
    );
    pen.outlinedFace(pointsAround([x, y], '-1,0.1 -0.6,-0.9 0.4,-1 1,-0.2 0.7,0.8 -0.4,0.9', size), HOT_LAVA, 0.95, {
      shade: 1,
    });
  }
}

/** Eau qui bout au-dessus d'un volcan : lueur, remous en cercles, bulles et pierres ponces. */
export function drawBoilingSea(pen: SettlementPen) {
  drawGlow(pen, [0, -4], 54, 24, '#33505c', 0.5);
  drawGlow(pen, [0, -4], 40, 17, LAVA, 0.85);
  drawGlow(pen, [0, -4], 17, 7, HOT_LAVA, 0.9);
  const foam = cssColor(rgbOf(pen.style.foam), 0.9);
  for (const [radiusX, radiusY, from, to] of BOIL_SWIRLS) {
    const swirl = ellipseArc([0, -4], [radiusX, radiusY], from, to, 19).map(
      ([x, y], i): Point => [x, y + 0.6 * Math.sin(i * 1.3)],
    );
    pen.taperedLine(swirl, 2, foam, 0.05, 4);
    pen.line(pointsAround([0, 1.1], swirl), 0.7, 0.75, 4);
  }
  drawPuffs(
    pen,
    '-21,-39,3.4 -15,-34,4.4 -20,-28,4.8 -15,-22,4.2 -18,-17,3 22,-46,3.6 14,-41,5 20,-35,5.4 13,-30,5 17,-24,4.2 13,-19,3',
    STEAM,
    0.6,
  );
  for (let i = 0; i < 22; i++) {
    const turn = pen.random(0, Math.PI * 2),
      reach = Math.sqrt(pen.random());
    drawBubble(pen, [Math.cos(turn) * 25 * reach, -3 + Math.sin(turn) * 10 * reach], pen.random(1, 2.9));
  }
  for (const [x, y, size] of [
    [-35, 6, 3.6],
    [-29, 9, 2.6],
    [31, 8, 3.8],
    [38, 4, 2.4],
    [-39, -10, 2.4],
    [36, -13, 2.8],
    [4, 14, 2.6],
  ])
    drawBoulder(pen, x, y, size, '#cbbfb2');
}

/** Bulle qui crève la surface, son reflet en haut à gauche. */
function drawBubble(pen: SettlementPen, [x, y]: Point, radius: number) {
  pen.dot([x + 0.15, y + 0.2], radius + 0.3 * pen.inkWidth, pen.ink(0.8));
  pen.dot([x, y], radius, cssColor(rgbOf(pen.style.foam), 1));
  pen.dot([x + radius * 0.2, y + radius * 0.25], radius * 0.78, cssColor(rgbOf(pen.color(WARM_WATER)), 0.8));
  pen.line(ellipseArc([x, y], [radius * 0.6, radius * 0.6], 3.3, 4.7, 6), 0.55, 0.6, 2);
}
