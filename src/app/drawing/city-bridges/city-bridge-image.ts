/**
 * city-bridge-image
 * Les ponts des plans de ville : huit modèles, les mêmes dans tous les styles de carte. Le modèle suit la variante du
 * pont, et son dessin est gardé en mémoire comme celui des maisons (building-images).
 */
import { activeMapStyle } from '../../core/render-style.js';
import { cityBridgeModelOf } from '../../models/city-bridge.model.js';
import type { MapItem } from '../../models/map.model.js';
import { drawBuildingImage, type ImageBox } from '../city-houses/building-images.js';
import { HOUSE_LOOKS } from '../city-houses/house-looks.js';
import { SACRED_ACCENTS, SacredPen } from '../sacred-buildings/sacred-pen.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { TRADE_HOUSE_LOOKS } from '../trade-houses/trade-house-looks.js';
import { TradeHouseScene } from '../trade-houses/trade-house-scene.js';
import { CityBridgeBuilder } from './city-bridge-builder.js';
import {
  buildCoveredBridge,
  buildDrawbridge,
  buildFortifiedBridge,
  buildInhabitedBridge,
  buildRundownStoneBridge,
  buildRundownWoodenBridge,
  buildStoneBridge,
  buildWoodenBridge,
} from './city-bridge-designs.js';

/** Les modèles, dans l'ordre de leurs noms (CITY_BRIDGE_MODEL_NAMES). */
const DESIGNS: ((bridge: CityBridgeBuilder) => void)[] = [
  buildWoodenBridge,
  buildStoneBridge,
  buildInhabitedBridge,
  buildCoveredBridge,
  buildFortifiedBridge,
  buildDrawbridge,
  buildRundownStoneBridge,
  buildRundownWoodenBridge,
];

/** Demi-côtés de l'image, ombre portée comprise. */
const IMAGE_BOX: ImageBox = { halfWidth: 24, halfHeight: 17 };

/** Première graine des modèles, et écart d'un modèle au suivant : ce sont celles des planches montrées à Paul. */
const FIRST_SEED = 119;
const SEED_STEP = 41;

/** Dessine un pont au centre du repère, déjà tourné et peut-être retourné en miroir. */
export function drawCityBridge(context: CanvasRenderingContext2D, bridge?: Partial<MapItem>) {
  const styleId = activeMapStyle.current.id in TRADE_HOUSE_LOOKS ? activeMapStyle.current.id : 'aquarelle',
    model = cityBridgeModelOf(bridge?.v);
  drawBuildingImage(context, `pont/${model}`, IMAGE_BOX, (imageContext, light) => {
    // la même graine pour tous les styles et tous les éclairages : le pont garde ses détails
    const random = fixedSequence(FIRST_SEED + model * SEED_STEP),
      pen = new SacredPen(imageContext, HOUSE_LOOKS[styleId], SACRED_ACCENTS[styleId], random, light),
      scene = new TradeHouseScene(pen, TRADE_HOUSE_LOOKS[styleId]);
    DESIGNS[model](new CityBridgeBuilder(scene));
    scene.draw();
  });
}
