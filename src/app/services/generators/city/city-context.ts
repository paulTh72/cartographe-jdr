/**
 * city-context
 * Données partagées par les étapes de la génération d'une ville, et premières étapes : forme, eau, carte vide et grande place.
 */
import { appState } from '../../../core/state.js';
import { pickRandom, round1, newUniqueId } from '../../../core/utils/math.util.js';
import { newMap } from '../../../models/map.model.js';
import { randomName } from '../../names.service.js';
import type { MapData, MapItem, MapPath } from '../../../models/map.model.js';
import type { CityRelief, CityTerrainChoice } from '../../../models/city-relief.model.js';
import type { CityTurn } from './city-orientation.js';
import { chooseLayout, ORGANIC_BLOB as ORGANIC_LAYOUT, type CityLayout, type CitySides } from './city-layouts.js';
import type { CitySquare } from './city-squares.js';
import { buildingRectanglesOf, type OrientedRectangle } from './city-building-footprints.js';
import { SETTLEMENT_PROFILES, type SettlementProfile, type SettlementType } from './city-profiles.js';
import { POPULATION_SETTINGS, type CityPopulation, type PopulationSettings } from './city-population.js';

/**
 * Forme générale d'une ville générée : organique (par défaut), ronde (ancienne forme), un des plans de
 * city-layouts (ville-rue, deux rives, croissant, débordée), ou au hasard parmi eux.
 */
export type CityShape = 'organique' | 'ronde' | 'hasard' | CityLayout;
/** Eau qui borde la ville : rivière, bord de mer, grand lac, ou aucune. */
export type CityWater = 'riviere' | 'mer' | 'lac' | 'aucune';
/** Choix de la fenêtre « Nouvelle carte » pour une ville, ou ce que la carte du monde dit du lieu. */
export interface CityOptions {
  shape?: CityShape;
  water?: CityWater | 'hasard';
  /** Type du lieu sur la carte du monde (hameau… capitale) : une ville ordinaire si on ne le sait pas. */
  settlement?: SettlementType;
  /** À quel point la ville est peuplée : normale si on ne l'a pas choisi. */
  population?: CityPopulation;
  /** Direction de l'eau vue du lieu sur la carte du monde (radians, 0 = est, π/2 = sud) : sinon à l'est ou à l'ouest, au hasard. */
  waterAngle?: number;
  /** Terrain sous la ville : au hasard (une ville sur trois plate), plat, ou une sorte de relief. */
  terrain?: CityTerrainChoice;
}

/** Une rue tracée : type de tracé ('rue', 'ruelle'), points et largeur. */
export interface CityStreet {
  t: string;
  pts: number[][];
  w: number;
}

/**
 * Tout ce que les étapes de la génération se transmettent.
 * Chaque étape lit ce dont elle a besoin et y ajoute ce qu'elle a construit.
 */
