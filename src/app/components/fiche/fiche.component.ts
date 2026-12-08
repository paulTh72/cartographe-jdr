/**
 * fiche.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../core/component.js';
import { setPresent } from '../header/header.component.js';
import { chipAsset } from '../panel/chips.js';
import { panel } from '../panel/panel.component.js';
import { setTool } from '../toolbar/toolbar.component.js';
import { st } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { defOf } from '../../drawing/assets.js';
import { openMap } from '../../services/maps.service.js';
import { req } from '../../services/scene.service.js';
import { clampS, fit } from '../../services/view.service.js';

export function showFiche(o) {
  const d = defOf(o.t);
  st.ficheObj = o;
  $('#fImg').src = chipAsset(o.t);
  $('#fName').textContent = o.label || d.n;
  $('#fType').textContent = d.n;
  const n = $('#fNote');
  n.textContent = o.note || 'Pas encore de notes sur ce lieu.';
  n.classList.toggle('empty', !o.note);
  const lk = o.link && st.maps.find((x) => x.id === o.link);
  $('#fCity').hidden = !lk;
  $('#fiche').hidden = false;
}

export function hideFiche() {
  $('#fiche').hidden = true;
  st.ficheObj = null;
}

export function focusObj(o) {
  st.view.s = clampS(Math.max(st.view.s, st.M.kind === 'world' ? 1.5 : 1.1));
  st.view.x = st.cv.clientWidth / 2 - o.x * st.view.s;
  st.view.y = st.cv.clientHeight / 2 - o.y * st.view.s;
  if (st.present) {
    if (o.t !== 'text') showFiche(o);
  } else {
    setTool('main');
    st.sel = { k: 'obj', o };
    panel();
  }
  req();
}

/** Composant FicheComponent : initialisation des interactions. */
export const FicheComponent: ComponentDef = {
  selector: null,
  template: null,
  styles: null,
  init(): void {
    $('#fClose').onclick = hideFiche;
    $('#fCity').onclick = () => {
      const c = st.ficheObj && st.maps.find((x) => x.id === st.ficheObj.link);
      if (c) {
        openMap(c);
        setTimeout(fit, 40);
      }
    };
    $('#fEdit').onclick = () => {
      const o = st.ficheObj;
      hideFiche();
      if (st.present) setPresent(false);
      setTimeout(() => {
        setTool('main');
        st.sel = { k: 'obj', o };
        panel();
        req();
      }, 40);
    };
  },
};
