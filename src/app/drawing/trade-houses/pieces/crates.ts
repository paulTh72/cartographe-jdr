/**
 * crates
 * Les caisses vues du dessus : fermées de plusieurs façons, ouvertes sur leurs marchandises, et le couvercle posé à côté.
 */
import { boxPoints, type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { movedPoints, pointBetween, strokeBar } from '../hand-shapes.js';
import { IRON } from '../trade-house-looks.js';
import type { TradeHouseScene } from '../trade-house-scene.js';
import { drawRope } from './goods-wrapping.js';
import { type CrateFilling, drawCrateFilling } from './crate-fillings.js';

/** Ce qui ferme une caisse : une planche en travers, deux barres, des coins de fer, ou une corde nouée. */
export type CrateLid = 'brace' | 'bars' | 'iron' | 'rope';

/** Une caisse à poser : son centre, ses côtés et son angle. */
export interface CratePlace {
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
}

/** Largeur d'une planche, et écart des barres du bord. */
const PLANK_WIDTH = 1.05;
const EDGE_INSET = 0.34;
const CORNER_SIZE = 1.3;
/** Épaisseur des quatre côtés d'une caisse ouverte (les deux ensemble), et largeur de l'ombre qu'ils font dedans. */
const OPEN_CRATE_WALLS = 1;
const INNER_SHADOW = 1.1;

/** Le fer dans le style de la carte. */
export const ironTone = (pen: SacredPen): string => shiftTone(IRON, pen.look.isGrey ? -0.1 : 0.12);

/** Les planches d'un couvercle, chacune de son ton, avec ses veines. */
function drawPlanks(pen: SacredPen, width: number, height: number, count: number, color: string) {
  const plank = height / count;
  for (let i = 0; i < count; i++) {
    const y = -height / 2 + (i + 0.5) * plank;
    pen.fill(boxPoints(0, y, width, plank + 0.02), shiftTone(color, pen.random(-0.07, 0.2)));
    for (let vein = 0; vein < 2; vein++) {
      const x = pen.random(-width / 2, width / 2 - 1);
      pen.detail(
        [x, y + pen.random(-0.2, 0.2)],
        [x + pen.random(0.6, 1.7), y + pen.random(-0.2, 0.2)],
        0.6,
        0.45,
        0.12,
      );
    }
    if (i) pen.detail([-width / 2, y - plank / 2], [width / 2, y - plank / 2], 1.15, 0.85, 0.006);
  }
}

/** Une barre clouée à ses deux bouts. */
function drawBatten(pen: SacredPen, from: Point, to: Point, width: number, color: string) {
  strokeBar(pen, from, to, width, color, 0.26);
  for (const share of [0.1, 0.9]) pen.disc(...pointBetween(from, to, share), 0.13, pen.ink(0.85), 6);
}

/** Ajoute une caisse fermée ; `lightness` éclaircit son bois. */
export function addCrate(scene: TradeHouseScene, place: CratePlace, lid: CrateLid, rise: number, lightness = 0) {
  const { pen } = scene,
    { x, y, width, height, angle } = place,
    top = boxPoints(0, 0, width, height),
    wood = (amount: number) => shiftTone(pen.look.wood, amount + lightness);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.inside(top, () => {
        drawPlanks(pen, width, height, Math.max(4, Math.round(height / PLANK_WIDTH)), wood(0.12));
        if (lid === 'brace')
          drawBatten(pen, [-width / 2 + 0.6, height / 2 - 0.6], [width / 2 - 0.6, -height / 2 + 0.6], 0.72, wood(0.3));
        if (lid === 'bars')
          for (const share of [-0.2, 0.2])
            drawBatten(pen, [share * width, -height / 2], [share * width, height / 2], 0.66, wood(0.32));
        drawEdgeBattens(pen, width, height, wood);
        if (lid === 'iron') drawIronFittings(pen, width, height);
        if (lid === 'rope') drawTiedRope(scene, width, height);
      });
      pen.shadeAcross(top, 0, 0, width, height, 0.9);
      pen.outline(top, pen.look.outlineWidth * 0.72);
    });
  scene.add({ outlines: [movedPoints(top, x, y, angle)], rise, draw });
}

function drawEdgeBattens(pen: SacredPen, width: number, height: number, wood: (amount: number) => string) {
  const edgeX = width / 2 - EDGE_INSET,
    edgeY = height / 2 - EDGE_INSET;
  for (const side of [-1, 1]) drawBatten(pen, [-width / 2, side * edgeY], [width / 2, side * edgeY], 0.62, wood(0.27));
  for (const side of [-1, 1])
    drawBatten(pen, [side * edgeX, -height / 2 + 0.7], [side * edgeX, height / 2 - 0.7], 0.62, wood(0.22));
}

