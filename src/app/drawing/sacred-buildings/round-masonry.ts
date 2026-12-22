/**
 * round-masonry
 * Les ouvrages ronds : terrasse à marches et dalles rayonnantes, coupole à côtes sur son tambour.
 */
import { TAU } from '../../core/constants.js';
import { type Point, roundPoints, shiftTone } from '../city-houses/house-pen.js';
import { drawCross } from './ornaments.js';
import { outlinesOf } from './sacred-outlines.js';
import type { DomePart, RoundPlatformPart } from './sacred-parts.js';
import type { SacredPen } from './sacred-pen.js';

/** Largeur d'un anneau de dalles, et dalles par unité de rayon. */
const RING_WIDTH = 2.1;
const SLABS_PER_RADIUS = 2.6;
const FEWEST_SLABS = 5;
/** Joints par marche ronde. */
const STEP_JOINTS = 14;
/** Rangs d'écailles d'une coupole, et écailles par unité de rayon. */
const SCALE_ROWS = 7;
const SCALES_PER_RADIUS = 5;
/** Une coupole plus petite que cela a un contour allégé. */
const SMALL_DOME = 4;
const DOME_POINTS = 32;

/** Le point à cette distance et dans cette direction, autour de l'origine. */
const at = (angle: number, distance: number): Point => [Math.cos(angle) * distance, Math.sin(angle) * distance];

/** Une terrasse ronde ou à pans : ses marches, puis son sol. */
export function drawRoundPlatform(pen: SacredPen, part: RoundPlatformPart) {
  const { stone, outlineWidth } = pen.look,
    { x, y, radius, steps } = part,
    floorRadius = radius - steps,
    sideReach = part.sides ? Math.cos(Math.PI / part.sides) : 1;
  for (let i = 0; i <= steps; i++) {
    const [outline] = outlinesOf({ ...part, radius: radius - i });
    pen.fill(outline, shiftTone(stone, -0.08 + (0.26 * i) / steps));
    pen.outline(outline, outlineWidth * (i ? 0.45 : 0.9));
    pen.placed(x, y, 0, () => {
      for (let joint = 0; i < steps && joint < STEP_JOINTS; joint++) {
        const angle = pen.random(0, TAU);
        pen.detail(at(angle, (radius - i) * sideReach), at(angle, (radius - i - 1) * sideReach), 1, 0.55);
      }
    });
  }
  const [floor] = outlinesOf({ ...part, radius: floorRadius });
  pen.inside(floor, () => pen.placed(x, y, 0, () => drawRadialSlabs(pen, floorRadius)));
  pen.shadeAcross(floor, x, y, radius * 2, radius * 2, 0.6);
}

/** Dalles en anneaux, décalées d'un anneau à l'autre. */
function drawRadialSlabs(pen: SacredPen, radius: number) {
  for (let outer = radius, ring = 0; outer > 0.5; outer -= RING_WIDTH, ring++) {
    const count = Math.max(FEWEST_SLABS, Math.round(outer * SLABS_PER_RADIUS)),
      inner = Math.max(0, outer - RING_WIDTH);
    for (let i = 0; i < count; i++) {
      const start = ((i + ring / 2) / count) * TAU,
        end = start + TAU / count;
      pen.fill(
        [at(start, outer), at(end, outer), at(end, inner), at(start, inner)],
        shiftTone(pen.look.stone, pen.random(0, 0.3)),
      );
      pen.detail(at(start, outer), at(start, inner), 1, 0.55);
      pen.detail(at(start, inner), at(end, inner), 1, 0.5);
    }
  }
}

