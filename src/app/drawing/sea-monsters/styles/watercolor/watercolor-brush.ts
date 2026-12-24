/**
 * watercolor-brush
 * Outils du style « aquarelle » des monstres marins : lavis en dégradé avec des auréoles et un bord mouillé,
 * trait léger interrompu, nageoires translucides, écume et gouttes. Les couleurs sont franches et ne suivent pas
 * la mer, sauf si la couleur du monstre est choisie.
 */
import { Point, smoothCurve, taperedStroke } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import {
  WidthAt,
  bodyBand,
  bodyOutline,
  fillDisc,
  fillEllipse,
  fixedSequence,
  mixColors,
  offsetPoint,
  rgbaColor,
  smoothCenterline,
} from '../style-brush.js';
import { fillOutline, insideOutline, outlineBounds, pointPairs, swellingLine, traceOutline } from '../outline-brush.js';

/** Une couleur de peinture (rouge, vert, bleu) : au soleil, au milieu, dans l'ombre. */
export interface Pigment {
  light: number[];
  middle: number[];
  dark: number[];
}

/** Trait de plume bleu-gris, son ton léger, et le ventre crème des bêtes. */
export const LINE_COLOR = 'rgba(30,48,58,.9)';
export const SOFT_LINE_COLOR = 'rgba(38,58,70,.8)';
export const FIN_RAY_COLOR = 'rgba(38,58,70,.55)';
export const BELLY_COLOR = 'rgba(250,238,196,.62)';
/** Nageoires ocre rosé, communes à plusieurs bêtes. */
export const FIN_PIGMENT: Pigment = { light: [242, 220, 160], middle: [224, 168, 115], dark: [184, 105, 90] };

const WHITE = [255, 255, 255];
const SHADOW_BLUE = [28, 40, 58];
/** Éclaircissement et assombrissement d'une couleur choisie, pour en tirer un pigment. */
const CHOSEN_LIGHT_SHARE = 0.4;
const CHOSEN_DARK_SHARE = 0.45;

/** Le pigment du corps : `natural`, ou celui tiré de la couleur choisie pour ce monstre. */
export function bodyPigment(tones: WaveTones, natural: Pigment): Pigment {
  const body = tones.chosen?.body;
  if (!body) return natural;
  return {
    light: mixColors(body, WHITE, CHOSEN_LIGHT_SHARE),
    middle: body,
    dark: mixColors(body, SHADOW_BLUE, CHOSEN_DARK_SHARE),
  };
}

/** Réglages d'un lavis : suite de nombres fixe, largeur du trait de plume, nombre d'auréoles. */
export interface WashSettings {
  seed: number;
  lineWidth?: number;
  blooms?: number;
}

/** Couches du bord mouillé : largeur et opacité ; la peinture s'accumule au bord en séchant. */
const WET_EDGE_LAYERS = [
  [2.4, 0.13],
  [1.2, 0.25],
  [0.5, 0.4],
];

/** Une forme peinte : dégradé, auréoles, bord mouillé, puis trait de plume interrompu. */
export function paintWash(c: CanvasRenderingContext2D, outline: Point[], pigment: Pigment, settings: WashSettings) {
  const { seed, lineWidth = 0.45, blooms = 9 } = settings,
    random = fixedSequence(seed),
    { left, top, right, bottom } = outlineBounds(outline);
  insideOutline(c, outline, () => {
    const gradient = c.createLinearGradient(left, top, left + (right - left) * 0.35, bottom);
    gradient.addColorStop(0, rgbaColor(pigment.light, 1));
    gradient.addColorStop(0.5, rgbaColor(pigment.middle, 1));
    gradient.addColorStop(1, rgbaColor(pigment.dark, 1));
    fillOutline(c, outline, gradient);
    for (let bloom = 0; bloom < blooms; bloom++) paintBloom(c, outline, pigment, random);
    c.lineJoin = 'round';
    for (const [width, alpha] of WET_EDGE_LAYERS) {
      c.strokeStyle = rgbaColor(pigment.dark, alpha);
      c.lineWidth = width;
      traceOutline(c, outline);
      c.stroke();
    }
  });
  drawBrokenLine(c, outline, lineWidth, random);
}

