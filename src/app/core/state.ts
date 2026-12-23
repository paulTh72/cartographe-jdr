import type { CityFabricChoice } from '../models/city-block.model.js';
import type { MapData, MapItem, MapPath } from '../models/map.model.js';
import type { PointerGesture } from '../models/pointer-gesture.model.js';
import type { CityShape, CityWater } from '../services/generators/city-generator.service.js';
import type { CityPopulation } from '../services/generators/city/city-population.js';
import type { CityTerrainChoice } from '../models/city-relief.model.js';
import type { WorldLandform } from '../services/generators/world/world-landforms.js';
import type { SinuosityEdit } from '../services/path-sinuosity.service.js';
import type { PathShapeEdit } from '../services/path-shape/path-shape-edit.service.js';

/** Partie de la carte affichée : déplacement (x, y) et zoom (s). */
export interface Viewport {
  x: number;
  y: number;
  s: number;
}

/** Ce qui est sélectionné : un élément, un tracé, ou plusieurs éléments à la fois. */
export interface Selection {
  kind: 'obj' | 'path' | 'multi';
  /** L'élément sélectionné (k = 'obj'). */
  item?: MapItem;
  /** Le tracé sélectionné (k = 'path'). */
  path?: MapPath;
  /** Les éléments sélectionnés et le cadre qui les entoure [x0, y0, x1, y1] (k = 'multi'). */
  items?: MapItem[];
  rect?: number[];
  /** L'état d'avant le déplacement en cours est déjà dans l'historique. */
  pushed?: boolean;
  /** Réglage de sinuosité en cours sur le tracé sélectionné (k = 'path'). */
  sinuosity?: SinuosityEdit;
  /** Mode « Une partie » : glisser sur la carte trace un cadre qui choisit la partie du tracé à modifier. */
  portionMode?: boolean;
  /** Mode « Modifier la forme » ouvert sur le tracé sélectionné : ses points qu'on tire (k = 'path'). */
  shapeEdit?: PathShapeEdit;
}

/**
 * state.ts
 * Store central de l’application (équivalent d’un service d’état Angular) :
 * carte ouverte, vue, outil, sélection, historique, canvases…
 */
interface AppState {
  // --- Cartes ---
  /** Toutes les cartes enregistrées (mondes et villes). */
  savedMaps: MapData[];
  /** Carte ouverte (voir MapData dans models/map.model.ts). */
  currentMap: MapData | null;
  /** Taille d'une case de la carte ouverte, en unités de dessin (8 pour un monde, 16 pour une ville). */
  cellSize: number;
  /** Culture des noms générés (clé de CULTURES dans models/culture.model.ts). */
  nameCulture: string;

  // --- Vue et interaction ---
  /** Déplacement et zoom de la vue : { x, y, s }. */
  viewport: Viewport;
  /** Outil actif de la barre d'outils. */
  activeTool: string;
  /** Élément sélectionné (lieu, tracé, texte…) ou null. */
  selectedItem: Selection | null;
  /** Geste en cours avec la souris ou les doigts, ou null. Son champ `type` dit lequel (voir PointerGesture). */
  pointerGesture: PointerGesture | null;
  /** Position de la souris à l'écran (pour l'aperçu du pinceau), ou null. */
  hoverPoint: { x: number; y: number } | null;
  /** Mode présentation : la carte en plein écran, sans édition. */
  presentationMode: boolean;
  /** Vrai le temps de dessiner la fenêtre des joueurs, à la place de l'éditeur. */
  drawsForPlayers: boolean;
  /** Pendant la présentation, le MJ lève le brouillard au lieu de déplacer la vue. */
  liftsFogInPresentation: boolean;
  /** Mode « main » : un doigt déplace la vue quel que soit l'outil (bouton main, ou barre d'espace). */
  handMode: boolean;
  /** Étapes du trajet de la règle de voyage : [x, y, nom du lieu]. */
  travelSteps: any[];
  /** Dernier lieu posé, pour le renommer depuis le panneau. */
  lastPlacedItem: MapItem | null;
  /** Copie en mémoire d'une zone de carte (Ctrl+C / Ctrl+V). */
  mapClipboard: any;

  // --- Annuler / rétablir ---
  /** États précédents et suivants de la carte, sérialisés (voir serializeForHistory). */
  undoStack: string[];
  redoStack: string[];

