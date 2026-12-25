/**
 * print-dialog.component
 * Version imprimable : poster en pages A4 et index des lieux, en un PDF.
 */
import { ComponentDef } from '../../../core/component.js';
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { currentMapLayout } from '../../../models/layout.model.js';
import { exportPrint, posterPlan } from '../../../services/print.service.js';
import { runBehindLoadingScreen } from '../../../shared/loading-screen.service.js';
import { toast } from '../../../shared/toast.service.js';

const cfg = { cols: 2, index: true, playerNotes: true, secretNotes: false, legend: false };

function summary() {
  const P = posterPlan(cfg.cols),
    n = P.cols * P.rows,
    named = appState.currentMap.objs.filter((o) => o.t !== 'text' && (o.label || '').trim()).length;
  $('#prSum').innerHTML =
    `Poster de <b>${P.cols} × ${P.rows} = ${n} page${n > 1 ? 's' : ''} A4</b> en ${P.land ? 'paysage' : 'portrait'}, soit environ <b>${P.cmW} × ${P.cmH} cm</b> une fois assemblé.` +
    (cfg.index ? ` Plus l’index de <b>${named} lieu${named > 1 ? 'x' : ''}</b> nommé${named > 1 ? 's' : ''}, avec la page du poster où trouver chacun.` : '');
  document.querySelectorAll('#prCols button').forEach((b: any) => b.classList.toggle('on', +b.dataset.v === cfg.cols));
}

export function openPrint() {
  cfg.legend = !!currentMapLayout().legend;
  ($('#prLegend') as HTMLInputElement).checked = cfg.legend;
  ($('#prIndex') as HTMLInputElement).checked = cfg.index;
  ($('#prPlayerNotes') as HTMLInputElement).checked = cfg.playerNotes;
  ($('#prSecretNotes') as HTMLInputElement).checked = cfg.secretNotes;
  summary();
  $('#dPrint').hidden = false;
}

/** Crée le PDF ; s'il est trop lourd, la fenêtre reste ouverte pour choisir moins de pages. */
async function createPdf() {
  try {
    const pageCount = await exportPrint(cfg);
    $('#dPrint').hidden = true;
    toast(`PDF prêt : ${pageCount} page${pageCount > 1 ? 's' : ''}`);
  } catch (err) {
    console.error(err);
    toast('PDF trop lourd pour cet appareil : essayez moins de pages');
  }
}

/** Composant PrintDialogComponent. */
export const PrintDialogComponent: ComponentDef = {
  selector: 'app-print-dialog',
  template: `
<div class="ov" id="dPrint" hidden>
  <div class="dlg" role="dialog" aria-label="Version imprimable" style="width:min(440px,100%)">
    <div class="dh"><h2>Version imprimable</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <p class="help">Un PDF à imprimer chez soi : la carte en poster découpé en pages A4 (avec une bande de recouvrement pour les coller), puis l’index des lieux. Les annotations MJ ne sont jamais imprimées.</p>
    <p class="lab" style="margin-top:12px">Largeur du poster</p>
    <div class="seg" id="prCols"><button data-v="1">1 page</button><button data-v="2">2 pages</button><button data-v="3">3 pages</button><button data-v="4">4 pages</button></div>
    <label class="chk" style="margin-top:10px"><input type="checkbox" id="prLegend">Imprimer la carte avec la légende</label>
    <label class="chk"><input type="checkbox" id="prIndex">Ajouter l’index des lieux</label>
    <label class="chk"><input type="checkbox" id="prPlayerNotes">Inclure dans l’index les notes pour les joueurs</label>
    <label class="chk"><input type="checkbox" id="prSecretNotes">Inclure aussi mes notes secrètes (exemplaire du MJ)</label>
    <p class="help" id="prSum" style="margin-top:8px"></p>
    <div class="btns" style="margin-top:10px"><button class="btn pri" id="prGo">Créer le PDF</button></div>
  </div>
</div>
`,
  styles: null,
  init(): void {
    $('#prCols').addEventListener('click', (e: any) => {
      const b = e.target.closest('button[data-v]');
      if (!b) return;
      cfg.cols = +b.dataset.v;
      summary();
    });
    $('#prIndex').onchange = (e: any) => {
      cfg.index = e.target.checked;
      summary();
    };
    $('#prPlayerNotes').onchange = (event: Event) => (cfg.playerNotes = (event.target as HTMLInputElement).checked);
    $('#prSecretNotes').onchange = (event: Event) => (cfg.secretNotes = (event.target as HTMLInputElement).checked);
    $('#prLegend').onchange = (event: Event) => (cfg.legend = (event.target as HTMLInputElement).checked);
    $('#prGo').onclick = () => runBehindLoadingScreen('Préparation du PDF…', createPdf);
  },
};
