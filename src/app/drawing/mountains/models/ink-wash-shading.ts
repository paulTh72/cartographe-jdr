/**
 * ink-wash-shading
 * Le corps d'un pic à l'encre de Chine : grands coups de lavis à l'ombre, voiles légers au soleil, traînées des poils
 * du pinceau, touches courtes, et neige laissée en blanc.
 */
import type { TreePen } from '../../forest/trees/tree-pen.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { type InkPeakLines, pointBetween } from './ink-wash-lines.js';
import type { MountainLook } from './mountain-looks.js';
import { pointAlong } from './mountain-relief.js';

/** Grands coups de lavis du versant à l'ombre : plus nombreux, versant plus foncé. */
const WASH_STROKES = 9;
const WASH_INK = '52,52,52';
/** Coups plus chargés contre l'arête, de plus en plus larges. */
const RIDGE_SHADE_STROKES = 5;
const RIDGE_SHADE = 'rgba(20,20,20,.15)';
/** Voiles du versant éclairé. */
const LIT_VEILS = 4;
const LIT_VEIL = 'rgba(60,60,60,.13)';
/** Traînées des poils : une sur trois est claire. */
const BRISTLE_COUNT = 30;
const DARK_BRISTLE = 'rgba(25,25,25,.42)';
const LIGHT_BRISTLE = 'rgba(250,250,247,.7)';
/** Touches courtes et épaisses : une sur trois est du côté éclairé. */
const TOUCH_COUNT = 11;
const LIT_TOUCH = 'rgba(30,30,30,.55)';
const SHADE_TOUCH = 'rgba(16,16,16,.66)';
/** Sur un pic enneigé, la neige descend jusqu'à cette part de la hauteur, en coulées inégales. */
const SNOW_LINE = 0.46;
const SNOW_FINGER_GAP = 5;
const SNOW_FINGER_LENGTH = 15;
/** Lavis de la roche nue sous la neige, pour que le blanc s'en détache. */
const BARE_ROCK_WASH = 'rgba(70,70,70,.34)';
const SNOW_COVER = 'rgba(255,255,254,.84)';

/** Peint le corps d'un pic ; le contexte est déjà découpé à sa silhouette. */
export function shadeInkPeak(pen: TreePen, look: MountainLook, lines: InkPeakLines, snowy: boolean) {
  washShadedSide(pen, lines);
  veilLitSide(pen, lines);
  drawBristles(pen, lines);
  if (snowy) coverWithSnow(pen, look, lines);
  drawTouches(pen, lines);
}

/** Grands coups qui descendent vers la droite, puis coups chargés contre l'arête. */
function washShadedSide(pen: TreePen, { ridge, rightSide, height }: InkPeakLines) {
  for (let i = 0; i < WASH_STROKES; i++) {
    const place = 0.02 + i * 0.085,
      start = pointAlong(ridge, place),
      end = pointAlong(rightSide, place + 0.25 + pen.random() * 0.2),
      width = height * (0.13 + pen.random() * 0.09),
      wash: Point[] = [
        [start[0] + width * 0.42, start[1] - 2],
        [start[0] + (end[0] - start[0]) * 0.45 + 2, start[1] + (end[1] - start[1]) * 0.6],
        [start[0] + (end[0] - start[0]) * 0.7, end[1] + height * 0.1],
      ];
    pen.ribbon(wash, (t) => width * (0.95 - t * 0.45), `rgba(${WASH_INK},${0.15 + 0.09 * pen.random()})`);
  }
  const visibleRidge = ridge.slice(0, Math.ceil(ridge.length * 0.78));
  for (let i = 0; i < RIDGE_SHADE_STROKES; i++) {
    const width = height * (0.035 + i * 0.022),
      shade = visibleRidge.map(([x, y]): Point => [x + width * 0.5, y + 2]);
    pen.ribbon(shade, (t) => width * (1 - t * 0.8), RIDGE_SHADE);
  }
}

