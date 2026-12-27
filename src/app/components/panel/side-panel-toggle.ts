/**
 * side-panel-toggle
 * Sur une tablette couchée, un bouton cache le panneau de droite pour laisser toute la place à la carte, puis le
 * remontre. Panneau caché, les actions de la sélection passent dans la barre du bas de la carte, comme sur téléphone.
 */
import { $ } from '../../core/utils/dom.util.js';
import { TOUCH_SIDE_PANEL_SCREEN } from '../../core/utils/screen.util.js';

/** Classe posée sur la page quand le panneau est caché ; elle ne compte que sur une tablette couchée. */
const HIDDEN_PANEL_CLASS = 'panel-hidden';

/** Le bouton, placé en haut à droite de la carte. */
export const SIDE_PANEL_TOGGLE_TEMPLATE = `<button id="panelToggle" aria-expanded="true" aria-controls="panel"><span>Cacher les options</span><svg class="i" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>`;

/** Styles du bouton et de la page sans panneau. */
export const SIDE_PANEL_TOGGLE_STYLES = `
#panelToggle{display:none}
@media ${TOUCH_SIDE_PANEL_SCREEN}{
  #panelToggle{position:absolute;top:12px;right:12px;display:flex;align-items:center;gap:6px;min-height:44px;padding:0 10px 0 14px;background:rgba(12,29,32,.88);border:1px solid var(--line);border-radius:12px}
  body.present #panelToggle{display:none}
  body.panel-hidden{grid-template-columns:80px minmax(0,1fr) 0}
  body.panel-hidden #panel{display:none}
  body.panel-hidden #panelToggle svg{transform:rotate(180deg)}
  body.panel-hidden .selbar{display:flex}
}
`;

/** Cache ou montre le panneau de droite. Sans effet visible ailleurs que sur une tablette couchée. */
export function hideSidePanel(isPanelHidden: boolean) {
  const button = $('#panelToggle');
  document.body.classList.toggle(HIDDEN_PANEL_CLASS, isPanelHidden);
  button.setAttribute('aria-expanded', String(!isPanelHidden));
  button.querySelector('span').textContent = isPanelHidden ? 'Options' : 'Cacher les options';
}

/** Branche le bouton. */
export function initSidePanelToggle() {
  $('#panelToggle').onclick = () => hideSidePanel(!document.body.classList.contains(HIDDEN_PANEL_CLASS));
}
