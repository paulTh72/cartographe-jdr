/**
 * reef-water
 * L'eau autour des récifs : haut-fond clair au bord fondu, écume au pied des rochers, rides au large, voile d'eau et
 * reflets par-dessus ce qui est sous la surface.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, type PointList, readPoints } from '../ships/ship-surfaces.js';
import { shrunk } from './reef-shapes.js';
import type { ReefTones } from './reef-tones.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Couches du haut-fond, de la plus large à la plus étroite : taille, opacité et flou du bord. */
const SHOAL_LAYERS = [
  { scale: 1.06, alpha: 0.38, blur: 2.6 },
  { scale: 0.86, alpha: 0.42, blur: 1.8 },
  { scale: 0.6, alpha: 0.3, blur: 1.6 },
];
/** Longueur d'un feston d'écume, et festons au moins le long d'un rocher. */
const FOAM_LOBE_LENGTH = 4.6;
const MINIMUM_FOAM_LOBES = 4;
/** L'écume remonte un peu sur la roche. */
const FOAM_CLIMB = 1.4;
/** Finesse des traits vus à travers l'eau. */
const SUBMERGED_INK_SCALE = 0.68;
/** Un reflet plus large que cela est doublé d'un second, plus fin. */
const DOUBLE_GLINT_WIDTH = 4.6;

/** Remplit une forme au bord fondu ; `blur` est en unités de dessin. */
export function fillSoft(pen: SettlementPen, shape: Point[], color: string, blur: number, alpha: number) {
  const { context } = pen;
  context.save();
  context.filter = `blur(${blur * Math.abs(context.getTransform().a)}px)`;
  context.globalAlpha = alpha;
  pen.fill(shape, color);
  context.restore();
}

/** Haut-fond : l'eau s'éclaircit vers le récif. */
export function drawShoal(pen: SettlementPen, tones: ReefTones, shape: Point[], strength = 1) {
  const average = (axis: 0 | 1) => shape.reduce((sum, point) => sum + point[axis], 0) / shape.length,
    center: Point = [average(0), average(1)];
  for (const { scale, alpha, blur } of SHOAL_LAYERS)
    fillSoft(pen, shrunk(shape, center, scale), tones.shoal, blur, alpha * strength * tones.shoalStrength);
}

/** Écume au pied d'un rocher : bande claire festonnée, au bord d'encre interrompu. `line` va de gauche à droite. */
export function drawFoam(pen: SettlementPen, line: PointList, width = 3, inkAlpha = 0.75) {
  const foot = smoothCurve(readPoints(line), 10),
    last = foot.length - 1,
    edge = foamEdge(pen, foot, width),
    climb = foot.map(
      ([x, y], i): Point => [x, y - FOAM_CLIMB * Math.sqrt(Math.max(0, Math.sin((Math.PI * i) / last)))],
    );
  pen.fill([...climb, ...[...edge].reverse()], pen.style.foam);
  for (let i = 0; i < last - 3; ) {
    const length = Math.round(pen.random(5, 12));
    if (pen.random() < 0.8) pen.line(edge.slice(i, Math.min(last, i + length) + 1), 0.62, inkAlpha, 1);
    i += length + Math.round(pen.random(0, 2));
  }
  for (let i = 0; i < width; i++) {
    const start = Math.floor(pen.random(0.1, 0.85) * last),
      swirl = foot.slice(start, start + 5).map(([x, y]): Point => [x, y + width * 0.3]);
    pen.line(swirl, 0.35, inkAlpha * 0.55, 1);
  }
}

