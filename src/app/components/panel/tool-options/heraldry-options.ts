/**
 * heraldry-options
 * Les armes du lieu sélectionné : son emblème (le signe du lieu, un animal, une figure) et sa bannière. Un bouton ouvre
 * les vignettes, dessinées dans le style de la carte, à la couleur du royaume ; elles restent ouvertes pour essayer.
 */
import { activeMapStyle } from '../../../core/render-style.js';
import { appState } from '../../../core/state.js';
import {
  ANIMAL_EMBLEMS,
  type EmblemDesign,
  emblemOf,
  FIGURE_EMBLEMS,
} from '../../../drawing/heraldry/emblems/emblem-designs.js';
import { placeHeraldryImage } from '../../../drawing/heraldry/coat-of-arms.js';
import { drawLoneEmblem, fieldColorOf, type HeraldrySubject } from '../../../drawing/heraldry/heraldry-image.js';
import { bannerIndexOf, HERALDRY_DESIGN_COUNT, heraldryColorOf, NO_BANNER } from '../../../models/heraldry.model.js';
import type { MapItem } from '../../../models/map.model.js';
import { realmColorAt } from '../../../services/place-realm.service.js';
import { blockHtml, swatchHtml } from '../panel-ui.js';

/** Taille d'une vignette, et fond de terre des cartes en couleurs ou en gris. */
const THUMBNAIL = { width: 112, height: 88, land: '#e2d9bc', greyLand: '#a8a8a4' };
/** Agrandissements qui remplissent la vignette : une bannière entière, ou un emblème seul, plus facile à reconnaître. */
const BANNER_THUMBNAIL_SCALE = 0.56;
const EMBLEM_THUMBNAIL_SCALE = 1.2;

/** Lieu dont les vignettes sont ouvertes ; elles se referment d'elles-mêmes quand on en sélectionne un autre. */
let openPlaceId: string | null = null;

/** Ouvre ou referme les vignettes des armes d'un lieu. */
export function toggleHeraldryGallery(place: MapItem) {
  openPlaceId = openPlaceId === place.id ? null : place.id;
}

/** Dessine une vignette : un fond, puis le dessin autour de son milieu. */
function thumbnailUrl(background: string, drawPicture: (context: CanvasRenderingContext2D) => void): string {
  const canvas = document.createElement('canvas'),
    context = canvas.getContext('2d');
  canvas.width = THUMBNAIL.width;
  canvas.height = THUMBNAIL.height;
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width / 2, canvas.height / 2);
  drawPicture(context);
  return canvas.toDataURL();
}

/** Couleur des armes du lieu. */
const colorOf = (place: MapItem): string => heraldryColorOf(place.t, realmColorAt(place));

/** Vignette d'une bannière à l'emblème du lieu ; un fond nu pour « Aucune » (`designIndex` nul). */
function bannerThumbnailUrl(place: MapItem, designIndex: number | null): string {
  const { land, greyLand } = THUMBNAIL;
  return thumbnailUrl(activeMapStyle.current.mono ? greyLand : land, (context) => {
    if (designIndex === null) return;
    const subject: HeraldrySubject = {
      kind: 'banner',
      designIndex,
      color: colorOf(place),
      placeType: place.t,
      emblemId: place.emblem,
    };
    placeHeraldryImage(context, subject, BANNER_THUMBNAIL_SCALE);
  });
}

/** Vignettes d'un groupe d'emblèmes, sur la couleur du royaume. */
function emblemSwatches(place: MapItem, emblems: Pick<EmblemDesign, 'id' | 'label'>[]): string {
  const chosenId = emblemOf(place.emblem)?.id ?? '',
    background = fieldColorOf(colorOf(place)),
    swatches = emblems.map(({ id, label }) => {
      const imageUrl = thumbnailUrl(background, (context) => {
        context.scale(EMBLEM_THUMBNAIL_SCALE, EMBLEM_THUMBNAIL_SCALE);
        drawLoneEmblem(context, id, place.t);
      });
      return swatchHtml('o-emblem', id, id === chosenId, `<img src="${imageUrl}" alt="">`, label);
    });
  return `<div class="grid">${swatches.join('')}</div>`;
}

