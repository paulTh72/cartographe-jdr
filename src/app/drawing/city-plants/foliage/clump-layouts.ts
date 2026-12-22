/**
 * clump-layouts
 * Où se placent les touffes de feuilles d'une couronne, de celles du bord à celle du dessus, et la lumière qu'elles
 * reçoivent.
 */
import type { PlantPen } from '../plant-pen.js';

/** Une touffe de feuilles : son milieu et son rayon. */
export type Clump = [x: number, y: number, radius: number];

/** Couronnes d'un grand feuillu : ronde, en deux masses, ou trouée au milieu. */
export const BROADLEAF_LAYOUTS: Clump[][] = [
  [
    [-5.2, -3.7, 3.2],
    [-1.6, -6.2, 3],
    [2.6, -5.9, 3.1],
    [6, -2.8, 3],
    [6.5, 1.4, 2.7],
    [4.4, 4.9, 3.1],
    [0.4, 6.4, 3],
    [-3.9, 5, 2.9],
    [-6.5, 1, 2.9],
    [2.9, 1.7, 3.4],
    [-2.4, 2.1, 3.2],
    [2.2, -2.2, 3.1],
    [-1.9, -2, 3.6],
  ],
  [
    [-6.9, -3.3, 2.5],
    [-4.4, -6.1, 2.8],
    [-0.9, -5.2, 2.6],
    [-6.6, 0.4, 2.5],
    [-3.7, -2.4, 3.7],
    [6.9, -0.2, 2.4],
    [6.6, 3.7, 2.6],
    [3.6, 6.4, 2.7],
    [-0.1, 5.4, 2.6],
    [2.3, -1.4, 2.8],
    [-1.9, 1.7, 2.6],
    [3.3, 2.8, 3.8],
  ],
  [
    [-5.7, -3.4, 2.7],
    [-2.2, -6.5, 2.6],
    [2.5, -6.1, 2.9],
    [6.2, -3, 2.7],
    [6.8, 1.2, 2.4],
    [4.6, 4.9, 2.9],
    [0.6, 6.7, 2.6],
    [-3.6, 5.6, 2.8],
    [-6.6, 1.7, 2.7],
    [3.1, -2.1, 2.9],
    [-3.3, -1.7, 2.6],
    [-2.1, 2.9, 2.7],
  ],
];
/** La couronne trouée : on voit les branches au milieu. */
export const OPEN_LAYOUT = 2;

/** Couronnes d'un arbre fruitier. */
export const FRUIT_TREE_LAYOUTS: Clump[][] = [
  [
    [-4.2, -2.8, 3.4],
    [0.4, -4.8, 3.4],
    [4.5, -1.7, 3.3],
    [3.2, 3.4, 3.5],
    [-1.6, 4.5, 3.3],
    [-4.7, 1.6, 3],
    [0, -0.3, 3.9],
  ],
  [
    [-3.4, -4, 3.3],
    [2.3, -4.4, 3.3],
    [5, 0.3, 3],
    [2.2, 4.3, 3.4],
    [-3, 3.8, 3.4],
    [-5, -0.1, 3],
    [-0.9, -0.4, 3.5],
    [1.9, 0.6, 2.8],
  ],
  [
    [-4.6, -1, 3.3],
    [-1.2, -4.6, 3.4],
    [3.8, -3, 3.4],
    [4.3, 2.4, 3.3],
    [-0.3, 4.7, 3.4],
    [-3.9, 3, 2.7],
    [0.4, -0.2, 3.6],
  ],
];

/** Buissons : rond, étalé, et celui qui porte des fleurs. */
export const BUSH_LAYOUTS: Clump[][] = [
  [
    [-2.4, -1.7, 1.9],
    [0.7, -2.7, 1.9],
    [2.9, -0.4, 1.8],
    [1.8, 2.1, 2],
    [-1.3, 2.5, 1.9],
    [-3, 0.8, 1.6],
    [-0.1, -0.1, 2.3],
  ],
  [
    [-4, 0.4, 1.7],
    [-2.3, -1.6, 1.8],
    [0.4, -1.9, 1.7],
    [3.6, -0.6, 1.8],
    [2.2, 1.7, 1.7],
    [-1.7, 1.6, 1.8],
    [0.8, 0, 1.9],
  ],
  [
    [-2.2, -2.1, 1.9],
    [1.4, -2.5, 1.8],
    [3, 0.6, 1.8],
    [0.6, 2.7, 1.9],
    [-2.6, 1.4, 1.9],
    [0, 0, 2.1],
  ],
];

/** Lumière reçue à cet endroit d'une plante de rayon `reach` : 0 à l'ombre, 1 en pleine lumière. */
export const lightAt = (x: number, y: number, reach: number) => 0.55 - ((x + y) / reach) * 0.26;

/** Lumière reçue par une branche tournée vers `angle`. */
export const lightToward = (angle: number) => 0.55 - (Math.cos(angle) + Math.sin(angle)) * 0.3;

/** Ajoute au chemin courant le disque de chaque touffe, `scale` fois son rayon. */
export function addClumpDiscs(context: CanvasRenderingContext2D, clumps: Clump[], scale: number) {
  for (const [x, y, radius] of clumps) {
    context.moveTo(x + radius * scale, y);
    context.arc(x, y, radius * scale, 0, 2 * Math.PI);
  }
}

/** Ombre portée d'une couronne : celle de ses touffes réunies, un peu plus grandes si `scale` dépasse 1. */
export function castClumpShadow(pen: PlantPen, clumps: Clump[], distance: number, scale = 1) {
  pen.castShadow(distance, (context) => {
    context.beginPath();
    addClumpDiscs(context, clumps, scale);
    context.fill();
  });
}
