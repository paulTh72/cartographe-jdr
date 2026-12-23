/**
 * players-view
 * Ce que voient les joueurs dans leur fenêtre : la carte comme en présentation, avec sa propre vue (zoom, place).
 * La carte est d'abord dessinée dans une image de la page du MJ, où les polices des noms sont chargées, puis posée
 * dans la fenêtre des joueurs.
 */
import { appState, type Viewport } from '../../core/state.js';
import { mapCanvasFilter } from '../map-canvas-filter.js';
import { drawVisibleScene } from '../scene/map-scene.js';
import { clampZoom } from '../view.service.js';
import { ViewImage } from '../view-image.js';

/** Marge dessinée de chaque côté de la vue, en part de sa taille : on y glisse la carte sans la redessiner. */
const VIEW_MARGIN_SHARE = 0.25;
/** Bord laissé autour de la carte entière, en pixels. */
const WHOLE_MAP_MARGIN_PIXELS = 12;

/** La vue des joueurs sur une carte. */
export interface PlayersView {
  canvas: HTMLCanvasElement;
  viewport: Viewport;
  /** Pixels de l'écran des joueurs par pixel de page. */
  pixelRatio: number;
  /** La carte entière reste cadrée quand la fenêtre change de taille, tant qu'on n'a pas zoomé ou glissé. */
  isWholeMapShown: boolean;
  image: ViewImage;
}

/** Une vue neuve, qui se dessine dans `canvas`. */
export const createPlayersView = (canvas: HTMLCanvasElement): PlayersView => ({
  canvas,
  viewport: { x: 0, y: 0, s: 1 },
  pixelRatio: 1,
  isWholeMapShown: true,
  image: new ViewImage(),
});

/**
 * Exécute `draw` en se mettant à la place des joueurs : leur vue, le mode présentation, ni sélection ni geste en
 * cours. L'état du MJ est remis ensuite.
 */
function asPlayers(view: PlayersView, draw: () => void) {
  const { canvas, viewport, pixelRatio, presentationMode, selectedItem, pointerGesture } = appState;
  Object.assign(appState, {
    canvas: view.canvas,
    viewport: view.viewport,
    pixelRatio: view.pixelRatio,
    presentationMode: true,
    selectedItem: null,
    pointerGesture: null,
    drawsForPlayers: true,
  });
  try {
    draw();
  } finally {
    Object.assign(appState, { canvas, viewport, pixelRatio, presentationMode, selectedItem, pointerGesture });
    appState.drawsForPlayers = false;
  }
}

/** Dessine la vue. Si `canRepaint` est faux, repose l'image gardée sans la refaire : c'est celle d'une autre carte. */
export function drawPlayersView(view: PlayersView, canRepaint: boolean) {
  const { canvas, viewport, pixelRatio, image } = view,
    context = canvas.getContext('2d')!,
    scale = viewport.s * pixelRatio;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.setTransform(scale, 0, 0, scale, viewport.x * pixelRatio, viewport.y * pixelRatio);
  if (canRepaint && (image.stretchOn(context) !== 1 || !image.covers(context))) {
    asPlayers(view, () => image.paint(context, VIEW_MARGIN_SHARE, drawVisibleScene));
    canvas.style.filter = mapCanvasFilter();
  }
  if (image.stretchOn(context)) image.show(context);
}

/** Donne au canevas la taille de la fenêtre et la finesse de son écran. */
export function resizePlayersCanvas(view: PlayersView, popup: Window) {
  view.pixelRatio = popup.devicePixelRatio || 1;
  view.canvas.width = Math.round(popup.innerWidth * view.pixelRatio);
  view.canvas.height = Math.round(popup.innerHeight * view.pixelRatio);
}

/** Cadre un rectangle de la carte ouverte au milieu de la vue. */
function frameArea(view: PlayersView, centerX: number, centerY: number, width: number, height: number) {
  const { clientWidth, clientHeight } = view.canvas,
    scale = clampZoom(Math.min(clientWidth / width, clientHeight / height));
  view.viewport = { x: clientWidth / 2 - centerX * scale, y: clientHeight / 2 - centerY * scale, s: scale };
}

/** Cadre toute la carte. */
export function frameWholeMap(view: PlayersView) {
  const { currentMap, cellSize } = appState,
    width = currentMap.w * cellSize,
    height = currentMap.h * cellSize,
    marginShare =
      (2 * WHOLE_MAP_MARGIN_PIXELS) / Math.max(1, Math.min(view.canvas.clientWidth, view.canvas.clientHeight));
  view.isWholeMapShown = true;
  frameArea(view, width / 2, height / 2, width * (1 + marginShare), height * (1 + marginShare));
}

/** Cadre ce que le MJ voit dans l'éditeur. */
export function frameGameMasterView(view: PlayersView) {
  const { canvas, viewport } = appState,
    width = canvas.clientWidth / viewport.s,
    height = canvas.clientHeight / viewport.s;
  view.isWholeMapShown = false;
  frameArea(view, -viewport.x / viewport.s + width / 2, -viewport.y / viewport.s + height / 2, width, height);
}
