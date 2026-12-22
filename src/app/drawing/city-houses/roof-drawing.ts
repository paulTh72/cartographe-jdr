/**
 * roof-drawing
 * Dessine un toit : chaque pan couvert de sa matière puis ombré, le faîte, le contour et les pignons.
 */
import type { RoofTexture } from './house-looks.js';
import type { LeanToPart, RoofPart } from './house-parts.js';
import { boxPoints, type HousePen, type Point, shiftTone } from './house-pen.js';
import { drawGables, drawRidges } from './roof-ridge.js';
import { roofOutline, type RoofShape, roofShapeOf, type RoofSlope } from './roof-shape.js';
import type { DrawRoofTexture, RoofArea } from './roof-textures/roof-area.js';
import { drawSlates } from './roof-textures/slates.js';
import { drawStoneSlabs } from './roof-textures/stone-slabs.js';
import { drawPalms, drawThatch } from './roof-textures/straw.js';
import { drawPaintedTiles, drawTiles } from './roof-textures/tiles.js';
import { drawPlanks, drawShingles } from './roof-textures/wood.js';

/** Le dessin de chaque matière de toit. */
export const ROOF_TEXTURES: Record<RoofTexture, DrawRoofTexture> = {
  stoneSlabs: drawStoneSlabs,
  tiles: drawTiles,
  paintedTiles: drawPaintedTiles,
  thatch: drawThatch,
  palms: drawPalms,
  shingles: drawShingles,
  planks: drawPlanks,
  slates: drawSlates,
};

/** L'ombre d'un pan varie de cette part le long du faîte : elle se perd par endroits. */
const SHADE_VARIATION = 0.25;
/** Un pan moins à l'ombre que cela est éclairé ; plus que ceci, il est hachuré. */
const LIT_BELOW = 0.45;
const HATCHED_ABOVE = 0.55;
/** Épaisseur du contour d'une lucarne, par rapport à celui d'une maison. */
const DORMER_OUTLINE = 0.6;
/** Auréoles de lavis par pan, et leurs couleurs : sombre, claire. */
const WASH_BLOOMS = 3;
const BLOOM_COLORS = ['90,50,60', '255,246,225'];

/** Dessine un toit à deux ou quatre pans. */
export function drawRoof(pen: HousePen, part: RoofPart) {
  pen.placed(part.x, part.y, part.angle, () => {
    const shape = roofShapeOf(part),
      outline = roofOutline(pen, shape, part.start),
      tone = pen.roofTone(part.tone);
    if (part.isDormer) pen.castShadow(outline, 0.8, 0.8);
    pen.inside(outline, () => {
      pen.fill(boxPoints(0, 0, part.width * 3, part.height * 3), shiftTone(tone, 0));
      for (const slope of shape.slopes) drawSlope(pen, part, slope, tone);
    });
    drawRidges(pen, part, shape, tone);
    drawRoofOutline(pen, part, shape, outline);
    drawGables(pen, part, shape);
  });
}

/** Un pan : sa matière, puis l'ombre et la lumière, dans son repère (u le long du faîte, v vers la gouttière). */
function drawSlope(pen: HousePen, part: RoofPart, { outline, down, top }: RoofSlope, tone: string) {
  const isLongSlope = !down[0],
    halfWidth = part.width / 2,
    halfHeight = part.height / 2,
    valley = part.start === 'valley' ? halfHeight : 0,
    area: RoofArea = {
      startU: isLongSlope ? -halfWidth - valley : -halfHeight,
      endU: isLongSlope ? halfWidth : halfHeight,
      depth: isLongSlope ? halfHeight : halfWidth - Math.abs(top[0]),
      shadow: pen.shadowOf(...down),
      tone,
    };
  pen.inside(outline, () => {
    if (isLongSlope) pen.context.transform(1, 0, 0, down[1], 0, 0);
    else pen.context.transform(0, 1, down[0], 0, top[0], 0);
    if (part.isDormer) coverDormer(pen, area);
    else ROOF_TEXTURES[pen.roofLook.texture](pen, area);
    shadeSlope(pen, area);
    if (area.shadow > HATCHED_ABOVE && pen.roofLook.texture !== 'palms') hatchSlope(pen, area);
    if (pen.look.hasWashBlooms) addWashBlooms(pen, area);
  });
}

/** Une lucarne est trop petite pour des rangs de tuiles : un aplat et quelques traits. */
function coverDormer(pen: HousePen, { startU, endU, depth, shadow, tone }: RoofArea) {
  const surface = boxPoints((startU + endU) / 2, depth / 2, endU - startU, depth);
  pen.fill(surface, shiftTone(tone, 0.2 - 0.32 * shadow));
  for (let u = startU + 0.6; u < endU; u += 1) pen.detail([u, 0.3], [u, depth], 0.8, 0.4);
}

