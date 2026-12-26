/**
 * catalogue.model
 * Le catalogue : tout ce qu'on peut poser, peindre ou tracer, rangé en quelques familles faciles à deviner.
 * Les familles reprennent les catégories d'éléments et les groupes de terrains : un modèle ajouté à une
 * catégorie arrive de lui-même dans le catalogue.
 */
import { SHIP_KEYS } from '../drawing/ship-assets.js';
import { CITY_ASSET_CATEGORIES, WORLD_ASSET_CATEGORIES } from './asset.model.js';
import { DECORATION_FAMILIES } from './deco.model.js';
import { TERRAIN_PATH_TYPES, WORLD_PATH_TYPES } from './path.model.js';
import { CROPS, MARSHES, PACK_ICES, PAVING_LETTERS, WORLD_TERRAIN_GROUPS } from './terrain.model.js';

export type MapKind = 'world' | 'city';

/** Sorte d'entrée : un élément à placer, un terrain à peindre, un décor ou un tracé. */
export type EntryKind = 'asset' | 'terrain' | 'decoration' | 'path';

/** Titre de chaque sorte d'entrée, dans l'ordre du catalogue. */
export const ENTRY_KIND_TITLES: Record<EntryKind, string> = {
  asset: 'Éléments',
  terrain: 'Terrains',
  decoration: 'Décors',
  path: 'Tracés',
};

/** Outil qui se sert de chaque sorte d'entrée. */
export const ENTRY_KIND_TOOLS: Record<EntryKind, string> = {
  asset: 'place',
  terrain: 'paint',
  decoration: 'deco',
  path: 'trace',
};

/** Une famille du catalogue. */
export interface CatalogueFamily {
  title: string;
  kind: EntryKind;
  /**
   * Partie du catalogue où elle est rangée : celle de sa sorte, sauf pour les éléments d'un monde qui ne font
   * qu'embellir la carte, rangés avec les décors.
   */
  section: EntryKind;
  /** Clés des entrées, telles qu'enregistrées dans les cartes. */
  keys: string[];
  /** Mots qui la font aussi trouver par la recherche. */
  searchWords: string;
}

type TitledKeys = [title: string, keys: string[]][];

/** Créatures rangées parmi les dangers de la mer : au catalogue, elles rejoignent les monstres. */
const SEA_CREATURES = ['serpent', 'tentacules'];

/** Toutes les clés des catégories nommées. */
const keysOf = (categories: TitledKeys, ...titles: string[]): string[] =>
  categories.filter(([title]) => titles.includes(title)).flatMap(([, keys]) => keys);

const worldAssets = (...titles: string[]) => keysOf(WORLD_ASSET_CATEGORIES, ...titles);
const cityAssets = (...titles: string[]) => keysOf(CITY_ASSET_CATEGORIES, ...titles);
const worldTerrains = (...titles: string[]) => keysOf(WORLD_TERRAIN_GROUPS, ...titles);

const family = (kind: EntryKind, title: string, keys: string[], searchWords = ''): CatalogueFamily => ({
  title,
  kind,
  section: kind,
  keys,
  searchWords,
});

/** Des éléments qui se placent un par un, mais que le catalogue range avec les décors. */
const ornamentFamily = (title: string, keys: string[], searchWords: string): CatalogueFamily => ({
  ...family('asset', title, keys, searchWords),
  section: 'decoration',
});

/** Les décors, les mêmes sur une carte du monde et sur un plan de ville. */
const DECORATION_CATALOGUE = DECORATION_FAMILIES.map(([title, keys]) =>
  family('decoration', title, keys, 'décor nature'),
);

/** Lieux du bord de mer : ils se placent avec les autres lieux, pas avec les décorations. */
const COASTAL_PLACES = ['port', 'phare'];

const SEA_KEYS = worldAssets(
  'Mer et littoral',
  'Dangers et merveilles marines',
  'Grandes vagues',
  'Glaces et grand large',
).filter((key) => ![...SHIP_KEYS, ...SEA_CREATURES, ...COASTAL_PLACES].includes(key));

