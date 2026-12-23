/**
 * building-images
 * Un bâtiment demande plusieurs centaines de traits, et une ville a des centaines de bâtiments : chaque modèle est
 * dessiné une seule fois par style, éclairage et finesse, dans une image gardée en mémoire, puis recopié sur le plan.
 */
import { TAU } from '../../core/constants.js';
import { activeMapStyle } from '../../core/render-style.js';
import type { Point } from './house-pen.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Finesses possibles des images, en pixels par unité de plan : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [2, 4, 8, 14];
/** L'image est un peu plus fine que l'écran : un bâtiment est presque toujours de travers, et l'image tournée s'adoucit. */
const EXTRA_RESOLUTION = 1.4;
/** Pixels gardés en tout (quatre octets chacun) ; au-delà, les images les plus anciennes s'en vont. */
const MAX_CACHED_PIXELS = 24_000_000;
/** Direction de la lumière sur la carte (vers le haut à gauche), et nombre d'éclairages dessinés selon le sens du bâtiment. */
const LIGHT_ANGLE = Math.atan2(-0.8, -0.6);
const LIGHT_DIRECTIONS = 12;

/** Demi-côtés d'une image, ombre portée comprise, en unités du plan. */
export interface ImageBox {
  halfWidth: number;
  halfHeight: number;
}

/** Dessine un modèle, centre du bâtiment à l'origine ; `light` va vers la lumière, dans le repère du bâtiment. */
type PaintBuilding = (context: CanvasRenderingContext2D, light: Point) => void;

const buildingImages = new Map<string, HTMLCanvasElement>();
let cachedPixels = 0;

/**
 * Pose un bâtiment au centre du repère, déjà tourné et peut-être retourné en miroir. `modelKey` désigne le modèle :
 * `paint` n'est appelé que si son image n'est pas en mémoire.
 */
export function drawBuildingImage(
  context: CanvasRenderingContext2D,
  modelKey: string,
  box: ImageBox,
  paint: PaintBuilding,
) {
  const { a, b, c, d } = context.getTransform(),
    needed = Math.hypot(a, b) * EXTRA_RESOLUTION,
    // la lumière de la carte, ramenée dans le repère du bâtiment
    lightAngle = Math.atan2(
      c * Math.cos(LIGHT_ANGLE) + d * Math.sin(LIGHT_ANGLE),
      a * Math.cos(LIGHT_ANGLE) + b * Math.sin(LIGHT_ANGLE),
    ),
    lightDirection = (Math.round((lightAngle / TAU) * LIGHT_DIRECTIONS) + LIGHT_DIRECTIONS) % LIGHT_DIRECTIONS,
    resolution = IMAGE_RESOLUTIONS.find((candidate) => candidate >= needed) || IMAGE_RESOLUTIONS.at(-1),
    imageKey = [activeMapStyle.current.id, modelKey, lightDirection, resolution].join('/'),
    image = recallImage(imageKey, () => paintImage(box, lightDirection, resolution, paint));
  context.save();
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, -box.halfWidth, -box.halfHeight, box.halfWidth * 2, box.halfHeight * 2);
  context.restore();
}

/** L'image gardée sous cette clé, dessinée si elle n'est pas en mémoire. */
function recallImage(imageKey: string, createImage: () => HTMLCanvasElement): HTMLCanvasElement {
  let image = buildingImages.get(imageKey);
  // remise en dernier : les images qui servent encore ne sont pas celles qu'on oublie
  if (image) buildingImages.delete(imageKey);
  else {
    image = createImage();
    cachedPixels += image.width * image.height;
  }
  buildingImages.set(imageKey, image);
  forgetOldestImages();
  return image;
}

/** Oublie les images les plus anciennes quand elles prennent trop de place, sauf la dernière. */
function forgetOldestImages() {
  for (const [imageKey, { width, height }] of buildingImages) {
    if (cachedPixels <= MAX_CACHED_PIXELS || buildingImages.size === 1) return;
    cachedPixels -= width * height;
    buildingImages.delete(imageKey);
  }
}

/** Dessine une image de bâtiment sous un éclairage. */
function paintImage(
  { halfWidth, halfHeight }: ImageBox,
  lightDirection: number,
  resolution: number,
  paint: PaintBuilding,
): HTMLCanvasElement {
  const lightAngle = (lightDirection / LIGHT_DIRECTIONS) * TAU,
    canvas = createMemoryCanvas(),
    context = canvas.getContext('2d');
  canvas.width = Math.ceil(halfWidth * 2 * resolution);
  canvas.height = Math.ceil(halfHeight * 2 * resolution);
  context.scale(resolution, resolution);
  context.translate(halfWidth, halfHeight);
  paint(context, [Math.cos(lightAngle), Math.sin(lightAngle)]);
  return canvas;
}
