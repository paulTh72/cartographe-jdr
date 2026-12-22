/**
 * fountain-basins
 * Les bassins d'une fontaine : rond, à pans, en étoile ou en long, la petite vasque du milieu, et les filets d'eau.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import { pointAround } from '../../trade-houses/hand-shapes.js';
import { addPlacedPiece, type FurnitureScene, movedOutline, type Placement } from '../furniture-scene.js';
import { smoothClosed } from '../shape-tools.js';
import { drawStoneRing } from '../stonework.js';
import { drawSplash, drawSpout, drawWater, foamColor } from '../water.js';

/** Festons de la petite vasque, et leur profondeur en part du rayon. */
const BOWL_SCALLOPS = 8;
const SCALLOP_DEPTH = 0.045;
const BOWL_JOINTS = 16;
/** Creux des branches d'un bassin en étoile, en part de leur longueur. */
const STAR_HOLLOW = 0.82;
const STAR_BRANCHES = 8;
/** Éclaboussures au pied d'une cascade. */
const FOAM_SPLASHES = 7;
/** Un pétale du bouton de fleur, pour un bouton de rayon 1. */
const KNOB_PETAL = smoothClosed(
  [
    [0.25, 0],
    [0.6, -0.24],
    [0.95, 0],
    [0.6, 0.24],
  ],
  3,
);

/** Un bassin : son contour rentré de `inset`, la portée de ses rides, et ses côtés par pierre. */
export interface BasinShape {
  outlineAt: (inset: number) => Point[];
  waterReach: number;
  pointsPerBlock: number;
}

/** Chaque côté coupé en `parts` : la margelle y aura autant de pierres. */
const splitSides = (corners: Point[], parts: number[]): Point[] =>
  corners.flatMap(([x, y], i) => {
    const [nextX, nextY] = corners[(i + 1) % corners.length],
      count = parts[i % parts.length];
    return Array.from({ length: count }, (_, part): Point => {
      const share = part / count;
      return [x + (nextX - x) * share, y + (nextY - y) * share];
    });
  });

/** Bassin rond. */
export const roundBasin = (radius: number): BasinShape => ({
  outlineAt: (inset) => roundPoints(0, 0, radius - inset, 40),
  waterReach: radius - 1.4,
  pointsPerBlock: 2,
});
/** Bassin à huit pans. */
export const octagonalBasin = (radius: number): BasinShape => ({
  outlineAt: (inset) => splitSides(roundPoints(0, 0, radius - inset, 8, Math.PI / 8), [3]),
  waterReach: radius - 1.4,
  pointsPerBlock: 1,
});
/** Bassin en étoile à huit branches. */
export const starBasin = (radius: number): BasinShape => ({
  outlineAt: (inset) =>
    Array.from({ length: STAR_BRANCHES * 2 }, (_, i) =>
      pointAround(0, 0, ((i + 0.5) / STAR_BRANCHES / 2) * TAU, (radius - inset * 1.05) * (i % 2 ? STAR_HOLLOW : 1)),
    ),
  waterReach: radius - 1.4,
  pointsPerBlock: 1,
});
/** Bassin en long. */
export const longBasin = (width: number, height: number): BasinShape => ({
  outlineAt: (inset) => splitSides(boxPoints(0, 0, width - 2 * inset, height - 2 * inset), [5, 3]),
  waterReach: height / 2 - 1.4,
  pointsPerBlock: 1,
});

export interface BasinOptions extends Placement {
  rimWidth: number;
  /** Filet gravé dans la margelle. */
  hasGroove?: boolean;
  hasRipples?: boolean;
}

/** Ajoute un bassin de pierre plein d'eau. */
export function addBasin(scene: FurnitureScene, shape: BasinShape, options: BasinOptions) {
  const { pen } = scene,
    { rimWidth, hasGroove, hasRipples = true } = options,
    outer = shape.outlineAt(0),
    inner = shape.outlineAt(rimWidth);
  const draw = () => {
    drawStoneRing(pen, outer, inner, shape.pointsPerBlock);
    if (hasGroove) pen.outline(shape.outlineAt(rimWidth * 0.32), 0.2);
    drawWater(pen, inner, 0, 0, shape.waterReach, { hasRipples });
    pen.outline(inner, pen.look.outlineWidth * 0.6);
  };
  addPlacedPiece(scene, options, { outlines: [outer], rise: 1.3, draw });
}

