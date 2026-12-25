/**
 * relief-geometry
 * Ce que le relief d'un plan de ville dit en un point : sa hauteur, la distance à la falaise ou au ravin,
 * et si on y est sur la paroi d'une falaise ou dans un ravin. Sert au générateur comme au dessin.
 * Aucun tirage au hasard : le relief se calcule toujours pareil à partir de ce qui est enregistré.
 */
import { CLIFF, HILL, RAVINE, SLOPE, type CityRelief } from '../../models/city-relief.model.js';

/** Hauteur du sommet d'une colline, et de la pente d'un bout à l'autre (unités arbitraires). */
const HILL_HEIGHT = 150;
const SLOPE_HEIGHT = 130;
/** Falaise : dénivelé de la paroi, raideur (plus petit, plus raide), et pente douce de part et d'autre. */
const CLIFF_DROP = 45;
const CLIFF_STEEPNESS = 2;
const CLIFF_GENTLE_SLOPE = 15;
const CLIFF_GENTLE_REACH = 300;
/** Ravin : creux large autour du ravin (le ravin lui-même est dessiné). */
const RAVINE_VALLEY_DEPTH = 22;
const RAVINE_VALLEY_REACH = 150;
/** Pente : ondulations le long de la pente, plus marquées vers le haut. */
const SLOPE_RIPPLE = 22;
const SLOPE_RIPPLE_LENGTH = 70;
/** Ravin : le terrain monte doucement d'ouest en est, pour que le ravin ne soit pas au fond d'une cuvette. */
const RAVINE_TILT = 0.02;
/** Petites ondulations du terrain, pour qu'il ne paraisse pas tiré à la règle. */
const UNDULATION = 0.3;

/** Le point le plus proche sur une ligne : distance, sens (+1 / -1 selon le côté), tangente du segment. */
export interface NearestOnLine {
  distance: number;
  side: number;
  tangentX: number;
  tangentY: number;
  x: number;
  y: number;
}

/** Marge sur une distance au carré, pour qu'un arrondi n'écarte jamais un segment à égalité avec le meilleur. */
const ROUNDING_MARGIN = 1 + 1e-9;

/** Le point de la ligne le plus proche de (x, y), et de quel côté de la ligne est (x, y). */
export function nearestOnLine(line: number[][], x: number, y: number): NearestOnLine {
  let best: NearestOnLine = { distance: Infinity, side: 1, tangentX: 1, tangentY: 0, x: line[0][0], y: line[0][1] },
    skipBeyond = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const startX = line[i][0],
      startY = line[i][1],
      dx = line[i + 1][0] - startX,
      dy = line[i + 1][1] - startY,
      lengthSquared = dx * dx + dy * dy || 1,
      t = Math.max(0, Math.min(1, ((x - startX) * dx + (y - startY) * dy) / lengthSquared)),
      nearX = startX + dx * t,
      nearY = startY + dy * t,
      gapX = x - nearX,
      gapY = y - nearY;
    // la plupart des segments sont trop loin : on les écarte sans Math.hypot, bien plus lent
    if (gapX * gapX + gapY * gapY > skipBeyond) continue;
    const distance = Math.hypot(gapX, gapY);
    if (distance >= best.distance) continue;
    const length = Math.sqrt(lengthSquared);
    // côté : signe de la projection sur la normale (-dy, dx)
    const side = Math.sign(-(x - startX) * dy + (y - startY) * dx) || 1;
    best = { distance, side, tangentX: dx / length, tangentY: dy / length, x: nearX, y: nearY };
    skipBeyond = distance * distance * ROUNDING_MARGIN;
  }
  return best;
}

/** Segments de ligne écartés ensemble quand leur rectangle est trop loin du point. */
const SEGMENTS_PER_GROUP = 6;

