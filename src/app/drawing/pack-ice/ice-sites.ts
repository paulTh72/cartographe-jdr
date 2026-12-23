/**
 * ice-sites
 * Points semés sur la carte autour desquels se découpent les plaques (cellules de Voronoï) : chaque point de la mer
 * appartient à la plaque du point le plus proche. Les points ne dépendent que de leur place : agrandir une banquise
 * au pinceau ne déplace pas ses plaques.
 */
import { randomAt } from '../../core/utils/math.util.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { UnitBox } from '../marshes/marsh-ground.js';

/** Le centre d'une plaque. */
export interface IceSite {
  x: number;
  y: number;
  /** Tirage fixe de 0 à 1 : sert à retirer des plaques, ou à choisir leur taille. */
  chance: number;
  /** Les plaques d'un même groupe sont soudées. */
  group: string;
}

/** La plaque trouvée en un point : son centre, et la distance à la plaque voisine d'un autre groupe. */
export interface IceCell {
  site: IceSite;
  edgeDistance: number;
}

/** On voit la glace de biais : les plaques sont plus larges que hautes, de cette part. */
export const FLATTENING = 1.25;
/** Part de son carreau dans laquelle un point est tiré : à 0 les plaques seraient des carrés alignés. */
const JITTER = 0.85;
/** Côté d'un carré de recherche, en part de l'écart entre les points, et carrés regardés de chaque côté. */
const BUCKET_SHARE = 1.2;
const BUCKET_REACH = 2;

/** Les points d'une grille d'écart `spacing` dans `box` ; la part `missingShare` manque, ce qui varie les tailles. */
export function scatterSites(box: UnitBox, spacing: number, seed: number, missingShare = 0): IceSite[] {
  const sites: IceSite[] = [],
    rowSpacing = spacing / FLATTENING;
  for (let row = Math.floor(box.top / rowSpacing) - 2; row <= Math.ceil(box.bottom / rowSpacing) + 2; row++)
    for (let column = Math.floor(box.left / spacing) - 2; column <= Math.ceil(box.right / spacing) + 2; column++) {
      if (randomAt(column, row, seed) < missingShare) continue;
      sites.push({
        x: (column + 0.5 + (randomAt(column, row, seed + 1) - 0.5) * JITTER) * spacing,
        y: (row + 0.5 + (randomAt(column, row, seed + 2) - 0.5) * JITTER) * rowSpacing,
        chance: randomAt(column, row, seed + 3),
        group: [seed, column, row].join(),
      });
    }
  return sites;
}

/** Prépare la recherche de la plaque de n'importe quel point ; `spacing` est le plus grand écart entre les points. */
export function indexSites(sites: IceSite[], spacing: number) {
  const bucketSize = spacing * BUCKET_SHARE,
    buckets = new Map<string, IceSite[]>(),
    nearby = new Map<string, IceSite[]>();
  for (const site of sites) {
    const key = [Math.floor(site.x / bucketSize), Math.floor(site.y / bucketSize)].join();
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(site);
  }
  return function sitesNear(x: number, y: number): IceSite[] {
    const column = Math.floor(x / bucketSize),
      row = Math.floor(y / bucketSize),
      key = column + ',' + row;
    let found = nearby.get(key);
    if (!found) {
      found = [];
      for (let dy = -BUCKET_REACH; dy <= BUCKET_REACH; dy++)
        for (let dx = -BUCKET_REACH; dx <= BUCKET_REACH; dx++)
          found.push(...(buckets.get([column + dx, row + dy].join()) ?? []));
      nearby.set(key, found);
    }
    return found;
  };
}

const squaredDistance = (site: IceSite, x: number, y: number) => (site.x - x) ** 2 + ((site.y - y) * FLATTENING) ** 2;

/** La plaque du point (x, y) parmi `sites`, ou rien s'il n'y en a aucune autour. */
export function cellAt(sites: IceSite[], x: number, y: number): IceCell | null {
  let site: IceSite | null = null,
    nearest = Infinity;
  for (const candidate of sites) {
    const distance = squaredDistance(candidate, x, y);
    if (distance < nearest) {
      nearest = distance;
      site = candidate;
    }
  }
  if (!site) return null;
  let edgeDistance = Infinity;
  for (const other of sites) {
    if (other.group === site.group) continue;
    const between = Math.sqrt(squaredDistance(other, site.x, site.y));
    edgeDistance = Math.min(edgeDistance, (squaredDistance(other, x, y) - nearest) / (2 * between));
  }
  return { site, edgeDistance };
}

/** Un coin de cellule, et le voisin (son rang dans la liste) dont il ouvre le côté ; -1 au bord du monde. */
interface CellCorner {
  x: number;
  y: number;
  neighbor: number;
}

/** Les côtés communs à deux plaques, chacun une seule fois. */
export function sharedEdges(sites: IceSite[], spacing: number): [Point, Point][] {
  const edges: [Point, Point][] = [],
    ranks = new Map(sites.map((site, rank) => [site, rank])),
    sitesNear = indexSites(sites, spacing);
  sites.forEach((site, rank) => {
    const corners = cellCorners(site, sitesNear(site.x, site.y), ranks, spacing * 3);
    corners.forEach((corner, i) => {
      const next = corners[(i + 1) % corners.length];
      if (corner.neighbor <= rank) return;
      edges.push([
        [site.x + corner.x, site.y + corner.y / FLATTENING],
        [site.x + next.x, site.y + next.y / FLATTENING],
      ]);
    });
  });
  return edges;
}

/** Les coins de la cellule de `site` : un grand carré, recoupé à mi-chemin de chaque voisin. */
function cellCorners(site: IceSite, others: IceSite[], ranks: Map<IceSite, number>, reach: number): CellCorner[] {
  let corners: CellCorner[] = [
    { x: -reach, y: -reach, neighbor: -1 },
    { x: reach, y: -reach, neighbor: -1 },
    { x: reach, y: reach, neighbor: -1 },
    { x: -reach, y: reach, neighbor: -1 },
  ];
  for (const other of others) {
    if (other === site) continue;
    const dx = other.x - site.x,
      dy = (other.y - site.y) * FLATTENING,
      // négatif du côté de `site`, positif du côté du voisin
      beyond = ({ x, y }: CellCorner) => x * dx + y * dy - (dx * dx + dy * dy) / 2,
      kept: CellCorner[] = [];
    corners.forEach((corner, i) => {
      const next = corners[(i + 1) % corners.length],
        here = beyond(corner),
        there = beyond(next);
      if (here <= 0) kept.push(corner);
      if (here <= 0 === there <= 0) return;
      const share = here / (here - there);
      kept.push({
        x: corner.x + (next.x - corner.x) * share,
        y: corner.y + (next.y - corner.y) * share,
        neighbor: here <= 0 ? ranks.get(other) : corner.neighbor,
      });
    });
    corners = kept;
  }
  return corners;
}