/** Une coupole : tambour, écailles, lumière en rond, côtes et lanternon doré. */
export function drawDome(pen: SacredPen, part: DomePart) {
  const { radius, ribs, hasGoldRibs, crossSize } = part,
    { outlineWidth } = pen.look,
    rim = roundPoints(0, 0, radius, DOME_POINTS);
  pen.placed(part.x, part.y, 0, () => {
    drawDrum(pen, part);
    pen.castShadow(rim, 0.8);
    pen.inside(rim, () => {
      drawDomeScales(pen, part);
      shadeDome(pen, radius);
    });
    for (let i = 0; i < ribs; i++) {
      const angle = ((i + 0.5) / ribs) * TAU;
      pen.stroke(at(angle, radius * 0.18), at(angle, radius), outlineWidth * 0.5, pen.ink(0.85), 0.015, 0.5);
      if (hasGoldRibs)
        pen.stroke(at(angle + 0.05, radius * 0.25), at(angle + 0.03, radius * 0.93), 0.32, pen.accents.gold, 0.01);
    }
    pen.outline(rim, outlineWidth * (radius < SMALL_DOME ? 0.75 : 1));
    drawLantern(pen, Math.max(0.9, radius * 0.2));
    if (crossSize) drawCross(pen, 0, 0, crossSize);
  });
}

/** Le tambour de pierre qui porte la coupole. */
function drawDrum(pen: SacredPen, { radius, drum, ribs }: DomePart) {
  const wall = roundPoints(0, 0, radius + drum, DOME_POINTS);
  pen.fill(wall, shiftTone(pen.look.stone, 0.15));
  pen.outline(wall, pen.look.outlineWidth * 0.85);
  for (let i = 0; i < ribs * 2; i++) {
    const angle = ((i + 0.5) / ribs / 2) * TAU;
    pen.detail(at(angle, radius), at(angle, radius + drum), 1.2, 0.7);
  }
}

/** Quartiers un peu inégaux, puis des écailles dont les rangs se resserrent vers le bord. */
function drawDomeScales(pen: SacredPen, { radius, ribs, color }: DomePart) {
  pen.disc(0, 0, radius * 1.1, color);
  for (let i = 0; i < ribs; i++) {
    const start = (i / ribs) * TAU;
    pen.fill(
      [[0, 0], at(start, radius * 1.1), at(start + TAU / ribs, radius * 1.1)],
      shiftTone(color, pen.random(-0.07, 0.1)),
    );
  }
  for (let row = 1; row < SCALE_ROWS; row++) {
    const distance = radius * Math.sin(((row / SCALE_ROWS) * Math.PI) / 2),
      count = Math.round(distance * SCALES_PER_RADIUS);
    for (let i = 0; i < count; i++) {
      const start = ((i + (row % 2) / 2) / count) * TAU,
        end = start + TAU / count,
        scale = [at(start, distance), at(end, distance), at(end, distance * 0.87), at(start, distance * 0.87)];
      if (pen.chance(0.3)) pen.fill(scale, shiftTone(color, pen.chance(0.5) ? 0.2 : -0.12));
      if (pen.chance(0.62)) pen.detail(scale[0], scale[1], 1, 0.6, 0.1);
    }
  }
}

/** Lumière en haut à gauche, ombre douce de l'autre côté. */
function shadeDome(pen: SacredPen, radius: number) {
  const { context, look } = pen,
    [lightX, lightY] = pen.light,
    gradient = context.createRadialGradient(
      lightX * radius * 0.4,
      lightY * radius * 0.4,
      radius * 0.1,
      lightX * radius * 0.25,
      lightY * radius * 0.25,
      radius * 1.3,
    );
  gradient.addColorStop(0, `rgba(255,248,226,${look.lightAlpha * 1.3})`);
  gradient.addColorStop(0.4, 'rgba(255,248,226,0)');
  gradient.addColorStop(0.55, pen.shade(0));
  gradient.addColorStop(1, pen.shade(look.shadeAlpha * 1.5));
  context.fillStyle = gradient;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
}

/** Le petit lanternon à huit pans du sommet. */
function drawLantern(pen: SacredPen, radius: number) {
  const lantern = roundPoints(0, 0, radius, 8, 0.4);
  pen.castShadow(lantern, 1.4);
  pen.fill(lantern, pen.accents.gold);
  for (let i = 0; i < 4; i++) pen.detail(lantern[i], lantern[i + 4], 1, 0.6);
  pen.outline(lantern, pen.look.outlineWidth * 0.6);
}
