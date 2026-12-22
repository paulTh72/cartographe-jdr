/**
 * city-trades
 * Génération d'une ville : métiers et commerces, l'avant-dernière étape qui tire au hasard (avant la matière du port).
 *
 * Elle vient après toutes celles qui placent quelque chose (et après le retournement du plan) : ses tirages ne déplacent
 * donc aucune maison des villes déjà générées, ils ne font que choisir les métiers et les noms.
 * Étapes : nom unique de chaque auberge, logo des tavernes et forges, liste des commerces selon
 * la taille du lieu, puis pour chaque commerce la maison la mieux placée (quartier, marché, porte, eau).
 */
import { appState } from '../../../core/state.js';
import { isSquarePaving } from '../../../models/terrain.model.js';
import { CITY_BLOCK_TYPE } from '../../../models/city-block.model.js';
import type { MapItem } from '../../../models/map.model.js';
import type { SettlementType } from './city-profiles.js';
import type { CityGen } from './city-context.js';

/** Début du nom des commerces qui ont un nom : l'auberge et la taverne. */
const INN_PREFIXES: Record<string, string> = { e_auberge: 'Auberge ', e_taverne: 'Taverne ' };

/** Noms d'auberge et de taverne : une ville n'en donne jamais deux fois le même. */
const INN_NAMES = [
  'du Sanglier',
  'de la Licorne',
  'du Dragon vert',
  'des Trois Lunes',
  'du Pendu',
  'du Chat qui dort',
  'de la Chope dorée',
  'du Cerf blanc',
  "de l'Ours brun",
  'du Coq hardi',
  'de la Marmite',
  'du Griffon',
  'des Deux Clés',
  'du Vieux Chêne',
  'de la Sirène',
  'du Loup gris',
  'du Soleil levant',
  'de la Lanterne',
];

/** Nombre de commerces de chaque type de lieu, en plus des tavernes et forges déjà bâties. */
const SHOP_COUNT: Record<SettlementType, number> = {
  hameau: 1,
  village: 4,
  bourg: 8,
  ville: 16,
  grandeville: 22,
  capitale: 30,
};

/** Métiers qu'on trouve à partir de chaque type de lieu, du plus courant au plus rare. */
const TRADES_BY_SETTLEMENT: [SettlementType, string[]][] = [
  ['hameau', ['e_taverne']],
  ['village', ['e_forgeron', 'e_magasin', 'e_boulanger']],
  ['bourg', ['e_auberge', 'e_boucher', 'e_charpentier', 'e_ecurie', 'e_poissonnier', 'e_herboriste', 'e_tonnelier']],
  ['ville', ['e_tailleur', 'e_cuir', 'e_bottier', 'e_armurier', 'e_alchimiste']],
  ['grandeville', ['e_orfevre', 'e_changeur', 'e_libraire']],
  ['capitale', ['e_mage']],
];

/** Ordre des types de lieu, du plus petit au plus grand. */
const SETTLEMENT_ORDER: SettlementType[] = ['hameau', 'village', 'bourg', 'ville', 'grandeville', 'capitale'];

/** Commerces qui reviennent plusieurs fois dans une grande ville, une fois que chaque métier a le sien. */
const COMMON_TRADES = ['e_boulanger', 'e_taverne', 'e_magasin', 'e_boucher', 'e_tailleur', 'e_auberge', 'e_forgeron'];

/** Métiers préférés de chaque quartier (codes des quartiers : voir DISTRICTS). */
const DISTRICT_TRADES: Record<string, string[]> = {
  '1': ['e_orfevre', 'e_libraire', 'e_mage', 'e_tailleur'],
  '2': ['e_magasin', 'e_tailleur', 'e_orfevre', 'e_changeur', 'e_boulanger', 'e_boucher'],
  '3': ['e_forgeron', 'e_tonnelier', 'e_cuir', 'e_charpentier', 'e_bottier', 'e_armurier'],
  '4': ['e_boulanger', 'e_boucher', 'e_taverne', 'e_bottier'],
  '5': ['e_herboriste', 'e_libraire', 'e_alchimiste'],
  '6': ['e_poissonnier', 'e_tonnelier', 'e_taverne', 'e_magasin'],
};

