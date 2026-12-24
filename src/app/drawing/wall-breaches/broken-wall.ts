/**
 * broken-wall
 * Un bout de muraille cassé, de chaque côté d'une brèche : le mur entier s'arrête en escalier, puis viennent ses
 * assises basses et leur remplage de moellons, et des fissures remontent dans ce qui tient encore.
 */
import { drawRampart } from '../city-walls/rampart.js';
import { polygonShape } from '../plazas/plaza-geometry.js';
import { QuayStrip } from '../quays/quay-strip.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { wallSections } from '../wall-styles/wall-course.js';
import { SHADOW_LENGTH, WALL_WIDTH } from '../wall-styles/wall-design.js';
import { WALL_DESIGNS } from '../wall-styles/wall-designs.js';
import type { BreachScene } from './breach-scene.js';
import { drawFallenStone } from './fallen-stones.js';

/** Demi-longueur d'une brèche le long du mur : la muraille de la carte s'arrête là, et le dessin prend la suite. */
export const BREACH_HALF_LENGTH = 30;
/** De combien le mur est bombé vers la campagne : invisible. */
const WALL_BULGE = 0.05;

/** Un bout cassé : où s'arrête chaque rang de pierres, en distance au milieu de la brèche, de la ville à la campagne. */
export interface BrokenEnd {
  /** Côté de la brèche : -1 ou 1. */
  side: number;
  /** Rangs du mur encore debout. */
  standing: number[];
  /** Rangs des assises basses, qui dépassent du mur debout. */
  footing: number[];
}

/** Demi-largeur du mur, contour compris, et loin au-delà pour découper sans rogner l'ombre ni les créneaux. */
const WALL_HALF_DEPTH = 6.8;
const FAR_BEYOND_WALL = 30;
/** Demi-largeur du remplage. */
const CORE_HALF_DEPTH = 6.4;
/** Écart entre deux moellons du remplage. */
const CORE_STONE_SPACING = 2.5;
/** Le même écart entre deux bouts de bois, plus longs. */
const CORE_WOOD_SPACING = 3.3;
/** Ombre que le mur debout jette sur ses assises basses. */
const STANDING_WALL_SHADOW = 'rgba(25,18,10,.28)';
/** Fissures : départ en travers du mur, sens, longueur. */
const CRACKS = [
  [-2.4, 1, 13],
  [2.2, -1, 8],
];
const CRACK_STEPS = [0, 0.22, 0.4, 0.62, 0.8, 1];

/** Dessine toute la muraille qui traverse la brèche, d'un bord à l'autre : c'est au découpage de n'en garder qu'un bout. */
export function drawWholeWall(scene: BreachScene, pass?: number) {
  const { pen, setting } = scene,
    // les outils de muraille cherchent la campagne du côté bombé : le milieu avance d'un rien vers elle
    points = scene.points([
      [-BREACH_HALF_LENGTH, 0],
      [0, WALL_BULGE],
      [BREACH_HALF_LENGTH, 0],
    ]);
  if (!setting.wallStyle) {
    drawRampart(pen.context, points, 1, pass);
    return;
  }
  const strip = new QuayStrip(pen, wallSections(points)[0], WALL_WIDTH, false, '');
  if (pass !== 1) pen.castShadow(polygonShape(strip.outlineOf([0, 0, strip.length, WALL_WIDTH])), SHADOW_LENGTH);
  if (pass !== 0) WALL_DESIGNS[setting.wallStyle].drawWall({ strip, pieceScale: 1, isGateway: () => false });
}

/** Tout ce qui est au-delà de ce bord en escalier, du côté `side`. */
function beyondEdge(scene: BreachScene, side: number, edge: number[]) {
  const depth = (2 * WALL_HALF_DEPTH) / edge.length,
    points: Point[] = [];
  edge.forEach((along, row) => {
    const top = row ? -WALL_HALF_DEPTH + row * depth : -FAR_BEYOND_WALL,
      bottom = row === edge.length - 1 ? FAR_BEYOND_WALL : -WALL_HALF_DEPTH + (row + 1) * depth;
    points.push([side * along, top], [side * (along + (row % 2 ? 0.5 : -0.4)), bottom]);
  });
  return scene.shape([
    [side * BREACH_HALF_LENGTH, -FAR_BEYOND_WALL],
    ...points,
    [side * BREACH_HALF_LENGTH, FAR_BEYOND_WALL],
  ]);
}

