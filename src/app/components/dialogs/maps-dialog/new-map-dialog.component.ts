/**
 * new-map-dialog.component
 * Fenêtre « Nouvelle carte », ouverte depuis « Mes cartes ». Elle montre d'abord l'essentiel (monde ou ville, vierge ou
 * générée, taille, forme des terres) ; les autres réglages d'une carte générée sont repliés, avec leur résumé.
 */
import { ComponentDef } from '../../../core/component.js';
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { CITY_FABRIC_CHOICES } from '../../../models/city-block.model.js';
import { CITY_TERRAIN_CHOICES } from '../../../models/city-relief.model.js';
import { DEFAULT_MOUNTAIN_AMOUNT, MOUNTAIN_AMOUNT_CHOICES } from '../../../models/mountain-amount.model.js';
import { CITY_SHAPE_CHOICES } from '../../../services/generators/city/city-layouts.js';
import { POPULATION_CHOICES } from '../../../services/generators/city/city-population.js';
import { WORLD_LANDFORM_CHOICES } from '../../../services/generators/world/world-landforms.js';
import { createRequestedMap } from './new-map.js';

/** Un choix proposé : sa valeur, son texte, et l'aide montrée au survol. */
type Choice = readonly [value: string | number, label: string, hint?: string];

const WATER_CHOICES: Choice[] = [
  ['hasard', 'Eau au hasard'],
  ['riviere', 'Rivière'],
  ['mer', 'Bord de mer'],
  ['lac', 'Grand lac'],
  ['aucune', 'Sans eau'],
];

/** Nombre de royaumes proposé au départ. */
const DEFAULT_REALM_COUNT = 1;
/** Avec zéro, aucun nom de royaume n'est écrit ; avec un seul, le monde entier est un royaume sans frontière. */
const REALM_CHOICES: Choice[] = [
  [0, 'Aucun royaume'],
  [DEFAULT_REALM_COUNT, '1 royaume'],
  [3, '3 royaumes'],
  [5, '5 royaumes'],
  [7, '7 royaumes'],
];

/** Une rangée de boutons dont un seul est pris. */
const choiceButtonsHtml = (id: string, choices: readonly Choice[], defaultValue: string | number, className = 'seg') =>
  `<div class="${className}" id="${id}">${choices.map(([value, label, hint]) => `<button data-v="${value}"${hint ? ` title="${hint}"` : ''}${value === defaultValue ? ' class="on"' : ''}>${label}</button>`).join('')}</div>`;

/** Un réglage replié : son nom, puis ses boutons. `kind` dit à quelle sorte de carte il sert. */
const fineSettingHtml = (
  kind: 'world' | 'city',
  name: string,
  id: string,
  choices: readonly Choice[],
  defaultValue: string | number,
) =>
  `<div class="finesetting" data-kind="${kind}" data-name="${name}"><span>${name}</span>${choiceButtonsHtml(id, choices, defaultValue, 'seg wrap')}</div>`;

const FINE_SETTINGS_HTML =
  fineSettingHtml('world', 'Montagnes', 'nMountains', MOUNTAIN_AMOUNT_CHOICES, DEFAULT_MOUNTAIN_AMOUNT) +
  fineSettingHtml('world', 'Royaumes', 'nRealms', REALM_CHOICES, DEFAULT_REALM_COUNT) +
  fineSettingHtml('city', 'Forme', 'nShape', CITY_SHAPE_CHOICES, 'hasard') +
  fineSettingHtml('city', 'Eau', 'nWater', WATER_CHOICES, 'hasard') +
  fineSettingHtml('city', 'Habitants', 'nPopulation', POPULATION_CHOICES, 'normale') +
  fineSettingHtml(
    'city',
    'Bâti',
    'nFabric',
    [['hasard', 'Bâti au hasard', 'Un des bâtis ci-contre'], ...CITY_FABRIC_CHOICES],
    'hasard',
  ) +
  fineSettingHtml('city', 'Terrain', 'nTerrain', CITY_TERRAIN_CHOICES, 'hasard');

/** Valeur du bouton pris dans la rangée `selector`. */
const chosenValue =
  <Value extends string>(selector: string) =>
  () =>
    $(selector).querySelector('.on').dataset.v as Value;

