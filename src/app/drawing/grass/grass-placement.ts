/**
 * grass-placement
 * Herbes des prairies du monde, bloc de décor par bloc de décor : un bruit à grande échelle fait des zones
 * touffues et des zones nues ; près de l'eau (mer, lac, rivière) l'herbe est toujours là, avec des joncs.
 * Le réglage « Herbes des plaines » de la carte ne garde qu'une part des touffes,
 * dans les prairies comme dans les marais, où elles se posent entre les mares, avec quelques joncs.
 * Chaque touffe choisit une variante figée, une taille et un sens (miroir), toujours les mêmes pour un bloc.
 */
import { appState } from '../../core/state.js';
import { fractalNoise, randomAt } from '../../core/utils/math.util.js';
import { currentMapLayout, MAX_GRASS_AMOUNT } from '../../models/layout.model.js';
import { isWater } from '../../models/terrain.model.js';
import { GRASS_VARIANT_COUNT, GrassMotif, drawGrassMotif } from './grass-motifs.js';
import { grassTonesForCurrentStyle } from './grass-tones.js';

/** Taille d'un bloc de décor, en unités de dessin. */
const BLOCK_UNITS = 16;
/** Taille des zones touffues et des zones nues, en blocs : plus grand, plus larges sont les plaques. */
const CLUMP_NOISE_SCALE = 5;
const CLUMP_NOISE_SEED = 515;
/** Sous ce seuil du bruit, la prairie reste nue ; au-dessus du second, elle est la plus touffue. */
const BARE_THRESHOLD = 0.47;
const LUSH_THRESHOLD = 0.62;
/** Dans une zone nue, une touffe isolée de temps en temps, pour ne pas faire de trou parfait. */
const STRAY_TUFT_CHANCE = 0.05;
/** Touffes au plus dans un bloc, et dans un bloc au bord de l'eau. */
const MAX_TUFTS_PER_BLOCK = 3;
const TUFTS_NEAR_WATER = 1;
/** Courbe du réglage « Herbes des plaines » : plus grand, moins il y a d'herbes aux petits niveaux. */
const GRASS_AMOUNT_CURVE = 1.8;
/** Distance à l'eau, en blocs, sous laquelle on est « au bord de l'eau ». */
const WATER_REACH = 1;
/**
 * Part des joncs au bord de l'eau ; ailleurs, part des graminées puis des herbes fleuries. Joncs et graminées
 * portent de hauts épis (les « quenouilles ») : au-delà de ces parts, on ne voit plus qu'eux.
 */
const REEDS_SHARE_NEAR_WATER = 0.15;
const SEED_GRASS_SHARE = 0.1;
const FLOWERING_SHARE = 0.12;
/** Dans un marais : pieds des touffes entre les mares (en unités du bloc), écart permis autour, part des joncs. */
const MARSH_TUFT_SPOTS: [number, number][] = [
  [4, 13],
  [11, 7],
];
const MARSH_SPOT_JITTER = 3;
const REEDS_SHARE_IN_MARSH = 0.15;
/** Sous le premier seuil du bruit, un bloc de marais n'a que ses mares ; sous le second, une touffe au lieu de deux. */
const MARSH_BARE_THRESHOLD = 0.42;
const MARSH_SPARSE_THRESHOLD = 0.55;
/** Taille d'une touffe : la taille de la planche validée, puis de -15 % à +15 %. */
const GRASS_SCALE = 1.1;
const MIN_SIZE = 0.85;
const SIZE_SPREAD = 0.3;
/** Marge laissée au bord du bloc pour le pied d'une touffe. */
const BLOCK_MARGIN = 2;
/** Graines des tirages d'un bloc (position, herbe, variante, taille, sens, touffe gardée ou non). */
const PLACEMENT_SEEDS = { stray: 50, x: 51, y: 61, motif: 71, variant: 81, size: 91, mirror: 101, kept: 111 };

/** Blocs de décor que traverse une rivière, recalculés à chaque nouveau rendu. */
let riverBlocks: Set<string> | null = null;
let riverBlockSize = 0;

/** Oublie les blocs de rivière : à appeler avant de redessiner le terrain (les rivières ont pu bouger). */
export function forgetGrassRiverBlocks() {
  riverBlocks = null;
}

