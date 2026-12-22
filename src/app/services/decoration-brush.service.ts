/**
 * decoration-brush.service
 * Outil « Décors » : pose un décor sous le doigt, ou en sème plusieurs au hasard dans le pinceau, puis redessine
 * la partie de la carte qu'ils couvrent. La gomme passe aussi par ici pour les retirer.
 */
import { TAU } from '../core/constants.js';
import { appState } from '../core/state.js';
import { round1 } from '../core/utils/math.util.js';
import { CORAL_DECORATION } from '../drawing/coral-cluster.js';
import { decorationReach } from '../drawing/deco.drawing.js';
import type { DecorationType, PlacedDecoration } from '../models/deco.model.js';
import { toolOptions } from '../models/editor.model.js';
import type { MapPoint } from '../models/pointer-gesture.model.js';
import { toast } from '../shared/toast.service.js';
import { wetAt } from './harbor.service.js';
import { requestMapRedraw } from './scene.service.js';
import { renderRegion } from './terrain-render.service.js';

/** Au-delà, la carte devient lente à redessiner. */
const MAX_DECORATIONS = 6000;
/** Rayon du pinceau, en unités de carte, pour une taille de pinceau de 1. */
const RADIUS_PER_BRUSH_SIZE = 8;
/** Part du rayon à parcourir avant de semer de nouveau. */
const BRUSH_STEP = 0.6;
/** Décors semés à chaque touche : part fixe, puis part ajoutée par taille de pinceau, fois la densité. */
const SOWN_BASE = 0.4;
const SOWN_PER_BRUSH_SIZE = 0.35;
/** Écart de taille au hasard entre deux décors : de 0,8 à 1,2 fois la taille choisie. */
const SMALLEST_SHARE = 0.8;
const SIZE_SPREAD = 0.4;
/** Un par un, le doigt qui glisse repose un décor quand il s'est éloigné de sa largeur, fois ce nombre. */
const SINGLE_STEP = 1.8;

/** Rayon du cercle montré sous le curseur : le pinceau, ou la place que prendra le décor. */
export function decorationBrushRadius(): number {
  return toolOptions.decorPlacing === 'brush'
    ? toolOptions.brushSize * RADIUS_PER_BRUSH_SIZE
    : decorationReach(toolOptions.decorType, toolOptions.decorScale).side;
}

/** Pose ou sème des décors au point touché ; `isFirst` au début du geste. */
export function decorationAt(point: MapPoint, isFirst: boolean) {
  const gesture = appState.pointerGesture,
    last = gesture?.lastD,
    isBrush = toolOptions.decorPlacing === 'brush',
    radius = decorationBrushRadius();
  if (!appState.currentMap.deco) appState.currentMap.deco = [];
  if (
    !isFirst &&
    last &&
    Math.hypot(point.x - last.x, point.y - last.y) < radius * (isBrush ? BRUSH_STEP : SINGLE_STEP)
  )
    return;
  if (gesture) gesture.lastD = point;
  if (appState.currentMap.deco.length > MAX_DECORATIONS) {
    toast("Beaucoup de décors déjà : effacez-en avant d'en ajouter");
    return;
  }
  const placed = isBrush ? sowAround(point, radius) : placeOne(point);
  if (!placed.length) return;
  appState.currentMap.deco.push(...placed);
  if (gesture) gesture.hit = true;
  redrawUnder(placed);
  requestMapRedraw();
}

/** Un seul décor, exactement sous le doigt. */
function placeOne(point: MapPoint): PlacedDecoration[] {
  if (canPlaceAt(point.x, point.y)) return [createDecoration(point.x, point.y)];
  if (toolOptions.decorType === CORAL_DECORATION) toast('Les coraux se posent dans l’eau');
  return [];
}

/** Des décors au hasard dans le disque du pinceau. */
function sowAround(point: MapPoint, radius: number): PlacedDecoration[] {
  const count = Math.max(
      1,
      Math.round(toolOptions.decorDensity * (SOWN_BASE + toolOptions.brushSize * SOWN_PER_BRUSH_SIZE)),
    ),
    placed: PlacedDecoration[] = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * TAU,
      distance = Math.sqrt(Math.random()) * radius,
      x = point.x + Math.cos(angle) * distance,
      y = point.y + Math.sin(angle) * distance;
    if (canPlaceAt(x, y)) placed.push(createDecoration(x, y));
  }
  return placed;
}

/** Dans la carte, et dans l'eau pour les coraux. */
function canPlaceAt(x: number, y: number): boolean {
  const { w, h } = appState.currentMap;
  if (x < 0 || y < 0 || x > w * appState.cellSize || y > h * appState.cellSize) return false;
  return toolOptions.decorType !== CORAL_DECORATION || wetAt(x, y);
}

function createDecoration(x: number, y: number): PlacedDecoration {
  const size = toolOptions.decorScale * (SMALLEST_SHARE + Math.random() * SIZE_SPREAD);
  return [
    toolOptions.decorType as DecorationType,
    round1(x),
    round1(y),
    round1(size),
    Math.round(Math.random() * 1000) / 1000,
  ];
}

/** Redessine les cases couvertes par ces décors, jusqu'à leur cime. */
function redrawUnder(decorations: PlacedDecoration[]) {
  const boxes = decorations.map(([type, x, y, size]) => {
      const { side, above, below } = decorationReach(type, size);
      return [x - side, y - above, x + side, y + below];
    }),
    toCell = (edge: number) => Math.floor(edge / appState.cellSize);
  renderRegion(
    toCell(Math.min(...boxes.map((box) => box[0]))) - 1,
    toCell(Math.min(...boxes.map((box) => box[1]))) - 1,
    toCell(Math.max(...boxes.map((box) => box[2]))) + 1,
    toCell(Math.max(...boxes.map((box) => box[3]))) + 1,
  );
}

/** Gomme les décors touchés au pied ou au milieu de leur dessin ; dit s'il y en avait. */
export function eraseDecorationsAt(point: MapPoint, radius: number): boolean {
  const isTouched = ([type, x, y, size]: PlacedDecoration) => {
    const middle = y - decorationReach(type, size).above / 2,
      nearestY = Math.min(y, Math.max(middle, point.y));
    return Math.hypot(x - point.x, nearestY - point.y) <= radius;
  };
  const erased = (appState.currentMap.deco || []).filter(isTouched);
  if (!erased.length) return false;
  appState.currentMap.deco = appState.currentMap.deco.filter((decoration) => !erased.includes(decoration));
  redrawUnder(erased);
  return true;
}
