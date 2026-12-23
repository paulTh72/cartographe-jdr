/**
 * whirlpools
 * Les quatre tourbillons : gouffre en spirale, gouffre qui avale un navire, gueule de Charybde et trombe marine.
 * L'entonnoir est fait d'anneaux de plus en plus sombres, puis de filets d'écume et d'encre qui descendent en spirale.
 */
import { TAU } from '../../core/constants.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { drawCog } from '../ships/cog.js';
import { interpolate, type Point, pointBetween, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { cssColor, mixColors, rgbOf } from '../ships/ship-tones.js';
import { drawBoulder } from '../wild-places/rocks.js';
import { deepWaterColor } from './limb.js';
import { drawDeepShadow, drawFloatingPlank, drawFoamCollar, drawSpray, foamColor } from './peril-water.js';
import { drawSoftSpot, insideShape } from './soft-skin.js';

/** Un entonnoir : centre, rayon de son bord, profondeur de son fond et encre au fond. */
interface Funnel {
  y: number;
  radius: number;
  depth: number;
  darkness: number;
}

/** La mer est vue de biais : un cercle y est aplati à cette hauteur. */
const VIEW_FLATNESS = 0.44;
const RINGS = 34;
/** Anneaux du bord, encore transparents pour se fondre dans la mer. */
const FADING_RINGS = 8;
/** Couches de lumière et d'ombre sur la paroi, empilées pour ne laisser aucun bord net. */
const LIT_RINGS = 12;
/** Finesse des tracés : points d'un anneau, points d'un filet. */
const RING_POINTS = 40;
const SPIRAL_POINTS = 12;
/** Tours que fait un filet du bord jusqu'au fond. */
const SPIRAL_TURNS = 1.15;
const FOAM_ARMS = 7;
const THIN_THREADS = 46;
/** Vaguelettes autour du bord. */
const RIM_WAVES = 20;

/** Point de l'entonnoir, à `share` du rayon (1 au bord, 0 au fond). */
function funnelPoint({ y, radius, depth }: Funnel, angle: number, share: number): Point {
  const reach = radius * share;
  return [Math.cos(angle) * reach, y + Math.sin(angle) * reach * VIEW_FLATNESS + depth * Math.max(0, 1 - share) ** 1.6];
}

/** Anneau de l'entonnoir, à `share` du rayon. */
function ringOutline(funnel: Funnel, share: number): Point[] {
  return Array.from({ length: RING_POINTS }, (_, i) => funnelPoint(funnel, (i / RING_POINTS) * TAU, share));
}

/** Filet qui descend en spirale, de `from` à `to` (parts du rayon). */
function spiral(funnel: Funnel, startAngle: number, from: number, to: number): Point[] {
  return Array.from({ length: SPIRAL_POINTS }, (_, i): Point => {
    const share = interpolate(from, to, i / (SPIRAL_POINTS - 1));
    return funnelPoint(funnel, startAngle + (1 - share) * SPIRAL_TURNS * TAU, share);
  });
}

/** Tout l'entonnoir : eau, ombre de la paroi du fond, filets, puis crêtes du bord. */
function drawFunnel(pen: SettlementPen, funnel: Funnel) {
  const { context } = pen,
    water = rgbOf(pen.style.water),
    ink = rgbOf(pen.style.ink);
  for (let ring = 0; ring < RINGS; ring++) {
    const share = 1 - ring / RINGS,
      outline = ringOutline(funnel, share),
      alpha = Math.min(1, 0.16 + ring / FADING_RINGS);
    pen.fill(outline, cssColor(mixColors(water, ink, (1 - share) ** 1.5 * funnel.darkness), alpha));
  }
  const light = context.createLinearGradient(-funnel.radius, funnel.y - 14, funnel.radius * 0.8, funnel.y + 22);
  light.addColorStop(0, pen.shadeColor(1 / LIT_RINGS));
  light.addColorStop(0.5, pen.shadeColor(0));
  light.addColorStop(1, pen.light(0.25 / LIT_RINGS));
  for (let ring = 0; ring < LIT_RINGS; ring++) {
    const share = 0.95 - (0.6 * ring) / LIT_RINGS;
    pen.fill(ringOutline(funnel, share), light);
  }
  drawThreads(pen, funnel);
  drawFoamArms(pen, funnel);
  drawRim(pen, funnel);
}

/** Filets fins, d'encre ou d'écume, de longueurs inégales. */
function drawThreads(pen: SettlementPen, funnel: Funnel) {
  for (let i = 0; i < THIN_THREADS; i++) {
    const from = pen.random(0.3, 0.98),
      to = Math.max(0.09, from - pen.random(0.1, 0.3)),
      thread = spiral(funnel, pen.random(0, TAU), from, to);
    if (i % 3) pen.line(thread, pen.random(0.45, 0.85), pen.random(0.35, 0.75), 3);
    else pen.taperedLine(thread, pen.random(0.5, 1), foamColor(pen, 0.75), 0.05, 3);
  }
}

/** Grands bras d'écume : un ruban blanc, bordé d'encre du côté du fond. */
function drawFoamArms(pen: SettlementPen, funnel: Funnel) {
  for (let arm = 0; arm < FOAM_ARMS; arm++) {
    const start = (arm / FOAM_ARMS) * TAU + pen.random(-0.2, 0.2),
      from = pen.random(0.9, 1.02),
      to = arm % 2 ? 0.3 : 0.14,
      outer = spiral(funnel, start, from, to),
      inner = spiral(funnel, start, from - 0.05, to - 0.01),
      thickness = pen.random(0.7, 1.15),
      ribbon = outer.map(([x, y], i): Point => {
        const swell = Math.sin((Math.PI * i) / (SPIRAL_POINTS - 1)) * thickness;
        return [interpolate(x, inner[i][0], swell), interpolate(y, inner[i][1], swell)];
      });
    pen.fill([...smoothCurve(outer, 4), ...smoothCurve(ribbon, 4).reverse()], foamColor(pen));
    pen.taperedLine(outer, 1.5, foamColor(pen), 0.05, 4);
    pen.line(ribbon, 0.75, 0.8, 4);
    pen.line(spiral(funnel, start - 0.07, from - 0.02, to + 0.06), 0.5, 0.5, 4);
  }
}

/** Crêtes d'écume autour du bord, comme des vagues entraînées par le courant. */
function drawRim(pen: SettlementPen, funnel: Funnel) {
  for (let i = 0; i < RIM_WAVES; i++) {
    const angle = (i / RIM_WAVES) * TAU + pen.random(-0.1, 0.1),
      share = pen.random(0.98, 1.16),
      sweep = pen.random(0.3, 0.55),
      crest = [0, 0.35, 0.7, 1].map((t) => funnelPoint({ ...funnel, depth: 0 }, angle + sweep * t, share - 0.05 * t));
    pen.taperedLine(crest, pen.random(0.8, 1.5), foamColor(pen, 0.92), 0.05);
    pen.line(
      crest.map(([x, y]): Point => [x, y - 0.9]),
      0.6,
      0.65,
    );
  }
}

/** Fond du gouffre : un trou noir où tournent encore deux filets. */
function drawAbyss(pen: SettlementPen, funnel: Funnel) {
  pen.fill(ringOutline(funnel, 0.13), deepWaterColor(pen, 0.94));
  for (const start of [0.4, 3.4]) pen.taperedLine(spiral(funnel, start, 0.2, 0.05), 0.7, foamColor(pen, 0.6), 0.1, 4);
}

const GREAT_MAELSTROM: Funnel = { y: -16, radius: 52, depth: 13, darkness: 0.86 };

/** Grand gouffre en spirale, avec les débris qu'il entraîne. */
export function drawMaelstrom(pen: SettlementPen) {
  drawFunnel(pen, GREAT_MAELSTROM);
  drawAbyss(pen, GREAT_MAELSTROM);
  drawFloatingPlank(pen, -27, -22, 4.4, 0.24);
  drawFloatingPlank(pen, 22, 0, 4, -0.26);
}

const HUNGRY_WHIRLPOOL: Funnel = { y: -10, radius: 50, depth: 13, darkness: 0.86 };
/** Navire happé : au bord du gouffre, la proue déjà vers le fond. */
const CAUGHT_SHIP = { x: -18, y: -21, scale: 0.62, angle: 0.34 };

/** Gouffre qui avale un navire. */
export function drawHungryWhirlpool(pen: SettlementPen) {
  const { context } = pen,
    { x, y, scale, angle } = CAUGHT_SHIP;
  drawFunnel(pen, HUNGRY_WHIRLPOOL);
  drawAbyss(pen, HUNGRY_WHIRLPOOL);
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(scale, scale);
  drawCog(pen);
  context.restore();
  drawFloatingPlank(pen, 25, -9, 4, 0.3);
  drawFloatingPlank(pen, 10, 9, 4.4, -0.12);
}

const CHARYBDIS: Funnel = { y: -15, radius: 51, depth: 9, darkness: 0.7 };
const GUM_COLOR = '#a4504a';
const THROAT_COLOR = '#4a1a1c';
const TOOTH_COLOR = '#f7eed4';
/** Rangées de crocs, du bord vers la gorge : place (part du rayon), nombre et longueur. */
const TOOTH_ROWS = [
  { share: 0.47, count: 17, length: 8.4 },
  { share: 0.31, count: 13, length: 5.6 },
];
/** Rochers qui ferment le gouffre : x, y, taille. */
const CHARYBDIS_ROCKS = [
  [-47, -28, 6],
  [-39, -33, 8],
  [44, -29, 7],
  [50, -23, 4.6],
  [-51, 1, 5],
  [47, 3, 6.4],
];

/** Gueule de Charybde : des rangs de crocs au fond du tourbillon, entre des écueils. */
export function drawCharybdis(pen: SettlementPen) {
  drawFunnel(pen, CHARYBDIS);
  const ringAt = (share: number, unevenness: number) =>
    Array.from({ length: 22 }, (_, i) =>
      funnelPoint(CHARYBDIS, (i / 22) * TAU, share + pen.random(-unevenness, unevenness)),
    );
  pen.shape(ringAt(0.52, 0.018), GUM_COLOR, { steps: 4, outline: 1.3 });
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * TAU + pen.random(-0.08, 0.08),
      fold = [0.5, 0.44, 0.38].map((share, k) => funnelPoint(CHARYBDIS, angle + 0.05 * k, share));
    pen.line(fold, 0.6, 0.6, 4);
  }
  for (const { share, count, length } of TOOTH_ROWS) {
    pen.shape(ringAt(share - 0.045, 0.008), THROAT_COLOR, { steps: 4, outline: 0.8, shade: 1.3 });
    for (let i = 0; i < count; i++) drawInwardTooth(pen, (i / count) * TAU + share * 5, share, length);
  }
  pen.fill(ringAt(0.12, 0.005), deepWaterColor(pen, 0.95));
  for (const [x, y, size] of CHARYBDIS_ROCKS) {
    drawBoulder(pen, x, y, size, '#8f8a82');
    drawFoamCollar(pen, x, y, size * 0.95);
  }
}

