/**
 * scene-snapshot.service
 * Image de la carte déjà dessinée, pour la déplacer et la zoomer sans la redessiner.
 *
 * Dessiner toute la carte (rivières, lieux, noms…) prend trop de temps pour le refaire à chaque pas de la souris.
 * Au premier déplacement, on dessine donc la vue dans une image un peu plus grande que l'écran, puis :
 *  1. tant que la vue reste dans cette image, on la fait seulement glisser ;
 *  2. pendant un zoom, on l'agrandit ou la rétrécit ;
 *  3. dès que la vue s'arrête, on refait l'image, nette et centrée, si elle ne convient plus.
 * L'image est oubliée dès que la carte change (voir requestMapRedraw).
 */
import { ViewImage } from './view-image.js';

/** Marge dessinée de chaque côté de l'écran, en part de sa taille. Plus grande : moins de dessins, mais plus longs. */
export const VIEW_MARGIN_SHARE = 0.25;
/** Marge qui doit rester quand la vue s'arrête : en dessous, on recentre l'image sans attendre. */
const COMFORTABLE_MARGIN_SHARE = 0.12;
/** Au-delà de cet agrandissement (ou de ce rétrécissement), l'image étirée serait trop floue : on la refait. */
const MAX_STRETCH = 2;
/** Temps sans mouvement (ms) après lequel la vue est arrêtée. */
const SETTLE_DELAY_MS = 160;

const snapshot = new ViewImage();
let settleTimer: ReturnType<typeof setTimeout> | undefined;

/** Oublie l'image : à appeler quand la carte, ou la façon de la dessiner, a changé. */
export function forgetSceneSnapshot() {
  snapshot.forget();
  clearTimeout(settleTimer);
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
  const stretch = snapshot.stretchOn(context);
  if (stretch > MAX_STRETCH || stretch < 1 / MAX_STRETCH || !snapshot.covers(context))
    snapshot.paint(context, VIEW_MARGIN_SHARE, drawMap);
  snapshot.show(context);
  clearTimeout(settleTimer);
  if (snapshot.stretchOn(context) === 1 && snapshot.covers(context, COMFORTABLE_MARGIN_SHARE)) return;
  settleTimer = setTimeout(() => {
    snapshot.forget();
    redraw();
  }, SETTLE_DELAY_MS);
}
