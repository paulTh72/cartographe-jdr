/**
 * appearance-dialog.component
 * Fenêtre « Apparence » : un seul endroit, en onglets, pour tout ce qui change l'aspect de la carte.
 * Chaque onglet est un composant à part, placé dans cette fenêtre :
 * Style et Écriture (style-dialog), Cadre et papier (layout-dialog), Légende (legend-dialog),
 * Couleurs (colors-pane). Ce composant doit donc être monté avant eux.
 */
import { ComponentDef } from '../../../core/component.js';
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { fillLayoutPane } from '../layout-dialog/layout-dialog.component.js';
import { fillLegendPane } from '../legend-dialog/legend-dialog.component.js';
import { fillStylePanes } from '../style-dialog/style-dialog.component.js';
import { fillColorsPane } from './colors-pane.component.js';

/** Onglet de la fenêtre Apparence. */
export type AppearancePane = 'style' | 'lettering' | 'layout' | 'legend' | 'colors';

/** Onglets dans l'ordre d'affichage, avec leur titre. */
const APPEARANCE_TABS: [AppearancePane, string][] = [
  ['style', 'Style'],
  ['lettering', 'Écriture'],
  ['colors', 'Couleurs'],
  ['layout', 'Cadre et papier'],
  ['legend', 'Légende'],
];

/** Onglet montré à la prochaine ouverture : le dernier regardé. */
let lastPane: AppearancePane = 'style';

/** Montre un onglet et cache les autres. */
function showAppearancePane(pane: AppearancePane): void {
  lastPane = pane;
  document
    .querySelectorAll<HTMLElement>('#appearanceTabs button')
    .forEach((tab) => tab.classList.toggle('on', tab.dataset.pane === pane));
  document
    .querySelectorAll<HTMLElement>('#dAppearance .appane')
    .forEach((section) => (section.hidden = section.dataset.pane !== pane));
}

/** Ouvre la fenêtre Apparence sur un onglet (par défaut le dernier regardé). */
export function openAppearance(pane: AppearancePane = lastPane): void {
  if (!appState.currentMap) return;
  fillStylePanes();
  fillColorsPane();
  fillLayoutPane();
  fillLegendPane();
  showAppearancePane(pane);
  $('#dAppearance').hidden = false;
}

const TABS_HTML = APPEARANCE_TABS.map(([pane, title]) => `<button data-pane="${pane}">${title}</button>`).join('');

/** Composant AppearanceDialogComponent : fenêtre Apparence et ses onglets. */
export const AppearanceDialogComponent: ComponentDef = {
  selector: 'app-appearance-dialog',
  template: `
<div class="ov" id="dAppearance" hidden>
  <div class="dlg apdlg" role="dialog" aria-label="Apparence de la carte">
    <div class="dh"><h2>Apparence</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="seg wrap aptabs" id="appearanceTabs" role="tablist">${TABS_HTML}</div>
    <div class="apbody">
      <app-style-dialog></app-style-dialog>
      <app-colors-pane></app-colors-pane>
      <app-layout-dialog></app-layout-dialog>
      <app-legend-dialog></app-legend-dialog>
    </div>
  </div>
</div>
`,
  styles: `
#dAppearance{background:rgba(4,12,13,.3)}
.apdlg{width:min(600px,100%);height:min(780px,90dvh);display:flex;flex-direction:column;overflow:hidden}
.seg.aptabs{flex:none;margin-bottom:14px}.seg.aptabs button{flex:1 1 auto;font-size:14px;padding:0 8px}
.apbody{overflow:auto;min-height:0;margin:0 -18px -20px;padding:0 18px 20px}
@media(min-width:1100px){#dAppearance{justify-items:end;padding-right:24px}}
`,
  init(): void {
    $('#appearanceTabs').addEventListener('click', (event: MouseEvent) => {
      const tab = (event.target as HTMLElement).closest<HTMLElement>('button[data-pane]');
      if (tab) showAppearancePane(tab.dataset.pane as AppearancePane);
    });
    // un autre style change sa palette de noms et parfois le cadre (Brigandine, Atlas) : on remet ces onglets
    // à jour. L'écoute est sur la fenêtre pour passer après celle de la liste, qui applique le style.
    $('#dAppearance').addEventListener('click', (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest('#styleList .stcard')) return;
      fillColorsPane();
      fillLayoutPane();
    });
  },
};
