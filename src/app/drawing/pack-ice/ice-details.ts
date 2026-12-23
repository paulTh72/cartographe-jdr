/**
 * ice-details
 * Ce qui se voit sur la glace : congères couchées par le vent, fissures parties du bord, réseau de fissures de la glace
 * craquelée, crevasses de la falaise et entailles des crêpes. Le dessin est déjà limité aux plaques.
 */
import {
  CRACKED_ICE,
  ICE_CLIFF,
  ICE_FLOES,
  PANCAKE_ICE,
  type PackIceLetter,
  RIDGED_ICE,
} from '../../models/terrain.model.js';
import { foldLine } from '../biomes/biome-brush.js';
import { mixColors } from '../biomes/biome-tones.js';
import { createVariantRandom, type VariantRandom } from '../grass/grass-brush.js';
import type { UnitBox } from '../marshes/marsh-ground.js';
import { smoothNoise } from '../marshes/marsh-water.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { brokenLine, contoursIn, forEachSpot, growBox, SegmentInk } from './ice-brush.js';
import type { IceLevel } from './ice-levels.js';
import type { IceSheet } from './ice-plates.js';
import { scatterSites, sharedEdges } from './ice-sites.js';
import type { IceShape } from './ice-shape.js';
import type { IceTones } from './ice-tones.js';

/** Congères et fissures proposées par bloc : plus grand, la glace est plus chargée. */
const DRIFTS_PER_BLOCK: Record<PackIceLetter, number> = {
  [ICE_FLOES]: 5,
  [PANCAKE_ICE]: 4,
  [CRACKED_ICE]: 7,
  [RIDGED_ICE]: 4,
  [ICE_CLIFF]: 5,
};
const CRACKS_PER_BLOCK: Record<PackIceLetter, number> = {
  [ICE_FLOES]: 2,
  [PANCAKE_ICE]: 0,
  [CRACKED_ICE]: 1,
  [RIDGED_ICE]: 1,
  [ICE_CLIFF]: 1,
};
/** Les congères vont par plaques : aucune sous ce bruit. */
const DRIFT_THRESHOLD = 0.5;
/** Une fissure part d'un point pris près du bord, et s'arrête avant l'autre bord. */
const CRACK_SEARCH_STEP = 0.8;
const CRACK_SEARCH_REACH = 9;
const CRACK_STOP_LEVEL = 0.5;
/** Longueur d'une fissure, en unités de décor : la plus courte, et ce que le hasard y ajoute. */
const SHORTEST_CRACK = 6;
const CRACK_LENGTH_RANGE = 13;
const MAX_BRANCHINGS = 2;
/** Réseau de la glace craquelée : écart entre deux fissures, et bruit sous lequel il s'efface. */
const NET_SPACING = 12;
const NET_THRESHOLD = 0.36;
const NET_POINT_GAP = 1.1;
/** Part d'encre dans les fissures du réseau, des plus fines aux plus marquées. */
const NET_INK_SHARES = [0.15, 0.4, 0.65];
const CREVASSES_PER_BLOCK = 2;
/** Au-delà de ce niveau, on est trop loin du front : pas de crevasse. */
const CREVASSE_MAX_LEVEL = 15;
/** Écart entre deux entailles du bourrelet d'une crêpe, en points de contour. */
const NOTCH_GAP = 6;
const SEEDS = { drift: 1601, driftPatch: 1605, crack: 1701, net: 1751, netFade: 1761, bend: 1771, crevasse: 1801 };

/** Dessine les détails des plaques qui touchent `box`. */
export function drawIceDetails(c: CanvasRenderingContext2D, { letter, shape, tones }: IceSheet, box: UnitBox) {
  // une fissure part parfois du bloc d'à côté
  const area = growBox(box, SHORTEST_CRACK + CRACK_LENGTH_RANGE);
  if (letter === PANCAKE_ICE) notchRims(c, shape, tones, box);
  if (letter === CRACKED_ICE) drawCrackNet(c, tones, area);
  drawDrifts(c, letter, shape.levelAt, tones, area);
  if (letter === ICE_CLIFF) drawCrevasses(c, shape.levelAt, tones, area);
  forEachSpot(area, CRACKS_PER_BLOCK[letter], SEEDS.crack, (x, y, randomFor) => {
    const random = createVariantRandom(1 + Math.floor(randomFor(2) * 1e6));
    startCrackAtEdge(c, shape.levelAt, tones, [x, y], random);
  });
}

