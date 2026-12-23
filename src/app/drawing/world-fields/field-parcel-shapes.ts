/**
 * field-parcel-shapes
 * Le découpage des champs de la carte du monde en parcelles, sans rien dessiner.
 * Étapes : un maillage de coins décalés au hasard, que les parcelles voisines partagent et que la route la plus
 * proche attire ; des parcelles doubles ; la coupe le long des routes ; enfin des bandes étroites.
 * Tout se tire d'après la position (randomAt) : un bloc redessiné seul retombe sur les mêmes parcelles.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { BLOCK_UNITS, FieldPoint, RoadSegments, findRoadCrossing, nearestRoadPoint } from './field-roads.js';

/** Écart maximal d'un coin du maillage : plus grand, des parcelles se retournent. */
const CORNER_JITTER = 5.5;
/** Un coin à moins de cette distance d'une route glisse dessus : la route devient une limite de champ. */
const ROAD_ATTRACTION = 6.5;
/** Part des couples de blocs réunis en une grande parcelle. */
const DOUBLE_PARCEL_SHARE = 0.42;
/** Part des parcelles simples fendues en deux bandes, et endroit de la fente (en part du bord). */
const STRIP_SHARE = 0.3;
const FIRST_STRIP_SHARE = 0.36;
const STRIP_SHARE_SPREAD = 0.28;
/** Surface minimale de chaque morceau d'une parcelle coupée par une route (un bloc = 256). */
const SMALLEST_PIECE_AREA = 18;
/** La coupe est droite : au-delà de cette distance entre son milieu et la route, elle ne la suit plus. */
const CUT_TOLERANCE = 2;

/** Un coin de parcelle. */
export interface ParcelCorner extends FieldPoint {
  /** Posé sur une route. */
  isOnRoad?: boolean;
  /** Coin isolé, au bord de la zone cultivée : dessiné arrondi. */
  isRounded?: boolean;
}

/** Une parcelle : ses coins, et de quoi tirer sa culture. */
export interface FieldParcel {
  corners: ParcelCorner[];
  column: number;
  row: number;
  /** Numéro du morceau, quand le bloc porte plusieurs parcelles. */
  piece: number;
}

/** Ce qu'il faut pour découper les champs d'une carte. */
export interface FieldMesh {
  isField: (column: number, row: number) => boolean;
  roads: RoadSegments;
  /** Coins déjà calculés : chacun sert à quatre parcelles. */
  corners: Map<string, ParcelCorner>;
}

/** Coin (column, row) du maillage, le même pour les parcelles qui le partagent. */
function meshCorner(mesh: FieldMesh, column: number, row: number): ParcelCorner {
  const key = `${column},${row}`,
    known = mesh.corners.get(key);
  if (known) return known;
  const { isField } = mesh,
    free = {
      x: column * BLOCK_UNITS + (randomAt(column, row, 61) - 0.5) * 2 * CORNER_JITTER,
      y: row * BLOCK_UNITS + (randomAt(column, row, 62) - 0.5) * 2 * CORNER_JITTER,
    },
    onRoad = nearestRoadPoint(mesh.roads, free, ROAD_ATTRACTION),
    fieldCount =
      +isField(column - 1, row - 1) + +isField(column, row - 1) + +isField(column - 1, row) + +isField(column, row),
    corner: ParcelCorner = onRoad ? { ...onRoad, isOnRoad: true } : { ...free, isRounded: fieldCount < 2 };
  mesh.corners.set(key, corner);
  return corner;
}

/** Ce bloc et celui de droite forment-ils une seule parcelle ? Jamais quand une route passe entre eux. */
function isDoubleParcel(mesh: FieldMesh, column: number, row: number): boolean {
  return (
    column % 2 === 0 &&
    randomAt(column, row, 90) < DOUBLE_PARCEL_SHARE &&
    mesh.isField(column, row) &&
    mesh.isField(column + 1, row) &&
    !meshCorner(mesh, column + 1, row).isOnRoad &&
    !meshCorner(mesh, column + 1, row + 1).isOnRoad
  );
}

