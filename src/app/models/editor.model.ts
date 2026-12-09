/**
 * editor.model
 * Options de l’éditeur (outil, pinceau, couleurs…).
 */
import { INK } from '../core/constants.js';

/** Options courantes de l’éditeur ; des clés temporaires (pasting, tcurve…) s’y ajoutent. */
interface EditorOptions {
  [key: string]: any;
}

export const toolOptions: EditorOptions = {
  terrW: 'p',
  terrC: 'c',
  dist: '1',
  layer: 'sol',
  fill: false,
  size: 3,
  pathW: 'riviere',
  /** Raccords automatiques en fin de tracé (affluents, embouchures, carrefours, ponts). */
  smartTrace: true,
  pathC: 'rue',
  pw: 1,
  assetW: 'ville',
  assetC: 'maison',
  rot: 0,
  jit: true,
  sc: 1,
  label: '',
  txt: 'Nouveau lieu',
  tfont: 'plume',
  tsize: 20,
  tcol: INK,
  grid: false,
  eraseAll: false,
  /** Ce que la gomme efface : 'objs' (icônes et textes), 'paths' (rivières, routes…), 'all'. */
  eraseMode: 'objs',
  /** Outil Tracer en mode gomme (efface les tracés sous le doigt). */
  traceErase: false,
  realmC: '',
  realmErase: false,
  annT: 'arrow',
  annCol: '#c0392b',
  annText: '',
  cul: 'auto',
  newCul: 'generique',
  regionMode: false,
  fillKind: 'maisons',
  fillMode: false,
  decoT: 'arbre',
  decoDens: 3,
  decoSc: 1,
  decoErase: false,
  hide: {},
  multi: false,
  step: 'forme',
  shapeMode: 'lasso',
  shapeAdd: true,
  landOnly: true,
  /** Rivières automatiques : quantité (1 à 5) et sinuosité (0 = droites, 5 = très serpentines). */
  rivDens: 3,
  rivSin: 3,
  /** Longueur des rivières automatiques (1 = fleuves côtiers courts, 5 = très grands bassins). */
  rivLen: 3,
  /** Collines du relief généré (1 = rares, 5 = partout ; 3 = ancien réglage). */
  hills: 2,
  /** Rivières automatiques trop proches : la plus petite rejoint la plus grande. */
  rivMerge: true,
};

export const TEXT_COLORS = [INK, '#f6efdf', '#9a2f28', '#284f7a'];

export const ANNOTATION_COLORS = ['#c0392b', '#1d1b19', '#2a62a8', '#2e7d4f', '#d68910'];
