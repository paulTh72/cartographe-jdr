/**
 * bridge-road
 * La route peinte sur le tablier d'un pont du monde, qui suit la courbe du tablier : bas-côté clair et pointillés, ou
 * ruban de terre et son contour (`isRibbon`).
 */
import { activeMapStyle, pathColor } from '../../core/render-style.js';
import { ACCENT_WIDENING, type RoadMarks } from '../road-marks.js';
import { BridgeLayer, type BridgeScene, type DeckProfile } from './bridge-scene.js';

/** Les traits de la route, à l'échelle du dessin, et le début d'un pointillé compté depuis le milieu du pont. */
export interface DeckRoad extends Required<RoadMarks> {
  dashStart: number;
  /** Ruban de terre continu : `verge` est son contour, dans des couleurs déjà prises au style de la carte. */
  isRibbon?: boolean;
}

/** Longueur d'un pas pour suivre la courbe du tablier. */
const ROAD_STEP = 1;
/** Le bas-côté laisse voir le bord du tablier : il ne prend pas plus que cette part de sa largeur. */
const WIDEST_VERGE_SHARE = 0.72;

/** Ajoute la route sur un morceau de tablier, de `start` à `end` ; rien si aucune route ne passe sur le pont. */
export function addDeckRoad(scene: BridgeScene, start: number, end: number, deck: DeckProfile, halfWidth: number) {
  const { road } = scene;
  if (!road) return;
  scene.add(BridgeLayer.Road, (start + end) / 2, 0, () => paintDeckRoad(scene, road, start, end, deck, halfWidth));
}

/** Peint tout de suite la route sur un morceau de tablier. */
export function paintDeckRoad(
  scene: BridgeScene,
  road: DeckRoad,
  start: number,
  end: number,
  deck: DeckProfile,
  halfWidth: number,
) {
  if (road.isRibbon) return paintDeckRibbon(scene, road, start, end, deck, halfWidth);
  const { accent } = activeMapStyle.current,
    { verge, dash, gap } = road,
    period = dash + gap,
    // un pont retourné est décrit dans l'autre sens que la route
    dashStart = scene.isReversed ? -road.dashStart - dash : road.dashStart,
    vergeWidth = Math.min(verge.width, halfWidth * 2 * WIDEST_VERGE_SHARE);
  strokeOnDeck(scene, start, end, deck, pathColor(verge.color), vergeWidth, 'butt');
  const width = accent ? road.width * ACCENT_WIDENING : road.width;
  for (let from = dashStart - Math.ceil((dashStart - start) / period) * period; from < end; from += period) {
    const [visibleStart, visibleEnd] = [Math.max(start, from), Math.min(end, from + dash)];
    if (visibleStart < visibleEnd)
      strokeOnDeck(scene, visibleStart, visibleEnd, deck, accent || pathColor(road.color), width, 'round');
  }
}

/** Le ruban de terre et son contour, resserrés si le tablier est étroit. */
function paintDeckRibbon(
  scene: BridgeScene,
  { verge: outline, color, width }: DeckRoad,
  start: number,
  end: number,
  deck: DeckProfile,
  halfWidth: number,
) {
  const outlineWidth = Math.min(outline.width, halfWidth * 2 * WIDEST_VERGE_SHARE);
  strokeOnDeck(scene, start, end, deck, outline.color, outlineWidth, 'butt');
  strokeOnDeck(scene, start, end, deck, color, (width * outlineWidth) / outline.width, 'butt');
}

/** Un trait au milieu du tablier, de `start` à `end`. */
function strokeOnDeck(
  scene: BridgeScene,
  start: number,
  end: number,
  deck: DeckProfile,
  color: string,
  width: number,
  lineCap: CanvasLineCap,
) {
  const { context } = scene.pen,
    stepCount = Math.max(1, Math.ceil((end - start) / ROAD_STEP));
  context.strokeStyle = color;
  context.lineWidth = width;
  context.lineCap = lineCap;
  context.lineJoin = 'round';
  context.beginPath();
  for (let step = 0; step <= stepCount; step++) {
    const u = start + ((end - start) * step) / stepCount;
    context.lineTo(...scene.at(u, 0, deck(u)));
  }
  context.stroke();
}
