/**
 * gothic-stall-roof
 * Le toit des étals de Brigandine : ardoises en écailles entre deux pignons à redents, et une lucarne pointue devant.
 */
import { boxPoints, type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { addPlacedPiece, type FurnitureScene, type Placement } from '../furniture-scene.js';
import { drawRimmedDisc, strokeCurve } from '../shape-tools.js';

const ROOF_WIDTH = 12;
const ROOF_DEPTH = 8;
const SLATE_COLOR = '#7d7d7b';
/** Largeur d'une ardoise, et écart entre deux rangs. */
const SLATE_WIDTH = 1.4;
const SLATE_ROW = 1.15;
/** Pignon à redents : largeur de chaque pierre, de l'arrière vers l'avant, et sa longueur. */
const GABLE_STEPS = [1.3, 1.9, 2.5, 1.9, 1.3];
const GABLE_STONE = 1.6;
/** La lucarne au bord avant. */
const DORMER: Point[] = [
  [-1.5, 4],
  [0, 0.6],
  [1.5, 4],
];

/** Ajoute un toit d'ardoise au-dessus d'un étal. */
export function addSlateRoof(scene: FurnitureScene, placement: Placement) {
  const { pen } = scene,
    roof = boxPoints(0, 0, ROOF_WIDTH, ROOF_DEPTH);
  const draw = () => {
    pen.castShadow(roof, 1.6);
    pen.fill(roof, shiftTone(SLATE_COLOR, -0.15));
    pen.inside(roof, () => drawSlates(pen));
    pen.shadeAcross(roof, 0, 0, ROOF_WIDTH, ROOF_DEPTH);
    pen.outline(roof);
    for (const side of [-1, 1]) drawSteppedGable(pen, side);
    drawDormer(pen);
  };
  addPlacedPiece(scene, placement, { outlines: [roof], rise: 2.6, draw });
}

/** Les rangs d'ardoises, décalés d'une demi-ardoise l'un sur l'autre. */
function drawSlates(pen: SacredPen) {
  const rows = Math.ceil(ROOF_DEPTH / SLATE_ROW);
  for (let row = 0; row < rows; row++) {
    const y = -ROOF_DEPTH / 2 + row * SLATE_ROW;
    for (let x = -ROOF_WIDTH / 2 - (row % 2) * (SLATE_WIDTH / 2); x < ROOF_WIDTH / 2; x += SLATE_WIDTH)
      drawSlate(pen, x, y);
  }
}

/** Une ardoise, arrondie vers l'avant. */
function drawSlate(pen: SacredPen, x: number, y: number) {
  const middle = x + SLATE_WIDTH / 2,
    right = x + SLATE_WIDTH,
    slate: Point[] = [
      [x, y],
      [right, y],
      [right, y + 0.95],
      [middle, y + 1.35],
      [x, y + 0.95],
    ],
    rim: Point[] = [
      [x, y + 0.9],
      [middle, y + 1.32],
      [right, y + 0.9],
    ];
  pen.fill(slate, shiftTone(SLATE_COLOR, pen.random(-0.35, 0.3)));
  strokeCurve(pen, rim, 0.26, pen.ink(0.9));
  pen.detail([x, y], [x, y + 0.9], 0.8, 0.75, 0.01);
}

/** Un pignon en escalier, vu du dessus : la pierre du milieu, plus haute, déborde le plus. */
function drawSteppedGable(pen: SacredPen, side: number) {
  GABLE_STEPS.forEach((stepWidth, step) => {
    const y = (step - (GABLE_STEPS.length - 1) / 2) * GABLE_STONE,
      stone = boxPoints(side * (ROOF_WIDTH / 2 - 0.1), y, stepWidth, GABLE_STONE);
    pen.fill(stone, shiftTone(pen.look.stone, step % 2 ? 0.33 : 0.38));
    pen.outline(stone, 0.38);
  });
}

function drawDormer(pen: SacredPen) {
  const { stone } = pen.look;
  pen.castShadow(DORMER, 0.8);
  pen.fill(DORMER, shiftTone(stone, 0.4));
  pen.outline(DORMER, 0.45);
  drawRimmedDisc(pen, 0, 2.9, 0.45, 0.2, shiftTone(stone, -0.6));
}