/** Métiers qui s'installent près des portes de la ville (voyageurs et chevaux). */
const GATE_TRADES = ['e_ecurie', 'e_auberge'];
/** Métier qui n'existe qu'au bord de l'eau. */
const WATER_TRADES = ['e_poissonnier'];
/** Portes de la ville : du rempart ou de la palissade. */
const GATE_TYPES = ['porte', 'porte_palissade'];
/** Maisons qui peuvent devenir un commerce. */
export const SHOP_HOUSES = ['maison', 'maisonL', 'demeure', CITY_BLOCK_TYPE];

/** Bonus d'une maison dans un quartier qui aime ce métier (en points de score). */
const DISTRICT_BONUS = 3;
/** Bonus de la maison collée au marché, ou à la porte pour l'écurie et l'auberge ; il baisse avec la distance. */
const PLACE_BONUS = 3;
/** Distance (en unités de dessin) où le bonus de place est tombé à un tiers environ. */
const PLACE_BONUS_DISTANCE = 160;
/** Le poissonnier se tient à moins de cette distance de l'eau. */
const WATER_TRADE_MAX_DISTANCE = 70;
/** Deux commerces du même métier restent à cette distance l'un de l'autre, sinon gros malus. */
const SAME_TRADE_SPACING = 200;
/** Malus d'une maison trop près d'un commerce du même métier. */
const SAME_TRADE_PENALTY = 6;
/** Part de hasard dans le choix de la maison : deux villes ne rangent pas leurs commerces pareil. */
const SCORE_JITTER = 2;

/** Ce que l'étape sait du plan déjà fini : où sont le marché, les portes et l'eau. */
interface TradeSurroundings {
  houses: MapItem[];
  marketCenter: number[] | null;
  gates: number[][];
  waterPoints: number[][];
  districtOf: (item: MapItem) => string;
}

/** Donne des métiers et des noms aux bâtiments de la ville : logos sur les toits, auberges sans doublon. */
export function assignTrades(c: CityGen) {
  const items = c.cityMap.objs;
  nameInnsWithoutDuplicates(c, items);
  for (const item of items) {
    if (item.t === 'taverne') item.trade = 'e_taverne';
    if (item.t === 'forge') item.trade = 'e_forgeron';
  }
  const surroundings = describeSurroundings(c);
  const builtForges = items.some((item) => item.t === 'forge');
  const trades = chooseShopList(c, surroundings, builtForges);
  for (const trade of trades) {
    const house = chooseShopHouse(c, surroundings, trade, items);
    if (!house) continue;
    house.trade = trade;
    if (INN_PREFIXES[trade]) house.label = innName(c, items, INN_PREFIXES[trade]);
  }
  for (const item of items) if (item.trade) item.autoTrade = item.trade;
}

/** Le nom d'auberge ou de taverne que la génération a donné avec le métier, s'il n'a pas été changé. */
export const isGeneratedInnName = (label: string) =>
  Object.values(INN_PREFIXES).some((prefix) => INN_NAMES.some((name) => label === prefix + name));

/** Les auberges déjà bâties gardent leur nom s'il est unique ; sinon elles en reçoivent un autre. */
function nameInnsWithoutDuplicates(c: CityGen, items: MapItem[]) {
  const seen = new Set<string>();
  for (const item of items) {
    if (item.t !== 'taverne' || !item.label) continue;
    if (seen.has(item.label)) item.label = innName(c, items, INN_PREFIXES.e_auberge);
    seen.add(item.label);
  }
}

/** Un nom d'auberge ou de taverne pas encore pris dans la ville, sous l'une ou l'autre enseigne (vide si la liste est épuisée). */
function innName(c: CityGen, items: MapItem[], prefix: string) {
  const labels = items.map((item) => item.label || '');
  const free = INN_NAMES.filter((name) => !labels.some((label) => label.endsWith(' ' + name)));
  return free.length ? prefix + free[(c.rand() * free.length) | 0] : '';
}

