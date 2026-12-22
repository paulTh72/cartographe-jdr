/**
 * house-image
 * Les maisons des plans de ville : choisit le modèle et le toit d'une maison, et la dessine dans son image gardée
 * en mémoire (building-images).
 */
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { houseRoofOf } from '../../models/house-roof.model.js';
import type { MapItem } from '../../models/map.model.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { drawBuildingImage } from './building-images.js';
import { drawHouseParts } from './house-drawing.js';
import { HOUSE_LOOKS } from './house-looks.js';
import { HousePen } from './house-pen.js';
import { fitHouse, HOUSE_IMAGE_BOX } from './house-fitting.js';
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

/** Un bâtiment à poser sur un plan de ville, dessiné selon le style, son quartier et son sens. */
export const houseAsset = (name: string, type: string, radius: number) => ({
  n: name,
  r: radius,
  d: (context: CanvasRenderingContext2D, item: Partial<MapItem>) => drawHouse(context, type, item),
});

/** Dessine une maison au centre du repère, à la taille qui tient dans la place que lui réserve la génération. */
function drawHouse(context: CanvasRenderingContext2D, type: string, item: Partial<MapItem>) {
  const styleId = activeMapStyle.current.id,
    models = (HOUSES_BY_STYLE[styleId] || WATERCOLOR_HOUSES)[type],
    model = Math.floor((item.v || 0) * models.length) % models.length,
    roof = houseRoofOf(item, appState.currentMap, styleId);
  drawBuildingImage(context, [type, model, roof].join('/'), HOUSE_IMAGE_BOX[type], (imageContext, light) => {
    const look = HOUSE_LOOKS[styleId] || HOUSE_LOOKS.aquarelle,
      fitted = fitHouse(type, models[model]),
      // la même graine pour tous les éclairages et tous les toits : la maison garde ses détails
      random = fixedSequence(type.length * 100 + type.charCodeAt(2) + model * 37);
    imageContext.scale(fitted.scale, fitted.scale);
    imageContext.translate(-fitted.centerX, -fitted.centerY);
    drawHouseParts(new HousePen(imageContext, look, look.roofs[roof], random, light), fitted.parts);
  });
}
