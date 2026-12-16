/**
 * settlement-assets
 * Les icônes illustrées des lieux habités de la carte du monde, à ajouter aux icônes du monde :
 * hameau, village, bourg, ville, grande ville, capitale, château et tour.
 * Toutes ont le même point de vue de trois quarts et la même lumière ; chaque rang a sa silhouette
 * (clocher, palissade, remparts, cathédrale, palais, donjon), et chaque lieu tire ses variations
 * (toits, arbres, champ, bannières) de sa graine.
 * Les clés (`hameau`…) sont enregistrées dans les cartes : elles ne se renomment pas.
 */
import { drawCapital } from './capital-icon.js';
import { drawCastle, drawLoneTower } from './castle-icons.js';
import { drawCity, drawTown } from './town-icons.js';
import { drawHamlet, drawMarketTown, drawVillage } from './village-icons.js';

/** Les lieux habités : nom affiché, rayon de l'icône et dessin. */
export const SETTLEMENT_ASSETS = {
  hameau: { n: 'Hameau', r: 10, d: drawHamlet },
  village: { n: 'Village', r: 13, d: drawVillage },
  bourg: { n: 'Petite ville', r: 15, d: drawMarketTown },
  ville: { n: 'Ville', r: 18, d: drawTown },
  grandeville: { n: 'Grande ville', r: 21, d: drawCity },
  capitale: { n: 'Capitale', r: 24, d: drawCapital },
  chateau: { n: 'Château', r: 15, d: drawCastle },
  tour: { n: 'Tour', r: 12, d: drawLoneTower },
};
