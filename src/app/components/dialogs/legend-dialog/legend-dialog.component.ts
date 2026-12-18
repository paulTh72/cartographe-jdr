/**
 * legend-dialog.component
 * Onglet « Légende » de la fenêtre Apparence : l'afficher ou non,
 * et choisir ses lignes (par partie entière ou une à une).
 */
import { ComponentDef } from '../../../core/component.js';
import { $, escapeHtml } from '../../../core/utils/dom.util.js';
import { collectLegendEntries, LegendEntry, LegendSection } from '../../../drawing/legend/legend-entries.js';
import { currentMapLayout } from '../../../models/layout.model.js';
import { setLegendEntriesShown, setLegendShown } from '../../../services/legend.service.js';

/** Titre de chaque partie de la légende, dans l'ordre d'affichage. */
const SECTION_TITLES: [LegendSection, string][] = [
  ['terrain', 'Terrains'],
  ['path', 'Rivières, routes et autres tracés'],
  ['place', 'Lieux (villes, villages, châteaux…)'],
];

/** Case à cocher d'une ligne de la légende. */
function entryCheckboxHtml(entry: LegendEntry, hiddenKeys: Set<string>): string {
  const checked = hiddenKeys.has(entry.key) ? '' : 'checked';
  return `<label class="chk"><input type="checkbox" data-legend-keys="${escapeHtml(entry.key)}" ${checked}>${escapeHtml(entry.label)}</label>`;
}

/** Une partie de la légende : une case pour toute la partie, puis une case par ligne. */
function sectionHtml(title: string, entries: LegendEntry[], hiddenKeys: Set<string>): string {
  if (!entries.length) return '';
  const allShown = entries.every((entry) => !hiddenKeys.has(entry.key)),
    keys = entries.map((entry) => entry.key).join(' ');
  return `<label class="chk" style="margin-top:10px;font-weight:600"><input type="checkbox" data-legend-keys="${escapeHtml(keys)}" ${allShown ? 'checked' : ''}>${title}</label>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px;padding-left:22px">${entries.map((entry) => entryCheckboxHtml(entry, hiddenKeys)).join('')}</div>`;
}

/** Remplit l'onglet « Légende » selon la carte ouverte. */
export function fillLegendPane() {
  const layout = currentMapLayout(),
    hiddenKeys = new Set<string>(layout.legendHidden),
    entries = collectLegendEntries(),
    sections = SECTION_TITLES.map(([section, title]) =>
      sectionHtml(
        title,
        entries.filter((entry) => entry.section === section),
        hiddenKeys,
      ),
    ).join('');
  $('#legendBody').innerHTML =
    `<label class="chk"><input type="checkbox" id="legendShown" ${layout.legend ? 'checked' : ''}>Afficher la légende en bas à droite</label>
  ${entries.length ? sections : '<p class="help">La carte est encore vide : rien à mettre dans la légende.</p>'}`;
}

/** Composant LegendDialogComponent : onglet « Légende » de la fenêtre Apparence. */
export const LegendDialogComponent: ComponentDef = {
  selector: 'app-legend-dialog',
  template: `
<section class="appane" data-pane="legend" hidden>
  <div id="legendBody" class="stack" style="gap:2px"></div>
  <p class="note">Décochez ce que vous ne voulez pas dans la légende. À l'export et à l'impression, une case permet de la garder ou non.</p>
</section>
`,
  styles: null,
  init(): void {
    $('#legendBody').addEventListener('change', (event: Event) => {
      const input = event.target as HTMLInputElement;
      if (input.id === 'legendShown') setLegendShown(input.checked);
      else if (input.dataset.legendKeys) setLegendEntriesShown(input.dataset.legendKeys.split(' '), input.checked);
      else return;
      fillLegendPane();
    });
  },
};
