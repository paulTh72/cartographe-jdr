/**
 * mountain-snow
 * Où la neige tient sur un massif : au-dessus d'une limite aux bords en doigts, et sur tout un versant quand
 * le modèle a un côté enneigé.
 */
import type { Point } from '../../sea-waves/wave-brush.js';
import type { MountainMass } from './mountain-model.js';
import type { MountainRelief } from './mountain-relief.js';

/** Écart entre deux doigts de neige, et leur longueur. */
const SNOW_FINGER_GAP = 8;
const SNOW_FINGER_LENGTH = 17;
/** Sur un pic enneigé, la neige descend jusqu'à cette part de la hauteur du massif. */
const SNOWY_LINE = 0.42;
/** Sur un côté enneigé, elle descend presque au pied. */
const SNOWY_SIDE_LINE = 0.13;

/** Une zone de neige : son bord inférieur, et le versant où elle s'arrête (tout le massif si `side` est nul). */
export interface SnowZone {
  line: number;
  edge: Point[];
  side: Point[] | null;
  /** Arête qui ferme le versant à droite. */
  ridge: Point[] | null;
}

/** Zones de neige d'un massif ; `snowy` : pic enneigé. */
export function buildSnowZones(
  mass: MountainMass,
  relief: MountainRelief,
  snowy: boolean,
  random: () => number,
): SnowZone[] {
  const zones: SnowZone[] = [],
    line = snowy ? -relief.peak[1] * SNOWY_LINE : mass.snowLine;
  if (line !== undefined) zones.push({ line, edge: buildSnowEdge(relief, line, random), side: null, ridge: null });
  if (mass.snowySide === undefined) return zones;
  const sideLine = -relief.peak[1] * SNOWY_SIDE_LINE,
    { ridge } = relief.ridges[mass.snowySide],
    crestPart = relief.crest.slice(0, relief.crest.indexOf(ridge[0]) + 1),
    side: Point[] = [...crestPart, ...ridge, [relief.crest[0][0], ridge[ridge.length - 1][1]]];
  zones.push({ line: sideLine, edge: buildSnowEdge(relief, sideLine, random), side, ridge });
  return zones;
}

/** Vrai si le point est sous la neige d'une des zones. */
export function isUnderSnow(zones: SnowZone[], [x, y]: Point): boolean {
  return zones.some(({ line, ridge }) => {
    if (-y <= line) return false;
    const border = ridge && (ridge.find((point) => point[1] >= y) || ridge[ridge.length - 1]);
    return !border || x < border[0];
  });
}

/** Bord inférieur de la neige, de gauche à droite : des doigts qui descendent dans les ravins. */
function buildSnowEdge(relief: MountainRelief, snowLine: number, random: () => number): Point[] {
  const left = relief.crest[0][0],
    right = relief.crest[relief.crest.length - 1][0],
    edge: Point[] = [];
  for (let x = left; x < right + SNOW_FINGER_GAP; x += SNOW_FINGER_GAP * (0.7 + random() * 0.6)) {
    // le carré du tirage donne beaucoup de petits doigts et quelques grands : pas une rangée de stalactites
    const slant = (x - relief.peak[0]) * 0.12,
      reach = SNOW_FINGER_LENGTH * (0.1 + random() ** 2 * 0.9);
    edge.push([x, -snowLine - random() * 5], [x + 2, -snowLine + reach * 0.45]);
    edge.push([x + 3.6 + slant, -snowLine + reach], [x + 5.6, -snowLine + reach * 0.3]);
  }
  return edge;
}

/** Tout ce qui est au-dessus du bord de la neige. */
export function snowRegion(relief: MountainRelief, edge: Point[]): Point[] {
  const top = relief.peak[1] - 5;
  return [[edge[0][0], top], ...edge, [edge[edge.length - 1][0], top]];
}
