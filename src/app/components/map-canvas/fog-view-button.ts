/**
 * fog-view-button
 * Le bouton « Masquer le brouillard » de l'éditeur : le MJ modifie la carte sans le voir, puis le montre de nouveau.
 */
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { isFogHidden, setFogHidden } from '../../services/fog/fog-visibility.service.js';

/** Le bouton, en haut à gauche de la carte : la place de « Lever le brouillard » pendant la présentation. */
export const FOG_VIEW_BUTTON_TEMPLATE =
  '<button id="fogView" hidden><svg class="i" viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg><span></span></button>';

export const FOG_VIEW_BUTTON_STYLES = `
#fogView{position:absolute;top:12px;left:12px;background:rgba(12,29,32,.88);border:1px solid var(--line);border-radius:12px;padding:0 14px;min-height:44px;display:flex;align-items:center;gap:8px}
#fogView[hidden]{display:none}
/* allumé tant que le brouillard est masqué, pour ne pas croire qu'il a disparu */
#fogView.on{background:var(--acc);color:#0c1d20;font-weight:700}
`;

/** Montre le bouton dans l'éditeur d'une carte à brouillard, avec le texte de ce qu'il va faire. */
export function syncFogViewButton() {
  const button = $('#fogView'),
    label = button.querySelector('span')!,
    { currentMap, presentationMode } = appState,
    isShown = !presentationMode && !!currentMap?.fog && !currentMap.forPlayers,
    text = isFogHidden() ? 'Afficher le brouillard' : 'Masquer le brouillard';
  if (button.hidden === isShown) button.hidden = !isShown;
  if (label.textContent !== text) label.textContent = text;
  button.classList.toggle('on', isFogHidden());
}

/** Branche le bouton. */
export function initFogViewButton() {
  // pas de message : sur un téléphone il couvrirait le bouton, dont le texte et la couleur changent déjà
  $('#fogView').onclick = () => setFogHidden(!isFogHidden());
}
