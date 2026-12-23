/**
 * marsh-plants
 * Catalogue des plantes des marais : le dessin de chacune, et combien de variantes elle a.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { softSpot } from '../biomes/biome-brush.js';
import { canMirrorTrees } from '../forest/trees/tree-designs.js';
import { drawDesignImage, drawTree } from '../forest/trees/tree-image.js';
import type { TreePen } from '../forest/trees/tree-pen.js';
import type { MarshPlantTones } from './marsh-tones.js';
import { drawCottonGrass, drawHeath, drawMossHummock, drawSeedlings } from './plants/bog-plants.js';
import type { PlantDrawing } from './plants/plant-brush.js';
import { drawDuckweed, drawLilies, drawReeds, drawTussock } from './plants/water-plants.js';
import { drawMangroveTree } from './trees/mangrove-trees.js';
import { type MarshTreeHand, marshTreeHandOf } from './trees/marsh-tree-hands.js';
import { drawCypress, drawDeadTree } from './trees/swamp-trees.js';

/** Les petites plantes, dessinées directement sur la carte. */
const SMALL_PLANTS = {
  reeds: drawReeds,
  tussock: drawTussock,
  lilies: drawLilies,
  duckweed: drawDuckweed,
  cottonGrass: drawCottonGrass,
  mossHummock: drawMossHummock,
  heath: drawHeath,
  seedlings: drawSeedlings,
} satisfies Record<string, PlantDrawing>;
const SMALL_PLANT_VARIANTS = 3;

type MarshTreeDrawing = (pen: TreePen, hand: MarshTreeHand, variant: number, isInWater: boolean) => void;

/** Les arbres propres aux marais, avec la graine des détails de chaque silhouette. */
const MARSH_TREES = {
  cypress: { draw: drawCypress, seeds: [31, 62, 93] },
  mangrove: { draw: drawMangroveTree, seeds: [131, 162, 193] },
  deadTree: { draw: drawDeadTree, seeds: [231, 262] },
} satisfies Record<string, { draw: MarshTreeDrawing; seeds: number[] }>;
/** Le pin de la tourbière est celui des forêts, en plus petit. */
const PINE_VARIANTS = 3;
/** Ombre d'un arbre sur l'eau : force, puis largeur et hauteur pour une unité de taille. */
const WATER_SHADOW = { strength: 0.38, width: 1.25, height: 0.36 };

type SmallPlant = keyof typeof SMALL_PLANTS;
type MarshTree = keyof typeof MARSH_TREES;
/** Une espèce qui pousse dans un marais. */
export type MarshSpecies = SmallPlant | MarshTree | 'pine';

/** Une plante posée dans un marais, le pied en (x, y). */
export interface MarshPlant {
  species: MarshSpecies;
  variant: number;
  x: number;
  y: number;
  size: number;
  mirrored: boolean;
  isInWater: boolean;
}

const isMarshTree = (species: MarshSpecies): species is MarshTree => Object.hasOwn(MARSH_TREES, species);
/** L'espèce est-elle un arbre ? */
export const isTree = (species: MarshSpecies) => species === 'pine' || isMarshTree(species);

/** Nombre de silhouettes ou de variantes d'une espèce. */
export function variantCountOf(species: MarshSpecies): number {
  if (species === 'pine') return PINE_VARIANTS;
  return isMarshTree(species) ? MARSH_TREES[species].seeds.length : SMALL_PLANT_VARIANTS;
}

/** Dessine une plante de marais dans le style courant. */
export function drawMarshPlant(c: CanvasRenderingContext2D, plant: MarshPlant, tones: MarshPlantTones) {
  const { species, variant, x, y, size, mirrored, isInWater } = plant;
  if (species === 'pine') {
    const designChoice = (variant + 0.5) / PINE_VARIANTS;
    drawTree(c, species, x, y, size, { designChoice, mirrorChoice: mirrored ? 1 : 0 });
  } else if (isMarshTree(species)) {
    if (isInWater) {
      const { strength, width, height } = WATER_SHADOW;
      softSpot(c, [x + 0.8, y + 0.5], size * width, size * height, tones.ink, strength);
    }
    drawMarshTree(c, species, plant);
  } else {
    c.save();
    c.translate(x, y);
    c.scale(mirrored ? -size : size, size);
    SMALL_PLANTS[species](c, variant, tones);
    c.restore();
  }
}

/** Recopie l'image d'un arbre de marais, faite une seule fois par style. */
function drawMarshTree(c: CanvasRenderingContext2D, species: MarshTree, plant: MarshPlant) {
  const { variant, x, y, size, mirrored, isInWater } = plant,
    styleId = activeMapStyle.current.id,
    hand = marshTreeHandOf(styleId),
    { draw, seeds }: { draw: MarshTreeDrawing; seeds: number[] } = MARSH_TREES[species],
    design = {
      draw: (pen: TreePen, silhouette: number) => draw(pen, hand, silhouette, isInWater),
      variant,
      seed: seeds[variant],
    };
  drawDesignImage(c, [styleId, 'marsh', species, variant, isInWater ? 'water' : 'land'].join('/'), design, {
    x,
    y,
    size,
    mirrored: mirrored && canMirrorTrees(styleId),
  });
}
