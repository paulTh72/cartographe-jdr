/**
 * mark-shapes
 * Formes partagées par les marques posées sur le papier qui a vécu : un contour irrégulier autour
 * d'un cercle (flaque, goutte, brûlure), et un trou à travers la feuille (transparent à l'export).
 */
import { randomAt } from '../../../core/utils/math.util.js';
import { paperRgba, type PaperColor } from '../worn-paper-tones.js';

/** Ondes du contour irrégulier : nombre d'ondes sur le tour, de la plus large à la plus serrée. */
const BLOB_WAVE_COUNTS = [2, 3, 5, 8, 13];
/** Chaque onde plus serrée est plus petite : son ampleur est divisée par 1 + son rang × ce nombre. */
const BLOB_WAVE_FALLOFF = 0.7;
/** Points du contour irrégulier. */
const BLOB_OUTLINE_POINTS = 64;
/** Le bord d'un trou est plus ou moins régulier : ampleur de ses ondes, relative au rayon. */
const HOLE_ROUGHNESS = 0.25;
/** Papier assombri autour d'un trou : anneaux superposés et leur opacité. */
const HOLE_SHADE_RINGS = 6;
const HOLE_SHADE_ALPHA = 0.07;
/** Opacité du liseré tout au bord du trou. */
const HOLE_RIM_ALPHA = 0.55;

/** Une forme irrégulière : son rayon, l'ampleur de ses ondes, son allongement et sa rotation. */
export interface BlobShape {
  x: number;
  y: number;
  radius: number;
  roughness: number;
  stretch?: number;
  rotation?: number;
}

/** Trace le contour irrégulier `shape`, ses ondes tirées de `seed` (la même graine donne la même forme). */
export function traceBlob(context: CanvasRenderingContext2D, shape: BlobShape, seed: number) {
  const { x, y, radius, roughness, stretch = 1, rotation = 0 } = shape;
  const waves = BLOB_WAVE_COUNTS.map((count, i) => [
    count,
    (roughness / (1 + i * BLOB_WAVE_FALLOFF)) * (0.5 + randomAt(seed, i, 3)),
    randomAt(seed, i, 4) * Math.PI * 2,
  ]);
  context.beginPath();
  for (let i = 0; i <= BLOB_OUTLINE_POINTS; i++) {
    const angle = (i / BLOB_OUTLINE_POINTS) * Math.PI * 2;
    let distance = 1;
    for (const [count, amplitude, phase] of waves) distance += amplitude * Math.sin(count * angle + phase);
    const across = Math.cos(angle) * radius * distance * stretch,
      down = Math.sin(angle) * radius * distance;
    const pointX = x + across * Math.cos(rotation) - down * Math.sin(rotation),
      pointY = y + across * Math.sin(rotation) + down * Math.cos(rotation);
    if (i) context.lineTo(pointX, pointY);
    else context.moveTo(pointX, pointY);
  }
  context.closePath();
}

/** Remplit le contour irrégulier `shape` de la couleur `fillStyle`. */
export function fillBlob(context: CanvasRenderingContext2D, shape: BlobShape, seed: number, fillStyle: string) {
  context.fillStyle = fillStyle;
  traceBlob(context, shape, seed);
  context.fill();
}

/**
 * Perce la feuille en (`x`, `y`) sur `radius` : papier assombri sur `shadeWidth` autour, liseré
 * de couleur `rimColor`, puis le trou devient transparent.
 */
export function punchHole(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  shadeWidth: number,
  rimColor: PaperColor,
  seed: number,
) {
  context.save();
  context.globalCompositeOperation = 'multiply';
  for (let i = HOLE_SHADE_RINGS; i >= 1; i--)
    fillBlob(
      context,
      { x, y, radius: radius + shadeWidth * i, roughness: HOLE_ROUGHNESS },
      seed,
      paperRgba(rimColor, HOLE_SHADE_ALPHA),
    );
  context.strokeStyle = paperRgba(rimColor, HOLE_RIM_ALPHA);
  context.lineWidth = 1.4;
  traceBlob(context, { x, y, radius: radius + 0.8, roughness: HOLE_ROUGHNESS }, seed);
  context.stroke();
  context.globalCompositeOperation = 'destination-out';
  fillBlob(context, { x, y, radius, roughness: HOLE_ROUGHNESS }, seed, '#000000');
  context.restore();
}
