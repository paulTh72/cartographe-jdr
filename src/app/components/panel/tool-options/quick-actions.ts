/**
 * quick-actions
 * Les trois ou quatre actions courantes d'un élément sélectionné, dans la feuille du téléphone au repos :
 * son plan de ville, son nom, ses notes, puis le reste de ses réglages.
 */
import type { MapItem } from '../../../models/map.model.js';
import { $ } from '../../../core/utils/dom.util.js';
import { openFoldableBlock } from '../panel-ui.js';
import { renderOptionsPanel } from '../panel.component.js';
import { foldPanel } from '../phone-sheet.js';

/** Cadre « Réglages du lieu » du panneau. */
export const PLACE_SETTINGS_BLOCK = 'place-settings';

export const RENAME_ICON = '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  NOTES_ICON = '<path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h4"/>',
  SETTINGS_ICON =
    '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>';

const quickActionHtml = (action: string, icon: string, label: string) =>
  `<button class="selact" data-act="${action}"><svg class="i" viewBox="0 0 24 24">${icon}</svg>${label}</button>`;

/** La rangée d'actions courantes ; `cityActionHtml` est le bouton du plan de ville, vide pour les autres éléments. */
export function quickActionsHtml(item: MapItem, cityActionHtml: string): string {
  const isText = item.t === 'text';
  return (
    `<div class="quickacts">${cityActionHtml}` +
    quickActionHtml('sel-rename', RENAME_ICON, isText ? 'Modifier' : 'Renommer') +
    (isText ? '' : quickActionHtml('sel-notes', NOTES_ICON, 'Notes')) +
    quickActionHtml('sel-settings', SETTINGS_ICON, 'Réglages') +
    `</div>`
  );
}

/** Déplie le panneau sur le nom, prêt à être écrit. */
export function startRenaming() {
  foldPanel(false);
  $('#opts [data-act=o-label], #opts [data-act=o-text]')?.select();
}

/** Déplie le panneau sur les notes du lieu. */
export function showNotes() {
  foldPanel(false);
  $('#opts [data-act=o-player-note]')?.closest('.blk').scrollIntoView();
}

/** Déplie le panneau et le cadre des réglages du lieu. */
export function showSettings() {
  openFoldableBlock(PLACE_SETTINGS_BLOCK);
  foldPanel(false);
  renderOptionsPanel();
  $(`#opts [data-fold=${PLACE_SETTINGS_BLOCK}]`)?.scrollIntoView();
}
