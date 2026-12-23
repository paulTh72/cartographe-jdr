/**
 * pointer-gesture.model
 * Le geste en cours sur la carte (souris ou doigts), gardé dans appState.pointerGesture.
 * Tous les gestes partagent ce type ; chaque champ dit pour quels gestes il sert.
 */
import type { MapItem } from './map.model.js';
import type { BorderDrag } from '../services/realm-borders/border-drag.service.js';
import type { Viewport } from '../core/state.js';

/** Un point de la carte (coordonnées de la carte, pas de l'écran). */
export interface MapPoint {
  x: number;
  y: number;
}

/**
 * Les types de geste :
 * 'pan' déplacer la vue (ou simple toucher), 'pinch' zoomer à deux doigts,
 * 'move' déplacer une icône, 'gmove' déplacer une sélection multiple,
 * 'box' cadre de sélection, 'rbox' cadre d'une carte de région, 'portionbox' cadre d'une partie du tracé sélectionné,
 * 'paint' pinceau de terrain, 'shapebrush' pinceau de forme, 'erase' gomme, 'pathsmooth' pinceau « Lisser » des tracés, 'deco' pinceau de décor, 'realm' pinceau de royaume,
 * 'trace' tracé, 'lasso' lasso de forme, 'flasso' lasso de remplissage d'un plan de ville,
 * 'fog' pinceau de brouillard, 'fogzone' zone de brouillard entourée,
 * 'party' pion du groupe tiré le long de son chemin,
 * 'annot' annotation à main levée, 'acirc' annotation en cercle,
 * 'shapepoint' point tiré en mode « Modifier la forme » d'un tracé,
 * 'wirepoint' point tiré du fil de fer d'un royaume, 'borderpoint' point tiré d'une frontière de royaume.
 */
export type PointerGestureType =
  | 'pan'
  | 'pinch'
  | 'move'
  | 'gmove'
  | 'box'
  | 'rbox'
  | 'portionbox'
  | 'paint'
  | 'shapebrush'
  | 'erase'
  | 'pathsmooth'
  | 'deco'
  | 'realm'
  | 'trace'
  | 'lasso'
  | 'flasso'
  | 'fog'
  | 'fogzone'
  | 'party'
  | 'annot'
  | 'acirc'
  | 'shapepoint'
  | 'wirepoint'
  | 'borderpoint';

export interface PointerGesture {
  type: PointerGestureType;
  /** paint : le terrain de chaque case avant le geste, pour savoir ce que les terres inconnues viennent de couvrir. */
  cellsBefore?: string[];
  /** pan : position de départ à l'écran. */
  sx?: number;
  sy?: number;
  /** pan, pinch : la vue au début du geste. */
  v?: Viewport;
  /** pan, wirepoint, borderpoint : le doigt a assez glissé pour que ce ne soit plus un toucher. */
  moved?: boolean;
  /** pan : déplacement de la vue voulu (main, clic droit…), jamais un toucher. */
  free?: boolean;
  /** pan : en mode présentation (un toucher ouvre la fiche d'un lieu). */
  pres?: boolean;
  /** pan : point de la carte touché. */
  w?: MapPoint;
  /** pan : un toucher sans glisser sert à l'outil (poser un lieu, une note, mesurer…). */
  tap?: boolean;
  /** pan, seau : ce que remplit un toucher sans glisser. */
  fillOnTap?: () => void;
  /** Quand l'outil a commencé ce geste (ms), pour reconnaître un zoom à deux doigts. */
  startedAt?: number;
  /** pan : un toucher sans glisser lève le brouillard autour d'un lieu ou d'une route. */
  fogTap?: boolean;
  /** pan : un toucher sans glisser pose le groupe ou le fait avancer. */
  partyTap?: boolean;
  /** pan, outil Placer : icône sous le doigt, prise par un appui long. */
  hold?: MapItem;
  /** pinch : écart entre les deux doigts au début, et leur milieu à l'écran. */
  d?: number;
  mx?: number;
  my?: number;
  /** move, gmove, box, rbox, portionbox, shapepoint : point de départ ; box, rbox, portionbox : coin opposé. */
  w0?: MapPoint;
  w1?: MapPoint;
  /** move : l'icône déplacée et sa position de départ. */
  o?: MapItem;
  x0?: number;
  y0?: number;
  /** gmove : chaque icône sélectionnée avec sa position de départ. */
  orig?: [MapItem, number, number][];
  /** move, gmove, shapepoint : l'étape d'annulation est déjà enregistrée. */
  pushed?: boolean;
  /** pinceaux et gomme : dernier point touché, pour tracer un trait continu. */
  last?: MapPoint;
  /** deco : dernier point où le décor a été posé. */
  lastD?: MapPoint;
  /** pinceaux et gomme : le geste a changé quelque chose (sinon l'étape d'annulation est retirée). */
  hit?: boolean;
  /** erase : ce que la gomme efface ('paths', 'terrainPaths', 'detailPaths'…). */
  mode?: string;
  /** erase : le conseil « passez à l'étape Terrain » a déjà été affiché. */
  hinted?: boolean;
  /** trace, lasso, flasso, annot, party : les points du trait. */
  pts?: number[][];
  /** shapepoint, wirepoint : index du point tiré ; shapepoint : son décalage au début du geste [dx, dy]. */
  pointIndex?: number;
  shiftAtStart?: number[];
  /** borderpoint : la frontière tirée. */
  borderDrag?: BorderDrag;
  /** realm : royaume de chaque case avant le coup de pinceau. */
  realmBefore?: string[];
  /** acirc : centre et rayon du cercle. */
  x?: number;
  y?: number;
  r?: number;
}