/** Une auréole d'eau, claire ou foncée, plus marquée sur son bord. */
function paintBloom(c: CanvasRenderingContext2D, outline: Point[], pigment: Pigment, random: () => number) {
  const { left, top, right, bottom } = outlineBounds(outline),
    x = left + random() * (right - left),
    y = top + random() * (bottom - top),
    radius = Math.max(right - left, bottom - top) * (0.07 + random() * 0.13),
    color = random() < 0.5 ? pigment.dark : WHITE,
    gradient = c.createRadialGradient(x, y, radius * 0.2, x, y, radius);
  gradient.addColorStop(0, rgbaColor(color, 0.2));
  gradient.addColorStop(0.8, rgbaColor(color, 0.26));
  gradient.addColorStop(1, rgbaColor(color, 0));
  c.fillStyle = gradient;
  c.beginPath();
  c.ellipse(x, y, radius * (0.8 + random() * 0.2), radius * (0.8 + random() * 0.2), random() * Math.PI, 0, Math.PI * 2);
  c.fill();
}

/** Part des morceaux du trait de plume qui manquent. */
const MISSING_LINE_SHARE = 0.12;

/** Contour à la plume, léger, qui s'arrête et reprend. */
function drawBrokenLine(c: CanvasRenderingContext2D, outline: Point[], width: number, random: () => number) {
  let start = 0;
  while (start < outline.length - 3) {
    const length = 6 + Math.floor(random() * 22),
      piece = outline.slice(start, start + length);
    if (piece.length > 3 && random() > MISSING_LINE_SHARE)
      taperedStroke(c, piece, (t) => width * (0.25 + 0.75 * Math.sin(Math.PI * t)), SOFT_LINE_COLOR, 1);
    start += length + (random() < 0.4 ? 2 : 0);
  }
}

/** Nageoire translucide en éventail, de sa racine jusqu'à ses pointes. */
export function paintFin(c: CanvasRenderingContext2D, root: Point, tips: Point[], pigment: Pigment, seed: number) {
  const edge: Point[] = [root];
  tips.forEach((tip, index) => {
    edge.push(tip);
    const next = tips[index + 1];
    if (next) edge.push([0, 1].map((axis) => ((tip[axis] + next[axis]) / 2) * 0.86 + root[axis] * 0.14) as Point);
  });
  c.save();
  c.globalAlpha = 0.88;
  paintWash(c, smoothCurve([...edge, root], 5), pigment, { seed, lineWidth: 0.3, blooms: 3 });
  c.restore();
  for (const tip of tips) taperedStroke(c, [root, tip], (t) => 0.4 * (1 - t * 0.7), FIN_RAY_COLOR, 1);
}

/** Un corps allongé : ligne centrale, largeur, et hauteur des épines du dos (aucune si absente). */
export interface PaintedBody {
  points: Point[];
  widthAt: WidthAt;
  seed: number;
  spineHeight?: number;
}

/** Corps allongé peint : épines du dos, lavis, ventre crème rayé, mouchetures. */
export function paintBody(c: CanvasRenderingContext2D, body: PaintedBody, pigment: Pigment) {
  const { widthAt, seed, spineHeight } = body,
    curve = smoothCenterline(body.points),
    outline = bodyOutline(curve, widthAt);
  if (spineHeight) paintBackSpines(c, curve, body, spineHeight);
  paintWash(c, outline, pigment, { seed, blooms: 12 });
  insideOutline(c, outline, () => {
    fillOutline(c, bodyBand(curve, widthAt, 0.35, 1.1), BELLY_COLOR);
    for (let index = 1; index < curve.length - 1; index += 2) {
      const ring = [
        offsetPoint(curve, widthAt, index, 0.38),
        offsetPoint(curve, widthAt, index + 1, 0.7),
        offsetPoint(curve, widthAt, index, 1),
      ];
      swellingLine(c, ring, 0.3, rgbaColor(pigment.dark, 0.5));
    }
    const random = fixedSequence(seed);
    for (let index = 0; index < curve.length; index += 1.6) {
      const spot = offsetPoint(curve, widthAt, Math.floor(index), -0.75 + random() * 0.8);
      fillEllipse(c, spot, 0.7, 0.45, random() * 3, rgbaColor(pigment.dark, 0.3));
    }
  });
}

