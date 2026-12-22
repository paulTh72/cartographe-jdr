/**
 * paint-surface
 * Peint une surface de navire en couches, dans cet ordre : fond, ombre douce, taches de pigment, touches de peinture
 * ou bord mouillé, planches ou coutures, motif, hachures, puis contour à la plume.
 */
import { boundsOf, type ShipPen } from './ship-pen.js';
import {
  lineOnSurface,
  type Point,
  type PointList,
  readPoints,
  type Surface,
  type SurfaceAxis,
} from './ship-surfaces.js';
import { cssColor, mixColors, type Rgb, shipColor } from './ship-tones.js';

/** Planches d'une coque ou laizes d'une voile. */
interface Seams {
  axis: SurfaceAxis;
  count: number;
  alpha?: number;
  width?: number;
  /** Nombre d'aboutages entre deux planches, avec leurs clous. */
  joints?: number;
}

/** Aspect d'une surface. Les points de `lowerEdge` et `holes` sont écrits en (u, v). */
export interface SurfaceLook {
  seams?: Seams;
  hatchAxis?: SurfaceAxis;
  hatchCount?: number;
  /** Force de l'ombre à droite, et de celle du dessous. */
  shade?: number;
  undersideShade?: number;
  /** Bord du bas déchiré, de droite à gauche. */
  lowerEdge?: PointList;
  holes?: PointList[];
  /** Épaisseur du contour ; les pièces fines (moins de 0,6) n'ont pas de taches. */
  outline?: number;
  /** Motif peint sous les hachures, sans déborder de la surface. */
  paintInside?: () => void;
}

/** En dessous de cette épaisseur de contour, la pièce est trop fine pour porter des taches. */
const THIN_PART_OUTLINE = 0.6;
/** Taches d'ombre et de lumière : l'ombre se perd par endroits, ce n'est jamais une bande régulière. */
const BLOTCH_COUNT = { wash: 11, other: 7 };
const DARK_BLOTCH_SHARE = 0.55;
const SMALLEST_BLOTCH = 3;
const BLOTCH_LIGHT = [255, 250, 232];
/** Touches de l'atlas : une pour `areaPerStroke` unités de surface, entre `fewest` et `most`. */
const BRUSH_STROKES = { fewest: 14, most: 90, areaPerStroke: 9 };
const BRUSH_LIGHT = [255, 246, 214];
const BRUSH_DARK = [46, 18, 46];
/** Pigment qui s'accumule au bord d'un lavis. */
const WASH_EDGE = { pigment: [50, 30, 40], amount: 0.55, alpha: 0.22, widths: [2.2, 1] };
/** Épaisseur de chaque côté du contour (haut, droite, bas, gauche) : plus appuyé à l'ombre. */
const EDGE_WEIGHTS = [0.85, 1.15, 1.25, 0.8];
/** Veines du bois : nombre par planche. */
const GRAINS_PER_PLANK = 3;

/** Peint une surface dans une couleur naturelle. */
export function paintSurface(pen: ShipPen, surface: Surface, hexColor: string, look: SurfaceLook = {}) {
  const { context, style } = pen,
    { outline = 1, seams, hatchAxis } = look,
    base = shipColor(style, hexColor),
    edges = edgesOf(surface, look.lowerEdge),
    border = edges.flat(),
    holes = (look.holes || []).map((hole) => readPoints(hole).map(([u, v]) => surface(u, v)));
  pen.trace([border, ...holes]);
  context.fillStyle = cssColor(base);
  context.fill('evenodd');
  context.save();
  context.clip('evenodd');
  paintShadow(pen, border, look);
  if (outline >= THIN_PART_OUTLINE) paintBlotches(pen, surface, border, look.shade ?? 1);
  if (style.mode === 'paint') paintBrushStrokes(pen, surface, base, seams?.axis || hatchAxis || 'v', areaOf(border));
  if (style.mode === 'wash') paintWetEdge(pen, [border, ...holes], base);
  if (seams) drawSeams(pen, surface, seams);
  look.paintInside?.();
  if (hatchAxis) drawHatches(pen, surface, hatchAxis, Math.round((look.hatchCount ?? 26) * style.hatchDensity));
  context.restore();
  const width = style.outlineWidth * outline;
  edges.forEach((edge, i) => pen.taperedLine(edge, width * EDGE_WEIGHTS[i], style.ink, 0.55, 1));
  for (const hole of holes) pen.taperedLine([...hole, hole[0]], width * 0.7, style.ink, 0.6, 1);
}

