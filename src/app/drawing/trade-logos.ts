/**
 * trade-logos
 * Logo de métier peint sur le toit d'un bâtiment des plans de ville (forgeron, boulangerie…).
 * Ce sont les logos des enseignes « Commerces et artisans », réduits et posés au milieu du toit.
 * Ils restent droits quand le bâtiment est tourné. Le métier est gardé dans le champ `trade`
 * du bâtiment : c'est la clé de l'enseigne (`e_forgeron`…), qui ne se renomme donc jamais.
 */
import { CITY_ASSET_CATEGORIES } from '../models/asset.model.js';
import type { MapItem } from '../models/map.model.js';
import { SHOPS, SHOP_KEYS } from './shop-assets.js';
import { emblemPlaceOf } from './trade-houses/trade-house-image.js';

/** Taille du logo par rapport à l'enseigne posée seule : il tient dans la profondeur d'une maison. */
const ROOF_LOGO_SCALE = 0.7;

/** Catégories du plan de ville dont les bâtiments peuvent porter un métier. */
const TRADE_BUILDING_CATEGORIES = ['Habitations', 'Bâtiments publics'];

const TRADE_BUILDINGS = new Set(
  CITY_ASSET_CATEGORIES.filter(([name]) => TRADE_BUILDING_CATEGORIES.includes(name)).flatMap(([, keys]) => keys),
);

/** Choix du métier proposés pour un bâtiment : aucun, puis chaque enseigne. */
export const TRADE_CHOICES: [string, string][] = [
  ['', 'Aucun'],
  ...SHOP_KEYS.map((key): [string, string] => [key, SHOPS[key].n]),
];

/** Vrai si un élément de ce type est un bâtiment qui peut porter un logo de métier. */
export function canCarryTradeLogo(type: string) {
  return TRADE_BUILDINGS.has(type);
}

/**
 * Peint le logo du métier du bâtiment au milieu de son toit, si il en a un.
 * Le contexte est déjà placé, tourné et mis à l'échelle sur le bâtiment.
 */
export function drawTradeLogo(c: CanvasRenderingContext2D, building: MapItem) {
  const shop = building.trade && SHOPS[building.trade];
  if (!shop || !canCarryTradeLogo(building.t)) return;
  c.save();
  c.translate(...emblemPlaceOf(building));
  c.scale(ROOF_LOGO_SCALE, ROOF_LOGO_SCALE);
  shop.d(c, building);
  c.restore();
}
