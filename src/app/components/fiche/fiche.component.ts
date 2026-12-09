/**
 * fiche.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../core/component.js';
import { setPresent } from '../header/header.component.js';
import { chipAsset } from '../panel/chips.js';
import { panel } from '../panel/panel.component.js';
import { setTool } from '../toolbar/toolbar.component.js';
import { state } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { assetDef } from '../../drawing/assets.js';
import { openMap } from '../../services/maps.service.js';
import { requestRedraw } from '../../services/scene.service.js';
import { clampZoom, fitView } from '../../services/view.service.js';

export function showFiche(o) {
  const d = assetDef(o.t);
  state.ficheTarget = o;
  $('#fImg').src = chipAsset(o.t);
  $('#fName').textContent = o.label || d.n;
  $('#fType').textContent = d.n;
  const n = $('#fNote');
  n.textContent = o.note || 'Pas encore de notes sur ce lieu.';
  n.classList.toggle('empty', !o.note);
  const lk = o.link && state.maps.find((x) => x.id === o.link);
  $('#fCity').hidden = !lk;
  $('#fiche').hidden = false;
}

export function hideFiche() {
  $('#fiche').hidden = true;
  state.ficheTarget = null;
}

export function focusObj(o) {
  state.view.s = clampZoom(Math.max(state.view.s, state.map.kind === 'world' ? 1.5 : 1.1));
  state.view.x = state.canvas.clientWidth / 2 - o.x * state.view.s;
  state.view.y = state.canvas.clientHeight / 2 - o.y * state.view.s;
  if (state.presenting) {
    if (o.t !== 'text') showFiche(o);
  } else {
    setTool('main');
    state.selection = { k: 'obj', o };
    panel();
  }
  requestRedraw();
}

/** Composant FicheComponent : initialisation des interactions. */
export const FicheComponent: ComponentDef = {
  selector: null,
  template: null,
  styles: null,
  init(): void {
    $('#fClose').onclick = hideFiche;
    $('#fCity').onclick = () => {
      const c = state.ficheTarget && state.maps.find((x) => x.id === state.ficheTarget.link);
      if (c) {
        openMap(c);
        setTimeout(fitView, 40);
      }
    };
    $('#fEdit').onclick = () => {
      const o = state.ficheTarget;
      hideFiche();
      if (state.presenting) setPresent(false);
      setTimeout(() => {
        setTool('main');
        state.selection = { k: 'obj', o };
        panel();
        requestRedraw();
      }, 40);
    };
  },
};