/** Ombre douce du pan, lumière près du faîte s'il est éclairé, et gouttière un peu plus sombre. */
function shadeSlope(pen: HousePen, { startU, endU, depth, shadow }: RoofArea) {
  const { shadeAlpha, lightAlpha } = pen.look;
  const paint = (from: Point, to: Point, stops: [number, string][]) => {
    const gradient = pen.context.createLinearGradient(...from, ...to);
    for (const [position, color] of stops) gradient.addColorStop(position, color);
    pen.context.fillStyle = gradient;
    pen.context.fillRect(startU, -1, endU - startU, depth + 2);
  };
  paint(
    [startU, 0],
    [endU, depth * 0.5],
    [0, 0.3, 0.62, 1].map((position) => [
      position,
      pen.shade(shadeAlpha * shadow * pen.random(1 - SHADE_VARIATION, 1 + SHADE_VARIATION)),
    ]),
  );
  if (shadow < LIT_BELOW)
    paint(
      [0, 0],
      [0, depth],
      [
        [0, `rgba(255,246,220,${lightAlpha * (1 - shadow) * 1.2})`],
        [1, 'rgba(255,246,220,0)'],
      ],
    );
  paint(
    [0, depth * 0.6],
    [0, depth],
    [
      [0, pen.shade(0)],
      [1, pen.shade(shadeAlpha * 0.5)],
    ],
  );
}

/** Hachures irrégulières qui remontent de la gouttière. */
function hatchSlope(pen: HousePen, { startU, endU, depth, shadow }: RoofArea) {
  const { hatchDensity } = pen.look;
  if (!hatchDensity) return;
  for (let u = startU + 0.4; u < endU; u += pen.random(0.6, 1.5)) {
    if (!pen.chance(hatchDensity * shadow)) continue;
    pen.detail([u, depth], [u + pen.random(0.1, 0.5), depth * pen.random(0.4, 0.75)], 1.25, 0.75, 0.06);
  }
}

/** Auréoles d'aquarelle, plus marquées à leur bord. */
function addWashBlooms(pen: HousePen, { startU, endU, depth }: RoofArea) {
  for (let i = 0; i < WASH_BLOOMS; i++) {
    const u = pen.random(startU, endU),
      v = pen.random(0, depth),
      radius = pen.random(2, 4.5),
      color = BLOOM_COLORS[i % 2],
      bloom = pen.context.createRadialGradient(u, v, 0, u, v, radius);
    bloom.addColorStop(0, `rgba(${color},.02)`);
    bloom.addColorStop(0.82, `rgba(${color},.16)`);
    bloom.addColorStop(1, `rgba(${color},0)`);
    pen.context.fillStyle = bloom;
    pen.context.fillRect(u - radius, v - radius, radius * 2, radius * 2);
  }
}

/** Contour du toit ; une aile n'a pas de trait là où elle entre dans le toit voisin. */
function drawRoofOutline(pen: HousePen, part: RoofPart, { halfWidth, halfHeight }: RoofShape, outline: Point[]) {
  const width = pen.look.outlineWidth * (part.isDormer ? DORMER_OUTLINE : 1);
  if (part.start !== 'valley') return pen.outline(outline, width);
  for (const side of [-1, 1])
    pen.edge([-halfWidth, side * halfHeight], [halfWidth, side * halfHeight], [0, side], width);
  pen.edge([halfWidth, -halfHeight], [halfWidth, halfHeight], [1, 0], width);
}

/** Dessine un appentis : un seul pan, qui descend vers le bas. */
export function drawLeanTo(pen: HousePen, { x, y, width, height, tone }: LeanToPart) {
  const outline = boxPoints(x, y, width, height),
    color = pen.roofTone(tone),
    shadow = pen.shadowOf(0, 1),
    { texture } = pen.roofLook,
    // trop court pour la couture du chaume : des bardeaux de la même couleur
    drawTexture = ROOF_TEXTURES[texture === 'thatch' ? 'shingles' : texture];
  pen.inside(outline, () => {
    pen.fill(outline, color);
    pen.placed(x, y - height / 2, 0, () =>
      drawTexture(pen, { startU: -width / 2, endU: width / 2, depth: height, shadow, tone: color }),
    );
    pen.fill(outline, pen.shade(pen.look.shadeAlpha * shadow * 0.8));
  });
  pen.outline(outline, pen.look.outlineWidth * 0.85);
}
