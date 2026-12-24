/**
 * outline-brush
 * Outils communs aux styles « aquarelle », « carte marine » et « encre de Chine » : contours fermés écrits comme une suite de nombres,
 * découpe à ces contours, traits effilés aux deux bouts, éclaboussures et image gardée en mémoire.
 */
import { createMemoryCanvas } from '../../../core/utils/canvas.util.js';
import { Point, smoothCurve, taperedStroke } from '../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../sea-waves/wave-tones.js';

/** Points de la courbe lissée entre deux points d'un contour. */
const STEPS_PER_SEGMENT = 8;

/** Les points écrits à la suite : `[x1, y1, x2, y2…]`. */
export function pointPairs(coordinates: number[]): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < coordinates.length; i += 2) points.push([coordinates[i], coordinates[i + 1]]);
  return points;
}

/** Contour fermé et lissé, sans angle au point de départ, qui passe par les points écrits à la suite. */
export function closedOutline(coordinates: number[]): Point[] {
  const points = pointPairs(coordinates),
    wrapped = [...points.slice(-2), ...points, ...points.slice(0, 3)],
    start = 2 * STEPS_PER_SEGMENT;
  return smoothCurve(wrapped, STEPS_PER_SEGMENT).slice(start, start + points.length * STEPS_PER_SEGMENT + 1);
}

/** Trace (sans le remplir) un contour déjà lissé. */
export function traceOutline(c: CanvasRenderingContext2D, outline: Point[]) {
  c.beginPath();
  for (const [x, y] of outline) c.lineTo(x, y);
  c.closePath();
}

/** Remplit un contour déjà lissé. */
export function fillOutline(c: CanvasRenderingContext2D, outline: Point[], fill: string | CanvasGradient) {
  traceOutline(c, outline);
  c.fillStyle = fill;
  c.fill();
}

/** Dessine `draw` sans sortir du contour. */
export function insideOutline(c: CanvasRenderingContext2D, outline: Point[], draw: () => void) {
  c.save();
  traceOutline(c, outline);
  c.clip();
  draw();
  c.restore();
}

/** Rectangle qui contient un contour. */
export function outlineBounds(outline: Point[]) {
  const columns = outline.map(([x]) => x),
    rows = outline.map(([, y]) => y);
  return { left: Math.min(...columns), top: Math.min(...rows), right: Math.max(...columns), bottom: Math.max(...rows) };
}

/** Trait lissé, plus large au milieu ; `endShare` est la part de largeur gardée aux deux bouts. */
export function swellingLine(
  c: CanvasRenderingContext2D,
  points: Point[],
  width: number,
  color: string,
  endShare = 0.15,
) {
  const widthAt = (t: number) => width * (endShare + (1 - endShare) * Math.sin(Math.PI * t));
  taperedStroke(c, smoothCurve(points, STEPS_PER_SEGMENT), widthAt, color, 1);
}

/** Cadre de l'image d'un monstre, en unités de dessin : le plus grand (la pieuvre et son navire) y tient. */
const FRAME = { left: -64, top: -66, width: 128, height: 90 };
/** Finesses possibles des images gardées, en pixels par unité de dessin : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [4, 8, 14];
/** Au-delà, on oublie la plus ancienne image : essayer beaucoup de couleurs remplirait la mémoire. */
const MAX_IMAGES = 24;

/** Les images déjà dessinées, par dessin et par couleur choisie. */
const drawnImages = new Map<string, { canvas: HTMLCanvasElement; resolution: number }>();

/** L'image du dessin `key`, refaite seulement s'il en faut une plus fine. */
function monsterImage(key: string, neededResolution: number, draw: (c: CanvasRenderingContext2D) => void) {
  const finest = IMAGE_RESOLUTIONS[IMAGE_RESOLUTIONS.length - 1],
    resolution = IMAGE_RESOLUTIONS.find((candidate) => candidate >= neededResolution) || finest,
    known = drawnImages.get(key);
  if (known && known.resolution >= resolution) return known.canvas;
  const canvas = createMemoryCanvas();
  canvas.width = FRAME.width * resolution;
  canvas.height = FRAME.height * resolution;
  const context = canvas.getContext('2d');
  context.scale(resolution, resolution);
  context.translate(-FRAME.left, -FRAME.top);
  draw(context);
  if (drawnImages.size >= MAX_IMAGES && !known) drawnImages.delete(drawnImages.keys().next().value);
  drawnImages.set(key, { canvas, resolution });
  return canvas;
}

/**
 * Le même dessin, fait une seule fois par couleur dans une image, puis recopié sur la carte : ses lavis et ses
 * hachures sont longs à dessiner. `draw` reçoit une image vide, où il peut effacer sans toucher à la carte.
 * `followsSea` : les couleurs du dessin dépendent de la mer sous lui, il faut donc une image par couleur de mer.
 */
export function drawnOnce(
  key: string,
  draw: (c: CanvasRenderingContext2D, tones: WaveTones) => void,
  followsSea = false,
) {
  return (c: CanvasRenderingContext2D, tones: WaveTones) => {
    const { a, b } = c.getTransform(),
      seaKey = followsSea ? tones.ink + tones.light : '',
      colorKey = [key, tones.chosen?.body.join(',') ?? '', seaKey].join('/'),
      image = monsterImage(colorKey, Math.hypot(a, b), (context) => draw(context, tones));
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(image, FRAME.left, FRAME.top, FRAME.width, FRAME.height);
  };
}
