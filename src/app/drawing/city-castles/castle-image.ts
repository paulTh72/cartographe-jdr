/**
 * castle-image
 * Un château demande des milliers de traits : chaque modèle est dessiné une seule fois par style, éclairage et finesse,
 * dans une image gardée en mémoire, puis recopié sur le plan. Même principe que les maisons (`city-houses/`).
 */
import { TAU } from '../../core/constants.js';
import { castleModelOf } from '../../models/castle.model.js';
import type { MapItem } from '../../models/map.model.js';
import { activeMapStyle } from '../../core/render-style.js';
import { HOUSE_LOOKS } from '../city-houses/house-looks.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { CastleBuilder } from './castle-builder.js';
import { CASTLE_LOOKS } from './castle-looks.js';
import { CastleScene } from './castle-scene.js';
import { buildHalfMoonBattery, buildPirateDen, buildStarFort } from './designs/coastal-forts.js';
import { buildConcentricCastle, buildSquareKeepCastle, buildTriangularFortress } from './designs/fortresses.js';
import { buildEagleNest, buildMotteAndBailey, buildOldFortress } from './designs/rugged-castles.js';
import { buildDomedPalace, buildSixTowerCitadel, buildSpiredCastle } from './designs/splendid-castles.js';
import { buildMoatedCastle, buildPalace, buildRoundKeepCastle } from './designs/stately-castles.js';

/** Les modèles, dans l'ordre de leurs noms (CASTLE_MODEL_NAMES). */
const CASTLE_DESIGNS = [
  buildMoatedCastle,
  buildRoundKeepCastle,
  buildPalace,
  buildSquareKeepCastle,
  buildConcentricCastle,
  buildTriangularFortress,
  buildMotteAndBailey,
  buildOldFortress,
  buildEagleNest,
  buildSpiredCastle,
  buildSixTowerCitadel,
  buildDomedPalace,
  buildStarFort,
  buildHalfMoonBattery,
  buildPirateDen,
];

/** Demi-côté de l'image, ombre portée comprise : le château lui-même tient dans 31. */
const IMAGE_HALF_SIZE = 42;
/** Finesses possibles des images, en pixels par unité de plan : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [2, 4, 8, 14];
/** L'image est un peu plus fine que l'écran : un château est souvent de travers, et l'image tournée s'adoucit. */
const EXTRA_RESOLUTION = 1.4;
/** Nombre d'images gardées ; une ville n'a qu'un château, souvent vu à deux ou trois finesses. */
const MAX_CACHED_IMAGES = 12;
/** Direction de la lumière sur la carte (vers le haut à gauche), et nombre d'éclairages selon le sens du château. */
const LIGHT_ANGLE = Math.atan2(-0.8, -0.6);
const LIGHT_DIRECTIONS = 12;

/** Ce qui change l'image d'un château. */
interface CastleVariant {
  styleId: string;
  model: number;
  lightDirection: number;
  resolution: number;
}

const castleImages = new Map<string, HTMLCanvasElement>();

/** Dessine un château au centre du repère, déjà tourné et peut-être retourné en miroir. */
export function drawCastle(context: CanvasRenderingContext2D, item: Partial<MapItem> | undefined) {
  const { a, b, c, d } = context.getTransform(),
    needed = Math.hypot(a, b) * EXTRA_RESOLUTION,
    // la lumière de la carte, ramenée dans le repère du château
    lightAngle = Math.atan2(
      c * Math.cos(LIGHT_ANGLE) + d * Math.sin(LIGHT_ANGLE),
      a * Math.cos(LIGHT_ANGLE) + b * Math.sin(LIGHT_ANGLE),
    ),
    image = castleImage({
      styleId: activeMapStyle.current.id in CASTLE_LOOKS ? activeMapStyle.current.id : 'aquarelle',
      model: castleModelOf(item?.v),
      lightDirection: (Math.round((lightAngle / TAU) * LIGHT_DIRECTIONS) + LIGHT_DIRECTIONS) % LIGHT_DIRECTIONS,
      resolution: IMAGE_RESOLUTIONS.find((candidate) => candidate >= needed) || IMAGE_RESOLUTIONS.at(-1),
    });
  context.save();
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, -IMAGE_HALF_SIZE, -IMAGE_HALF_SIZE, IMAGE_HALF_SIZE * 2, IMAGE_HALF_SIZE * 2);
  context.restore();
}

/** L'image d'un château, dessinée si elle n'est pas en mémoire ; la plus ancienne s'en va quand il y en a trop. */
function castleImage(variant: CastleVariant): HTMLCanvasElement {
  const imageKey = Object.values(variant).join('/'),
    image = castleImages.get(imageKey) || drawCastleImage(variant);
  // remise en dernier : les images qui servent encore ne sont pas celles qu'on oublie
  castleImages.delete(imageKey);
  castleImages.set(imageKey, image);
  if (castleImages.size > MAX_CACHED_IMAGES) castleImages.delete(castleImages.keys().next().value);
  return image;
}

function drawCastleImage({ styleId, model, lightDirection, resolution }: CastleVariant): HTMLCanvasElement {
  const canvas = document.createElement('canvas'),
    context = canvas.getContext('2d'),
    lightAngle = (lightDirection / LIGHT_DIRECTIONS) * TAU;
  canvas.width = canvas.height = IMAGE_HALF_SIZE * 2 * resolution;
  context.scale(resolution, resolution);
  context.translate(IMAGE_HALF_SIZE, IMAGE_HALF_SIZE);
  // la même graine pour tous les styles et tous les éclairages : le château garde ses détails
  const scene = new CastleScene(context, CASTLE_LOOKS[styleId], HOUSE_LOOKS[styleId], fixedSequence(model * 31 + 9), [
    Math.cos(lightAngle),
    Math.sin(lightAngle),
  ]);
  CASTLE_DESIGNS[model](new CastleBuilder(scene));
  scene.draw();
  return canvas;
}
