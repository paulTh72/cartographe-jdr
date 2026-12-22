/**
 * district-names
 * Les noms automatiques des quartiers : un par quartier d'un seul tenant, écrit au milieu, sauf s'il en a déjà un.
 */
import { INK } from '../../core/constants.js';
import { newUniqueId, round1, shuffle } from '../../core/utils/math.util.js';
import { CITY_MARKS, DISTRICT_NAME_SIZE, NO_DISTRICT } from '../../models/city-automation.model.js';
import type { MapData, MapItem } from '../../models/map.model.js';
import { DISTRICTS } from '../../models/terrain.model.js';
import { DISTRICT_NAMES } from '../generators/city/city-finishing.js';
import { spreadNamesApart } from '../label-spacing.service.js';
import { distancesToCells, findPavedAreas } from './city-surroundings.js';

/** Noms en plus de ceux du générateur, pour varier quand on relance. */
const MORE_DISTRICT_NAMES: Record<string, string[]> = {
  '1': ['Quartier des Nobles', 'Les Hauts-Hôtels'],
  '2': ['Quartier des Changeurs', 'Les Halles'],
  '3': ['Quartier des Forges', 'Quartier des Tisserands'],
  '4': ['Les Venelles', 'Basse-Ville'],
  '5': ['Quartier des Cloches', 'Quartier des Pèlerins'],
  '6': ['Quartier des Pêcheurs', 'Les Docks'],
  '7': ['Quartier des Casernes', "Quartier de l'Arsenal", 'Quartier de la Garde'],
};
/** Un quartier plus petit que ce nombre de cases n'a pas de nom : il ne tiendrait pas dedans. */
const SMALLEST_NAMED_DISTRICT = 25;
/** Un texte plus petit nomme une place ou une rue, pas un quartier ni un faubourg. */
const SMALLEST_DISTRICT_TEXT = 15;
/** Un texte nomme encore un quartier s'il est à moins de ce nombre de cases de son bord. */
const NAME_REACH = 2;
/** Être à plus de ce nombre de cases du bord du quartier n'est pas mieux pour un nom. */
const ENOUGH_ROOM = 4;
/** Poids de l'écart au milieu du quartier, face à la distance à son bord. */
const OFF_MIDDLE_PENALTY = 0.15;

/** Un nom automatique que l'utilisateur n'a pas réécrit. */
export const isAutomaticName = (item: MapItem) => item.auto === CITY_MARKS.districtName && !item.hand;

/** Écrit le nom de chaque quartier qui n'en a pas. Renvoie leur nombre. */
export function nameDistricts(cityMap: MapData): number {
  const { cs, w } = cityMap,
    title = cityMap.name.toUpperCase(),
    districtTexts = cityMap.objs.filter(
      (item) => item.t === 'text' && item.size >= SMALLEST_DISTRICT_TEXT && item.text !== title,
    ),
    isNamed = (area: number[]) =>
      districtTexts.some((text) =>
        area.some(
          (cell) => Math.hypot(text.x / cs - (cell % w) - 0.5, text.y / cs - Math.floor(cell / w) - 0.5) <= NAME_REACH,
        ),
      ),
    usedNames = new Set(cityMap.objs.map((item) => item.text)),
    newNames = new Set<MapItem>();
  for (const code of Object.keys(DISTRICTS).filter((district) => district !== NO_DISTRICT)) {
    const names = shuffle([...(DISTRICT_NAMES[code] || []), ...MORE_DISTRICT_NAMES[code]]);
    for (const area of findPavedAreas(cityMap.dist, w, (district) => district === code)) {
      if (area.length < SMALLEST_NAMED_DISTRICT || isNamed(area)) continue;
      const text = names.find((name) => !usedNames.has(name));
      if (!text) break;
      usedNames.add(text);
      newNames.add(createName(cityMap, area, text));
    }
  }
  cityMap.objs.push(...newNames);
  if (newNames.size) spreadNamesApart(cityMap, (item) => newNames.has(item));
  return newNames.size;
}

/** Le nom, au milieu de la partie la plus large du quartier. */
function createName(cityMap: MapData, area: number[], text: string): MapItem {
  const { cs, w, h } = cityMap,
    inArea = new Set(area),
    letters = cityMap.dist.map((_, cell) => (inArea.has(cell) ? 'in' : 'out')),
    distanceToEdge = distancesToCells(letters, w, h, (letter) => letter === 'out'),
    middleColumn = area.reduce((sum, cell) => sum + (cell % w), 0) / area.length,
    middleRow = area.reduce((sum, cell) => sum + Math.floor(cell / w), 0) / area.length,
    score = (cell: number) =>
      Math.min(ENOUGH_ROOM, distanceToEdge[cell]) -
      Math.hypot((cell % w) - middleColumn, Math.floor(cell / w) - middleRow) * OFF_MIDDLE_PENALTY,
    best = area.reduce((a, b) => (score(b) > score(a) ? b : a));
  return {
    id: newUniqueId(),
    t: 'text',
    x: round1(((best % w) + 0.5) * cs),
    y: round1((Math.floor(best / w) + 0.5) * cs),
    r: 0,
    text,
    size: DISTRICT_NAME_SIZE,
    font: 'plume',
    col: INK,
    auto: CITY_MARKS.districtName,
  };
}