/** Repère le marché (dalles de la grande place), les portes, l'eau et les maisons qui peuvent devenir un commerce. */
function describeSurroundings(c: CityGen): TradeSurroundings {
  const { W, H, cityMap } = c,
    cellSize = appState.cellSize,
    plazaCells: number[][] = [],
    waterPoints: number[][] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const cell = cityMap.cells[y * W + x],
        center = [(x + 0.5) * cellSize, (y + 0.5) * cellSize];
      if (isSquarePaving(cell)) plazaCells.push(center);
      if (cell === 'e') waterPoints.push(center);
    }
  for (const path of cityMap.paths) if (path.t === 'riviere' || path.t === 'quai') waterPoints.push(...path.pts);
  const marketCenter = plazaCells.length ? averagePoint(plazaCells) : null;
  const districtOf = (item: MapItem) => {
    const cellX = Math.floor(item.x / cellSize),
      cellY = Math.floor(item.y / cellSize);
    return cityMap.dist?.[cellY * W + cellX] || '0';
  };
  return {
    houses: cityMap.objs.filter((item) => SHOP_HOUSES.includes(item.t)),
    marketCenter,
    gates: cityMap.objs.filter((item) => GATE_TYPES.includes(item.t)).map((item) => [item.x, item.y]),
    waterPoints,
    districtOf,
  };
}

/** Le point moyen d'une liste de points. */
function averagePoint(points: number[][]) {
  const sum = points.reduce((total, point) => [total[0] + point[0], total[1] + point[1]], [0, 0]);
  return [sum[0] / points.length, sum[1] / points.length];
}

/**
 * Les commerces de la ville : d'abord un de chaque métier permis par sa taille (du plus courant au plus rare),
 * puis, dans une grande ville, des boulangeries, tavernes… en plus. Pas de poissonnier loin de l'eau.
 */
function chooseShopList(c: CityGen, surroundings: TradeSurroundings, builtForges: boolean) {
  const settlement = c.opts.settlement || 'ville',
    count = SHOP_COUNT[settlement] ?? SHOP_COUNT.ville,
    rank = SETTLEMENT_ORDER.indexOf(settlement);
  const allowed = TRADES_BY_SETTLEMENT.filter(([from]) => SETTLEMENT_ORDER.indexOf(from) <= rank)
    .flatMap(([, trades]) => trades)
    .filter((trade) => !(builtForges && trade === 'e_forgeron'))
    .filter((trade) => !WATER_TRADES.includes(trade) || surroundings.waterPoints.length > 0);
  const trades = allowed.slice(0, count);
  const common = COMMON_TRADES.filter((trade) => allowed.includes(trade));
  while (trades.length < count && common.length) trades.push(common[(c.rand() * common.length) | 0]);
  return trades;
}

/** La maison la mieux placée pour ce métier, ou null s'il n'y en a pas (ou plus) de libre. */
function chooseShopHouse(c: CityGen, surroundings: TradeSurroundings, trade: string, items: MapItem[]) {
  const sameTrade = items.filter((item) => item.trade === trade);
  let best: MapItem | null = null,
    bestScore = -Infinity;
  for (const house of surroundings.houses) {
    if (house.trade) continue;
    const score = scoreShopHouse(surroundings, trade, house, sameTrade);
    if (score === null) continue;
    const jitteredScore = score + c.rand() * SCORE_JITTER;
    if (jitteredScore > bestScore) {
      best = house;
      bestScore = jitteredScore;
    }
  }
  return best;
}

/** Score d'une maison pour un métier : son quartier, sa place (marché, porte ou eau), ses voisins du même métier. */
function scoreShopHouse(surroundings: TradeSurroundings, trade: string, house: MapItem, sameTrade: MapItem[]) {
  const distanceTo = (points: number[][]) =>
    points.reduce((nearest, point) => Math.min(nearest, Math.hypot(point[0] - house.x, point[1] - house.y)), Infinity);
  if (WATER_TRADES.includes(trade) && distanceTo(surroundings.waterPoints) > WATER_TRADE_MAX_DISTANCE) return null;
  const district = surroundings.districtOf(house);
  let score = DISTRICT_TRADES[district]?.includes(trade) ? DISTRICT_BONUS : 0;
  const anchors = GATE_TRADES.includes(trade)
    ? surroundings.gates
    : surroundings.marketCenter
      ? [surroundings.marketCenter]
      : [];
  if (anchors.length) score += PLACE_BONUS * Math.exp(-distanceTo(anchors) / PLACE_BONUS_DISTANCE);
  const nearestSameTrade = distanceTo(sameTrade.map((item) => [item.x, item.y]));
  if (nearestSameTrade < SAME_TRADE_SPACING) score -= SAME_TRADE_PENALTY;
  return score;
}
