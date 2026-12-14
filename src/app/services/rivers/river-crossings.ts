/**
 * river-crossings
 * Rivières automatiques, entre le tracé (étape 5) et le raccord des affluents (5 bis) :
 * deux rivières ne se croisent pas.
 *
 * Les méandres sont dessinés rivière par rivière : juste avant de rejoindre son fleuve, un affluent
 * peut le traverser, puis revenir s'y jeter en faisant un crochet. On arrête alors l'affluent là où
 * il touche le fleuve pour la première fois : il s'y jette, et le crochet disparaît.
 * Même chose quand il touche d'abord un autre affluent : il se jette dans celui-là.
 */
import { appState } from '../../core/state.js';
import { distToPolyline, round1, segmentIntersection } from '../../core/utils/math.util.js';
import type { MapPath } from '../../models/map.model.js';
import type { RiverGen } from './river-context.js';

/** En deçà (en pixels de dessin), un point touche un tracé : c'est la confluence normale, pas un croisement. */
const TOUCH_DISTANCE = 2;
/** Un affluent ainsi raccourci garde au moins cette longueur, en grandes cases de 16 ; sinon on le laisse tel quel. */
const MIN_KEPT_LENGTH_CELLS = 1;

type Point = number[];
/** Premier point où un tracé en touche un autre : le segment du tracé et le point de contact. */
type FirstContact = { segment: number; point: Point };

/** Arrête chaque affluent généré là où il touche une autre rivière pour la première fois. */
export function cutTributariesAtCrossings(c: RiverGen) {
  const minKeptLength = MIN_KEPT_LENGTH_CELLS * c.cellPx * c.scale;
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
          closestContact = { segment: k, point: [hit.x, hit.y] };
        }
      }
    if (closestContact) return closestContact;
  }
  return null;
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
