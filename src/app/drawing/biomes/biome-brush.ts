/**
 * biome-brush
 * Outils de dessin partagés par les biomes : une masse de relief en couches (fond, ombre douce, détails, contour
 * effilé), l'ombre fondue, le pli effilé et le buisson.
 */
import { TAU } from '../../core/constants.js';
import { VariantRandom, randomBetween } from '../grass/grass-brush.js';
import { Point, smoothCurve, taperedStroke } from '../sea-waves/wave-brush.js';
import { drawTaperedCurve } from '../tundra/tundra-brush.js';
import { translucent } from './biome-tones.js';

/** Variation de la pression de la plume le long d'un trait (en part de sa largeur), et nombre de variations. */
const PRESSURE_VARIATION = 0.22;
const PRESSURE_WAVES = 2.3;

/** Les tons d'une masse : côté éclairé, fond, côté à l'ombre, encre du contour. */
export interface MassTones {
  light: string;
  mid: string;
  dark: string;
  ink: string;
}

/** La forme d'une masse : sa crête, du pied gauche au pied droit, et la manière de la tracer. */
export interface MassShape {
  crest: Point[];
  /** Points de courbe entre deux points de la crête : 1 pour une roche anguleuse, plus pour un relief doux. */
  smoothness: number;
  /** De combien le pied bombe vers le bas. */
  footBulge: number;
  contourWidth: number;
  /** Couleur du sol où le pied se fond, et hauteur du fondu ; sans elle, le pied reste net. */
  footFade?: { ground: string; height: number };
}

/** Trace le contour fermé d'une masse. */
export function traceMass(c: CanvasRenderingContext2D, shape: MassShape) {
  const curve = shape.smoothness > 1 ? smoothCurve(shape.crest, shape.smoothness) : shape.crest,
    first = curve[0],
    last = curve[curve.length - 1];
  c.beginPath();
  for (const [x, y] of curve) c.lineTo(x, y);
  c.quadraticCurveTo((first[0] + last[0]) / 2, Math.max(first[1], last[1]) + shape.footBulge * 2, first[0], first[1]);
  c.closePath();
}

/** Boîte qui entoure une crête. */
function crestBounds(crest: Point[]) {
  const xs = crest.map((point) => point[0]),
    ys = crest.map((point) => point[1]);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), foot: Math.max(...ys) };
}

/** Peint une masse : dégradé du clair au foncé, détails de `paintInside` (découpés), fondu du pied, contour effilé. */
export function paintMass(c: CanvasRenderingContext2D, shape: MassShape, tones: MassTones, paintInside?: () => void) {
  const { left, right, top, foot } = crestBounds(shape.crest);
  const body = c.createLinearGradient(left + (right - left) * 0.2, top, right - (right - left) * 0.12, foot);
  body.addColorStop(0, tones.light);
  body.addColorStop(0.45, tones.mid);
  body.addColorStop(1, tones.dark);
  c.save();
  traceMass(c, shape);
  c.fillStyle = body;
  c.fill();
  c.clip();
  paintInside?.();
  if (shape.footFade) {
    const { ground, height } = shape.footFade,
      fade = c.createLinearGradient(0, foot - height, 0, foot + shape.footBulge * 0.6);
    fade.addColorStop(0, translucent(ground, 0));
    fade.addColorStop(1, ground);
    c.fillStyle = fade;
    c.fillRect(left - 2, foot - height, right - left + 4, height + shape.footBulge * 2 + 2);
  }
  c.restore();
  inkLine(c, shape.crest, shape.contourWidth, tones.ink, shape.smoothness);
}

/** Trait de plume effilé : fin aux deux bouts, plus appuyé vers la droite (à l'ombre), avec une pression qui varie. */
export function inkLine(c: CanvasRenderingContext2D, points: Point[], width: number, color: string, smoothness = 8) {
  const pressureAt = (t: number) => {
    const taper = Math.sin(Math.PI * t ** 0.75),
      tremor = 1 + PRESSURE_VARIATION * Math.sin(t * PRESSURE_WAVES * TAU + points.length);
    return 0.1 + 0.9 * taper * tremor;
  };
  taperedStroke(c, points, (t) => width * pressureAt(t), color, smoothness);
}

/** Tache fondue (ombre ou lueur), pleine au centre et transparente au bord. */
export function softSpot(
  c: CanvasRenderingContext2D,
  center: Point,
  radiusX: number,
  radiusY: number,
  color: string,
  opacity: number,
) {
  c.save();
  c.translate(center[0], center[1]);
  c.scale(1, radiusY / radiusX);
  const spot = c.createRadialGradient(0, 0, 0, 0, 0, radiusX);
  spot.addColorStop(0, translucent(color, opacity));
  spot.addColorStop(0.55, translucent(color, opacity * 0.55));
  spot.addColorStop(1, translucent(color, 0));
  c.fillStyle = spot;
  c.beginPath();
  c.arc(0, 0, radiusX, 0, TAU);
  c.fill();
  c.restore();
}

/** Pli ou hachure en courbe, à l'opacité voulue. */
export function foldLine(
  c: CanvasRenderingContext2D,
  points: [number, number, number, number, number, number],
  width: number,
  color: string,
  opacity = 1,
) {
  c.globalAlpha = opacity;
  drawTaperedCurve(c, points, width, color);
  c.globalAlpha = 1;
}

/** Feuillage en amas : ses trois tons et l'encre. */
export interface LeafTones extends MassTones {}

/** Amas de feuilles en touches superposées : sombres dessous, claires en haut à gauche, puis quelques traits d'encre. */
export function drawLeafClump(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  center: Point,
  radiusX: number,
  radiusY: number,
  tones: LeafTones,
) {
  const layers: [string, number, number, number][] = [
    // couleur, décalage vers la lumière, étendue, nombre de touches
    [tones.ink, -0.06, 1.02, 13],
    [tones.dark, 0, 0.94, 14],
    [tones.mid, 0.14, 0.78, 13],
    [tones.light, 0.36, 0.5, 8],
  ];
  const dabRadius = Math.min(radiusX, radiusY) * 0.34;
  layers.forEach(([color, towardLight, extent, count], layer) => {
    c.fillStyle = color;
    c.globalAlpha = layer === 0 ? 0.75 : 1;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU + randomBetween(random, -0.2, 0.2),
        distance = extent * (i % 3 === 0 ? 0.45 : 0.82) * randomBetween(random, 0.85, 1.08),
        x = center[0] + (Math.cos(angle) * distance - towardLight * 0.5) * radiusX,
        y = center[1] + (Math.sin(angle) * distance - towardLight * 0.6) * radiusY;
      c.beginPath();
      c.ellipse(x, y, dabRadius * randomBetween(random, 1, 1.5), dabRadius * 0.85, angle * 0.3, 0, TAU);
      c.fill();
    }
  });
  c.globalAlpha = 1;
}

/** Petite touffe de trois à cinq brins, pour semer un peu d'herbe sur un relief. */
export function drawGrassTick(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  foot: Point,
  size: number,
  color: string,
) {
  const blades = 3 + Math.floor(random() * 3);
  for (let i = 0; i < blades; i++) {
    const lean = (i / (blades - 1) - 0.5) * 1.5 + randomBetween(random, -0.15, 0.15),
      height = size * randomBetween(random, 0.7, 1.1);
    drawTaperedCurve(
      c,
      [
        foot[0] + lean * 0.3,
        foot[1],
        foot[0] + lean * 0.4,
        foot[1] - height * 0.6,
        foot[0] + lean * size,
        foot[1] - height,
      ],
      0.2,
      color,
    );
  }
}