/** Petites épines couchées vers la queue, le long du dos. */
function paintBackSpines(c: CanvasRenderingContext2D, curve: Point[], body: PaintedBody, height: number) {
  const { widthAt, seed } = body;
  for (let index = 4; index < curve.length - 4; index += 5) {
    const root = offsetPoint(curve, widthAt, index, -0.8),
      tipOffset = -1 - height / widthAt(index / curve.length),
      tip = offsetPoint(curve, widthAt, Math.max(0, index - 2), tipOffset),
      end = offsetPoint(curve, widthAt, index + 4, -0.8);
    paintWash(c, smoothCurve([root, tip, end, root], 5), FIN_PIGMENT, {
      seed: seed + index,
      lineWidth: 0.28,
      blooms: 1,
    });
  }
}

/** Œil peint : iris de couleur, pupille, reflet, paupière. */
export function paintEye(c: CanvasRenderingContext2D, [x, y]: Point, size: number, iris = '#f3d27a') {
  fillEllipse(c, [x, y], 1.5 * size, 1.15 * size, 0, iris);
  fillDisc(c, x + 0.25 * size, y, 0.75 * size, '#22333c');
  fillDisc(c, x + 0.5 * size, y - 0.35 * size, 0.25 * size, '#ffffff');
  const lid = [-2.1, -0.5, 0, -1.7, 2, -0.7].map((offset, i) => (i % 2 ? y : x) + offset * size);
  swellingLine(c, pointPairs(lid), 0.5 * size, LINE_COLOR);
}

/** Efface peu à peu le bas du dessin entre deux hauteurs : la bête disparaît dans l'eau. */
export function fadeIntoWater(c: CanvasRenderingContext2D, from: number, to: number) {
  const gradient = c.createLinearGradient(0, from, 0, to);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, 'rgba(0,0,0,1)');
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = gradient;
  c.fillRect(-90, from, 180, 60);
  c.restore();
}

/** Rides posées sur l'eau, au pied de la bête. */
const WATER_LINES = 7;

/** Eau claire et foncée autour de chaque endroit (milieu, demi-largeur) où le corps sort de l'eau. */
export function paintWater(c: CanvasRenderingContext2D, places: [number, number][], seed: number) {
  const random = fixedSequence(seed);
  for (const [middle, halfWidth] of places)
    for (let line = 0; line < WATER_LINES; line++) {
      const y = 7.5 + line * 0.75 + random(),
        reach = halfWidth * (0.95 - line * 0.07),
        left = middle - reach + random() * 3,
        right = middle + reach - random() * 3,
        color = line % 2 ? 'rgba(255,255,255,.5)' : 'rgba(40,92,122,.38)';
      swellingLine(c, pointPairs([left, y, (left + right) / 2, y + 0.9, right, y]), 0.9 + random() * 0.7, color, 0.05);
    }
}

/** Gouttes blanches éparpillées au-dessus d'un point. */
export function paintDroplets(
  c: CanvasRenderingContext2D,
  [x, y]: Point,
  [halfWidth, height]: Point,
  count: number,
  seed: number,
) {
  const random = fixedSequence(seed);
  for (let drop = 0; drop < count; drop++) {
    const dropX = x + (random() - 0.5) * 2 * halfWidth,
      dropY = y - random() * height;
    fillDisc(c, dropX, dropY, 0.25 + random() * 0.6, 'rgba(255,255,255,.75)');
  }
}

/** Gerbe d'écume qui part de l'eau en `x`, vers la gauche (-1) ou la droite (1). */
export function paintSplash(c: CanvasRenderingContext2D, x: number, direction: 1 | -1, seed: number) {
  const random = fixedSequence(seed);
  for (let jet = 0; jet < 9; jet++) {
    const start = x + direction * random() * 3,
      height = 5 + random() * 11,
      reach = direction * (3 + random() * 10),
      arc = pointPairs([start, 8, start + reach * 0.5, 8 - height, start + reach, 8 - height * 0.45]);
    swellingLine(c, arc, 1.2 + random(), 'rgba(255,255,255,.62)', 0.05);
  }
}