/** Croc planté sur le bord de la gueule, pointé vers la gorge et un peu vers le haut. */
function drawInwardTooth(pen: SettlementPen, angle: number, share: number, length: number) {
  const [x, y] = funnelPoint(CHARYBDIS, angle, share),
    reach = length * pen.random(0.8, 1.15),
    tip: Point = [x - Math.cos(angle) * reach, y - Math.sin(angle) * reach * 0.6 - reach * 0.12],
    sideX = -Math.sin(angle) * length * 0.24,
    sideY = Math.cos(angle) * length * 0.16;
  pen.shape(
    [
      [x - sideX, y - sideY],
      [(x + tip[0]) / 2 - sideX * 0.7, (y + tip[1]) / 2 - sideY * 0.7 - 0.4],
      tip,
      [(x + tip[0]) / 2 + sideX * 0.7, (y + tip[1]) / 2 + sideY * 0.7 - 0.4],
      [x + sideX, y + sideY],
    ],
    TOOTH_COLOR,
    { steps: 2, outline: 0.85, shade: 0.6 },
  );
}

/** Colonne de la trombe : points de sa ligne centrale et demi-largeurs, de la mer au nuage. */
const SPOUT_AXIS: Point[] = [
  [-6, 2],
  [-9, -12],
  [-3, -27],
  [5, -42],
  [4, -58],
  [2, -72],
];
const SPOUT_HALF_WIDTHS = [4.4, 4.2, 5, 6.8, 10, 17];
const SPOUT_BANDS = 26;
/** Bouffées du nuage, du fond vers l'avant : x, y, rayon. */
const CLOUD_PUFFS = [
  [-13, -89, 9],
  [5, -91, 11],
  [23, -86, 9],
  [-29, -83, 9],
  [37, -79, 7],
  [-43, -76, 6],
  [49, -74, 5],
  [-9, -80, 10],
  [15, -79, 11],
  [-26, -75, 8],
  [31, -74, 7],
];
/** Les premières bouffées sont derrière le dessous du nuage, les autres devant. */
const BACK_PUFFS = 7;
/** Dessous plat et effiloché du nuage. */
const CLOUD_BASE =
  '-52,-73 -44,-79 -20,-84 10,-85 38,-80 54,-73 46,-70 36,-68 24,-69 18,-65 8,-63 -6,-63 -14,-66 -26,-67 -36,-70 -44,-69';
