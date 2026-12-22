/**
 * cargo
 * Les marchandises d'un port, vues du dessus : grosses caisses, ballots cordés, tas sous une bâche, amphores, rouleaux de
 * cordage, potence de chargement et balance des douanes.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround, roughRound, strokeBar, strokeLine } from '../hand-shapes.js';
import { IRON } from '../trade-house-looks.js';
import { type TradeHouseScene, turnedBox } from '../trade-house-scene.js';

const CRATE_PLANK = 0.85;
/** Largeur du cadre cloué sur le couvercle d'une caisse, en part de son côté. */
const CRATE_FRAME = 0.17;
/** Un ballot, de travers autour de son centre. */
export const BALE_SIZE = { length: 3.8, depth: 2.5 };
/** Bâche : écart entre deux points de son bord, flottement de ce bord, et écart entre deux cordes. */
const TARPAULIN_STEP = 1.5;
const TARPAULIN_WOBBLE = 0.28;
const TARPAULIN_ROPE_STEP = 4;
/** Écart entre deux tours d'un rouleau de cordage. */
const COIL_STEP = 0.5;
const AMPHORA_RADIUS = 1.05;
/** Potence : avancée de la poutre devant le mur. */
const HOIST_REACH = 4.6;
/** Balance : demi-longueur du fléau, et rayon d'un plateau. */
const SCALE_ARM = 3.2;
const SCALE_PAN = 1.5;

/** Une corde claire cernée d'encre. */
export const strokeRope = ({ pen, look }: TradeHouseScene, from: Point, to: Point, width = 0.26) =>
  strokeBar(pen, from, to, width, shiftTone(look.straw, 0.2), 0.26);

/** Dessine une grosse caisse au centre du repère : planches, cadre cloué et traverse en biais. */
export function drawBigCrate(pen: SacredPen, side: number) {
  const { wood, outlineWidth } = pen.look,
    tone = pen.random(0.12, 0.32),
    lid = boxPoints(0, 0, side, side),
    inner = boxPoints(0, 0, side * (1 - 2 * CRATE_FRAME), side * (1 - 2 * CRATE_FRAME));
  pen.fill(lid, shiftTone(wood, tone + 0.12));
  pen.fill(inner, shiftTone(wood, tone - 0.06));
  pen.inside(inner, () => {
    for (let plankX = -side / 2 + CRATE_PLANK; plankX < side / 2; plankX += CRATE_PLANK)
      pen.detail([plankX, -side / 2], [plankX, side / 2], 1, 0.7);
    strokeBar(pen, inner[3], inner[1], side * 0.13, shiftTone(wood, tone + 0.12), 0.24);
  });
  inner.forEach((corner, i) => pen.detail(corner, lid[i], 1, 0.7));
  pen.outline(inner, 0.2);
  pen.shadeAcross(lid, 0, 0, side, side, 0.6);
  pen.outline(lid, outlineWidth * 0.6);
}

/** Ajoute une grosse caisse ; posée après une autre au même endroit, elle est empilée dessus. */
export function addBigCrate(scene: TradeHouseScene, x: number, y: number, side: number, angle: number) {
  const { pen } = scene;
  scene.add({
    outlines: [turnedBox(x, y, side, side, angle)],
    rise: 1.2,
    draw: () => pen.placed(x, y, angle, () => drawBigCrate(pen, side)),
  });
}

/** Dessine un ballot de toile au centre du repère, serré par trois cordes. */
export function drawBale(scene: TradeHouseScene, color: string) {
  const { pen } = scene,
    { length, depth } = BALE_SIZE,
    [halfLength, halfDepth] = [length / 2, depth / 2],
    ropes = [-0.9, 0.9],
    // la toile se creuse sous chaque corde
    side = (sign: number): Point[] =>
      [-1, -0.75, -0.47, -0.2, 0.2, 0.47, 0.75, 1].map((share, i) => [
        share * halfLength,
        sign * halfDepth * [0.72, 1, 0.84, 1, 1, 0.84, 1, 0.72][i],
      ]),
    bale = [...side(-1), ...side(1).reverse()];
  pen.fill(bale, color);
  pen.shadeAcross(bale, 0, 0, length, depth);
  for (const ropeX of ropes)
    for (const lean of [-0.45, 0.45])
      pen.detail([ropeX + lean * 0.5, -halfDepth * 0.7], [ropeX + lean * 1.3, -halfDepth * 0.1], 1, 0.6, 0.15);
  pen.detail([-halfLength * 0.9, halfDepth * 0.5], [-halfLength * 0.6, halfDepth * 0.35], 1, 0.6, 0.2);
  pen.outline(bale, pen.look.outlineWidth * 0.55);
  strokeRope(scene, [-halfLength, 0], [halfLength, 0], 0.22);
  for (const ropeX of ropes) strokeRope(scene, [ropeX, -halfDepth * 0.85], [ropeX, halfDepth * 0.85], 0.22);
}

