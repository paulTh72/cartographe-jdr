/**
 * marsh-planting
 * Choisit les plantes d'un marais et leur place. Elles sont volontairement rares et groupées par bouquets : la terre
 * et l'eau restent bien visibles.
 * Étapes : dans chaque bloc de décor, chaque règle propose quelques places ; on garde celles qui ont la bonne
 * profondeur et le bon niveau d'eau ; entre deux plantes trop proches, celle de plus grande priorité gagne.
 * Tout suit la position : retoucher un bout de marais ne déplace pas les plantes plus loin.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { CYPRESS_SWAMP, MANGROVE, type MarshLetter, PEAT_BOG, REED_MARSH } from '../../models/terrain.model.js';
import { isTree, type MarshPlant, type MarshSpecies, variantCountOf } from './marsh-plants.js';
import type { MarshShape } from './marsh-shape.js';
import { smoothNoise } from './marsh-water.js';

/** Taille d'un bloc de décor, en unités de dessin. */
export const BLOCK_UNITS = 16;

/** Où et combien pousse une espèce. */
interface PlantingRule {
  species: MarshSpecies;
  /** Places proposées par bloc (une part de place est une chance d'en avoir une) : plus grand, plus de plantes. */
  spotsPerBlock: number;
  /** Distance minimale à une plante de la même espèce. */
  spacing: number;
  /** Niveaux d'eau où elle pousse, du plus sec au plus profond. */
  driest: number;
  wettest: number;
  size: number;
}

/** Niveaux d'eau courants : la terre ferme, et la pleine eau. */
const DRY = -20;
const OPEN_WATER = 20;

// prettier-ignore
const PLANTING_RULES: Record<MarshLetter, PlantingRule[]> = {
  [REED_MARSH]: [
    { species: 'reeds', spotsPerBlock: 2.8, spacing: 6.5, driest: -3, wettest: 0.5, size: 0.92 },
    { species: 'lilies', spotsPerBlock: 1.2, spacing: 11, driest: 1.3, wettest: OPEN_WATER, size: 0.8 },
    { species: 'tussock', spotsPerBlock: 0.45, spacing: 13, driest: DRY, wettest: -2, size: 0.85 },
  ],
  [PEAT_BOG]: [
    { species: 'pine', spotsPerBlock: 0.22, spacing: 16, driest: DRY, wettest: -1.6, size: 2.9 },
    { species: 'deadTree', spotsPerBlock: 0.07, spacing: 16, driest: DRY, wettest: -1.4, size: 3.8 },
    { species: 'mossHummock', spotsPerBlock: 0.4, spacing: 13, driest: DRY, wettest: -1.4, size: 0.9 },
    { species: 'cottonGrass', spotsPerBlock: 1.1, spacing: 11, driest: -3, wettest: -0.7, size: 0.9 },
    { species: 'heath', spotsPerBlock: 0.35, spacing: 11, driest: DRY, wettest: -1.4, size: 0.9 },
  ],
  [CYPRESS_SWAMP]: [
    { species: 'cypress', spotsPerBlock: 2, spacing: 14, driest: -2.4, wettest: 3, size: 5.4 },
    { species: 'deadTree', spotsPerBlock: 0.1, spacing: 16, driest: -2.4, wettest: 3, size: 4 },
    { species: 'tussock', spotsPerBlock: 0.35, spacing: 13, driest: DRY, wettest: -1.6, size: 0.8 },
    { species: 'duckweed', spotsPerBlock: 0.8, spacing: 13, driest: 1, wettest: OPEN_WATER, size: 0.9 },
    { species: 'lilies', spotsPerBlock: 0.4, spacing: 14, driest: 1.4, wettest: OPEN_WATER, size: 0.75 },
  ],
  [MANGROVE]: [
    { species: 'mangrove', spotsPerBlock: 1.9, spacing: 13, driest: -6, wettest: 0.8, size: 4.5 },
    { species: 'seedlings', spotsPerBlock: 0.45, spacing: 12, driest: -4, wettest: -0.5, size: 0.85 },
  ],
};
/** Distance minimale au bord du marais, pour un arbre puis pour une petite plante. */
const TREE_EDGE_DISTANCE = 2.5;
const PLANT_EDGE_DISTANCE = 2.5;
/** Entre deux espèces différentes, part du plus petit des deux écarts : plus grand, moins de plantes se touchent. */
const MIXED_SPACING_SHARE = 0.75;
/** Vues du dessus en biais, deux plantes l'une derrière l'autre se gênent plus vite que côte à côte. */
const DEPTH_STRETCH = 1.3;
/** Largeur des bouquets, et part du bruit laissée sans plantes. */
const GROVE_WIDTH = 19;
const CLEARING_THRESHOLD = 0.42;
/** Au-dessous de ce niveau d'eau, une plante a le pied au sec. */
const WET_FOOT_LEVEL = -0.5;
const SIZE_VARIATION = 0.12;
/** Graines des tirages, et écart entre celles de deux places d'un même bloc. */
const SEEDS = { presence: 401, x: 402, y: 403, priority: 404, variant: 405, size: 406, mirror: 407, grove: 408 };
const SEED_STEP = 13;

