/**
 * editor.model
 * Options de l’éditeur (outil, pinceau, couleurs…).
 */
import type { DecorationPlacing, DecorationType } from './deco.model.js';
import type { CityFabricChoice } from './city-block.model.js';
import type { AutomaticWallKind, AutomaticWaterKind, HarborSize, WaterSide } from './city-automation.model.js';
import type { CityReliefKind } from './city-relief.model.js';
import type { FogGesture } from './fog.model.js';
import type { CityStep } from './city-step.model.js';
import type { QuayKind } from './quay.model.js';
import type { CrossingKind } from './sea-crossing.model.js';
import type { StreetKind } from './street-kind.model.js';
import { INK } from '../core/constants.js';
import { DEFAULT_MOUNTAIN_AMOUNT } from './mountain-amount.model.js';

/** Étape 3 d'une carte du monde : les rivières, canaux et courants marins, juste après le relief. */
export const RIVERS_STEP = 'rivieres';

/** Étape 5 d'une carte du monde : ce qui l'embellit (navires, vagues, créatures, arbres…), jamais posé d'office. */
export const DECORATION_STEP = 'decoration';

/** Nom d'un navire qu'on pose : aucun, tiré au hasard ou écrit dans le panneau. */
export type ShipNaming = 'none' | 'random' | 'written';

/** Façon de dessiner un territoire : pinceau, remplissage d'un coup, ou fil de fer (des points reliés). */
export type RealmDrawMode = 'brush' | 'bucket' | 'wire';

/** Réglages des outils de l'éditeur, tels qu'on les choisit dans le panneau d'options. */
interface EditorOptions {
  /** Mode « Jouer » : les outils de la partie, sans rien qui modifie la carte ; sinon, les étapes du dessin. */
  isPlaying: boolean;
  // --- Étapes et peinture du terrain ---
  /** Étape de construction d'un monde : 'forme', 'terrain', RIVERS_STEP, 'details' puis DECORATION_STEP. */
  worldBuildStep: string;
  /** Étape de construction d'un plan de ville (voir CITY_STEPS). */
  cityBuildStep: CityStep;
  /** Outil Forme : 'lasso' (tracer un contour) ou 'brush' (pinceau). */
  landShapeMode: string;
  /** Outil Forme : ajouter des terres (vrai) ou creuser la mer (faux). */
  landShapeAdds: boolean;
  /** Terrain peint sur un monde (lettre, voir WORLD_TERRAINS). */
  worldTerrain: string;
  /** Terrain peint sur une ville (lettre, voir CITY_TERRAINS). */
  cityTerrain: string;
  /** Quartier peint sur une ville (code, voir DISTRICTS). */
  cityDistrict: string;
  /** Ce que peint le pinceau d'une ville, selon l'étape : 'sol' (terrain) ou 'quartiers'. */
  cityPaintLayer: string;
  /** Pot de peinture : remplir toute une zone d'un clic. */
  bucketFill: boolean;
  /** Taille du pinceau (1 à 8). */
  brushSize: number;
  /** Ne peindre que sur les terres, sans toucher la mer. */
  paintLandOnly: boolean;
  /** Montagnes du relief généré (1 = très rares, 10 = partout ; voir mountain-amount.model). */
  mountainAmount: number;

  // --- Tracés (rivières, routes, rues…) ---
  /** Type de tracé posé sur un monde (voir WORLD_PATH_TYPES). */
  worldPathType: string;
  /** Type de tracé posé sur une ville (voir CITY_PATH_TYPES). */
  cityPathType: string;
  /** Matière des quais et des jetées tracés à la main, pour chaque type de tracé (voir quay.model). */
  quayKinds: Record<string, QuayKind>;
  /** Modèle des rues et des ruelles, pour chaque type de tracé (voir street-kind.model) ; vide : dessin d'origine. */
  streetKinds: Record<string, StreetKind | ''>;
  /** Modèle des routes maritimes tracées à la main (voir sea-crossing.model) ; vide : dessin d'origine. */
  crossingKind: CrossingKind | '';
  /** Épaisseur du tracé (1 = normale). */
  pathWidth: number;
  /** Raccords automatiques en fin de tracé (affluents, embouchures, carrefours, ponts). */
  autoConnectPaths: boolean;
  /** Outil Tracer en mode pinceau « Lisser » (arrondit les tracés et leurs raccords sous le doigt). */
  pathSmoothMode: boolean;
  /** Mode « Modifier la forme » d'un tracé : nombre de points qu'on peut tirer, bouts compris (gardé d'un tracé à l'autre). */
  shapePointCount: number;
  /** Rivières automatiques : quantité (1 à 5). */
  riverAmount: number;
  /** Rivières automatiques : sinuosité (0 = droites, 5 = très serpentines). */
  riverWindiness: number;
  /** Longueur des rivières automatiques (1 = fleuves côtiers courts, 5 = très grands bassins). */
  riverLength: number;
  /** Rivières automatiques trop proches : la plus petite rejoint la plus grande. */
  mergeCloseRivers: boolean;
  /** Routes automatiques : sinuosité (0 = droites, 5 = très sinueuses). */
  roadWindiness: number;

