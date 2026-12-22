/**
 * tree-image
 * Un arbre demande des centaines de traits, et une forêt des milliers d'arbres : chaque dessin est fait une
 * seule fois par style et par finesse, dans une image gardée en mémoire, puis recopié sur la carte.
 */
import { activeMapStyle } from '../../../core/render-style.js';
import { fixedSequence } from '../../sea-monsters/styles/style-brush.js';
import { canMirrorTrees, type TreeDesign, treeDesignsOf, type TreeSpecies } from './tree-designs.js';
import { TreePen } from './tree-pen.js';

/** Cadre d'un dessin, en unités de dessin, autour du pied de l'arbre posé en (0, 0). */
const FRAME = { left: 80, right: 90, above: 128, below: 17 };
const FRAME_WIDTH = FRAME.left + FRAME.right;
const FRAME_HEIGHT = FRAME.above + FRAME.below;
/** Unités de carte pour une unité de dessin, par unité de taille : plus grand, tous les arbres grandissent. */
const DRAWING_SCALE = 0.029;
/** Finesses possibles des images, en pixels par unité de dessin : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [0.25, 0.5, 1, 2, 4];
/** Images gardées : assez pour les arbres de deux styles à deux zooms ; au-delà, la plus ancienne est oubliée. */
const MAX_IMAGES = 80;

const treeImages = new Map<string, HTMLCanvasElement>();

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
  const scale = size * DRAWING_SCALE;
  context.save();
  context.translate(x, y);
  context.scale(mirrored ? -scale : scale, scale);
  const { a, b } = context.getTransform();
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  const image = treeImage(designKey, design, Math.hypot(a, b));
  context.drawImage(image, -FRAME.left, -FRAME.above, FRAME_WIDTH, FRAME_HEIGHT);
  context.restore();
}

/** L'image d'un dessin, au moins aussi fine que demandé (dans la limite du possible). */
function treeImage(designKey: string, design: TreeDesign, neededResolution: number): HTMLCanvasElement {
  const finest = IMAGE_RESOLUTIONS[IMAGE_RESOLUTIONS.length - 1],
    resolution = IMAGE_RESOLUTIONS.find((candidate) => candidate >= neededResolution) || finest,
    imageKey = designKey + '/' + resolution;
  let image = treeImages.get(imageKey);
  // remise en dernier : les images qui servent encore ne sont pas celles qu'on oublie
  if (image) treeImages.delete(imageKey);
  else image = drawTreeImage(design, resolution);
  treeImages.set(imageKey, image);
  if (treeImages.size > MAX_IMAGES) treeImages.delete(treeImages.keys().next().value);
  return image;
}

/** Dessine l'image d'un arbre. */
function drawTreeImage({ draw, variant, seed }: TreeDesign, resolution: number): HTMLCanvasElement {
  const image = document.createElement('canvas'),
    context = image.getContext('2d');
  image.width = Math.ceil(FRAME_WIDTH * resolution);
  image.height = Math.ceil(FRAME_HEIGHT * resolution);
  // l'échelle exacte de l'image arrondie, pour que son bord tombe juste sur le cadre
  context.scale(image.width / FRAME_WIDTH, image.height / FRAME_HEIGHT);
  context.translate(FRAME.left, FRAME.above);
  draw(new TreePen(context, fixedSequence(seed)), variant);
  return image;
}