const CLOUD_WISPS = [
  '-46,-71 -36,-72.6 -24,-71',
  '-30,-69 -18,-70.6 -8,-68',
  '-2,-66 8,-67.4 18,-68',
  '22,-71 34,-72.4 46,-71',
  '4,-72 14,-73.4 24,-73',
];
const CLOUD_COLOR = '#aeb6ba';

/** Trombe marine : une colonne d'eau tordue, de la gerbe d'écume jusqu'au nuage noir. */
export function drawWaterspout(pen: SettlementPen) {
  drawDeepShadow(pen, -4, 2, 50, deepWaterColor(pen, 0.35, 0.7));
  drawSwirlingFoot(pen);
  const edgeOf = (side: number) =>
      smoothCurve(
        SPOUT_AXIS.map(([x, y], i): Point => [x + side * SPOUT_HALF_WIDTHS[i], y]),
        8,
      ),
    left = edgeOf(-1),
    right = edgeOf(1),
    column = [...left, ...right.slice().reverse()],
    spoutAt = (t: number, side: number): Point => {
      const i = Math.round(Math.max(0, Math.min(1, t)) * (left.length - 1));
      return pointBetween(left[i], right[i], (side + 1) / 2);
    };
  pen.face(column, mixedWater(pen), { shadeStart: 0.45, shade: 0.9, drawTexture: () => drawTwist(pen, spoutAt) });
  pen.line(left, 1.2, 1, 1);
  pen.line(right, 1.5, 1, 1);
  drawStormCloud(pen);
  drawSpray(pen, -6, 2, 12, 17, 9);
  drawFoamCollar(pen, -6, 1.5, 15);
  drawFloatingPlank(pen, 27, 5, 5, 0.06);
}

