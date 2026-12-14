/**
 * export-dialog.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../../core/component.js';
import { openPrint } from '../print-dialog/print-dialog.component.js';
import { openVersions } from '../versions-dialog/versions-dialog.component.js';
import { openLayoutDialog } from '../layout-dialog/layout-dialog.component.js';
import { showOutputDialog } from '../output-dialog/output-dialog.component.js';
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { toolOptions } from '../../../models/editor.model.js';
import { LAYERS } from '../../../models/layers.model.js';
import { toPlain } from '../../../models/map.model.js';
import { exportPNG, exportFileName, saveFile } from '../../../services/export.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { renderRegion } from '../../../services/terrain-render.service.js';
import { toast } from '../../../shared/toast.service.js';
import { currentMapLayout } from '../../../models/layout.model.js';

/** La case « Images avec la légende » est-elle cochée ? */
const exportWithLegend = () => ($('#exLegend') as HTMLInputElement).checked;
/** Composant ExportDialogComponent : template + styles + initialisation des interactions. */
export const ExportDialogComponent: ComponentDef = {
  selector: 'app-export-dialog',
  template: `
<div class="ov" id="dMore" hidden>
  <div class="dlg" role="dialog" aria-label="Exporter" style="width:min(400px,100%)">
    <div class="dh"><h2>Sauvegarder et exporter</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="menu">
      <button class="btn pri" id="exJson2"><svg class="i" viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/></svg>Sauvegarder la carte (.json)</button>
      <button class="btn" id="impBtn2"><svg class="i" viewBox="0 0 24 24"><path d="M12 15V4M7 9l5-5 5 5M5 20h14"/></svg>Charger une carte (.json)</button>
      <button class="btn" id="verBtn"><svg class="i" viewBox="0 0 24 24"><path d="M12 8v4l3 2"/><path d="M3.5 12a8.5 8.5 0 101.7-5.1M3 4v4h4"/></svg>Versions de la carte (avant / après…)</button>
      <button class="btn" id="layBtn"><svg class="i" viewBox="0 0 24 24"><path d="M3 3h18v18H3zM6 6h7v4H6zM6 17h6M15 14h3v4h-3"/></svg>Mise en page : cadre, titre, échelle, légende, papier</button>
      <label class="chk" style="margin-top:6px"><input type="checkbox" id="exLegend">Images avec la légende</label>
      <button class="btn" id="exPng"><svg class="i" viewBox="0 0 24 24"><path d="M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4"/></svg>Image PNG (écran, partage)</button>
      <button class="btn" id="exPngHD"><svg class="i" viewBox="0 0 24 24"><path d="M4 5h16v14H4zM8 9v6M8 12h3M11 9v6M14 9h1.5a3 3 0 010 6H14z"/></svg>Image PNG haute définition (impression A3 et plus)</button>
      <button class="btn" id="prBtn"><svg class="i" viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg>Version imprimable : poster A4 + index des lieux (PDF)</button>
      <p class="lab" style="margin:10px 0 0">Calques affichés</p>
      <div id="layersBox" class="stack" style="gap:2px"></div>
      <button class="btn" id="gridM"><svg class="i" viewBox="0 0 24 24"><path d="M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/></svg>Afficher ou masquer la grille</button>
    </div>
  </div>
</div>
`,
  styles: null,
  init(): void {
    $('#exPng').onclick = () => exportPNG(false, exportWithLegend());
    $('#impBtn2').onclick = () => {
      $('#dMore').hidden = true;
      $('#impFile').click();
    };
    $('#exJson2').onclick = () => {
      const kids = appState.savedMaps.filter((x) => x.parent === appState.currentMap.id),
        j = JSON.stringify({ app: 'cartographe', version: 2, ...toPlain(appState.currentMap), linked: kids.map(toPlain) });
      $('#dMore').hidden = true;
      saveFile(exportFileName('json'), j, () => showOutputDialog(null, j));
    };
    $('#moreBtn').onclick = () => {
      $('#layersBox').innerHTML = LAYERS.map(
        ([k2, l]) =>
          `<label class="chk"><input type="checkbox" data-layer="${k2}" ${toolOptions.hiddenLayers[k2] ? '' : 'checked'}>${l}</label>`,
      ).join('');
      ($('#exLegend') as HTMLInputElement).checked = !!currentMapLayout().legend;
      $('#dMore').hidden = false;
    };
    $('#layersBox').addEventListener('change', (e) => {
      const k2 = e.target.dataset.layer;
      if (!k2) return;
      toolOptions.hiddenLayers[k2] = !e.target.checked;
      if (k2 === 'details' || k2 === 'quartiers' || k2 === 'royaumes') renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
      appState.selectedItem = null;
      requestMapRedraw();
      toast(e.target.checked ? 'Calque affiché' : 'Calque masqué (il revient au rechargement)');
    });
    $('#prBtn').onclick = () => {
      $('#dMore').hidden = true;
      openPrint();
    };
    $('#verBtn').onclick = () => {
      $('#dMore').hidden = true;
      openVersions();
    };
    $('#layBtn').onclick = () => {
      $('#dMore').hidden = true;
      openLayoutDialog();
    };
    $('#exPngHD').onclick = () => exportPNG(true, exportWithLegend());
    $('#gridM').onclick = () => {
      toolOptions.showGrid = !toolOptions.showGrid;
      $('#gridBtn').setAttribute('aria-pressed', toolOptions.showGrid);
      $('#dMore').hidden = true;
      requestMapRedraw();
    };
  },
};