const WORLD_FAMILIES: CatalogueFamily[] = [
  family('asset', 'Villes', worldAssets('Lieux habités'), 'lieu habité cité'),
  family(
    'asset',
    'Lieux',
    [...worldAssets("Lieux d'intérêt", 'Campagne', 'Ouvrages (se calent tout seuls)'), ...COASTAL_PLACES],
    'intérêt campagne ouvrage côte littoral',
  ),
  family('terrain', 'Eaux', worldTerrains('Eaux', 'Glaces de mer'), 'mer'),
  family(
    'terrain',
    'Terres',
    worldTerrains('Plaines et cultures', 'Déserts et neiges', 'Marais', 'Pas encore exploré'),
    'sol',
  ),
  family('terrain', 'Forêts', worldTerrains('Forêts'), 'bois arbre'),
  family('terrain', 'Relief', worldTerrains('Relief'), 'montagne'),
  ornamentFamily('Navires', [...SHIP_KEYS], 'bateau voilier mer'),
  ornamentFamily('Mer', SEA_KEYS, 'côte littoral'),
  ornamentFamily(
    'Créatures',
    [...worldAssets('Monstres terrestres', 'Monstres marins gravés'), ...SEA_CREATURES],
    'monstre bête animal',
  ),
  ornamentFamily('Habillage', worldAssets('Décor', 'Usure du papier'), 'usure papier tache'),
  ...DECORATION_CATALOGUE,
  family('path', 'Eau', TERRAIN_PATH_TYPES, 'fleuve cours'),
  family(
    'path',
    'Routes',
    Object.keys(WORLD_PATH_TYPES).filter((type) => !TERRAIN_PATH_TYPES.includes(type)),
    'chemin',
  ),
];

/** Éléments d'une carte du monde qui se placent à l'étape Décoration ; les autres sont à l'étape Lieux et routes. */
export const WORLD_ORNAMENT_TYPES: string[] = WORLD_FAMILIES.filter(
  ({ kind, section }) => kind === 'asset' && section === 'decoration',
).flatMap(({ keys }) => keys);

/** Tracés d'une ville, par famille. */
const CITY_PATH_FAMILIES: Record<string, string[]> = {
  'Rues et murs': ['rue', 'ruelle', 'sente', 'rempart', 'palissade'],
  'Port et rivière': ['quai', 'ponton', 'riviere'],
};

const CITY_FAMILIES: CatalogueFamily[] = [
  family('asset', 'Maisons', cityAssets('Habitations'), 'habitation'),
  family('asset', 'Monuments', cityAssets('Bâtiments publics'), 'bâtiment public'),
  family('asset', 'Commerces', cityAssets('Commerces et artisans'), 'boutique artisan magasin'),
  family('asset', 'Défenses', cityAssets('Fortifications'), 'fortification muraille'),
  family('asset', 'Rues et places', cityAssets('Places et rues', 'Grandes places')),
  family('asset', 'Marché', cityAssets('Marché, stand par stand'), 'stand étal'),
  family('asset', 'Nature et eau', cityAssets('Nature et eau')),
  family('asset', 'Habillage', cityAssets('Usure du papier'), 'usure papier tache'),
  family('terrain', 'Sols', ['g', 'd', 'e', 's', 'r'], 'terrain'),
  family('terrain', 'Pavages', ['c', 'q', ...PAVING_LETTERS], 'sol place rue'),
  family('terrain', 'Cultures', CROPS, 'sol agriculture'),
  ...DECORATION_CATALOGUE,
  ...Object.entries(CITY_PATH_FAMILIES).map(([title, keys]) => family('path', title, keys)),
];

/** Le même mot de recherche pour plusieurs entrées. */
const sameWord = (kind: EntryKind, keys: readonly string[], word: string) =>
  keys.map((key) => [`${kind}:${key}`, word]);

/** Mots qui font trouver une entrée seule, quand ils ne valent pas pour toute sa famille. */
export const ENTRY_SEARCH_WORDS: Record<MapKind, Record<string, string>> = {
  world: Object.fromEntries([
    ...sameWord('terrain', MARSHES, 'marais'),
    ...sameWord('terrain', [...PACK_ICES, 'i'], 'glace banquise'),
  ]),
  city: Object.fromEntries([
    ...sameWord('asset', ['bateau', 'barque_echouee', 'voilier'], 'bateau'),
    ...sameWord('path', ['rue', 'ruelle', 'sente'], 'route chemin'),
    ...sameWord('path', ['rempart', 'palissade'], 'muraille'),
  ]),
};

export const CATALOGUE: Record<MapKind, CatalogueFamily[]> = { world: WORLD_FAMILIES, city: CITY_FAMILIES };

/** Favoris proposés tant que l'utilisateur n'a pas choisi les siens (voir entryId). */
export const STARTING_FAVORITES: Record<MapKind, string[]> = {
  world: ['asset:ville', 'asset:village', 'asset:chateau', 'asset:navire', 'terrain:f', 'terrain:m'],
  city: ['asset:maison', 'asset:e_taverne', 'asset:porte', 'asset:puits', 'terrain:g', 'terrain:c'],
};
