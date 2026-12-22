/**
 * campsite
 * Ce qui entoure une tente : sol tassé, couchages, feu de camp dans son cercle de pierres et rondin pour s'asseoir.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { movedPoints, pointAround, roughRound, strokeBar } from '../hand-shapes.js';
import type { TradeHouseScene } from '../trade-house-scene.js';

/** Sol tassé : points de son bord, taches, traits dans la terre, et angles où pousse une touffe d'herbe. */
const GROUND_POINTS = 26;
const GROUND_STAINS = 7;
const GROUND_MARKS = 12;
const TUFT_ANGLES = [0.5, 1.6, 2.6, 4, 5.4];
/** Couchage : écart et largeur des rayures de la couverture. */
const BLANKET_STRIPE_STEP = 0.8;
const BLANKET_STRIPE = 0.36;
/** Feu : pierres du cercle, sens des bûches, et rayon de chaque flamme en part du cercle. */
const FIRE_STONES = 9;
const LOG_ANGLES = [0.4, 1.5, 2.7];
const FLAME_SHARES = [0.66, 0.45, 0.23];
const FLAME_POINTS = 14;

/** Ajoute un sol de terre tassée, ovale, avec des touffes d'herbe au bord. */
export function addTroddenGround(scene: TradeHouseScene, x: number, y: number, radiusX: number, radiusY: number) {
  const { pen, look } = scene;
  scene.addDetail(() => {
    const ground = roughRound(pen, x, y, radiusX, radiusY, GROUND_POINTS, 0.07);
    pen.fill(ground, look.earth);
    pen.inside(ground, () => drawGroundMarks(pen, x, y, radiusX, radiusY));
    ground.forEach((point, i) => {
      if (pen.chance(0.6))
        pen.stroke(point, ground[(i + 1) % GROUND_POINTS], pen.look.outlineWidth * 0.32, pen.ink(0.7), 0.05);
    });
    const grass = pen.look.isGrey ? pen.ink(0.7) : shiftTone(pen.look.leaf, -0.35);
    for (const angle of TUFT_ANGLES) {
      const tuftX = x + Math.cos(angle) * radiusX,
        tuftY = y + Math.sin(angle) * radiusY;
      for (const lean of [-0.35, 0, 0.35])
        pen.stroke([tuftX + lean * 0.6, tuftY + 0.3], [tuftX + lean * 1.7, tuftY - 0.8], 0.2, grass, 0.2);
    }
  });
}

function drawGroundMarks(pen: SacredPen, x: number, y: number, radiusX: number, radiusY: number) {
  for (let i = 0; i < GROUND_STAINS; i++) {
    const stainX = x + pen.random(-radiusX, radiusX),
      stainY = y + pen.random(-radiusY, radiusY);
    pen.fill(
      roughRound(pen, stainX, stainY, pen.random(0.8, 2), pen.random(0.4, 1), 9, 0.15),
      i % 2 ? pen.shade(0.09) : 'rgba(255,248,225,.1)',
    );
  }
  for (let i = 0; i < GROUND_MARKS; i++) {
    const markX = x + pen.random(-radiusX, radiusX) * 0.8,
      markY = y + pen.random(-radiusY, radiusY) * 0.8;
    pen.stroke([markX, markY], [markX + pen.random(0.3, 0.9), markY + pen.random(-0.1, 0.1)], 0.16, pen.ink(0.45), 0.2);
  }
}

/** Un couchage : son centre, son angle et ses côtés ; l'oreiller est à gauche. */
export interface BedrollPlace {
  x: number;
  y: number;
  angle: number;
  width: number;
  length: number;
}

