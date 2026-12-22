/**
 * furniture-image
 * Les puits, les fontaines, les statues et les étals des plans de ville : les mêmes modèles dans tous les styles de
 * carte. Le modèle suit la variante de l'élément, et son dessin est gardé en mémoire comme celui des maisons
 * (building-images).
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem } from '../../models/map.model.js';
import { type StreetFurnitureType, streetFurnitureModelOf } from '../../models/street-furniture.model.js';
import { drawBuildingImage, type ImageBox } from '../city-houses/building-images.js';
import { HOUSE_LOOKS } from '../city-houses/house-looks.js';
import { SACRED_ACCENTS, SacredPen } from '../sacred-buildings/sacred-pen.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { TradeHouseScene } from '../trade-houses/trade-house-scene.js';
import {
  buildFishFountain,
  buildFourLionFountain,
  buildRockFountain,
  buildTroughFountain,
  buildTwoBowlFountain,
} from './designs/fountains.js';
import {
  buildAwningMarket,
  buildCartMarket,
  buildParasolMarket,
  buildRugMarket,
  buildTentMarket,
} from './designs/markets.js';
import { buildHorsemanStatue, buildKnightStatue, buildLionStatue, buildWizardStatue } from './designs/statues.js';
import { buildLogWell, buildMossyWell, buildRoofedWell, buildSweepWell, buildWinchWell } from './designs/wells.js';
import { FURNITURE_LOOKS } from './furniture-looks.js';
import type { FurnitureScene } from './furniture-scene.js';

/** Les modèles, dans l'ordre de leurs noms (STREET_FURNITURE_MODEL_NAMES). */
const DESIGNS: Record<StreetFurnitureType, ((scene: FurnitureScene) => void)[]> = {
  puits: [buildWinchWell, buildRoofedWell, buildSweepWell, buildLogWell, buildMossyWell],
  fontaine: [buildTwoBowlFountain, buildFourLionFountain, buildFishFountain, buildTroughFountain, buildRockFountain],
  statue: [buildKnightStatue, buildHorsemanStatue, buildWizardStatue, buildLionStatue],
  marche: [buildAwningMarket, buildParasolMarket, buildCartMarket, buildTentMarket, buildRugMarket],
};

/** Demi-côtés de l'image, ombre portée comprise. */
const IMAGE_BOXES: Record<StreetFurnitureType, ImageBox> = {
  puits: { halfWidth: 11, halfHeight: 11 },
  fontaine: { halfWidth: 14, halfHeight: 14 },
  statue: { halfWidth: 9, halfHeight: 9 },
  marche: { halfWidth: 25, halfHeight: 12 },
};

/** Un de ces éléments à poser sur un plan de ville, dessiné selon le style de la carte. */
export const streetFurnitureAsset = (name: string, type: StreetFurnitureType, radius: number) => ({
  n: name,
  r: radius,
  d: (context: CanvasRenderingContext2D, item?: Partial<MapItem>) => drawStreetFurniture(context, type, item),
});

/** Dessine l'élément au centre du repère, déjà tourné et peut-être retourné en miroir. */
function drawStreetFurniture(context: CanvasRenderingContext2D, type: StreetFurnitureType, item?: Partial<MapItem>) {
  const styleId = activeMapStyle.current.id in FURNITURE_LOOKS ? activeMapStyle.current.id : 'aquarelle',
    model = streetFurnitureModelOf(type, item?.v);
  drawBuildingImage(context, `${type}/${model}`, IMAGE_BOXES[type], (imageContext, light) => {
    // la même graine pour tous les styles et tous les éclairages : l'élément garde ses détails
    const random = fixedSequence(type.charCodeAt(0) + model * 41 + 7),
      pen = new SacredPen(imageContext, HOUSE_LOOKS[styleId], SACRED_ACCENTS[styleId], random, light),
      scene: FurnitureScene = new TradeHouseScene(pen, FURNITURE_LOOKS[styleId]);
    DESIGNS[type][model](scene);
    scene.draw();
  });
}