/** Bord festonné de l'écume, du côté de l'eau : plus large au milieu, nul aux deux bouts. */
function foamEdge(pen: SettlementPen, foot: Point[], width: number): Point[] {
  const last = foot.length - 1,
    phase = pen.random(0, 3),
    reach = Math.hypot(foot[last][0] - foot[0][0], foot[last][1] - foot[0][1]),
    lobes = Math.max(MINIMUM_FOAM_LOBES, Math.round(reach / FOAM_LOBE_LENGTH));
  return foot.map(([x, y], i): Point => {
    const share = i / last,
      after = foot[Math.min(last, i + 1)],
      before = foot[Math.max(0, i - 1)],
      length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1,
      taper = Math.max(0, Math.sin(Math.PI * share)) ** 0.42,
      lobe = 0.55 + 0.5 * Math.abs(Math.sin(share * lobes * Math.PI + phase)) + 0.18 * Math.sin(share * 17 + phase),
      depth = width * taper * lobe;
    return [x - ((after[1] - before[1]) / length) * depth, y + ((after[0] - before[0]) / length) * depth];
  });
}

/** Rides claires et sombres au large ; chaque ride est écrite [x, y, demi-largeur]. */
export function drawRipples(pen: SettlementPen, ripples: number[][]) {
  for (const [x, y, half] of ripples) {
    const at = (offsets: number[][]) => offsets.map(([share, dy]): Point => [x + share * half, y + dy]);
    pen.taperedLine(
      at([
        [-1, 0.2],
        [-0.4, -0.7],
        [0.3, 0.1],
        [1, -0.5],
      ]),
      0.75,
      pen.style.foam,
      0.1,
    );
    pen.line(
      at([
        [-0.8, 1.1],
        [-0.2, 0.35],
        [0.45, 1.1],
        [0.9, 0.6],
      ]),
      0.42,
      0.5,
    );
  }
}

/** Reflets de la surface, par-dessus ce qui est sous l'eau ; chacun est écrit [x, y, demi-largeur]. */
export function drawGlints(pen: SettlementPen, glints: number[][]) {
  const { context } = pen;
  context.save();
  context.globalAlpha = 0.7;
  for (const [x, y, half] of glints) {
    const at = (offsets: number[][]) => offsets.map(([share, dy]): Point => [x + share * half, y + dy]);
    pen.taperedLine(
      at([
        [-1, 0.2],
        [-0.4, -0.5],
        [0.3, 0.15],
        [1, -0.35],
      ]),
      0.75,
      pen.style.foam,
      0.05,
    );
    if (half > DOUBLE_GLINT_WIDTH)
      pen.taperedLine(
        at([
          [-0.1, 1.7],
          [0.35, 1.3],
          [0.95, 1.7],
        ]),
        0.55,
        pen.style.foam,
        0.05,
      );
  }
  context.restore();
}

/**
 * Dessine ce qui est sous la surface : à part, avec des traits plus fins, puis sous un voile d'eau (`veil`, son
 * opacité) qui pâlit l'encre et tire les couleurs vers la mer. Les contours ondulent un peu.
 */
export function drawUnderwater(pen: SettlementPen, tones: ReefTones, veil: number, draw: () => void) {
  const target = pen.context,
    layer = createMemoryCanvas();
  layer.width = target.canvas.width;
  layer.height = target.canvas.height;
  const context = layer.getContext('2d');
  context.setTransform(target.getTransform());
  pen.context = context;
  pen.inkScale = SUBMERGED_INK_SCALE;
  draw();
  pen.inkScale = 1;
  pen.context = target;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = 'source-atop';
  context.globalAlpha = veil;
  context.fillStyle = tones.veil;
  context.fillRect(0, 0, layer.width, layer.height);
  copyWavy(target, layer);
}

/** Recopie une image ligne par ligne, chacune un peu décalée : ce qu'on voit à travers l'eau ondule. */
function copyWavy(target: CanvasRenderingContext2D, layer: HTMLCanvasElement) {
  const { a: resolution, f: originY } = target.getTransform();
  target.save();
  target.setTransform(1, 0, 0, 1, 0, 0);
  for (let row = 0; row < layer.height; row++) {
    const y = (row - originY) / resolution,
      shift = (Math.sin(y * 1.15) * 0.2 + Math.sin(y * 0.47 + 1) * 0.16) * resolution;
    target.drawImage(layer, 0, row, layer.width, 1, shift, row, layer.width, 1);
  }
  target.restore();
}
