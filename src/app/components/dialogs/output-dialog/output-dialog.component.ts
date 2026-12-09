/**
 * output-dialog.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../../core/component.js';
import { $ } from '../../../core/utils/dom.util.js';
import { toast } from '../../../shared/toast.service.js';

export function showOutputDialog(img, json) {
  $('#dMore').hidden = true;
  $('#dOut').hidden = false;
  $('#outTitle').textContent = img ? 'Image de la carte' : 'Sauvegarde .json';
  $('#outHelp').textContent = img
    ? "Appui long (ou clic droit) sur l'image pour l'enregistrer."
    : 'Copiez ce texte dans un fichier .json pour le réimporter plus tard.';
  $('#imgOut').hidden = !img;
  $('#jsonOut').hidden = !json;
  $('#copyJson').hidden = !json;
  if (img) $('#imgOut').src = img;
  if (json) $('#jsonOut').value = json;
}

/** Composant OutputDialogComponent : template + styles + initialisation des interactions. */
export const OutputDialogComponent: ComponentDef = {
  selector: 'app-output-dialog',
  template: `
<div class="ov" id="dOut" hidden>
  <div class="dlg" role="dialog" aria-label="Fichier">
    <div class="dh"><h2 id="outTitle">Image de la carte</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <p class="help" id="outHelp">Appui long (ou clic droit) sur l'image pour l'enregistrer.</p>
    <img id="imgOut" alt="Aperçu de la carte exportée">
    <textarea id="jsonOut" readonly hidden></textarea>
    <div class="btns" style="margin-top:10px"><button class="btn" id="copyJson" hidden>Copier</button></div>
  </div>
</div>
`,
  styles: null,
  init(): void {
    $('#copyJson').onclick = async () => {
      try {
        await navigator.clipboard.writeText($('#jsonOut').value);
        toast('Copié');
      } catch (_) {
        $('#jsonOut').select();
        toast('Sélectionné : copiez-le');
      }
    };
  },
};
