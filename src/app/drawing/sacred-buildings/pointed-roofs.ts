/**
 * pointed-roofs
 * Les toits à pans qui se rejoignent en un point : absides et flèches. Chaque pan reçoit la matière du toit.
 */
import { boxPoints, type Point, shiftTone } from '../city-houses/house-pen.js';
import { ROOF_TEXTURES } from '../city-houses/roof-drawing.js';
import type { RoofArea } from '../city-houses/roof-textures/roof-area.js';
import { drawCross } from './ornaments.js';
import { apseRim, spireBase } from './sacred-outlines.js';
import type { ApsePart, SpirePart } from './sacred-parts.js';
import type { SacredPen } from './sacred-pen.js';

/** En dessous de cette profondeur, un pan est trop petit pour des tuiles : quelques rangs à la plume. */
const TEXTURED_DEPTH = 3.4;
const SMALL_ROW_STEP = 0.95;
/** Un pan plus à l'ombre que cela est hachuré. */
const HATCHED_ABOVE = 0.6;
/** Une flèche plus petite que cela a un contour allégé. */
const SMALL_SPIRE = 4;
const SMALL_OUTLINE = 0.75;
/** Une chapelle plus petite que cela n'a pas de boule au sommet. */
const SMALL_APSE = 4;
/** Dents des palmes au bord du toit : écart, et débord au hasard. */
const PALM_STEP = 0.8;
const PALM_WOBBLE = 0.4;

/** Un demi-toit pointu adossé à la nef. */
export function drawApse(pen: SacredPen, part: ApsePart) {
  const rim = apseRim(part),
    top: Point = [part.x, part.y],
    roofPen = pen.covering(part.covering),
    { outlineWidth } = pen.look;
  for (let i = 0; i < part.facets; i++) drawFacet(roofPen, top, rim[i], rim[i + 1]);
  for (const corner of rim.slice(1, -1)) pen.stroke(top, corner, outlineWidth * 0.45, pen.ink(0.85), 0.02, 0.6);
  // le côté du mur n'a pas de contour : l'abside entre dans la nef
  for (let i = 0; i < part.facets; i++) {
    const [from, to] = [rim[i], rim[i + 1]];
    pen.edge(from, to, [(from[0] + to[0]) / 2 - part.x, (from[1] + to[1]) / 2 - part.y]);
  }
  if (part.radius > SMALL_APSE) pen.disc(...top, 0.5, shiftTone(part.covering.color, 0.25), 8);
}

/** Un toit pointu entier, surmonté d'une boule ou d'une croix. */
export function drawSpire(pen: SacredPen, part: SpirePart) {
  const base = spireBase(part),
    top: Point = [part.x, part.y],
    roofPen = pen.covering(part.covering),
    isPalm = part.covering.texture === 'palms';
  base.forEach((from, i) => drawFacet(roofPen, top, from, base[(i + 1) % base.length]));
  if (isPalm) drawPalmEdge(pen, base);
  else {
    for (const corner of base) pen.stroke(corner, top, pen.look.outlineWidth * 0.55, pen.ink(0.9), 0.012, 0.55);
    pen.outline(base, pen.look.outlineWidth * (part.radius < SMALL_SPIRE ? SMALL_OUTLINE : 1));
  }
  if (part.crossSize) return drawCross(pen, part.x, part.y, part.crossSize);
  const ballRadius = isPalm ? 0.85 : 0.5;
  pen.disc(...top, ballRadius + 0.33, pen.ink());
  pen.disc(part.x - 0.1, part.y - 0.13, ballRadius, isPalm ? shiftTone(part.covering.color, 0.25) : pen.accents.gold);
}

/** Un pan triangulaire, du sommet au bord : u le long du bord, v du sommet vers le bord. */
function drawFacet(pen: SacredPen, top: Point, from: Point, to: Point) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]),
    along: Point = [(to[0] - from[0]) / length, (to[1] - from[1]) / length],
    outward = (from[0] - top[0]) * along[1] - (from[1] - top[1]) * along[0],
    turn = Math.sign(outward) || 1,
    down: Point = [along[1] * turn, -along[0] * turn],
    startU = (from[0] - top[0]) * along[0] + (from[1] - top[1]) * along[1],
    area: RoofArea = {
      startU,
      endU: startU + length,
      depth: Math.abs(outward),
      shadow: pen.shadowOf(...down),
      tone: pen.roofTone(0),
    };
  pen.inside([top, from, to], () => {
    pen.fill([top, from, to], area.tone);
    pen.context.transform(...along, ...down, ...top);
    if (area.depth > TEXTURED_DEPTH) ROOF_TEXTURES[pen.roofLook.texture](pen, area);
    else
      for (let row = area.depth * 0.35; row < area.depth; row += SMALL_ROW_STEP)
        pen.detail([area.startU, row], [area.endU, row], 1, 0.6);
    shadeFacet(pen, area);
  });
}

/** Ombre douce et inégale, un peu de lumière sur les pans éclairés, quelques hachures dans les pans sombres. */
function shadeFacet(pen: SacredPen, { startU, endU, depth, shadow }: RoofArea) {
  const { shadeAlpha, lightAlpha, hatchDensity } = pen.look,
    surface = boxPoints((startU + endU) / 2, depth / 2, endU - startU + 2, depth + 2),
    gradient = pen.context.createLinearGradient(startU, 0, endU, depth * 0.6);
  for (const position of [0, 0.4, 1])
    gradient.addColorStop(position, pen.shade(shadeAlpha * 1.15 * shadow * pen.random(0.8, 1.2)));
  pen.context.fillStyle = gradient;
  pen.context.fillRect(startU - 1, -1, endU - startU + 2, depth + 2);
  if (shadow < 0.5) pen.fill(surface, `rgba(255,246,220,${lightAlpha * (1 - shadow) * 0.9})`);
  if (!hatchDensity || shadow < HATCHED_ABOVE || pen.roofLook.texture === 'palms') return;
  for (let u = startU; u < endU; u += pen.random(0.7, 1.5))
    if (pen.chance(hatchDensity * shadow))
      pen.detail([u, depth], [u + 0.2, depth * pen.random(0.6, 0.8)], 1.2, 0.7, 0.05);
}

/** Bord dentelé d'un toit de palmes. */
function drawPalmEdge(pen: SacredPen, base: Point[]) {
  const teeth = base.flatMap((from, i) => {
    const to = base[(i + 1) % base.length],
      count = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / PALM_STEP));
    return Array.from(
      { length: count },
      (_, k): Point => [
        from[0] + ((to[0] - from[0]) * k) / count + pen.random(-PALM_WOBBLE, PALM_WOBBLE),
        from[1] + ((to[1] - from[1]) * k) / count + pen.random(-PALM_WOBBLE, PALM_WOBBLE),
      ],
    );
  });
  teeth.forEach((from, i) =>
    pen.stroke(from, teeth[(i + 1) % teeth.length], pen.look.outlineWidth, pen.ink(), 0.02, 0.9),
  );
}
