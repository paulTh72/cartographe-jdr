/**
 * export-dialog.component
 * Fenêtre « Fichier », ouverte depuis la barre du haut : sauvegarder et charger la carte, ses versions,
 * et l'exporter en image ou en version imprimable.
 */
import { ComponentDef } from '../../../core/component.js';
import { openPrint } from '../print-dialog/print-dialog.component.js';
import { openVersions } from '../versions-dialog/versions-dialog.component.js';
import { showOutputDialog } from '../output-dialog/output-dialog.component.js';
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { toPlain } from '../../../models/map-writing.js';
import { exportAllMaps, exportMapForPlayers, exportPNG, exportFileName, saveFile } from '../../../services/export.service.js';
import { currentMapLayout } from '../../../models/layout.model.js';

/** La case « Images avec la légende » est-elle cochée ? */
const exportWithLegend = () => ($('#exLegend') as HTMLInputElement).checked;
/** Ce que contiendra le fichier des joueurs, selon la carte ouverte. */
const playersFileHelp = () =>
  appState.currentMap.fog
    ? 'Sans vos notes, ni rien de ce qui est encore sous le brouillard.'
    : 'Sans vos notes. Cette carte n’a pas de brouillard : ils la verront en entier.';
/** Composant ExportDialogComponent : template + styles + initialisation des interactions. */
export const ExportDialogComponent: ComponentDef = {
  selector: 'app-export-dialog',
  template: `
<div class="ov" id="dMore" hidden>
  <div class="dlg" role="dialog" aria-label="Fichier" style="width:min(400px,100%)">
    <div class="dh"><h2>Fichier</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="menu">
      <button class="btn pri" id="exJson2"><svg class="i" viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/></svg>Sauvegarder la carte (.json)</button>
      <button class="btn" id="exPlayers"><svg class="i" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.6-6 6-6s6 2.4 6 6M16 5.2a3.2 3.2 0 010 5.6M18 14.6c1.9.8 3 2.8 3 5.4"/></svg>Carte pour les joueurs (.json)</button>
      <p class="help" id="exPlayersHelp" style="margin:0"></p>
      <button class="btn" id="exAllMaps"><svg class="i" viewBox="0 0 24 24"><path d="M8 4h9l3 3v9H8zM4 8v12h12M11 4v4h5V4"/></svg>Exporter toutes mes cartes (.json)</button>
      <button class="btn" id="impBtn2"><svg class="i" viewBox="0 0 24 24"><path d="M12 15V4M7 9l5-5 5 5M5 20h14"/></svg>Charger un fichier (.json)</button>
      <button class="btn" id="verBtn"><svg class="i" viewBox="0 0 24 24"><path d="M12 8v4l3 2"/><path d="M3.5 12a8.5 8.5 0 101.7-5.1M3 4v4h4"/></svg>Versions de la carte (avant / après…)</button>
      <label class="chk" style="margin-top:6px"><input type="checkbox" id="exLegend">Images avec la légende</label>
      <button class="btn" id="exPng"><svg class="i" viewBox="0 0 24 24"><path d="M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4"/></svg>Image PNG (écran, partage)</button>
      <button class="btn" id="exPngHD"><svg class="i" viewBox="0 0 24 24"><path d="M4 5h16v14H4zM8 9v6M8 12h3M11 9v6M14 9h1.5a3 3 0 010 6H14z"/></svg>Image PNG haute définition (impression A3 et plus)</button>
      <button class="btn" id="prBtn"><svg class="i" viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg>Version imprimable : poster A4 + index des lieux (PDF)</button>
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
        j = JSON.stringify({
          app: 'cartographe',
          version: 2,
          ...toPlain(appState.currentMap),
          linked: kids.map(toPlain),
        });
      $('#dMore').hidden = true;
      saveFile(exportFileName('json'), j, () => showOutputDialog(null, j));
    };
    $('#exPlayers').onclick = () => {
      $('#dMore').hidden = true;
      exportMapForPlayers();
    };
    $('#exAllMaps').onclick = () => {
      $('#dMore').hidden = true;
      exportAllMaps();
    };
    $('#moreBtn').onclick = () => {
      ($('#exLegend') as HTMLInputElement).checked = !!currentMapLayout().legend;
      $('#exPlayersHelp').textContent = playersFileHelp();
      $('#dMore').hidden = false;
    };
    $('#prBtn').onclick = () => {
      $('#dMore').hidden = true;
      openPrint();
    };
    $('#verBtn').onclick = () => {
      $('#dMore').hidden = true;
      openVersions();
    };
    $('#exPngHD').onclick = () => exportPNG(true, exportWithLegend());
  },
};
