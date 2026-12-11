/**
 * world-label-shapes
 * Forme des noms écrits par la génération du monde : un nom de chaîne de montagnes suit l'axe de la
 * chaîne, posé sur ses montagnes, et se courbe avec elle, comme sur une carte dessinée à la main.
 */
import { appState } from '../../../core/state.js';
import { NEIGHBORS_8 } from '../../../models/terrain.model.js';
import type { WorldGen } from './world-context.js';

/** Angle au-delà duquel un nom deviendrait pénible à lire : on le redresse jusque-là (radians). */
const MAX_LABEL_ANGLE = 0.6;
/** Courbure maximale d'un nom (même échelle que le curseur « Courbure » des textes, de -100 à 100). */
const MAX_LABEL_CURVE = 30;
/** Largeur moyenne d'une lettre, en fraction de la taille du texte, pour estimer sa longueur. */
const LETTER_WIDTH = 0.5;

/** Position, angle et courbure d'un nom posé le long d'une chaîne. */
export interface LabelShape {
  x: number;
  y: number;
  /** Rotation en radians. */
  angle: number;
  /** Courbure, de -100 à 100 (positive : le nom fait un arc bombé vers le haut). */
  curve: number;
}

/** Rayon, en cases de référence, du morceau de chaîne autour de la case tirée : les massifs se touchent souvent
 * sur toute l'île, le nom ne suit que la chaîne qui l'entoure. */
const LOCAL_CHAIN_RADIUS = 10;

/** Les cases du massif qui contient la case `start` (terrains `letters`, voisines en diagonale comprises), à moins
 * de LOCAL_CHAIN_RADIUS cases de référence d'elle. */
export function connectedCells(c: WorldGen, start: number, letters: string): number[] {
  const { width, height, cells } = c,
    startX = start % width,
    startY = (start / width) | 0,
    radius = LOCAL_CHAIN_RADIUS * c.scale,
    seen = new Uint8Array(width * height),
    found = [start];
  seen[start] = 1;
  for (let k = 0; k < found.length; k++) {
    const x = found[k] % width,
      y = (found[k] / width) | 0;
    for (const [dx, dy] of NEIGHBORS_8) {
      const nextX = x + dx,
        nextY = y + dy,
        next = nextY * width + nextX;
      if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height || seen[next]) continue;
      if (!letters.includes(cells[next]) || Math.hypot(nextX - startX, nextY - startY) > radius) continue;
      seen[next] = 1;
      found.push(next);
    }
  }
  return found;
}

/** Forme d'un nom de `letterCount` lettres de taille `size` posé le long des cases `chain`, sur ses montagnes. */
export function shapeAlongChain(c: WorldGen, chain: number[], letterCount: number, size: number): LabelShape {
  const points = chain.map((i): [number, number] => [
    ((i % c.width) + 0.5) * appState.cellSize,
    (((i / c.width) | 0) + 0.5) * appState.cellSize,
  ]);
  const centerX = points.reduce((sum, [x]) => sum + x, 0) / points.length,
    centerY = points.reduce((sum, [, y]) => sum + y, 0) / points.length,
    angle = readableAngle(mainAxisAngle(points, centerX, centerY)),
    alongX = Math.cos(angle),
    alongY = Math.sin(angle);
  // Coordonnées le long de l'axe (u) et en travers, vers le bas de l'écran (v).
  const frame = points.map(([x, y]): [number, number] => [
    (x - centerX) * alongX + (y - centerY) * alongY,
    -(x - centerX) * alongY + (y - centerY) * alongX,
  ]);
  const length = letterCount * size * LETTER_WIDTH,
    [x, y] = bestSpotOnChain(points, frame, length, size);
  return { x, y, angle, curve: curveFromBend(bendOf(frame), length) };
}

/** Une case sur ce nombre est essayée comme centre du nom : assez pour bien choisir, sans tout parcourir. */
const SPOT_SAMPLING = 3;

/**
 * Centre du nom sur la chaîne : la case d'où le nom, couché le long de l'axe, recouvre le plus de
 * montagnes. Le nom est ainsi écrit sur la chaîne, et non à côté.
 */
function bestSpotOnChain(
  points: [number, number][],
  frame: [number, number][],
  length: number,
  size: number,
): [number, number] {
  let best = 0,
    bestCovered = -1;
  for (let candidate = 0; candidate < frame.length; candidate += SPOT_SAMPLING) {
    const [candidateU, candidateV] = frame[candidate];
    let covered = 0;
    for (const [u, v] of frame) if (Math.abs(u - candidateU) < length / 2 && Math.abs(v - candidateV) < size) covered++;
    // à égalité, le plus près du centre de la chaîne
    if (
      covered > bestCovered ||
      (covered === bestCovered && Math.hypot(candidateU, candidateV) < Math.hypot(...frame[best]))
    ) {
      best = candidate;
      bestCovered = covered;
    }
  }
  return points[best];
}

/** En dessous de cet allongement (rapport longueur / largeur), le massif n'a pas d'axe marqué. */
const MIN_ELONGATION = 1.5;

/** Angle de l'axe principal du nuage de points (analyse en composantes principales). */
function mainAxisAngle(points: [number, number][], centerX: number, centerY: number) {
  let xx = 0,
    yy = 0,
    xy = 0;
  for (const [x, y] of points) {
    xx += (x - centerX) ** 2;
    yy += (y - centerY) ** 2;
    xy += (x - centerX) * (y - centerY);
  }
  // Un massif presque rond n'a pas d'axe : son nom reste à l'horizontale.
  const halfTrace = (xx + yy) / 2,
    spread = Math.sqrt(Math.max(0, halfTrace * halfTrace - (xx * yy - xy * xy))),
    elongation = Math.sqrt((halfTrace + spread) / Math.max(1e-6, halfTrace - spread));
  return elongation < MIN_ELONGATION ? 0 : 0.5 * Math.atan2(2 * xy, xx - yy);
}

/** Ramène un angle dans le sens de lecture (de gauche à droite), sans dépasser l'inclinaison permise. */
function readableAngle(angle: number) {
  let readable = angle;
  if (readable > Math.PI / 2) readable -= Math.PI;
  if (readable < -Math.PI / 2) readable += Math.PI;
  return Math.max(-MAX_LABEL_ANGLE, Math.min(MAX_LABEL_ANGLE, readable));
}

/** Courbure de la chaîne : coefficient `a` de la parabole v = a·u² + b qui la suit au mieux. */
function bendOf(frame: [number, number][]) {
  const count = frame.length,
    meanSquare = frame.reduce((sum, [u]) => sum + u * u, 0) / count,
    meanV = frame.reduce((sum, [, v]) => sum + v, 0) / count;
  let covariance = 0,
    variance = 0;
  for (const [u, v] of frame) {
    covariance += (u * u - meanSquare) * (v - meanV);
    variance += (u * u - meanSquare) ** 2;
  }
  return variance ? covariance / variance : 0;
}

/** Courbure d'un texte de longueur `length` qui suit une parabole v = a·u² (même cercle au sommet). */
function curveFromBend(bend: number, length: number) {
  // Rayon au sommet 1 / (2a) : le texte couvre l'angle length / rayon ; drawText fait 100 ↔ 0,9 π.
  const arcAngle = 2 * bend * length,
    curve = (arcAngle / (Math.PI * 0.9)) * 100;
  return Math.round(Math.max(-MAX_LABEL_CURVE, Math.min(MAX_LABEL_CURVE, curve)));
}
