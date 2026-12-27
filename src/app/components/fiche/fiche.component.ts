/**
 * fiche.component
 * Fiche d'un lieu touché en mode Présenter. Les joueurs regardent l'écran : la note secrète du MJ n'y est jamais.
 */
import { ComponentDef } from '../../core/component.js';
import { setPresent } from '../header/header.component.js';
import { assetChipHtml } from '../panel/chips.js';
import { renderOptionsPanel } from '../panel/panel.component.js';
import { toolOptions } from '../../models/editor.model.js';
import { setPlaying, setTool } from '../toolbar/toolbar.component.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { assetDefinition } from '../../drawing/assets.js';
import { openMapBehindLoadingScreen } from '../../services/maps.service.js';
import { requestMapRedraw } from '../../services/scene.service.js';
import { clampZoom, fitView } from '../../services/view.service.js';

/** Montre la fiche du lieu `o`, avec la note écrite pour les joueurs s'il en a une. */
export function showFiche(o) {
  const d = assetDefinition(o.t);
  appState.ficheTarget = o;
  $('#fImg').src = assetChipHtml(o.t);
  $('#fName').textContent = o.label || d.n;
  $('#fType').textContent = d.n;
  const n = $('#fNote');
  n.textContent = o.playerNote || '';
  n.hidden = !o.playerNote;
  const lk = o.link && appState.savedMaps.find((x) => x.id === o.link);
  $('#fCity').hidden = !lk;
  $('#fiche').hidden = false;
}

export function hideFiche() {
  $('#fiche').hidden = true;
  appState.ficheTarget = null;
}

export function focusOnItem(o) {
  appState.viewport.s = clampZoom(Math.max(appState.viewport.s, appState.currentMap.kind === 'world' ? 1.5 : 1.1));
  appState.viewport.x = appState.canvas.clientWidth / 2 - o.x * appState.viewport.s;
  appState.viewport.y = appState.canvas.clientHeight / 2 - o.y * appState.viewport.s;
  if (appState.presentationMode) {
    if (o.t !== 'text') showFiche(o);
  } else {
    setTool('main');
    appState.selectedItem = { kind: 'obj', item: o };
    renderOptionsPanel();
  }
  requestMapRedraw();
}

/** Composant FicheComponent : initialisation des interactions. */
export const FicheComponent: ComponentDef = {
  selector: null,
  template: null,
  styles: null,
  init(): void {
    $('#fClose').onclick = hideFiche;
    $('#fCity').onclick = () => {
      const c = appState.ficheTarget && appState.savedMaps.find((x) => x.id === appState.ficheTarget.link);
      if (c) {
        openMapBehindLoadingScreen(c, () => setTimeout(fitView, 40));
      }
    };
    $('#fEdit').onclick = () => {
      const o = appState.ficheTarget;
      hideFiche();
      if (appState.presentationMode) setPresent(false);
      setTimeout(() => {
        if (toolOptions.isPlaying) setPlaying(false);
        setTool('main');
        appState.selectedItem = { kind: 'obj', item: o };
        renderOptionsPanel();
        requestMapRedraw();
      }, 40);
    };
  },
};