  // --- Dessin à l'écran ---
  /** Canvas visible et son contexte 2D. */
  canvas: HTMLCanvasElement | null;
  canvasCtx: CanvasRenderingContext2D | null;
  /** Élément qui contient le canvas (sa taille donne celle de la vue). */
  canvasContainer: HTMLElement | null;
  /** Densité de pixels de l'écran (2 sur un écran Retina). */
  pixelRatio: number;
  /** Un redessin est déjà demandé pour la prochaine image. */
  redrawPending: boolean;
  /** Canvas hors écran où le terrain est peint une fois pour toutes, son contexte et son échelle. */
  terrainCanvas: HTMLCanvasElement;
  terrainCtx: CanvasRenderingContext2D | null;
  terrainScale: number;
  /** Versions réduites du terrain peint, pour dézoomer vite (voir terrain-mipmaps). */
  terrainMipmaps: HTMLCanvasElement[];
  /** Motif de hachures du fond (style gravure). */
  hatchPattern: CanvasPattern | null;
  /** Profondeur des cases de montagne dans leur chaîne (voir updateMountainDepth). */
  mountainDepth: Int16Array | null;
  /** Graine du hasard des icônes aquarelle (voir wcRandom dans drawing/watercolor.ts). */
  iconRandomSeed: number;

  // --- Interface ---
  /** Panneau d'options de l'outil. */
  optionsPanelEl: any;
  /** Contenu affiché par la barre de sélection, pour ne pas la refaire à l'identique. */
  selectionBarKey: string | null;
  /** Lieu affiché dans la fiche. */
  ficheTarget: MapItem | null;
  /** Groupes de lieux de la liste « Lieux » (identifiants par groupe). */
  placeGroups: string[][];
  /** Choix de la fenêtre « Nouvelle carte » : type, taille, génération automatique. */
  newMapKind: (() => string) | null;
  newMapSize: (() => string) | null;
  newMapGenerate: (() => string) | null;
  /** Nombre de royaumes d'un monde généré : '1' par défaut. */
  newWorldRealmCount: (() => string) | null;
  newWorldLandform: (() => WorldLandform) | null;
  /** Quantité de montagnes d'un monde généré, en texte (voir MOUNTAIN_AMOUNT_CHOICES). */
  newWorldMountainAmount: (() => string) | null;
  /** Forme des villes générées : 'hasard' par défaut, 'organique', 'ronde' ou un plan de city-layouts. */
  newCityShape: (() => CityShape) | null;
  /** Eau des villes générées : 'hasard', 'riviere', 'mer', 'lac' ou 'aucune'. */
  newCityWater: (() => CityWater | 'hasard') | null;
  /** Population des villes générées : 'normale' par défaut. */
  newCityPopulation: (() => CityPopulation) | null;
  /** Bâti des villes générées : 'hasard' par défaut, maisons séparées ou une sorte d'îlots serrés. */
  newCityFabric: (() => CityFabricChoice) | null;
  /** Terrain des villes générées : 'hasard' par défaut (une ville sur trois plate). */
  newCityTerrain: (() => CityTerrainChoice) | null;
  /** Minuteries de la bulle d'information et de l'enregistrement automatique. */
  toastTimer: ReturnType<typeof setTimeout> | null;
  saveTimer: ReturnType<typeof setTimeout> | null;

  // --- Hôte Claude (facultatif) ---
  /** Stockage de l'hôte et identifiant de l'utilisateur, pour synchroniser les cartes. */
  remoteDb: any;
  remoteUserId: string | null;
  /** API de téléchargement de l'hôte (promesse, null hors de Claude). */
  downloadsApi: Promise<any> | null;

  // --- Export ---
  /** Pendant un export ou une impression : avec (true) ou sans (false) la légende ; null hors export. */
  exportShowsLegend: boolean | null;
}

export const appState: AppState = {
  cellSize: 16,
  iconRandomSeed: 1,
  savedMaps: [],
  currentMap: null,
  viewport: { x: 0, y: 0, s: 1 },
  activeTool: 'main',
  selectedItem: null,
  undoStack: [],
  redoStack: [],
  redrawPending: false,
  presentationMode: false,
  drawsForPlayers: false,
  liftsFogInPresentation: false,
  pointerGesture: null,
  hoverPoint: null,
  travelSteps: [],
  handMode: false,
  mountainDepth: null,
  pixelRatio: 1,
  canvas: null,
  canvasCtx: null,
  canvasContainer: null,
  terrainCanvas: document.createElement('canvas'),
  terrainCtx: null,
  terrainScale: 2,
  terrainMipmaps: [],
  nameCulture: 'generique',
  hatchPattern: null,
  mapClipboard: null,
  selectionBarKey: null,
  lastPlacedItem: null,
  optionsPanelEl: null,
  toastTimer: null,
  remoteDb: null,
  remoteUserId: null,
  saveTimer: null,
  downloadsApi: null,
  exportShowsLegend: null,
  ficheTarget: null,
  placeGroups: [],
  newMapKind: null,
  newMapSize: null,
  newMapGenerate: null,
  newWorldRealmCount: null,
  newWorldLandform: null,
  newWorldMountainAmount: null,
  newCityShape: null,
  newCityWater: null,
  newCityTerrain: null,
  newCityPopulation: null,
  newCityFabric: null,
};
appState.terrainCtx = appState.terrainCanvas.getContext('2d');