/** Quelques segments qui se suivent, et le rectangle qui les entoure. */
interface SegmentGroup {
  line: number[][];
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Découpe une ligne en groupes de segments ; deux groupes voisins ont un point commun. */
function groupSegments(line: number[][]): SegmentGroup[] {
  const groups: SegmentGroup[] = [];
  for (let first = 0; first < line.length - 1; first += SEGMENTS_PER_GROUP) {
    const points = line.slice(first, first + SEGMENTS_PER_GROUP + 1),
      xs = points.map(([x]) => x),
      ys = points.map(([, y]) => y);
    groups.push({
      line: points,
      left: Math.min(...xs),
      top: Math.min(...ys),
      right: Math.max(...xs),
      bottom: Math.max(...ys),
    });
  }
  return groups;
}

/** Distance au carré d'un point au rectangle d'un groupe : aucun de ses segments n'est plus près. */
function squaredDistanceToGroup({ left, top, right, bottom }: SegmentGroup, x: number, y: number): number {
  const dx = Math.max(left - x, 0, x - right),
    dy = Math.max(top - y, 0, y - bottom);
  return dx * dx + dy * dy;
}

/** Comme `nearestOnLine`, préparé pour des milliers de points sur une même ligne : `(x, y) =>` le point le plus proche. */
export function prepareNearestOnLine(line: number[][]): (x: number, y: number) => NearestOnLine {
  const groups = groupSegments(line);
  if (groups.length < 2) return (x, y) => nearestOnLine(line, x, y);
  // d'un point au suivant, le groupe le plus proche est presque toujours le même : on commence par lui
  let likely = 0;
  return (x, y) => {
    let best = nearestOnLine(groups[likely].line, x, y),
      bestGroup = likely;
    for (let i = 0; i < groups.length; i++) {
      if (i === likely || squaredDistanceToGroup(groups[i], x, y) > best.distance * best.distance * ROUNDING_MARGIN)
        continue;
      const nearest = nearestOnLine(groups[i].line, x, y);
      // à égalité, le premier de la ligne gagne, comme dans `nearestOnLine`
      if (nearest.distance > best.distance || (nearest.distance === best.distance && i > bestGroup)) continue;
      best = nearest;
      bestGroup = i;
    }
    likely = bestGroup;
    return best;
  };
}

/** Falaise : de quel côté de la crête (au sens de `nearestOnLine`) est le bas. */
export function cliffLowSide(relief: CityRelief): number {
  if (!relief.low) return 1;
  return nearestOnLine(relief.line, relief.low[0], relief.low[1]).side;
}

/** Falaise : distance à la crête, positive du côté bas, négative du côté haut. */
export function distanceBelowCrest(
  relief: CityRelief,
  x: number,
  y: number,
  lowSide = cliffLowSide(relief),
  nearest = nearestOnLine(relief.line, x, y),
): number {
  return nearest.distance * nearest.side * lowSide;
}

/** Le point (avec une marge) est-il sur la paroi d'une falaise ou dans un ravin, là où l'on ne bâtit pas ? */
export function isOnReliefObstacle(
  relief: CityRelief | null | undefined,
  x: number,
  y: number,
  margin: number,
): boolean {
  // le ravin n'a pas encore de ligne tant que le rempart n'est pas posé
  if (!relief || relief.line.length < 2) return false;
  if (relief.kind === CLIFF) {
    const below = distanceBelowCrest(relief, x, y);
    return below > -margin && below < relief.size + margin;
  }
  if (relief.kind === RAVINE) return nearestOnLine(relief.line, x, y).distance < relief.size / 2 + margin;
  return false;
}

/** Petites ondulations du terrain. */
function undulation(x: number, y: number): number {
  return (
    UNDULATION *
    (4 * Math.sin(x / 61 + 1.3) * Math.cos(y / 53 + 0.4) +
      2.5 * Math.sin((x + y) / 37) +
      1.5 * Math.cos((x - 2 * y) / 29))
  );
}

/** Prépare la hauteur du terrain en tout point : `(x, y) =>` hauteur. */
export function prepareReliefHeight(relief: CityRelief): (x: number, y: number) => number {
  const nearestAt = prepareNearestOnLine(relief.line),
    lowSide = relief.kind === CLIFF ? cliffLowSide(relief) : 1;
  return (x, y) => reliefHeightAt(relief, x, y, nearestAt, lowSide);
}

/** Hauteur du terrain en (x, y), avec ce que `prepareReliefHeight` a préparé. */
function reliefHeightAt(
  relief: CityRelief,
  x: number,
  y: number,
  nearestAt: (x: number, y: number) => NearestOnLine,
  lowSide: number,
): number {
  const [first, second] = relief.line;
  if (relief.kind === HILL) {
    const distanceSquared = (x - first[0]) ** 2 + (y - first[1]) ** 2;
    return HILL_HEIGHT * Math.exp(-distanceSquared / (2 * relief.size ** 2)) + undulation(x, y);
  }
  if (relief.kind === SLOPE) {
    const dx = second[0] - first[0],
      dy = second[1] - first[1],
      t = ((x - first[0]) * dx + (y - first[1]) * dy) / (dx * dx + dy * dy || 1);
    return (
      SLOPE_HEIGHT * t + SLOPE_RIPPLE * Math.sin(y / SLOPE_RIPPLE_LENGTH + 0.5) * Math.max(0, t) + undulation(x, y)
    );
  }
  if (relief.kind === CLIFF) {
    const below = distanceBelowCrest(relief, x, y, lowSide, nearestAt(x, y));
    return (
      CLIFF_DROP / (1 + Math.exp(below / CLIFF_STEEPNESS)) -
      CLIFF_GENTLE_SLOPE * Math.tanh(below / CLIFF_GENTLE_REACH) +
      undulation(x, y)
    );
  }
  const distance = nearestAt(x, y).distance;
  return (
    -RAVINE_VALLEY_DEPTH * Math.exp(-(distance ** 2) / (2 * RAVINE_VALLEY_REACH ** 2)) +
    RAVINE_TILT * x +
    undulation(x, y)
  );
}
