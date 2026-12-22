/**
 * trade-house-image
 * Les bâtiments de métier, les grues, les tas de marchandises, les tentes et les cimetières des plans de ville : cinq
 * modèles de chaque, les mêmes dans tous les styles de carte. Le modèle suit la variante de l'élément, et son dessin
 * est gardé en mémoire comme celui des maisons (building-images).
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem } from '../../models/map.model.js';
import { isTradeHouse, tradeHouseModelOf, type TradeHouseType } from '../../models/trade-house.model.js';
import { drawBuildingImage, type ImageBox } from '../city-houses/building-images.js';
import { type HouseLook, HOUSE_LOOKS } from '../city-houses/house-looks.js';
import type { Point } from '../city-houses/house-pen.js';
import {
  buildCalvaryClose,
  buildFieldOfCrosses,
  buildMausoleumGarden,
  buildOldGraveyard,
  buildTreeCircle,
} from '../graveyards/graveyard-designs.js';
import { SACRED_ACCENTS, SacredPen } from '../sacred-buildings/sacred-pen.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { buildGreatBarn, buildOpenHayLoft, buildSheepfold, buildSiloBarn, buildTitheBarn } from './designs/barns.js';
import { buildBivouac, buildHideTent } from './designs/camps.js';
import {
  buildCapstanCrane,
  buildCounterweightCrane,
  buildTowerCrane,
  buildTreadwheelCrane,
  buildTwinWheelCrane,
} from './designs/cranes.js';
import {
  buildBlastFurnaceForge,
  buildCourtyardForge,
  buildFarrier,
  buildGreatForge,
  buildOpenHearthForge,
} from './designs/forges.js';
import {
  buildBarrels,
  buildCaskStack,
  buildCoveredGoods,
  buildProvisions,
  buildStackedCrates,
} from './designs/goods.js';
import {
  buildBrewery,
  buildCoachingInn,
  buildGiantBarrelTavern,
  buildTerraceTavern,
  buildTurretTavern,
} from './designs/taverns.js';
import { buildGreatPavilion, buildRoundPavilion, buildTravelTent } from './designs/tents.js';
import {
  buildCourtyardWarehouse,
  buildCustomsWarehouse,
  buildGreatWarehouse,
  buildOpenDepot,
  buildThreeNaveWarehouse,
} from './designs/warehouses.js';
import {
  buildGalleryMill,
  buildJibMill,
  buildMillerHouse,
  buildPostMill,
  buildTowerMill,
} from './designs/windmills.js';
import { HarborBuilder } from './harbor-builder.js';
import { TRADE_HOUSE_LOOKS } from './trade-house-looks.js';
import { TradeHouseScene } from './trade-house-scene.js';

/** Un modèle : son dessin, et le milieu de son toit, où se peint l'emblème du métier. */
interface TradeHouseDesign {
  build: (builder: HarborBuilder) => void;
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
  grange: [
    { build: buildGreatBarn, emblemPlace: [0, -3.4] },
    { build: buildOpenHayLoft, emblemPlace: [-7.4, -3.4] },
    { build: buildSiloBarn, emblemPlace: [4, -3.4] },
    { build: buildSheepfold, emblemPlace: [2, -5.2] },
    { build: buildTitheBarn, emblemPlace: [-9, -3.4] },
  ],
  moulin: [
    { build: buildTowerMill, emblemPlace: [0, 0] },
    { build: buildPostMill, emblemPlace: [0, 0] },
    { build: buildGalleryMill, emblemPlace: [0, 0] },
    { build: buildJibMill, emblemPlace: [0, 0] },
    { build: buildMillerHouse, emblemPlace: [0, 0] },
  ],
  entrepot: [
    { build: buildGreatWarehouse, emblemPlace: [0, -7] },
    { build: buildThreeNaveWarehouse, emblemPlace: [0, -2.6] },
    { build: buildCourtyardWarehouse, emblemPlace: [0, -7] },
    { build: buildOpenDepot, emblemPlace: [-11.4, -5] },
    { build: buildCustomsWarehouse, emblemPlace: [-3.4, -6] },
  ],
  grue: [
    { build: buildTreadwheelCrane, emblemPlace: [0, 0] },
    { build: buildTwinWheelCrane, emblemPlace: [0, 0] },
    { build: buildTowerCrane, emblemPlace: [0, 0] },
    { build: buildCounterweightCrane, emblemPlace: [0, 0] },
    { build: buildCapstanCrane, emblemPlace: [0, 0] },
  ],
  caisses: [
    { build: buildStackedCrates, emblemPlace: [0, 0] },
    { build: buildBarrels, emblemPlace: [0, 0] },
    { build: buildCaskStack, emblemPlace: [0, 0] },
    { build: buildProvisions, emblemPlace: [0, 0] },
    { build: buildCoveredGoods, emblemPlace: [0, 0] },
  ],
  tente: [
    { build: buildTravelTent, emblemPlace: [0, 0] },
    { build: buildRoundPavilion, emblemPlace: [0, 0] },
    { build: buildGreatPavilion, emblemPlace: [0, 0] },
    { build: buildHideTent, emblemPlace: [0, 0] },
    { build: buildBivouac, emblemPlace: [0, 0] },
  ],
  tombes: [
    { build: buildCalvaryClose, emblemPlace: [0, 0] },
    { build: buildTreeCircle, emblemPlace: [0, 0] },
    { build: buildMausoleumGarden, emblemPlace: [0, 0] },
    { build: buildOldGraveyard, emblemPlace: [0, 0] },
    { build: buildFieldOfCrosses, emblemPlace: [0, 0] },
  ],
};

