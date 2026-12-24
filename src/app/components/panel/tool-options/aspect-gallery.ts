/**
 * aspect-gallery
 * La galerie du bouton « Aspect » : tous les aspects de l'élément sélectionné, dessinés dans le style de la carte.
 * On touche une vignette pour donner cet aspect à l'élément ; la galerie reste ouverte pour en essayer d'autres.
 */
import { appState } from '../../../core/state.js';
import type { MapItem } from '../../../models/map.model.js';
import { applyItemAspect, aspectChoicesOf, aspectOf, type ItemAspect } from '../../../services/item-aspect.service.js';
import { itemPreviewUrl } from '../chips.js';
import { blockHtml, swatchHtml } from '../panel-ui.js';
import { refreshMoodVisibility } from './monster-options.js';

/** Un aspect et sa vignette. */
interface AspectThumbnail {
  name: string;
  aspect: ItemAspect;
  imageUrl: string;
}

/** La galerie ouverte : pour quel élément, l'aspect qu'il avait à l'ouverture, et les vignettes montrées. */
let openGallery: { itemId: string; originalAspect: ItemAspect; thumbnails: AspectThumbnail[] } | null = null;

/** Vrai si la galerie est ouverte pour cet élément ; elle se ferme d'elle-même quand on en sélectionne un autre. */
export const isAspectGalleryOpen = (item: MapItem): boolean => openGallery?.itemId === item.id;

/** Ouvre la galerie de l'élément `item`, ou la referme. */
export function toggleAspectGallery(item: MapItem) {
  openGallery = isAspectGalleryOpen(item) ? null : { itemId: item.id, originalAspect: aspectOf(item), thumbnails: [] };
}

/** Vignette de l'élément avec cet aspect, droit et à sa taille normale pour tenir dans le cadre. */
const aspectImageUrl = (item: MapItem, aspect: ItemAspect): string =>
  itemPreviewUrl(item.t, { ...item, ...aspect, r: 0, s: 1, span: 1 });

/** Les aspects différents à l'œil, avec leur vignette ; l'aspect d'origine s'ajoute devant s'il n'y est pas. */
function aspectThumbnailsOf(item: MapItem, originalAspect: ItemAspect): AspectThumbnail[] {
  const thumbnails: AspectThumbnail[] = [];
  for (const choice of aspectChoicesOf(item)) {
    const imageUrl = aspectImageUrl(item, choice.aspect);
    if (!thumbnails.some((thumbnail) => thumbnail.imageUrl === imageUrl))
      thumbnails.push({ name: choice.name || `Aspect ${thumbnails.length + 1}`, aspect: choice.aspect, imageUrl });
  }
  const originalUrl = aspectImageUrl(item, originalAspect);
  if (!thumbnails.some((thumbnail) => thumbnail.imageUrl === originalUrl))
    thumbnails.unshift({ name: "D'origine", aspect: originalAspect, imageUrl: originalUrl });
  return thumbnails;
}

/** La galerie de l'élément sélectionné ; vide si elle est fermée. */
export function aspectGalleryHtml(item: MapItem): string {
  if (!isAspectGalleryOpen(item)) return '';
  const thumbnails = aspectThumbnailsOf(item, openGallery.originalAspect),
    currentUrl = aspectImageUrl(item, aspectOf(item));
  openGallery.thumbnails = thumbnails;
  if (thumbnails.length < 2) return `<p class="help">Cet élément n'a qu'un seul aspect dans ce style de carte.</p>`;
  const swatches = thumbnails.map(({ name, imageUrl }, i) =>
    swatchHtml('o-aspect', i, imageUrl === currentUrl, `<img src="${imageUrl}" alt="">`, name),
  );
  return blockHtml('Aspect', `<div class="grid">${swatches.join('')}</div>`);
}

/** Donne à l'élément `item` l'aspect de la vignette numéro `index`, et la marque comme choisie. */
export function chooseAspect(item: MapItem, index: number) {
  const thumbnail = isAspectGalleryOpen(item) && openGallery.thumbnails[index];
  if (!thumbnail) return;
  applyItemAspect(item, thumbnail.aspect);
  // le panneau n'est pas redessiné : sur téléphone, la rangée de vignettes reviendrait à son début
  for (const button of appState.optionsPanelEl.querySelectorAll('[data-act=o-aspect]'))
    button.classList.toggle('on', button.dataset.v === String(index));
  refreshMoodVisibility(item);
}