/** Une plante proposée, avec ce qui la départage de ses voisines. */
interface Candidate {
  plant: MarshPlant;
  spacing: number;
  priority: number;
}

const blockKey = (blockX: number, blockY: number) => `${blockX},${blockY}`;

/** Les plantes du marais `letter` dans les blocs donnés. */
export function plantMarsh(letter: MarshLetter, shape: MarshShape, blocks: [number, number][]): MarshPlant[] {
  const candidatesByBlock = new Map<string, Candidate[]>();
  for (const [blockX, blockY] of blocks)
    candidatesByBlock.set(blockKey(blockX, blockY), proposePlants(letter, shape, blockX, blockY));
  const plants: MarshPlant[] = [];
  for (const [blockX, blockY] of blocks) {
    const neighbors: Candidate[] = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        neighbors.push(...(candidatesByBlock.get(blockKey(blockX + dx, blockY + dy)) ?? []));
    for (const candidate of candidatesByBlock.get(blockKey(blockX, blockY)))
      if (!neighbors.some((other) => isCrowdedOut(candidate, other))) plants.push(candidate.plant);
  }
  return plants;
}

/** La plante cède-t-elle la place à `other`, plus prioritaire et trop proche ? */
function isCrowdedOut(candidate: Candidate, other: Candidate): boolean {
  if (other.priority <= candidate.priority) return false;
  const spacing =
      candidate.plant.species === other.plant.species
        ? candidate.spacing
        : Math.min(candidate.spacing, other.spacing) * MIXED_SPACING_SHARE,
    distance = Math.hypot(candidate.plant.x - other.plant.x, (candidate.plant.y - other.plant.y) * DEPTH_STRETCH);
  return distance < spacing;
}

/** Les places d'un bloc où une plante peut pousser. */
function proposePlants(letter: MarshLetter, shape: MarshShape, blockX: number, blockY: number): Candidate[] {
  const candidates: Candidate[] = [];
  PLANTING_RULES[letter].forEach((rule, ruleIndex) => {
    for (let spot = 0; spot < rule.spotsPerBlock; spot++) {
      const seedShift = (ruleIndex * 4 + spot) * SEED_STEP,
        draw = (seed: number) => randomAt(blockX, blockY, seed + seedShift);
      if (draw(SEEDS.presence) >= rule.spotsPerBlock - spot) continue;
      const x = (blockX + draw(SEEDS.x)) * BLOCK_UNITS,
        y = (blockY + draw(SEEDS.y)) * BLOCK_UNITS;
      if (!canGrowAt(shape, rule, ruleIndex, x, y)) continue;
      const plant: MarshPlant = {
        species: rule.species,
        variant: Math.floor(draw(SEEDS.variant) * variantCountOf(rule.species)),
        x,
        y,
        size: rule.size * (1 + (draw(SEEDS.size) - 0.5) * 2 * SIZE_VARIATION),
        mirrored: draw(SEEDS.mirror) < 0.5,
        isInWater: shape.waterAt(x, y) > WET_FOOT_LEVEL,
      };
      candidates.push({ plant, spacing: rule.spacing, priority: draw(SEEDS.priority) });
    }
  });
  return candidates;
}

/** Une plante de cette règle peut-elle pousser en (x, y) ? */
function canGrowAt(shape: MarshShape, rule: PlantingRule, ruleIndex: number, x: number, y: number): boolean {
  const water = shape.waterAt(x, y),
    edgeDistance = isTree(rule.species) ? TREE_EDGE_DISTANCE : PLANT_EDGE_DISTANCE;
  if (water < rule.driest || water > rule.wettest || shape.depthAt(x, y) < edgeDistance) return false;
  // chaque espèce a ses bouquets et ses clairières ; les plantes de pleine eau, déjà rares, vont partout
  const growsOnLand = rule.wettest < OPEN_WATER;
  return !growsOnLand || smoothNoise(x / GROVE_WIDTH, y / GROVE_WIDTH, SEEDS.grove + ruleIndex) > CLEARING_THRESHOLD;
}
