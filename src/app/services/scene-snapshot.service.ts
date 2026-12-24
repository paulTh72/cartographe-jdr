/**
 * scene-snapshot.service
 * Image de la carte déjà dessinée, pour la déplacer et la zoomer sans la redessiner.
 *
 * Dessiner toute la carte (rivières, lieux, noms…) prend trop de temps pour le refaire à chaque pas de la souris.
 * Au premier déplacement, on dessine donc la vue dans une image un peu plus grande que l'écran, puis :
 *  1. tant que la vue reste dans cette image, on la fait seulement glisser ;
 *  2. pendant un zoom, on l'agrandit ou la rétrécit ;
 *  3. dès que la vue s'arrête, on refait l'image, nette et centrée, si elle ne convient plus.
 * Pendant un coup de pinceau, c'est l'inverse : la vue ne bouge pas, et seule la partie repeinte est redessinée dans
 * l'image (voir requestTerrainRedraw).
 * L'image est oubliée dès que la carte change (voir requestMapRedraw).
 */
import { appState } from '../core/state.js';
import { ViewImage } from './view-image.js';
import { unionOfBoxes } from './terrain-changes.js';
import type { CellBox } from './world-decor.js';

/** Marge dessinée de chaque côté de l'écran, en part de sa taille. Plus grande : moins de dessins, mais plus longs. */
export const VIEW_MARGIN_SHARE = 0.25;
/** Marge qui doit rester quand la vue s'arrête : en dessous, on recentre l'image sans attendre. */
const COMFORTABLE_MARGIN_SHARE = 0.12;
/** Au-delà de cet agrandissement (ou de ce rétrécissement), l'image étirée serait trop floue : on la refait. */
const MAX_STRETCH = 2;
/** Temps sans mouvement (ms) après lequel la vue est arrêtée. */
const SETTLE_DELAY_MS = 160;

const snapshot = new ViewImage();
/** Gestes qui déplacent la vue ; pendant tous les autres, elle reste en place. */
const VIEW_GESTURES = ['pan', 'pinch'];
/** Cases repeintes depuis le dernier dessin, à refaire dans l'image. */
let repaintedCells: CellBox | null = null;
let settleTimer: ReturnType<typeof setTimeout> | undefined;

/** Oublie l'image : à appeler quand la carte, ou la façon de la dessiner, a changé. */
export function forgetSceneSnapshot() {
  snapshot.forget();
  repaintedCells = null;
  clearTimeout(settleTimer);
}

/** Note que le terrain a été repeint sur ces cases : l'image y sera redessinée. */
export function markSnapshotCells(box: CellBox) {
  repaintedCells = unionOfBoxes(repaintedCells, box);
}

/** Redessine dans l'image les cases repeintes, avec tout ce qui passe par-dessus. */
function repaintSnapshotCells({ x0, y0, x1, y1 }: CellBox, drawMap: (context: CanvasRenderingContext2D) => void) {
  const { cellSize } = appState;
  snapshot.repaintPart(
    { left: x0 * cellSize, top: y0 * cellSize, right: (x1 + 1) * cellSize, bottom: (y1 + 1) * cellSize },
    drawMap,
  );
}

/** Dessine la carte qui vient de changer, et garde l'image : une sélection la reposera sans rien redessiner. */
export function drawSceneInSnapshot(
  context: CanvasRenderingContext2D,
  drawMap: (context: CanvasRenderingContext2D) => void,
) {
  snapshot.paint(context, 0, drawMap);
  snapshot.show(context);
}

/**
 * Montre la carte sur `context`, déjà placé sur la vue courante, avec l'image gardée. `drawMap` la dessine quand il
 * faut refaire l'image ; `redraw` redemande un dessin de la vue.
 */
export function drawSceneFromSnapshot(
  context: CanvasRenderingContext2D,
  drawMap: (context: CanvasRenderingContext2D) => void,
  redraw: () => void,
) {
  const gesture = appState.pointerGesture,
    isViewStill = !!gesture && !VIEW_GESTURES.includes(gesture.type),
    maxStretch = isViewStill ? 1 : MAX_STRETCH,
    stretch = snapshot.stretchOn(context);
  if (stretch > maxStretch || stretch < 1 / maxStretch || !snapshot.covers(context))
    // la vue ne bougera pas pendant ce geste : pas besoin de marge
    snapshot.paint(context, isViewStill ? 0 : VIEW_MARGIN_SHARE, drawMap);
  else if (repaintedCells) repaintSnapshotCells(repaintedCells, drawMap);
  repaintedCells = null;
  snapshot.show(context);
  clearTimeout(settleTimer);
  // la vue n'a pas bougé depuis le dessin (un élément a été choisi) : l'image convient, même sans marge
  if (isViewStill || snapshot.isCenteredOn(context)) return;
  if (snapshot.stretchOn(context) === 1 && snapshot.covers(context, COMFORTABLE_MARGIN_SHARE)) return;
  settleTimer = setTimeout(() => {
    snapshot.forget();
    redraw();
  }, SETTLE_DELAY_MS);
}
