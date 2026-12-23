/**
 * players-window.service
 * La fenêtre des joueurs, à glisser sur un second écran : elle montre la carte comme en présentation pendant que le
 * MJ garde l'éditeur, et suit ses changements en direct.
 *
 * Elle garde la carte qu'on lui a montrée : si le MJ en ouvre une autre, les joueurs ne la voient que s'il le demande.
 */
import { appState } from '../../core/state.js';
import { toast } from '../../shared/toast.service.js';
import { requestViewRedraw } from '../scene.service.js';
import { listenToPlayersGestures } from './players-gestures.js';
import { writePlayersPage } from './players-page.js';
import {
  createPlayersView,
  drawPlayersView,
  frameGameMasterView,
  frameWholeMap,
  type PlayersView,
  resizePlayersCanvas,
} from './players-view.js';

/** Temps entre deux mises à jour pendant que la carte change, en ms : plus court, l'éditeur ralentit. */
const REFRESH_DELAY_MS = 120;
/** Gestes que les joueurs peuvent suivre en direct ; les autres (peindre, déplacer…) se voient une fois finis. */
const LIVE_GESTURES = ['fog', 'pan', 'pinch'];
const WINDOW_NAME = 'cartographe-joueurs';
const WINDOW_FEATURES = 'popup,width=1280,height=800';

/** La fenêtre ouverte et ce qu'elle montre. */
interface OpenPlayersWindow {
  popup: Window;
  view: PlayersView;
  shownMapId: string;
  shownMapName: string;
}

let playersWindow: OpenPlayersWindow | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;

/** Vrai si les joueurs regardent la carte ouverte dans l'éditeur. */
const isOpenMapShown = ({ shownMapId }: OpenPlayersWindow) => appState.currentMap?.id === shownMapId;

/** Ce que montre la fenêtre, pour la barre du MJ ; null si elle est fermée. */
export function playersWindowStatus() {
  if (!playersWindow) return null;
  return { shownMapName: playersWindow.shownMapName, isOpenMapShown: isOpenMapShown(playersWindow) };
}

/** Redessine la fenêtre des joueurs à sa prochaine image. */
function redrawPlayersWindow() {
  playersWindow?.popup.requestAnimationFrame(() => {
    if (playersWindow) drawPlayersView(playersWindow.view, isOpenMapShown(playersWindow));
  });
}

/** Met la fenêtre à jour, sauf au milieu d'un geste que les joueurs n'ont pas à voir. */
function refreshPlayersWindow() {
  refreshTimer = undefined;
  if (!playersWindow || !isOpenMapShown(playersWindow)) return;
  const { pointerGesture } = appState;
  if (pointerGesture && !LIVE_GESTURES.includes(pointerGesture.type)) return schedulePlayersRefresh();
  playersWindow.shownMapName = appState.currentMap.name;
  playersWindow.view.image.forget();
  redrawPlayersWindow();
}

/** La carte a changé : la fenêtre des joueurs, si elle est ouverte, suivra bientôt. */
export function schedulePlayersRefresh() {
  if (playersWindow) refreshTimer ??= setTimeout(refreshPlayersWindow, REFRESH_DELAY_MS);
}

/** Oublie la fenêtre : elle vient d'être fermée. */
function forgetPlayersWindow() {
  playersWindow = null;
  requestViewRedraw();
}

/** Ferme la fenêtre des joueurs. */
export function closePlayersWindow() {
  playersWindow?.popup.close();
  forgetPlayersWindow();
}

/** Suit la taille de la fenêtre des joueurs. */
function fitToWindowSize() {
  if (!playersWindow) return;
  const { popup, view } = playersWindow;
  resizePlayersCanvas(view, popup);
  if (view.isWholeMapShown && isOpenMapShown(playersWindow)) frameWholeMap(view);
  redrawPlayersWindow();
}

/** Montre aux joueurs la carte ouverte dans l'éditeur, en entier. */
export function showOpenMapToPlayers() {
  if (!playersWindow) return;
  playersWindow.shownMapId = appState.currentMap.id;
  playersWindow.shownMapName = appState.currentMap.name;
  frameWholeMap(playersWindow.view);
  refreshPlayersWindow();
  requestViewRedraw();
}

/** Cadre la fenêtre des joueurs comme la vue du MJ. */
export function showGameMasterViewToPlayers() {
  if (!playersWindow || !isOpenMapShown(playersWindow)) return;
  frameGameMasterView(playersWindow.view);
  redrawPlayersWindow();
}

/** Ouvre la fenêtre des joueurs sur la carte ouverte, ou la remet au premier plan si elle est déjà là. */
export function openPlayersWindow() {
  if (playersWindow) return playersWindow.popup.focus();
  const popup = window.open('', WINDOW_NAME, WINDOW_FEATURES);
  if (!popup) return toast('Le navigateur a bloqué la fenêtre : autorisez-la pour ce site');
  const view = createPlayersView(writePlayersPage(popup));
  playersWindow = { popup, view, shownMapId: '', shownMapName: '' };
  resizePlayersCanvas(view, popup);
  popup.addEventListener('resize', fitToWindowSize);
  const closeThisWindow = () => {
    if (playersWindow?.popup === popup) closePlayersWindow();
  };
  // fermée ou rechargée à la main : une page rechargée serait vide, autant la fermer
  popup.addEventListener('pagehide', closeThisWindow);
  listenToPlayersGestures(view, () => !!playersWindow && isOpenMapShown(playersWindow), redrawPlayersWindow);
  // sans l'éditeur, plus rien ne dessine la fenêtre
  window.addEventListener('pagehide', closeThisWindow);
  showOpenMapToPlayers();
}