/** Les choix de bannière : valeur enregistrée, nom et vignette. */
function bannerChoicesOf(place: MapItem): { value: string; name: string; imageUrl: string }[] {
  const automaticIndex = bannerIndexOf({ ...place, banner: undefined }, realmColorAt(place) !== null);
  return [
    { value: '', name: 'Automatique', imageUrl: bannerThumbnailUrl(place, automaticIndex) },
    { value: NO_BANNER, name: 'Aucune', imageUrl: bannerThumbnailUrl(place, null) },
    ...Array.from({ length: HERALDRY_DESIGN_COUNT }, (_, designIndex) => ({
      value: String(designIndex + 1),
      name: `Modèle ${designIndex + 1}`,
      imageUrl: bannerThumbnailUrl(place, designIndex),
    })),
  ];
}

/** Choix de la bannière plantée près de l'icône. */
function bannerBlockHtml(place: MapItem): string {
  const swatches = bannerChoicesOf(place).map(({ value, name, imageUrl }) =>
    swatchHtml('o-banner', value, value === (place.banner ?? ''), `<img src="${imageUrl}" alt="">`, name),
  );
  return (
    blockHtml('Bannière', `<div class="grid">${swatches.join('')}</div>`) +
    `<p class="help">En automatique, elle flotte sur les capitales, les grandes villes et les châteaux d'un royaume, et sur les lieux à qui vous donnez un emblème.</p>`
  );
}

/** Réglage « Armes du lieu » : le bouton, puis les vignettes s'il est ouvert. */
export function heraldryOptionsHtml(place: MapItem): string {
  const isOpen = openPlaceId === place.id,
    emblemLabel = emblemOf(place.emblem)?.label ?? 'Signe du lieu',
    showsShields = appState.currentMap.icons === 'blason',
    button = `<div class="btns"><button class="btn${isOpen ? ' pri' : ''}" data-act="o-heraldry">${isOpen ? 'Fermer le choix' : `Emblème : ${emblemLabel}`}</button></div>`;
  if (!isOpen) return blockHtml(showsShields ? 'Blason' : 'Bannière et emblème', button);
  return (
    blockHtml(showsShields ? 'Blason' : 'Bannière et emblème', button) +
    (showsShields ? '' : bannerBlockHtml(place)) +
    blockHtml('Emblème', emblemSwatches(place, [{ id: '', label: 'Signe du lieu' }, ...ANIMAL_EMBLEMS])) +
    blockHtml('Figures', emblemSwatches(place, FIGURE_EMBLEMS))
  );
}

/** Marque comme choisies les vignettes d'une action, sans redessiner le panneau : la rangée reste où elle est. */
function markChosenSwatch(act: string, chosenValue: string) {
  for (const button of appState.optionsPanelEl.querySelectorAll(`[data-act=${act}]`))
    button.classList.toggle('on', button.dataset.v === chosenValue);
}

/** Donne un emblème au lieu ('' : le signe du lieu), et le montre aussi sur les vignettes de bannières. */
export function chooseEmblem(place: MapItem, emblemId: string) {
  if (emblemId) place.emblem = emblemId;
  else delete place.emblem;
  markChosenSwatch('o-emblem', emblemId);
  const bannerImages = appState.optionsPanelEl.querySelectorAll('[data-act=o-banner] img');
  bannerChoicesOf(place).forEach(({ imageUrl }, i) => {
    if (bannerImages[i]) bannerImages[i].src = imageUrl;
  });
}

/** Choisit la bannière du lieu ('' : automatique). */
export function chooseBanner(place: MapItem, bannerValue: string) {
  if (bannerValue) place.banner = bannerValue;
  else delete place.banner;
  markChosenSwatch('o-banner', bannerValue);
}
