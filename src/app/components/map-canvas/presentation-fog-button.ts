/**
 * presentation-fog-button
 * Le bouton « Lever le brouillard » de la présentation : le MJ révèle la carte devant les joueurs, avec le geste et
 * la taille choisis dans l'outil Brouillard.
 */
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';

/** Le bouton, à côté de « Quitter la présentation ». */
export const PRESENTATION_FOG_BUTTON_TEMPLATE =
  '<button id="presentationFog" aria-pressed="false" hidden>Lever le brouillard</button>';

export const PRESENTATION_FOG_BUTTON_STYLES = `
#presentationFog{position:absolute;top:12px;left:12px;background:rgba(12,29,32,.85);border:1px solid var(--line);border-radius:12px;padding:0 14px;min-height:44px}
#presentationFog[aria-pressed=true]{background:var(--acc);color:#0c1d20;font-weight:700}
/* sur un téléphone, les deux boutons ne tiennent pas côte à côte */
@media(max-width:480px){#presentationFog{top:64px;left:auto;right:12px}}
`;

/** Montre le bouton pendant la présentation d'une carte dont on peut lever le brouillard, allumé quand il est actif. */
export function syncPresentationFogButton() {
  const button = $('#presentationFog'),
    isShown = appState.presentationMode && !!appState.currentMap?.fog && !appState.currentMap.forPlayers;
  if (!isShown) appState.liftsFogInPresentation = false;
  if (button.hidden === isShown) button.hidden = !isShown;
  button.setAttribute('aria-pressed', String(appState.liftsFogInPresentation));
}

/** Branche le bouton. */
export function initPresentationFogButton() {
  $('#presentationFog').onclick = () => {
    appState.liftsFogInPresentation = !appState.liftsFogInPresentation;
    syncPresentationFogButton();
  };
}