/** Les blocs de décor de taille `blockSize` (en cases) que traverse une rivière. */
function blocksCrossedByRivers(blockSize: number) {
  if (riverBlocks && riverBlockSize === blockSize) return riverBlocks;
  const blocks = new Set<string>(),
    blockPixels = blockSize * appState.cellSize;
  for (const path of appState.currentMap.paths || []) {
    if (path.t !== 'riviere' || !path.pts || path.pts.length < 2) continue;
    for (let i = 1; i < path.pts.length; i++) {
      const [ax, ay] = path.pts[i - 1],
        [bx, by] = path.pts[i],
        steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (blockPixels / 3)));
      for (let step = 0; step <= steps; step++) {
        const x = ax + ((bx - ax) * step) / steps,
          y = ay + ((by - ay) * step) / steps;
        blocks.add(Math.floor(x / blockPixels) + ',' + Math.floor(y / blockPixels));
      }
    }
  }
  riverBlocks = blocks;
  riverBlockSize = blockSize;
  return blocks;
}

/** Le bloc (blockX, blockY) touche-t-il la mer, un lac ou une rivière ? */
function isBlockNearWater(blockX: number, blockY: number, blockSize: number) {
  const map = appState.currentMap,
    rivers = blocksCrossedByRivers(blockSize);
  for (let dy = -WATER_REACH; dy <= WATER_REACH; dy++)
    for (let dx = -WATER_REACH; dx <= WATER_REACH; dx++) {
      if (rivers.has(blockX + dx + ',' + (blockY + dy))) return true;
      const cellX = Math.min(map.w - 1, Math.max(0, (blockX + dx) * blockSize)),
        cellY = Math.min(map.h - 1, Math.max(0, (blockY + dy) * blockSize));
      if (isWater(map.cells[cellY * map.w + cellX])) return true;
    }
  return false;
}

/** Nombre de touffes du bloc : aucune dans les zones nues, jusqu'à trois dans les zones touffues. */
function countTufts(blockX: number, blockY: number, nearWater: boolean) {
  if (nearWater) return TUFTS_NEAR_WATER;
  const clump = fractalNoise(blockX / CLUMP_NOISE_SCALE, blockY / CLUMP_NOISE_SCALE, CLUMP_NOISE_SEED);
  if (clump < BARE_THRESHOLD) return randomAt(blockX, blockY, PLACEMENT_SEEDS.stray) < STRAY_TUFT_CHANCE ? 1 : 0;
  const lushness = Math.min(1, (clump - BARE_THRESHOLD) / (LUSH_THRESHOLD - BARE_THRESHOLD));
  return 1 + Math.floor(lushness * (MAX_TUFTS_PER_BLOCK - 1) + 0.5);
}

/** Part des touffes que garde le réglage « Herbes des plaines » : aucune à 0, toutes au maximum. */
function keptTuftsShare() {
  return (currentMapLayout().grassAmount / MAX_GRASS_AMOUNT) ** GRASS_AMOUNT_CURVE;
}

/** La touffe `tuft` est-elle gardée ? Tirage propre à la touffe : monter le réglage n'en déplace aucune. */
function isTuftKept(blockX: number, blockY: number, tuft: number, keptShare: number) {
  return randomAt(blockX, blockY, PLACEMENT_SEEDS.kept + tuft) < keptShare;
}

/** L'herbe de la touffe `tuft` du bloc : joncs au bord de l'eau, sinon touffe, graminées ou fleurs. */
function chooseMotif(blockX: number, blockY: number, tuft: number, nearWater: boolean): GrassMotif {
  const draw = randomAt(blockX, blockY, PLACEMENT_SEEDS.motif + tuft);
  if (nearWater && draw < REEDS_SHARE_NEAR_WATER) return 'reeds';
  const other = nearWater ? (draw - REEDS_SHARE_NEAR_WATER) / (1 - REEDS_SHARE_NEAR_WATER) : draw;
  if (other < FLOWERING_SHARE) return 'floweringGrass';
  if (other < FLOWERING_SHARE + SEED_GRASS_SHARE) return 'seedGrass';
  return 'lushTuft';
}

