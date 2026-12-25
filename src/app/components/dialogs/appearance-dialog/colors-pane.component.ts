/**
 * colors-pane.component
 * Onglet « Couleurs » de la fenêtre Apparence : la teinte de toute la carte, le papier et le bord de mer
 * (selon le style), la couleur des noms
 * selon ce qu'ils désignent (mers, forêts, montagnes…), la couleur de chaque royaume
 * et l'opacité de ces couleurs.
 * Une couleur de nom choisie ici remplace celle du style, pour cette carte seulement.
 */
import { ComponentDef } from '../../../core/component.js';
import { appState } from '../../../core/state.js';
import { $, escapeHtml } from '../../../core/utils/dom.util.js';
import { styleNameColor } from '../../../drawing/name-colors.js';
import { currentMapLayout } from '../../../models/layout.model.js';
import type { NameKind } from '../../../models/name-colors.model.js';
import { STYLES } from '../../../models/style.model.js';
import {
  resetRealmOpacity,
  setLayoutOption,
  setNameKindColor,
  setRealmOpacity,
  setWaterLines,
  setWhitePaper,
} from '../../../services/layout.service.js';
import { currentRealmOpacity, MAX_REALM_OPACITY } from '../../../services/realm-tint.js';
import type { RealmOpacity } from '../../../services/realm-tint.js';
import { setRealmColor } from '../../../services/realm.service.js';
import { styleOf } from '../../../services/style.service.js';
import { runWithLoadingBadge } from '../../../shared/loading-badge.service.js';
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

/** Choix du papier, pour les styles qui existent aussi en noir sur blanc. */
function paperChoiceHtml(isWhite: boolean): string {
  if (!STYLES[styleOf()].offersWhitePaper) return '';
  return `<p class="lab" style="margin-top:16px">Papier</p>
  <div class="seg"><button data-white-paper="" class="${isWhite ? '' : 'on'}">Parchemin</button><button data-white-paper="1" class="${isWhite ? 'on' : ''}">Blanc</button></div>
  <p class="help">Blanc : toute la carte passe à l'encre noire, sans couleur, comme une page imprimée.</p>`;
}

/** Choix du bord de mer, pour les styles qui proposent des lignes d'eau. */
function waterLinesChoiceHtml(isShown: boolean): string {
  if (appState.currentMap.kind !== 'world' || !STYLES[styleOf()].coast.optionalRipples) return '';
  return `<p class="lab" style="margin-top:16px">Mer au bord des côtes</p>
  <div class="seg"><button data-water-lines="" class="${isShown ? '' : 'on'}">Celle du style</button><button data-water-lines="1" class="${isShown ? 'on' : ''}">Lignes d'eau</button></div>
  <p class="help">Lignes d'eau : des traits parallèles suivent la côte, comme sur les vieilles cartes.</p>`;
}

