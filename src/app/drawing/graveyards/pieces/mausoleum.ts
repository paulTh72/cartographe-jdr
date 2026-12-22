/**
 * mausoleum
 * Un petit mausolée vu du dessus, son entrée vers le bas : deux marches, un toit à deux pans marqué d'une croix, un
 * fronton, une porte et deux colonnes.
 */
import { boxPoints, type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { strokeBar } from '../../trade-houses/hand-shapes.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';

const WIDTH = 7.4;
const HEIGHT = 7.6;
const FRONT = HEIGHT / 2;
const SIDE = WIDTH / 2;
/** Longueurs d'ombre. */
const STEPS_RISE = 0.5;
const WALLS_RISE = 2.6;
/** Rangs d'ardoises, et ardoises par rang sur chaque pan. */
const SLATE_ROWS = 8;
const SLATES_PER_ROW = 4;
/** Décalage d'une ardoise sur deux. */
const SLATE_SHIFT = 0.45;

const PEDIMENT: Point[] = [
  [-SIDE - 0.35, FRONT + 0.45],
  [-SIDE - 0.35, FRONT - 0.5],
  [0, FRONT - 2],
  [SIDE + 0.35, FRONT - 0.5],
  [SIDE + 0.35, FRONT + 0.45],
];
const PEDIMENT_FIELD: Point[] = [
  [-2.2, FRONT],
  [0, FRONT - 1.25],
  [2.2, FRONT],
];

/** Ajoute le mausolée, centré en (x, y). */
export function addMausoleum(scene: TradeHouseScene, x: number, y: number) {
  const { pen } = scene,
    { mausoleumRoof } = scene.look.graveyard;
  scene.add({
    outlines: [boxPoints(x, y + 0.6, WIDTH + 1.6, HEIGHT + 2.4)],
    rise: STEPS_RISE,
    draw: () => pen.placed(x, y, 0, () => drawSteps(pen)),
  });
  scene.add({
    outlines: [boxPoints(x, y, WIDTH, HEIGHT)],
    rise: WALLS_RISE,
    draw: () =>
      pen.placed(x, y, 0, () => {
        for (const sign of [-1, 1]) drawSlope(pen, sign, mausoleumRoof);
        strokeBar(pen, [0, -FRONT], [0, FRONT], 0.62, shiftTone(pen.look.stone, 0.2), 0.4);
        pen.outline(boxPoints(0, 0, WIDTH, HEIGHT), pen.look.outlineWidth * 0.9);
        drawPediment(pen);
        drawRoofCross(pen);
      }),
  });
  scene.addDetail(() => pen.placed(x, y, 0, () => drawPorch(pen)));
}

function drawSteps(pen: SacredPen) {
  const { stone, outlineWidth } = pen.look;
  for (const [margin, shift] of [
    [1.6, -0.1],
    [0.9, 0.12],
  ]) {
    const step = boxPoints(0, 0.6, WIDTH + margin, HEIGHT + margin + 0.8);
    pen.fill(step, shiftTone(stone, shift));
    pen.outline(step, outlineWidth * 0.55);
  }
  for (const x of [-2.2, -0.7, 0.8, 2.4]) pen.detail([x, FRONT + 0.9], [x + 0.05, FRONT + 1.75], 1, 0.7);
}

/** Un pan du toit et ses ardoises ; `sign` vaut -1 à gauche et 1 à droite. */
function drawSlope(pen: SacredPen, sign: number, color: string) {
  const slope: Point[] = [
      [0, -FRONT],
      [sign * SIDE, -FRONT],
      [sign * SIDE, FRONT],
      [0, FRONT],
    ],
    slateWidth = SIDE / SLATES_PER_ROW,
    slateHeight = HEIGHT / SLATE_ROWS;
  pen.fill(slope, shiftTone(color, 0.12));
  pen.inside(slope, () => {
    for (let row = 0; row < SLATE_ROWS; row++)
      for (let i = 0; i < SLATES_PER_ROW; i++) {
        const [left, right] = [sign * i * slateWidth, sign * (i + 1) * slateWidth],
          top = -FRONT + row * slateHeight + (i % 2) * SLATE_SHIFT;
        pen.fill(
          boxPoints((left + right) / 2, top + slateHeight / 2, slateWidth, slateHeight),
          shiftTone(color, pen.random(-0.06, 0.26)),
        );
        pen.detail([left, top], [right, top], 0.95, 0.75);
        pen.detail([right, top], [right, top + slateHeight], 1, 0.75);
      }
    pen.fill(slope, pen.shade(pen.look.shadeAlpha * pen.shadowOf(sign, 0) * 1.05));
  });
}

function drawPediment(pen: SacredPen) {
  pen.castShadow(PEDIMENT, 0.5);
  pen.fill(PEDIMENT, shiftTone(pen.look.stone, 0.15));
  pen.shadeAcross(PEDIMENT, 0, FRONT, WIDTH, 2.6, 0.7);
  pen.outline(PEDIMENT, pen.look.outlineWidth * 0.7);
  pen.outline(PEDIMENT_FIELD, 0.24);
  pen.disc(0, FRONT - 0.42, 0.3, pen.accents.gold, 9);
}

/** La croix dorée posée sur le faîte, et son ombre sur le toit. */
function drawRoofCross(pen: SacredPen) {
  const [shadowX, shadowY] = [-pen.light[0] * 0.7, -pen.light[1] * 0.7],
    drawArms = (dx: number, dy: number, width: number, color: string) => {
      pen.stroke([dx, dy - 2.7], [dx, dy + 1], width, color, 0, 0.95);
      pen.stroke([dx - 1.25, dy - 1.5], [dx + 1.25, dy - 1.5], width, color, 0, 0.95);
    };
  drawArms(shadowX, shadowY, 0.75, pen.shade(0.3));
  drawArms(0, 0, 1.1, pen.ink());
  drawArms(0, 0, 0.6, pen.accents.gold);
}

/** La porte de bois entre ses deux colonnes. */
function drawPorch(pen: SacredPen) {
  const { wood, stone } = pen.look;
  pen.fill(boxPoints(0, FRONT + 0.95, 2.3, 1), pen.ink());
  pen.fill(boxPoints(0, FRONT + 1.05, 1.7, 0.75), shiftTone(wood, -0.3));
  pen.detail([0, FRONT + 0.6], [0, FRONT + 1.4]);
  for (const x of [-2.9, 2.9]) {
    pen.disc(x, FRONT + 1.1, 0.62, pen.ink(), 12);
    pen.disc(x, FRONT + 1.1, 0.45, shiftTone(stone, 0.35), 12);
  }
}
