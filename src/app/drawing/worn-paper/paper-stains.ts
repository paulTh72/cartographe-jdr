/**
 * paper-stains
 * Taches d'un papier qui a vécu : auréoles d'eau ou de thé (quatre formes dessinées une fois pour toutes),
 * et piqûres de rouille en petits amas. Chaque tache a un fond pâle, un bord plus foncé et des lignes de
 * séchage à l'intérieur, comme une goutte qui a séché en plusieurs fois.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { paperRgba, type PaperColor } from './worn-paper-tones.js';

/** Une forme de tache : son contour (ondes autour d'un cercle) et ses lignes de séchage. */
interface StainShape {
  /** Ondes du contour : [nombre d'ondes sur le tour, ampleur relative au rayon, décalage en radians]. */
  waves: [number, number, number][];
  /** Allongement de la tache (1 : ronde). */
  stretch: number;
  /** Rayons relatifs des lignes de séchage à l'intérieur. */
  tideLines: number[];
  /** Vraie pour l'auréole d'une tasse : un anneau presque vide au milieu. */
  ring: boolean;
  /** Gouttelettes autour : [angle en radians, distance relative, rayon relatif]. */
  droplets: [number, number, number][];
}

/** Les quatre formes de tache validées sur la planche. */
const STAIN_SHAPES: StainShape[] = [
  {
    waves: [
      [3, 0.12, 0.4],
      [5, 0.07, 2.1],
      [9, 0.035, 4.0],
      [14, 0.015, 1.3],
    ],
    stretch: 1.15,
    tideLines: [0.78, 0.55],
    ring: false,
    droplets: [],
  },
  {
    waves: [
      [2, 0.02, 0.9],
      [7, 0.012, 2.6],
      [13, 0.008, 0.2],
    ],
    stretch: 1.02,
    tideLines: [0.93],
    ring: true,
    droplets: [[0.6, 1.25, 0.05]],
  },
  {
    waves: [
      [2, 0.16, 1.7],
      [4, 0.08, 0.3],
      [7, 0.04, 3.3],
      [11, 0.02, 5.0],
    ],
    stretch: 1.7,
    tideLines: [0.7],
    ring: false,
    droplets: [
      [0.1, 1.5, 0.08],
      [0.35, 1.8, 0.05],
    ],
  },
  {
    waves: [
      [4, 0.15, 2.4],
      [6, 0.09, 0.8],
      [11, 0.05, 3.7],
      [17, 0.025, 1.1],
    ],
    stretch: 1,
    tideLines: [0.6],
    ring: false,
    droplets: [
      [1.2, 1.4, 0.12],
      [2.6, 1.55, 0.07],
      [4.3, 1.35, 0.09],
      [5.4, 1.7, 0.05],
    ],
  },
];

/** Points du contour d'une tache. */
const STAIN_OUTLINE_POINTS = 72;
/** Opacité du fond, du bord et des lignes de séchage d'une tache. */
const STAIN_FILL_ALPHA = 0.11;
const STAIN_RIM_ALPHA = 0.26;
const STAIN_TIDE_ALPHA = 0.12;
/** Épaisseur du bord foncé, relative au rayon. */
const STAIN_RIM_WIDTH = 0.03;
/** Piqûres dans un amas : le moins et l'écart jusqu'au plus. */
const FOXING_MIN_SPOTS = 7;
const FOXING_SPOT_RANGE = 14;
/** Rayon d'un amas de piqûres, en unités de carte. */
const FOXING_CLUSTER_RADIUS = 34;

/** Rayon relatif du contour de `shape` dans la direction `angle`. */
function stainRadiusAt(shape: StainShape, angle: number): number {
  let radius = 1;
  for (const [count, amplitude, phase] of shape.waves) radius += amplitude * Math.sin(count * angle + phase);
  return radius;
}

/** Trace le contour de `shape` mis à l'échelle `scale` (centre à l'origine). */
function traceStainOutline(context: CanvasRenderingContext2D, shape: StainShape, scale: number) {
  context.beginPath();
  for (let i = 0; i <= STAIN_OUTLINE_POINTS; i++) {
    const angle = (i / STAIN_OUTLINE_POINTS) * Math.PI * 2,
      radius = stainRadiusAt(shape, angle) * scale;
    const x = Math.cos(angle) * radius * shape.stretch,
      y = Math.sin(angle) * radius;
    if (i) context.lineTo(x, y);
    else context.moveTo(x, y);
  }
  context.closePath();
}

