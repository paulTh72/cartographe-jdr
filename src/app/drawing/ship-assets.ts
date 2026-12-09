/**
 * ship-assets
 * Navires qu'on pose à la main sur la carte du monde (outil Lieux, étape Détails) :
 * barque, cogue, caravelle et galion. Ce sont les mêmes dessins que les navires
 * des ports des villes, tirés de `city-roles`.
 */
import { drawLoneShip } from './city-roles.js';
import { seedIconRandom } from './watercolor.js';

/** Icône d'un navire : nom affiché, rayon (pour la sélection) et dessin. */
interface ShipAsset {
  n: string;
  r: number;
  d(c: CanvasRenderingContext2D, o: object): void;
}

/** Fabrique l'icône d'un navire de taille `tier` (0 barque … 3 galion). */
function shipAsset(name: string, tier: number, radius: number): ShipAsset {
  return {
    n: name,
    r: radius,
    d(c, o) {
      seedIconRandom(o);
      drawLoneShip(c, tier);
    },
  };
}

/**
 * Navires de la carte du monde, du plus petit au plus grand.
 * `navire` est la clé des cartes déjà enregistrées (et des navires de la génération) :
 * elle ne change pas, et dessine désormais une cogue.
 */
export const SHIP_ASSETS: Record<string, ShipAsset> = {
  barque: shipAsset('Barque', 0, 8),
  navire: shipAsset('Cogue', 1, 11),
  caravelle: shipAsset('Caravelle', 2, 15),
  galion: shipAsset('Galion', 3, 19),
};

/** Clés des navires, dans l'ordre de la palette. */
export const SHIP_KEYS = Object.keys(SHIP_ASSETS);
