/**
 * catalogue-dialog.component
 * Fenêtre « Catalogue » : toutes les familles à gauche (en haut sur téléphone), une recherche, et les vignettes.
 */
import { ComponentDef } from '../../../core/component.js';
import { appState } from '../../../core/state.js';
import { $, escapeHtml } from '../../../core/utils/dom.util.js';
import { PHONE_SCREEN } from '../../../core/utils/screen.util.js';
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

/** Téléphone et tablette : le clavier à l'écran cacherait les vignettes dès l'ouverture. */
const onScreenKeyboard = window.matchMedia(`${PHONE_SCREEN},(pointer:coarse)`);

/** Partie ouverte, et rang de la famille ouverte ; sans famille, toutes celles de la partie sont montrées. */
let openSection: EntryKind = 'asset';
let openFamilyIndex: number | null = null;

const catalogueFamilies = (): CatalogueFamily[] => CATALOGUE[openMapKind()];
const writtenQuery = (): string => ($('#catalogueSearch') as HTMLInputElement).value.trim();

/** Bouton qui montre d'un coup toutes les familles d'une partie, par exemple tous les terrains. */
function sectionButtonHtml(section: EntryKind, isSearching: boolean): string {
  const isOpen = !isSearching && openFamilyIndex === null && section === openSection;
  return `<button class="cat-kind${isOpen ? ' on' : ''}" data-section="${section}">${ENTRY_KIND_TITLES[section]}<small>${countEntries(section)}</small></button>`;
}

/** La liste des familles, sous le bouton de leur partie. */
function familyListHtml(isSearching: boolean): string {
  const families = catalogueFamilies();
  return families
    .map(({ title, section, keys }, i) => {
      const sectionButton = section === families[i - 1]?.section ? '' : sectionButtonHtml(section, isSearching),
        isOpen = !isSearching && i === openFamilyIndex;
      return `${sectionButton}<button data-family="${i}" class="${isOpen ? 'on' : ''}">${escapeHtml(title)}<small>${keys.length}</small></button>`;
    })
    .join('');
}

const cardsHtml = (title: string, entries: CatalogueEntry[]): string =>
  `<p class="lab">${escapeHtml(title)}</p><div class="cat-grid">${entries.map((entry) => entryCardHtml(entry, chosenEntry(appState.activeTool))).join('')}</div>`;

/** Ce que la recherche a trouvé, rangé par partie du catalogue. */
function searchResultsHtml(query: string): string {
  const foundEntries = searchEntries(query);
  if (!foundEntries.length) {
    const mapName = openMapKind() === 'world' ? 'la carte du monde' : 'le plan de ville';
    return `<p class="help">Rien ne correspond à « ${escapeHtml(query)} » sur ${mapName}.</p>`;
  }
  return (Object.keys(ENTRY_KIND_TITLES) as EntryKind[])
    .map((section) => ({ section, entries: foundEntries.filter((entry) => entry.family.section === section) }))
    .filter(({ entries }) => entries.length)
    .map(({ section, entries }) => cardsHtml(`${ENTRY_KIND_TITLES[section]} (${entries.length})`, entries))
    .join('');
}

/** La famille ouverte, ou toutes celles de la partie ouverte. */
function openFamiliesHtml(): string {
  return catalogueFamilies()
    .filter((family, i) => (openFamilyIndex === null ? family.section === openSection : i === openFamilyIndex))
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
  openSection = chosenEntry(appState.activeTool)?.family.section ?? 'asset';
  openFamilyIndex = null;
  $('#catalogueSearch').value = '';
  // les vignettes de la dernière fois ne sont pas forcément celles de cet outil
  $('#catalogueCards').innerHTML = '';
  $('#dCatalogue').hidden = false;
  renderCatalogue();
  $('#catalogueFamilies .on').scrollIntoView({ block: 'nearest', inline: 'start' });
  // la fenêtre reçoit le clavier dans tous les cas, pour qu'Échap la ferme
  $(onScreenKeyboard.matches ? '#dCatalogue .dlg' : '#catalogueSearch').focus();
}

const closeCatalogue = () => ($('#dCatalogue').hidden = true);

/** Montre la famille ou la partie touchée, et vide la recherche. */
function onFamilyClick(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest<HTMLElement>('[data-family],[data-section]');
  if (!button) return;
  const { section, family } = button.dataset;
  openFamilyIndex = section ? null : +family;
  if (section) openSection = section as EntryKind;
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
