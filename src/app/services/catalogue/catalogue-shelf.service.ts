/**
 * catalogue-shelf.service
 * L'étagère du panneau : les favoris et les dernières entrées prises dans le catalogue, complétés par des suggestions.
 * Elle ne montre que ce qui sert à l'outil actif, à l'étape en cours.
 * Elle est propre à l'utilisateur, pas à la carte : elle est gardée dans le navigateur, à part des cartes.
 */
import { STORAGE_KEY } from '../../core/constants.js';
import { CATALOGUE, STARTING_FAVORITES, type MapKind } from '../../models/catalogue.model.js';
import { familyEntries, findEntry, isForActiveTool, openMapKind, type CatalogueEntry } from './catalogue.service.js';

/** Identifiants gardés pour une sorte de carte. */
interface Shelf {
  favorites: string[];
  recents: string[];
}

const SHELF_STORAGE_KEY = STORAGE_KEY + '.catalogue';

/** Nombre d'entrées récentes gardées pour chaque sorte d'entrée : deux rangées du panneau. */
const MAX_RECENTS_PER_KIND = 6;

/** Les suggestions complètent l'étagère jusqu'à ce nombre de vignettes : deux rangées du panneau. */
const MIN_SHELF_SIZE = 6;

const startingShelf = (mapKind: MapKind): Shelf => ({ favorites: [...STARTING_FAVORITES[mapKind]], recents: [] });

const isTextList = (list: unknown): list is string[] =>
  Array.isArray(list) && list.every((text) => typeof text === 'string');

/** Lit les étagères gardées ; celles qui manquent ou sont illisibles repartent des favoris de départ. */
function readShelves(): Record<MapKind, Shelf> {
  const shelves = { world: startingShelf('world'), city: startingShelf('city') };
  try {
    const savedShelves = JSON.parse(localStorage.getItem(SHELF_STORAGE_KEY));
    for (const mapKind of ['world', 'city'] as const) {
      const savedShelf = savedShelves?.[mapKind];
      if (isTextList(savedShelf?.favorites)) shelves[mapKind].favorites = savedShelf.favorites;
      if (isTextList(savedShelf?.recents)) shelves[mapKind].recents = savedShelf.recents;
    }
  } catch (_) {
    // stockage illisible ou interdit : l'étagère de départ suffit
  }
  return shelves;
}

const shelves = readShelves();

function saveShelves() {
  try {
    localStorage.setItem(SHELF_STORAGE_KEY, JSON.stringify(shelves));
  } catch (_) {
    // sans place dans le navigateur, l'étagère ne dure que jusqu'à la fermeture
  }
}

/** Les entrées de ces identifiants qui servent à l'outil actif. */
const usableEntries = (ids: string[]): CatalogueEntry[] =>
  ids.map(findEntry).filter((entry) => entry !== undefined && isForActiveTool(entry));

export const favoriteEntries = (): CatalogueEntry[] => usableEntries(shelves[openMapKind()].favorites);

/** Les entrées récentes, sans celles qui sont déjà dans les favoris. */
export const recentEntries = (): CatalogueEntry[] =>
  usableEntries(shelves[openMapKind()].recents.filter((id) => !isFavorite(id)));

/** De quoi compléter une étagère peu remplie : la première entrée de chaque famille, puis la deuxième… */
export function suggestedEntries(): CatalogueEntry[] {
  const shownIds = [...recentEntries(), ...favoriteEntries()].map((entry) => entry.id);
  return CATALOGUE[openMapKind()]
    .flatMap((family) => familyEntries(family).map((entry, rank) => ({ entry, rank })))
    .filter(({ entry }) => isForActiveTool(entry) && !shownIds.includes(entry.id))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, Math.max(0, MIN_SHELF_SIZE - shownIds.length))
    .map(({ entry }) => entry);
}

export const isFavorite = (id: string): boolean => shelves[openMapKind()].favorites.includes(id);

/** Ajoute l'entrée en tête des favoris, ou l'en retire. */
export function toggleFavorite(id: string) {
  const shelf = shelves[openMapKind()];
  shelf.favorites = isFavorite(id) ? shelf.favorites.filter((favorite) => favorite !== id) : [id, ...shelf.favorites];
  saveShelves();
}

/** Met l'entrée en tête des récentes. */
export function rememberRecent(id: string) {
  const shelf = shelves[openMapKind()];
  const kindOf = (entryId: string) => entryId.split(':')[0],
    others = shelf.recents.filter((recent) => recent !== id),
    sameKind = others.filter((recent) => kindOf(recent) === kindOf(id)).slice(0, MAX_RECENTS_PER_KIND - 1);
  shelf.recents = [id, ...sameKind, ...others.filter((recent) => kindOf(recent) !== kindOf(id))];
  saveShelves();
}
