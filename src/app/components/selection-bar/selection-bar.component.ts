/**
 * selection-bar.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../core/component.js';
import { deleteSelection, duplicateSelection } from '../panel/panel.component.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { assetDefinition } from '../../drawing/assets.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from '../../models/path.model.js';
import { pushUndo } from '../../services/history.service.js';
import { requestMapRedraw } from '../../services/scene.service.js';
import { markMapModified } from '../../services/storage.service.js';
import { SETTLE } from '../../models/asset.model.js';
import { cityMapOf } from '../../services/region.service.js';
import { openMap } from '../../services/maps.service.js';

export function updateSelectionBar() {
  const on = !!(appState.selectedItem && !appState.presentationMode && appState.currentMap);
  const key = on
    ? appState.selectedItem.k === 'obj'
      ? appState.selectedItem.o.id
      : appState.selectedItem.k === 'multi'
        ? 'm' + appState.selectedItem.list.length + (appState.selectedItem.list[0] ? appState.selectedItem.list[0].id : '')
        : appState.selectedItem.p.id
    : '';
  if (key === appState.selectionBarKey) return;
  appState.selectionBarKey = key;
  $('#selBar').hidden = !on;
  if (on && appState.selectedItem.k === 'multi') {
    $('#sbRotL').hidden = $('#sbRotR').hidden = true;
    $('#sbCity').hidden = true;
    $('#sbName').textContent = appState.selectedItem.list.length + ' élément' + (appState.selectedItem.list.length > 1 ? 's' : '');
    $('#sbDup').hidden = !appState.selectedItem.list.length;
    $('#sbVar').hidden = !appState.selectedItem.list.length;
    return;
  }
  if (on) {
    const nm2 =
      appState.selectedItem.k === 'obj'
        ? appState.selectedItem.o.t === 'text'
          ? appState.selectedItem.o.text
          : appState.selectedItem.o.label || assetDefinition(appState.selectedItem.o.t).n
        : ((appState.currentMap.kind === 'world' ? WORLD_PATH_TYPES : CITY_PATH_TYPES)[appState.selectedItem.p.t] || { n: 'Tracé' }).n;
    $('#sbName').textContent = nm2;
    $('#sbDup').hidden = appState.selectedItem.k !== 'obj';
    $('#sbVar').hidden = appState.selectedItem.k !== 'obj' || appState.selectedItem.o.t === 'text';
  }
  const rot = on && appState.selectedItem.k === 'obj';
  const city = rot && appState.currentMap.kind === 'world' && SETTLE.includes(appState.selectedItem.o.t);
  $('#sbCity').hidden = !city;
  if (city) $('#sbCity').querySelector('b').textContent = appState.selectedItem.o.link && appState.savedMaps.find((x) => x.id === appState.selectedItem.o.link) ? 'Ouvrir le plan' : 'Plan de ville';
  $('#sbRotL').hidden = !rot;
  $('#sbRotR').hidden = !rot;
}

/** Composant SelectionBarComponent : initialisation des interactions. */
export const SelectionBarComponent: ComponentDef = {
  selector: null,
  template: null,
  styles: null,
  init(): void {
    $('#sbDel').onclick = () => deleteSelection();
    $('#sbVar').onclick = () => {
      if (appState.selectedItem && appState.selectedItem.k === 'obj' && appState.selectedItem.o.t !== 'text') {
        pushUndo();
        appState.selectedItem.o.v = Math.random();
        markMapModified();
        requestMapRedraw();
      } else if (appState.selectedItem && appState.selectedItem.k === 'multi') {
        pushUndo();
        for (const o of appState.selectedItem.list) if (o.t !== 'text') o.v = Math.random();
        markMapModified();
        requestMapRedraw();
      }
    };
    $('#sbDup').onclick = () => duplicateSelection();
    /** Plan de ville : ouvre le plan relié, ou le génère. */
    $('#sbCity').onclick = () => {
      if (!appState.selectedItem || appState.selectedItem.k !== 'obj') return;
      const o = appState.selectedItem.o,
        c = o.link && appState.savedMaps.find((x) => x.id === o.link);
      if (c) openMap(c);
      else cityMapOf(o);
    };
    /** Tourne l'élément sélectionné par pas de 15°. */
    const turn = (deg) => {
      if (!appState.selectedItem || appState.selectedItem.k !== 'obj') return;
      pushUndo();
      const step = (15 * Math.PI) / 180,
        r = (appState.selectedItem.o.r || 0) + (deg > 0 ? step : -step);
      appState.selectedItem.o.r = Math.round(r / step) * step;
      markMapModified();
      requestMapRedraw();
      // le curseur « Rotation » du panneau suit
      const inp = document.querySelector('[data-act="o-rot"]') as HTMLInputElement | null;
      if (inp) {
        let d = Math.round((appState.selectedItem.o.r * 180) / Math.PI);
        d = ((((d + 180) % 360) + 360) % 360) - 180;
        inp.value = String(d);
        const out = inp.parentElement && inp.parentElement.querySelector('output');
        if (out) out.textContent = d + '°';
      }
    };
    $('#sbRotL').onclick = () => turn(-1);
    $('#sbRotR').onclick = () => turn(1);
  },
};