/** Ajoute des ballots, chacun à sa place et tourné de son angle, une fois en couleur, une fois en toile écrue. */
export function addBales(scene: TradeHouseScene, places: [x: number, y: number, angle: number][]) {
  const { pen, look } = scene;
  places.forEach(([x, y, angle], i) =>
    scene.add({
      outlines: [turnedBox(x, y, BALE_SIZE.length, BALE_SIZE.depth, angle)],
      rise: 0.9,
      draw: () =>
        pen.placed(x, y, angle, () => drawBale(scene, i % 2 ? shiftTone(look.sailCloth, -0.06) : look.sailTrim)),
    }),
  );
}

/** Ajoute un tas de marchandises sous une bâche tendue par des cordes. */
export function addTarpaulin(scene: TradeHouseScene, x: number, y: number, width: number, height: number) {
  const { pen, look } = scene,
    cloth = boxPoints(x, y, width, height).flatMap(([fromX, fromY], i, corners) => {
      const [toX, toY] = corners[(i + 1) % corners.length],
        count = Math.round(Math.hypot(toX - fromX, toY - fromY) / TARPAULIN_STEP);
      return Array.from({ length: count }, (_, step): Point => {
        const share = step / count,
          drift = () => (step ? pen.random(-TARPAULIN_WOBBLE, TARPAULIN_WOBBLE) : 0);
        return [fromX + (toX - fromX) * share + drift(), fromY + (toY - fromY) * share + drift()];
      });
    });
  const draw = () => {
    pen.fill(cloth, shiftTone(look.canvas, -0.12));
    pen.shadeAcross(cloth, x, y, width, height, 1.1);
    pen.inside(cloth, () => drawHiddenCrates(pen, x, y, width, height));
    pen.outline(cloth, pen.look.outlineWidth * 0.65);
    for (let ropeX = x - width / 2 + 2; ropeX < x + width / 2 - 0.8; ropeX += TARPAULIN_ROPE_STEP) {
      strokeRope(scene, [ropeX, y - height / 2 - 0.7], [ropeX, y + height / 2 + 0.7]);
      for (const side of [-1, 1]) pen.disc(ropeX, y + side * (height / 2 + 0.7), 0.38, pen.ink(), 7);
    }
  };
  scene.add({ outlines: [cloth], rise: 1.8, draw });
}

/** Les caisses que l'on devine sous la bâche : une arête éclairée, une arête à l'ombre, et des plis qui en partent. */
function drawHiddenCrates(pen: SacredPen, x: number, y: number, width: number, height: number) {
  const count = Math.max(1, Math.round(width / 4)),
    pitch = width / count;
  for (let i = 0; i < count; i++) {
    const centerX = x - width / 2 + (i + 0.5) * pitch,
      bump = boxPoints(centerX, y - 0.1, pitch * 0.62, height * pen.random(0.48, 0.66)),
      corners = boxPoints(centerX, y, pitch * 1.05, height * 1.05);
    pen.fill(bump, 'rgba(255,250,232,.2)');
    pen.stroke(bump[1], bump[2], 0.7, pen.shade(0.2), 0.04);
    pen.stroke(bump[2], bump[3], 0.7, pen.shade(0.2), 0.04);
    bump.forEach((corner, side) => {
      if (pen.chance(0.85)) pen.detail(corner, corners[side], 1.1, 0.7, 0.1);
      if (pen.chance(0.7)) pen.detail(corner, bump[(side + 1) % 4], 1, 0.4, 0.05);
    });
  }
}

/** Ajoute un rouleau de cordage. */
export function addRopeCoil(scene: TradeHouseScene, x: number, y: number, radius: number) {
  const { pen, look } = scene,
    rim = roughRound(pen, x, y, radius, radius, 18, 0.03);
  const draw = () => {
    pen.fill(rim, shiftTone(look.straw, 0.05));
    for (let ring = radius - COIL_STEP; ring > radius * 0.35; ring -= COIL_STEP) {
      const turns = roundPoints(x, y, ring, 14, ring);
      strokeLine(pen, [...turns, turns[0]], 0.17, pen.ink(0.75));
    }
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * TAU;
      pen.stroke(
        pointAround(x, y, angle, radius * 0.94),
        pointAround(x, y, angle + 0.22, radius * 0.72),
        0.14,
        pen.ink(0.6),
      );
    }
    pen.disc(x, y, radius * 0.32, pen.ink(0.85), 10);
    pen.outline(rim, pen.look.outlineWidth * 0.5);
    strokeRope(scene, pointAround(x, y, 0.6, radius), pointAround(x, y, 0.95, radius + 1.3));
  };
  scene.add({ outlines: [rim], rise: 0.6, draw });
}

