/**
 * catalogue-shelf.service
 * L'étagère du panneau : les favoris et les dernières entrées prises dans le catalogue.
 * Elle est propre à l'utilisateur, pas à la carte : elle est gardée dans le navigateur, à part des cartes.
 */
import { STORAGE_KEY } from '../../core/constants.js';
import { STARTING_FAVORITES, type MapKind } from '../../models/catalogue.model.js';
import { findEntry, openMapKind, type CatalogueEntry } from './catalogue.service.js';

/** Identifiants gardés pour une sorte de carte. */
interface Shelf {
  favorites: string[];
  recents: string[];
}

const SHELF_STORAGE_KEY = STORAGE_KEY + '.catalogue';

/** Nombre d'entrées récentes gardées : deux rangées du panneau. */
const MAX_RECENTS = 6;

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

const knownEntries = (ids: string[]): CatalogueEntry[] => ids.map(findEntry).filter((entry) => entry !== undefined);

export const favoriteEntries = (): CatalogueEntry[] => knownEntries(shelves[openMapKind()].favorites);

/** Les entrées récentes, sans celles qui sont déjà dans les favoris. */
export const recentEntries = (): CatalogueEntry[] =>
  knownEntries(shelves[openMapKind()].recents.filter((id) => !isFavorite(id)));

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
  shelf.recents = [id, ...shelf.recents.filter((recent) => recent !== id)].slice(0, MAX_RECENTS);
  saveShelves();
}