/** Congères : un trait courbe et son ombre, ou sa neige, juste dessous. */
function drawDrifts(
  c: CanvasRenderingContext2D,
  letter: PackIceLetter,
  levelAt: IceLevel,
  tones: IceTones,
  area: UnitBox,
) {
  forEachSpot(area, DRIFTS_PER_BLOCK[letter], SEEDS.drift, (x, y, randomFor) => {
    const reach = 1.2 + randomFor(2) * 2.6;
    if (levelAt(x - reach, y) < 0.6 || levelAt(x + reach, y) < 0.6) return;
    if (smoothNoise(x / 9, y / 6, SEEDS.driftPatch) < DRIFT_THRESHOLD) return;
    foldLine(c, [x - reach, y + 0.25, x - reach * 0.1, y - 0.45, x + reach, y + 0.1], 0.2, tones.line, 0.75);
    const under = randomFor(3) < 0.5 ? tones.shade : tones.snow;
    foldLine(c, [x - reach * 0.8, y + 0.55, x, y + 0.05, x + reach * 0.9, y + 0.42], 0.34, under, 0.9);
  });
}

/** Cherche le bord de la plaque depuis `spot`, et fait partir de là une fissure vers l'intérieur. */
function startCrackAtEdge(
  c: CanvasRenderingContext2D,
  levelAt: IceLevel,
  tones: IceTones,
  spot: Point,
  random: VariantRandom,
) {
  if (levelAt(...spot) <= CRACK_STOP_LEVEL) return;
  const outward = random() * Math.PI * 2;
  let [x, y] = spot;
  for (let walked = 0; levelAt(x, y) > 0; walked += CRACK_SEARCH_STEP) {
    if (walked > CRACK_SEARCH_REACH) return;
    x += Math.cos(outward) * CRACK_SEARCH_STEP;
    y += Math.sin(outward) * CRACK_SEARCH_STEP;
  }
  const length = SHORTEST_CRACK + random() * CRACK_LENGTH_RANGE;
  drawCrack(
    c,
    levelAt,
    tones,
    { start: [x, y], angle: outward + Math.PI, length, width: 0.5 + random() * 0.3 },
    random,
  );
}

/** Une fissure à tracer. */
interface Crack {
  start: Point;
  angle: number;
  length: number;
  width: number;
}

/** Marche irrégulière qui s'affine, avec une branche ou deux, et un filet de neige sur son bord. */
function drawCrack(
  c: CanvasRenderingContext2D,
  levelAt: IceLevel,
  tones: IceTones,
  crack: Crack,
  random: VariantRandom,
  branching = 0,
) {
  const points: Point[] = [crack.start];
  let [x, y] = crack.start,
    { angle } = crack;
  for (let walked = 0; walked < crack.length; ) {
    const step = 1.6 + random() * 2.4;
    angle += (random() - 0.5) * 1.15;
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step * 0.8;
    walked += step;
    if (levelAt(x, y) < CRACK_STOP_LEVEL) break;
    points.push([x, y]);
  }
  if (points.length < 3) return;
  brokenLine(
    c,
    points.map(([pointX, pointY]): Point => [pointX + 0.22, pointY + 0.26]),
    crack.width * 1.1,
    tones.snow,
  );
  brokenLine(c, points, crack.width, tones.crack);
  if (branching >= MAX_BRANCHINGS || points.length < 4) return;
  const start = points[1 + Math.floor(random() * (points.length - 2))],
    turn = (random() < 0.5 ? -1 : 1) * (0.7 + random() * 0.6),
    branch = { start, angle: angle + turn, length: crack.length * 0.5, width: crack.width * 0.62 };
  drawCrack(c, levelAt, tones, branch, random, branching + 1);
}

