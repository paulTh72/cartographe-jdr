/**
 * catalogue-dialog.component
 * Fenêtre « Catalogue » : toutes les familles à gauche (en haut sur téléphone), une recherche, et les vignettes.
 */
import { ComponentDef } from '../../../core/component.js';
import { appState } from '../../../core/state.js';
import { $, escapeHtml } from '../../../core/utils/dom.util.js';
import { CATALOGUE, ENTRY_KIND_TITLES, type CatalogueFamily, type EntryKind } from '../../../models/catalogue.model.js';
import { rememberRecent } from '../../../services/catalogue/catalogue-shelf.service.js';
import {
  chosenEntry,
  countEntries,
  familyEntries,
  findEntry,
  openMapKind,
  searchEntries,
  type CatalogueEntry,
} from '../../../services/catalogue/catalogue.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { runWithLoadingBadge } from '../../../shared/loading-badge.service.js';
import { entryCardHtml } from '../../panel/catalogue-shelf.js';
import { renderOptionsPanel } from '../../panel/panel.component.js';
import { CATALOGUE_DIALOG_STYLES } from './catalogue-dialog.styles.js';
import { chooseEntry } from './choose-entry.js';

/** Largeur sous laquelle on est sur téléphone : le clavier y cacherait les vignettes dès l'ouverture. */
const phoneScreen = window.matchMedia('(max-width:760px)');

/** Sorte d'entrée ouverte, et rang de la famille ouverte ; sans famille, toutes celles de la sorte sont montrées. */
let openKind: EntryKind = 'asset';
let openFamilyIndex: number | null = null;

const catalogueFamilies = (): CatalogueFamily[] => CATALOGUE[openMapKind()];
const writtenQuery = (): string => ($('#catalogueSearch') as HTMLInputElement).value.trim();

/** Bouton qui montre d'un coup toutes les familles d'une sorte, par exemple tous les terrains. */
function kindButtonHtml(kind: EntryKind, isSearching: boolean): string {
  const isOpen = !isSearching && openFamilyIndex === null && kind === openKind;
  return `<button class="cat-kind${isOpen ? ' on' : ''}" data-kind="${kind}">${ENTRY_KIND_TITLES[kind]}<small>${countEntries(kind)}</small></button>`;
}

/** La liste des familles, sous le bouton de leur sorte d'entrée. */
function familyListHtml(isSearching: boolean): string {
  const families = catalogueFamilies();
  return families
    .map(({ title, kind, keys }, i) => {
      const kindButton = kind === families[i - 1]?.kind ? '' : kindButtonHtml(kind, isSearching),
        isOpen = !isSearching && i === openFamilyIndex;
      return `${kindButton}<button data-family="${i}" class="${isOpen ? 'on' : ''}">${escapeHtml(title)}<small>${keys.length}</small></button>`;
    })
    .join('');
}

const cardsHtml = (title: string, entries: CatalogueEntry[]): string =>
  `<p class="lab">${escapeHtml(title)}</p><div class="cat-grid">${entries.map((entry) => entryCardHtml(entry, chosenEntry(appState.activeTool))).join('')}</div>`;

/** Ce que la recherche a trouvé, rangé par sorte d'entrée. */
function searchResultsHtml(query: string): string {
  const foundEntries = searchEntries(query);
  if (!foundEntries.length) {
    const mapName = openMapKind() === 'world' ? 'la carte du monde' : 'le plan de ville';
    return `<p class="help">Rien ne correspond à « ${escapeHtml(query)} » sur ${mapName}.</p>`;
  }
  return (Object.keys(ENTRY_KIND_TITLES) as EntryKind[])
    .map((kind) => ({ kind, entries: foundEntries.filter((entry) => entry.family.kind === kind) }))
    .filter(({ entries }) => entries.length)
    .map(({ kind, entries }) => cardsHtml(`${ENTRY_KIND_TITLES[kind]} (${entries.length})`, entries))
    .join('');
}

