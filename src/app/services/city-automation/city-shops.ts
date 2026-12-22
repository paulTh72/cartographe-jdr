/**
 * city-shops
 * Donne des métiers aux maisons automatiques d'une ville existante, et les leur retire. Une maison posée à la main,
 * ou dont le métier a été choisi à la main, n'est pas changée : elle compte seulement parmi les commerces déjà là.
 */
import { CITY_MARKS } from '../../models/city-automation.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData, MapItem } from '../../models/map.model.js';
import type { CityGen } from '../generators/city/city-context.js';
import type { SettlementType } from '../generators/city/city-profiles.js';
import { assignTrades, isGeneratedInnName } from '../generators/city/city-trades.js';

/** Type de lieu dont la ville reçoit les commerces, pour chaque quantité (1 à 5). */
const SHOPS_LIKE: SettlementType[] = ['village', 'bourg', 'ville', 'grandeville', 'capitale'];

/** Un bâtiment dont on peut choisir le métier : automatique, et sans métier choisi à la main. */
const canReceiveTrade = (item: MapItem) => item.auto === CITY_MARKS.house && (!item.trade || hasAutomaticTrade(item));

/** Une maison automatique dont le métier l'est aussi. */
export const hasAutomaticTrade = (item: MapItem) =>
  item.auto === CITY_MARKS.house && !!item.trade && item.trade === item.autoTrade;

/** Donne des métiers aux maisons automatiques. Renvoie faux s'il n'y a pas de maison. */
export function openShops(cityMap: MapData): boolean {
  const houses = cityMap.objs.filter(canReceiveTrade);
  if (!houses.length) return false;
  // les autres sont montrés au générateur sous forme de copies : il peut les lire, pas les changer
  const others = cityMap.objs.filter((item) => item.t !== 'text' && !canReceiveTrade(item) && !isIdleHouse(item));
  assignTrades({
    W: cityMap.w,
    H: cityMap.h,
    cityMap: { ...cityMap, objs: [...others.map((item) => ({ ...item })), ...houses] },
    rand: Math.random,
    opts: { settlement: SHOPS_LIKE[toolOptions.cityShopAmount - 1] },
  } as CityGen);
  return true;
}

/** Une maison sans métier où le générateur ne doit pas en mettre : elle ne lui est pas montrée. */
const isIdleHouse = (item: MapItem) => ['maison', 'maisonL', 'demeure'].includes(item.t) && !item.trade;

/** Retire les métiers automatiques, avec le nom d'auberge donné en même temps. Renvoie faux s'il n'y en avait pas. */
export function closeShops(cityMap: MapData): boolean {
  const shops = cityMap.objs.filter(hasAutomaticTrade);
  for (const shop of shops) {
    delete shop.trade;
    delete shop.autoTrade;
    if (shop.t !== 'taverne' && isGeneratedInnName(shop.label || '')) shop.label = '';
  }
  return shops.length > 0;
}
