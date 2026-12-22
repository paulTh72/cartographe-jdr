/**
 * statue-base
 * Le socle d'une statue : trois assises de pierre de plus en plus petites, carrées ou à pans.
 */
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { addPlacedPiece, type FurnitureScene } from '../furniture-scene.js';

/** Les assises : retrait depuis le bord, teinte de la pierre, et contour en part de celui du style. */
const TIERS = [
  { inset: 0, lightness: -0.08, outline: 0.8 },
  { inset: 0.75, lightness: 0.14, outline: 0.42 },
  { inset: 1.4, lightness: 0.3, outline: 0.32 },
];
/** Un contour plus épais écraserait une si petite statue. */
const THICKEST_OUTLINE = 0.68;
/** Pierres de chaque côté de l'assise du bas, et usure du dessus. */
const STONES_PER_SIDE = 3;
const WEAR_MARKS = 9;

/** Contour d'un socle, rentré de `inset`. */
type BaseShape = (inset: number) => Point[];

/** Socle rectangulaire. */
export const boxBase =
  (width: number, height: number): BaseShape =>
  (inset) =>
    boxPoints(0, 0, width - 2 * inset, height - 2 * inset);
/** Socle à huit pans. */
export const octagonalBase =
  (radius: number): BaseShape =>
  (inset) =>
    roundPoints(0, 0, radius - inset, 8, Math.PI / 8);

/** Ajoute le socle. */
export function addStatueBase(scene: FurnitureScene, shape: BaseShape) {
  const { pen } = scene,
    { stone, outlineWidth } = pen.look,
    right = Math.max(...shape(0).map(([x]) => x)),
    bottom = Math.max(...shape(0).map(([, y]) => y));
  const draw = () =>
    TIERS.forEach(({ inset, lightness, outline }, rank) => {
      const tier = shape(inset);
      if (rank === 1) pen.castShadow(tier, 0.7);
      pen.fill(tier, shiftTone(stone, lightness));
      pen.shadeAcross(tier, 0, 0, 2 * right, 2 * bottom, 0.55);
      if (rank === 0) drawJoints(pen, tier, shape(TIERS[1].inset));
      if (rank === 2) pen.inside(tier, () => drawWear(pen, right, bottom));
      pen.outline(tier, Math.min(outlineWidth, THICKEST_OUTLINE) * outline);
    });
  addPlacedPiece(scene, {}, { outlines: [shape(0)], rise: 1.2, draw });
}

/** Joints entre les pierres de l'assise du bas, et aux angles. */
function drawJoints(pen: SacredPen, outer: Point[], inner: Point[]) {
  outer.forEach((from, i) => {
    const next = (i + 1) % outer.length;
    pen.stroke(from, inner[i], 0.22, pen.ink(0.85));
    for (let joint = 1; joint < STONES_PER_SIDE; joint++) {
      const share = joint / STONES_PER_SIDE + pen.random(-0.06, 0.06),
        along = (start: Point, end: Point): Point => [
          start[0] + (end[0] - start[0]) * share,
          start[1] + (end[1] - start[1]) * share,
        ];
      pen.detail(along(from, outer[next]), along(inner[i], inner[next]), 1, 0.7);
    }
  });
}

function drawWear(pen: SacredPen, right: number, bottom: number) {
  for (let i = 0; i < WEAR_MARKS; i++) {
    const start: Point = [pen.random(-0.8, 0.8) * right, pen.random(-0.8, 0.8) * bottom];
    pen.detail(start, [start[0] + pen.random(-0.8, 0.8), start[1] + pen.random(0.3, 1)], 0.8, 0.4, 0.2);
  }
}
