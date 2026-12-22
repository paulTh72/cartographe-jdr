/**
 * tree-designs
 * Les dessins des arbres de la forêt et de la jungle dans chaque style de carte, validés sur planche avec Paul.
 */
import {
  drawBrigandineBirch,
  drawBrigandineOak,
  drawBrigandinePoplar,
  drawBrigandineSpruce,
} from './brigandine-trees.js';
import { drawInkBirch, drawInkOak, drawInkPine, drawInkPoplar } from './ink-trees.js';
import { drawPaintedBirch, drawPaintedOak, drawPaintedPine, drawPaintedPoplar } from './painted-trees.js';
import { drawPirateBirch, drawPirateOak, drawPiratePine, drawPiratePoplar } from './pirate-trees.js';
import {
  drawBrigandineBroadleaf,
  drawInkBroadleaf,
  drawPaintedBroadleaf,
  drawPirateBroadleaf,
  drawWatercolorBroadleaf,
} from './jungle/broadleaf-trees.js';
import {
  drawBrigandinePalm,
  drawInkPalm,
  drawPaintedPalm,
  drawPiratePalm,
  drawWatercolorPalm,
} from './jungle/palm-trees.js';
import {
  drawBrigandineFern,
  drawInkFern,
  drawPaintedFern,
  drawPirateFern,
  drawWatercolorFern,
} from './jungle/tree-ferns.js';
import type { TreePen } from './tree-pen.js';
import {
  drawGoldenBirch,
  drawGreenBirch,
  drawWatercolorOak,
  drawWatercolorPine,
  drawWatercolorPoplar,
} from './watercolor-trees.js';

/** Essences des forêts. */
export type ForestSpecies = 'oak' | 'pine' | 'birch' | 'poplar';
/** Arbres de la jungle : grand feuillu, palmier, fougère arborescente. */
export type JungleSpecies = 'broadleaf' | 'palm' | 'treeFern';
export type TreeSpecies = ForestSpecies | JungleSpecies;

/** Un dessin d'arbre : `variant` choisit la silhouette, `seed` fixe ses détails tels qu'ils ont été validés. */
export interface TreeDesign {
  draw: (pen: TreePen, variant: number) => void;
  variant: number;
  seed: number;
}

/** Silhouettes de chaque arbre de forêt, puis de chaque arbre de la jungle. */
const FOREST_VARIANTS = [0, 1];
const JUNGLE_VARIANTS = [0, 1, 2];
/** Écart entre les graines de deux silhouettes. */
const SEEDS_PER_VARIANT = 31;
/** Première graine de chaque essence, et des arbres choisis parmi plusieurs propositions. */
const OAK_SEED = 5;
const PINE_SEED = 102;
const BIRCH_SEED = 199;
const POPLAR_SEED = 296;
const CHOSEN_SEED = -92;
const PALM_SEED = 1005;
const BROADLEAF_SEED = 1102;
const FERN_SEED = 1296;

/** Les silhouettes d'un même arbre de forêt ; `skippedSeeds` évite que deux dessins aient les mêmes détails. */
function createDesigns(draw: TreeDesign['draw'], firstSeed: number, skippedSeeds = 0): TreeDesign[] {
  return FOREST_VARIANTS.map((variant) => ({
    draw,
    variant,
    seed: firstSeed + (skippedSeeds + variant) * SEEDS_PER_VARIANT,
  }));
}

/** Les trois arbres de la jungle d'un style. */
function createJungleDesigns(draw: Record<JungleSpecies, TreeDesign['draw']>): Record<JungleSpecies, TreeDesign[]> {
  const designsFrom = (species: JungleSpecies, firstSeed: number) =>
    JUNGLE_VARIANTS.map((variant) => ({
      draw: draw[species],
      variant,
      seed: firstSeed + variant * SEEDS_PER_VARIANT,
    }));
  return {
    palm: designsFrom('palm', PALM_SEED),
    broadleaf: designsFrom('broadleaf', BROADLEAF_SEED),
    treeFern: designsFrom('treeFern', FERN_SEED),
  };
}

const WATERCOLOR_DESIGNS: Record<TreeSpecies, TreeDesign[]> = {
  oak: createDesigns(drawWatercolorOak, OAK_SEED),
  pine: createDesigns(drawWatercolorPine, CHOSEN_SEED),
  // autant de bouleaux dorés que de verts
  birch: [...createDesigns(drawGoldenBirch, CHOSEN_SEED), ...createDesigns(drawGreenBirch, CHOSEN_SEED, 2)],
  poplar: createDesigns(drawWatercolorPoplar, POPLAR_SEED),
  ...createJungleDesigns({
    palm: drawWatercolorPalm,
    broadleaf: drawWatercolorBroadleaf,
    treeFern: drawWatercolorFern,
  }),
};

const DESIGNS_BY_STYLE: Record<string, Record<TreeSpecies, TreeDesign[]>> = {
  aquarelle: WATERCOLOR_DESIGNS,
  brigandine: {
    oak: createDesigns(drawBrigandineOak, OAK_SEED),
    pine: createDesigns(drawBrigandineSpruce, CHOSEN_SEED),
    birch: createDesigns(drawBrigandineBirch, BIRCH_SEED),
    poplar: createDesigns(drawBrigandinePoplar, POPLAR_SEED),
    ...createJungleDesigns({
      palm: drawBrigandinePalm,
      broadleaf: drawBrigandineBroadleaf,
      treeFern: drawBrigandineFern,
    }),
  },
  dnd_encre: {
    oak: createDesigns(drawInkOak, OAK_SEED),
    pine: createDesigns(drawInkPine, PINE_SEED),
    birch: createDesigns(drawInkBirch, BIRCH_SEED),
    poplar: createDesigns(drawInkPoplar, POPLAR_SEED),
    ...createJungleDesigns({ palm: drawInkPalm, broadleaf: drawInkBroadleaf, treeFern: drawInkFern }),
  },
  dnd_atlas: {
    oak: createDesigns(drawPaintedOak, OAK_SEED),
    pine: createDesigns(drawPaintedPine, PINE_SEED),
    birch: createDesigns(drawPaintedBirch, BIRCH_SEED),
    poplar: createDesigns(drawPaintedPoplar, POPLAR_SEED),
    ...createJungleDesigns({ palm: drawPaintedPalm, broadleaf: drawPaintedBroadleaf, treeFern: drawPaintedFern }),
  },
  pirate: {
    oak: createDesigns(drawPirateOak, OAK_SEED),
    pine: createDesigns(drawPiratePine, PINE_SEED),
    birch: createDesigns(drawPirateBirch, BIRCH_SEED),
    poplar: createDesigns(drawPiratePoplar, POPLAR_SEED),
    ...createJungleDesigns({ palm: drawPiratePalm, broadleaf: drawPirateBroadleaf, treeFern: drawPirateFern }),
  },
};

/** Les dessins d'une essence dans un style ; un style sans dessins à lui prend ceux de l'aquarelle. */
export function treeDesignsOf(styleId: string, species: TreeSpecies): TreeDesign[] {
  return (DESIGNS_BY_STYLE[styleId] || WATERCOLOR_DESIGNS)[species];
}

/** Dans ce style, tous les arbres penchent sous le vent de mer : on ne les retourne pas. */
export function canMirrorTrees(styleId: string): boolean {
  return styleId !== 'pirate';
}