/** Fond de la tache : pâle au milieu, plus chargé vers le bord (sauf l'auréole, vide au milieu). */
function fillStainBody(context: CanvasRenderingContext2D, shape: StainShape, radius: number, color: PaperColor) {
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius * shape.stretch);
  gradient.addColorStop(0, paperRgba(color, shape.ring ? 0 : STAIN_FILL_ALPHA * 0.5));
  gradient.addColorStop(shape.ring ? 0.8 : 0.6, paperRgba(color, shape.ring ? 0.02 : STAIN_FILL_ALPHA));
  gradient.addColorStop(1, paperRgba(color, STAIN_FILL_ALPHA * 1.4));
  context.fillStyle = gradient;
  traceStainOutline(context, shape, radius);
  context.fill();
}

/** Bord foncé et lignes de séchage, plus des gouttelettes autour. */
function drawStainEdges(context: CanvasRenderingContext2D, shape: StainShape, radius: number, color: PaperColor) {
  context.strokeStyle = paperRgba(color, STAIN_RIM_ALPHA);
  context.lineWidth = radius * STAIN_RIM_WIDTH * (shape.ring ? 1.8 : 1);
  traceStainOutline(context, shape, radius);
  context.stroke();
  context.lineWidth = radius * STAIN_RIM_WIDTH * 0.5;
  context.strokeStyle = paperRgba(color, STAIN_TIDE_ALPHA);
  for (const tide of shape.tideLines) {
    traceStainOutline(context, shape, radius * tide);
    context.stroke();
  }
  for (const [angle, distance, size] of shape.droplets) {
    context.fillStyle = paperRgba(color, STAIN_FILL_ALPHA * 1.6);
    context.beginPath();
    context.ellipse(
      Math.cos(angle) * radius * distance * shape.stretch,
      Math.sin(angle) * radius * distance,
      radius * size * 1.2,
      radius * size,
      angle,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
}

/** Dessine la tache de forme `variant` en (`x`, `y`), de rayon `radius`, tournée de `rotation`, en miroir si `mirrored`. */
export function drawStain(
  context: CanvasRenderingContext2D,
  variant: number,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  mirrored: boolean,
  color: PaperColor,
) {
  const shape = STAIN_SHAPES[variant % STAIN_SHAPES.length];
  context.save();
  context.globalCompositeOperation = 'multiply';
  context.translate(x, y);
  context.rotate(rotation);
  if (mirrored) context.scale(-1, 1);
  fillStainBody(context, shape, radius, color);
  drawStainEdges(context, shape, radius, color);
  context.restore();
}

/** Nombre de formes de tache. */
export const STAIN_VARIANT_COUNT = STAIN_SHAPES.length;

/** Dessine un amas de piqûres de rouille autour de (`x`, `y`), agrandi de `scale`. */
export function drawFoxingCluster(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: PaperColor,
  seed: number,
) {
  const spotCount = FOXING_MIN_SPOTS + Math.floor(randomAt(seed, 1, 71) * FOXING_SPOT_RANGE);
  context.save();
  context.globalCompositeOperation = 'multiply';
  for (let i = 0; i < spotCount; i++) {
    // les piqûres se serrent vers le milieu de l'amas
    const distance = Math.pow(randomAt(seed, i * 4 + 2, 71), 1.8) * FOXING_CLUSTER_RADIUS * scale,
      angle = randomAt(seed, i * 4 + 3, 71) * Math.PI * 2,
      spotRadius = (0.6 + randomAt(seed, i * 4 + 4, 71) * 2.6) * scale,
      spotX = x + Math.cos(angle) * distance,
      spotY = y + Math.sin(angle) * distance;
    const gradient = context.createRadialGradient(spotX, spotY, 0, spotX, spotY, spotRadius);
    gradient.addColorStop(0, paperRgba(color, 0.42));
    gradient.addColorStop(0.55, paperRgba(color, 0.22));
    gradient.addColorStop(1, paperRgba(color, 0));
    context.fillStyle = gradient;
    context.fillRect(spotX - spotRadius, spotY - spotRadius, spotRadius * 2, spotRadius * 2);
  }
  context.restore();
}
