/**
 * city-square-streets
 * Génération d'une ville : les rues s'arrêtent au bord des places.
 *
 * Les places se posent sur des rues déjà tracées. Sans cette étape, la chaussée passerait par-dessus le pavage :
 * une petite place disparaîtrait sous son carrefour, et sa fontaine serait au milieu de la rue.
 */
import { appState } from '../../../core/state.js';
import { newUniqueId, round1 } from '../../../core/utils/math.util.js';
import { isSquarePaving } from '../../../models/terrain.model.js';
import type { CityGen, CityStreet } from './city-context.js';

/** Écart entre deux points testés le long d'une rue, en unités de dessin. */
const CUT_STEP = 2;
/** Un bout de rue plus court ne mène nulle part : il disparaît. */
const SHORTEST_PIECE = 14;

/**
 * Coupe les rues au bord des places. Chaque rue garde sa place dans la liste (les grandes rues d'abord) : une grande
 * rue garde son morceau du bout (celui qui passe la porte), une autre rue son premier morceau ; les autres morceaux
 * viennent à la fin. Une rue dont il ne reste rien disparaît, sauf une grande rue, qui reste entière.
 */
export function cutStreetsAtSquares(c: CityGen) {
  const pavedCells = findPavedCells(c),
    removed = new Set<number[][]>(),
    extraPieces: CityStreet[] = [];
  c.streets.forEach((street, index) => {
    const isMainStreet = index < c.axes.length,
      pieces = piecesOffSquares(c, pavedCells, street.pts),
      kept = isMainStreet ? pieces.pop() : pieces.shift();
    if (!kept) {
      if (!isMainStreet) removed.add(street.pts);
      return;
    }
    // Les tracés de la carte partagent les points de la rue : on les remplace sur place.
    street.pts.splice(0, street.pts.length, ...kept);
    for (const piece of pieces) extraPieces.push({ t: street.t, pts: piece, w: street.w });
  });
  c.streets = c.streets.filter((street) => !removed.has(street.pts));
  c.paths.splice(0, c.paths.length, ...c.paths.filter((path) => !removed.has(path.pts)));
  for (const piece of extraPieces) {
    c.streets.push(piece);
    c.paths.push({ id: newUniqueId(), ...piece });
  }
}

/** Les cases de toutes les places : celles posées sur les rues, et celles de la grande place (sans ses coins rognés). */
export function findPavedCells(c: CityGen): Set<number> {
  const { W, cityMap, plaza, squareCells } = c,
    { cellSize } = appState,
    pavedCells = new Set(squareCells);
  for (let row = plaza.y0 / cellSize; row < plaza.y1 / cellSize; row++)
    for (let column = plaza.x0 / cellSize; column < plaza.x1 / cellSize; column++)
      if (isSquarePaving(cityMap.cells[row * W + column])) pavedCells.add(row * W + column);
  return pavedCells;
}

/** Les morceaux d'une rue hors des places : ses points d'origine, plus un point à chaque bord franchi. */
function piecesOffSquares(c: CityGen, pavedCells: Set<number>, points: number[][]): number[][][] {
  const { cellSize } = appState,
    isPaved = (x: number, y: number) =>
      pavedCells.has(Math.floor(y / cellSize) * c.W + Math.floor(x / cellSize)) && x >= 0 && x < c.widthPx,
    pieces: number[][][] = [];
  let piece: number[][] = isPaved(points[0][0], points[0][1]) ? [] : [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [startX, startY] = points[i - 1],
      [endX, endY] = points[i],
      stepCount = Math.max(1, Math.ceil(Math.hypot(endX - startX, endY - startY) / CUT_STEP));
    for (let step = 1; step <= stepCount; step++) {
      const point = [
        round1(startX + ((endX - startX) * step) / stepCount),
        round1(startY + ((endY - startY) * step) / stepCount),
      ];
      if (isPaved(point[0], point[1])) {
        if (!piece.length) continue;
        pieces.push([...piece, point]);
        piece = [];
      } else if (!piece.length || step === stepCount) piece.push(point);
    }
  }
  if (piece.length > 1) pieces.push(piece);
  return pieces.filter((candidate) => lengthOf(candidate) >= SHORTEST_PIECE);
}

/** Longueur d'une ligne brisée. */
function lengthOf(points: number[][]): number {
  return points.slice(1).reduce((total, [x, y], i) => total + Math.hypot(x - points[i][0], y - points[i][1]), 0);
}