/** Les quatre côtés de la surface : haut, droite, bas (déchiré ou non), gauche. */
function edgesOf(surface: Surface, lowerEdge?: PointList): Point[][] {
  return [
    lineOnSurface(surface, 'v', 0, 0, 1, 26),
    lineOnSurface(surface, 'u', 1, 0, 1, 16),
    lowerEdge ? readPoints(lowerEdge).map(([u, v]) => surface(u, v)) : lineOnSurface(surface, 'v', 1, 1, 0, 26),
    lineOnSurface(surface, 'u', 0, 1, 0, 16),
  ];
}

function areaOf(border: Point[]): number {
  const { left, right, top, bottom } = boundsOf(border);
  return (right - left) * (bottom - top);
}

/** Ombre douce vers le bas à droite, et sous le ventre de la coque. */
function paintShadow(pen: ShipPen, border: Point[], { shade = 1, undersideShade = 0 }: SurfaceLook) {
  const { context } = pen,
    { left, right, top, bottom } = boundsOf(border),
    width = right - left,
    height = bottom - top;
  const pour = (gradient: CanvasGradient, start: number, strength: number) => {
    gradient.addColorStop(start, pen.shadeColor(0));
    gradient.addColorStop(1, pen.shadeColor(strength));
    context.fillStyle = gradient;
    context.fillRect(left, top, width, height);
  };
  pour(
    context.createLinearGradient(left + width * 0.15, top, right - width * 0.02, bottom - height * 0.12),
    0.35,
    shade,
  );
  if (undersideShade) pour(context.createLinearGradient(0, top + height * 0.3, 0, bottom), 0, undersideShade);
}

/** Taches fondues, sombres vers le bas à droite et claires vers le haut à gauche. */
function paintBlotches(pen: ShipPen, surface: Surface, border: Point[], shade: number) {
  const { context, style } = pen,
    { left, right, top, bottom } = boundsOf(border),
    smallestSide = Math.min(right - left, bottom - top),
    strength = Math.min(1, shade),
    count = style.mode === 'wash' ? BLOTCH_COUNT.wash : BLOTCH_COUNT.other;
  for (let i = 0; i < count; i++) {
    const isDark = pen.nextFixed() < DARK_BLOTCH_SHARE,
      u = isDark ? 0.45 + 0.55 * pen.nextFixed() : 0.6 * pen.nextFixed(),
      v = isDark ? 0.3 + 0.7 * pen.nextFixed() : 0.75 * pen.nextFixed(),
      [x, y] = surface(u, v),
      radius = Math.max(SMALLEST_BLOTCH, smallestSide * (0.22 + 0.3 * pen.nextFixed())),
      color = isDark ? style.shade : BLOTCH_LIGHT,
      alpha = strength * (isDark ? style.shadeAlpha * 0.5 : style.glowAlpha * 0.8),
      blotch = context.createRadialGradient(x, y, 0, x, y, radius);
    blotch.addColorStop(0, cssColor(color, alpha));
    blotch.addColorStop(0.6, cssColor(color, alpha * 0.55));
    blotch.addColorStop(1, cssColor(color, 0));
    context.fillStyle = blotch;
    context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }
}

/** Atlas peint : touches de pinceau posées dans le sens de la matière. */
function paintBrushStrokes(pen: ShipPen, surface: Surface, base: Rgb, axis: SurfaceAxis, area: number) {
  const { fewest, most, areaPerStroke } = BRUSH_STROKES,
    count = Math.min(most, Math.floor(fewest + area / areaPerStroke));
  for (let i = 0; i < count; i++) {
    const across = pen.nextFixed(),
      from = pen.nextFixed() * 0.85,
      to = Math.min(1, from + 0.1 + pen.nextFixed() * 0.22),
      isLit = pen.nextFixed() > (axis === 'v' ? across : from) * 0.9 + 0.1,
      color = cssColor(mixColors(base, isLit ? BRUSH_LIGHT : BRUSH_DARK, 0.3), 0.3);
    pen.taperedLine(lineOnSurface(surface, axis, across, from, to, 5), 0.7 + pen.nextFixed() * 1.3, color, 0.2, 1);
  }
}