/** La famille ouverte, ou toutes celles de la sorte ouverte. */
function openFamiliesHtml(): string {
  return catalogueFamilies()
    .filter((family, i) => (openFamilyIndex === null ? family.kind === openKind : i === openFamilyIndex))
    .map((family) => cardsHtml(family.title, familyEntries(family)))
    .join('');
}

/** Remplit la fenêtre : la liste des familles tout de suite, puis les vignettes, longues à dessiner la première fois. */
function renderCatalogue() {
  $('#catalogueFamilies').innerHTML = familyListHtml(!!writtenQuery());
  runWithLoadingBadge(renderCards, 'Dessin des vignettes…');
}

/** Montre les vignettes : le résultat de la recherche, ou ce qui est ouvert. */
function renderCards() {
  const query = writtenQuery();
  $('#catalogueCards').innerHTML = query ? searchResultsHtml(query) : openFamiliesHtml();
  $('#catalogueCards').scrollTop = 0;
}

/** Ouvre le catalogue sur tout ce qui sert à l'outil actif. */
export function openCatalogue() {
  openKind = chosenEntry(appState.activeTool)?.family.kind ?? 'asset';
  openFamilyIndex = null;
  $('#catalogueSearch').value = '';
  // les vignettes de la dernière fois ne sont pas forcément celles de cet outil
  $('#catalogueCards').innerHTML = '';
  $('#dCatalogue').hidden = false;
  renderCatalogue();
  $('#catalogueFamilies .on').scrollIntoView({ block: 'nearest', inline: 'start' });
  // la fenêtre reçoit le clavier dans tous les cas, pour qu'Échap la ferme
  $(phoneScreen.matches ? '#dCatalogue .dlg' : '#catalogueSearch').focus();
}

const closeCatalogue = () => ($('#dCatalogue').hidden = true);

/** Montre la famille ou la sorte touchée, et vide la recherche. */
function onFamilyClick(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest<HTMLElement>('[data-family],[data-kind]');
  if (!button) return;
  const { kind, family } = button.dataset;
  openFamilyIndex = kind ? null : +family;
  if (kind) openKind = kind as EntryKind;
  $('#catalogueSearch').value = '';
  renderCatalogue();
  // le bouton touché vient d'être redessiné : sans cela, la fenêtre perdrait le clavier, et Échap ne la fermerait plus
  $('#dCatalogue .dlg').focus();
}

/** Prend la vignette touchée et ferme la fenêtre. */
function onCardClick(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest<HTMLElement>('[data-act="entry"]'),
    entry = button && findEntry(button.dataset.v);
  if (!entry) return;
  closeCatalogue();
  rememberRecent(entry.id);
  chooseEntry(entry);
  renderOptionsPanel();
  requestMapRedraw();
}

/** Composant CatalogueDialogComponent : template + styles + initialisation des interactions. */
export const CatalogueDialogComponent: ComponentDef = {
  selector: 'app-catalogue-dialog',
  template: `
<div class="ov" id="dCatalogue" hidden>
  <div class="dlg" tabindex="-1" role="dialog" aria-modal="true" aria-label="Catalogue">
    <div class="cat-head"><input class="txt" id="catalogueSearch" type="search" placeholder="Chercher : dragon, forêt, route…" aria-label="Chercher dans le catalogue" autocomplete="off"><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div id="catalogueFamilies"></div>
    <div id="catalogueCards"></div>
  </div>
</div>
`,
  styles: CATALOGUE_DIALOG_STYLES,
  init(): void {
    $('#catalogueSearch').addEventListener('input', renderCatalogue);
    $('#catalogueFamilies').addEventListener('click', onFamilyClick);
    $('#catalogueCards').addEventListener('click', onCardClick);
    // la fenêtre garde ses touches : un chiffre ou « Suppr » ne doit pas agir sur la carte derrière elle
    $('#dCatalogue').addEventListener('keydown', (event: KeyboardEvent) => {
      event.stopPropagation();
      if (event.key === 'Escape') closeCatalogue();
    });
  },
};