/** Ajoute un couchage, sa couverture rayée et son oreiller. */
export function addBedroll(scene: TradeHouseScene, place: BedrollPlace, color: string) {
  const { pen, look } = scene,
    { x, y, angle, width, length } = place,
    bed = boxPoints(0, 0, length, width),
    pillowX = -length / 2 + 0.65,
    pillow = boxPoints(pillowX, 0, 1.1, width * 0.8);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.fill(bed, color);
      pen.inside(bed, () => {
        for (let stripeX = -length * 0.2; stripeX < length / 2; stripeX += BLANKET_STRIPE_STEP)
          pen.fill(boxPoints(stripeX, 0, BLANKET_STRIPE, width), shiftTone(color, -0.2));
        pen.stroke([-length * 0.1, -width * 0.3], [length * 0.3, width * 0.1], 0.5, pen.shade(0.14), 0.1);
        pen.stroke([-length * 0.1, 0.2], [length * 0.35, 0.4], 0.13, pen.ink(0.5), 0.1);
      });
      pen.outline(bed, pen.look.outlineWidth * 0.5);
      pen.castShadow(pillow, 0.2);
      pen.fill(pillow, shiftTone(look.sailCloth, 0.15));
      pen.stroke([pillowX, -width * 0.25], [pillowX + 0.05, width * 0.2], 0.13, pen.ink(0.5), 0.1);
      pen.outline(pillow, 0.24);
    });
  scene.add({ outlines: [movedPoints(bed, x, y, angle)], rise: 0.35, draw });
}

/** Ajoute un feu de camp et sa lueur. */
export function addCampfire(scene: TradeHouseScene, x: number, y: number, radius: number) {
  const { pen } = scene;
  scene.addDetail(() => {
    drawFireGlow(pen, x, y, radius);
    pen.fill(
      roughRound(pen, x, y, radius * 0.85, radius * 0.85, 14, 0.08),
      shiftTone(pen.look.isGrey ? '#5a5a58' : '#5a463a', 0),
    );
    for (let i = 0; i < FIRE_STONES; i++)
      drawStone(pen, pointAround(x, y, (i / FIRE_STONES) * TAU, radius), 0.56, 0.46);
    for (const angle of LOG_ANGLES) {
      const reach = radius * 0.68;
      strokeBar(
        pen,
        pointAround(x, y, angle, -reach),
        pointAround(x, y, angle, reach),
        0.42,
        shiftTone(pen.look.wood, -0.25),
        0.3,
      );
    }
    pen.accents.flames.forEach((color, i) => {
      const reach = radius * FLAME_SHARES[i],
        flame = Array.from({ length: FLAME_POINTS }, (_, point) =>
          pointAround(x, y, (point / FLAME_POINTS) * TAU + 0.2, reach * (point % 2 ? 0.62 : 1) * pen.random(0.9, 1.12)),
        );
      pen.fill(flame, color);
    });
  });
}

function drawFireGlow({ context, look }: SacredPen, x: number, y: number, radius: number) {
  const glow = context.createRadialGradient(x, y, 0, x, y, radius * 1.9),
    tint = look.isGrey ? '255,255,250' : '255,190,90';
  glow.addColorStop(0, `rgba(${tint},.5)`);
  glow.addColorStop(1, `rgba(${tint},0)`);
  context.fillStyle = glow;
  context.fillRect(x - radius * 2, y - radius * 2, radius * 4, radius * 4);
}

function drawStone(pen: SacredPen, [x, y]: Point, radiusX: number, radiusY: number) {
  const stone = roughRound(pen, x, y, radiusX, radiusY, 8, 0.14);
  pen.castShadow(stone, 0.4);
  pen.fill(stone, shiftTone(pen.look.stone, pen.random(-0.22, 0.08)));
  pen.disc(x - 0.12, y - 0.12, 0.18, shiftTone(pen.look.stone, 0.4), 6);
  pen.outline(stone, 0.26);
}

/** Ajoute un rondin où s'asseoir, son bout scié à droite. */
export function addSeatLog(scene: TradeHouseScene, x: number, y: number, angle: number) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    log = boxPoints(0, 0, 4.4, 1.15);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.fill(log, shiftTone(wood, 0.02));
      pen.detail([-1.8, -0.2], [1, -0.15], 1, 0.6);
      pen.detail([-0.8, 0.25], [1.7, 0.2], 1, 0.6);
      pen.shadeAcross(log, 0, 0, 4.4, 1.2, 1.2);
      pen.outline(log, outlineWidth * 0.6);
      pen.disc(2, 0, 0.42, shiftTone(wood, 0.45), 9);
      pen.disc(2, 0, 0.18, pen.ink(0.6), 7);
    });
  scene.add({ outlines: [movedPoints(boxPoints(0, 0, 4.4, 1.1), x, y, angle)], rise: 0.7, draw });
}