/** Une ligne par type de nom : sa couleur, et le retour à celle du style si elle a été changée. */
function nameColorsHtml(chosenColors: Partial<Record<NameKind, string>>): string {
  const rows = NAME_KIND_LABELS.map(([nameKind, label]) => {
    const chosenColor = chosenColors[nameKind],
      color = styleNameColor(nameKind, false) ?? '#000000',
      reset = chosenColor
        ? `<button class="btn colreset" data-reset-name-kind="${nameKind}">Celle du style</button>`
        : '<small>celle du style</small>';
    return `<label class="colrow"><input type="color" data-name-kind="${nameKind}" value="${color}"><span>${label}</span>${reset}</label>`;
  }).join('');
  return `<p class="lab" style="margin-top:16px">Couleur des noms</p>${rows}
  <p class="help">Les noms des villes gardent l'encre du style, ceux des royaumes peints la couleur de leur royaume (sauf en pirate et sur papier blanc : tout à la même encre). Un nom recoloré un par un garde sa couleur.</p>`;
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

/** Curseurs de transparence des royaumes : le fond du pays, et son bord le long des voisins. */
function realmOpacityHtml(): string {
  if (appState.currentMap.kind !== 'world' || !appState.currentMap.realms?.length) return '';
  const opacity = currentRealmOpacity();
  return `<p class="lab" style="margin-top:16px">Opacité des royaumes</p>
  ${opacitySliderHtml('inside', 'Fond', opacity.inside)}
  ${opacitySliderHtml('edge', 'Bord', opacity.edge)}
  <p class="help">À 0 %, la couleur est transparente ; à ${MAX_REALM_OPACITY} %, elle cache le terrain. « Bord » règle la bande de couleur le long des pays voisins.</p>
  <div class="btns"><button class="btn" data-reset-realm-opacity>Revenir au réglage du style</button></div>`;
}

/** Un curseur d'opacité, de 0 (invisible) à `MAX_REALM_OPACITY`. */
function opacitySliderHtml(part: keyof RealmOpacity, label: string, opacity: number): string {
  const percent = Math.round(opacity);
  return `<label class="rng"><span>${label}</span><input type="range" data-realm-opacity="${part}" min="0" max="${MAX_REALM_OPACITY}" step="1" value="${percent}"><output>${percent} %</output></label>`;
}

/** Remplit l'onglet « Couleurs » selon la carte ouverte. */
export function fillColorsPane(): void {
  const layout = currentMapLayout();
  $('#colorsBody').innerHTML =
    mapTintHtml(layout.style) +
    paperChoiceHtml(layout.whitePaper) +
    waterLinesChoiceHtml(layout.waterLines) +
    nameColorsHtml(layout.nameColors) +
    realmColorsHtml() +
    realmOpacityHtml();
}

/** Applique le réglage changé dans l'onglet : une couleur choisie, ou un curseur de transparence relâché. */
function applyChangedInput(input: HTMLInputElement): void {
  if (input.dataset.realmOpacity) {
    // l'onglet n'est pas rempli de nouveau : le curseur garde ainsi le focus pour les flèches du clavier
    setRealmOpacity(input.dataset.realmOpacity as keyof RealmOpacity, Number(input.value));
    return;
  }
  if (input.dataset.nameKind) setNameKindColor(input.dataset.nameKind as NameKind, input.value);
  else if (input.dataset.realm) {
    setRealmColor(input.dataset.realm, input.value);
    // le panneau des royaumes montre aussi leur couleur
    renderOptionsPanel();
  } else return;
  fillColorsPane();
}

/** Applique le bouton touché dans l'onglet : teinte, papier, bord de mer, ou retour au réglage du style. */
function applyPressedButton({ dataset }: HTMLButtonElement): void {
  if ('resetRealmOpacity' in dataset) resetRealmOpacity();
  else if ('waterLines' in dataset) setWaterLines(!!dataset.waterLines);
  else if ('whitePaper' in dataset) {
    setWhitePaper(!!dataset.whitePaper);
    renderOptionsPanel();
  } else if (dataset.tint) setLayoutOption('style', dataset.tint);
  else if (dataset.resetNameKind) setNameKindColor(dataset.resetNameKind as NameKind, null);
  else return;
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
    body.addEventListener('change', (event: Event) =>
      runWithLoadingBadge(() => applyChangedInput(event.target as HTMLInputElement)),
    );
    body.addEventListener('input', (event: Event) => {
      const slider = event.target as HTMLInputElement;
      if (slider.dataset.realmOpacity) slider.parentElement.querySelector('output').textContent = `${slider.value} %`;
    });
    body.addEventListener('click', (event: MouseEvent) => {
      const button = (event.target as HTMLElement).closest('button');
      if (!button) return;
      // « Celle du style » est dans le <label> du sélecteur : sans cela, le clic l'ouvrirait aussi
      event.preventDefault();
      runWithLoadingBadge(() => applyPressedButton(button));
    });
  },
};