/** Quatre coins de fer et une serrure. */
function drawIronFittings(pen: SacredPen, width: number, height: number) {
  for (const sideX of [-1, 1])
    for (const sideY of [-1, 1]) {
      const corner: Point[] = [
        [(sideX * width) / 2, (sideY * height) / 2],
        [sideX * (width / 2 - CORNER_SIZE), (sideY * height) / 2],
        [sideX * (width / 2 - CORNER_SIZE / 2), sideY * (height / 2 - CORNER_SIZE / 2)],
        [(sideX * width) / 2, sideY * (height / 2 - CORNER_SIZE)],
      ];
      pen.fill(corner, ironTone(pen));
      pen.outline(corner, 0.16);
    }
  pen.fill(boxPoints(0, height / 2 - 0.5, 0.95, 1), ironTone(pen));
  pen.disc(0, height / 2 - 0.55, 0.17, pen.ink(), 6);
}

function drawTiedRope({ pen, look }: TradeHouseScene, width: number, height: number) {
  drawRope(pen, [-width / 2, 0], [width / 2, 0], 0.36);
  drawRope(pen, [0, -height / 2], [0, height / 2], 0.36);
  pen.disc(0, 0, 0.42, pen.ink(), 9);
  pen.disc(-0.05, -0.05, 0.25, shiftTone(look.straw, 0.25), 8);
}

/** Ajoute une caisse ouverte et ce qu'elle contient. */
export function addOpenCrate(scene: TradeHouseScene, place: CratePlace, filling: CrateFilling, rise: number) {
  const { pen } = scene,
    { x, y, width, height, angle } = place,
    crate = boxPoints(0, 0, width, height),
    innerWidth = width - OPEN_CRATE_WALLS,
    innerHeight = height - OPEN_CRATE_WALLS,
    hole = boxPoints(0, 0, innerWidth, innerHeight);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.fill(crate, shiftTone(pen.look.wood, 0.24));
      pen.inside(hole, () => {
        drawCrateFilling(scene, filling, innerWidth, innerHeight);
        drawInnerShadow(pen, innerWidth, innerHeight);
      });
      pen.outline(hole, 0.24);
      drawCrateJoints(pen, width, height);
      pen.outline(crate, pen.look.outlineWidth * 0.68);
    });
  scene.add({ outlines: [movedPoints(crate, x, y, angle)], rise, draw });
}

/** L'ombre des deux côtés qui cachent la lumière. */
function drawInnerShadow(pen: SacredPen, width: number, height: number) {
  const [lightX, lightY] = pen.light;
  pen.fill(
    boxPoints(0, (Math.sign(lightY || -1) * height) / 2, width, INNER_SHADOW * Math.abs(lightY)),
    pen.shade(0.32),
  );
  pen.fill(boxPoints((Math.sign(lightX) * width) / 2, 0, INNER_SHADOW * Math.abs(lightX), height), pen.shade(0.32));
}

/** Les angles d'une caisse ouverte, leurs clous, et une veine sur deux côtés. */
function drawCrateJoints(pen: SacredPen, width: number, height: number) {
  const wall = OPEN_CRATE_WALLS / 2;
  for (const sideX of [-1, 1])
    for (const sideY of [-1, 1]) {
      const inner: Point = [sideX * (width / 2 - wall), sideY * (height / 2 - wall)];
      pen.detail(inner, [(sideX * width) / 2, (sideY * height) / 2], 1.1, 0.85, 0);
      pen.disc(sideX * (width / 2 - 0.25), sideY * (height / 2 - 0.7), 0.1, pen.ink(0.8), 5);
    }
  for (const side of [-1, 1])
    pen.detail([-width * 0.3, side * (height / 2 - 0.26)], [width * 0.25, side * (height / 2 - 0.24)], 0.6, 0.5);
}

/** Ajoute un couvercle posé par terre. */
export function addLooseLid(scene: TradeHouseScene, { x, y, width, height, angle }: CratePlace) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    lid = boxPoints(0, 0, width, height);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.inside(lid, () => {
        drawPlanks(pen, width, height, 4, shiftTone(wood, 0.2));
        for (const share of [-0.3, 0.3])
          drawBatten(pen, [share * width, -height / 2], [share * width, height / 2], 0.55, shiftTone(wood, 0.35));
      });
      pen.outline(lid, outlineWidth * 0.6);
    });
  scene.add({ outlines: [movedPoints(lid, x, y, angle)], rise: 0.45, draw });
}
