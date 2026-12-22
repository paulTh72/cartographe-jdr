/**
 * graves
 * Les tombes : une dalle gravée ou un tertre, avec sa stèle à la tête. Et la fosse ouverte, qui attend son cercueil.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { movedPoints, roughRound, strokeLine } from '../../trade-houses/hand-shapes.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';
import { bladeColor, drawFlowers } from './grave-ground.js';
import { addHeadstone, type HeadstoneOptions } from './headstones.js';

/** Place d'une dalle ou d'un tertre : son centre, sa taille et son sens. */
interface GravePlace {
  x: number;
  y: number;
  width: number;
  length: number;
  angle?: number;
}
interface SlabOptions {
  stone: number;
  hasCross?: boolean;
  isBroken?: boolean;
  hasFlowers?: boolean;
}
interface MoundOptions {
  /** Le tertre d'une vieille tombe, que l'herbe a recouvert. */
  isGrassy?: boolean;
  hasStoneRing?: boolean;
  hasFlowers?: boolean;
}

/** Longueurs d'ombre. */
const SLAB_RISE = 0.6;
const MOUND_RISE = 0.5;
const GRAVE_WIDTH = 2.5;
const GRAVE_LENGTH = 3.5;
const FLOWERS_PER_GRAVE = 4;
/** Pierres posées autour d'un tertre, et grains de terre ou brins d'herbe dessus. */
const RING_STONES = 14;
const MOUND_SPECKS = 11;
/** Plus petit que 1, le contour du tertre est un rectangle aux coins ronds plutôt qu'un œuf. */
const MOUND_ROUNDNESS = 0.55;

/** Une dalle de pierre, gravée d'une croix si on le veut. */
export function addSlab(
  scene: TradeHouseScene,
  { x, y, width, length, angle = 0 }: GravePlace,
  { stone, hasCross = true, isBroken, hasFlowers }: SlabOptions,
) {
  const { pen, look } = scene,
    color = shiftTone(look.graveyard.stones[stone], 0.02),
    outline = boxPoints(0, 0, width, length),
    inner = boxPoints(0, 0, width - 0.5, length - 0.5);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      pen.fill(outline, shiftTone(color, -0.22));
      pen.fill(inner, color);
      pen.inside(outline, () => {
        for (let i = 0; i < 4; i++) {
          const [stainX, stainY] = [pen.random(-width / 2, width / 2), pen.random(-length / 2, length / 2)];
          pen.fill(roughRound(pen, stainX, stainY, 0.6, 0.45, 9, 0.2), shiftTone(color, i % 2 ? -0.09 : 0.18));
        }
      });
      pen.shadeAcross(outline, 0, 0, width, length, 0.9);
      pen.outline(inner, pen.look.detailWidth * 0.7);
      if (hasCross) drawEngravedCross(pen, width, length, color);
      if (isBroken) drawSlabCrack(pen, width, length);
      pen.outline(outline, pen.look.outlineWidth * 0.6);
      if (hasFlowers) drawFlowers(scene, 0, length * 0.3, FLOWERS_PER_GRAVE, width * 0.3);
    });
  scene.add({ outlines: [movedPoints(outline, x, y, angle)], rise: SLAB_RISE, draw });
}

function drawEngravedCross(pen: SacredPen, width: number, length: number, color: string) {
  const armsY = -length * 0.1;
  for (const [thickness, tone, shrink] of [
    [0.52, pen.ink(0.8), 1],
    [0.2, shiftTone(color, 0.35), 0.9],
  ] as [number, string, number][]) {
    pen.stroke([0, -length * 0.3 * shrink], [0, length * 0.3 * shrink], thickness, tone, 0, 0.9);
    pen.stroke([-width * 0.27 * shrink, armsY], [width * 0.27 * shrink, armsY], thickness, tone, 0, 0.9);
  }
}

/** La cassure en dents de scie d'une vieille dalle. */
function drawSlabCrack(pen: SacredPen, width: number, length: number) {
  const crack: Point[] = [
    [-width / 2, length * 0.1],
    [-width * 0.24, length * 0.21],
    [-width * 0.08, length * 0.12],
    [width * 0.16, length * 0.27],
    [width * 0.3, length * 0.19],
    [width / 2, length * 0.31],
  ];
  strokeLine(pen, crack, 0.27);
  pen.detail(crack[3], [width * 0.1, length * 0.42], 1, 0.9);
}

/** Écarte une coordonnée de cercle (de -1 à 1) vers le bord du tertre. */
const moundReach = (coordinate: number, halfSize: number): number =>
  Math.sign(coordinate) * Math.abs(coordinate) ** MOUND_ROUNDNESS * halfSize;

