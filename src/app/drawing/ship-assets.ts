/**
 * ship-assets
 * Navires qu'on pose à la main sur la carte du monde (outil Placer, étape Décoration) : dix modèles, de la barque de
 * pêche au vaisseau fantôme, aux couleurs du style de la carte. Chaque modèle a son fichier dans `ships/`.
 * Les ports des villes en reprennent quelques-uns (`ships/port-ships.ts`).
 */
import type { MapItem } from '../models/map.model.js';
import { drawCaravel } from './ships/caravel.js';
import { drawCarrack } from './ships/carrack.js';
import { drawCog } from './ships/cog.js';
import { drawFishingBoat } from './ships/fishing-boat.js';
import { drawGalleon } from './ships/galleon.js';
import { drawGalley } from './ships/galley.js';
import { drawGhostShip } from './ships/ghost-ship.js';
import { drawJunk } from './ships/junk.js';
import { drawLongship } from './ships/longship.js';
import { drawPirateShip } from './ships/pirate-ship.js';
import { SHIP_FRAME, shipImage, type ShipModel } from './ships/ship-image.js';
import { iconRandom, seedIconRandom } from './watercolor.js';

/** Icône d'un navire : nom affiché, rayon (pour la sélection) et dessin. */
interface ShipAsset {
  n: string;
  r: number;
  d(c: CanvasRenderingContext2D, item: Partial<MapItem>): void;
  /** Dessine le navire à l'échelle `scale`, flottaison à y = 0, proue à droite (`facing` 1) ou à gauche (-1). */
  drawAtWaterline(c: CanvasRenderingContext2D, scale: number, facing: 1 | -1): void;
}

/** Taille sur la carte : unités de carte pour une unité de dessin. */
const DRAWING_SCALE = 0.5;

/** Recopie l'image du navire, avec sa ligne de flottaison à `waterlineY` (en unités de dessin). */
function drawShipImage(
  c: CanvasRenderingContext2D,
  model: ShipModel,
  scale: number,
  facing: 1 | -1,
  waterlineY: number,
) {
  c.save();
  c.scale(scale * facing, scale);
  const { a, b } = c.getTransform(),
    image = shipImage(model, Math.hypot(a, b));
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(image, SHIP_FRAME.left, SHIP_FRAME.top + waterlineY, SHIP_FRAME.width, SHIP_FRAME.height);
  c.restore();
}

/** Fabrique l'icône d'un navire ; `height` est celle de son dessin, pour le centrer sur le point du lieu. */
function shipAsset(name: string, radius: number, height: number, model: ShipModel): ShipAsset {
  return {
    n: name,
    r: radius,
    d(c, item) {
      seedIconRandom(item);
      drawShipImage(c, model, DRAWING_SCALE, iconRandom() < 0.5 ? -1 : 1, height / 2);
    },
    drawAtWaterline(c, scale, facing) {
      drawShipImage(c, model, scale, facing, 0);
    },
  };
}

/**
 * Navires de la carte du monde, du plus petit au plus grand, puis les navires de légende.
 * Leurs clés sont enregistrées dans les cartes et ne changent pas ; `navire`, celle des navires posés d'office dans les anciens mondes générés,
 * dessine une cogue.
 */
export const SHIP_ASSETS: Record<string, ShipAsset> = {
  barque: shipAsset('Barque de pêche', 11, 36, { key: 'barque', seed: 3, draw: drawFishingBoat }),
  navire: shipAsset('Cogue', 20, 78, { key: 'navire', seed: 4, draw: drawCog }),
  drakkar: shipAsset('Drakkar', 23, 66, { key: 'drakkar', seed: 5, draw: drawLongship }),
  galere: shipAsset('Galère', 26, 70, { key: 'galere', seed: 6, draw: drawGalley }),
  caravelle: shipAsset('Caravelle', 24, 88, { key: 'caravelle', seed: 7, draw: drawCaravel }),
  caraque: shipAsset('Caraque', 26, 97, { key: 'caraque', seed: 3, draw: drawCarrack }),
  galion: shipAsset('Galion', 28, 103, { key: 'galion', seed: 3, draw: drawGalleon }),
  jonque: shipAsset('Jonque', 26, 101, { key: 'jonque', seed: 4, draw: drawJunk }),
  navirepirate: shipAsset('Navire pirate', 28, 102, { key: 'navirepirate', seed: 5, draw: drawPirateShip }),
  vaisseaufantome: shipAsset('Vaisseau fantôme', 26, 90, { key: 'vaisseaufantome', seed: 6, draw: drawGhostShip }),
};

/** Clés des navires, dans l'ordre de la palette. */
export const SHIP_KEYS = Object.keys(SHIP_ASSETS);
