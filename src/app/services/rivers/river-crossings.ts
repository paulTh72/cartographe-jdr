/**
 * river-crossings
 * Rivières automatiques, entre le tracé (étape 5) et le raccord des affluents (5 bis) :
 * deux rivières ne se croisent pas.
 *
 * Les méandres sont dessinés rivière par rivière : juste avant de rejoindre son fleuve, un affluent
 * peut le traverser, puis revenir s'y jeter en faisant un crochet. On arrête alors l'affluent là où
 * il touche le fleuve pour la première fois : il s'y jette, et le crochet disparaît.
 * Même chose quand il touche d'abord un autre affluent : il se jette dans celui-là.
 *
 * Sauf quand la partie au-delà du contact longe le fleuve et le rejoint plus en aval en laissant
 * une terre assez large entre les deux : on lit alors une île, comme dans la nature, et on la garde.
 */
import { appState } from '../../core/state.js';
import { distToPolyline, round1, segmentIntersection } from '../../core/utils/math.util.js';
import type { MapPath } from '../../models/map.model.js';
import type { RiverGen } from './river-context.js';

/** En deçà (en pixels de dessin), un point touche un tracé : c'est la confluence normale, pas un croisement. */
const TOUCH_DISTANCE = 2;
/** Un affluent ainsi raccourci garde au moins cette longueur, en grandes cases de 16 ; sinon on le laisse tel quel. */
const MIN_KEPT_LENGTH_CELLS = 1;

/** Une île gardée s'étend au moins sur cette longueur le long du fleuve, en grandes cases de 16. */
const MIN_ISLAND_LENGTH_CELLS = 2.5;
/** Et la terre entre l'affluent et la rive du fleuve y est au moins aussi large, en grandes cases de 16. */
const MIN_ISLAND_WIDTH_CELLS = 0.4;

type Point = number[];
/** Premier point où un tracé en touche un autre : le segment du tracé, le point de contact et le tracé touché. */
type FirstContact = { segment: number; point: Point; touched: MapPath };
/** Point le plus proche d'un tracé : distance, longueur parcourue depuis le début du tracé, segment. */
type PositionOnPolyline = { distance: number; along: number; segment: number };

/** Arrête chaque affluent généré là où il touche une autre rivière pour la première fois. */
export function cutTributariesAtCrossings(c: RiverGen) {
  const bigCell = c.cellPx * c.scale,
    minKeptLength = MIN_KEPT_LENGTH_CELLS * bigCell;
  const generatedRivers = appState.currentMap.paths.filter((p) => p.auto === 'river');
  for (const river of generatedRivers) {
    // une rivière qui se jette dans la mer ou un lac n'a pas de fleuve à rejoindre
    if (river.into) continue;
    const others = generatedRivers.filter((other) => other !== river);
    const contact = findFirstContact(river.pts, others);
    if (!contact) continue;
    const kept = [...river.pts.slice(0, contact.segment), contact.point];
    if (polylineLength(kept) < minKeptLength) continue;
    // une autre rivière se jette dans la partie retirée : on ne la laisse pas finir dans le vide
    const removed = river.pts.slice(contact.segment - 1);
    if (others.some((other) => endsOnPolyline(other, removed))) continue;
    if (formsIsland(removed, contact, bigCell)) continue;
    cutRiverAt(river, contact);
  }
}

/** Vrai si le tracé croise une des rivières déjà posées, fleuve d'où il part compris (pour les bras d'un delta). */
export function crossesGeneratedRivers(points: Point[]): boolean {
  const others = appState.currentMap.paths.filter((p) => p.auto === 'river');
  return !!findFirstContact(points, others);
}

/**
 * Premier contact, en partant de la source, avec un des autres tracés, sauf aux deux bouts du tracé :
 * sa confluence, et le départ d'un bras de delta.
 */
function findFirstContact(points: Point[], others: MapPath[]): FirstContact | null {
  const start = points[0],
    end = points[points.length - 1],
    isAtEnd = (x: number, y: number) =>
      Math.hypot(x - start[0], y - start[1]) < TOUCH_DISTANCE || Math.hypot(x - end[0], y - end[1]) < TOUCH_DISTANCE;
  for (let k = 1; k < points.length; k++) {
    let closestContact: FirstContact | null = null,
      closestDistance = Infinity;
    for (const other of others)
      for (let j = 1; j < other.pts.length; j++) {
        const hit = segmentIntersection(points[k - 1], points[k], other.pts[j - 1], other.pts[j]);
        if (!hit || isAtEnd(hit.x, hit.y)) continue;
        // plusieurs contacts sur le même segment : on garde le plus proche de la source
        const distance = Math.hypot(hit.x - points[k - 1][0], hit.y - points[k - 1][1]);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestContact = { segment: k, point: [hit.x, hit.y], touched: other };
        }
      }
    if (closestContact) return closestContact;
  }
  return null;
}

/**
 * Vrai si la partie de l'affluent au-delà du contact rejoint le tracé touché plus en aval,
 * assez loin et en s'en écartant assez pour dessiner une île entre les deux.
 */
function formsIsland(removed: Point[], contact: FirstContact, bigCell: number): boolean {
  const receiver = contact.touched.pts,
    end = removed[removed.length - 1],
    start = positionOnPolyline(contact.point, receiver),
    finish = positionOnPolyline(end, receiver);
  if (finish.distance >= TOUCH_DISTANCE) return false;
  if (finish.along - start.along < MIN_ISLAND_LENGTH_CELLS * bigCell) return false;
  let widest = 0;
  for (const point of removed) {
    const position = positionOnPolyline(point, receiver),
      halfWidth = (contact.touched.wd?.[position.segment] ?? 0) / 2;
    widest = Math.max(widest, position.distance - halfWidth);
  }
  return widest >= MIN_ISLAND_WIDTH_CELLS * bigCell;
}

/** Le point du tracé le plus proche du point donné. */
function positionOnPolyline(point: Point, points: Point[]): PositionOnPolyline {
  let closest: PositionOnPolyline = { distance: Infinity, along: 0, segment: 0 },
    travelled = 0;
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1],
      dx = points[k][0] - a[0],
      dy = points[k][1] - a[1],
      segmentLength = Math.hypot(dx, dy) || 1,
      t = Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / segmentLength ** 2)),
      distance = Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dy * t);
    if (distance < closest.distance) closest = { distance, along: travelled + t * segmentLength, segment: k };
    travelled += segmentLength;
  }
  return closest;
}

/** Raccourcit la rivière jusqu'au point de contact, avec ses largeurs. */
function cutRiverAt(river: MapPath, contact: FirstContact) {
  river.pts = [...river.pts.slice(0, contact.segment), [round1(contact.point[0]), round1(contact.point[1])]];
  if (Array.isArray(river.wd)) river.wd = river.wd.slice(0, contact.segment + 1);
}

/** Vrai si le bout de la rivière est posé sur ce tracé. */
function endsOnPolyline(river: MapPath, points: Point[]): boolean {
  const end = river.pts[river.pts.length - 1];
  return distToPolyline(end[0], end[1], points) < TOUCH_DISTANCE;
}

function polylineLength(points: Point[]): number {
  let length = 0;
  for (let k = 1; k < points.length; k++)
    length += Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]);
  return length;
}
