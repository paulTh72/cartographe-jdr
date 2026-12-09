/**
 * state.ts
 * Store central de l’application (équivalent d’un service d’état Angular) :
 * carte ouverte, vue, outil, sélection, historique, canvases…
 */
export interface AppState {
  CS: any;
  WS: any;
  maps: any;
  M: any;
  view: any;
  tool: any;
  sel: any;
  undoS: any;
  redoS: any;
  need: any;
  present: any;
  g: any;
  hover: any;
  /** Étapes du trajet de la règle de voyage : [x, y, nom du lieu]. */
  meas: any[];
  /** Mode « main » : un doigt déplace la vue quel que soit l'outil (bouton main, ou barre d'espace). */
  hand: boolean;
  /** Profondeur des cases de montagne dans leur chaîne (voir updateMountDepth). */
  mDepth: Int16Array | null;
  dpr: any;
  cv: any;
  ctx: any;
  stage: any;
  off: any;
  oc: any;
  K: any;
  mips: any;
  mipDirty: any;
  CUL: any;
  hatchPat: any;
  CLIP: any;
  sbShown: any;
  lastPlaced: any;
  opts: any;
  tT: any;
  db: any;
  dbUid: any;
  saveT: any;
  dlP: any;
  ficheObj: any;
  GRP: any;
  gKind: any;
  gSize: any;
  gGen: any;
  /** Forme des villes générées : 'organique' (par défaut) ou 'ronde'. */
  gShape: any;
  /** Eau des villes générées : 'hasard', 'riviere', 'mer', 'lac' ou 'aucune'. */
  gWater: any;
}

export const st: AppState = {
  CS: 16,
  WS: 1,
  maps: [],
  M: null,
  view: { x: 0, y: 0, s: 1 },
  tool: 'main',
  sel: null,
  undoS: [],
  redoS: [],
  need: false,
  present: false,
  g: null,
  hover: null,
  meas: [],
  hand: false,
  mDepth: null,
  dpr: 1,
  cv: null,
  ctx: null,
  stage: null,
  off: document.createElement('canvas'),
  oc: null,
  K: 2,
  mips: [],
  mipDirty: true,
  CUL: 'generique',
  hatchPat: null,
  CLIP: null,
  sbShown: null,
  lastPlaced: null,
  opts: null,
  tT: null,
  db: null,
  dbUid: null,
  saveT: null,
  dlP: null,
  ficheObj: null,
  GRP: [],
  gKind: null,
  gSize: null,
  gGen: null,
  gShape: null,
  gWater: null,
};
st.oc = st.off.getContext('2d');
