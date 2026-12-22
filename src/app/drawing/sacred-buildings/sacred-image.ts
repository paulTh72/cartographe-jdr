/**
 * sacred-image
 * Les églises et les temples des plans de ville : trois modèles de chacun par style de carte. Le modèle suit la
 * variante de l'élément, et son dessin est gardé en mémoire comme celui des maisons (building-images).
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem } from '../../models/map.model.js';
import { drawBuildingImage, type ImageBox } from '../city-houses/building-images.js';
import { HOUSE_LOOKS } from '../city-houses/house-looks.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { BLACK_INK_SACRED } from './models/black-ink-sacred.js';
import { BRIGANDINE_SACRED } from './models/brigandine-sacred.js';
import { PAINTED_SACRED } from './models/painted-sacred.js';
import { PIRATE_SACRED } from './models/pirate-sacred.js';
import { WATERCOLOR_SACRED } from './models/watercolor-sacred.js';
import { drawSacredParts } from './sacred-drawing.js';
import type { SacredModels } from './sacred-parts.js';
import { SACRED_ACCENTS, SacredPen } from './sacred-pen.js';

/** Les modèles de chaque style de carte. */
const SACRED_BY_STYLE: Record<string, SacredModels> = {
  aquarelle: WATERCOLOR_SACRED,
  brigandine: BRIGANDINE_SACRED,
  dnd_encre: BLACK_INK_SACRED,
  dnd_atlas: PAINTED_SACRED,
  pirate: PIRATE_SACRED,
};

/** Demi-côtés de l'image, ombre des clochers comprise. */
const IMAGE_BOXES: Record<keyof SacredModels, ImageBox> = {
  eglise: { halfWidth: 46, halfHeight: 32 },
  temple: { halfWidth: 32, halfHeight: 26 },
};

/** Une église ou un temple à poser sur un plan de ville, dessiné selon le style de la carte. */
export const sacredAsset = (name: string, type: keyof SacredModels, radius: number) => ({
  n: name,
  r: radius,
  d: (context: CanvasRenderingContext2D, item?: Partial<MapItem>) => drawSacredBuilding(context, type, item),
});

/** Dessine le bâtiment au centre du repère, déjà tourné. */
function drawSacredBuilding(context: CanvasRenderingContext2D, type: keyof SacredModels, item?: Partial<MapItem>) {
  const styleId = SACRED_BY_STYLE[activeMapStyle.current.id] ? activeMapStyle.current.id : 'aquarelle',
    models = SACRED_BY_STYLE[styleId][type],
    model = Math.floor((item?.v || 0) * models.length) % models.length;
  drawBuildingImage(context, `${type}/${model}`, IMAGE_BOXES[type], (imageContext, light) => {
    // la même graine sous tous les éclairages : le bâtiment garde ses détails
    const random = fixedSequence(type.charCodeAt(0) + model * 41);
    drawSacredParts(
      new SacredPen(imageContext, HOUSE_LOOKS[styleId], SACRED_ACCENTS[styleId], random, light),
      models[model],
    );
  });
}
