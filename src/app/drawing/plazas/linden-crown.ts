/**
 * linden-crown
 * La couronne d'un tilleul vue du dessus : des bouquets de feuilles dentelés posés les uns sur les autres, du plus à
 * l'ombre (en bas à droite) au plus éclairé.
 */
import { TAU } from '../../core/constants.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { blendColors, fadeColor, foliageTones } from './plaza-colors.js';
import { handDrawnRound, pointBetween, polarPoint, polygonShape } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

/** Dents du contour d'un bouquet, et creux entre deux dents (en part du rayon). */
const LEAF_LOBES = 9;
const LOBE_NOTCH = 0.84;
/** Traits de feuilles dessinés dans un bouquet. */
const INNER_LEAVES = 5;
/** Côté éclairé d'un bouquet : en dessous de cette valeur, une partie du contour est laissée à l'œil. */
const LIT_SIDE = -0.35;
const SKIPPED_LIT_SHARE = 0.6;
/** Bouquet du milieu, puis les deux anneaux : distance au centre et rayon des bouquets, en part de la couronne. */
const CENTER_CLUMP_RADIUS = 0.42;
const INNER_CLUMPS = { distance: 0.42, radius: 0.33 };
const OUTER_CLUMPS = { distance: 0.76, radius: 0.27 };
/** Bouquets de l'anneau intérieur, en part de ceux de l'anneau extérieur. */
const INNER_CLUMP_SHARE = 0.55;
/** Limites de l'éclairage d'un bouquet : négatif à l'ombre, positif à la lumière. */
const DARKEST = -0.45;
const LIGHTEST = 0.6;

/** Un bouquet de feuilles : son milieu et son rayon. */
interface LeafClump {
  x: number;
  y: number;
  radius: number;
}

/**
 * Dessine une couronne de rayon `radius`, avec `outerCount` bouquets au bord. Si `gapEvery` est donné, il manque un
 * bouquet du bord sur `gapEvery` : on voit les branches à travers.
 */
export function drawLindenCrown(pen: PlazaPen, radius: number, outerCount: number, gapEvery = 0) {
  const clumps = placeClumps(pen, radius, outerCount, gapEvery),
    shadowPath = new Path2D();
  for (const { x, y, radius: clumpRadius } of clumps) {
    shadowPath.moveTo(x + clumpRadius, y);
    shadowPath.arc(x, y, clumpRadius, 0, TAU);
  }
  pen.castShadow({ path: shadowPath, x: 0, y: 0, radius }, radius * 0.42);
  // les bouquets à l'ombre et au bord d'abord, pour que ceux du milieu et de la lumière les couvrent
  const depth = ({ x, y }: LeafClump) => x + y - (radius - Math.hypot(x, y)) * 1.17;
  clumps.sort((first, second) => depth(second) - depth(first));
  for (const clump of clumps) {
    const light = Math.max(DARKEST, Math.min(LIGHTEST, -(clump.x + clump.y) / (radius * 1.7) + 0.1));
    drawLeafClump(pen, clump, light);
  }
}

/** Répartit les bouquets : un au milieu, puis deux anneaux irréguliers. */
function placeClumps(pen: PlazaPen, radius: number, outerCount: number, gapEvery: number): LeafClump[] {
  const clumps = [{ x: 0, y: 0, radius: radius * CENTER_CLUMP_RADIUS }];
  [INNER_CLUMPS, OUTER_CLUMPS].forEach((ring, ringIndex) => {
    const count = ringIndex ? outerCount : Math.round(outerCount * INNER_CLUMP_SHARE);
    for (let i = 0; i < count; i++) {
      if (ringIndex && gapEvery && i % gapEvery === 1) continue;
      const angle = ((i + pen.jitter(0.5)) / count) * TAU + ringIndex,
        [x, y] = polarPoint(angle, radius * ring.distance);
      clumps.push({ x, y, radius: radius * ring.radius * (0.88 + pen.random() * 0.28) });
    }
  });
  return clumps;
}

/** Contour dentelé d'un bouquet, fermé : une dent, un creux, une dent… */
function leafyEdge({ x, y, radius }: LeafClump, random: () => number): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < LEAF_LOBES; i++) {
    const angle = (i / LEAF_LOBES) * TAU + (random() - 0.5) * 0.25;
    points.push(
      polarPoint(angle, radius * (0.94 + random() * 0.14), x, y),
      polarPoint(angle + TAU / LEAF_LOBES / 2, radius * LOBE_NOTCH, x, y),
    );
  }
  return [...points, points[0]];
}

/** Un bouquet : ombre dessous, masse, versant clair, contour et petites feuilles. */
function drawLeafClump(pen: PlazaPen, clump: LeafClump, light: number) {
  const { x, y, radius } = clump,
    foliage = foliageTones(pen.tones),
    edge = leafyEdge(clump, pen.random),
    color = light > 0 ? blendColors(foliage[1], foliage[0], light) : blendColors(foliage[1], foliage[2], -light);
  pen.fillSmooth(
    edge.map(([edgeX, edgeY]): Point => [edgeX + radius * 0.16, edgeY + radius * 0.18]),
    fadeColor(foliage[2], 0.5),
  );
  pen.fillSmooth(edge, color);
  pen.shade(polygonShape(edge), foliage[2], 0.5);
  pen.fillSmooth(
    handDrawnRound(x - radius * 0.26, y - radius * 0.28, radius * 0.42, pen.random, 0.12, 9),
    fadeColor(foliage[0], 0.4),
  );
  outlineLeafClump(pen, clump, edge);
  for (let i = 0; i < INNER_LEAVES; i++) {
    const angle = -0.5 + pen.random() * 2.4,
      [leafX, leafY] = polarPoint(angle, radius * (0.25 + pen.random() * 0.4), x, y),
      leaf: Point[] = [
        [leafX - 0.5, leafY + 0.3],
        [leafX, leafY - 0.25],
        [leafX + 0.55, leafY + 0.15],
      ];
    pen.curve(leaf, 0.22, pen.tones.hatch, 0.15);
  }
}

/** Contour d'un bouquet, dent par dent : appuyé à l'ombre, interrompu à la lumière. */
function outlineLeafClump(pen: PlazaPen, { x, y, radius }: LeafClump, edge: Point[]) {
  for (let lobe = 0; lobe < LEAF_LOBES; lobe++) {
    const [tip, notch, nextTip] = edge.slice(lobe * 2, lobe * 2 + 3),
      angle = Math.atan2(notch[1] - y, notch[0] - x),
      shadow = Math.cos(angle - Math.PI / 4);
    if (shadow < LIT_SIDE && pen.random() < SKIPPED_LIT_SHARE) continue;
    const [middleX, middleY] = pointBetween(tip, notch, 0.5),
      bulge = polarPoint(angle, radius * 0.05, middleX, middleY);
    pen.curve([tip, bulge, notch], 0.3 + 0.16 * Math.max(0, shadow), pen.tones.ink, 0.25);
    pen.curve([notch, pointBetween(notch, nextTip, 0.5), nextTip], 0.26, pen.tones.ink, 0.2);
  }
}
