/**
 * city-automation.model
 * Les marques des éléments posés automatiquement sur un plan de ville, dans leur champ `auto` : relancer une
 * génération ne remplace qu'eux. Ces valeurs sont enregistrées dans les cartes : ne pas les changer.
 */
import type { MapItem, MapPath } from './map.model.js';

export const CITY_MARKS = {
  /** Rivière ; le sol des cases d'eau et de sable est retenu dans `terrainUnderWater`. */
  water: 'cityWater',
  /** Rempart ou palissade, avec ses tours et ses portes. */
  wall: 'cityWall',
  /** Grande rue, de la place centrale vers le bord de la carte : les portes sont sur son passage. */
  mainStreet: 'cityMainStreet',
  street: 'cityStreet',
  /** Ce qui est posé sur une place (fontaine, stands…) ; son sol est retenu dans `terrainUnderSquares`. */
  square: 'citySquare',
  bridge: 'cityBridge',
  districtName: 'cityDistrictName',
  /** Maison d'une rue ou d'un îlot, dans les murs ou au bord d'une route, et les sentes qui y mènent. */
  house: 'cityHouse',
  /** Quai, pontons, bateaux, entrepôts et marchandises. */
  harbor: 'cityHarbor',
  /** Faubourg : ses venelles, ses masures, son puits et son nom ; son sol est retenu dans `terrainUnderFields`. */
  suburb: 'citySuburb',
  /** Moulin, granges et arbres autour de la ville ; le sol des champs est retenu dans `terrainUnderFields`. */
  countryside: 'cityCountryside',
  /** Monument, et tout ce qui n'a pas sa propre marque. */
  building: 'cityBuilding',
};

/** Les parties de l'étape « Terrain ». */
export type CityGroundPart = 'water' | 'relief';
export const CITY_GROUND_PARTS: CityGroundPart[] = ['water', 'relief'];

/** L'eau à faire, et le côté de la ville où la mettre. */
export type AutomaticWaterKind = 'hasard' | 'riviere' | 'mer' | 'lac';
export type WaterSide = 'hasard' | 'nord' | 'est' | 'sud' | 'ouest';

/** Les parties de l'étape « Rues et rempart » qu'on génère ou qu'on efface une par une. */
export type CityStreetPart = 'wall' | 'streets' | 'squares' | 'bridges';
export const CITY_STREET_PARTS: CityStreetPart[] = ['wall', 'streets', 'squares', 'bridges'];

/** Les parties de l'étape « Quartiers ». */
export type CityDistrictPart = 'districts' | 'names';
export const CITY_DISTRICT_PARTS: CityDistrictPart[] = ['districts', 'names'];

/** Case sans quartier, dans `dist` et `automaticDistricts` (valeur enregistrée). */
export const NO_DISTRICT = '0';
/** Taille du nom d'un quartier. */
export const DISTRICT_NAME_SIZE = 17;

/** Les parties de l'étape « Bâtiments ». */
export type CityBuildingPart = 'monuments' | 'harbor' | 'houses' | 'suburbs' | 'countryside' | 'trades';
/** Dans l'ordre où on les génère : chacune bâtit autour des précédentes. */
export const CITY_BUILDING_PARTS: CityBuildingPart[] = [
  'monuments',
  'harbor',
  'houses',
  'suburbs',
  'countryside',
  'trades',
];

/** Taille du port : petit port fluvial, port lacustre moyen ou grand port de mer. */
export type HarborSize = 'small' | 'medium' | 'large';

/** Enceinte à construire : rempart de pierre ou palissade de bois. */
export type AutomaticWallKind = 'rampart' | 'palisade';

/** Case sans sol automatique, dans `terrainUnderFields` et `terrainUnderWater` (valeur enregistrée). */
export const NO_FIELD = '0';

/** Case où aucune place automatique n'a été posée, dans `terrainUnderSquares` (valeur enregistrée). */
export const NO_SQUARE = '0';

export const isStreetMark = (path: MapPath) => path.auto === CITY_MARKS.mainStreet || path.auto === CITY_MARKS.street;

/** Tracés d'enceinte et tracés de rues d'un plan de ville. */
export const WALL_PATHS = ['rempart', 'palissade'];
export const STREET_PATHS = ['rue', 'ruelle'];
/** Sente : petit chemin qui dessert les maisons à l'écart des rues. Automatique, elle est refaite et effacée avec elles. */
export const FOOTPATH = 'sente';
/** Tours, portes et brèches d'une enceinte. */
export const WALL_ITEMS = ['tour', 'porte', 'tour_guet', 'porte_palissade', 'breche'];

/** Monuments qu'une rue ou un rempart contourne, même quand la génération les a posés. */
const LANDMARKS = ['eglise', 'chateau', 'temple'];

/** Un monument posé automatiquement, avec le cimetière de l'église. */
export const isAutomaticMonument = (item: MapItem) => !!item.auto && [...LANDMARKS, 'tombes'].includes(item.t);

/** Marques des bâtiments, des arbres et des bateaux. */
const BUILDING_MARKS: MapItem['auto'][] = [
  CITY_MARKS.building,
  CITY_MARKS.house,
  CITY_MARKS.harbor,
  CITY_MARKS.suburb,
  CITY_MARKS.countryside,
];

/** Un bâtiment ou un arbre automatique, qu'une rue ou un monument peut remplacer. */
export const isReplaceable = (item: MapItem) =>
  BUILDING_MARKS.includes(item.auto) && item.t !== 'text' && !LANDMARKS.includes(item.t);

/** Un élément que la génération des rues n'a pas le droit d'ôter : posé à la main, ou monument. */
export const isKeptBuilding = (item: MapItem) =>
  item.t !== 'text' && item.t !== 'pont' && (!item.auto || LANDMARKS.includes(item.t));
