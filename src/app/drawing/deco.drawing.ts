/**
 * deco.drawing
 * Dessin des décors posés à la main, dans le style de la carte. Les arbres, les herbes et les plantes du désert et de
 * la savane reprennent les dessins des forêts et des biomes ; les autres décors ont les leurs (`decorations/`).
 */
import { activeMapStyle } from '../core/render-style.js';
import { appState } from '../core/state.js';
import type { DecorationType, PlacedDecoration } from '../models/deco.model.js';
import { type BiomeLetter, DESERT, drawBiomeModel, SAVANNA } from './biomes/biome-models.js';
import { drawCoralCluster } from './coral-cluster.js';
import {
  DECORATION_VARIANT_COUNT,
  type DecorationDesign,
  drawDecorationDesign,
} from './decorations/decoration-designs.js';
import type { TreeSpecies } from './forest/trees/tree-designs.js';
import { drawDesignImage, drawTree } from './forest/trees/tree-image.js';
import { drawGrassMotif, GRASS_VARIANT_COUNT, type GrassMotif } from './grass/grass-motifs.js';
import { grassTonesForCurrentStyle } from './grass/grass-tones.js';

/** Taille d'un arbre ou d'un nouveau décor de taille 1 : la même qu'un arbre moyen de la forêt. */
const DESIGN_SIZE = 8;
/** Échelle des plantes et des dunes de biome de taille 1. */
const BIOME_SCALE = 0.9;
/** Graines des dessins, celles de la planche validée : écart entre deux décors, puis entre deux modèles. */
const FIRST_DESIGN_SEED = 400;
const SEEDS_PER_DESIGN = 97;
const SEEDS_PER_VARIANT = 31;

const TREES: Partial<Record<DecorationType, TreeSpecies>> = {
  arbre: 'oak',
  sapin: 'pine',
  bouleau: 'birch',
  peuplier: 'poplar',
  feuillu: 'broadleaf',
  palmier: 'palm',
  fougere: 'treeFern',
};
/** L'ordre fixe la graine de chaque dessin : on n'ajoute qu'à la fin. */
const DESIGNS: [DecorationType, DecorationDesign][] = [
  ['buisson', 'bush'],
  ['rocher', 'rock'],
  ['souche', 'stump'],
  ['arbremort', 'deadTree'],
  ['cairn', 'standingStones'],
  ['ossements', 'bones'],
];
/** Herbes : leur dessin, puis son échelle à la taille 1 ; les roseaux, plus hauts, sont moins agrandis. */
const GRASSES: Partial<Record<DecorationType, [GrassMotif, number]>> = {
  herbes: ['lushTuft', 1.2],
  fleurs: ['floweringGrass', 1.2],
  roseaux: ['reeds', 0.8],
};
/** Plantes et dunes des biomes : le biome, puis ses modèles possibles. */
const BIOME_MODELS: Partial<Record<DecorationType, [BiomeLetter, number[]]>> = {
  dune: [DESERT, [0, 1]],
  cactus: [DESERT, [4]],
  acacia: [SAVANNA, [0, 1]],
  baobab: [SAVANNA, [2]],
};

/** Place prise par un décor de taille 1 autour de son pied, en unités de carte. */
export interface DecorationReach {
  side: number;
  above: number;
  below: number;
}

const TREE_REACH: DecorationReach = { side: 15, above: 30, below: 4 };
const DESIGN_REACH: DecorationReach = { side: 13, above: 18, below: 4 };
const LOW_REACH: DecorationReach = { side: 6, above: 10, below: 3 };
const REACHES: Partial<Record<DecorationType, DecorationReach>> = {
  arbremort: TREE_REACH,
  buisson: { side: 11, above: 11, below: 3 },
  dune: { side: 20, above: 11, below: 4 },
  cactus: { side: 13, above: 13, below: 4 },
  acacia: { side: 14, above: 15, below: 4 },
  baobab: { side: 14, above: 16, below: 4 },
  corail: { side: 11, above: 11, below: 6 },
};

/** Place prise par un décor de ce type et de cette taille autour de son pied. */
export function decorationReach(type: DecorationType, size: number): DecorationReach {
  const reach = REACHES[type] || (TREES[type] ? TREE_REACH : GRASSES[type] ? LOW_REACH : DESIGN_REACH);
  return { side: reach.side * size, above: reach.above * size, below: reach.below * size };
}

/** Dessine un décor posé ; son dernier nombre fixe toujours le même modèle et le même sens. */
export function drawDeco(c: CanvasRenderingContext2D, [type, x, y, size, look]: PlacedDecoration) {
  if (type === 'corail') {
    appState.iconRandomSeed = 1 + ((look * 1e6) | 0);
    drawCoralCluster(c, x, y, size);
    return;
  }
  // `look` a trois décimales : son rang choisit le modèle, sa dernière décimale (paire ou non) le sens
  const designChoice = Math.min(look, 0.999),
    mirrorChoice = Math.round(look * 1000) % 2,
    species = TREES[type],
    grass = GRASSES[type],
    biomeModel = BIOME_MODELS[type],
    mirrored = mirrorChoice > 0.5;
  if (species) drawTree(c, species, x, y, DESIGN_SIZE * size, { designChoice, mirrorChoice });
  else if (grass) drawGrass(c, grass[0], { x, y, scale: grass[1] * size, mirrored }, designChoice);
  else if (biomeModel) {
    const [biome, variants] = biomeModel,
      variant = variants[Math.floor(designChoice * variants.length)];
    drawBiomeModel(c, biome, { variant, x, y, scale: BIOME_SCALE * size, mirrored });
  } else drawDesign(c, type, { x, y, size: DESIGN_SIZE * size, mirrored }, designChoice);
}

/** Une touffe d'herbe, de fleurs ou de roseaux. */
function drawGrass(
  c: CanvasRenderingContext2D,
  motif: GrassMotif,
  place: { x: number; y: number; scale: number; mirrored: boolean },
  designChoice: number,
) {
  c.save();
  c.translate(place.x, place.y);
  c.scale(place.mirrored ? -place.scale : place.scale, place.scale);
  drawGrassMotif(c, motif, Math.floor(designChoice * GRASS_VARIANT_COUNT), 0, 0, grassTonesForCurrentStyle());
  c.restore();
}

/** Un des décors de `decorations/`, recopié depuis son image gardée en mémoire. */
function drawDesign(
  c: CanvasRenderingContext2D,
  type: DecorationType,
  place: { x: number; y: number; size: number; mirrored: boolean },
  designChoice: number,
) {
  const index = DESIGNS.findIndex(([designType]) => designType === type);
  if (index < 0) return;
  const design = DESIGNS[index][1],
    styleId = activeMapStyle.current.id,
    variant = Math.floor(designChoice * DECORATION_VARIANT_COUNT);
  drawDesignImage(
    c,
    [styleId, design, variant].join('/'),
    {
      draw: (pen, chosenVariant) => drawDecorationDesign(pen, styleId, design, chosenVariant),
      variant,
      seed: FIRST_DESIGN_SEED + index * SEEDS_PER_DESIGN + variant * SEEDS_PER_VARIANT,
    },
    place,
  );
}
