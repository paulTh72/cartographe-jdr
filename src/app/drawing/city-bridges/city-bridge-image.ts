/**
 * city-bridge-image
 * Les ponts des plans de ville : huit modèles, les mêmes dans tous les styles de carte, sauf ceux qu'un style dessine à
 * sa façon (STYLE_DESIGNS). Le modèle suit la variante du pont, et son dessin est gardé en mémoire comme celui des
 * maisons (building-images).
 */
import { activeMapStyle } from '../../core/render-style.js';
import { cityBridgeModelOf, cityBridgeSpanOf } from '../../models/city-bridge.model.js';
import type { MapItem } from '../../models/map.model.js';
import { drawBuildingImage } from '../city-houses/building-images.js';
import { HOUSE_LOOKS } from '../city-houses/house-looks.js';
import { SACRED_ACCENTS, SacredPen } from '../sacred-buildings/sacred-pen.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { TRADE_HOUSE_LOOKS } from '../trade-houses/trade-house-looks.js';
import { TradeHouseScene } from '../trade-houses/trade-house-scene.js';
import { CityBridgeBuilder, NORMAL_HALF_LENGTH } from './city-bridge-builder.js';
import {
  buildCoveredBridge,
  buildDrawbridge,
  buildFortifiedBridge,
  buildInhabitedBridge,
  buildStoneBridge,
  buildWoodenBridge,
} from './city-bridge-designs.js';
import { buildGothicStoneBridge } from './gothic-city-bridge.js';
import { buildPalisadeBridge } from './palisade-city-bridge.js';
import { buildRundownStoneBridge, buildRundownWoodenBridge } from './rundown-bridge-designs.js';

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

/** Les modèles qu'un style dessine à sa façon : identifiant du style, puis rang du modèle. */
const STYLE_DESIGNS: Record<string, Record<number, (bridge: CityBridgeBuilder) => void> | undefined> = {
  brigandine: { 0: buildPalisadeBridge, 1: buildGothicStoneBridge },
};

/** Demi-hauteur de l'image, et ce dont elle dépasse chaque bout du pont : l'ombre portée y tient. */
const IMAGE_HALF_HEIGHT = 17;
const IMAGE_MARGIN = 6;

/** Première graine des modèles, et écart d'un modèle au suivant : ce sont celles des planches de présentation. */
const FIRST_SEED = 119;
const SEED_STEP = 41;

/** Dessine un pont au centre du repère, déjà tourné et peut-être retourné en miroir. */
export function drawCityBridge(context: CanvasRenderingContext2D, bridge?: Partial<MapItem>) {
  const styleId = activeMapStyle.current.id in TRADE_HOUSE_LOOKS ? activeMapStyle.current.id : 'aquarelle',
    model = cityBridgeModelOf(bridge?.v),
    span = cityBridgeSpanOf(bridge?.span),
    halfLength = NORMAL_HALF_LENGTH * span,
    imageBox = { halfWidth: halfLength + IMAGE_MARGIN, halfHeight: IMAGE_HALF_HEIGHT };
  drawBuildingImage(context, `pont/${model}/${span}`, imageBox, (imageContext, light) => {
    // la même graine pour tous les styles et tous les éclairages : le pont garde ses détails
    const random = fixedSequence(FIRST_SEED + model * SEED_STEP),
      pen = new SacredPen(imageContext, HOUSE_LOOKS[styleId], SACRED_ACCENTS[styleId], random, light),
      scene = new TradeHouseScene(pen, TRADE_HOUSE_LOOKS[styleId]),
      build = STYLE_DESIGNS[styleId]?.[model] ?? DESIGNS[model];
    build(new CityBridgeBuilder(scene, halfLength));
    scene.draw();
  });
}