/** Demi-côtés de l'image, ombre portée et fumée comprises. */
const IMAGE_BOXES: Record<TradeHouseType, ImageBox> = {
  taverne: { halfWidth: 24, halfHeight: 22 },
  forge: { halfWidth: 24, halfHeight: 22 },
  grange: { halfWidth: 26, halfHeight: 17 },
  moulin: { halfWidth: 24, halfHeight: 24 },
  entrepot: { halfWidth: 30, halfHeight: 20 },
  grue: { halfWidth: 22, halfHeight: 16 },
  caisses: { halfWidth: 12, halfHeight: 12 },
  tente: { halfWidth: 13, halfHeight: 13 },
  tombes: { halfWidth: 13, halfHeight: 13 },
};

/** Première graine des cimetières, celle de la planche validée ; celle des autres vient de la première lettre du type. */
const GRAVEYARD_SEED = 911;
const firstSeedOf = (type: TradeHouseType): number => (type === 'tombes' ? GRAVEYARD_SEED : type.charCodeAt(0) + 7);

/** Encre et couleurs communes du style ; un cimetière a un contour plus fin. */
function houseLookOf(type: TradeHouseType, styleId: string): HouseLook {
  const look = HOUSE_LOOKS[styleId];
  if (type !== 'tombes') return look;
  return { ...look, outlineWidth: look.outlineWidth * TRADE_HOUSE_LOOKS[styleId].graveyard.outlineShare };
}

/** Un de ces bâtiments à poser sur un plan de ville, dessiné selon le style de la carte. */
export const tradeHouseAsset = (name: string, type: TradeHouseType, radius: number) => ({
  n: name,
  r: radius,
  d: (context: CanvasRenderingContext2D, item?: Partial<MapItem>) => drawTradeHouse(context, type, item),
});

/** Où peindre l'emblème du métier dans le repère d'un bâtiment : au milieu, sauf pour ceux de ce dossier. */
export const emblemPlaceOf = ({ t: type, v: variantValue }: MapItem): Point =>
  isTradeHouse(type) ? DESIGNS[type][tradeHouseModelOf(type, variantValue)].emblemPlace : [0, 0];

/** Dessine le bâtiment au centre du repère, déjà tourné et peut-être retourné en miroir. */
function drawTradeHouse(context: CanvasRenderingContext2D, type: TradeHouseType, item?: Partial<MapItem>) {
  const styleId = activeMapStyle.current.id in TRADE_HOUSE_LOOKS ? activeMapStyle.current.id : 'aquarelle',
    model = tradeHouseModelOf(type, item?.v);
  drawBuildingImage(context, `${type}/${model}`, IMAGE_BOXES[type], (imageContext, light) => {
    // la même graine pour tous les styles et tous les éclairages : le bâtiment garde ses détails
    const random = fixedSequence(firstSeedOf(type) + model * 41),
      pen = new SacredPen(imageContext, houseLookOf(type, styleId), SACRED_ACCENTS[styleId], random, light),
      scene = new TradeHouseScene(pen, TRADE_HOUSE_LOOKS[styleId]);
    DESIGNS[type][model].build(new HarborBuilder(scene));
    scene.draw();
  });
}