/** Un tertre de terre bombée. */
export function addMound(
  scene: TradeHouseScene,
  { x, y, width, length, angle = 0 }: GravePlace,
  { isGrassy, hasStoneRing, hasFlowers }: MoundOptions = {},
) {
  const { pen, look } = scene,
    { grass, soil } = look.graveyard,
    color = isGrassy ? shiftTone(grass, -0.12) : soil,
    outline = roundPoints(0, 0, 1, 24).map(([dx, dy]): Point => [
      moundReach(dx, width / 2) * pen.random(0.94, 1.04),
      moundReach(dy, length / 2) * pen.random(0.96, 1.03),
    ]);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      const [lightX, lightY] = pen.light;
      pen.fill(outline, color);
      pen.inside(outline, () => {
        const top = roughRound(pen, lightX * 0.4, lightY * 0.6, width * 0.3, length * 0.33, 12, 0.12);
        pen.fill(top, shiftTone(color, 0.16));
        for (let i = 0; i < MOUND_SPECKS; i++) {
          const speck: Point = [pen.random(-width / 2, width / 2), pen.random(-length / 2, length / 2)];
          if (isGrassy) drawMoundBlade(pen, speck);
          else pen.fill(roughRound(pen, ...speck, 0.22, 0.17, 6, 0.2), shiftTone(color, i % 2 ? -0.25 : 0.3));
        }
        pen.shadeAcross(outline, 0, 0, width, length, 1.2);
      });
      pen.outline(outline, pen.look.outlineWidth * 0.5);
      if (hasStoneRing) drawStoneRing(scene, width, length);
      if (hasFlowers) drawFlowers(scene, 0, length * 0.12, FLOWERS_PER_GRAVE, width * 0.28);
    });
  scene.add({ outlines: [movedPoints(outline, x, y, angle)], rise: MOUND_RISE, draw });
}

const drawMoundBlade = (pen: SacredPen, [x, y]: Point) =>
  pen.stroke([x, y], [x + 0.1, y - 0.55], 0.17, bladeColor(pen, 0.3, pen.ink(0.55)), 0.2);

function drawStoneRing({ pen, look }: TradeHouseScene, width: number, length: number) {
  for (let i = 0; i < RING_STONES; i++) {
    const angle = (i / RING_STONES) * TAU,
      stoneX = moundReach(Math.cos(angle), width * 0.5),
      stoneY = moundReach(Math.sin(angle), length * 0.5),
      stone = roughRound(pen, stoneX, stoneY, 0.42, 0.36, 7, 0.15);
    pen.fill(stone, shiftTone(look.graveyard.stones[i % 3], 0.1));
    pen.outline(stone, 0.24);
  }
}

export interface GraveOptions extends HeadstoneOptions {
  length?: number;
  /** Sous la stèle : une dalle ou un tertre herbu ; sinon, ce que le style veut. */
  cover?: 'slab' | 'grass';
  hasBrokenSlab?: boolean;
  hasFlowers?: boolean;
}

/** Une tombe entière. (x, y) est le pied de sa stèle ; `rank` choisit la stèle et la pierre. */
export function addGrave(scene: TradeHouseScene, x: number, y: number, rank: number, options: GraveOptions = {}) {
  const { length = GRAVE_LENGTH, cover, hasBrokenSlab, hasFlowers, ...headstone } = options,
    { markers, isRustic } = scene.look.graveyard,
    place = { x, y: y + length / 2 + 0.05, width: GRAVE_WIDTH, length };
  if (cover === 'grass') addMound(scene, { ...place, y: place.y + 0.05 }, { isGrassy: true, hasFlowers });
  else if (isRustic && cover !== 'slab')
    addMound(scene, { ...place, y: place.y + 0.05 }, { hasStoneRing: rank % 2 === 0, hasFlowers });
  else addSlab(scene, place, { stone: rank % 3, isBroken: hasBrokenSlab, hasFlowers });
  addHeadstone(scene, x, y, markers[rank % markers.length], { stone: (rank + 1) % 3, ...headstone });
}

/** Petites tombes du cercle : leur taille, et la distance du centre à la dalle et au pied de la stèle. */
const SMALL_GRAVE = { width: 1.8, length: 2 };
const SMALL_HEADSTONE_SIZE = 0.72;

/** Une petite tombe tournée de `angle`, sa stèle vers le haut de son repère. */
export function addSmallGrave(scene: TradeHouseScene, [x, y]: Point, angle: number, rank: number) {
  const { markers, isRustic } = scene.look.graveyard,
    [[slabX, slabY], [footX, footY]] = movedPoints(
      [
        [0, 0.45],
        [0, -0.55],
      ],
      x,
      y,
      angle,
    ),
    place = { x: slabX, y: slabY, angle, ...SMALL_GRAVE };
  if (isRustic) addMound(scene, place);
  else addSlab(scene, place, { stone: (rank + 1) % 3, hasCross: false });
  addHeadstone(scene, footX, footY, markers[rank % markers.length], {
    size: SMALL_HEADSTONE_SIZE,
    angle,
    stone: rank % 3,
  });
}
