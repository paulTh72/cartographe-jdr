/**
 * trade-house-image
 * Les tavernes et les forges des plans de ville : cinq modèles de chacune, les mêmes dans tous les styles de carte. Le
 * modèle suit la variante de l'élément, et son dessin est gardé en mémoire comme celui des maisons (building-images).
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem } from '../../models/map.model.js';
import { isTradeHouse, tradeHouseModelOf, type TradeHouseType } from '../../models/trade-house.model.js';
import { drawBuildingImage, type ImageBox } from '../city-houses/building-images.js';
import { HOUSE_LOOKS } from '../city-houses/house-looks.js';
import type { Point } from '../city-houses/house-pen.js';
import { SACRED_ACCENTS, SacredPen } from '../sacred-buildings/sacred-pen.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import {
  buildBlastFurnaceForge,
  buildCourtyardForge,
  buildFarrier,
  buildGreatForge,
  buildOpenHearthForge,
} from './designs/forges.js';
import {
  buildBrewery,
  buildCoachingInn,
  buildGiantBarrelTavern,
  buildTerraceTavern,
  buildTurretTavern,
} from './designs/taverns.js';
import { TradeHouseBuilder } from './trade-house-builder.js';
import { TRADE_HOUSE_LOOKS } from './trade-house-looks.js';
import { TradeHouseScene } from './trade-house-scene.js';

/** Un modèle : son dessin, et le milieu de son toit, où se peint l'emblème du métier. */
interface TradeHouseDesign {
  build: (builder: TradeHouseBuilder) => void;
  emblemPlace: Point;
}

/** Les modèles, dans l'ordre de leurs noms (TRADE_HOUSE_MODEL_NAMES). */
const DESIGNS: Record<TradeHouseType, TradeHouseDesign[]> = {
  taverne: [
    { build: buildTerraceTavern, emblemPlace: [0, -3.2] },
    { build: buildCoachingInn, emblemPlace: [3, -4] },
    { build: buildTurretTavern, emblemPlace: [0, -3.6] },
    { build: buildBrewery, emblemPlace: [-3.4, -1.6] },
    { build: buildGiantBarrelTavern, emblemPlace: [-4, -3.4] },
  ],
  forge: [
    { build: buildOpenHearthForge, emblemPlace: [2, -3.6] },
    { build: buildCourtyardForge, emblemPlace: [-6.2, 1] },
    { build: buildBlastFurnaceForge, emblemPlace: [-3.6, -2] },
    { build: buildFarrier, emblemPlace: [-1.6, -3.4] },
    { build: buildGreatForge, emblemPlace: [0, -2.4] },
  ],
};

/** Demi-côtés de l'image, ombre portée et fumée comprises. */
const IMAGE_BOX: ImageBox = { halfWidth: 24, halfHeight: 22 };

/** Une taverne ou une forge à poser sur un plan de ville, dessinée selon le style de la carte. */
export const tradeHouseAsset = (name: string, type: TradeHouseType, radius: number) => ({
  n: name,
  r: radius,
  d: (context: CanvasRenderingContext2D, item?: Partial<MapItem>) => drawTradeHouse(context, type, item),
});

/** Où peindre l'emblème du métier dans le repère d'un bâtiment : au milieu, sauf pour une taverne ou une forge. */
export const emblemPlaceOf = ({ t: type, v: variantValue }: MapItem): Point =>
  isTradeHouse(type) ? DESIGNS[type][tradeHouseModelOf(type, variantValue)].emblemPlace : [0, 0];

/** Dessine le bâtiment au centre du repère, déjà tourné et peut-être retourné en miroir. */
function drawTradeHouse(context: CanvasRenderingContext2D, type: TradeHouseType, item?: Partial<MapItem>) {
  const styleId = activeMapStyle.current.id in TRADE_HOUSE_LOOKS ? activeMapStyle.current.id : 'aquarelle',
    model = tradeHouseModelOf(type, item?.v);
  drawBuildingImage(context, `${type}/${model}`, IMAGE_BOX, (imageContext, light) => {
    // la même graine pour tous les styles et tous les éclairages : le bâtiment garde ses détails
    const random = fixedSequence(type.charCodeAt(0) + model * 41 + 7),
      pen = new SacredPen(imageContext, HOUSE_LOOKS[styleId], SACRED_ACCENTS[styleId], random, light),
      scene = new TradeHouseScene(pen, TRADE_HOUSE_LOOKS[styleId]);
    DESIGNS[type][model].build(new TradeHouseBuilder(scene));
    scene.draw();
  });
}
