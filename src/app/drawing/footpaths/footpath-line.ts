/**
 * footpath-line
 * La ligne d'une sente : des points réguliers le long de sa courbe, et le tirage qui la dessine toujours pareil.
 */
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { type Point, smoothCurve } from '../sea-waves/wave-brush.js';

/** Écart entre deux points le long de la courbe, en unités de dessin. */
const SAMPLE_STEP = 1.7;
const CURVE_STEPS_PER_SEGMENT = 24;

/** Un point de la sente, et la direction de son côté droit (vecteur unité). */
export interface FootpathSample {
  x: number;
  y: number;
  normalX: number;
  normalY: number;
}

/** Ce qu'il faut pour dessiner une sente : le canevas, son épaisseur, ses points et son tirage. */
export interface FootpathPen {
  c: CanvasRenderingContext2D;
  width: number;
  samples: FootpathSample[];
  random: () => number;
}

/** Des points réguliers le long de la courbe lissée d'une sente. */
export function sampleFootpath(points: number[][]): FootpathSample[] {
  const curve = smoothCurve(points as Point[], CURVE_STEPS_PER_SEGMENT),
    samples: FootpathSample[] = [];
  let distanceToNext = 0;
  for (let i = 1; i < curve.length; i++) {
    const [startX, startY] = curve[i - 1],
      dx = curve[i][0] - startX,
      dy = curve[i][1] - startY,
      length = Math.hypot(dx, dy);
    if (!length) continue;
    for (; distanceToNext <= length; distanceToNext += SAMPLE_STEP) {
      const share = distanceToNext / length;
      samples.push({ x: startX + dx * share, y: startY + dy * share, normalX: -dy / length, normalY: dx / length });
    }
    distanceToNext -= length;
  }
  return samples;
}

/** Le point à cette distance d'un point de la sente, sur le côté (à droite si elle est positive). */
export const pointBeside = ({ x, y, normalX, normalY }: FootpathSample, distance: number): Point => [
  x + normalX * distance,
  y + normalY * distance,
];

/** Tirage au hasard qui ne dépend que du départ de la sente : elle se dessine toujours pareil. */
export const createFootpathRandom = (startX: number, startY: number) =>
  fixedSequence(Math.round(startX * 31 + startY * 17));
