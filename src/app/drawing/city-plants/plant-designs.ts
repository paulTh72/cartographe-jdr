/**
 * plant-designs
 * Les modèles d'arbres et de buissons de chaque style de carte, validés sur planche avec Paul.
 */
import { drawBrigandineSpruce } from './conifers/brigandine-spruce.js';
import { drawInkFir } from './conifers/ink-fir.js';
import { drawPirateConifer, drawWatercolorConifer } from './conifers/layered-conifers.js';
import { drawPaintedConifer } from './conifers/painted-conifer.js';
import {
  BROADLEAF_LAYOUTS,
  BUSH_LAYOUTS,
  type Clump,
  FRUIT_TREE_LAYOUTS,
  OPEN_LAYOUT,
} from './foliage/clump-layouts.js';
import { drawCrown } from './foliage/crown.js';
import { drawFlower, drawFruit, scatterOnClumps } from './foliage/fruits-and-flowers.js';
import type { PlantStyle } from './plant-palettes.js';
import type { PlantPen } from './plant-pen.js';
import { drawAutumnMaple } from './species/autumn-maple.js';
import { drawBareTree } from './species/bare-tree.js';
import { drawBirch } from './species/birch.js';
import { drawPalm } from './species/palm.js';
import { drawAgave, drawFernBush } from './species/rosettes.js';
import { drawLeafyBroadleaf, drawTuftedBroadleaf, drawWashedBroadleaf } from './species/watercolor-broadleaves.js';
import { drawWillow } from './species/willow.js';

/** Un modèle ; `seed` et `skippedNumbers` fixent ses détails tels qu'ils ont été validés. */
export interface PlantDesign {
  draw: (pen: PlantPen) => void;
  seed: number;
  /** Nombres de la suite à sauter avant de dessiner. */
  skippedNumbers?: number;
}

/** Les essences d'un style : feuillu, conifère, arbre fruitier, et l'arbre qui n'existe que dans ce style. */
export type TreeSpecies = 'broadleaf' | 'conifer' | 'fruitTree' | 'signature';
export type StyleTrees = Record<TreeSpecies, PlantDesign[]>;

/** Première graine de chaque plante, et écart entre les graines de deux modèles. */
const BROADLEAF_SEED = 5;
const CONIFER_SEED = 106;
const FRUIT_TREE_SEED = 207;
const SIGNATURE_SEED = 308;
const BUSH_SEED = 409;
const SEEDS_PER_VARIANT = 17;
/** Graines des dessins repris après la première planche. */
const TUFTED_BROADLEAF_SEED = 934;
const LEAFY_BROADLEAF_SEED = 987;
const WASHED_BROADLEAF_SEED = 1040;
const BRIGANDINE_SPRUCE_SEED = 987;
const INK_FIR_SEEDS = [1400, 1434];
/** Nombres à sauter avant chaque sapin de DnD peint. */
const PAINTED_CONIFER_SKIPS = [57, 49, 65];

/** Un arbre fruitier est à peine plus grand que ses touffes de base. */
const FRUIT_TREE_SCALE = 1.03;
/** Le troisième modèle d'arbre fruitier et de buisson porte des fleurs. */
const FLOWERING_VARIANT = 2;

const VARIANTS = [0, 1, 2];

/** Trois modèles d'une même plante. */
const createDesigns = (firstSeed: number, draw: (pen: PlantPen, variant: number) => void): PlantDesign[] =>
  VARIANTS.map((variant) => ({
    draw: (pen) => draw(pen, variant),
    seed: firstSeed + variant * SEEDS_PER_VARIANT,
  }));

/** Grand feuillu du style. */
const broadleaves = (style: PlantStyle) =>
  createDesigns(BROADLEAF_SEED, (pen, variant) => {
    const { broadleaf, otherBroadleaf } = pen.palette;
    drawCrown(pen, {
      style,
      clumps: BROADLEAF_LAYOUTS[variant],
      leafTones: variant === 1 ? otherBroadleaf : broadleaf,
      reach: 9.5,
      shadowDistance: 1.5,
      isOpen: variant === OPEN_LAYOUT,
    });
  });

