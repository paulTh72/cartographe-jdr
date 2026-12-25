/**
 * loading-badge.service
 * Petite pastille de chargement : la rose des vents tourne pendant une courte attente (élément qu'on vient de poser,
 * annulation, réglage…). Elle ne voile pas la carte et laisse passer les touchers. Pour un calcul de plusieurs
 * secondes, voir loading-screen.service.
 */
import { appState } from '../core/state.js';
import { isLoadingScreenShown, loadingCompass, waitUntilShown } from './loading-screen.service.js';

/** Ce que dit la pastille quand on ne lui donne pas de message. */
const DEFAULT_MESSAGE = 'Un instant…';
/** La pastille reste ce temps (ms) après le travail : sinon elle clignoterait pendant qu'on fait glisser un curseur. */
const LINGER_MS = 150;
/** Distance entre le haut de la carte et la pastille, en pixels : juste sous les messages courts (voir toast.service). */
const TOP_OFFSET = 62;

const loadingBadge = document.createElement('div');
loadingBadge.className = 'loading-badge';
loadingBadge.setAttribute('role', 'status');
const messageElement = document.createElement('span');
loadingBadge.append(loadingCompass.cloneNode(true), messageElement);

let hideTimer: ReturnType<typeof setTimeout> | undefined;
/** Travaux annoncés et pas encore finis : la pastille part après le dernier. */
let pendingTasks = 0;

/** Place la pastille en haut de la carte ou, si une fenêtre est ouverte, en son milieu : son titre reste lisible. */
function placeLoadingBadge() {
  const openDialog = document.querySelector('.ov:not([hidden]) .dlg'),
    { top, left, width, height } = (openDialog ?? appState.canvasContainer).getBoundingClientRect();
  loadingBadge.style.top = `${top + (openDialog ? height / 2 : TOP_OFFSET)}px`;
  loadingBadge.style.left = `${left + width / 2}px`;
}

/** Montre la pastille ; elle n'apparaît vraiment qu'un peu plus tard (voir styles.css). */
function showLoadingBadge(message: string) {
  clearTimeout(hideTimer);
  messageElement.textContent = message;
  placeLoadingBadge();
  // la remettre dans la page relancerait son apparition
  if (!loadingBadge.isConnected) document.body.append(loadingBadge);
}

/** Enlève la pastille une fois à l'écran ce que le travail a changé. */
async function hideLoadingBadge() {
  await waitUntilShown();
  if (pendingTasks) return;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => loadingBadge.remove(), LINGER_MS);
}

/** Une attente est-elle déjà annoncée à l'écran, par la pastille ou par l'écran de chargement ? */
export const isWaitAnnounced = () => loadingBadge.isConnected || isLoadingScreenShown();

/**
 * Montre la pastille, puis fait le travail, qui bloque la page. Plusieurs travaux demandés à la suite se font tous, dans
 * l'ordre : toucher deux fois « Annuler » annule deux fois.
 */
export async function runWithLoadingBadge(task: () => void, message = DEFAULT_MESSAGE) {
  pendingTasks++;
  showLoadingBadge(message);
  await waitUntilShown();
  try {
    task();
  } finally {
    pendingTasks--;
    hideLoadingBadge();
  }
}