/** Trait de plume le long d'un bord en escalier. */
function outlineEdge(scene: BreachScene, side: number, edge: number[], width: number) {
  const depth = (2 * WALL_HALF_DEPTH) / edge.length;
  edge.forEach((along, row) => {
    const top = -WALL_HALF_DEPTH + row * depth;
    scene.line([side * along, top + 0.2], [side * along, top + depth], width, undefined, 0.03);
    if (row) scene.line([side * edge[row - 1], top], [side * along, top], width * 0.85, undefined, 0.02);
  });
}

/** Bande du mur, de l'origine au bord de la brèche, entre deux distances à son milieu. */
const wallBand = (scene: BreachScene, side: number, from: number, to: number) =>
  scene.shape([
    [0, from],
    [side * BREACH_HALF_LENGTH, from],
    [side * BREACH_HALF_LENGTH, to],
    [0, to],
  ]);

/** Remplage du mur : des moellons serrés, sur un fond sombre. */
function drawCore(scene: BreachScene, { side, standing, footing }: BrokenEnd) {
  const { palette, pen } = scene,
    spacing = scene.isWooden ? CORE_WOOD_SPACING : CORE_STONE_SPACING;
  pen.fillShape(wallBand(scene, side, -CORE_HALF_DEPTH, CORE_HALF_DEPTH), palette.stoneDark);
  for (let along = Math.min(...footing) - 1; along < Math.max(...standing) + 3; along += spacing)
    for (let across = -5; across <= 5; across += spacing)
      drawFallenStone(
        scene,
        scene.at(side * (along + pen.jitter(1)), across + pen.jitter(0.9)),
        1.25 + pen.random() * 0.5,
        pen.random() < 0.6 ? palette.stone : palette.merlon,
      );
}

/** Deux fissures qui remontent dans le mur debout, chacune avec une branche. */
function drawCracks(scene: BreachScene, { side, standing }: BrokenEnd) {
  const { palette, pen } = scene,
    start = Math.max(...standing) + 0.3;
  for (const [across, direction, length] of CRACKS) {
    const points = CRACK_STEPS.map((share, i) =>
      scene.at(side * (start + share * length), across + direction * share * 2.6 + (i % 2 ? 0.75 : -0.35)),
    );
    points.slice(1).forEach((to, i) => pen.curve([points[i], to], 0.75 - i * 0.11, palette.outline, 0.7));
    const branchStart = start + CRACK_STEPS[2] * length,
      branchAcross = across + direction * CRACK_STEPS[2] * 2.6 - 0.35;
    scene.line([side * branchStart, branchAcross], [side * (branchStart + 1.6), branchAcross - direction * 2], 0.45);
  }
}

/** Dessine un bout de mur cassé. */
export function drawBrokenEnd(scene: BreachScene, end: BrokenEnd) {
  const { pen } = scene,
    { side, standing, footing } = end,
    standingShape = beyondEdge(scene, side, standing);
  pen.inside(standingShape, () => drawWholeWall(scene, 0));
  pen.inside(beyondEdge(scene, side, footing), () => {
    drawCore(scene, end);
    const shadowEdge = standing.map((along) => along - 1);
    pen.inside(beyondEdge(scene, side, shadowEdge), () =>
      pen.fillShape(wallBand(scene, side, -5, CORE_HALF_DEPTH), STANDING_WALL_SHADOW),
    );
  });
  outlineEdge(scene, side, footing, 1);
  pen.inside(standingShape, () => drawWholeWall(scene, 1));
  outlineEdge(scene, side, standing, 1.15);
  drawCracks(scene, end);
}
