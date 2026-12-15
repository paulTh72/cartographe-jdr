/**
 * place-label-layout
 * Mise en page des noms de lieux, à chaque dessin de la carte : un nom s'écrit sous son lieu, et s'il y touche
 * un autre nom, un texte libre ou un symbole, il se déplace vers la place libre la plus proche autour du lieu
 * (dessus, à droite, à gauche, en biais, puis un peu plus loin).
 *
 * Étapes : 1. ce qu'il faut éviter (symboles, textes libres) ; 2. les noms des lieux, les plus grands d'abord ;
 * 3. pour chacun, la première place libre parmi les places proposées, sinon la moins encombrée.
 * Rien n'est enregistré dans la carte : une carte d'avant s'ouvre telle quelle, ses noms se rangent au dessin.
 */
import { appState } from '../../core/state.js';
import type { MapItem } from '../../models/map.model.js';
import { assetDefinition, iconScale } from '../assets.js';
import { isNameShown } from '../name-groups.js';
import { measurePlaceLabel, placeLabelY, type PlaceLabelMetrics } from '../text.drawing.js';
import {
  allFreeTextBoxes,
  boxAround,
  iconBoxes,
  overlapArea,
  placeSymbolRadius,
  type LabelBox,
} from './label-boxes.js';

/** Centre d'un nom, en unités de dessin. */
export interface LabelPosition {
  x: number;
  y: number;
}

/** Écart laissé autour d'un nom pour qu'il ne colle pas à ce qui l'entoure, en part de sa taille. */
const LABEL_GAP_SHARE = 0.25;
/** Écart entre un nom écrit à côté du lieu et le symbole du lieu, en part de la taille du nom. */
const SIDE_GAP_SHARE = 0.3;
/** Nombre de couronnes de places essayées autour du lieu ; chacune s'éloigne d'une hauteur de nom. */
const CANDIDATE_RINGS = 3;

/** Un nom de lieu à placer. */
interface PendingLabel {
  place: MapItem;
  metrics: PlaceLabelMetrics;
}

/** Ce que la mise en page doit éviter, et les noms déjà placés. */
interface LabelLayout {
  obstacles: LabelBox[];
  mapWidth: number;
  mapHeight: number;
}

/** Place le nom de chaque lieu de la carte ; renvoie le centre de chaque nom écrit. */
export function layOutPlaceLabels(
  c: CanvasRenderingContext2D,
  kind: string,
  exported: boolean,
  textsShown: boolean,
): Map<MapItem, LabelPosition> {
  const layout: LabelLayout = {
    obstacles: [...iconBoxes(kind, exported), ...allFreeTextBoxes(c, textsShown)],
    mapWidth: appState.currentMap.w * appState.cellSize,
    mapHeight: appState.currentMap.h * appState.cellSize,
  };
  const positions = new Map<MapItem, LabelPosition>();
  for (const pending of listLabelsBySize(c, kind, exported)) {
    const position = chooseLabelPosition(layout, pending, labelCandidates(pending, kind, exported));
    positions.set(pending.place, position);
    layout.obstacles.push(boxAround(position.x, position.y, pending.metrics.width, pending.metrics.height));
  }
  return positions;
}

/** Les noms à écrire, les plus grands d'abord : une capitale garde sa place, un hameau s'écarte. */
function listLabelsBySize(c: CanvasRenderingContext2D, kind: string, exported: boolean): PendingLabel[] {
  const pending: PendingLabel[] = [];
  for (const place of appState.currentMap.objs) {
    if (place.t === 'text' || !place.label || !assetDefinition(place.t) || !isNameShown(place)) continue;
    const metrics = measurePlaceLabel(c, place, kind, exported);
    if (metrics) pending.push({ place, metrics });
  }
  // le tri garde l'ordre de la carte entre noms de même taille : la mise en page ne change pas d'un dessin à l'autre
  return pending.sort((first, second) => second.metrics.size - first.metrics.size);
}

/** Les places proposées pour un nom, de la plus naturelle (dessous) à la plus lointaine. */
function labelCandidates(pending: PendingLabel, kind: string, exported: boolean): LabelPosition[] {
  const { place, metrics } = pending,
    definition = assetDefinition(place.t),
    below = placeLabelY(place, definition.r, kind, iconScale(place, definition, exported), metrics.size) - place.y,
    side = placeSymbolRadius(place, kind, exported) + metrics.size * SIDE_GAP_SHARE + metrics.width / 2,
    halfWidth = metrics.width / 2;
  // dessous, dessus, à droite, à gauche, puis en biais
  const directions: [number, number, number, number][] = [
    [0, below, 0, 1],
    [0, -below, 0, -1],
    [side, 0, 1, 0],
    [-side, 0, -1, 0],
    [halfWidth, below, 0, 1],
    [-halfWidth, below, 0, 1],
    [halfWidth, -below, 0, -1],
    [-halfWidth, -below, 0, -1],
  ];
  const candidates: LabelPosition[] = [];
  for (let ring = 0; ring < CANDIDATE_RINGS; ring++)
    for (const [dx, dy, awayX, awayY] of directions)
      candidates.push({
        x: place.x + dx + awayX * ring * metrics.height,
        y: place.y + dy + awayY * ring * metrics.height,
      });
  return candidates;
}

/** La première place libre ; si aucune ne l'est, celle qui recouvre le moins de choses. */
function chooseLabelPosition(layout: LabelLayout, pending: PendingLabel, candidates: LabelPosition[]): LabelPosition {
  let best = candidates[0],
    bestCovered = Infinity;
  for (const candidate of candidates) {
    const covered = coveredArea(layout, pending, candidate);
    if (covered === 0) return candidate;
    if (covered < bestCovered) {
      best = candidate;
      bestCovered = covered;
    }
  }
  return best;
}

/** Surface que recouvrirait le nom à cette place : autres noms, symboles, textes, et ce qui sortirait de la carte. */
function coveredArea(layout: LabelLayout, pending: PendingLabel, candidate: LabelPosition): number {
  const { place, metrics } = pending,
    gap = metrics.size * LABEL_GAP_SHARE,
    box = boxAround(candidate.x, candidate.y, metrics.width + gap * 2, metrics.height + gap * 2),
    mapBox = boxAround(layout.mapWidth / 2, layout.mapHeight / 2, layout.mapWidth, layout.mapHeight);
  let covered = (box.right - box.left) * (box.bottom - box.top) - overlapArea(box, mapBox);
  for (const obstacle of layout.obstacles) if (obstacle.owner !== place) covered += overlapArea(box, obstacle);
  return covered;
}
