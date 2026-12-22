/**
 * masonry
 * Les ouvrages de pierre taillée : massifs et créneaux, marches, contreforts, arcs-boutants et colonnes.
 */
import { boxPoints, type Point, roundPoints, shiftTone } from '../city-houses/house-pen.js';
import type {
  BlockPart,
  ButtressesPart,
  ColumnsPart,
  FlyingButtressPart,
  PlatformPart,
  StairsPart,
} from './sacred-parts.js';
import type { SacredPen } from './sacred-pen.js';

/** Hauteur d'un rang de dalles, et longueur d'une dalle, de la plus courte à la plus longue. */
const SLAB_ROW = 2.1;
const SLAB_LENGTH: Point = [1.7, 3.4];
/** Une dalle sur sept est fendue. */
const CRACKED_SHARE = 0.14;
/** Côté d'un merlon. */
const MERLON_SIZE = 1.5;
/** Écart entre deux joints du bord d'un parapet. */
const COPING_JOINTS: Point = [1.6, 2.6];
/** Profondeur d'une marche d'escalier. */
const STAIR_DEPTH = 1.05;
const RAMP_WIDTH = 1.3;
/** Un joint de marche tous les tant d'unités, sur le tour du soubassement. */
const STEP_JOINT_SPACING = 7;

/** Dalles irrégulières, en rangs. */
function drawSlabs(pen: SacredPen, x: number, y: number, width: number, height: number, color: string) {
  const [left, right, bottom] = [x - width / 2, x + width / 2, y + height / 2];
  for (let top = y - height / 2; top < bottom - 0.2; top += SLAB_ROW)
    for (let next = left - pen.random(0, 1.6); next < right; ) {
      const length = pen.random(...SLAB_LENGTH),
        start = Math.max(next, left),
        end = Math.min(next + length, right),
        low = Math.min(top + SLAB_ROW, bottom);
      next += length;
      if (end - start < 0.3) continue;
      pen.fill(
        boxPoints((start + end) / 2, (top + low) / 2, end - start, low - top),
        shiftTone(color, pen.random(-0.12, 0.2)),
      );
      pen.detail([start, low], [end, low], 1, 0.55);
      pen.detail([end, top], [end, low], 1, 0.5, 0.03);
      if (pen.chance(CRACKED_SHARE))
        pen.detail([start + 0.3, top + 0.4], [start + pen.random(0.6, 1.4), low - 0.3], 0.6, 0.5, 0.2);
    }
}

/** Un massif dallé, avec son parapet et ses créneaux s'il en a. */
export function drawBlock(pen: SacredPen, { x, y, width, height, border, merlonStep }: BlockPart) {
  const { stone } = pen.look,
    walls = boxPoints(x, y, width, height);
  pen.inside(walls, () => {
    pen.fill(walls, stone);
    drawSlabs(pen, x, y, width, height, stone);
    pen.shadeAcross(walls, x, y, width, height);
    if (border) drawParapet(pen, x, y, width, height, border);
  });
  pen.wallOutline(walls);
  if (merlonStep) drawMerlons(pen, x, y, width, height, merlonStep);
}

/** Le bord de pierre d'un massif, plus clair que son sol. */
function drawParapet(pen: SacredPen, x: number, y: number, width: number, height: number, border: number) {
  const coping = shiftTone(pen.look.stone, 0.2),
    halfWidth = width / 2,
    halfHeight = height / 2;
  for (const side of [-1, 1]) {
    pen.fill(boxPoints(x, y + side * (halfHeight - border / 2), width, border), coping);
    pen.fill(boxPoints(x + side * (halfWidth - border / 2), y, border, height), coping);
  }
  for (let dx = 1.6 - halfWidth; dx < halfWidth - 1; dx += pen.random(...COPING_JOINTS))
    for (const side of [-1, 1])
      pen.detail([x + dx, y + side * (halfHeight - border)], [x + dx, y + side * halfHeight], 1, 0.6);
  for (let dy = 1.6 - halfHeight; dy < halfHeight - 1; dy += pen.random(...COPING_JOINTS))
    for (const side of [-1, 1])
      pen.detail([x + side * (halfWidth - border), y + dy], [x + side * halfWidth, y + dy], 1, 0.6);
  pen.wallOutline(boxPoints(x, y, width - 2 * border, height - 2 * border), 0.4);
}

/** Créneaux posés un par un tout autour, chacun avec son ombre. */
function drawMerlons(pen: SacredPen, x: number, y: number, width: number, height: number, step: number) {
  const reachX = width / 2 - 0.55,
    reachY = height / 2 - 0.55,
    acrossCount = Math.round(width / step),
    downCount = Math.round(height / step);
  const drawMerlon = (merlonX: number, merlonY: number) => {
    const merlon = boxPoints(merlonX, merlonY, MERLON_SIZE, MERLON_SIZE);
    pen.castShadow(merlon, 0.8);
    pen.fill(merlon, shiftTone(pen.look.stone, 0.28));
    pen.outline(merlon, pen.look.outlineWidth * 0.5);
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i <= acrossCount; i++) drawMerlon(x - reachX + (2 * reachX * i) / acrossCount, y + side * reachY);
    for (let i = 1; i < downCount; i++) drawMerlon(x + side * reachX, y - reachY + (2 * reachY * i) / downCount);
  }
}