export interface CityGen {
  /** Largeur et hauteur de la carte, en cases. */
  W: number;
  H: number;
  /** Nom demandé pour la ville (sinon tiré au hasard). */
  name: string | undefined;
  /** Choix de la fenêtre « Nouvelle carte » : forme et eau. */
  opts: CityOptions;
  /** Réglages selon le type du lieu : taille, enceinte, monuments, quartiers… */
  profile: SettlementProfile;
  /** Réglages selon la population : maisons plus ou moins serrées, faubourgs plus ou moins grands. */
  population: PopulationSettings;
  /** Ville organique (vrai) ou ronde (faux). */
  organic: boolean;
  /** Plan de la ville organique : tache, ville-rue, deux rives, croissant, débordée (city-layouts). */
  layout: CityLayout;
  /** Côtés de la ville : direction du château, du temple, de l'eau et des quartiers. */
  sides: CitySides;
  /** Brèches d'une enceinte en ruine (aucune si l'enceinte est entière ou absente). */
  breaches: { angle: number; halfWidth: number }[];
  /** Vieille muraille au milieu d'une ville qui a débordé (city-old-wall). */
  oldWall: boolean;
  /** Eau qui borde la ville. */
  water: CityWater;
  /** Plan tourné vers l'eau du monde (W et H sont alors ceux de la carte de travail, plus grande), ou null. */
  turn: CityTurn | null;
  /** La carte en construction. */
  cityMap: MapData;
  /** Tirage au hasard (Math.random au moment de la génération). */
  rand: () => number;
  /** Largeur et hauteur de la carte, en unités de dessin. */
  widthPx: number;
  heightPx: number;
  /** Centre de la ville (milieu de la grande place). */
  centerX: number;
  centerY: number;
  /** Rayon de base de la ville. */
  radius: number;
  /** Éléments et tracés de la carte (raccourcis vers cityMap.objs et cityMap.paths). */
  items: MapItem[];
  paths: MapPath[];
  /** Emprise des éléments déjà posés [x, y, rayon], pour ne pas les superposer. */
  footprints: number[][];
  /** Pour chaque emprise, dans le même ordre : les rectangles du dessin d'un bâtiment, ou null (arbre, bateau…). */
  footprintRectangles: (OrientedRectangle[] | null)[];
  /** Pose un élément (bâtiment, arbre, bateau…) et note son emprise. */
  addItem: (t: string, x: number, y: number, r: number, s: number, footprint: number, label?: string) => MapItem;
  /** Rectangle de la grande place, en unités de dessin. */
  plaza: { x0: number; y0: number; x1: number; y1: number };
  /** Y a-t-il des étals de marché sur la grande place ? (sinon elle s'appelle la Grand-Place) */
  plazaHasMarket: boolean;
  /** Autres places (parvis, grandes et petites places) de la ville organique, et leurs cases. */
  squares: CitySquare[];
  squareCells: Set<number>;
  /** Largeur de la rivière (1 = normale). */
  riverWidth: number;
  /** Abscisse du milieu de la rivière à une hauteur y. */
  riverX: (y: number) => number;
  /** Abscisse du trait de côte à une hauteur y (ville au bord de la mer). */
  coastX: (y: number) => number;
  /** Centre et rayon moyen du lac, et rayon du lac dans une direction. */
  lake: { x: number; y: number; r: number };
  lakeRadiusAt: (angle: number) => number;
  /** Distance signée au bord de l'eau : positive sur la terre ferme, négative dans l'eau. */
  shoreDistance: (x: number, y: number) => number;
  /** Relief sous la ville (colline, pente, falaise, ravin), ou null pour une ville plate. */
  relief: CityRelief | null;
  /** Directions (angles) des grandes rues qui partent du centre. */
  axes: number[];
  /** Écart entre deux angles, entre 0 et π. */
  angleDiff: (a: number, b: number) => number;
  /** Étang de la ville organique (centre, rayon, forme), ou null. */
  pond: any;
  /** Rayon du rempart et rayon jusqu'où s'étendent les faubourgs, selon la direction. */
  wallRadius: (angle: number) => number;
  outerRadius: (angle: number) => number;
  /** Direction d'un point vu du centre de la ville. */
  angleFromCenter: (x: number, y: number) => number;
  /** Le point est-il à l'intérieur du rempart (avec une marge) ? */
  insideWalls: (x: number, y: number, margin?: number) => boolean;
  /** Points du rempart, et leur nombre (sans le point de fermeture). */
  wallPts: number[][];
  wallPointCount: number;
  /** Rues tracées (grandes rues d'abord, dans l'ordre des axes). */
  streets: CityStreet[];
  /** Demi-largeur de chaque type de tracé, pour garder les bâtiments hors des rues. */
  STREET_HALF_WIDTH: Record<string, number>;
  /** La place est-elle libre pour un élément de ce rayon (hors de l'eau, des rues et des autres bâtiments) ? */
  isFree: (x: number, y: number, r: number) => boolean;
  /**
   * Pose un bâtiment s'il ne touche ni l'eau, ni une rue, ni un autre bâtiment, d'après la vraie forme de son
   * dessin (et non un cercle). Renvoie le bâtiment posé, ou null.
   */
  tryPlaceBuilding: (
    t: string,
    x: number,
    y: number,
    r: number,
    s: number,
    footprint: number,
    label?: string,
  ) => MapItem | null;
  /** Pose un monument (église, château, temple) s'il ne touche aucun autre bâtiment ; il peut couvrir une rue. */
  tryPlaceLandmark: CityGen['tryPlaceBuilding'];
  /** Quartier d'un point de la ville intérieure (code de DISTRICTS). */
  districtAt: (x: number, y: number) => string;
  /** Faubourgs posés (centre, rayon, direction de la route), pour placer leurs noms. */
  faubourgs: { x: number; y: number; r: number; a: number; ph: number }[];
}

/** Réglages du type de lieu, forme (organique ou ronde) et eau de la ville : tirée au hasard si on ne l'a pas choisie. */
export function chooseCityBasics(c: CityGen) {
  const { opts } = c;
  const profile = SETTLEMENT_PROFILES[opts.settlement || 'ville'];
  const population = POPULATION_SETTINGS[opts.population || 'normale'] || POPULATION_SETTINGS.normale;
  const organic = opts.shape !== 'ronde';
  const randomWater: CityWater =
    opts.water && opts.water !== 'hasard'
      ? opts.water
      : (() => {
          const r = Math.random();
          return r < 0.45 ? 'riviere' : r < 0.65 ? 'mer' : r < 0.82 ? 'lac' : 'aucune';
        })();
  // Un plan au hasard se tire parmi ceux qui vont avec l'eau demandée ; un plan qui demande une eau la prend.
  const { layout, water: layoutWater } = organic
    ? chooseLayout(opts.shape, opts.water, randomWater, Math.random)
    : { layout: ORGANIC_LAYOUT, water: null };
  const water = layoutWater || randomWater;
  Object.assign(c, { profile, population, organic, layout, water });
}

