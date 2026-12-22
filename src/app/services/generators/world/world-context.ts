/**
 * world-context
 * Données partagées par les étapes de la génération d'un monde, et petits outils communs.
 */
import { appState } from '../../../core/state.js';
import { round1 } from '../../../core/utils/math.util.js';
import { isWater } from '../../../models/terrain.model.js';
import type { WorldLandform } from './world-landforms.js';
import type { MapData, MapItem, MapPath } from '../../../models/map.model.js';

/** Une case de la carte : colonne et ligne. */
export type GridCell = [number, number];

/**
 * Tout ce que les étapes de la génération du monde se transmettent.
 * Chaque étape lit ce dont elle a besoin et y ajoute ce qu'elle a construit.
 */
export interface WorldGen {
  /** La carte en construction. */
  worldMap: MapData;
  /** Largeur et hauteur de la carte, en cases. */
  width: number;
  height: number;
  /** Taille d'une case en pixels. */
  cellSize: number;
  /** Cases par « case de référence » de 16 pixels : 2 pour des cases de 8 pixels. Les distances sont multipliées par ce facteur. */
  scale: number;
  /** Graine du bruit du relief et du climat. */
  seed: number;
  /** Tirage au hasard (Math.random au moment de la génération). */
  random: () => number;
  /** Forme des terres : grande île, îlots, continents ou région. */
  landform: WorldLandform;
  /** Altitude de chaque case : sous 0,44 c'est la mer, au-dessus de 0,65 la haute montagne. */
  elevation: Float32Array;
  /** Lettre de terrain de chaque case (les cellules de la carte elles-mêmes). */
  cells: string[];
  /** Éléments et tracés de la carte (ses tableaux objs et paths). */
  items: MapItem[];
  paths: MapPath[];
  /** Nom du royaume (sans « Royaume »). */
  kingdom?: string;
  /** Cases de terre où l'on peut poser un lieu (loin du bord), dans un ordre tiré au hasard. */
  landCells?: GridCell[];
  /** Cases déjà occupées par un lieu. */
  placedCells?: GridCell[];
}

/**
 * Ce dont la campagne (champs, moulins, fermes) a besoin : moins qu'un monde en cours de génération,
 * pour pouvoir aussi semer des champs sur une carte déjà dessinée.
 */
export type FarmlandMap = Pick<
  WorldGen,
  'worldMap' | 'width' | 'height' | 'cellSize' | 'scale' | 'seed' | 'random' | 'cells'
>;

/** Centre d'une case, en pixels de la carte. */
export function cellCenter(x: number, y: number): [number, number] {
  return [round1((x + 0.5) * appState.cellSize), round1((y + 0.5) * appState.cellSize)];
}

/** Vrai si de l'eau touche la case (à une case de référence près). */
export function isCoastal(c: WorldGen, x: number, y: number): boolean {
  const { cells, width, scale } = c;
  for (let dy = -scale; dy <= scale; dy++)
    for (let dx = -scale; dx <= scale; dx++) if (isWater(cells[(y + dy) * width + x + dx])) return true;
  return false;
}
