/**
 * well-pieces
 * Les pièces d'un puits : margelle ronde, treuil, seau, cuvelage de rondins et son couvercle, balancier, petit toit.
 */
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import { roof } from '../../city-houses/house-parts.js';
import { drawRoof } from '../../city-houses/roof-drawing.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { roughRound } from '../../trade-houses/hand-shapes.js';
import { addPlacedPiece, type FurnitureScene, movedOutline, type Placement } from '../furniture-scene.js';
import { drawBeam, strokeCurve, tubeOutline } from '../shape-tools.js';
import { drawBoulder, drawStoneRing } from '../stonework.js';
import { drawWater, foamColor, WELL_DEPTH } from '../water.js';

/** Épaisseur des rondins du cuvelage, et ce qui dépasse aux angles. */
const LOG_WIDTH = 1.45;
const LOG_OVERHANG = 0.8;
const LOG_GRAIN = 8;
const LID_PLANKS = 5;
/** Le petit toit reprend celui des maisons en plus petit, pour garder des tuiles fines. */
const SMALL_ROOF_SCALE = 0.58;

export interface WellRimOptions extends Placement {
  radius: number;
  innerRadius: number;
  blockCount: number;
  /** Vieille margelle, aux pierres mal alignées. */
  isRough?: boolean;
}

/** Ajoute la margelle ronde d'un puits et l'eau au fond. */
export function addWellRim(scene: FurnitureScene, options: WellRimOptions) {
  const { pen } = scene,
    { radius, innerRadius, blockCount, isRough } = options,
    pointCount = blockCount * 2;
  const draw = () => {
    const outer = isRough
        ? roughRound(pen, 0, 0, radius, radius, pointCount, 0.035)
        : roundPoints(0, 0, radius, pointCount),
      water = roundPoints(0, 0, innerRadius, 22);
    drawStoneRing(pen, outer, roundPoints(0, 0, innerRadius - 0.1, pointCount), 2);
    drawWater(pen, water, -pen.light[0] / 2, -pen.light[1] / 2, innerRadius * 0.8, { depth: WELL_DEPTH });
    pen.outline(water, pen.look.outlineWidth * 0.75);
  };
  addPlacedPiece(scene, options, { outlines: [roundPoints(0, 0, radius, 24)], rise: 1.4, draw });
}

/** Ajoute le treuil en travers du puits : deux poteaux, la barre, la corde enroulée et la manivelle. */
export function addWinch(scene: FurnitureScene, y: number, halfWidth: number) {
  const { pen, look } = scene,
    { wood, outlineWidth } = pen.look;
  const draw = () => {
    for (const side of [-1, 1]) {
      const post = boxPoints(side * halfWidth, 0, 1.3, 2.1);
      pen.castShadow(post, 0.7);
      pen.fill(post, shiftTone(wood, 0.05));
      pen.stroke([side * halfWidth, -0.8], [side * halfWidth, 0.8], 0.15, pen.ink(0.7));
      pen.outline(post, outlineWidth * 0.55);
    }
    drawBeam(pen, [-halfWidth - 0.7, 0], [halfWidth + 0.7, 0], 0.85, shiftTone(wood, 0.3));
    const coil = boxPoints(-0.2, 0, 3, 1.35);
    pen.fill(coil, look.rope);
    for (let turnX = -1.6; turnX < 1.4; turnX += 0.42)
      pen.stroke([turnX, -0.7], [turnX + 0.12, 0.7], 0.17, pen.ink(0.85), 0.06);
    pen.outline(coil, 0.3);
    const crankX = halfWidth + 0.6;
    pen.stroke([crankX, 0], [crankX, 1.9], 0.5, pen.ink(), 0, 0.9);
    pen.stroke([crankX, 1.8], [crankX + 0.9, 1.9], 0.6, pen.ink(), 0, 0.9);
    pen.stroke([0.9, 0.6], [1, 2], 0.3, pen.ink(), 0.05, 0.9);
  };
  addPlacedPiece(scene, { y }, { outlines: [boxPoints(0, 0, 2 * halfWidth, 0.9)], rise: 1.6, draw });
}

/** Ajoute un seau plein d'eau. */
export function addBucket(scene: FurnitureScene, x: number, y: number, radius: number) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    rim = roundPoints(0, 0, radius, 16),
    water = roundPoints(0, 0, radius * 0.68, 14);
  const draw = () => {
    pen.castShadow(rim, 0.6);
    pen.fill(rim, shiftTone(wood, 0.28));
    for (const [dx, dy] of roundPoints(0, 0, radius, 9)) pen.stroke([dx * 0.7, dy * 0.7], [dx, dy], 0.14, pen.ink(0.8));
    pen.fill(water, shiftTone(pen.accents.water, -0.22));
    pen.stroke([-radius * 0.3, radius * 0.15], [radius * 0.3, radius * 0.05], 0.17, foamColor(pen, 0.6), 0.2);
    pen.outline(water, 0.2);
    pen.outline(rim, outlineWidth * 0.5);
    const handle: Point[] = [
      [-radius, 0],
      [-radius * 0.5, radius * 0.75],
      [radius * 0.3, radius * 0.8],
      [radius, 0],
    ];
    strokeCurve(pen, movedOutline(handle, { angle: 0.4 }), 0.24);
  };
  addPlacedPiece(scene, { x, y }, { outlines: [rim], rise: 0.5, draw });
}

