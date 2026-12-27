/**
 * actions-menu
 * Affichage, Apparence et Fichier : trois boutons à droite de la barre du haut sur ordinateur, rangés avec leur nom
 * dans un menu « ⋮ » sur téléphone. L'attribut « hidden » ne compte que sur téléphone : les styles l'ignorent ailleurs.
 */
import { $ } from '../../core/utils/dom.util.js';

/** Bouton « ⋮ », montré sur téléphone seulement. */
export const ACTIONS_MENU_BUTTON = `<button class="ib" id="actionsBtn" title="Affichage, apparence et fichier" aria-haspopup="menu" aria-expanded="false"><svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/></svg></button>`;

/** Styles du menu ; `min-width` et `max-width` se partagent les deux dispositions. */
export const ACTIONS_MENU_STYLES = `
@media(min-width:761px){#actionsBtn{display:none}#actionsMenu,#actionsMenu[hidden]{display:contents!important}}
@media(max-width:760px){#actionsMenu{position:fixed;top:54px;right:8px;z-index:25;width:220px;background:#132b2f;border:1px solid var(--line);border-radius:14px;padding:6px;box-shadow:0 14px 40px rgba(0,0,0,.5)}#actionsMenu .hb{width:100%;height:48px;padding:0 12px;gap:12px;justify-content:flex-start;background:none;border:0}#actionsMenu .hb span{display:inline}#actionsMenu .car{display:none}}
`;

/** Ouvre ou ferme le menu. */
function showActionsMenu(isOpen: boolean) {
  $('#actionsMenu').hidden = !isOpen;
  $('#actionsBtn').setAttribute('aria-expanded', String(isOpen));
}

/** Branche le bouton « ⋮ » ; toucher une entrée ou n'importe où ailleurs ferme le menu. */
export function initActionsMenu() {
  $('#actionsBtn').onclick = () => showActionsMenu($('#actionsMenu').hidden);
  // pendant la capture : certains boutons arrêtent le clic avant qu'il n'arrive au document
  document.addEventListener(
    'click',
    (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest('#actionsBtn')) showActionsMenu(false);
    },
    true,
  );
  document.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Escape') showActionsMenu(false);
  });
}