/** Le soubassement d'un temple : des marches tout autour, puis un sol dallé. */
export function drawPlatform(pen: SacredPen, { x, y, width, height, steps, stepWidth }: PlatformPart) {
  const { stone } = pen.look;
  for (let i = 0; i < steps; i++) {
    const stepOutline = boxPoints(x, y, width - 2 * stepWidth * i, height - 2 * stepWidth * i);
    pen.fill(stepOutline, shiftTone(stone, -0.1 + (0.3 * i) / steps));
    pen.wallOutline(stepOutline, i ? 0.5 : 0.9);
    drawStepJoints(pen, stepOutline, stepWidth);
  }
  const floorWidth = width - 2 * stepWidth * steps,
    floorHeight = height - 2 * stepWidth * steps,
    floor = boxPoints(x, y, floorWidth, floorHeight);
  pen.inside(floor, () => drawSlabs(pen, x, y, floorWidth, floorHeight, stone));
  pen.fill(floor, 'rgba(255,248,225,.12)');
  pen.shadeAcross(boxPoints(x, y, width, height), x, y, width, height, 0.7);
  pen.wallOutline(floor, 0.5);
}

/** Quelques joints entre les pierres d'une marche, sur ses quatre côtés. */
function drawStepJoints(pen: SacredPen, [topLeft, , bottomRight]: Point[], stepWidth: number) {
  const [left, top] = topLeft,
    [right, bottom] = bottomRight,
    count = Math.floor((right - left + bottom - top) / STEP_JOINT_SPACING);
  for (let i = 0; i < count; i++) {
    const jointX = pen.random(left + 1, right - 1),
      jointY = pen.random(top + 1, bottom - 1);
    if (pen.chance(0.5)) pen.detail([jointX, top], [jointX, top + stepWidth], 1, 0.6);
    else pen.detail([jointX, bottom], [jointX, bottom - stepWidth], 1, 0.6);
    if (pen.chance(0.5)) pen.detail([left, jointY], [left + stepWidth, jointY], 1, 0.6);
    else pen.detail([right, jointY], [right - stepWidth, jointY], 1, 0.6);
  }
}

/** Une volée de marches, plus sombre vers le bas, entre deux rampes ou non. */
export function drawStairs(pen: SacredPen, { x, y, width, height, angle, hasRamps }: StairsPart) {
  pen.placed(x, y, angle, () => {
    const { stone, outlineWidth } = pen.look,
      count = Math.round(width / STAIR_DEPTH),
      depth = width / count;
    for (let i = 0; i < count; i++) {
      const stepX = (i + 0.5) * depth - width / 2,
        edgeX = stepX + depth / 2;
      pen.fill(boxPoints(stepX, 0, depth, height), shiftTone(stone, 0.3 - (0.4 * i) / count));
      pen.detail([edgeX, -height / 2], [edgeX, height / 2], 1.5, 0.85, 0.01);
    }
    if (!hasRamps) return pen.outline(boxPoints(0, 0, width, height), outlineWidth * 0.7);
    for (const side of [-1, 1]) {
      const ramp = boxPoints(0, (side * height) / 2, width, RAMP_WIDTH);
      pen.fill(ramp, shiftTone(stone, 0.3));
      pen.wallOutline(ramp, 0.55);
    }
  });
}

/** Contreforts : une pierre à deux ressauts, plus sombre d'un côté. */
export function drawButtresses(pen: SacredPen, { points, width, length }: ButtressesPart) {
  for (const [x, y] of points) {
    const buttress = boxPoints(x, y, width, length),
      ledge = y + length * 0.12;
    pen.fill(buttress, shiftTone(pen.look.stone, 0.12));
    pen.detail([x - width / 2, ledge], [x + width / 2, ledge], 1.2, 0.8);
    pen.fill(boxPoints(x + width * 0.28, y, width * 0.44, length), pen.shade(pen.look.shadeAlpha * 0.4));
    pen.outline(buttress, pen.look.outlineWidth * 0.6);
  }
}

/** Un arc-boutant : l'arc clair cerné d'encre, puis la culée qui le reçoit. */
export function drawFlyingButtress(pen: SacredPen, { x, innerY, outerY }: FlyingButtressPart) {
  const { stone, outlineWidth } = pen.look,
    pier = boxPoints(x, outerY, 1.7, 1.9);
  pen.castShadow(boxPoints(x, (innerY + outerY) / 2, 0.9, Math.abs(outerY - innerY)), 1);
  pen.stroke([x, innerY], [x, outerY], 1.5, pen.ink(), 0, 0.95);
  pen.stroke([x, innerY], [x, outerY], 0.85, shiftTone(stone, 0.25), 0, 0.95);
  pen.fill(pier, shiftTone(stone, 0.15));
  pen.outline(pier, outlineWidth * 0.6);
  pen.stroke([x - 0.6, outerY], [x + 0.6, outerY], 0.2, pen.ink(0.7));
}

/** Colonnes vues du dessus : la dalle carrée, puis le fût rond. */
export function drawColumns(pen: SacredPen, { points, radius, isWooden }: ColumnsPart) {
  const { stone, wood, outlineWidth } = pen.look,
    color = isWooden ? wood : stone,
    [lightX, lightY] = pen.light;
  for (const [x, y] of points) {
    if (!isWooden) {
      const slab = boxPoints(x, y, radius * 2.1, radius * 2.1);
      pen.fill(slab, shiftTone(color, 0.08));
      pen.outline(slab, outlineWidth * 0.45);
    }
    const shaft = roundPoints(x, y, radius * 0.88, 14);
    pen.fill(shaft, shiftTone(color, 0.38));
    pen.disc(x - lightX * radius * 0.25, y - lightY * radius * 0.25, radius * 0.6, pen.shade(0.13), 10);
    pen.outline(shaft, outlineWidth * 0.5);
    pen.stroke([x - radius * 0.35, y - radius * 0.1], [x + radius * 0.1, y - radius * 0.4], 0.18, pen.ink(0.5), 0.3);
  }
}
