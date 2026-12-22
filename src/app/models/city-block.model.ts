/**
 * city-block.model
 * Le bâti d'un plan de ville : des maisons séparées, ou des îlots serrés (élément 'ilot') dessinés de trois façons.
 * Les valeurs et les noms de champs sont enregistrés dans les cartes : ne pas les changer.
 */
import type { MapItem } from './map.model.js';

/** Façon de dessiner un îlot : toits serrés, masse gravée à la plume, ou maisons autour d'une cour. */
export type CityBlockKind = 'toits' | 'grave' | 'cour';
export const CITY_BLOCK_KINDS: CityBlockKind[] = ['toits', 'grave', 'cour'];

/** Bâti d'une ville : ses maisons séparées, ou une sorte d'îlots. */
export type CityFabric = 'maisons' | CityBlockKind;
export type CityFabricChoice = CityFabric | 'hasard';
export const SEPARATE_HOUSES = 'maisons';

/** Type des éléments qui sont des îlots. */
export const CITY_BLOCK_TYPE = 'ilot';

/** Un îlot posé : son contour autour de son centre, en unités de dessin, et sa façon d'être dessiné. */
export interface CityBlock extends MapItem {
  outline: number[][];
  blockKind: CityBlockKind;
}

/** Les bâtis proposés : valeur, texte et bulle d'aide. */
export const CITY_FABRIC_CHOICES: [CityFabric, string, string][] = [
  [SEPARATE_HOUSES, 'Maisons séparées', 'Chaque maison dessinée une par une, le long des rues'],
  ['toits', 'Toits serrés', 'Petits îlots de toits mitoyens, séparés par des ruelles'],
  ['grave', 'Îlots gravés', 'Petits îlots pleins et hachurés, comme sur un vieux plan'],
  ['cour', 'Îlots à cour', 'Îlots plus grands, avec des cours et des jardins au milieu'],
];

/** Le bâti demandé, ou un au hasard. Le tirage n'a lieu que si on demande le hasard. */
export function chooseCityFabric(requested: CityFabricChoice | undefined, rand: () => number): CityFabric {
  if (requested !== 'hasard') return requested || SEPARATE_HOUSES;
  return CITY_FABRIC_CHOICES[Math.floor(rand() * CITY_FABRIC_CHOICES.length)][0];
}

/** Contour d'un îlot posé à la main, qui n'en a pas à lui. */
const DEFAULT_OUTLINE = [
  [-17, -12],
  [16, -14],
  [18, 11],
  [-15, 13],
];

/** Contour d'un îlot, ou celui par défaut s'il manque ou n'est pas lisible. */
export function blockOutlineOf(item: Partial<MapItem>): number[][] {
  const { outline } = item;
  const isReadable =
    Array.isArray(outline) &&
    outline.length > 2 &&
    outline.every((point) => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1]));
  return isReadable ? outline : DEFAULT_OUTLINE;
}

/** Façon de dessiner un îlot ; posé à la main, il en tire une avec son propre hasard. */
export function blockKindOf(item: Partial<MapItem>): CityBlockKind {
  if (CITY_BLOCK_KINDS.includes(item.blockKind)) return item.blockKind;
  return CITY_BLOCK_KINDS[Math.floor((item.v || 0) * CITY_BLOCK_KINDS.length) % CITY_BLOCK_KINDS.length];
}
