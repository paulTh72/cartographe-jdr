/**
 * hay
 * Le foin d'une grange : paille éparpillée, bottes ficelées, meule autour de son mât, fourche, et fenil sans couverture.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { cssColor, rgbOf } from '../../ships/ship-tones.js';
import { pointAround, roughRound, strokeBar } from '../hand-shapes.js';
import { type TradeHouseScene, turnedBox } from '../trade-house-scene.js';

/** Une botte : longueur, largeur, brins, et place de ses deux ficelles. */
const BALE = { width: 3.3, height: 2 };
const BALE_STRAWS = 16;
const BALE_STRINGS = [-0.8, 0.8];
/** Brins par unité : dans une meule (selon son rayon), dans le fenil et sur le sol (selon leur surface). */
const STACK_STRAWS_PER_RADIUS = 42;
const LOFT_STRAWS_PER_AREA = 1.2;
const LOFT_INK_PER_AREA = 0.35;
const GROUND_STRAWS_PER_AREA = 0.9;
/** Brins qui dépassent du bord d'une meule. */
const STACK_FRINGE = 9;
/** Tas de foin dans le fenil, et écart entre ses chevrons nus. */
const LOFT_HEAPS = 9;
const RAFTER_STEP = 2.9;

/** Des brins de paille clairs et foncés, au hasard dans un rectangle. */
function drawStraws(
  { pen, look }: TradeHouseScene,
  x: number,
  y: number,
  width: number,
  height: number,
  count: number,
) {
  for (let i = 0; i < count; i++) {
    const start: Point = [x + pen.random(-0.5, 0.5) * width, y + pen.random(-0.5, 0.5) * height],
      end: Point = [start[0] + pen.random(-1.1, 1.1), start[1] + pen.random(-0.5, 0.5)];
    pen.stroke(start, end, 0.2, shiftTone(look.straw, pen.chance(0.5) ? -0.32 : 0.3), 0.12);
  }
}

/** Ajoute de la paille éparpillée sur le sol. */
export function addScatteredStraw(scene: TradeHouseScene, x: number, y: number, width: number, height: number) {
  const { pen, look } = scene;
  scene.addDetail(() => {
    pen.fill(roughRound(pen, x, y, width / 2, height / 2, 20, 0.16), cssColor(rgbOf(look.straw), 0.75));
    for (let i = 0; i < width * height * GROUND_STRAWS_PER_AREA; i++) {
      const [[dx, dy]] = roundPoints(0, 0, Math.sqrt(pen.random()) * 1.08, 1, pen.random(0, TAU)),
        start: Point = [x + (dx * width) / 2, y + (dy * height) / 2],
        color = pen.chance(0.35) ? pen.ink(0.6) : shiftTone(look.straw, pen.chance(0.5) ? -0.3 : 0.3);
      pen.stroke(start, [start[0] + pen.random(-1.1, 1.1), start[1] + pen.random(-0.6, 0.6)], 0.2, color, 0.1);
    }
  });
}

/** Ajoute une botte de foin ficelée. */
export function addHayBale(scene: TradeHouseScene, x: number, y: number, angle: number) {
  const { pen, look } = scene,
    bale = boxPoints(0, 0, BALE.width, BALE.height);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.castShadow(bale, 0.7);
      pen.fill(bale, shiftTone(look.straw, pen.random(-0.08, 0.15)));
      pen.inside(bale, () => drawStraws(scene, 0, 0, BALE.width, BALE.height, BALE_STRAWS));
      for (const stringX of BALE_STRINGS)
        pen.stroke([stringX, -BALE.height / 2], [stringX, BALE.height / 2], 0.28, pen.ink(0.95), 0.02, 0.8);
      pen.outline(bale, pen.look.outlineWidth * 0.58);
    });
  scene.add({ outlines: [turnedBox(x, y, BALE.width, BALE.height, angle)], rise: 1.1, draw });
}

/** Ajoute une meule ronde, peignée autour de son mât. */
export function addHaystack(scene: TradeHouseScene, x: number, y: number, radius: number) {
  const { pen, look } = scene,
    { outlineWidth, wood } = pen.look;
  const draw = () => {
    const edge = roughRound(pen, x, y, radius, radius * 0.96, 30, 0.05);
    pen.inside(edge, () => {
      pen.fill(edge, look.straw);
      for (let i = 0; i < radius * STACK_STRAWS_PER_RADIUS; i++) drawCombedStraw(scene, x, y, radius);
      shadeHaystack(pen, x, y, radius);
    });
    pen.outline(edge, outlineWidth * 0.75);
    for (let i = 0; i < STACK_FRINGE; i++) {
      const angle = pen.random(0, TAU);
      pen.stroke(
        pointAround(x, y, angle, radius * 0.95),
        pointAround(x, y, angle + 0.1, radius + 0.7),
        0.22,
        pen.ink(0.8),
        0.1,
      );
    }
    pen.outline(roundPoints(x, y, radius * 0.36, 12), 0.24);
    pen.disc(x, y, 0.55, pen.ink(), 9);
    pen.disc(x - 0.1, y - 0.1, 0.32, shiftTone(wood, 0.35), 8);
  };
  scene.add({ outlines: [roundPoints(x, y, radius, 16)], rise: 2, draw });
}