/** Ajoute un cuvelage carré de rondins croisés aux angles, avec l'eau au fond. */
export function addLogFrame(scene: FurnitureScene, side: number) {
  const { pen } = scene,
    opening = boxPoints(0, 0, side - 2.6, side - 2.6),
    logPlace = side / 2 - 0.65;
  const draw = () => {
    drawWater(pen, opening, -pen.light[0] / 2, -pen.light[1] / 2, side * 0.3, { depth: WELL_DEPTH });
    [0, Math.PI / 2].forEach((angle, layer) =>
      pen.placed(0, 0, angle, () => {
        for (const place of [-logPlace, logPlace]) drawLog(pen, place, side + 2 * LOG_OVERHANG, layer ? 0.24 : 0.1);
      }),
    );
  };
  addPlacedPiece(scene, {}, { outlines: [boxPoints(0, 0, side, side)], rise: 1.4, draw });
}

/** Un rondin couché le long de x, à la hauteur `y`. */
function drawLog(pen: SacredPen, y: number, length: number, lightness: number) {
  const log = boxPoints(0, y, length, LOG_WIDTH);
  pen.castShadow(log, 0.5);
  pen.fill(log, shiftTone(pen.look.wood, lightness));
  for (let i = 0; i < LOG_GRAIN; i++) {
    const start: Point = [pen.random(-length / 2 + 0.3, length / 2 - 3), y + pen.random(-0.5, 0.5)];
    pen.stroke(start, [start[0] + pen.random(1.4, 3), start[1] + 0.05], 0.16, pen.ink(0.7), 0.05);
  }
  pen.outline(log, pen.look.outlineWidth * 0.62);
  for (const end of [-1, 1]) {
    const endX = end * (length / 2 - 0.35);
    pen.stroke([endX, y - 0.6], [endX, y + 0.6], 0.2, pen.ink(0.9), 0.1);
  }
}

/** Ajoute un couvercle de planches carré, à deux traverses cloutées. */
export function addWellLid(scene: FurnitureScene, side: number, placement: Placement) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    lid = boxPoints(0, 0, side, side),
    plankWidth = side / LID_PLANKS,
    left = -side / 2;
  const draw = () => {
    pen.castShadow(lid, 0.8);
    for (let i = 0; i < LID_PLANKS; i++) {
      const plankX = left + i * plankWidth;
      pen.fill(boxPoints(plankX + plankWidth / 2, 0, plankWidth, side), shiftTone(wood, pen.random(0.18, 0.48)));
      if (i) pen.detail([plankX, left], [plankX, -left], 1.2, 0.85, 0.01);
      pen.stroke([plankX + 0.6, -side * 0.3], [plankX + 0.65, side * 0.2], 0.13, pen.ink(0.5), 0.08);
    }
    for (const battenY of [-side * 0.3, side * 0.3]) {
      const batten = boxPoints(0, battenY, side, 0.75);
      pen.fill(batten, shiftTone(wood, 0.08));
      pen.outline(batten, 0.24);
      for (let i = 0; i < LID_PLANKS; i++) pen.disc(left + (i + 0.5) * plankWidth, battenY, 0.14, pen.ink(0.9), 6);
    }
    pen.outline(lid, outlineWidth * 0.62);
    pen.outline(roundPoints(0, 0, 0.6, 18), 0.3);
  };
  addPlacedPiece(scene, placement, { outlines: [lid], rise: 1.2, draw });
}

/** Ajoute un balancier sur sa fourche : la perche, et une grosse pierre pour contrepoids du côté gauche. */
export function addWellSweep(scene: FurnitureScene, length: number, placement: Placement) {
  const { pen } = scene,
    { wood } = pen.look,
    weightX = -length * 0.45,
    pole = tubeOutline([
      [-length / 2, 0, 0.4],
      [length / 2, 0, 0.25],
    ]);
  const draw = () => {
    for (const side of [-1, 1]) drawBeam(pen, [0, 0], [0.3, side * 1.6], 0.55, shiftTone(wood, 0.1));
    drawBeam(pen, [weightX, 0], [length * 0.55, 0], 0.62, shiftTone(wood, 0.32));
    for (let grainX = -length * 0.3; grainX < length * 0.4; grainX += 2.2)
      pen.stroke([grainX, -0.05], [grainX + 1.3, 0.05], 0.14, pen.ink(0.65), 0.05);
    drawBoulder(pen, weightX, 0, 1.35, 1.15, -0.05);
    // les cordes qui tiennent la pierre, puis celles de la fourche
    for (const ropeX of [-0.45, 0, 0.4])
      pen.stroke([weightX + ropeX, -1.05], [weightX + ropeX * 0.8, 1.05], 0.2, pen.ink(0.9), 0.1);
    for (const ropeX of [-0.3, 0, 0.3]) pen.stroke([ropeX, -0.55], [ropeX + 0.1, 0.55], 0.18, pen.ink(0.9));
  };
  addPlacedPiece(scene, placement, { outlines: [pole], rise: 3, draw });
}

/** Ajoute le petit toit d'un puits, dans la matière du style. */
export function addSmallRoof(scene: FurnitureScene, y: number, width: number, height: number) {
  const { pen, look } = scene;
  const draw = () => {
    pen.context.save();
    pen.context.scale(SMALL_ROOF_SCALE, SMALL_ROOF_SCALE);
    drawRoof(pen.covering(look.wellRoof), roof(0, 0, width / SMALL_ROOF_SCALE, height / SMALL_ROOF_SCALE, look.gables));
    pen.context.restore();
  };
  addPlacedPiece(scene, { y }, { outlines: [boxPoints(0, 0, width, height)], rise: 3, draw });
}
