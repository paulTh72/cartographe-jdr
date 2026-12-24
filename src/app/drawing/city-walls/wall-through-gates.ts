/**
 * wall-through-gates
 * Fait passer le dessin d'une muraille par les deux tours de ses portes. Une porte est tournée selon sa rue, pas
 * selon le mur : sans cela, le mur arrive à côté des tours. Le tracé enregistré ne change pas : les cartes
 * d'avant prennent aussi ce raccord.
 * Étapes : trouver les portes posées sur le mur, puis remplacer le bout de mur autour de chacune par un passage
 * droit d'une tour à l'autre.
 */
import { appState } from '../../core/state.js';
import type { MapItem, MapPath } from '../../models/map.model.js';

/** Types des portes (valeurs enregistrées dans les cartes). */
const GATE_TYPES = ['porte', 'porte_palissade'];
/** Une porte plus loin que cela du mur n'est pas une de ses portes. */
const GATE_REACH = 20;
/** Demi-longueur du passage droit : les tours de toutes les portes sont dessus. */
const PASSAGE_HALF_LENGTH = 17;
/** Le mur quitte son tracé à cette distance de la porte. Plus court, il ferait un coude serré contre la tour. */
const DETOUR_HALF_LENGTH = 40;

/** Le point d'un tracé le plus proche d'un endroit : sa distance, et sa place le long du tracé. */
interface NearestPlace {
  distance: number;
  along: number;
}

/** Les portes posées sur le plan affiché (aucune pour un échantillon de légende sans carte). */
export function gatesOnMap(): MapItem[] {
  return appState.currentMap?.objs.filter((item) => GATE_TYPES.includes(item.t)) ?? [];
}

/** Les points de la muraille à dessiner : son tracé, raccordé aux tours des portes posées dessus. */
export function wallPointsThroughGates(wall: MapPath): number[][] {
  return gatesOnMap().reduce((points, gate) => passThroughGate(points, gate), wall.pts);
}

/** Le tracé, avec un passage droit d'une tour à l'autre de cette porte si elle est posée dessus. */
function passThroughGate(points: number[][], gate: MapItem): number[][] {
  if (nearestPlace(points, gate).distance > GATE_REACH) return points;
  const scale = gate.s || 1,
    detour = DETOUR_HALF_LENGTH * scale,
    course = startAwayFrom(points, gate, detour),
    { along } = nearestPlace(course, gate),
    length = lengthOf(course),
    // au bout d'un mur, la tour qui le ferme reste à sa place
    before = along > detour ? pointsBetween(course, 0, along - detour) : [course[0]],
    after = along + detour < length ? pointsBetween(course, along + detour, length) : [course[course.length - 1]];
  return [...before, ...passageOf(gate, scale, before[before.length - 1], after[0]), ...after];
}

/** Les deux bouts du passage, dans le sens du tracé qui va de `from` à `to`. */
function passageOf(gate: MapItem, scale: number, from: number[], to: number[]): number[][] {
  const reachX = Math.cos(gate.r || 0) * PASSAGE_HALF_LENGTH * scale,
    reachY = Math.sin(gate.r || 0) * PASSAGE_HALF_LENGTH * scale,
    direction = reachX * (to[0] - from[0]) + reachY * (to[1] - from[1]) < 0 ? -1 : 1;
  return [-direction, direction].map((side) => [gate.x + side * reachX, gate.y + side * reachY]);
}

/** Une enceinte fermée qui commence près de la porte repart d'un autre de ses points, pour ne pas s'y couper. */
function startAwayFrom(points: number[][], gate: MapItem, reach: number): number[][] {
  const first = points[0],
    last = points[points.length - 1],
    isLoop = points.length > 3 && first[0] === last[0] && first[1] === last[1],
    distanceToGate = ([x, y]: number[]) => Math.hypot(x - gate.x, y - gate.y);
  if (!isLoop || distanceToGate(first) > 2 * reach) return points;
  const loop = points.slice(0, -1),
    start = loop.reduce((best, point, i) => (distanceToGate(point) > distanceToGate(loop[best]) ? i : best), 0);
  return [...loop.slice(start), ...loop.slice(0, start), loop[start]];
}

/** L'endroit du tracé le plus proche de la porte. */
function nearestPlace(points: number[][], gate: MapItem): NearestPlace {
  let nearest: NearestPlace = { distance: Infinity, along: 0 },
    walked = 0;
  for (let i = 1; i < points.length; i++) {
    const [startX, startY] = points[i - 1],
      dx = points[i][0] - startX,
      dy = points[i][1] - startY,
      length = Math.hypot(dx, dy);
    if (!length) continue;
    const share = Math.max(0, Math.min(1, ((gate.x - startX) * dx + (gate.y - startY) * dy) / length ** 2)),
      distance = Math.hypot(startX + dx * share - gate.x, startY + dy * share - gate.y);
    if (distance < nearest.distance) nearest = { distance, along: walked + share * length };
    walked += length;
  }
  return nearest;
}

/** Longueur du tracé. */
function lengthOf(points: number[][]): number {
  return points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0);
}

/** Le bout de tracé entre deux distances, ses deux extrémités comprises. */
function pointsBetween(points: number[][], from: number, to: number): number[][] {
  const kept: number[][] = [];
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const [startX, startY] = points[i - 1],
      [endX, endY] = points[i],
      length = Math.hypot(endX - startX, endY - startY),
      pointAt = (distance: number) => {
        const share = (distance - walked) / length;
        return [startX + (endX - startX) * share, startY + (endY - startY) * share];
      };
    if (length && walked + length >= from && walked <= to) {
      if (!kept.length) kept.push(pointAt(Math.max(from, walked)));
      kept.push(pointAt(Math.min(to, walked + length)));
    }
    walked += length;
  }
  return kept;
}