/** Point à une part donnée d'un bord. */
const pointBetween = (from: FieldPoint, to: FieldPoint, share: number): ParcelCorner => ({
  x: from.x + (to.x - from.x) * share,
  y: from.y + (to.y - from.y) * share,
});

/** Surface d'une parcelle. */
function parcelArea(corners: FieldPoint[]): number {
  let doubleArea = 0;
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % corners.length];
    doubleArea += corner.x * next.y - next.x * corner.y;
  });
  return Math.abs(doubleArea) / 2;
}

/** Ajoute un coin partout où une route croise un bord de la parcelle. */
function addRoadCrossings(corners: ParcelCorner[], roads: RoadSegments): ParcelCorner[] {
  return corners.flatMap((corner, i) => {
    const next = corners[(i + 1) % corners.length],
      crossing = corner.isOnRoad && next.isOnRoad ? null : findRoadCrossing(roads, corner, next);
    return crossing ? [corner, { ...crossing, isOnRoad: true }] : [corner];
  });
}

/** Coupe une parcelle le long des routes qui la traversent ; rend les morceaux, ou la parcelle entière. */
function cutAlongRoads(parcel: ParcelCorner[], roads: RoadSegments): ParcelCorner[][] {
  const corners = addRoadCrossings(parcel, roads);
  let bestPieces: ParcelCorner[][] | null = null,
    bestArea = SMALLEST_PIECE_AREA;
  for (let from = 0; from < corners.length; from++)
    for (let to = from + 2; to < corners.length; to++) {
      if (!corners[from].isOnRoad || !corners[to].isOnRoad || (from === 0 && to === corners.length - 1)) continue;
      if (!nearestRoadPoint(roads, pointBetween(corners[from], corners[to], 0.5), CUT_TOLERANCE)) continue;
      const pieces = [corners.slice(from, to + 1), [...corners.slice(to), ...corners.slice(0, from + 1)]],
        smallestArea = Math.min(...pieces.map(parcelArea));
      if (smallestArea <= bestArea) continue;
      bestArea = smallestArea;
      bestPieces = pieces;
    }
  // une autre route peut encore traverser un morceau : c'est le cas à un carrefour
  return bestPieces ? bestPieces.flatMap((piece) => cutAlongRoads(piece, roads)) : [corners];
}

/** Fend une parcelle à quatre coins en deux bandes. */
function splitIntoStrips(corners: ParcelCorner[], column: number, row: number): ParcelCorner[][] {
  const first = randomAt(column, row, 92) < 0.5 ? 0 : 1,
    [a, b, c, d] = [0, 1, 2, 3].map((k) => corners[(first + k) % 4]),
    shareAt = (seed: number) => FIRST_STRIP_SHARE + randomAt(column, row, seed) * STRIP_SHARE_SPREAD,
    start = pointBetween(a, b, shareAt(93)),
    end = pointBetween(d, c, shareAt(94));
  return [
    [a, start, end, d],
    [start, b, c, end],
  ];
}

/** Les parcelles qui partent du bloc (column, row) : aucune si le bloc de gauche l'a déjà pris. */
export function listBlockParcels(mesh: FieldMesh, column: number, row: number): FieldParcel[] {
  if (!mesh.isField(column, row) || isDoubleParcel(mesh, column - 1, row)) return [];
  const columnAfter = column + (isDoubleParcel(mesh, column, row) ? 2 : 1),
    corners: ParcelCorner[] = [];
  for (let i = column; i <= columnAfter; i++) corners.push(meshCorner(mesh, i, row));
  for (let i = columnAfter; i >= column; i--) corners.push(meshCorner(mesh, i, row + 1));
  let pieces = cutAlongRoads(corners, mesh.roads);
  if (pieces.length === 1 && pieces[0].length === 4 && randomAt(column, row, 91) < STRIP_SHARE)
    pieces = splitIntoStrips(pieces[0], column, row);
  return pieces.map((pieceCorners, piece) => ({ corners: pieceCorners, column, row, piece }));
}