/** Une touffe à dessiner : son rang dans le bloc, son pied, son herbe. */
interface PlacedTuft {
  tuft: number;
  x: number;
  y: number;
  motif: GrassMotif;
}

/** Dessine les touffes d'un bloc, de haut en bas pour que celles de devant cachent celles de derrière. */
function drawPlacedTufts(c: CanvasRenderingContext2D, blockX: number, blockY: number, tufts: PlacedTuft[]) {
  const tones = grassTonesForCurrentStyle();
  for (const { tuft, x, y, motif } of tufts.sort((first, second) => first.y - second.y)) {
    const variant = Math.floor(randomAt(blockX, blockY, PLACEMENT_SEEDS.variant + tuft) * GRASS_VARIANT_COUNT),
      size = GRASS_SCALE * (MIN_SIZE + randomAt(blockX, blockY, PLACEMENT_SEEDS.size + tuft) * SIZE_SPREAD),
      mirror = randomAt(blockX, blockY, PLACEMENT_SEEDS.mirror + tuft) < 0.5 ? -1 : 1;
    c.save();
    c.translate(x, y);
    c.scale(size * mirror, size);
    drawGrassMotif(c, motif, variant, 0, 0, tones);
    c.restore();
  }
}

/** Dessine les herbes du bloc de prairie (blockX, blockY), dont la taille est `blockSize` cases. */
export function drawMeadowGrass(c: CanvasRenderingContext2D, blockX: number, blockY: number, blockSize: number) {
  const keptShare = keptTuftsShare();
  if (!keptShare) return;
  const nearWater = isBlockNearWater(blockX, blockY, blockSize),
    spread = BLOCK_UNITS - BLOCK_MARGIN * 2,
    tufts: PlacedTuft[] = [];
  for (let tuft = 0; tuft < countTufts(blockX, blockY, nearWater); tuft++) {
    if (!isTuftKept(blockX, blockY, tuft, keptShare)) continue;
    tufts.push({
      tuft,
      x: blockX * BLOCK_UNITS + BLOCK_MARGIN + randomAt(blockX, blockY, PLACEMENT_SEEDS.x + tuft) * spread,
      y: blockY * BLOCK_UNITS + BLOCK_MARGIN * 2 + randomAt(blockX, blockY, PLACEMENT_SEEDS.y + tuft) * spread,
      motif: chooseMotif(blockX, blockY, tuft, nearWater),
    });
  }
  drawPlacedTufts(c, blockX, blockY, tufts);
}

/** Dessine les herbes d'un bloc de marais : aucune, une ou deux touffes entre les mares, parfois des joncs. */
export function drawMarshGrass(c: CanvasRenderingContext2D, blockX: number, blockY: number) {
  const keptShare = keptTuftsShare(),
    clump = fractalNoise(blockX / CLUMP_NOISE_SCALE, blockY / CLUMP_NOISE_SCALE, CLUMP_NOISE_SEED),
    spots = MARSH_TUFT_SPOTS.slice(0, clump < MARSH_BARE_THRESHOLD ? 0 : clump < MARSH_SPARSE_THRESHOLD ? 1 : 2),
    tufts = spots.map(([spotX, spotY], tuft): PlacedTuft => {
      const jitterX = (randomAt(blockX, blockY, PLACEMENT_SEEDS.x + tuft) - 0.5) * MARSH_SPOT_JITTER,
        jitterY = (randomAt(blockX, blockY, PLACEMENT_SEEDS.y + tuft) - 0.5) * MARSH_SPOT_JITTER,
        reeds = randomAt(blockX, blockY, PLACEMENT_SEEDS.motif + tuft) < REEDS_SHARE_IN_MARSH;
      return {
        tuft,
        x: blockX * BLOCK_UNITS + spotX + jitterX,
        y: blockY * BLOCK_UNITS + spotY + jitterY,
        motif: reeds ? 'reeds' : 'lushTuft',
      };
    });
  drawPlacedTufts(
    c,
    blockX,
    blockY,
    tufts.filter(({ tuft }) => isTuftKept(blockX, blockY, tuft, keptShare)),
  );
}