/** Fissures fines qui découpent la glace craquelée en dalles. */
function drawCrackNet(c: CanvasRenderingContext2D, tones: IceTones, area: UnitBox) {
  const snow = new SegmentInk(),
    inks = new Map(NET_INK_SHARES.map((share) => [share, new SegmentInk()]));
  for (const [start, end] of sharedEdges(scatterSites(area, NET_SPACING, SEEDS.net, 0.2), NET_SPACING)) {
    const strength = smoothNoise((start[0] + end[0]) / 24, (start[1] + end[1]) / 24, SEEDS.netFade) - NET_THRESHOLD;
    if (strength < 0) continue;
    const points = bendLine(start, end),
      width = 0.12 + 0.95 * strength;
    addNetLine(snow, points, 0.22, width * 1.3);
    addNetLine(
      inks.get(NET_INK_SHARES[Math.min(NET_INK_SHARES.length - 1, Math.floor(strength * 8))]),
      points,
      0,
      width,
    );
  }
  snow.stroke(c, tones.snow);
  for (const [share, ink] of inks) ink.stroke(c, mixColors(tones.line, tones.ink, share));
}

/** Un segment droit, tordu par un bruit : les fissures voisines se rejoignent encore à leurs bouts. */
function bendLine(start: Point, end: Point): Point[] {
  const pieces = Math.max(2, Math.round(Math.hypot(end[0] - start[0], end[1] - start[1]) / NET_POINT_GAP));
  return Array.from({ length: pieces + 1 }, (_, i): Point => {
    const x = start[0] + ((end[0] - start[0]) * i) / pieces,
      y = start[1] + ((end[1] - start[1]) * i) / pieces;
    return [
      x + (smoothNoise(x / 2.6, y / 2.6, SEEDS.bend) - 0.5) * 2.8,
      y + (smoothNoise(x / 2.6, y / 2.6, SEEDS.bend + 1) - 0.5) * 2.8,
    ];
  });
}

/** Ajoute à l'encre un trait décalé de `shift`, un peu plus fin en son milieu. */
function addNetLine(ink: SegmentInk, points: Point[], shift: number, width: number) {
  for (let i = 1; i < points.length; i++)
    ink.add(
      [points[i - 1][0] + shift, points[i - 1][1] + shift],
      [points[i][0] + shift, points[i][1] + shift],
      width * (0.65 + 0.6 * Math.abs(i / points.length - 0.5)),
    );
}

/** Crevasses couchées, parallèles au front de la falaise : un creux bleu, son ombre en haut, sa neige en bas. */
function drawCrevasses(c: CanvasRenderingContext2D, levelAt: IceLevel, tones: IceTones, area: UnitBox) {
  forEachSpot(area, CREVASSES_PER_BLOCK, SEEDS.crevasse, (x, y, randomFor) => {
    const reach = 2.5 + randomFor(2) * 4.5,
      bend = (randomFor(3) - 0.5) * 1.4;
    if ([-reach, 0, reach].some((shift) => levelAt(x + shift, y) < 1.4)) return;
    if (levelAt(x, y) > CREVASSE_MAX_LEVEL) return;
    foldLine(c, [x - reach, y + 0.4, x, y + bend + 0.5, x + reach, y + 0.5], 0.75, tones.snow);
    foldLine(c, [x - reach, y, x, y + bend, x + reach, y + 0.1], 0.62, tones.side);
    foldLine(c, [x - reach, y - 0.12, x, y + bend - 0.16, x + reach, y], 0.3, tones.ink, 0.85);
  });
}

/** Petites entailles du bourrelet des crêpes, du bord vers le milieu. */
function notchRims(c: CanvasRenderingContext2D, shape: IceShape, tones: IceTones, box: UnitBox) {
  for (const { points } of contoursIn(shape.plates, box))
    for (let i = 2; i < points.length; i += NOTCH_GAP) {
      const [x, y] = points[i],
        next = points[(i + 1) % points.length],
        length = Math.hypot(next[0] - x, next[1] - y) || 1,
        reach = 0.45 + smoothNoise(x, y, SEEDS.bend) * 0.4,
        inwardX = (-(next[1] - y) / length) * reach,
        inwardY = ((next[0] - x) / length) * reach;
      foldLine(c, [x, y, x + inwardX / 2 + 0.05, y + inwardY / 2, x + inwardX, y + inwardY], 0.13, tones.line, 0.8);
    }
}
