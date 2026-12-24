/**
 * breach-plants
 * Ce qui repousse dans une vieille brèche : touffes d'herbe, buissons vus du dessus et lierre sur les murs.
 */
import { TAU } from '../../core/constants.js';
import { isInkStyle } from '../city-walls/wall-palette.js';
import { fadeColor, foliageTones, shadeColor } from '../plazas/plaza-colors.js';
import { handDrawnRound, polarPoint, polygonShape } from '../plazas/plaza-geometry.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Brins d'une touffe d'herbe. */
const BLADES_PER_TUFT = 11;
/** Angle entre deux bouquets de feuilles (en radians) : proche de l'angle d'or, ils ne s'alignent jamais. */
const CLUMP_TURN = 2.4;
const CLUMPS_PER_RADIUS = 5;
/** Feuilles de lierre entre deux points de la tige, et de combien elles s'en écartent. */
const LEAVES_PER_STEP = 12;
const LEAF_SPREAD = 3.8;

/** Touffe d'herbe, toujours debout quel que soit le sens du mur. */
export function drawGrassTuft(pen: PlazaPen, [x, y]: Point, scale: number) {
  const leaves = foliageTones(pen.tones),
    darkBlade = isInkStyle() ? pen.tones.ink : shadeColor(leaves[2], -0.1);
  for (let blade = 0; blade < BLADES_PER_TUFT; blade++) {
    const fromMiddle = blade - (BLADES_PER_TUFT - 1) / 2,
      angle = -Math.PI / 2 + fromMiddle * 0.2 + pen.jitter(0.15),
      length = (3 + pen.random() * 2.2) * scale,
      rootX = x + fromMiddle * 0.32 * scale,
      reachX = Math.cos(angle) * length,
      reachY = Math.sin(angle) * length,
      strokePoints: Point[] = [
        [rootX, y],
        [rootX + reachX * 0.5, y + reachY * 0.6],
        [rootX + reachX * 1.1, y + reachY * 0.9],
      ];
    pen.curve(strokePoints, 0.62 * scale, blade % 3 ? leaves[blade % 2 ? 2 : 1] : darkBlade);
  }
}

/** Buisson : masse dentelée, bouquets clairs et sombres, petites feuilles et contour. */
export function drawBreachBush(pen: PlazaPen, [x, y]: Point, radius: number) {
  const leaves = foliageTones(pen.tones),
    edgeCount = Math.round(9 + radius * 1.6),
    clumpCount = radius * CLUMPS_PER_RADIUS,
    edge = Array.from({ length: edgeCount }, (_, i) =>
      polarPoint((i / edgeCount) * TAU, radius * (0.84 + pen.random() * 0.26), x, y),
    );
  pen.castShadow(polygonShape(edge), radius * 0.35);
  pen.fillSmooth([...edge, edge[0]], leaves[1]);
  for (let i = 0; i < clumpCount; i++) {
    const [clumpX, clumpY] = polarPoint(i * CLUMP_TURN, radius * 0.86 * Math.sqrt((i + 0.5) / clumpCount), x, y),
      isLit = clumpX - x + clumpY - y < 0;
    pen.fillSmooth(
      handDrawnRound(clumpX, clumpY, radius * 0.2 + 0.35, pen.random, 0.2, 7),
      fadeColor(leaves[isLit ? 0 : 2], 0.55),
    );
    if (i % 2) drawLeafStroke(pen, clumpX, clumpY);
  }
  outlineBush(pen, edge);
}

/** Petit trait courbe d'une feuille. */
function drawLeafStroke(pen: PlazaPen, x: number, y: number) {
  const stroke: Point[] = [
    [x - 0.7, y],
    [x, y - 0.55],
    [x + 0.7, y + 0.1],
  ];
  pen.curve(stroke, 0.3, pen.tones.hatch);
}

/** Contour en feuilles arrondies, plus appuyé en bas à droite. */
function outlineBush(pen: PlazaPen, edge: Point[]) {
  edge.forEach((from, i) => {
    const to = edge[(i + 1) % edge.length],
      angle = ((i + 0.5) / edge.length) * TAU,
      bulge = polarPoint(angle, 0.78, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
    pen.curve([from, bulge, to], 0.55 * (1 + 0.4 * Math.cos(angle - Math.PI / 4)), pen.tones.ink, 0.3);
  });
}

/** Lierre : une tige qui rampe sur le mur, et ses feuilles de part et d'autre. */
export function drawIvy(pen: PlazaPen, stem: Point[]) {
  pen.curve(stem, 0.9, foliageTones(pen.tones)[2]);
  for (let i = 1; i < stem.length; i++) {
    const [from, to] = [stem[i - 1], stem[i]];
    for (let leaf = 0; leaf < LEAVES_PER_STEP; leaf++) {
      const share = leaf / LEAVES_PER_STEP;
      drawIvyLeaf(
        pen,
        from[0] + (to[0] - from[0]) * share + pen.jitter(LEAF_SPREAD),
        from[1] + (to[1] - from[1]) * share + pen.jitter(LEAF_SPREAD),
      );
    }
  }
}

/** Feuille de lierre à trois pointes, avec son ombre sur le mur. */
function drawIvyLeaf(pen: PlazaPen, x: number, y: number) {
  const angle = pen.random() * TAU,
    length = 1.1 + pen.random() * 0.8,
    tip = polarPoint(angle, length, x, y),
    left = polarPoint(angle + 2, length * 0.75, x, y),
    right = polarPoint(angle - 2, length * 0.75, x, y),
    shadow = [tip, left, right].map(([leafX, leafY]): Point => [leafX + 0.35, leafY + 0.4]);
  pen.fillPolygon(shadow, pen.tones.groundShadow);
  pen.fillSmooth([tip, left, right, tip], foliageTones(pen.tones)[Math.floor(pen.random() * 3)]);
  pen.curve([left, tip, right], 0.32, pen.tones.ink, 0.3);
}