/** Ajoute des amphores debout : l'épaule ronde, le goulot et les deux anses. */
export function addAmphorae(scene: TradeHouseScene, places: Point[]) {
  const { pen, look } = scene;
  const drawAmphora = () => {
    const shoulder = roundPoints(0, 0, AMPHORA_RADIUS, 14);
    pen.fill(shoulder, shiftTone(look.copper, pen.random(-0.1, 0.12)));
    pen.shadeAcross(shoulder, 0, 0, AMPHORA_RADIUS * 2, AMPHORA_RADIUS * 2);
    pen.outline(shoulder, pen.look.outlineWidth * 0.45);
    for (const side of [-1, 1])
      strokeBar(pen, [side * 0.4, 0], [side * 0.95, 0], 0.22, shiftTone(look.copper, 0.3), 0.2);
    pen.disc(0, 0, 0.5, pen.ink(), 9);
    pen.disc(0, 0, 0.34, shiftTone(look.copper, 0.35), 9);
    pen.disc(0, 0, 0.18, pen.ink(0.9), 7);
  };
  scene.add({
    outlines: places.map(([x, y]) => roundPoints(x, y, AMPHORA_RADIUS, 10)),
    rise: 0.9,
    draw: () => places.forEach(([x, y], i) => pen.placed(x, y, 0.4 + i * 1.3, drawAmphora)),
  });
}

/** Ajoute la potence d'une porte haute : une poutre qui sort du toit vers le bas, et le ballot qu'elle monte. */
export function addHoist(scene: TradeHouseScene, x: number, y: number) {
  const { pen, look } = scene,
    { wood } = pen.look,
    end = y + HOIST_REACH;
  const draw = () => {
    pen.placed(x, end - 0.4, 0, () => drawBale(scene, look.sailTrim));
    strokeBar(pen, [x, y - 1.6], [x, end], 0.85, shiftTone(wood, 0.28), 0.5);
    for (const side of [-1, 1]) strokeBar(pen, [x + side * 1.7, y], [x, y + 2], 0.4, shiftTone(wood, 0.15), 0.34);
    pen.disc(x, end - 0.4, 0.62, pen.ink(), 10);
    pen.disc(x, end - 0.4, 0.36, shiftTone(IRON, 0.35), 9);
  };
  scene.add({
    outlines: [boxPoints(x, end - 0.4, BALE_SIZE.length, BALE_SIZE.depth)],
    rise: 2.6,
    shadowStart: 1.2,
    draw,
  });
}

/** Ajoute la grande balance des douanes : le fléau, ses chaînes, un ballot d'un côté et les poids de l'autre. */
export function addWeighingScale(scene: TradeHouseScene, x: number, y: number, angle: number) {
  const { pen, look } = scene,
    { gold } = pen.accents;
  const drawPan = (panX: number) => {
    const pan = roundPoints(panX, 0, SCALE_PAN, 16);
    pen.castShadow(pan, 0.6);
    pen.fill(pan, shiftTone(look.copper, 0.12));
    pen.shadeAcross(pan, panX, 0, SCALE_PAN * 2, SCALE_PAN * 2);
    pen.outline(pan, pen.look.outlineWidth * 0.5);
    pen.outline(roundPoints(panX, 0, SCALE_PAN * 0.78, 16), 0.14);
  };
  const draw = () =>
    pen.placed(x, y, angle, () => {
      for (const side of [-1, 1]) drawPan(side * SCALE_ARM);
      pen.fill(boxPoints(-SCALE_ARM, 0.1, 1.5, 1.3), look.sailTrim);
      pen.outline(boxPoints(-SCALE_ARM, 0.1, 1.5, 1.3), 0.24);
      for (const [dx, dy] of [
        [-0.45, 0.45],
        [0.45, 0.4],
        [0, -0.55],
      ]) {
        pen.disc(SCALE_ARM + dx, dy, 0.46, pen.ink(), 8);
        pen.disc(SCALE_ARM + dx - 0.05, dy - 0.05, 0.3, gold, 8);
      }
      strokeBar(pen, [-SCALE_ARM, 0], [SCALE_ARM, 0], 0.38, shiftTone(IRON, 0.25), 0.36);
      pen.disc(0, 0, 0.8, pen.ink(), 12);
      pen.disc(-0.08, -0.08, 0.5, gold, 10);
    });
  scene.add({ outlines: [turnedBox(x, y, SCALE_ARM * 2, 0.6, angle)], rise: 1.1, draw });
}