/** Ajoute la petite vasque festonnée du milieu. */
export function addBowl(scene: FurnitureScene, radius: number) {
  const { pen } = scene,
    { stone, outlineWidth } = pen.look,
    count = BOWL_JOINTS * 4,
    rim = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * TAU;
      return pointAround(0, 0, angle, radius * (1 + SCALLOP_DEPTH * Math.cos(angle * BOWL_SCALLOPS)));
    });
  const draw = () => {
    pen.castShadow(rim, 1.2);
    pen.fill(rim, shiftTone(stone, 0.2));
    for (const [dx, dy] of roundPoints(0, 0, radius, BOWL_JOINTS, TAU / BOWL_JOINTS / 2))
      pen.detail([dx * 0.76, dy * 0.76], [dx, dy], 1.2, 0.75, 0.04);
    pen.shadeAcross(rim, 0, 0, 2 * radius, 2 * radius);
    pen.outline(rim, outlineWidth * 0.7);
    drawWater(pen, roundPoints(0, 0, radius * 0.74, 24), 0, 0, radius * 0.68);
  };
  addPlacedPiece(scene, {}, { outlines: [roundPoints(0, 0, radius, 24)], rise: 2, draw });
}

/** Ajoute le bouton de fleur sculpté d'où sort l'eau. */
export function addKnob(scene: FurnitureScene, radius: number) {
  const { pen } = scene,
    { stone, outlineWidth } = pen.look,
    knob = roundPoints(0, 0, radius, 16),
    petal = KNOB_PETAL.map(([x, y]): Point => [x * radius, y * radius]);
  const draw = () => {
    pen.castShadow(knob, 1);
    pen.fill(knob, shiftTone(stone, 0.3));
    for (let i = 0; i < 8; i++) {
      const turned = movedOutline(petal, { angle: (i / 8) * TAU });
      pen.fill(turned, shiftTone(stone, i % 2 ? 0.12 : 0.35));
      pen.outline(turned, 0.16);
    }
    pen.outline(knob, outlineWidth * 0.6);
    pen.disc(0, 0, radius * 0.32, pen.ink(), 10);
    pen.disc(0, 0, radius * 0.22, pen.accents.gold, 10);
  };
  addPlacedPiece(scene, {}, { outlines: [knob], rise: 1.4, draw });
}

/** Ajoute des filets d'eau, chacun de sa source à l'endroit où il tombe. */
export function addSpouts(scene: FurnitureScene, spouts: [from: Point, to: Point][], width: number) {
  scene.addDetail(() => {
    for (const [from, to] of spouts) drawSpout(scene.pen, from, to, width);
  });
}

/** Des filets d'eau tout autour du centre, d'un rayon à l'autre. */
export const spoutsAround = (count: number, start: number, end: number, firstAngle = 0): [Point, Point][] =>
  Array.from({ length: count }, (_, i) => {
    const angle = firstAngle + (i / count) * TAU;
    return [pointAround(0, 0, angle, start), pointAround(0, 0, angle, end)];
  });

/** Ajoute une nappe d'eau qui s'élargit en tombant de (0, -2,5) vers le bas, avec son écume. */
export function addWaterfall(scene: FurnitureScene, placement: Placement) {
  const { pen } = scene,
    { water } = pen.accents,
    fall = smoothClosed([
      [-1.9, -2.5],
      [-0.1, -2.6],
      [0.5, -0.2],
      [1.1, 2.1],
      [-0.4, 2.7],
      [-2.2, 2.2],
      [-1.8, 0],
    ]);
  const draw = () => {
    pen.fill(fall, foamColor(pen, 0.42));
    pen.inside(fall, () => {
      for (let i = 0; i < 13; i++) {
        const startX = pen.random(-1.6, 0.2),
          end: Point = [startX * 1.35 + pen.random(-0.1, 0.2), pen.random(0.6, 2.8)],
          color = pen.chance(0.68) ? foamColor(pen, 0.85) : shiftTone(water, -0.05);
        pen.stroke([startX, pen.random(-2.6, -1)], end, pen.random(0.2, 0.42), color, 0.05);
      }
    });
    // l'écume, en demi-cercle au pied de la chute
    for (let i = 0; i < FOAM_SPLASHES; i++) {
      const angle = 0.2 + (i / FOAM_SPLASHES) * 2.8;
      drawSplash(pen, -0.5 + Math.cos(angle) * 1.7, 2.2 + Math.sin(angle) * 0.7, 0.55);
    }
  };
  addPlacedPiece(scene, placement, { draw });
}
