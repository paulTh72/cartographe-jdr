/**
 * selection-bar.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../core/component.js';
import { delSel, dupSel } from '../panel/panel.component.js';
import { st } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { defOf } from '../../drawing/assets.js';
import { PC, PW } from '../../models/path.model.js';
import { pushUndo } from '../../services/history.service.js';
import { req } from '../../services/scene.service.js';
import { touch } from '../../services/storage.service.js';
import { SETTLE } from '../../models/asset.model.js';
import { cityFor } from '../../services/region.service.js';
import { openMap } from '../../services/maps.service.js';

export function syncSelBar() {
  const on = !!(st.sel && !st.present && st.M);
  const key = on
    ? st.sel.k === 'obj'
      ? st.sel.o.id
      : st.sel.k === 'multi'
        ? 'm' + st.sel.list.length + (st.sel.list[0] ? st.sel.list[0].id : '')
        : st.sel.p.id
    : '';
  if (key === st.sbShown) return;
  st.sbShown = key;
  $('#selBar').hidden = !on;
  if (on && st.sel.k === 'multi') {
    $('#sbRotL').hidden = $('#sbRotR').hidden = true;
    $('#sbCity').hidden = true;
    $('#sbName').textContent = st.sel.list.length + ' élément' + (st.sel.list.length > 1 ? 's' : '');
    $('#sbDup').hidden = !st.sel.list.length;
    $('#sbVar').hidden = !st.sel.list.length;
    return;
  }
  if (on) {
    const nm2 =
      st.sel.k === 'obj'
        ? st.sel.o.t === 'text'
          ? st.sel.o.text
          : st.sel.o.label || defOf(st.sel.o.t).n
        : ((st.M.kind === 'world' ? PW : PC)[st.sel.p.t] || { n: 'Tracé' }).n;
    $('#sbName').textContent = nm2;
    $('#sbDup').hidden = st.sel.k !== 'obj';
    $('#sbVar').hidden = st.sel.k !== 'obj' || st.sel.o.t === 'text';
  }
  const rot = on && st.sel.k === 'obj';
  const city = rot && st.M.kind === 'world' && SETTLE.includes(st.sel.o.t);
  $('#sbCity').hidden = !city;
  if (city) $('#sbCity').querySelector('b').textContent = st.sel.o.link && st.maps.find((x) => x.id === st.sel.o.link) ? 'Ouvrir le plan' : 'Plan de ville';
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
      if (st.sel && st.sel.k === 'obj' && st.sel.o.t !== 'text') {
        pushUndo();
        st.sel.o.v = Math.random();
        touch();
        req();
      } else if (st.sel && st.sel.k === 'multi') {
        pushUndo();
        for (const o of st.sel.list) if (o.t !== 'text') o.v = Math.random();
        touch();
        req();
      }
    };
    $('#sbDup').onclick = () => dupSel();
    /** Plan de ville : ouvre le plan relié, ou le génère. */
    $('#sbCity').onclick = () => {
      if (!st.sel || st.sel.k !== 'obj') return;
      const o = st.sel.o,
        c = o.link && st.maps.find((x) => x.id === o.link);
      if (c) openMap(c);
      else cityFor(o);
    };
    /** Tourne l'élément sélectionné par pas de 15°. */
    const turn = (deg) => {
      if (!st.sel || st.sel.k !== 'obj') return;
      pushUndo();
      const step = (15 * Math.PI) / 180,
        r = (st.sel.o.r || 0) + (deg > 0 ? step : -step);
      st.sel.o.r = Math.round(r / step) * step;
      touch();
      req();
      // le curseur « Rotation » du panneau suit
      const inp = document.querySelector('[data-act="o-rot"]') as HTMLInputElement | null;
      if (inp) {
        let d = Math.round((st.sel.o.r * 180) / Math.PI);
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
