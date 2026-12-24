/**
 * wall-geometry
 * Outils de géométrie du dessin des murailles des plans de ville : points régulièrement espacés le long du mur,
 * avec leur direction et le côté de la campagne, et lignes parallèles au mur.
 */
import { appState } from '../../core/state.js';
import { CITY_MARKS } from '../../models/city-automation.model.js';
import type { MapPath } from '../../models/map.model.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Un point le long du mur : position, direction du mur (unité) et normale tournée vers la campagne. */
export interface WallSample {
  x: number;
  y: number;
  tangentX: number;
  tangentY: number;
  outwardX: number;
  outwardY: number;
}

/** D'où vient la lumière des dessins : d'en haut à gauche. */
export const LIGHT_DIRECTION: Point = [-Math.SQRT1_2, -Math.SQRT1_2];

/**
 * Côté de la campagne : +1 si elle est à gauche du sens de tracé, -1 sinon.
 * Elle est du côté opposé à `townCenter`, ou au centre des points du mur (le mur entoure la ville) s'il manque.
 */
export function outwardSideOf(points: number[][], townCenter = centerOf(points)): number {
  const [centerX, centerY] = townCenter;
  let score = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1][0] - points[i][0],
      dy = points[i + 1][1] - points[i][1];
    score += -dy * (points[i][0] - centerX) + dx * (points[i][1] - centerY);
  }
  return score >= 0 ? 1 : -1;
}

const centerOf = (points: number[][]) =>
  [0, 1].map((axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length);

/**
 * Centre de la ville que cette muraille générée entoure. Il manque pour un mur tracé à la main. Un morceau d'enceinte
 * creusé vers la ville est bombé du mauvais côté : sans ce centre, ses créneaux regarderaient les maisons.
 */
export function townCenterOf(wall: MapPath): number[] | undefined {
  return wall.auto === CITY_MARKS.wall ? (appState.currentMap?.cityCenter ?? undefined) : undefined;
}

/** Points espacés de `spacing` le long du tracé, chacun avec la direction du mur et le côté de la campagne. */
export function sampleAlongWall(points: number[][], spacing: number, outwardSide: number): WallSample[] {
  const samples: WallSample[] = [];
  let offsetIntoSegment = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [startX, startY] = points[i],
      length = Math.hypot(points[i + 1][0] - startX, points[i + 1][1] - startY);
    if (!length) continue;
    const tangentX = (points[i + 1][0] - startX) / length,
      tangentY = (points[i + 1][1] - startY) / length;
    for (let distance = offsetIntoSegment; distance < length; distance += spacing)
      samples.push({
        x: startX + tangentX * distance,
        y: startY + tangentY * distance,
        tangentX,
        tangentY,
        outwardX: -tangentY * outwardSide,
        outwardY: tangentX * outwardSide,
      });
    offsetIntoSegment = (((offsetIntoSegment - length) % spacing) + spacing) % spacing;
  }
  return samples;
}

/** Ligne parallèle au mur, décalée de `offset` vers la campagne (négatif : vers la ville). */
export function lineBeside(samples: WallSample[], offset: number): Point[] {
  return samples.map((sample) => [sample.x + sample.outwardX * offset, sample.y + sample.outwardY * offset]);
}

/** Trait d'épaisseur constante le long d'une ligne, aux bouts coupés net (le mur finit sur une tour). */
export function strokeAlong(c: CanvasRenderingContext2D, line: Point[], width: number, color: string) {
  if (line.length < 2) return;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineJoin = 'round';
  c.lineCap = 'butt';
  c.setLineDash([]);
  c.beginPath();
  c.moveTo(line[0][0], line[0][1]);
  for (const [x, y] of line.slice(1)) c.lineTo(x, y);
  c.stroke();
}

/** À quel point ce point du mur, vu depuis le côté `side` (+1 campagne, -1 ville), fait face à la lumière (-1 à 1). */
export function facingLight(sample: WallSample, side: number): number {
  return side * (sample.outwardX * LIGHT_DIRECTION[0] + sample.outwardY * LIGHT_DIRECTION[1]);
}
