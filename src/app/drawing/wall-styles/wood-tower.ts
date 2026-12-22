/**
 * wood-tower
 * Les tours et la porte des murailles de bois, vues du dessus : plancher de planches, quatre gros poteaux, pieux ou
 * poutres ferrées tout autour, trappe avec son échelle.
 */
import { fadeColor, shadeColor } from '../plazas/plaza-colors.js';
import { polygonShape, rectangleAt } from '../plazas/plaza-geometry.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import type { QuayStrip } from '../quays/quay-strip.js';
import { quayMaterial } from '../quays/quay-tones.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { drawStake, layPlankFloor } from './stakes.js';
import {
  GATE_DEPTH,
  GATE_LENGTH,
  PASSAGE_DEPTH,
  PASSAGE_WIDTH,
  SHADOW_LENGTH,
  edgePassage,
  straightStrip,
} from './wall-design.js';

/** Couleurs d'une muraille de bois ; `hasIron` : poutres ferrées à la place des pieux. */
export interface WoodLook {
  ground: string;
  postColor: string;
  floorColors: string[];
  stakeColors: string[];
  hasIron?: boolean;
}

export const IRON_COLOR = '#8b9196';
/** Demi-côté d'une tour, en part du rayon demandé. */
const HALF_SIDE = 0.9;
const PLANK_WIDTH = 2;
const FLOOR_INSET = 0.8;
/** Poteaux d'angle et pieux du tour. */
const POST_RADIUS = 2.1;
const STAKE_RADIUS = 1.55;
const STAKE_SPACING = 2.95;
const STAKE_FROM_CORNER = 2.6;
/** Poutres d'une tour ferrée : largeur et débord ; ferrures : place en part du demi-côté, longueur et largeur. */
const BEAM_WIDTH = 2.4;
const BEAM_OVERHANG = 1.6;
const STRAP_PLACE = 0.45;
const STRAP_SIZE = [0.8, 2.8];
/** Trappe : place, taille et barreaux de l'échelle. */
const HATCH_PLACE = 1;
const HATCH_SIZE = [3.4, 3.8];
const LADDER_RUNGS = [-1, 0.2, 1.4];
/** Porte : poutres qui passent au-dessus de la rue, et taches de terre du passage. */
const LINTEL_DISTANCE = 7.6;
const LINTEL_SIZE = [10.4, 2.2];
const EARTH_SPOTS = 26;

/** Dessine une tour de bois carrée, centrée sur l'origine. */
export function drawWoodTower(pen: PlazaPen, look: WoodLook, radius: number) {
  const half = radius * HALF_SIDE,
    floor = straightStrip(pen, 2 * half, 2 * half),
    shape = polygonShape(rectangleAt(0, 0, 2 * half, 2 * half));
  pen.castShadow(shape, SHADOW_LENGTH);
  floor.fillGround(look.ground);
  layPlankFloor(floor, FLOOR_INSET, 2 * half - FLOOR_INSET, look.floorColors, PLANK_WIDTH);
  pen.shade(shape, pen.tones.ink, 0.22);
  if (look.hasIron) drawIronBoundBeams(floor, look, half);
  else drawStakesAround(floor, look, half);
  for (const x of [-half, half])
    for (const y of [-half, half]) {
      pen.drum(x, y, POST_RADIUS, quayMaterial(floor.tone(look.postColor)), 0.6, 1);
      if (look.hasIron) pen.ring(x, y, 1.6, 0.5, floor.tone(IRON_COLOR));
      pen.ring(x, y, 1.2, 0.24);
      pen.ring(x, y, 0.6, 0.2);
    }
  drawLadderHatch(floor);
}

/** Pieux serrés sur les quatre côtés, entre les poteaux. */
function drawStakesAround(floor: QuayStrip, look: WoodLook, half: number) {
  for (let along = STAKE_FROM_CORNER - half; along < half - STAKE_RADIUS; along += STAKE_SPACING) {
    const places: Point[] = [
      [along, -half],
      [along, half],
      [-half, along],
      [half, along],
    ];
    for (const [x, y] of places) drawStake(floor.pen, x, y, STAKE_RADIUS, floor.pickTone(look.stakeColors));
  }
}

/** Quatre grosses poutres, chacune tenue par deux ferrures. */
function drawIronBoundBeams(floor: QuayStrip, look: WoodLook, half: number) {
  const { pen } = floor,
    beamLength = 2 * half + BEAM_OVERHANG,
    iron = quayMaterial(floor.tone(IRON_COLOR)),
    beam = (x: number, y: number, width: number, height: number) => {
      const color = shadeColor(floor.tone(look.postColor), pen.jitter(0.08));
      pen.block(rectangleAt(x, y, width, height), quayMaterial(color), 0.45, 0.7);
    },
    [strapWidth, strapLength] = STRAP_SIZE;
  for (const side of [-half, half]) beam(0, side, beamLength, BEAM_WIDTH);
  for (const side of [-half, half]) beam(side, 0, BEAM_WIDTH, beamLength);
  for (const side of [-half, half])
    for (const place of [-half * STRAP_PLACE, half * STRAP_PLACE]) {
      pen.block(rectangleAt(place, side, strapWidth, strapLength), iron, 0.28);
      pen.block(rectangleAt(side, place, strapLength, strapWidth), iron, 0.28);
    }
}

/** Trappe ouverte sur l'échelle. */
function drawLadderHatch(floor: QuayStrip) {
  const { pen } = floor,
    [width, height] = HATCH_SIZE,
    outline = rectangleAt(HATCH_PLACE, HATCH_PLACE, width, height),
    rungColor = floor.tone('#c9a470');
  pen.fillPolygon(outline, floor.tone('#2b2018'));
  pen.outline(outline, 0.45);
  for (const rung of LADDER_RUNGS)
    pen.line([HATCH_PLACE - 1.5, HATCH_PLACE + rung], [HATCH_PLACE + 1.5, HATCH_PLACE + rung], 0.4, rungColor);
}

/** Corps de garde de bois : plancher ouvert sur un passage de terre, sous deux grosses poutres. */
export function drawWoodGatehouse(pen: PlazaPen, look: WoodLook) {
  const floor = straightStrip(pen, GATE_LENGTH, GATE_DEPTH),
    outline = rectangleAt(0, 0, GATE_LENGTH, GATE_DEPTH),
    earth = fadeColor(floor.tone('#7f6643'), 0.4);
  pen.castShadow(polygonShape(outline), SHADOW_LENGTH);
  floor.fillGround(look.ground);
  layPlankFloor(floor, 0.3, GATE_DEPTH - 0.3, look.floorColors, PLANK_WIDTH);
  pen.fillPolygon(rectangleAt(0, 0, PASSAGE_WIDTH, PASSAGE_DEPTH), floor.tone('#a58a62'));
  for (let i = 0; i < EARTH_SPOTS; i++)
    pen.fillDisc(pen.jitter(PASSAGE_WIDTH - 0.8), pen.jitter(GATE_DEPTH), 0.4 + pen.random() * 0.7, earth);
  edgePassage(pen);
  for (const y of [-LINTEL_DISTANCE, LINTEL_DISTANCE]) {
    pen.block(rectangleAt(0, y, LINTEL_SIZE[0], LINTEL_SIZE[1]), quayMaterial(floor.tone(look.postColor)), 0.5, 1.4);
    pen.line([-4.4, y - 0.2], [4.2, y + 0.1], 0.22, pen.tones.hatch);
  }
  pen.outline(outline, 0.8);
}
