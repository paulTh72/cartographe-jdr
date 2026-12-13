/**
 * tundra-placement
 * Décor de la toundra du monde, bloc de décor par bloc de décor. Deux bruits à grande échelle décident de tout :
 * l'un fait des plaques de neige (une grosse congère, parfois une petite devant), l'autre des plaques de plantes
 * (laîche, pierres à lichens, linaigrette, saule nain) et de grandes zones nues, pour que la toundra reste rase.
 * Chaque motif choisit une variante figée, une taille et un sens (miroir), toujours les mêmes pour un bloc.
 */
import { fractalNoise, randomAt } from '../../core/utils/math.util.js';
import { TUNDRA_VARIANT_COUNT, TundraMotif, drawTundraMotif } from './tundra-motifs.js';
import { tundraTonesForCurrentStyle } from './tundra-tones.js';

/** Taille d'un bloc de décor, en unités de dessin. */
const BLOCK_UNITS = 16;
/** Taille des plaques de plantes et des plaques de neige, en blocs. */
const PLANT_NOISE_SCALE = 4;
const PLANT_NOISE_SEED = 616;
const SNOW_NOISE_SCALE = 3;
const SNOW_NOISE_SEED = 727;
/** Au-dessus de ce seuil, le bloc est dans une plaque de neige ; au-dessus du second, il peut y avoir deux congères. */
const SNOW_THRESHOLD = 0.6;
const DEEP_SNOW_THRESHOLD = 0.68;
/** Dans une plaque de neige, part des blocs qui ont une congère, puis une petite de plus. */
const SNOW_DRIFT_CHANCE = 0.75;
const SECOND_DRIFT_CHANCE = 0.5;
/** Sous ce seuil du bruit des plantes, la toundra est nue ; au-dessus du second, elle est la plus fournie. */
const BARE_THRESHOLD = 0.5;
const LUSH_THRESHOLD = 0.66;
/** Chance d'une plante isolée dans une zone nue, d'une plante dans une zone moyenne, d'une seconde dans une zone fournie. */
const STRAY_PLANT_CHANCE = 0.06;
const PLANT_CHANCE = 0.6;
const SECOND_PLANT_CHANCE = 0.3;
/** Parts des plantes, cumulées : laîche, puis pierres à lichens, puis linaigrette ; le reste est du saule nain. */
const SEDGE_SHARE = 0.38;
const STONES_SHARE_UP_TO = 0.62;
const COTTON_GRASS_SHARE_UP_TO = 0.8;
/** Taille d'une plante, d'une grosse congère et d'une petite, puis de -15 % à +15 %. */
const PLANT_SCALE = 1.1;
const BIG_DRIFT_SCALE = 1.7;
const SMALL_DRIFT_SCALE = 1.2;
const MIN_SIZE = 0.85;
const SIZE_SPREAD = 0.3;
/** Graines des tirages d'un bloc. */
const PLACEMENT_SEEDS = {
  snowDrift: 40,
  secondDrift: 41,
  plant: 50,
  secondPlant: 52,
  x: 51,
  y: 61,
  motif: 71,
  variant: 81,
  size: 91,
  mirror: 101,
};

/** Un motif à dessiner : son rang dans le bloc, son pied, sa taille avant variation. */
interface PlacedMotif {
  rank: number;
  motif: TundraMotif;
  x: number;
  y: number;
  scale: number;
}

/** Les congères d'un bloc de neige : une grosse au milieu, parfois une petite devant. */
function placeSnowDrifts(blockX: number, blockY: number, snow: number): PlacedMotif[] {
  if (randomAt(blockX, blockY, PLACEMENT_SEEDS.snowDrift) >= SNOW_DRIFT_CHANCE) return [];
  const left = blockX * BLOCK_UNITS,
    top = blockY * BLOCK_UNITS;
  const drifts: PlacedMotif[] = [
    {
      rank: 0,
      motif: 'snowPatch',
      x: left + 6 + randomAt(blockX, blockY, PLACEMENT_SEEDS.x) * 4,
      y: top + 6 + randomAt(blockX, blockY, PLACEMENT_SEEDS.y) * 5,
      scale: BIG_DRIFT_SCALE,
    },
  ];
  if (snow > DEEP_SNOW_THRESHOLD && randomAt(blockX, blockY, PLACEMENT_SEEDS.secondDrift) < SECOND_DRIFT_CHANCE)
    drifts.push({
      rank: 1,
      motif: 'snowPatch',
      x: left + 4 + randomAt(blockX, blockY, PLACEMENT_SEEDS.x + 1) * 8,
      y: top + 13 + randomAt(blockX, blockY, PLACEMENT_SEEDS.y + 1) * 2,
      scale: SMALL_DRIFT_SCALE,
    });
  return drifts;
}

