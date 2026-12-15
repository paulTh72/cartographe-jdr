/**
 * names-dialog.component
 * Fenêtre « Noms sur la carte », ouverte par le bouton « Noms » en haut de l'écran : une case par famille
 * de noms présente sur la carte du monde (mers, fleuves, forêts, montagnes, royaumes, villes, autres lieux).
 */
import { ComponentDef } from '../../../core/component.js';
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { nameGroupOf } from '../../../drawing/name-groups.js';
import { currentMapLayout } from '../../../models/layout.model.js';
import { NAME_GROUP_TITLES, type NameGroup } from '../../../models/name-groups.model.js';
import { setNameGroupsShown } from '../../../services/name-display.service.js';

/** Les familles qui ont au moins un nom sur la carte ouverte, dans l'ordre de la fenêtre. */
function presentNameGroups(): [NameGroup, string][] {
  const present = new Set<NameGroup>();
  for (const item of appState.currentMap.objs) {
    if (item.t === 'text' ? !item.text : !item.label) continue;
    const group = nameGroupOf(item);
    if (group) present.add(group);
  }
  return NAME_GROUP_TITLES.filter(([group]) => present.has(group));
}

/** Case à cocher d'une ou plusieurs familles. */
function groupCheckboxHtml(groups: NameGroup[], title: string, checked: boolean, bold = false): string {
  const style = bold ? ' style="font-weight:600"' : '';
  return `<label class="chk"${style}><input type="checkbox" data-name-groups="${groups.join(' ')}" ${checked ? 'checked' : ''}>${title}</label>`;
}

/** Remplit la fenêtre selon la carte ouverte. */
function renderNamesDialog() {
  const hiddenNames = new Set<string>(currentMapLayout().hiddenNames),
    groups = presentNameGroups();
  if (!groups.length) {
    $('#namesBody').innerHTML = '<p class="help">La carte n\'a encore aucun nom.</p>';
    return;
  }
  const allShown = groups.every(([group]) => !hiddenNames.has(group)),
    allGroups = groups.map(([group]) => group);
  $('#namesBody').innerHTML =
    groupCheckboxHtml(allGroups, 'Tous les noms', allShown, true) +
    `<div class="stack" style="gap:2px;padding-left:22px">${groups
      .map(([group, title]) => groupCheckboxHtml([group], title, !hiddenNames.has(group)))
      .join('')}</div>`;
}

/** Ouvre la fenêtre des noms affichés (carte du monde seulement). */
export function openNamesDialog() {
  if (!appState.currentMap || appState.currentMap.kind !== 'world') return;
  renderNamesDialog();
  $('#dNames').hidden = false;
}

/** Composant NamesDialogComponent : fenêtre des noms affichés. */
export const NamesDialogComponent: ComponentDef = {
  selector: 'app-names-dialog',
  template: `
<div class="ov" id="dNames" hidden>
  <div class="dlg" role="dialog" aria-label="Noms sur la carte" style="width:min(420px,100%)">
    <div class="dh"><h2>Noms sur la carte</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div id="namesBody" class="stack" style="gap:2px;max-height:65vh;overflow:auto"></div>
    <p class="note">Décochez les noms qui chargent trop la carte. Le choix est gardé avec la carte, à l'export et à l'impression. Les textes posés à la main restent affichés.</p>
  </div>
</div>
`,
  styles: null,
  init(): void {
    $('#namesBody').addEventListener('change', (event: Event) => {
      const input = event.target as HTMLInputElement;
      if (!input.dataset.nameGroups) return;
      setNameGroupsShown(input.dataset.nameGroups.split(' ') as NameGroup[], input.checked);
      renderNamesDialog();
    });
  },
};