/** Résumé des réglages repliés : ceux qu'on a changés ou, si tout est au départ, le nom de ce qu'on peut régler. */
function fineSettingsSummary(): string {
  const settings = [...document.querySelectorAll<HTMLElement>('#nFine .finesetting:not([hidden])')],
    changedLabels = settings
      .map((setting) => setting.querySelector<HTMLElement>('.on'))
      .filter((button) => button.dataset.default === undefined)
      .map((button) => button.textContent);
  return (changedLabels.length ? changedLabels : settings.map((setting) => setting.dataset.name)).join(', ');
}

/** Ne montre que les réglages utiles à la carte demandée. */
function showUsefulSettings() {
  const kind = appState.newMapKind(),
    isGenerated = appState.newMapGenerate() === '1';
  $('#nLandform').hidden = kind !== 'world' || !isGenerated;
  $('#nFine').hidden = !isGenerated;
  document.querySelectorAll<HTMLElement>('#nFine .finesetting').forEach((setting) => {
    setting.hidden = setting.dataset.kind !== kind;
  });
  $('#nFineSummary').textContent = fineSettingsSummary();
}

/** Prend le bouton touché dans sa rangée. */
function onChoiceClick(e: MouseEvent) {
  const button = (e.target as HTMLElement).closest<HTMLElement>('.seg button');
  if (!button) return;
  button.parentElement.querySelectorAll('button').forEach((other) => other.classList.toggle('on', other === button));
  showUsefulSettings();
}

/** Donne au reste de l'application de quoi lire les choix de la fenêtre. */
function shareChoices() {
  appState.newMapKind = chosenValue('#nKind');
  appState.newMapSize = chosenValue('#nSize');
  appState.newMapGenerate = chosenValue('#nGen');
  appState.newCityShape = chosenValue('#nShape');
  appState.newCityWater = chosenValue('#nWater');
  appState.newCityPopulation = chosenValue('#nPopulation');
  appState.newCityFabric = chosenValue('#nFabric');
  appState.newCityTerrain = chosenValue('#nTerrain');
  appState.newWorldRealmCount = chosenValue('#nRealms');
  appState.newWorldLandform = chosenValue('#nLandform');
  appState.newWorldMountainAmount = chosenValue('#nMountains');
}

/** Composant NewMapDialogComponent : template + styles + initialisation des interactions. */
export const NewMapDialogComponent: ComponentDef = {
  selector: 'app-new-map-dialog',
  template: `
<div class="ov" id="dNewMap" hidden>
  <div class="dlg" role="dialog" aria-label="Nouvelle carte">
    <div class="dh"><h2>Nouvelle carte</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="stack" id="nChoices">
      <div class="seg" id="nKind"><button data-v="world" class="on">Carte du monde</button><button data-v="city">Plan de ville</button></div>
      <div class="seg" id="nGen"><button data-v="0" class="on">Vierge, je dessine</button><button data-v="1">Générée au hasard</button></div>
      <div class="seg" id="nSize"><button data-v="0">Petite</button><button data-v="1" class="on">Moyenne</button><button data-v="2">Grande</button></div>
      ${choiceButtonsHtml('nLandform', WORLD_LANDFORM_CHOICES, 'ile')}
      <details class="autoblk plain" id="nFine"><summary><span>Plus de réglages<small id="nFineSummary"></small></span></summary><div class="autobody">${FINE_SETTINGS_HTML}</div></details>
      <input class="txt" id="nName" placeholder="Nom de la carte (facultatif)" maxlength="80">
      <button class="btn pri" id="nCreate">Créer la carte</button>
    </div>
  </div>
</div>
`,
  styles: `
#nCreate,#newMapBtn,#impBtn{justify-content:center}
/* toujours sous les yeux, même quand les réglages dépliés dépassent de l'écran */
#nCreate{position:sticky;bottom:0;box-shadow:0 0 0 8px #132b2f,0 20px 0 #132b2f}
#nFine{margin:0}#nFine summary{padding:6px 14px 6px 12px}
#nFineSummary{display:block;color:var(--mut);font-size:13px;font-weight:400}
.finesetting{margin-bottom:12px}.finesetting>span{display:block;margin-bottom:5px;color:var(--mut);font-size:14px}
#nMountains button{flex-basis:45%}
`,
  init(): void {
    shareChoices();
    // les choix de départ sont marqués, pour ne résumer que ceux que l'on change
    document.querySelectorAll<HTMLElement>('#nFine .on').forEach((button) => (button.dataset.default = ''));
    showUsefulSettings();
    $('#nChoices').addEventListener('click', onChoiceClick);
    $('#newMapBtn').onclick = () => ($('#dNewMap').hidden = false);
    $('#nCreate').onclick = createRequestedMap;
  },
};
