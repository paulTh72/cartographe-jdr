/**
 * house-image
 * Une maison demande plusieurs centaines de traits, et une ville a des centaines de maisons : chaque modèle est dessiné
 * une seule fois par style, toit, éclairage et finesse, dans une image gardée en mémoire, puis recopié sur le plan.
 */
import { TAU } from '../../core/constants.js';
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { type HouseRoof, houseRoofOf } from '../../models/house-roof.model.js';
import type { MapItem } from '../../models/map.model.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { drawHouseParts } from './house-drawing.js';
import { HOUSE_LOOKS } from './house-looks.js';
import { HousePen } from './house-pen.js';
import { type FittedHouse, fitHouse, HOUSE_IMAGE_BOX } from './house-fitting.js';
import { BLACK_INK_HOUSES } from './models/black-ink-houses.js';
import { BRIGANDINE_HOUSES } from './models/brigandine-houses.js';
import { PAINTED_HOUSES } from './models/painted-houses.js';
import { PIRATE_HOUSES } from './models/pirate-houses.js';
import { WATERCOLOR_HOUSES } from './models/watercolor-houses.js';

/** Les modèles de chaque style de carte. */
const HOUSES_BY_STYLE = {
  aquarelle: WATERCOLOR_HOUSES,
  brigandine: BRIGANDINE_HOUSES,
  dnd_encre: BLACK_INK_HOUSES,
  dnd_atlas: PAINTED_HOUSES,
  pirate: PIRATE_HOUSES,
};

/** Finesses possibles des images, en pixels par unité de plan : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [2, 4, 8, 14];
/** L'image est un peu plus fine que l'écran : une maison est presque toujours de travers, et l'image tournée s'adoucit. */
const EXTRA_RESOLUTION = 1.4;
/** Pixels gardés en tout (quatre octets chacun) ; au-delà, les images les plus anciennes s'en vont. */
const MAX_CACHED_PIXELS = 24_000_000;
/** Direction de la lumière sur la carte (vers le haut à gauche), et nombre d'éclairages dessinés selon le sens de la maison. */
const LIGHT_ANGLE = Math.atan2(-0.8, -0.6);
const LIGHT_DIRECTIONS = 12;

/** Ce qui change l'image d'une maison. */
interface HouseVariant {
  type: string;
  model: number;
  roof: HouseRoof;
  lightDirection: number;
  resolution: number;
}

const houseImages = new Map<string, HTMLCanvasElement>();
let cachedPixels = 0;

/** Un bâtiment à poser sur un plan de ville, dessiné selon le style, son quartier et son sens. */
export const houseAsset = (name: string, type: string, radius: number) => ({
  n: name,
  r: radius,
  d: (context: CanvasRenderingContext2D, item: Partial<MapItem>) => drawHouse(context, type, item),
});

/** Dessine une maison au centre du repère, déjà tourné et peut-être retourné en miroir. */
function drawHouse(context: CanvasRenderingContext2D, type: string, item: Partial<MapItem>) {
  const { a, b, c, d } = context.getTransform(),
    needed = Math.hypot(a, b) * EXTRA_RESOLUTION,
    // la lumière de la carte, ramenée dans le repère de la maison
    lightAngle = Math.atan2(
      c * Math.cos(LIGHT_ANGLE) + d * Math.sin(LIGHT_ANGLE),
      a * Math.cos(LIGHT_ANGLE) + b * Math.sin(LIGHT_ANGLE),
    ),
    models = housesOfStyle()[type],
    image = houseImage({
      type,
      model: Math.floor((item.v || 0) * models.length) % models.length,
      roof: houseRoofOf(item, appState.currentMap, activeMapStyle.current.id),
      lightDirection: (Math.round((lightAngle / TAU) * LIGHT_DIRECTIONS) + LIGHT_DIRECTIONS) % LIGHT_DIRECTIONS,
      resolution: IMAGE_RESOLUTIONS.find((candidate) => candidate >= needed) || IMAGE_RESOLUTIONS.at(-1),
    }),
    { halfWidth, halfHeight } = HOUSE_IMAGE_BOX[type];
  context.save();
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, -halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2);
  context.restore();
}

/** Les modèles du style courant. */
const housesOfStyle = () => HOUSES_BY_STYLE[activeMapStyle.current.id] || WATERCOLOR_HOUSES;

/** L'image d'une maison dans le style courant, dessinée si elle n'est pas en mémoire. */
function houseImage(variant: HouseVariant): HTMLCanvasElement {
  const imageKey = [activeMapStyle.current.id, ...Object.values(variant)].join('/');
  let image = houseImages.get(imageKey);
  // remise en dernier : les images qui servent encore ne sont pas celles qu'on oublie
  if (image) houseImages.delete(imageKey);
  else {
    image = drawHouseImage(variant, fitHouse(variant.type, housesOfStyle()[variant.type][variant.model]));
    cachedPixels += image.width * image.height;
  }
  houseImages.set(imageKey, image);
  forgetOldestImages();
  return image;
}

/** Oublie les images les plus anciennes quand elles prennent trop de place, sauf la dernière. */
function forgetOldestImages() {
  for (const [imageKey, { width, height }] of houseImages) {
    if (cachedPixels <= MAX_CACHED_PIXELS || houseImages.size === 1) return;
    cachedPixels -= width * height;
    houseImages.delete(imageKey);
  }
}

/** Dessine l'image d'une maison, à la taille qui tient dans la place que lui réserve la génération. */
function drawHouseImage({ type, model, roof, lightDirection, resolution }: HouseVariant, fitted: FittedHouse) {
  const { halfWidth, halfHeight } = HOUSE_IMAGE_BOX[type],
    look = HOUSE_LOOKS[activeMapStyle.current.id] || HOUSE_LOOKS.aquarelle,
    lightAngle = (lightDirection / LIGHT_DIRECTIONS) * TAU,
    canvas = document.createElement('canvas'),
    context = canvas.getContext('2d');
  canvas.width = Math.ceil(halfWidth * 2 * resolution);
  canvas.height = Math.ceil(halfHeight * 2 * resolution);
  context.scale(resolution, resolution);
  context.translate(halfWidth, halfHeight);
  context.scale(fitted.scale, fitted.scale);
  context.translate(-fitted.centerX, -fitted.centerY);
  // la même graine pour tous les éclairages et tous les toits : la maison garde ses détails
  const random = fixedSequence(type.length * 100 + type.charCodeAt(2) + model * 37);
  drawHouseParts(
    new HousePen(context, look, look.roofs[roof], random, [Math.cos(lightAngle), Math.sin(lightAngle)]),
    fitted.parts,
  );
  return canvas;
}
