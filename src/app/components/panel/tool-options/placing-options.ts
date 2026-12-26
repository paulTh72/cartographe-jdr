/**
 * placing-options
 * Réglages des outils qui posent des éléments : lieux, décor et texte.
 */
import { catalogueShelfHtml } from '../catalogue-shelf.js';
import {
  automaticBlockHtml,
  blockHtml,
  colorsHtml,
  cultureOptionsHtml,
  foldedSettingsHtml,
  nextStepHtml,
  rangeHtml,
  segmentedHtml,
} from '../panel-ui.js';
import { escapeHtml } from '../../../core/utils/dom.util.js';
import { SHIP_KEYS } from '../../../drawing/ship-assets.js';
import { DECORATIONS } from '../../../models/deco.model.js';
import { DECORATION_STEP, toolOptions } from '../../../models/editor.model.js';
import { chosenEntry } from '../../../services/catalogue/catalogue.service.js';
import { currentAssetType } from '../../../services/editing/tool-choice.js';
import { automaticCityBuildingsHtml } from './city-buildings-options.js';
import type { ToolOptionsPanel } from './tool-options.js';

/** Outil « Placer » : villes, bâtiments et autres éléments à poser. */
export function placeToolOptions(world: boolean): ToolOptionsPanel {
  const { placeSeveral } = toolOptions,
    severalButton = `<button class="btn${placeSeveral ? ' on' : ''}" data-act="place-several" aria-pressed="${placeSeveral}" title="Garder l’outil Placer après chaque pose">Plusieurs à la suite</button>`;
  const html =
    foldedSettingsHtml(severalButton, 'Nom, taille, angle', placementSettingsHtml(world)) +
    catalogueShelfHtml() +
    `<div class="btns blk"><button class="btn" data-act="edit-last">Modifier le dernier posé (nom, notes…)</button></div>` +
    automaticPlacingHtml(world);
  return { title: chosenEntry('place')?.name ?? 'Placer des éléments', html };
}

/** Cadre « Faire automatiquement » de l'outil : les lieux d'un monde (une décoration se pose toujours à la main), ou les bâtiments d'une ville. */
function automaticPlacingHtml(world: boolean): string {
  if (world && toolOptions.worldBuildStep === DECORATION_STEP) return '';
  if (world)
    return (
      automaticBlockHtml('settle', automaticSettlementsHtml()) +
      nextStepHtml(DECORATION_STEP, 'Lieux terminés : étape 5')
    );
  if (toolOptions.cityBuildStep !== 'buildings') return '';
  return automaticBlockHtml('cityfill', automaticCityBuildingsHtml() + automaticCityFillHtml());
}

/** Style des noms tirés au hasard. */
function nameStyleHtml(): string {
  return blockHtml(
    'Style des noms',
    `<select class="txt" data-act="cul"><option value="auto" ${toolOptions.placeNameCulture === 'auto' ? 'selected' : ''}>Selon le royaume du lieu</option>${cultureOptionsHtml(toolOptions.placeNameCulture)}</select>`,
  );
}

/** Champ où écrire le nom du prochain élément posé. */
function writtenNameHtml(title: string, example: string): string {
  return blockHtml(
    title,
    `<input class="txt" data-act="label" value="${escapeHtml(toolOptions.placeName)}" placeholder="Ex. ${example}" maxlength="60">`,
  );
}

/** Nom d'un navire : aucun, au hasard ou écrit, et le réglage qui va avec ce choix. */
function shipNamingHtml(): string {
  const { shipNaming } = toolOptions,
    choices = [
      ['none', 'Aucun'],
      ['random', 'Au hasard'],
      ['written', 'À écrire'],
    ];
  return (
    blockHtml('Nom du navire', segmentedHtml('shipnaming', choices, shipNaming)) +
    (shipNaming === 'random' ? nameStyleHtml() : '') +
    (shipNaming === 'written' ? writtenNameHtml('Nom à donner', 'La Perle de Keldor') : '')
  );
}

/** Réglages du nom, selon la carte et l'élément choisi. */
function namingHtml(world: boolean): string {
  if (!world) return writtenNameHtml('Nom (facultatif)', 'Forge Durand');
  if (SHIP_KEYS.includes(currentAssetType())) return shipNamingHtml();
  return nameStyleHtml() + writtenNameHtml('Nom (sinon au hasard)', 'Port-Brume');
}

/** Nom, rotation et taille de l'élément posé. */
function placementSettingsHtml(world: boolean): string {
  return (
    namingHtml(world) +
    rangeHtml('rot', 'Rotation', -180, 180, 5, toolOptions.placeRotation, '°') +
    rangeHtml('sc', 'Taille', 30, 300, 5, Math.round(toolOptions.placeScale * 100), '%') +
    (world
      ? ''
      : `<label class="chk"><input type="checkbox" data-act="jit" ${toolOptions.placeRandomAngle ? 'checked' : ''}>Légère variation d'angle (aspect naturel)</label>`)
  );
}

