/**
 * loading-screen.service
 * Écran de chargement (la rose des vents d'index.html). Il couvre la page au démarrage, puis chaque fois qu'un long
 * calcul bloque l'application : sans lui, un téléphone reste plusieurs secondes figé, comme en panne.
 */

/** L'écran écrit dans index.html ; il est retiré de la page quand il ne sert pas, et gardé ici. */
const loadingScreen = document.getElementById('loadingScreen')!;

const nextFrame = () => new Promise<unknown>((resolve) => requestAnimationFrame(resolve));

/** Attend que le navigateur ait montré ce qui vient de changer : une image pour le dessiner, la suivante pour l'être. */
async function waitUntilShown() {
  await nextFrame();
  await nextFrame();
}

/** Enlève l'écran de chargement, une fois la carte dessinée dessous : avant, on verrait un cadre vide. */
export async function hideLoadingScreen() {
  await waitUntilShown();
  loadingScreen.remove();
}

/**
 * Fait un long travail derrière l'écran de chargement, qui dit `message`. Ne fait rien si un autre est déjà en cours
 * (bouton touché deux fois).
 */
export async function runBehindLoadingScreen(message: string, longTask: () => void) {
  if (loadingScreen.isConnected) return;
  loadingScreen.querySelector('#loadingText')!.textContent = message;
  document.body.append(loadingScreen);
  // le travail bloque la page : l'écran doit être affiché avant qu'il commence
  await waitUntilShown();
  try {
    longTask();
  } finally {
    await hideLoadingScreen();
  }
}
