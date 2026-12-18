/**
 * colors-pane.component
 * Onglet « Couleurs » de la fenêtre Apparence : la teinte de toute la carte, la couleur des noms
 * selon ce qu'ils désignent (mers, forêts, montagnes…) et la couleur de chaque royaume.
 * Une couleur de nom choisie ici remplace celle du style, pour cette carte seulement.
 */
import { ComponentDef } from '../../../core/component.js';
import { appState } from '../../../core/state.js';
import { $, escapeHtml } from '../../../core/utils/dom.util.js';
import { currentMapLayout } from '../../../models/layout.model.js';
import type { NameKind } from '../../../models/name-colors.model.js';
import { STYLES } from '../../../models/style.model.js';
import { setLayoutOption, setNameKindColor } from '../../../services/layout.service.js';
import { setRealmColor } from '../../../services/realm.service.js';
import { styleOf } from '../../../services/style.service.js';
import { renderOptionsPanel } from '../../panel/panel.component.js';

/** Teintes posées sur toute la carte. Valeurs enregistrées dans les cartes (`lay.style`) : ne pas renommer. */
const MAP_TINTS: [string, string][] = [
  ['aquarelle', 'Naturelle'],
  ['gravure', 'Sépia'],
  ['enluminure', 'Vive'],
];

/** Types de noms qu'on peut recolorer, dans l'ordre d'affichage. */
const NAME_KIND_LABELS: [NameKind, string][] = [
  ['water', 'Mers, lacs et rivières'],
  ['forest', 'Forêts'],
  ['relief', 'Montagnes et pics'],
  ['kingdom', 'Royaumes'],
  ['landmark', 'Châteaux, ruines et autres lieux'],
];

/** Choix de la teinte de toute la carte. */
function mapTintHtml(chosenTint: string): string {
  const buttons = MAP_TINTS.map(
    ([tint, label]) => `<button data-tint="${tint}" class="${tint === chosenTint ? 'on' : ''}">${label}</button>`,
  ).join('');
  return `<p class="lab">Teinte de toute la carte</p><div class="seg">${buttons}</div>`;
}

/** Une ligne par type de nom : sa couleur, et le retour à celle du style si elle a été changée. */
function nameColorsHtml(chosenColors: Partial<Record<NameKind, string>>): string {
  const palette = STYLES[styleOf()].nameColors;
  const rows = NAME_KIND_LABELS.map(([nameKind, label]) => {
    const chosenColor = chosenColors[nameKind],
      color = chosenColor || palette?.[nameKind].dark || '#000000',
      reset = chosenColor
        ? `<button class="btn colreset" data-reset-name-kind="${nameKind}">Celle du style</button>`
        : '<small>celle du style</small>';
    return `<label class="colrow"><input type="color" data-name-kind="${nameKind}" value="${color}"><span>${label}</span>${reset}</label>`;
  }).join('');
  return `<p class="lab" style="margin-top:16px">Couleur des noms</p>${rows}
  <p class="help">Les noms des villes gardent l'encre du style, ceux des royaumes peints la couleur de leur royaume. Un nom recoloré un par un garde sa couleur.</p>`;
}

/** Une ligne par royaume peint : sa couleur et son nom. */
function realmColorsHtml(): string {
  const realms = appState.currentMap.realms || [];
  if (appState.currentMap.kind !== 'world') return '';
  const rows = realms.length
    ? realms
        .map(
          (realm) =>
            `<label class="colrow"><input type="color" data-realm="${realm.c}" value="${realm.col}"><span>${escapeHtml(realm.name)}</span></label>`,
        )
        .join('')
    : '<p class="help">Aucun royaume pour l’instant : on les peint avec l’outil Royaumes, à l’étape Lieux et routes.</p>';
  return `<p class="lab" style="margin-top:16px">Couleur des royaumes</p>${rows}`;
}

/** Remplit l'onglet « Couleurs » selon la carte ouverte. */
export function fillColorsPane(): void {
  const layout = currentMapLayout();
  $('#colorsBody').innerHTML = mapTintHtml(layout.style) + nameColorsHtml(layout.nameColors) + realmColorsHtml();
}

/** Applique la couleur choisie dans un sélecteur de couleur de l'onglet. */
function applyPickedColor(input: HTMLInputElement): void {
  if (input.dataset.nameKind) setNameKindColor(input.dataset.nameKind as NameKind, input.value);
  else if (input.dataset.realm) {
    setRealmColor(input.dataset.realm, input.value);
    // le panneau des royaumes montre aussi leur couleur
    renderOptionsPanel();
  } else return;
  fillColorsPane();
}

/** Composant ColorsPaneComponent : onglet « Couleurs » de la fenêtre Apparence. */
export const ColorsPaneComponent: ComponentDef = {
  selector: 'app-colors-pane',
  template: `
<section class="appane" data-pane="colors" hidden>
  <div id="colorsBody"></div>
</section>
`,
  styles: `
.colrow{display:flex;align-items:center;gap:10px;min-height:42px;font-size:14px}
.colrow input[type=color]{width:42px;height:32px;padding:0;border:1px solid var(--line);border-radius:8px;background:none;flex:none}
.colrow span{flex:1}.colrow small{color:var(--mut);font-size:12.5px}
.colrow .colreset{min-height:32px;padding:0 10px;font-size:13px}
`,
  init(): void {
    const body: HTMLElement = $('#colorsBody');
    // « change » et non « input » : une seule étape d'annulation quand on referme le sélecteur
    body.addEventListener('change', (event: Event) => applyPickedColor(event.target as HTMLInputElement));
    body.addEventListener('click', (event: MouseEvent) => {
      const target = event.target as HTMLElement,
        tintButton = target.closest<HTMLElement>('button[data-tint]'),
        resetButton = target.closest<HTMLElement>('button[data-reset-name-kind]');
      if (tintButton) setLayoutOption('style', tintButton.dataset.tint);
      else if (resetButton) {
        // le bouton est dans le <label> du sélecteur : sans cela, le clic l'ouvrirait aussi
        event.preventDefault();
        setNameKindColor(resetButton.dataset.resetNameKind as NameKind, null);
      } else return;
      fillColorsPane();
    });
  },
};
