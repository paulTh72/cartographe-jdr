/**
 * biome-landmarks
 * Choisit les rares repères (modèles) à poser sur les biomes de la carte du monde.
 * Étapes :
 *   1. regrouper les blocs de décor voisins d'un même biome en zones ;
 *   2. dans chaque zone, suivre les règles de sa taille (biome-landmark-rules) : combien de repères, et lesquels ;
 *   3. leur chercher une place dans la zone, assez loin des autres repères, et ni sur une rivière, ni sur une
 *      route, ni sur un lieu ;
 *      un repère que toucherait une route se décale juste à côté (road-shift).
 * Tout suit des tirages fixés par la position : une même carte se dessine toujours pareil.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { BIOME_MODEL_SIZES, BiomeLetter, drawBiomeModel, isModeledBiome } from './biome-models.js';
import { findShiftOffRoad } from '../road-shift.js';
import { LANDMARK_RULES, LandmarkRule } from './biome-landmark-rules.js';

/** Un rectangle, en unités de dessin. */
export interface UnitBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Les points des routes qui passent dans un rectangle, ou tout près de lui (unités de dessin). */
export type RoadPointsIn = (box: UnitBox) => number[][];

/** Les blocs de décor de la carte : leur nombre et leur terrain (null : rien à y dessiner). */
export interface DecorBlocks {
  columns: number;
  rows: number;
  terrainAt: (blockX: number, blockY: number) => string | null;
  hasRiver: (blockX: number, blockY: number) => boolean;
  /** Un lieu (ville, ruine…) occupe-t-il le bloc ? */
  hasPlace: (blockX: number, blockY: number) => boolean;
  /** Où passent les routes et les sentiers. */
  roadPointsIn: RoadPointsIn;
}

/** Un repère posé : son bloc, son modèle, sa règle et son décalage au bord d'une route (unités de dessin). */
interface Landmark {
  biome: BiomeLetter;
  blockX: number;
  blockY: number;
  variant: number;
  rule: LandmarkRule;
  shift: [number, number];
}

type Block = [number, number];

/** Taille d'un bloc de décor, en unités de dessin. */
const BLOCK_UNITS = 16;
/** Pied d'un repère dans son bloc, et écart au hasard autour (les repères ne s'alignent pas). */
const FOOT_X = 8;
const FOOT_Y = 12;
const FOOT_SHIFT = 6;
/** La taille d'un repère varie d'autant autour de celle de sa règle. */
const SIZE_VARIATION = 0.12;
/** Taille du repère d'une vignette : le panache du volcan y tient tout juste. */
const SWATCH_SCALE = 1.1;
/** Débord d'un repère décalé autour de son bloc, en blocs : ce qu'il faut repeindre quand il apparaît ou disparaît. */
const REACH_BESIDE = 4;
const REACH_ABOVE = 5;
const REACH_BELOW = 3;
/** Graines des tirages. */
const SEEDS = { place: 301, variant: 302, x: 303, y: 304, size: 305, mirror: 306 };

/** Repères de la carte courante, rangés par bloc. */
let landmarksByBlock = new Map<string, Landmark>();
/** Vrai pendant le dessin d'une vignette, qui n'a pas de zones : un repère y est montré de loin en loin. */
let swatchDrawing = false;

const blockKey = (blockX: number, blockY: number) => `${blockX},${blockY}`;

/** Zones de biome : les blocs voisins (par un côté) de même terrain. */
function findBiomeZones(blocks: DecorBlocks) {
  const visited = new Set<string>(),
    zones: { biome: BiomeLetter; blocks: Block[] }[] = [];
  for (let startY = 0; startY < blocks.rows; startY++)
    for (let startX = 0; startX < blocks.columns; startX++) {
      const biome = blocks.terrainAt(startX, startY);
      if (!biome || !isModeledBiome(biome) || visited.has(blockKey(startX, startY))) continue;
      visited.add(blockKey(startX, startY));
      const zone: Block[] = [[startX, startY]];
      // la zone s'allonge pendant qu'on la parcourt, de voisin en voisin
      for (const [x, y] of zone)
        for (const [nextX, nextY] of [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ] as Block[]) {
          if (visited.has(blockKey(nextX, nextY)) || blocks.terrainAt(nextX, nextY) !== biome) continue;
          visited.add(blockKey(nextX, nextY));
          zone.push([nextX, nextY]);
        }
      zones.push({ biome, blocks: zone });
    }
  return zones;
}

