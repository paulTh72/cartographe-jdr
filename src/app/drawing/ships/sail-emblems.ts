/**
 * sail-emblems
 * Les motifs peints sur les voiles et les pavillons : bandes, croix, soleil, tête de mort et pièces cousues.
 * Leurs points sont écrits dans un carré de 0 à 1, posé ensuite sur la toile.
 */
import { paintSurface } from './paint-surface.js';
import type { ShipPen } from './ship-pen.js';
import { partOf, type Point, readPoints, type Surface } from './ship-surfaces.js';

const CROSS =
  '0.44,0.16 0.4,0.12 0.6,0.12 0.56,0.16 0.55,0.4 0.76,0.4 0.8,0.35 0.8,0.59 0.76,0.54 0.55,0.54 ' +
  '0.56,0.82 0.6,0.86 0.4,0.86 0.44,0.82 0.45,0.54 0.24,0.54 0.2,0.59 0.2,0.35 0.24,0.4 0.45,0.4';
const SKULL =
  '0.5,0.06 0.68,0.1 0.78,0.28 0.76,0.46 0.66,0.54 0.64,0.7 0.5,0.73 0.36,0.7 0.34,0.54 0.24,0.46 0.22,0.28 0.32,0.1';
const BONE = '0.18,0.68 0.14,0.74 0.2,0.78 0.8,0.96 0.86,1 0.9,0.94 0.86,0.88 0.24,0.7';
const EYE_SOCKET = '0.56,0.36 0.66,0.32 0.71,0.4 0.65,0.48 0.57,0.46';
const SOCKET_COLOR = '#1d1a1c';
/** Milieu du dessin de la tête de mort, autour duquel on l'agrandit. */
const SKULL_MIDDLE_Y = 0.47;
const SUN_RAYS = 12;
const RAY_ANGLE = Math.PI / 6;

/** Bandes verticales régulières, `count` de couleur sur le fond de la toile. */
export function paintStripes(pen: ShipPen, cloth: Surface, hexColor: string, count: number) {
  for (let i = 0; i < count; i++)
    paintSurface(pen, partOf(cloth, (i + 0.25) / count, 0, 0.5 / count, 1), hexColor, { outline: 0.35, shade: 0.8 });
}

/** Croix pattée. */
export function paintCross(pen: ShipPen, place: Surface, hexColor: string) {
  pen.shape(CROSS, hexColor, { steps: 1, place, outline: 0.7 });
}

/** Soleil à douze rayons, un long pour un court. */
export function paintSun(pen: ShipPen, place: Surface, hexColor: string) {
  const at = (angle: number, radius: number): Point => [
    0.5 + Math.cos(angle) * radius * 0.82,
    0.5 + Math.sin(angle) * radius,
  ];
  for (let i = 0; i < SUN_RAYS; i++) {
    const angle = i * RAY_ANGLE,
      ray = [at(angle - 0.13, 0.2), at(angle, i % 2 ? 0.3 : 0.37), at(angle + 0.13, 0.2)];
    pen.shape(ray, hexColor, { steps: 1, place, outline: 0.5 });
  }
  const disc = Array.from({ length: SUN_RAYS }, (_, i) => at(i * RAY_ANGLE, 0.17));
  pen.shape(disc, hexColor, { place, outline: 0.8 });
}

/** Tête de mort sur deux os croisés. */
export function paintSkull(pen: ShipPen, cloth: Surface, hexColor: string, scale = 1) {
  const place: Surface = (x, y) => cloth(0.5 + (x - 0.5) * scale, SKULL_MIDDLE_Y + (y - 0.5) * scale),
    bothSides = [(x: number) => x, (x: number) => 1 - x];
  const onSide = (points: string, side: (x: number) => number) =>
    readPoints(points).map(([x, y]): Point => [side(x), y]);
  for (const side of bothSides) pen.shape(onSide(BONE, side), hexColor, { place, outline: 0.6 });
  pen.shape(SKULL, hexColor, { place, outline: 0.8 });
  for (const side of bothSides) pen.shape(onSide(EYE_SOCKET, side), SOCKET_COLOR, { place, outline: 0.9 });
  pen.shape('0.5,0.48 0.54,0.57 0.46,0.57', SOCKET_COLOR, { place, steps: 1, outline: 0.8 });
  for (const x of [0.42, 0.47, 0.53, 0.58]) pen.inkLine([place(x, 0.62), place(x, 0.71)], 0.4);
}

/** Pièce de toile cousue à gros points. */
export function paintPatch(pen: ShipPen, patch: Surface, hexColor: string) {
  paintSurface(pen, patch, hexColor, { outline: 0.55 });
  for (const u of [0.2, 0.5, 0.8]) {
    pen.inkLine([patch(u, -0.12), patch(u, 0.14)], 0.35);
    pen.inkLine([patch(u, 0.86), patch(u, 1.12)], 0.35);
  }
}
