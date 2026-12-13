/**
 * tundra-placement
 * Plantes de la toundra du monde, bloc de décor par bloc de décor. La toundra reste rase : les plantes ne poussent
 * que sur le sol vert (pas sur les plaques blanches de neige, voir `services/tundra-ground.ts`), par petites plaques
 * séparées de grandes zones nues. Chaque plante choisit une variante figée, une taille et un sens (miroir),
 * toujours les mêmes pour un bloc.
 */
import { fractalNoise, randomAt } from '../../core/utils/math.util.js';
import { SNOWY_GROUND, tundraSnowCoverAt } from '../../services/tundra-ground.js';
import { TUNDRA_VARIANT_COUNT, TundraMotif, drawTundraMotif } from './tundra-motifs.js';
import { tundraTonesForCurrentStyle } from './tundra-tones.js';

/** Taille d'un bloc de décor, en unités de dessin. */
const BLOCK_UNITS = 16;
/** Taille des plaques de plantes, en blocs. */
const PLANT_NOISE_SCALE = 4;
const PLANT_NOISE_SEED = 616;
/** Sous ce seuil du bruit, la toundra est nue (sauf une plante isolée de temps en temps). */
const BARE_THRESHOLD = 0.58;
/** Chance d'une plante isolée dans une zone nue, puis d'une plante dans une plaque. */
const STRAY_PLANT_CHANCE = 0.04;
const PLANT_CHANCE = 0.45;
/** Parts des plantes, cumulées : laîche, puis pierres à lichens, puis linaigrette ; le reste est du saule nain. */
const SEDGE_SHARE = 0.38;
const STONES_SHARE_UP_TO = 0.62;
const COTTON_GRASS_SHARE_UP_TO = 0.8;
/** Taille d'une plante : la taille de la planche validée, puis de -15 % à +15 %. */
const PLANT_SCALE = 1.1;
const MIN_SIZE = 0.85;
const SIZE_SPREAD = 0.3;
/** Marge laissée à gauche et en haut du bloc pour le pied d'une plante, et étendue où il peut tomber. */
const LEFT_MARGIN = 3;
const TOP_MARGIN = 5;
const SPREAD = 10;
/** Graines des tirages d'un bloc. */
const PLACEMENT_SEEDS = { plant: 50, x: 51, y: 61, motif: 71, variant: 81, size: 91, mirror: 101 };

/** Le bloc porte-t-il une plante ? Jamais sur la neige, rarement hors des plaques de plantes. */
function hasPlant(blockX: number, blockY: number, blockSize: number, footX: number, footY: number) {
  const cellX = Math.floor((blockX + footX / BLOCK_UNITS) * blockSize),
    cellY = Math.floor((blockY + footY / BLOCK_UNITS) * blockSize);
  if (tundraSnowCoverAt(cellX, cellY) > SNOWY_GROUND) return false;
  const plants = fractalNoise(blockX / PLANT_NOISE_SCALE, blockY / PLANT_NOISE_SCALE, PLANT_NOISE_SEED),
    chance = plants < BARE_THRESHOLD ? STRAY_PLANT_CHANCE : PLANT_CHANCE;
  return randomAt(blockX, blockY, PLACEMENT_SEEDS.plant) < chance;
}

/** La plante du bloc. */
function choosePlant(blockX: number, blockY: number): TundraMotif {
  const draw = randomAt(blockX, blockY, PLACEMENT_SEEDS.motif);
  if (draw < SEDGE_SHARE) return 'windSedge';
  if (draw < STONES_SHARE_UP_TO) return 'lichenStones';
  if (draw < COTTON_GRASS_SHARE_UP_TO) return 'cottonGrass';
  return 'dwarfWillow';
}

/** Dessine les plantes du bloc de toundra (blockX, blockY), dont la taille est `blockSize` cases. */
export function drawTundraDecor(c: CanvasRenderingContext2D, blockX: number, blockY: number, blockSize: number) {
  const footX = LEFT_MARGIN + randomAt(blockX, blockY, PLACEMENT_SEEDS.x) * SPREAD,
    footY = TOP_MARGIN + randomAt(blockX, blockY, PLACEMENT_SEEDS.y) * SPREAD;
  if (!hasPlant(blockX, blockY, blockSize, footX, footY)) return;
  const variant = Math.floor(randomAt(blockX, blockY, PLACEMENT_SEEDS.variant) * TUNDRA_VARIANT_COUNT),
    size = PLANT_SCALE * (MIN_SIZE + randomAt(blockX, blockY, PLACEMENT_SEEDS.size) * SIZE_SPREAD),
    mirror = randomAt(blockX, blockY, PLACEMENT_SEEDS.mirror) < 0.5 ? -1 : 1;
  c.save();
  c.translate(blockX * BLOCK_UNITS + footX, blockY * BLOCK_UNITS + footY);
  c.scale(size * mirror, size);
  drawTundraMotif(c, choosePlant(blockX, blockY), variant, 0, 0, tundraTonesForCurrentStyle());
  c.restore();
}
