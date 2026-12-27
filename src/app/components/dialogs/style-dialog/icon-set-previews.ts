/**
 * icon-set-previews
 * Petites images du choix « Illustré » ou « Blason » de la fenêtre Apparence : la même ville,
 * dessinée comme sur la carte, en icône illustrée puis en blason, dans le style de la carte ouverte.
 */
import { activeMapStyle, worldTerrainColor } from '../../../core/render-style.js';
import { drawCoatOfArms } from '../../../drawing/heraldry/coat-of-arms.js';
import { fitTallIconInBox } from '../../../drawing/settlements/settlement-assets.js';
import { filterStylePixels } from '../../../drawing/style-filter.js';
import { seedIconRandom } from '../../../drawing/watercolor.js';
import { WORLD_ASSETS } from '../../../drawing/world-assets.js';
import { WORLD_TERRAINS } from '../../../models/terrain.model.js';

/** Taille de l'image, en pixels de la page. */
const ICON_SET_PREVIEW_SIZE = { width: 132, height: 84 };
/** Hauteur réservée à la ville illustrée, marges de son dessin comprises : au-delà, elle touche les bords de l’image. */
const TOWN_HEIGHT = 90;
/** Agrandissement maximal de la ville illustrée. */
const LARGEST_TOWN_SCALE = 2.6;
/** Agrandissement du blason, pour qu'il paraisse aussi grand que la ville. */
const COAT_OF_ARMS_SCALE = 1.7;
/** La ville montrée : une grande ville, avec un tirage fixe pour que l'image ne change pas d'une ouverture à l'autre. */
const SAMPLE_TOWN = { t: 'grandeville', v: 0.3, s: 1 };

/** Dessine la ville illustrée, centrée sur l'origine. */
function drawIllustratedTown(context: CanvasRenderingContext2D) {
  const definition = WORLD_ASSETS[SAMPLE_TOWN.t],
    { scale, centerOffset } = fitTallIconInBox(definition, TOWN_HEIGHT, LARGEST_TOWN_SCALE);
  context.translate(0, centerOffset);
  context.scale(scale, scale);
  definition.d(context, SAMPLE_TOWN);
}

/** Dessine le blason de la même ville, centré sur l'origine. */
function drawTownCoatOfArms(context: CanvasRenderingContext2D) {
  context.scale(COAT_OF_ARMS_SCALE, COAT_OF_ARMS_SCALE);
  drawCoatOfArms(context, SAMPLE_TOWN, null);
}

/** Peint une image du choix sur le fond des plaines ; `iconSet` : '' (illustré) ou 'blason', comme dans la carte. */
function drawIconSetPreview(canvas: HTMLCanvasElement, iconSet: string) {
  const { width, height } = ICON_SET_PREVIEW_SIZE,
    pixelRatio = Math.min(2, window.devicePixelRatio || 1),
    context = canvas.getContext('2d'),
    { meadow } = activeMapStyle.current;
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  context.scale(pixelRatio, pixelRatio);
  context.fillStyle = meadow ? meadow.mid : worldTerrainColor('p', WORLD_TERRAINS.p.c);
  context.fillRect(0, 0, width, height);
  context.translate(width / 2, height / 2);
  seedIconRandom(SAMPLE_TOWN);
  if (iconSet === 'blason') drawTownCoatOfArms(context);
  else drawIllustratedTown(context);
  filterStylePixels(canvas);
}

/** Dessine les deux images du choix des icônes, dans le style de la carte ouverte. */
export function drawIconSetPreviews() {
  document
    .querySelectorAll<HTMLButtonElement>('#iconSet button')
    .forEach((button) => drawIconSetPreview(button.querySelector('canvas'), button.dataset.v));
}