/** Voiles gris près du bord gauche ; le papier reste blanc contre l'arête. */
function veilLitSide(pen: TreePen, { leftSide, height }: InkPeakLines) {
  const width = height * 0.1;
  for (let i = 0; i < LIT_VEILS; i++) {
    const [x, y] = pointAlong(leftSide, 0.2 + i * 0.2);
    const veil: Point[] = [
      [x + 1, y - 3],
      [x + width * 0.4, y + height * 0.13],
      [x + width * 0.1, y + height * 0.3],
    ];
    pen.ribbon(veil, (t) => width * (1 - t * 0.6), LIT_VEIL);
  }
}

/** Traînées fines des poils du pinceau, dans le sens de la pente à l'ombre. */
function drawBristles(pen: TreePen, { ridge, rightSide, height }: InkPeakLines) {
  for (let i = 0; i < BRISTLE_COUNT; i++) {
    const place = pen.random() * 0.85,
      start = pointAlong(ridge, place),
      end = pointAlong(rightSide, place + 0.3),
      [x, y] = pointBetween(start, end, 0.1 + pen.random() * 0.85),
      length = height * (0.1 + pen.random() * 0.18),
      across = (length * (end[0] - start[0])) / (height * 0.9);
    const bristle: Point[] = [
      [x, y],
      [x + across * 0.45, y + length * 0.5],
      [x + across * 0.8, y + length],
    ];
    pen.stroke(bristle, 0.5 + pen.random() * 0.7, i % 3 ? DARK_BRISTLE : LIGHT_BRISTLE, 0.1);
  }
}

/** Touches courtes qui s'écartent de l'arête. */
function drawTouches(pen: TreePen, { ridge, leftSide, rightSide, height }: InkPeakLines) {
  for (let i = 0; i < TOUCH_COUNT; i++) {
    const isLit = i % 3 === 0,
      place = 0.12 + pen.random() * 0.6,
      edge = pointAlong(isLit ? leftSide : rightSide, place + 0.1),
      reach = isLit ? 0.35 + pen.random() * 0.5 : 0.15 + pen.random() * 0.7,
      [x, y] = pointBetween(pointAlong(ridge, place), edge, reach),
      length = height * (0.06 + pen.random() * 0.09),
      across = isLit ? -length : length,
      width = isLit ? 1.5 : 2.8;
    const touch: Point[] = [
      [x, y],
      [x + across * 0.25, y + length * 0.6],
      [x + across * 0.75, y + length],
    ];
    pen.ribbon(touch, (t) => width * (1 - t) ** 0.7 + 0.15, isLit ? LIT_TOUCH : SHADE_TOUCH);
  }
}

/** Roche nue assombrie, puis neige presque blanche au-dessus, qui descend en coulées. */
function coverWithSnow(pen: TreePen, look: MountainLook, { crest, height }: InkPeakLines) {
  const left = crest[0][0],
    right = crest[crest.length - 1][0],
    snowEdge = buildSnowEdge(left, right, height, pen.random),
    aboveSnow: Point[] = [[left, -height - 5], ...snowEdge, [right + SNOW_FINGER_GAP, -height - 5]],
    { context } = pen;
  context.fillStyle = BARE_ROCK_WASH;
  context.fillRect(left, -height, right - left, height);
  pen.traceOutline(aboveSnow);
  context.fillStyle = SNOW_COVER;
  context.fill();
  pen.ribbon(snowEdge, (t) => look.hatchWidth * (0.7 + 0.4 * Math.sin(t * 40)), look.snowEdge);
}

/** Bord inférieur de la neige, de gauche à droite : beaucoup de petites coulées et quelques grandes. */
function buildSnowEdge(left: number, right: number, height: number, random: () => number): Point[] {
  const snowEdge: Point[] = [];
  for (let x = left; x < right + SNOW_FINGER_GAP; x += SNOW_FINGER_GAP) {
    const finger = snowEdge.length % 2 ? random() ** 1.5 * SNOW_FINGER_LENGTH : 0;
    snowEdge.push([x, -height * SNOW_LINE + finger]);
  }
  return snowEdge;
}