  // --- Lieux et bâtiments ---
  /** Type de lieu posé sur un monde (voir WORLD_ASSETS). */
  worldAssetType: string;
  /** Type de bâtiment posé sur une ville (voir CITY_ASSETS). */
  cityAssetType: string;
  /** Rotation des lieux posés, en degrés. */
  placeRotation: number;
  /** Légère variation d'angle au hasard (aspect naturel). */
  placeRandomAngle: boolean;
  /** Garder l'outil Placer après chaque pose ; sinon l'élément posé est sélectionné, prêt à être déplacé. */
  placeSeveral: boolean;
  /** Taille des lieux posés (1 = normale). */
  placeScale: number;
  /** Nom donné au prochain lieu posé (vide = nom au hasard). */
  placeName: string;
  /** Nom des navires posés : aucun, au hasard ou écrit. */
  shipNaming: ShipNaming;
  /** Culture des noms au hasard : 'auto' (selon le royaume) ou une clé de CULTURES. */
  placeNameCulture: string;
  /** Remplissage d'une zone de ville par des bâtiments : actif, et ce qu'on y met. */
  cityFillMode: boolean;
  cityFillKind: string;
  /** Peupler la carte : densité (1 peu, 2 normal, 3 beaucoup), villes et bourgs en plus, routes, champs autour. */
  settleDensity: number;
  settleTowns: boolean;
  settleRoads: boolean;
  settleFields: boolean;

  // --- Rues et rempart automatiques d'un plan de ville ---
  /** Taille de la ville (1 à 5), enceinte et son état, quantité de rues et de places (1 à 5). */
  citySize: number;
  cityWallKind: AutomaticWallKind;
  /** Eau et relief automatiques de l'étape « Terrain ». */
  cityWaterKind: AutomaticWaterKind;
  cityWaterSide: WaterSide;
  cityReliefKind: 'hasard' | CityReliefKind;
  cityWallRuined: boolean;
  cityStreetAmount: number;
  citySquareAmount: number;
  /** Nombre de quartiers automatiques, au plus (2 à 7). */
  cityDistrictCount: number;

  // --- Bâtiments automatiques d'un plan de ville ---
  /** Monuments à placer. */
  cityHasChurch: boolean;
  cityHasCastle: boolean;
  cityHasTemple: boolean;
  /** Population (1 : dépeuplée, 5 : surpeuplée) et quantité de commerces (1 à 5). */
  cityPopulationLevel: number;
  cityShopAmount: number;
  /** Bâti : maisons séparées, une sorte d'îlots serrés, ou au hasard. */
  cityFabric: CityFabricChoice;
  /** Port, nombre de faubourgs (1 à 4) et quantité de champs (1 à 5). */
  cityHarborSize: HarborSize;
  citySuburbCount: number;
  cityFieldAmount: number;

  // --- Textes ---
  /** Texte posé, sa police, sa taille, sa couleur et sa courbure. */
  textToPlace: string;
  textFont: string;
  textSize: number;
  textColor: string;
  textCurve?: number;

  // --- Royaumes ---
  /** Royaume peint (code) et mode gomme. */
  realmCode: string;
  realmEraseMode: boolean;
  /** Façon de dessiner un territoire : pinceau, remplissage d'une zone, ou fil de fer (points reliés). */
  realmDrawMode: RealmDrawMode;
  /** Les frontières se calent sur les fleuves et les crêtes de montagnes. */
  followNaturalBorders: boolean;
  /** Royaumes automatiques : nombre de royaumes voulus sur la carte (2 à 8). */
  realmCount: number;
  /** Culture d'un nouveau royaume. */
  newRealmCulture: string;