/** Aquarelle : le pigment s'accumule au bord du lavis. */
function paintWetEdge(pen: ShipPen, outlines: Point[][], base: Rgb) {
  pen.trace(outlines);
  pen.context.strokeStyle = cssColor(mixColors(base, WASH_EDGE.pigment, WASH_EDGE.amount), WASH_EDGE.alpha);
  for (const width of WASH_EDGE.widths) {
    pen.context.lineWidth = width;
    pen.context.stroke();
  }
}

/** Joints des planches ou coutures des laizes, interrompus par endroits. */
function drawSeams(pen: ShipPen, surface: Surface, seams: Seams) {
  const { axis, count, alpha = 0.55, width = 0.34, joints = 0 } = seams;
  for (let i = 1; i < count; i++) {
    let from = 0;
    while (from < 1) {
      const to = Math.min(1, from + 0.35 + pen.nextFixed() * 0.5);
      pen.inkLine(lineOnSurface(surface, axis, i / count, from, to, 8), width * (0.8 + pen.nextFixed() * 0.5), alpha);
      from = to + (pen.nextFixed() < 0.4 ? 0.025 : 0);
    }
  }
  for (let i = 0; i < joints; i++) drawPlankJoint(pen, surface, count, i, alpha);
  if (axis === 'v') drawWoodGrain(pen, surface, count, alpha);
}

/** Aboutage de deux planches : un trait court et un clou de chaque côté. */
function drawPlankJoint(pen: ShipPen, surface: Surface, plankCount: number, index: number, alpha: number) {
  const plank = Math.floor((index + 0.5) % plankCount),
    u = ((index * 0.618) % 1) * 0.96 + 0.02;
  pen.inkLine([surface(u, plank / plankCount), surface(u, (plank + 1) / plankCount)], 0.28, alpha);
  for (const offset of [-0.012, 0.012]) pen.dot(surface(u + offset, (plank + 0.5) / plankCount), 0.22, pen.ink(alpha));
}

/** Veines courtes, au milieu des planches. */
function drawWoodGrain(pen: ShipPen, surface: Surface, plankCount: number, alpha: number) {
  for (let i = 0; i < plankCount * GRAINS_PER_PLANK; i++) {
    const v = ((i % plankCount) + 0.3 + 0.4 * pen.nextFixed()) / plankCount,
      from = pen.nextFixed() * 0.9,
      to = from + 0.04 + pen.nextFixed() * 0.07;
    pen.inkLine(lineOnSurface(surface, 'v', v, from, to, 5), 0.2, alpha * 0.55);
  }
}

/** Hachures courtes et inégales, seulement dans la moitié à l'ombre. */
function drawHatches(pen: ShipPen, surface: Surface, axis: SurfaceAxis, count: number) {
  for (let i = 0; i < count; i++) {
    if (pen.nextFixed() < 0.16) continue;
    const depth = i / count;
    let across: number, from: number, to: number, segments: number;
    if (axis === 'u') {
      across = 0.56 + 0.42 * depth;
      from = 0.28 + 0.3 * pen.nextFixed() - 0.15 * depth;
      to = Math.min(0.97, from + 0.2 + 0.45 * pen.nextFixed() * (0.5 + depth));
      segments = 8;
    } else {
      across = 0.5 + 0.48 * depth;
      from = 0.4 + 0.45 * pen.nextFixed() - 0.3 * depth * pen.nextFixed();
      to = Math.min(0.99, from + 0.05 + 0.14 * pen.nextFixed());
      segments = 6;
    }
    pen.inkLine(lineOnSurface(surface, axis, across, from, to, segments), 0.32, pen.style.hatchAlpha);
  }
}