/** Un brin qui descend du mât vers le bord, plus foncé du côté de l'ombre. */
function drawCombedStraw({ pen, look }: TradeHouseScene, x: number, y: number, radius: number) {
  const angle = pen.random(0, TAU),
    start = radius * Math.sqrt(pen.random()),
    end = start + pen.random(0.6, 1.5),
    isInked = pen.chance(0.24),
    isDark = pen.chance(0.5 * pen.shadowOf(Math.cos(angle), Math.sin(angle)));
  pen.stroke(
    pointAround(x, y, angle, start),
    pointAround(x, y, angle + 0.08, end),
    isInked ? 0.2 : 0.34,
    isInked ? pen.ink(0.7) : shiftTone(look.straw, isDark ? -0.24 : 0.34),
    0.1,
  );
}

function shadeHaystack(pen: SacredPen, x: number, y: number, radius: number) {
  const { context } = pen,
    [lightX, lightY] = pen.light,
    gradient = context.createRadialGradient(
      x + lightX * radius * 0.4,
      y + lightY * radius * 0.4,
      radius * 0.2,
      x + lightX * radius * 0.3,
      y + lightY * radius * 0.3,
      radius * 1.4,
    );
  gradient.addColorStop(0, 'rgba(255,248,226,.25)');
  gradient.addColorStop(0.5, pen.shade(0));
  gradient.addColorStop(1, pen.shade(pen.look.shadeAlpha * 1.3));
  context.fillStyle = gradient;
  context.fillRect(x - radius * 1.1, y - radius * 1.1, radius * 2.2, radius * 2.2);
}

/** Ajoute une fourche appuyée contre le mur, dents vers la droite avant d'être tournée. */
export function addPitchfork(scene: TradeHouseScene, x: number, y: number, angle: number) {
  const { pen } = scene;
  scene.addDetail(() =>
    pen.placed(x, y, angle, () => {
      strokeBar(pen, [-3.4, 0], [1.2, 0], 0.24, shiftTone(pen.look.wood, 0.4));
      for (const tineY of [-0.6, 0, 0.6]) pen.stroke([1.1, tineY], [2.7, tineY * 0.9], 0.26, pen.ink(), 0.02, 0.6);
      pen.stroke([1.1, -0.7], [1.1, 0.7], 0.28, pen.ink());
    }),
  );
}

/** Ajoute un fenil dont la couverture manque : le foin se voit entre les chevrons. */
export function addHayLoft(scene: TradeHouseScene, x: number, y: number, width: number, height: number) {
  const { pen, look } = scene,
    walls = boxPoints(x, y, width, height);
  const draw = () => {
    pen.inside(walls, () => {
      pen.fill(walls, shiftTone(look.straw, -0.12));
      for (let i = 0; i < LOFT_HEAPS; i++) {
        const heapX = x + pen.random(-0.42, 0.42) * width,
          heapY = y + pen.random(-0.4, 0.4) * height,
          heap = roughRound(pen, heapX, heapY, pen.random(1.8, 3.2), pen.random(1.3, 2.2), 14, 0.12);
        pen.castShadow(heap, 0.4);
        pen.fill(heap, shiftTone(look.straw, pen.random(-0.06, 0.22)));
      }
      drawStraws(scene, x, y, width, height, width * height * LOFT_STRAWS_PER_AREA);
      for (let i = 0; i < width * height * LOFT_INK_PER_AREA; i++) {
        const start: Point = [x + pen.random(-0.5, 0.5) * width, y + pen.random(-0.5, 0.5) * height];
        pen.stroke(start, [start[0] + pen.random(-1, 1), start[1] + pen.random(-0.5, 0.5)], 0.17, pen.ink(0.7), 0.1);
      }
    });
    drawBareRafters(pen, x, y, width, height);
  };
  scene.add({ outlines: [walls], rise: 2.4, draw });
}

/** Les chevrons et leur ombre sur le foin, puis le faîte et les bords du toit. */
function drawBareRafters(pen: SacredPen, x: number, y: number, width: number, height: number) {
  const { wood, groundShadow, groundShadowAlpha } = pen.look,
    [left, top, right, bottom] = [x - width / 2, y - height / 2, x + width / 2, y + height / 2],
    shadowShift = pen.light[0] * 0.9;
  for (let rafterX = left + 2; rafterX < right - 0.8; rafterX += RAFTER_STEP) {
    const shadowX = rafterX - shadowShift;
    pen.stroke([shadowX, top], [shadowX, bottom], 0.8, cssColor(groundShadow, groundShadowAlpha), 0, 0.9);
    strokeBar(pen, [rafterX, top], [rafterX, bottom], 0.62, shiftTone(wood, 0.25));
  }
  strokeBar(pen, [left, y], [right, y], 0.85, shiftTone(wood, 0.3));
  for (const beamY of [top + 0.2, bottom - 0.2])
    strokeBar(pen, [left - 0.2, beamY], [right + 0.4, beamY], 0.62, shiftTone(wood, 0.15));
  strokeBar(pen, [right - 0.1, top - 0.2], [right - 0.1, bottom + 0.2], 0.62, shiftTone(wood, 0.15));
}