  // --- Décor (arbres, rochers…) ---
  /** Type de décor posé, densité, taille et mode gomme. */
  decorType: DecorationType;
  /** Un par un, ou semés au pinceau. */
  decorPlacing: DecorationPlacing;
  decorDensity: number;
  decorScale: number;

  // --- Annotations ---
  /** Type d'annotation ('arrow', 'zone', 'circle', 'note'), sa couleur et son texte. */
  annotationType: string;
  annotationColor: string;
  annotationText: string;

  // --- Brouillard ---
  /** Façon de faire, lever (vrai) ou remettre (faux), et rayon en cases. */
  fogGesture: FogGesture;
  fogLifts: boolean;
  fogRadius: number;

  // --- Gomme, sélection, affichage ---
  /** Ce que la gomme efface : 'objs' (icônes et textes), 'paths' (rivières, routes…), 'all'. */
  eraserTarget: string;
  /** Ancien réglage de la gomme (tout effacer), remplacé par eraseMode. */
  eraserAllLegacy: boolean;
  /** Sélection multiple. */
  multiSelect: boolean;
  /** Mode « nouvelle région » : tracer un cadre pour en faire une carte détaillée. */
  regionDrawMode: boolean;
  /** Collage en cours : le prochain clic colle la zone copiée. */
  pasteMode?: boolean;
  /** Afficher la grille. */
  showGrid: boolean;
  /** Calques masqués (lieux, textes, routes…). */
  hiddenLayers: Record<string, boolean>;
}

export const toolOptions: EditorOptions = {
  worldTerrain: 'p',
  cityTerrain: 'c',
  cityDistrict: '1',
  cityPaintLayer: 'sol',
  bucketFill: false,
  brushSize: 3,
  worldPathType: 'riviere',
  autoConnectPaths: true,
  cityPathType: 'rue',
  quayKinds: { quai: 'ashlar', ponton: 'oak' },
  streetKinds: { rue: 'arched', ruelle: 'rutted' },
  crossingKind: 'dashes',
  pathWidth: 1,
  worldAssetType: 'ville',
  cityAssetType: 'maison',
  placeRotation: 0,
  placeRandomAngle: true,
  placeSeveral: false,
  placeScale: 1,
  placeName: '',
  textToPlace: 'Nouveau lieu',
  textFont: 'plume',
  textSize: 20,
  textColor: INK,
  showGrid: false,
  eraserAllLegacy: false,
  eraserTarget: 'objs',
  pathSmoothMode: false,
  shapePointCount: 5,
  realmCode: '',
  realmEraseMode: false,
  realmDrawMode: 'brush',
  followNaturalBorders: true,
  annotationType: 'arrow',
  annotationColor: '#c0392b',
  annotationText: '',
  fogGesture: 'brush',
  fogLifts: true,
  fogRadius: 4,
  placeNameCulture: 'auto',
  shipNaming: 'none',
  realmCount: 4,
  newRealmCulture: 'generique',
  regionDrawMode: false,
  cityFillKind: 'maisons',
  cityFillMode: false,
  settleDensity: 2,
  settleTowns: true,
  settleRoads: true,
  settleFields: true,
  citySize: 3,
  cityWallKind: 'rampart',
  cityWaterKind: 'hasard',
  cityWaterSide: 'hasard',
  cityReliefKind: 'hasard',
  cityWallRuined: false,
  cityStreetAmount: 3,
  citySquareAmount: 3,
  cityDistrictCount: 5,
  cityHasChurch: true,
  cityHasCastle: true,
  cityHasTemple: true,
  cityPopulationLevel: 3,
  cityShopAmount: 3,
  cityFabric: 'maisons',
  cityHarborSize: 'medium',
  citySuburbCount: 2,
  cityFieldAmount: 3,
  decorType: 'arbre',
  decorPlacing: 'single',
  decorDensity: 3,
  decorScale: 1,
  hiddenLayers: {},
  multiSelect: false,
  isPlaying: false,
  worldBuildStep: 'forme',
  cityBuildStep: 'buildings',
  landShapeMode: 'lasso',
  landShapeAdds: true,
  paintLandOnly: true,
  riverAmount: 3,
  riverWindiness: 3,
  riverLength: 3,
  mountainAmount: DEFAULT_MOUNTAIN_AMOUNT,
  mergeCloseRivers: true,
  roadWindiness: 3,
};

export const TEXT_COLORS = [INK, '#f6efdf', '#9a2f28', '#284f7a'];

export const ANNOTATION_COLORS = ['#c0392b', '#1d1b19', '#2a62a8', '#2e7d4f', '#d68910'];
