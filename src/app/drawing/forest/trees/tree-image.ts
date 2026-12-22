/**
 * tree-image
 * Un arbre demande des centaines de traits, et une forêt des milliers d'arbres : chaque dessin est fait une
 * seule fois par style et par finesse, dans une image gardée en mémoire, puis recopié sur la carte.
 */
import { activeMapStyle } from '../../../core/render-style.js';
import { DesignImages } from '../../design-images.js';
import { canMirrorTrees, type TreeDesign, treeDesignsOf, type TreeSpecies } from './tree-designs.js';

/** Cadre d'un dessin, en unités de dessin, autour du pied de l'arbre posé en (0, 0). */
const FRAME = { left: 80, right: 90, above: 128, below: 17 };
/** Unités de carte pour une unité de dessin, par unité de taille : plus grand, tous les arbres grandissent. */
const DRAWING_SCALE = 0.029;
/** Images gardées : assez pour les arbres de deux styles à deux zooms ; au-delà, la plus ancienne est oubliée. */
const MAX_IMAGES = 80;

const treeImages = new DesignImages(FRAME, MAX_IMAGES);

/** Ce qui distingue deux arbres de la même essence : deux nombres entre 0 et 1, tirés à leur place sur la carte. */
export interface TreeLook {
  /** Choisit le dessin parmi ceux de l'essence. */
  designChoice: number;
  /** Retourne le dessin au-dessus de 0,5. */
  mirrorChoice: number;
}

/** Dessine un arbre de la forêt ou de la jungle, le pied en (x, y), dans le style courant. */
export function drawTree(
  context: CanvasRenderingContext2D,
  species: TreeSpecies,
  x: number,
  y: number,
  size: number,
  { designChoice, mirrorChoice }: TreeLook,
) {
  const styleId = activeMapStyle.current.id,
    designs = treeDesignsOf(styleId, species),
    designIndex = Math.floor(designChoice * designs.length),
    mirrored = canMirrorTrees(styleId) && mirrorChoice > 0.5;
  drawDesignImage(context, [styleId, species, designIndex].join('/'), designs[designIndex], { x, y, size, mirrored });
}

/** Recopie l'image d'un dessin fait à la plume des arbres, le pied en (x, y) ; `designKey` le nomme dans la mémoire. */
export function drawDesignImage(
  context: CanvasRenderingContext2D,
  designKey: string,
  design: TreeDesign,
  { x, y, size, mirrored }: { x: number; y: number; size: number; mirrored: boolean },
) {
  const { draw, variant, seed } = design;
  treeImages.draw(
    context,
    { key: designKey, seed, draw: (pen) => draw(pen, variant) },
    { x, y, scale: size * DRAWING_SCALE, mirrored },
  );
}
