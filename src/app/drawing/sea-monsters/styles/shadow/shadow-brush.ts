/**
 * shadow-brush
 * Outils du style « ombre sous l'eau » : la bête n'est pas montrée, on devine sa forme sombre sous la surface,
 * vue de dessus. Ombres aux bords fondus, rides autour de ce qui crève la surface, sillage, reflets, bosse du dos.
 */
import { Point, fillClosedCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { flickLine, penLine } from '../../engraving-brush.js';
import {
  WidthAt,
  bodyOutline,
  colorChannels,
  fixedSequence,
  mixColors,
  rgbaColor,
  smoothCenterline,
} from '../style-brush.js';

/** Les couleurs de l'ombre et des rides, tirées de celles de la mer. */
export interface ShadowTones {
  middle: string;
  core: string;
  layer: string;
  glint: string;
  ripple: string;
  rippleDark: string;
  waves: WaveTones;
}

/** Couleurs de l'ombre sous l'eau sur cette mer. */
export function shadowTones(tones: WaveTones): ShadowTones {
  const deep = mixColors(tones.deep, tones.ink, 0.35),
    foam = colorChannels(tones.foam);
  return {
    middle: rgbaColor(deep, 0.2),
    core: rgbaColor(deep, 0.28),
    layer: rgbaColor(deep, 0.075),
    glint: rgbaColor(foam, 0.4),
    ripple: rgbaColor(foam, 0.75),
    rippleDark: rgbaColor(colorChannels(tones.deep), 0.55),
    waves: tones,
  };
}

/** Couches empilées d'une ombre : le bord se fond dans l'eau, le cœur est le plus sombre. */
const SHADOW_LAYERS = 7;

/** Ombre allongée aux bords fondus, autour d'une ligne centrale. */
export function drawSoftShape(c: CanvasRenderingContext2D, shadow: ShadowTones, points: Point[], widthAt: WidthAt) {
  const curve = smoothCenterline(points, 8);
  for (let layer = 0; layer < SHADOW_LAYERS; layer++)
    fillClosedCurve(
      c,
      bodyOutline(curve, (t) => widthAt(t) * (1.4 - layer * 0.12)),
      shadow.layer,
    );
}

/** Ombre ronde aux bords fondus. */
export function drawSoftBlob(
  c: CanvasRenderingContext2D,
  shadow: ShadowTones,
  [x, y]: Point,
  radiusX: number,
  radiusY: number,
  angle = 0,
) {
  for (let layer = 0; layer < SHADOW_LAYERS; layer++) {
    const grow = 1.35 - layer * 0.11;
    c.fillStyle = shadow.layer;
    c.beginPath();
    c.ellipse(x, y, radiusX * grow, radiusY * grow, angle, 0, Math.PI * 2);
    c.fill();
  }
}

/** Écrasement vertical des rides : on voit la surface en biais. */
const RIPPLE_FLATTENING = 0.45;

/** Rides en ellipses ouvertes autour d'un point qui crève la surface ; la première est claire. */
export function drawRipples(
  c: CanvasRenderingContext2D,
  shadow: ShadowTones,
  [x, y]: Point,
  radius: number,
  count = 3,
) {
  for (let ring = 0; ring < count; ring++) {
    c.save();
    c.translate(x, y);
    c.scale(1, RIPPLE_FLATTENING);
    c.strokeStyle = ring === 0 ? shadow.ripple : shadow.rippleDark;
    c.lineWidth = (0.55 - ring * 0.12) / 0.7;
    c.beginPath();
    c.arc(0, 0, radius * (1 + ring * 0.55), Math.PI * (0.1 + ring * 0.1), Math.PI * (1.9 - ring * 0.05));
    c.stroke();
    c.restore();
  }
}

/** Sillage en V derrière ce qui avance dans la direction `angle`. */
export function drawWake(
  c: CanvasRenderingContext2D,
  shadow: ShadowTones,
  [x, y]: Point,
  angle: number,
  length: number,
) {
  for (const side of [-1, 1])
    for (let line = 0; line < 3; line++) {
      const direction = angle + Math.PI + side * (0.35 + line * 0.08),
        lineLength = length * (1 - line * 0.25);
      const points: Point[] = [
        [x + Math.cos(direction) * 2, y + Math.sin(direction) * 2],
        [x + Math.cos(direction) * lineLength, y + Math.sin(direction) * lineLength],
      ];
      flickLine(c, points, 0.5 - line * 0.1, line ? shadow.rippleDark : shadow.ripple);
    }
}

/** Nombre de reflets posés sur une ombre. */
const SURFACE_GLINTS = 14;

/** Reflets clairs et brisés de la surface par-dessus l'ombre : ils rappellent qu'elle est sous l'eau. */
export function drawSurfaceGlints(
  c: CanvasRenderingContext2D,
  shadow: ShadowTones,
  [left, top]: Point,
  [right, bottom]: Point,
  seed: number,
) {
  const random = fixedSequence(seed);
  for (let glint = 0; glint < SURFACE_GLINTS; glint++) {
    const x = left + random() * (right - left),
      y = top + random() * (bottom - top),
      length = 2 + random() * 3;
    flickLine(
      c,
      [
        [x, y],
        [x + length * 0.5, y - 0.4],
        [x + length, y + 0.1],
      ],
      0.3,
      shadow.glint,
    );
  }
}

/** Une bosse du dos qui crève la surface : plein hachuré, contour à la plume, reflet. */
export function drawHump(c: CanvasRenderingContext2D, shadow: ShadowTones, [x, y]: Point, width: number) {
  const tones = shadow.waves,
    shape: Point[] = [
      [x - width, y + 0.5],
      [x - width * 0.5, y - width * 0.45],
      [x + width * 0.4, y - width * 0.5],
      [x + width, y + 0.5],
    ];
  fillClosedCurve(c, shape, tones.hatch);
  penLine(c, shape, 0.45, tones.ink);
  thinLine(
    c,
    [
      [x - width * 0.5, y - width * 0.2],
      [x + width * 0.3, y - width * 0.3],
    ],
    0.3,
    tones.engravedPaper,
  );
}
