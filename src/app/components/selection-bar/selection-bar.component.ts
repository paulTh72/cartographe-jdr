/**
 * selection-bar.component
 * Barre d'actions de la sélection, en bas de la carte, sur téléphone seulement : le panneau y est trop petit
 * pour montrer les actions. Sur ordinateur, les actions sont en haut du panneau de droite.
 */
import { ComponentDef } from '../../core/component.js';
import {
  deleteSelection,
  duplicateSelection,
  mirrorSelectedItem,
  turnSelectedItem,
} from '../panel/panel-actions/selection-actions.js';
import { toggleAspectGallery } from '../panel/tool-options/aspect-gallery.js';
import { renderOptionsPanel } from '../panel/panel.component.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { assetDefinition } from '../../drawing/assets.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from '../../models/path.model.js';
import { pushUndo } from '../../services/history.service.js';
import { requestMapRedraw } from '../../services/scene.service.js';
import { markMapModified } from '../../services/storage.service.js';
import { SETTLE } from '../../models/asset.model.js';
import { createCityMapOf } from '../../services/region.service.js';
import { openMapBehindLoadingScreen } from '../../services/maps.service.js';
import { changeItemAspect } from '../../services/item-aspect.service.js';
import { canBeMirrored } from '../../drawing/mirror.drawing.js';

/** Montre la barre selon la sélection ; quand la sélection change sous un autre outil que Choisir, le panneau la suit. */
export function updateSelectionBar() {
  const on = !!(appState.selectedItem && !appState.presentationMode && appState.currentMap);
  const key = on
    ? appState.selectedItem.kind === 'obj'
      ? appState.selectedItem.item.id
      : appState.selectedItem.kind === 'multi'
        ? 'm' +
          appState.selectedItem.items.length +
          (appState.selectedItem.items[0] ? appState.selectedItem.items[0].id : '')
        : appState.selectedItem.path.id
    : '';
  if (key === appState.selectionBarKey) return;
  appState.selectionBarKey = key;
  // l'outil Choisir redessine déjà le panneau ; les autres outils (Placer…) peuvent aussi sélectionner
  if (appState.activeTool !== 'main') renderOptionsPanel();
  $('#selBar').hidden = !on;
  if (on && appState.selectedItem.kind === 'multi') {
    $('#sbRotL').hidden = $('#sbRotR').hidden = $('#sbMirror').hidden = true;
    $('#sbCity').hidden = true;
    $('#sbName').textContent =
      appState.selectedItem.items.length + ' élément' + (appState.selectedItem.items.length > 1 ? 's' : '');
    $('#sbDup').hidden = !appState.selectedItem.items.length;
    $('#sbVar').hidden = !appState.selectedItem.items.length;
    return;
  }
  if (on) {
    const nm2 =
      appState.selectedItem.kind === 'obj'
        ? appState.selectedItem.item.t === 'text'
          ? appState.selectedItem.item.text
          : appState.selectedItem.item.label || assetDefinition(appState.selectedItem.item.t).n
        : (
            (appState.currentMap.kind === 'world' ? WORLD_PATH_TYPES : CITY_PATH_TYPES)[
              appState.selectedItem.path.t
            ] || { n: 'Tracé' }
          ).n;
    $('#sbName').textContent = nm2;
    $('#sbDup').hidden = appState.selectedItem.kind !== 'obj';
    $('#sbVar').hidden = appState.selectedItem.kind !== 'obj' || appState.selectedItem.item.t === 'text';
  }
  const rot = on && appState.selectedItem.kind === 'obj';
  const city = rot && appState.currentMap.kind === 'world' && SETTLE.includes(appState.selectedItem.item.t);
  $('#sbCity').hidden = !city;
  if (city)
    $('#sbCity').querySelector('b').textContent =
      appState.selectedItem.item.link && appState.savedMaps.find((x) => x.id === appState.selectedItem.item.link)
        ? 'Ouvrir le plan'
        : 'Plan de ville';
  $('#sbRotL').hidden = !rot;
  $('#sbRotR').hidden = !rot;
  $('#sbMirror').hidden = !rot || !canBeMirrored(appState.selectedItem.item);
}

/** Composant SelectionBarComponent : initialisation des interactions. */
export const SelectionBarComponent: ComponentDef = {
  selector: null,
  template: null,
  styles: null,
  init(): void {
    $('#sbDel').onclick = () => deleteSelection();
    $('#sbVar').onclick = () => {
      if (appState.selectedItem && appState.selectedItem.kind === 'obj' && appState.selectedItem.item.t !== 'text') {
        toggleAspectGallery(appState.selectedItem.item);
        // la galerie s'ouvre en haut du panneau : on le déplie s'il était replié
        $('#panel').classList.remove('min');
        renderOptionsPanel();
        $('#panel').scrollTop = 0;
      } else if (appState.selectedItem && appState.selectedItem.kind === 'multi') {
        pushUndo();
        for (const o of appState.selectedItem.items) changeItemAspect(o);
        markMapModified();
        requestMapRedraw();
      }
    };
    $('#sbDup').onclick = () => duplicateSelection();
    /** Plan de ville : ouvre le plan relié, ou le génère. */
    $('#sbCity').onclick = () => {
      if (!appState.selectedItem || appState.selectedItem.kind !== 'obj') return;
      const o = appState.selectedItem.item,
        c = o.link && appState.savedMaps.find((x) => x.id === o.link);
      if (c) openMapBehindLoadingScreen(c);
      else createCityMapOf(o);
    };
    $('#sbRotL').onclick = () => {
      turnSelectedItem(-1);
      renderOptionsPanel();
    };
    $('#sbRotR').onclick = () => {
      turnSelectedItem(1);
      renderOptionsPanel();
    };
    $('#sbMirror').onclick = () => mirrorSelectedItem();
  },
};