/** Le repère tient-il dans son biome à cet endroit, sans rivière ni lieu dessous ? */
function fitsAt(blocks: DecorBlocks, biome: BiomeLetter, [blockX, blockY]: Block, rule: LandmarkRule) {
  for (let y = blockY - rule.above; y <= blockY; y++)
    for (let x = blockX - rule.beside; x <= blockX + rule.beside; x++)
      if (blocks.terrainAt(x, y) !== biome || blocks.hasRiver(x, y) || blocks.hasPlace(x, y)) return false;
  return true;
}

/** Les blocs entourés de leur biome d'abord, ceux du bord ensuite ; au hasard dans chaque groupe. */
function shuffleInnerFirst(blocks: DecorBlocks, zone: { biome: BiomeLetter; blocks: Block[] }) {
  const isInner = ([x, y]: Block) =>
    [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => blocks.terrainAt(x + dx, y + dy) === zone.biome));
  const ranks = new Map(
    zone.blocks.map((block) => [block, randomAt(block[0], block[1], SEEDS.place) + (isInner(block) ? 0 : 1)]),
  );
  zone.blocks.sort((first, second) => ranks.get(first) - ranks.get(second));
}

/** Pied et échelle du repère d'un bloc, tirés de sa position. */
function landmarkFooting(blockX: number, blockY: number, rule: LandmarkRule) {
  const shift = (seed: number) => (randomAt(blockX, blockY, seed) - 0.5) * FOOT_SHIFT;
  return {
    x: blockX * BLOCK_UNITS + FOOT_X + shift(SEEDS.x),
    y: blockY * BLOCK_UNITS + FOOT_Y + shift(SEEDS.y),
    scale: rule.scale * (1 + (randomAt(blockX, blockY, SEEDS.size) - 0.5) * 2 * SIZE_VARIATION),
  };
}

/** Le plus petit décalage qui écarte le repère des routes sans le sortir de son biome, ou null. */
function findLandmarkShift(blocks: DecorBlocks, landmark: Omit<Landmark, 'shift'>): [number, number] | null {
  const { biome, blockX, blockY, variant, rule } = landmark,
    { x, y, scale } = landmarkFooting(blockX, blockY, rule),
    [halfWidth, height] = BIOME_MODEL_SIZES[biome][variant];
  return findShiftOffRoad((shiftX, shiftY) => {
    const footX = x + shiftX,
      footY = y + shiftY,
      block: Block = [Math.floor(footX / BLOCK_UNITS), Math.floor(footY / BLOCK_UNITS)],
      box = {
        left: footX - halfWidth * scale,
        right: footX + halfWidth * scale,
        top: footY - height * scale,
        bottom: footY,
      };
    return fitsAt(blocks, biome, block, rule) && !blocks.roadPointsIn(box).length;
  });
}

/** Pose les repères d'une règle dans une zone, dont les blocs sont déjà rangés au hasard. */
function placeRule(
  blocks: DecorBlocks,
  zone: { biome: BiomeLetter; blocks: Block[] },
  rule: LandmarkRule,
  placed: Landmark[],
) {
  const size = zone.blocks.length;
  if (size < rule.minZone || size >= (rule.maxZone ?? Infinity)) return;
  let remaining = Math.min(rule.max, Math.max(1, Math.round(size / rule.blocksPerLandmark)));
  for (const block of zone.blocks) {
    if (!remaining) return;
    const [blockX, blockY] = block,
      isFree = placed.every(
        (other) =>
          Math.hypot(other.blockX - blockX, other.blockY - blockY) >= Math.max(rule.clearance, other.rule.clearance),
      );
    if (!isFree || !fitsAt(blocks, zone.biome, block, rule)) continue;
    const variant = rule.variants[Math.floor(randomAt(blockX, blockY, SEEDS.variant) * rule.variants.length)],
      shift = findLandmarkShift(blocks, { biome: zone.biome, blockX, blockY, variant, rule });
    if (!shift) continue;
    placed.push({ biome: zone.biome, blockX, blockY, variant, rule, shift });
    remaining--;
  }
}

