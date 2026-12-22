/**
 * castle-image
 * Les châteaux des plans de ville : quinze modèles, les mêmes dans tous les styles de carte. Le modèle suit la variante
 * de l'élément, et son dessin est gardé en mémoire comme celui des maisons (building-images).
 */
import { castleModelOf } from '../../models/castle.model.js';
import type { MapItem } from '../../models/map.model.js';
import { activeMapStyle } from '../../core/render-style.js';
import { drawBuildingImage, type ImageBox } from '../city-houses/building-images.js';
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

/** Demi-côtés de l'image, ombre portée comprise : le château lui-même tient dans 31. */
const IMAGE_BOX: ImageBox = { halfWidth: 42, halfHeight: 42 };

/** Dessine un château au centre du repère, déjà tourné et peut-être retourné en miroir. */
export function drawCastle(context: CanvasRenderingContext2D, castle?: Partial<MapItem>) {
  const styleId = activeMapStyle.current.id in CASTLE_LOOKS ? activeMapStyle.current.id : 'aquarelle',
    model = castleModelOf(castle?.v);
  drawBuildingImage(context, `chateau/${model}`, IMAGE_BOX, (imageContext, light) => {
    // la même graine pour tous les styles et tous les éclairages : le château garde ses détails
    const random = fixedSequence(model * 31 + 9),
      scene = new CastleScene(imageContext, CASTLE_LOOKS[styleId], HOUSE_LOOKS[styleId], random, light);
    CASTLE_DESIGNS[model](new CastleBuilder(scene));
    scene.draw();
  });
}
