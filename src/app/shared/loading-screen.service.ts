/**
 * loading-screen.service
 * Écran de chargement (la rose des vents d'index.html). Il cache la page au démarrage, puis la voile chaque fois
 * qu'un long calcul bloque l'application : sans lui, un téléphone reste plusieurs secondes figé, comme en panne.
 */
import { appState } from '../core/state.js';

/** L'écran écrit dans index.html ; il est retiré de la page quand il ne sert pas, et gardé ici. */
const loadingScreen = document.getElementById('loadingScreen')!;

/** La rose des vents qui tourne, que la pastille de chargement recopie. */
export const loadingCompass = loadingScreen.querySelector('.loading-compass')!;

/** L'écran de chargement couvre-t-il la page ? */
export const isLoadingScreenShown = () => loadingScreen.isConnected;

const nextFrame = () => new Promise<unknown>((resolve) => requestAnimationFrame(resolve));

/** Attend que le navigateur ait montré ce qui vient de changer : une image pour le dessiner, la suivante pour l'être. */
export async function waitUntilShown() {
  await nextFrame();
  await nextFrame();
}

/** Enlève l'écran de chargement, une fois la carte dessinée dessous : avant, on verrait un cadre vide. */
export async function hideLoadingScreen() {
  await waitUntilShown();
  loadingScreen.remove();
  showHeldMessages();
}

/** Ce qui attend de voir la carte sans l'écran de chargement. */
let heldMessages: (() => void)[] = [];

/** Retient un message pendant le chargement : `showMessage` est appelé quand la carte est visible, sans l'écran. */
export const holdUntilLoaded = (showMessage: () => void) => heldMessages.push(showMessage);

/** Montre les messages retenus, une fois à l'écran la carte débarrassée de son voile. */
async function showHeldMessages() {
  await waitUntilShown();
  const messages = heldMessages;
  heldMessages = [];
  for (const showMessage of messages) showMessage();
}

/** Rend l'écran transparent, pour voir la carte et les boutons dessous, et centre la rose des vents sur la carte. */
function veilOpenMap() {
  const { top, right, bottom, left } = appState.canvasContainer.getBoundingClientRect();
  loadingScreen.classList.add('see-through');
  loadingScreen.style.padding = `${top}px ${innerWidth - right}px ${innerHeight - bottom}px ${left}px`;
}

/**
 * Fait un long travail derrière l'écran de chargement, qui dit `message`, et l'attend s'il rend une promesse. Ne fait
 * rien si un autre est déjà en cours (bouton touché deux fois).
 */
export async function runBehindLoadingScreen(message: string, longTask: () => void | Promise<void>) {
  if (loadingScreen.isConnected) return;
  loadingScreen.querySelector('#loadingText')!.textContent = message;
  veilOpenMap();
  document.body.append(loadingScreen);
  // le travail bloque la page : l'écran doit être affiché avant qu'il commence
  await waitUntilShown();
  try {
    await longTask();
  } finally {
    await hideLoadingScreen();
  }
}
