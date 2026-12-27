/**
 * back-button
 * Le bouton Retour (d'Android ou du navigateur) ferme ce qui est ouvert par-dessus la carte, au lieu de quitter
 * l'application : une fenêtre, un menu, la fiche d'un lieu ou la présentation.
 *
 * Le navigateur ne prévient pas avant un retour : il remonte d'une page dans l'historique. On y ajoute donc une page
 * par élément ouvert, et on l'enlève quand l'élément se ferme autrement (croix, choix d'une carte…).
 */
import { $ } from '../core/utils/dom.util.js';
import { appState } from '../core/state.js';
import { hideFiche } from './fiche/fiche.component.js';
import { setPresent } from './header/header.component.js';

/** Ce qui s'ouvre et se ferme avec l'attribut « hidden » : fenêtres, menus « ⋮ » et Affichage, menu Plus, fiche d'un lieu. */
const HIDEABLE_LAYERS = '.ov, #actionsMenu, #displayMenu, #toolPop, #fiche';

/** Pages ajoutées à l'historique du navigateur : une par élément ouvert. */
let addedPageCount = 0;

/** Vrai entre le moment où l'on enlève des pages et celui où le navigateur l'a fait. */
let isRemovingPages = false;

/** Fenêtres, menus et fiche ouverts, dans l'ordre de la page. */
const openLayers = () => [...document.querySelectorAll<HTMLElement>(HIDEABLE_LAYERS)].filter((layer) => !layer.hidden);

/** Nombre d'éléments ouverts par-dessus la carte ; la présentation compte pour un. */
const openLayerCount = () => openLayers().length + (appState.presentationMode ? 1 : 0);

/** Met l'historique du navigateur d'accord avec ce qui est ouvert. */
function matchHistoryToLayers() {
  if (isRemovingPages) return;
  const layerCount = openLayerCount();
  while (addedPageCount < layerCount) history.pushState({ openLayerCount: ++addedPageCount }, '');
  if (addedPageCount > layerCount) {
    isRemovingPages = true;
    history.go(layerCount - addedPageCount);
  }
}

/** Ferme l'élément du dessus : la présentation est toujours dessous. */
function closeTopLayer() {
  const layer = openLayers().pop();
  if (!layer) return setPresent(false);
  if (layer === $('#fiche')) return hideFiche();
  layer.hidden = true;
  if (layer === $('#displayMenu')) $('#displayBtn').setAttribute('aria-expanded', 'false');
  if (layer === $('#actionsMenu')) $('#actionsBtn').setAttribute('aria-expanded', 'false');
}

/** L'historique a bougé : par nous, ou parce que l'utilisateur a touché Retour. */
function onHistoryMoved(event: PopStateEvent) {
  addedPageCount = event.state?.openLayerCount ?? 0;
  if (isRemovingPages) isRemovingPages = false;
  else while (openLayerCount() > addedPageCount) closeTopLayer();
  matchHistoryToLayers();
}

/** Branche le bouton Retour ; à appeler quand toute la page est en place. */
export function listenToBackButton() {
  // après un rechargement, les pages ajoutées avant sont encore dans l'historique
  addedPageCount = history.state?.openLayerCount ?? 0;
  window.addEventListener('popstate', onHistoryMoved);
  const layerObserver = new MutationObserver(matchHistoryToLayers);
  document
    .querySelectorAll(HIDEABLE_LAYERS)
    .forEach((layer) => layerObserver.observe(layer, { attributes: true, attributeFilter: ['hidden'] }));
  layerObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  matchHistoryToLayers();
}
