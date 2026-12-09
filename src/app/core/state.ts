/**
 * state.ts
 * Store central de l’application (équivalent d’un service d’état Angular) :
 * carte ouverte, vue, outil, sélection, historique, canvases…
 */
interface AppState {
  // --- Cartes ---
  /** Toutes les cartes enregistrées (mondes et villes). */
  maps: any;
  /** Carte ouverte (voir MapData dans models/map.model.ts). */
  map: any;
  /** Taille d'une case de la carte ouverte, en unités de dessin (8 pour un monde, 16 pour une ville). */
  cellSize: any;
  /** Culture des noms générés (clé de CULTURES dans models/culture.model.ts). */
  culture: any;

  // --- Vue et interaction ---
  /** Déplacement et zoom de la vue : { x, y, s }. */
  view: any;
  /** Outil actif de la barre d'outils. */
  tool: any;
  /** Élément sélectionné (lieu, tracé, texte…) ou null. */
  selection: any;
  /** Geste en cours avec la souris ou les doigts (déplacement, pincement, tracé…) ou null. */
  gesture: any;
  /** Élément survolé par la souris. */
  hover: any;
  /** Mode présentation : la carte en plein écran, sans édition. */
  presenting: any;
  /** Mode « main » : un doigt déplace la vue quel que soit l'outil (bouton main, ou barre d'espace). */
  handMode: boolean;
  /** Étapes du trajet de la règle de voyage : [x, y, nom du lieu]. */
  travelSteps: any[];
  /** Dernier lieu posé, pour le renommer depuis le panneau. */
  lastPlaced: any;
  /** Copie en mémoire d'une zone de carte (Ctrl+C / Ctrl+V). */
  clipboard: any;

  // --- Annuler / rétablir ---
  undoStack: any;
  redoStack: any;

  // --- Dessin à l'écran ---
  /** Canvas visible et son contexte 2D. */
  canvas: any;
  ctx: any;
  /** Élément qui contient le canvas (sa taille donne celle de la vue). */
  stage: any;
  /** Densité de pixels de l'écran (2 sur un écran Retina). */
  pixelRatio: any;
  /** Un redessin est déjà demandé pour la prochaine image. */
  redrawPending: any;
  /** Canvas hors écran où le terrain est peint une fois pour toutes, son contexte et son échelle. */
  offCanvas: any;
  offCtx: any;
  offScale: any;
  /** Versions réduites du terrain peint, pour dézoomer vite, et le signal qu'il faut les refaire. */
  mipmaps: any;
  mipmapsDirty: any;
  /** Motif de hachures du fond (style gravure). */
  hatchPattern: any;
  /** Profondeur des cases de montagne dans leur chaîne (voir updateMountDepth). */
  mountainDepth: Int16Array | null;
  /** Graine du hasard des icônes aquarelle (voir wcRandom dans drawing/watercolor.ts). */
  wcSeed: any;

  // --- Interface ---
  /** Panneau d'options de l'outil. */
  optionsPanel: any;
  /** Contenu affiché par la barre de sélection, pour ne pas la refaire à l'identique. */
  selectionBarKey: any;
  /** Lieu affiché dans la fiche. */
  ficheTarget: any;
  /** Groupes de lieux de la liste « Lieux » (identifiants par groupe). */
  placeGroups: any;
  /** Choix de la fenêtre « Nouvelle carte » : type, taille, génération automatique. */
  newMapKind: any;
  newMapSize: any;
  newMapGenerate: any;
  /** Forme des villes générées : 'organique' (par défaut) ou 'ronde'. */
  newCityShape: any;
  /** Eau des villes générées : 'hasard', 'riviere', 'mer', 'lac' ou 'aucune'. */
  newCityWater: any;
  /** Minuteries de la bulle d'information et de l'enregistrement automatique. */
  toastTimer: any;
  saveTimer: any;

  // --- Hôte Claude (facultatif) ---
  /** Stockage de l'hôte et identifiant de l'utilisateur, pour synchroniser les cartes. */
  remoteDb: any;
  remoteUserId: any;
  /** API de téléchargement de l'hôte (promesse, null hors de Claude). */
  downloadsApi: any;
}

export const state: AppState = {
  cellSize: 16,
  wcSeed: 1,
  maps: [],
  map: null,
  view: { x: 0, y: 0, s: 1 },
  tool: 'main',
  selection: null,
  undoStack: [],
  redoStack: [],
  redrawPending: false,
  presenting: false,
  gesture: null,
  hover: null,
  travelSteps: [],
  handMode: false,
  mountainDepth: null,
  pixelRatio: 1,
  canvas: null,
  ctx: null,
  stage: null,
  offCanvas: document.createElement('canvas'),
  offCtx: null,
  offScale: 2,
  mipmaps: [],
  mipmapsDirty: true,
  culture: 'generique',
  hatchPattern: null,
  clipboard: null,
  selectionBarKey: null,
  lastPlaced: null,
  optionsPanel: null,
  toastTimer: null,
  remoteDb: null,
  remoteUserId: null,
  saveTimer: null,
  downloadsApi: null,
  ficheTarget: null,
  placeGroups: [],
  newMapKind: null,
  newMapSize: null,
  newMapGenerate: null,
  newCityShape: null,
  newCityWater: null,
};
state.offCtx = state.offCanvas.getContext('2d');