/** Blocs des repères qui ont changé entre deux choix. */
function changedLandmarks(before: Map<string, Landmark>, after: Map<string, Landmark>) {
  const isSame = (first: Landmark, second?: Landmark) =>
    !!second &&
    first.biome === second.biome &&
    first.variant === second.variant &&
    first.rule === second.rule &&
    first.shift.join() === second.shift.join();
  return [
    ...[...before].filter(([key, landmark]) => !isSame(landmark, after.get(key))),
    ...[...after].filter(([key, landmark]) => !isSame(landmark, before.get(key))),
  ].map(([, landmark]) => landmark);
}

/**
 * Choisit de nouveau les repères de toute la carte (à appeler avant de peindre le décor). Renvoie les blocs à repeindre
 * parce qu'un repère y est apparu ou en a disparu : agrandir une zone peut en changer un hors du coup de pinceau.
 */
export function updateBiomeLandmarks(
  blocks: DecorBlocks,
): { left: number; top: number; right: number; bottom: number }[] {
  const placed: Landmark[] = [],
    zones = findBiomeZones(blocks);
  // les grandes zones choisissent d'abord
  zones.sort((first, second) => second.blocks.length - first.blocks.length);
  for (const zone of zones) {
    shuffleInnerFirst(blocks, zone);
    for (const rule of LANDMARK_RULES[zone.biome]) placeRule(blocks, zone, rule, placed);
  }
  const chosen = new Map(placed.map((landmark) => [blockKey(landmark.blockX, landmark.blockY), landmark])),
    changed = changedLandmarks(landmarksByBlock, chosen);
  landmarksByBlock = chosen;
  return changed.map(({ blockX, blockY }) => ({
    left: blockX - REACH_BESIDE,
    top: blockY - REACH_ABOVE,
    right: blockX + REACH_BESIDE,
    bottom: blockY + REACH_BELOW,
  }));
}

/** Vrai pendant le dessin d'une vignette. */
export const isSwatchDrawing = () => swatchDrawing;

/** Dessine `drawSwatch` comme une vignette : quelques repères à places fixes, sans tenir compte des zones. */
export function drawWithSwatchLandmarks(drawSwatch: () => void) {
  swatchDrawing = true;
  try {
    drawSwatch();
  } finally {
    swatchDrawing = false;
  }
}

/** Sur une vignette, un repère (le premier de la première règle) au milieu de chaque groupe de 4 × 3 blocs. */
function drawSwatchLandmark(c: CanvasRenderingContext2D, biome: BiomeLetter, blockX: number, blockY: number) {
  if (blockX % 4 !== 2 || blockY % 3 !== 2) return;
  const { variants } = LANDMARK_RULES[biome][0];
  drawBiomeModel(c, biome, {
    variant: variants[0],
    x: blockX * BLOCK_UNITS,
    y: blockY * BLOCK_UNITS + 5,
    scale: SWATCH_SCALE,
    mirrored: false,
  });
}

/** Dessine le repère du bloc (blockX, blockY) d'un biome, s'il en porte un. */
export function drawBiomeLandmark(c: CanvasRenderingContext2D, biome: BiomeLetter, blockX: number, blockY: number) {
  if (swatchDrawing) return drawSwatchLandmark(c, biome, blockX, blockY);
  const landmark = landmarksByBlock.get(blockKey(blockX, blockY));
  if (!landmark || landmark.biome !== biome) return;
  const { x, y, scale } = landmarkFooting(blockX, blockY, landmark.rule),
    [shiftX, shiftY] = landmark.shift;
  drawBiomeModel(c, biome, {
    variant: landmark.variant,
    x: x + shiftX,
    y: y + shiftY,
    scale,
    mirrored: randomAt(blockX, blockY, SEEDS.mirror) < 0.5,
  });
}