/** Carte vide, nom de la ville, outil de pose des éléments et grande place près du centre. */
export function startCityMap(c: CityGen) {
  const { H, W, name, profile, water } = c;
  const cityMap = newMap('city', W, H, ''),
    rand = Math.random,
    widthPx = W * appState.cellSize,
    heightPx = H * appState.cellSize,
    centerX = (Math.floor((widthPx * 0.45) / appState.cellSize) + 0.5) * appState.cellSize,
    centerY = (Math.floor((heightPx * 0.53) / appState.cellSize) + 0.5) * appState.cellSize,
    // Plan tourné : la ville garde la taille qu'elle aurait sur la carte finale.
    radius =
      (c.turn ? Math.min(c.turn.width, c.turn.height) * appState.cellSize : Math.min(widthPx, heightPx)) *
      profile.radiusRatio,
    paths = cityMap.paths;
  cityMap.name =
    name ||
    randomName(2) +
      pickRandom(['', 'bourg', 'ville', 'mont', water === 'aucune' ? 'bourg' : 'port', 'castel', 'val', '']);
  const plaza = stampPlaza(c, cityMap, rand, { centerX, centerY, radius });
  Object.assign(c, {
    cityMap,
    rand,
    widthPx,
    heightPx,
    centerX,
    centerY,
    radius,
    paths,
    plaza,
    squareCells: new Set<number>(),
  });
  prepareItemPlacing(c);
}

/** L'outil de pose des éléments : chaque élément posé note son emprise (cercle, et rectangles d'un bâtiment). */
function prepareItemPlacing(c: CityGen) {
  const items = c.cityMap.objs,
    footprints: number[][] = [],
    footprintRectangles: (OrientedRectangle[] | null)[] = [];
  const addItem = (t: string, x: number, y: number, r: number, s: number, footprint: number, label?: string) => {
    const item = {
      id: newUniqueId(),
      t,
      x: round1(x),
      y: round1(y),
      r: r || 0,
      s: s || 1,
      v: c.rand(),
      label: label || '',
    };
    items.push(item);
    footprints.push([x, y, footprint]);
    footprintRectangles.push(buildingRectanglesOf(item));
    return item;
  };
  Object.assign(c, { items, footprints, footprintRectangles, addItem });
}

/** Ville organique : la grande place n'est pas tout à fait au centre (plutôt du côté opposé à l'eau, à l'est). */
const PLAZA_SHIFT_WEST = 0.12;
const PLAZA_SHIFT_SPREAD = 0.24;

/** La grande place : un rectangle de dalles près du centre. Ville organique : décalée, et coins parfois rognés. */
function stampPlaza(
  c: CityGen,
  cityMap: MapData,
  rand: () => number,
  { centerX, centerY, radius }: { centerX: number; centerY: number; radius: number },
) {
  const { W, organic, profile } = c,
    { plazaWidth, plazaHeight } = profile,
    cellSize = appState.cellSize;
  const shiftX = organic ? (rand() * PLAZA_SHIFT_SPREAD - PLAZA_SHIFT_WEST) * radius : 0,
    shiftY = organic ? (rand() - 0.5) * PLAZA_SHIFT_SPREAD * radius : 0,
    plazaCellX = Math.round((centerX + shiftX) / cellSize - plazaWidth / 2),
    plazaCellY = Math.round((centerY + shiftY) / cellSize - plazaHeight / 2);
  for (let y = plazaCellY; y < plazaCellY + plazaHeight; y++)
    for (let x = plazaCellX; x < plazaCellX + plazaWidth; x++) cityMap.cells[y * W + x] = 'q';
  // Coins rognés au hasard : la place n'est plus un rectangle parfait.
  if (organic && plazaWidth > 3 && plazaHeight > 2)
    for (const [x, y] of [
      [plazaCellX, plazaCellY],
      [plazaCellX + plazaWidth - 1, plazaCellY],
      [plazaCellX, plazaCellY + plazaHeight - 1],
      [plazaCellX + plazaWidth - 1, plazaCellY + plazaHeight - 1],
    ])
      if (rand() < 0.5) cityMap.cells[y * W + x] = 'g';
  return {
    x0: plazaCellX * cellSize,
    y0: plazaCellY * cellSize,
    x1: (plazaCellX + plazaWidth) * cellSize,
    y1: (plazaCellY + plazaHeight) * cellSize,
  };
}