/** Nombre de plantes du bloc : souvent aucune, une dans les zones moyennes, parfois deux dans les plus fournies. */
function countPlants(blockX: number, blockY: number) {
  const plants = fractalNoise(blockX / PLANT_NOISE_SCALE, blockY / PLANT_NOISE_SCALE, PLANT_NOISE_SEED),
    draw = randomAt(blockX, blockY, PLACEMENT_SEEDS.plant);
  if (plants < BARE_THRESHOLD) return draw < STRAY_PLANT_CHANCE ? 1 : 0;
  if (plants < LUSH_THRESHOLD) return draw < PLANT_CHANCE ? 1 : 0;
  return randomAt(blockX, blockY, PLACEMENT_SEEDS.secondPlant) < SECOND_PLANT_CHANCE ? 2 : 1;
}

/** La plante de rang `rank` du bloc. */
function choosePlant(blockX: number, blockY: number, rank: number): TundraMotif {
  const draw = randomAt(blockX, blockY, PLACEMENT_SEEDS.motif + rank);
  if (draw < SEDGE_SHARE) return 'windSedge';
  if (draw < STONES_SHARE_UP_TO) return 'lichenStones';
  if (draw < COTTON_GRASS_SHARE_UP_TO) return 'cottonGrass';
  return 'dwarfWillow';
}

/** Les plantes d'un bloc sans neige, posées n'importe où dans le bloc. */
function placePlants(blockX: number, blockY: number): PlacedMotif[] {
  const plants: PlacedMotif[] = [];
  for (let rank = 0; rank < countPlants(blockX, blockY); rank++)
    plants.push({
      rank,
      motif: choosePlant(blockX, blockY, rank),
      x: blockX * BLOCK_UNITS + 3 + randomAt(blockX, blockY, PLACEMENT_SEEDS.x + rank) * 10,
      y: blockY * BLOCK_UNITS + 5 + randomAt(blockX, blockY, PLACEMENT_SEEDS.y + rank) * 10,
      scale: PLANT_SCALE,
    });
  return plants;
}

/** Dessine le décor du bloc de toundra (blockX, blockY) : des congères dans les plaques de neige, sinon des plantes. */
export function drawTundraDecor(c: CanvasRenderingContext2D, blockX: number, blockY: number) {
  const snow = fractalNoise(blockX / SNOW_NOISE_SCALE, blockY / SNOW_NOISE_SCALE, SNOW_NOISE_SEED),
    placed = snow > SNOW_THRESHOLD ? placeSnowDrifts(blockX, blockY, snow) : placePlants(blockX, blockY),
    tones = tundraTonesForCurrentStyle();
  // de haut en bas, pour que les motifs de devant cachent ceux de derrière
  for (const { rank, motif, x, y, scale } of placed.sort((first, second) => first.y - second.y)) {
    const variant = Math.floor(randomAt(blockX, blockY, PLACEMENT_SEEDS.variant + rank) * TUNDRA_VARIANT_COUNT),
      size = scale * (MIN_SIZE + randomAt(blockX, blockY, PLACEMENT_SEEDS.size + rank) * SIZE_SPREAD),
      mirror = randomAt(blockX, blockY, PLACEMENT_SEEDS.mirror + rank) < 0.5 ? -1 : 1;
    c.save();
    c.translate(x, y);
    c.scale(size * mirror, size);
    drawTundraMotif(c, motif, variant, 0, 0, tones);
    c.restore();
  }
}