/** Arbre fruitier du style : gros fruits, petits fruits, ou en fleurs. */
const fruitTrees = (style: PlantStyle) =>
  createDesigns(FRUIT_TREE_SEED, (pen, variant) => {
    const { fruitTree, fruit, blossom } = pen.palette,
      layout = FRUIT_TREE_LAYOUTS[variant],
      clumps = layout.map((clump) => clump.map((measure) => measure * FRUIT_TREE_SCALE) as Clump),
      isInked = style !== 'dnd_atlas';
    drawCrown(pen, { style, clumps, leafTones: fruitTree, reach: 8, shadowDistance: 1.5 });
    if (variant === FLOWERING_VARIANT) {
      const flowerCount = style === 'brigandine' ? 20 : 26;
      for (const spot of scatterOnClumps(pen, layout, flowerCount, 1.55)) drawFlower(pen, spot, 0.95, blossom, isInked);
      return;
    }
    const { count, gap, radius } = variant
      ? { count: 13, gap: 2.3, radius: 0.68 }
      : { count: 10, gap: 2.7, radius: 0.85 };
    for (const spot of scatterOnClumps(pen, layout, count, gap)) drawFruit(pen, spot, radius, fruit, isInked);
  });

/** Buisson du style : rond, à baies, ou en fleurs (à baies blanches en Brigandine). */
const bushes = (style: PlantStyle) =>
  createDesigns(BUSH_SEED, (pen, variant) => {
    const { bush, berry, bushFlower } = pen.palette,
      clumps = BUSH_LAYOUTS[variant],
      isInked = style !== 'dnd_atlas';
    drawCrown(pen, { style, clumps, leafTones: bush, reach: 5.5, shadowDistance: 1 });
    if (variant === 1)
      for (const spot of scatterOnClumps(pen, clumps, 7, 1.7)) drawFruit(pen, spot, 0.36, berry, isInked);
    if (variant !== FLOWERING_VARIANT) return;
    if (style === 'brigandine')
      for (const spot of scatterOnClumps(pen, clumps, 11, 1.5)) drawFruit(pen, spot, 0.5, bushFlower, isInked);
    else for (const spot of scatterOnClumps(pen, clumps, 14, 1.55)) drawFlower(pen, spot, 0.85, bushFlower, isInked);
  });

/** Les buissons d'un style, dont le troisième est une plante en rosette. */
const bushesWithRosette = (style: PlantStyle, draw: PlantDesign['draw']): PlantDesign[] => [
  ...bushes(style).slice(0, FLOWERING_VARIANT),
  { draw, seed: BUSH_SEED + FLOWERING_VARIANT * SEEDS_PER_VARIANT },
];

/** Arbres de chaque style. */
export const TREES_BY_STYLE: Record<PlantStyle, StyleTrees> = {
  aquarelle: {
    broadleaf: [
      { draw: drawTuftedBroadleaf, seed: TUFTED_BROADLEAF_SEED, skippedNumbers: 1 },
      { draw: drawLeafyBroadleaf, seed: LEAFY_BROADLEAF_SEED },
      { draw: drawWashedBroadleaf, seed: WASHED_BROADLEAF_SEED },
    ],
    conifer: createDesigns(CONIFER_SEED, drawWatercolorConifer),
    fruitTree: fruitTrees('aquarelle'),
    signature: createDesigns(SIGNATURE_SEED, drawBirch),
  },
  brigandine: {
    broadleaf: broadleaves('brigandine'),
    conifer: [{ draw: drawBrigandineSpruce, seed: BRIGANDINE_SPRUCE_SEED }],
    fruitTree: fruitTrees('brigandine'),
    signature: createDesigns(SIGNATURE_SEED, drawBareTree),
  },
  dnd_encre: {
    broadleaf: broadleaves('dnd_encre'),
    conifer: INK_FIR_SEEDS.map((seed, variant) => ({ draw: (pen) => drawInkFir(pen, variant), seed })),
    fruitTree: fruitTrees('dnd_encre'),
    signature: createDesigns(SIGNATURE_SEED, drawWillow),
  },
  dnd_atlas: {
    broadleaf: broadleaves('dnd_atlas'),
    conifer: createDesigns(CONIFER_SEED, drawPaintedConifer).map((design, variant) => ({
      ...design,
      skippedNumbers: PAINTED_CONIFER_SKIPS[variant],
    })),
    fruitTree: fruitTrees('dnd_atlas'),
    signature: createDesigns(SIGNATURE_SEED, drawAutumnMaple),
  },
  pirate: {
    broadleaf: broadleaves('pirate'),
    conifer: createDesigns(CONIFER_SEED, drawPirateConifer),
    fruitTree: fruitTrees('pirate'),
    signature: createDesigns(SIGNATURE_SEED, drawPalm),
  },
};

/** Buissons de chaque style. */
export const BUSHES_BY_STYLE: Record<PlantStyle, PlantDesign[]> = {
  aquarelle: bushes('aquarelle'),
  brigandine: bushes('brigandine'),
  dnd_encre: bushesWithRosette('dnd_encre', drawFernBush),
  dnd_atlas: bushes('dnd_atlas'),
  pirate: bushesWithRosette('pirate', drawAgave),
};
