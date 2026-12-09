/**
 * selection-bar.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../core/component.js';
import { delSel, dupSel } from '../panel/panel.component.js';
import { state } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { assetDef } from '../../drawing/assets.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from '../../models/path.model.js';
import { pushUndo } from '../../services/history.service.js';
import { requestRedraw } from '../../services/scene.service.js';
import { markModified } from '../../services/storage.service.js';
import { SETTLE } from '../../models/asset.model.js';
import { cityFor } from '../../services/region.service.js';
import { openMap } from '../../services/maps.service.js';

export function syncSelBar() {
  const on = !!(state.selection && !state.presenting && state.map);
  const key = on
    ? state.selection.k === 'obj'
      ? state.selection.o.id
      : state.selection.k === 'multi'
        ? 'm' + state.selection.list.length + (state.selection.list[0] ? state.selection.list[0].id : '')
        : state.selection.p.id
    : '';
  if (key === state.selectionBarKey) return;
  state.selectionBarKey = key;
  $('#selBar').hidden = !on;
  if (on && state.selection.k === 'multi') {
    $('#sbRotL').hidden = $('#sbRotR').hidden = true;
    $('#sbCity').hidden = true;
    $('#sbName').textContent = state.selection.list.length + ' élément' + (state.selection.list.length > 1 ? 's' : '');
    $('#sbDup').hidden = !state.selection.list.length;
    $('#sbVar').hidden = !state.selection.list.length;
    return;
  }
  if (on) {
    const nm2 =
      state.selection.k === 'obj'
        ? state.selection.o.t === 'text'
          ? state.selection.o.text
          : state.selection.o.label || assetDef(state.selection.o.t).n
        : ((state.map.kind === 'world' ? WORLD_PATH_TYPES : CITY_PATH_TYPES)[state.selection.p.t] || { n: 'Tracé' }).n;
    $('#sbName').textContent = nm2;
    $('#sbDup').hidden = state.selection.k !== 'obj';
    $('#sbVar').hidden = state.selection.k !== 'obj' || state.selection.o.t === 'text';
  }
  const rot = on && state.selection.k === 'obj';
  const city = rot && state.map.kind === 'world' && SETTLE.includes(state.selection.o.t);
  $('#sbCity').hidden = !city;
  if (city) $('#sbCity').querySelector('b').textContent = state.selection.o.link && state.maps.find((x) => x.id === state.selection.o.link) ? 'Ouvrir le plan' : 'Plan de ville';
  $('#sbRotL').hidden = !rot;
  $('#sbRotR').hidden = !rot;
}

/** Composant SelectionBarComponent : initialisation des interactions. */
export const SelectionBarComponent: ComponentDef = {
  selector: null,
  template: null,
  styles: null,
  init(): void {
    $('#sbDel').onclick = () => delSel();
    $('#sbVar').onclick = () => {
      if (state.selection && state.selection.k === 'obj' && state.selection.o.t !== 'text') {
        pushUndo();
        state.selection.o.v = Math.random();
        markModified();
        requestRedraw();
      } else if (state.selection && state.selection.k === 'multi') {
        pushUndo();
        for (const o of state.selection.list) if (o.t !== 'text') o.v = Math.random();
        markModified();
        requestRedraw();
      }
    };
    $('#sbDup').onclick = () => dupSel();
    /** Plan de ville : ouvre le plan relié, ou le génère. */
    $('#sbCity').onclick = () => {
      if (!state.selection || state.selection.k !== 'obj') return;
      const o = state.selection.o,
        c = o.link && state.maps.find((x) => x.id === o.link);
      if (c) openMap(c);
      else cityFor(o);
    };
    /** Tourne l'élément sélectionné par pas de 15°. */
    const turn = (deg) => {
      if (!state.selection || state.selection.k !== 'obj') return;
      pushUndo();
      const step = (15 * Math.PI) / 180,
        r = (state.selection.o.r || 0) + (deg > 0 ? step : -step);
      state.selection.o.r = Math.round(r / step) * step;
      markModified();
      requestRedraw();
      // le curseur « Rotation » du panneau suit
      const inp = document.querySelector('[data-act="o-rot"]') as HTMLInputElement | null;
      if (inp) {
        let d = Math.round((state.selection.o.r * 180) / Math.PI);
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
