/**
 * settlement-details
 * Les petits détails des lieux habités : champ labouré bordé d'une haie, puits couvert,
 * étal de marché à auvent rayé, clôture de pré, et la liste triée qui range maisons et arbres
 * du fond vers le devant.
 */
import {
  circPath,
  ellipsePath,
  fillShapeInMapStyle,
  iconRandom,
  polyPath,
  W_STONE,
  W_TREES,
  W_WOOD,
  wline,
  wtree,
} from '../watercolor.js';
import { pickRandomly } from './settlement-palette.js';

/** Un dessin à faire plus tard, rangé par la hauteur de son pied (du fond vers le devant). */
export type SortedDrawing = [number, () => void];

/** Sillons d'un champ. */
const FIELD_FURROWS = 4;
/** Chance de chaque marchandise sur un étal. */
const STALL_GOODS_CHANCE = 0.55;

/** Ajoute un arbre à la liste triée ; sa couleur est tirée tout de suite, sauf si on la donne. */
export function addTree(
  c: CanvasRenderingContext2D,
  drawings: SortedDrawing[],
  x: number,
  y: number,
  radius: number,
  colorIndex = -1,
) {
  const color = W_TREES[colorIndex >= 0 ? colorIndex : (iconRandom() * W_TREES.length) | 0];
  drawings.push([y, () => wtree(c, x, y, radius, color)]);
}

/** Dessine un petit champ labouré vu de trois quarts, avec une haie sur son bord du fond. */
export function drawPloughedField(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  depth: number,
  tilt: number,
  color: string,
) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  const half = width / 2;
  fillShapeInMapStyle(
    c,
    polyPath(c, [-half, 0, -half + width * 0.2, -depth, half + width * 0.14, -depth, half, 0]),
    color,
    false,
  );
  const furrows = [];
  for (let i = 1; i <= FIELD_FURROWS; i++) {
    const t = i / (FIELD_FURROWS + 1);
    furrows.push([-half + width * t, 0, -half + width * 0.2 + width * 0.94 * t, -depth]);
  }
  wline(c, '#8f7a48', 0.35, 0.5, furrows);
  wline(c, '#6f8c52', 0.9, 0.65, [[-half + width * 0.16, -depth + 0.15, half + width * 0.12, -depth + 0.15]]);
  c.restore();
}

/** Dessine un puits : margelle, eau sombre, deux montants et un petit toit. */
export function drawWell(c: CanvasRenderingContext2D, x: number, y: number) {
  fillShapeInMapStyle(c, ellipsePath(c, x, y, 2.5, 1.15), W_STONE);
  fillShapeInMapStyle(c, ellipsePath(c, x, y - 0.65, 1.45, 0.7), '#3f586a', false);
  wline(c, '#6b4a32', 0.65, 0.9, [
    [x - 1.9, y - 0.5, x - 1.9, y - 4.3],
    [x + 1.9, y - 0.5, x + 1.9, y - 4.3],
  ]);
  const roof = [x - 3.1, y - 4.2, x, y - 6.5, x + 3.1, y - 4.2, x + 2.3, y - 3.7, x, y - 5.5, x - 2.3, y - 3.7];
  fillShapeInMapStyle(c, polyPath(c, roof), pickRandomly([W_WOOD, '#b4513a']), false);
  wline(c, '#5b4128', 0.5, 0.6, [[x - 1.9, y - 2.6, x + 1.9, y - 2.6]]);
}

/** Dessine un étal de marché : poteaux, comptoir, auvent rayé et parfois quelques marchandises. */
export function drawMarketStall(c: CanvasRenderingContext2D, x: number, y: number) {
  wline(c, '#5f4128', 0.65, 0.9, [
    [x - 3.1, y, x - 3.1, y - 4.3],
    [x + 3.1, y, x + 3.1, y - 4.3],
  ]);
  fillShapeInMapStyle(c, polyPath(c, [x - 3.4, y - 1.1, x + 3.4, y - 1.1, x + 3.2, y - 2.1, x - 3.2, y - 2.1]), W_WOOD);
  const stripes = ['#b94a3a', '#f1e6cf', '#b94a3a'],
    stripeWidth = 2.66;
  for (let i = 0; i < stripes.length; i++) {
    const left = -4.0 + i * stripeWidth,
      right = left + stripeWidth;
    fillShapeInMapStyle(
      c,
      polyPath(c, [x + left, y - 4.0, x + right, y - 4.0, x + right + 0.25, y - 5.2, x + left + 0.25, y - 5.2]),
      stripes[i],
      false,
    );
  }
  wline(c, '#6b4a32', 0.4, 0.65, [
    [x - 4.0, y - 4.0, x + 4.0, y - 4.0],
    [x - 3.75, y - 5.2, x + 3.75, y - 5.2],
  ]);
  if (iconRandom() < STALL_GOODS_CHANCE) fillShapeInMapStyle(c, circPath(c, x - 1.6, y - 2.5, 0.65), '#d58b3c', false);
  if (iconRandom() < STALL_GOODS_CHANCE) fillShapeInMapStyle(c, circPath(c, x - 0.3, y - 2.55, 0.65), '#8aa55c', false);
}

/** Dessine la clôture de pré du hameau, au premier plan à gauche. */
export function drawPastureFence(c: CanvasRenderingContext2D) {
  wline(c, '#7a5535', 0.75, 0.85, [
    [-9.6, 11.3, -4.8, 12.1],
    [-9.6, 11.3, -9.6, 8.6],
    [-4.8, 12.1, -4.8, 9.4],
    [-7.2, 11.7, -7.2, 8.9],
  ]);
}