/** Bleu pâle de la colonne, entre l'eau et l'écume du style. */
function mixedWater({ style }: SettlementPen): string {
  const pale = mixColors(rgbOf(style.water), rgbOf(style.foam), 0.45);
  return `#${pale.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;
}

/** Filets d'eau qui montent en s'enroulant autour de la colonne. */
function drawTwist(pen: SettlementPen, spoutAt: (t: number, side: number) => Point) {
  for (let i = 0; i < SPOUT_BANDS; i++) {
    const start = (i / SPOUT_BANDS) * 1.06 - 0.06,
      rise = pen.random(0.07, 0.13),
      from = i % 3 === 1 ? pen.random(-0.6, 0) : -1.05,
      band = [0, 0.25, 0.5, 0.75, 1].map((t) => {
        const [x, y] = spoutAt(start + rise * t, interpolate(from, 1.05, t));
        return [x, y + Math.sin(Math.PI * t) * 2] as Point;
      });
    if (i % 2) pen.taperedLine(band, pen.random(1.2, 2.4), foamColor(pen, 0.8), 0.1);
    pen.line(band, pen.random(0.5, 0.9), 0.7);
  }
}

/** Remous en anneaux au pied de la trombe. */
function drawSwirlingFoot(pen: SettlementPen) {
  const foot: Funnel = { y: 1.5, radius: 38, depth: 0, darkness: 0 };
  for (let i = 0; i < 24; i++) {
    const from = pen.random(0.5, 1),
      thread = spiral(foot, pen.random(0, TAU), from, from - 0.14).map(([x, y]): Point => [x - 6, y * 0.72]);
    if (i % 2) pen.taperedLine(thread, pen.random(0.8, 1.6), foamColor(pen), 0.05, 3);
    else pen.line(thread, 0.65, 0.6, 3);
  }
}

/** Nuage d'orage : des bouffées ourlées sur un dessous plat et sombre, d'où descend la trombe. */
function drawStormCloud(pen: SettlementPen) {
  drawPuffs(pen, CLOUD_PUFFS.slice(0, BACK_PUFFS));
  pen.shape(CLOUD_BASE, CLOUD_COLOR, { outline: 0, shade: 0.8 });
  insideShape(pen, CLOUD_BASE, () => {
    for (const x of [-34, -12, 10, 32]) drawSoftSpot(pen, [x, -64], 14, pen.shadeColor(1));
  });
  drawPuffs(pen, CLOUD_PUFFS.slice(BACK_PUFFS));
  pen.line(smoothCurve(readPoints(CLOUD_BASE).slice(5), 5), 1, 0.85, 1);
  for (const wisp of CLOUD_WISPS) pen.line(wisp, 0.7, 0.55);
}

/** Bouffées ourlées, claires en haut à gauche. */
function drawPuffs(pen: SettlementPen, puffs: number[][]) {
  for (const [x, y, radius] of puffs) {
    const puff = Array.from({ length: 24 }, (_, i): Point => {
      // de petits festons, plus marqués que le hasard
      const angle = (i / 24) * TAU,
        reach = radius * (i % 3 ? 1.04 : 0.93) * pen.random(0.97, 1.03);
      return [x + Math.cos(angle) * reach * 1.15, y + Math.sin(angle) * reach * 0.88];
    });
    pen.shape(puff, CLOUD_COLOR, { outline: 0, shade: 0.45 });
    insideShape(pen, puff, () => {
      drawSoftSpot(pen, [x - radius * 0.35, y - radius * 0.45], radius * 0.9, pen.light(0.4));
      drawSoftSpot(pen, [x + radius * 0.5, y + radius * 0.6], radius, pen.shadeColor(0.6));
    });
    pen.line(puff.slice(11), 0.95, 0.9, 5);
    pen.line(pointsAround([x, y], '-0.62,-0.1 -0.5,-0.42 -0.2,-0.5 0,-0.34', radius), 0.6, 0.55);
    pen.line(pointsAround([x, y], '0.1,-0.12 0.34,-0.3 0.6,-0.14 0.62,0.1', radius), 0.55, 0.5);
  }
}
