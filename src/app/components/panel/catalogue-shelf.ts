/**
 * catalogue-shelf
 * Le haut du panneau des outils Placer, Peindre et Décors : ce qui est choisi, le bouton du catalogue,
 * et l'étagère des entrées récentes, favorites et suggérées.
 */
import { appState } from '../../core/state.js';
import { escapeHtml } from '../../core/utils/dom.util.js';
import { ENTRY_KIND_TITLES } from '../../models/catalogue.model.js';
import type { DecorationType } from '../../models/deco.model.js';
import {
  favoriteEntries,
  isFavorite,
  recentEntries,
  suggestedEntries,
} from '../../services/catalogue/catalogue-shelf.service.js';
import {
  chosenEntry,
  countEntries,
  openMapKind,
  type CatalogueEntry,
} from '../../services/catalogue/catalogue.service.js';
import { assetChipHtml, chipDeco, chipPath, chipTerrain } from './chips.js';
import { swatchHtml } from './panel-ui.js';

/** Vignette d'une entrée, dans le style de la carte ouverte. */
function entryImageUrl({ key, family }: CatalogueEntry): string {
  if (family.kind === 'asset') return assetChipHtml(key);
  if (family.kind === 'terrain') return chipTerrain(openMapKind(), key);
  if (family.kind === 'decoration') return chipDeco(key as DecorationType);
  return chipPath(openMapKind(), key);
}

/** Bouton qui prend une entrée ; il est marqué si c'est elle qui est choisie. */
export const entryCardHtml = (entry: CatalogueEntry, chosen: CatalogueEntry | undefined): string =>
  swatchHtml('entry', entry.id, entry.id === chosen?.id, `<img src="${entryImageUrl(entry)}" alt="">`, entry.name);

/** Vignette, famille et étoile de l'entrée choisie, à côté du titre du panneau ; vide pour les autres outils. */
export function chosenEntryHeading(): { imageHtml: string; familyTitle: string; starHtml: string } {
  const chosen = appState.selectedItem ? undefined : chosenEntry(appState.activeTool);
  if (!chosen) return { imageHtml: '', familyTitle: '', starHtml: '' };
  const favorite = isFavorite(chosen.id),
    label = favorite ? 'Retirer des favoris' : 'Garder en favori';
  return {
    imageHtml: `<img src="${entryImageUrl(chosen)}" alt="">`,
    familyTitle: chosen.family.title,
    starHtml: `<button class="ib star" data-star="${escapeHtml(chosen.id)}" aria-pressed="${favorite}" aria-label="${label}" title="${label}"><svg class="i" viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg></button>`,
  };
}

/** Une rangée de l'étagère ; rien si elle est vide. */
function shelfRowHtml(title: string, entries: CatalogueEntry[]): string {
  if (!entries.length) return '';
  const chosen = chosenEntry(appState.activeTool);
  return `<p class="lab">${title}</p>${entries.map((entry) => entryCardHtml(entry, chosen)).join('')}`;
}

/** Bouton du catalogue, puis les entrées récentes, favorites et suggérées (une seule rangée qui défile sur téléphone). */
export function catalogueShelfHtml(): string {
  const section = chosenEntry(appState.activeTool)?.family.section ?? 'asset';
  // la feuille du téléphone n'a pas la place du grand bouton : il y devient la première carte de l'étagère
  const allEntriesCard =
    '<button class="sw more" data-act="open-catalogue"><svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg><span>Tout voir</span></button>';
  const shelf =
    shelfRowHtml('Récents', recentEntries()) +
    shelfRowHtml('Favoris', favoriteEntries()) +
    shelfRowHtml('Suggestions', suggestedEntries());
  return (
    `<button class="btn pri open-catalogue" data-act="open-catalogue"><svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>Plus de choix (${countEntries(section)} ${ENTRY_KIND_TITLES[section].toLowerCase()})</button>` +
    `<div class="grid shelf blk">${allEntriesCard}${shelf}</div>`
  );
}
