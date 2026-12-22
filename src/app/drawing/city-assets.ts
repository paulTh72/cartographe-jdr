/**
 * city-assets
 * Bâtiments vus du dessus pour les plans de ville.
 */
import { INK } from '../core/constants.js';
import { drawCityBlock } from './city-blocks/block-image.js';
import { drawCastle } from './city-castles/castle-image.js';
import { houseAsset } from './city-houses/house-image.js';
import { bushAsset, treeAsset } from './city-plants/plant-image.js';
import { sacredAsset } from './sacred-buildings/sacred-image.js';
import { streetFurnitureAsset } from './street-furniture/furniture-image.js';
import { tradeHouseAsset } from './trade-houses/trade-house-image.js';
import { SHOPS } from './shop-assets.js';
import { PLAZA_ASSETS } from './plazas/plaza-assets.js';
import { drawGate, drawRoundTower } from './city-walls/wall-towers.js';
import { drawPalisadeGate, drawWatchtower } from './city-walls/palisade-towers.js';
import { drawStyledWallItem } from './wall-styles/styled-wall-items.js';
import { drawShip, shipVariantOf } from './city-harbor/ships.js';
import { drawFreeStair } from './city-relief/stairs.js';
import { BEACHED_BOAT, drawRowboat, rowboatVariantOf } from './city-harbor/small-boats.js';

function shadowRect(c, w, h) {
  c.globalAlpha = 0.24;
  c.fillStyle = '#2a1f16';
  c.fillRect(-w / 2 + 2.5, -h / 2 + 2.5, w, h);
  c.globalAlpha = 1;
}

export const CITY_ASSETS = {
  ilot: { n: 'Îlot serré', r: 16, d: drawCityBlock },
  maison: houseAsset('Maison', 'maison', 12),
  maisonL: houseAsset('Maison longue', 'maisonL', 16),
  demeure: houseAsset('Demeure', 'demeure', 22),
  grange: tradeHouseAsset('Grange', 'grange', 20),
  taverne: tradeHouseAsset('Taverne', 'taverne', 15),
  forge: tradeHouseAsset('Forge', 'forge', 13),
  eglise: sacredAsset('Église', 'eglise', 28),
  temple: sacredAsset('Temple', 'temple', 26),
  marche: streetFurnitureAsset('Étals de marché', 'marche', 20),
  tour: {
    n: 'Tour',
    r: 11,
    d(c, tower) {
      if (!drawStyledWallItem(c, tower)) drawRoundTower(c);
    },
  },
  chateau: {
    n: 'Château fort',
    r: 30,
    d: drawCastle,
  },
  porte: {
    n: 'Porte de ville',
    r: 22,
    d(c, gate) {
      if (!drawStyledWallItem(c, gate)) drawGate(c);
    },
  },
  tour_guet: {
    n: 'Tour de guet',
    r: 7,
    d(c, tower) {
      if (!drawStyledWallItem(c, tower)) drawWatchtower(c);
    },
  },
  porte_palissade: {
    n: 'Porte de palissade',
    r: 23,
    d(c, gate) {
      if (!drawStyledWallItem(c, gate)) drawPalisadeGate(c);
    },
  },
  pont: {
    n: 'Pont',
    r: 18,
    d(c) {
      shadowRect(c, 36, 12);
      c.fillStyle = '#9a7550';
      c.fillRect(-18, -6, 36, 12);
      c.strokeStyle = 'rgba(50,30,15,.5)';
      c.lineWidth = 0.6;
      c.beginPath();
      for (let x = -15; x < 18; x += 3) {
        c.moveTo(x, -6);
        c.lineTo(x, 6);
      }
      c.stroke();
      c.strokeStyle = '#5b4128';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(-18, -5.2);
      c.lineTo(18, -5.2);
      c.moveTo(-18, 5.2);
      c.lineTo(18, 5.2);
      c.stroke();
      c.strokeStyle = INK;
      c.lineWidth = 0.8;
      c.strokeRect(-18, -6, 36, 12);
    },
  },
  puits: streetFurnitureAsset('Puits', 'puits', 7),
  fontaine: streetFurnitureAsset('Fontaine', 'fontaine', 11),
  statue: streetFurnitureAsset('Statue', 'statue', 6),
  moulin: tradeHouseAsset('Moulin', 'moulin', 16),
  arbre: treeAsset,
  buisson: bushAsset,
  masure: houseAsset('Masure', 'masure', 8),
  tente: tradeHouseAsset('Tente', 'tente', 9),
  bateau: {
    n: 'Barque',
    r: 11,
    // La variante enregistrée choisit entre la barque à rames et la barque de pêche.
    d(c, o) {
      drawRowboat(c, rowboatVariantOf(o && o.v));
    },
  },
  barque_echouee: {
    n: 'Barque échouée',
    r: 10,
    d(c) {
      drawRowboat(c, BEACHED_BOAT);
    },
  },
  voilier: {
    n: 'Navire',
    r: 26,
    // La variante enregistrée choisit la cogue, la caravelle ou la caraque.
    d(c, o) {
      drawShip(c, shipVariantOf(o && o.v));
    },
  },
  escalier: {
    n: 'Escalier',
    r: 15,
    // Descend vers +x : on le tourne pour qu'il descende la falaise.
    d(c) {
      drawFreeStair(c);
    },
  },
  grue: tradeHouseAsset('Grue', 'grue', 9),
  entrepot: tradeHouseAsset('Entrepôt', 'entrepot', 22),
  tombes: {
    n: 'Tombes',
    r: 12,
    d(c) {
      for (let i = 0; i < 6; i++) {
        const x = -8 + (i % 3) * 8,
          y = -5 + Math.floor(i / 3) * 10;
        c.fillStyle = '#b9b3a8';
        c.fillRect(x - 1.8, y - 3, 3.6, 6);
        c.strokeStyle = INK;
        c.lineWidth = 0.6;
        c.strokeRect(x - 1.8, y - 3, 3.6, 6);
      }
    },
  },
  caisses: tradeHouseAsset('Caisses, tonneaux', 'caisses', 9),
  // enseignes des commerces et artisans
  ...SHOPS,
  // éléments de place et stands du marché
  ...PLAZA_ASSETS,
};