/** Villages et villes posés automatiquement sur la carte du monde. Les routes sont dans l'outil Routes. */
function automaticSettlementsHtml(): string {
  return (
    blockHtml(
      'Peupler la carte',
      segmentedHtml(
        'settledens',
        [
          [1, 'Peu'],
          [2, 'Normal'],
          [3, 'Beaucoup'],
        ],
        toolOptions.settleDensity,
      ),
    ) +
    `<label class="chk"><input type="checkbox" data-act="settletowns" ${toolOptions.settleTowns ? 'checked' : ''}>Aussi des villes et des bourgs</label>` +
    `<label class="chk"><input type="checkbox" data-act="settleroads" ${toolOptions.settleRoads ? 'checked' : ''}>Les relier par des routes</label>` +
    `<label class="chk"><input type="checkbox" data-act="settlefields" ${toolOptions.settleFields ? 'checked' : ''}>Semer des champs autour</label>` +
    `<div class="btns"><button class="btn pri" data-act="autosettle">Placer villages et villes</button><button class="btn" data-act="clearsettle">Effacer les lieux auto</button></div><p class="help" style="margin-top:8px">Sur votre carte telle qu'elle est : près des rivières, des côtes et des routes, jamais en mer ni en montagne. Vos lieux sont gardés. Relancer ne remplace que les lieux et les champs posés ici : sous les champs, le terrain d'avant revient.</p>`
  );
}

/** Une zone d'un plan de ville remplie de maisons, de fermes ou de bois. */
function automaticCityFillHtml(): string {
  return (
    blockHtml(
      'Remplir une zone',
      segmentedHtml(
        'fillk',
        [
          ['maisons', 'Maisons'],
          ['riche', 'Quartier riche'],
          ['ferme', 'Fermes'],
          ['bois', 'Bois'],
        ],
        toolOptions.cityFillKind,
      ),
    ) +
    `<div class="btns"><button class="btn${toolOptions.cityFillMode ? ' pri' : ''}" data-act="fillz">${toolOptions.cityFillMode ? 'Entourez la zone du doigt…' : 'Entourer une zone à remplir'}</button></div><p class="help" style="margin-top:6px">Les bâtiments s'alignent sur les rues et évitent ce qui existe déjà.</p>`
  );
}

/** Outil « Décors » : arbres, rochers, ossements… posés un par un, ou semés au pinceau. */
export function decorationToolOptions(): ToolOptionsPanel {
  const placings = [
    ['single', 'Un par un'],
    ['brush', 'Au pinceau'],
  ];
  const html =
    foldedSettingsHtml(
      segmentedHtml('decoplacing', placings, toolOptions.decorPlacing),
      'Réglages',
      decorationSettingsHtml(),
    ) + catalogueShelfHtml();
  return { title: DECORATIONS[toolOptions.decorType].n, html };
}

/** Taille des décors et, au pinceau, leur densité et la largeur du pinceau. */
function decorationSettingsHtml(): string {
  const sizeHtml = rangeHtml('dsc', 'Taille', 50, 250, 10, Math.round(toolOptions.decorScale * 100), '%');
  if (toolOptions.decorPlacing !== 'brush') return sizeHtml;
  return (
    sizeHtml +
    rangeHtml('ddens', 'Densité', 1, 8, 1, toolOptions.decorDensity, '') +
    rangeHtml('size', 'Pinceau', 1, 8, 1, toolOptions.brushSize, '')
  );
}

/** Outil « Texte » : écrire un nom sur la carte. */
export function textToolOptions(): ToolOptionsPanel {
  let h = '',
    title = '';
  title = 'Texte';
  h +=
    blockHtml(
      'Texte à poser',
      `<input class="txt" data-act="txt" value="${escapeHtml(toolOptions.textToPlace)}" maxlength="80">`,
    ) +
    blockHtml(
      'Style',
      segmentedHtml(
        'tfont',
        [
          ['titre', 'Titre'],
          ['plume', 'Plume'],
        ],
        toolOptions.textFont,
      ),
    ) +
    rangeHtml('tsize', 'Taille', 8, 90, 1, toolOptions.textSize, '') +
    rangeHtml('tcurve', 'Courbure', -100, 100, 5, toolOptions.textCurve || 0, '') +
    blockHtml('Couleur', colorsHtml('tcol', toolOptions.textColor)) +
    `<p class="help">Touchez la carte pour poser le texte : noms de royaumes, de mers, de quartiers…</p>`;
  return { title, html: h };
}
