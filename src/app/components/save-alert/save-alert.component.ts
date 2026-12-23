/**
 * save-alert.component
 * Alerte qui reste affichée tant que les cartes ne peuvent pas être enregistrées, ou n'ont pas pu être lues.
 */
import type { ComponentDef } from '../../core/component.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { exportAllMaps } from '../../services/export.service.js';
import { saveLocal } from '../../services/storage.service.js';

const FULL_STORAGE_TEXT =
  "Plus de place dans le navigateur : vos dernières modifications ne sont pas enregistrées. Exportez vos cartes, puis supprimez-en une ou libérez de l'espace.";
const REFUSED_SAVE_TEXT =
  "Le navigateur refuse d'enregistrer : vos dernières modifications ne sont pas à l'abri. Exportez vos cartes avant de fermer la page.";
const LOAD_FAILURE_TEXT =
  "Vos cartes enregistrées n'ont pas pu être lues. Rien n'est effacé : rechargez la page avant de continuer à dessiner.";

let saveFailureText = '';
let loadFailed = false;

/** Montre ou cache l'alerte. Sur un compte connecté, les cartes sont enregistrées ailleurs : pas d'alerte. */
export function renderSaveAlert() {
  const alertElement = $('#saveAlert');
  // l'échec de lecture arrive avant que l'écran soit construit : init() rappelle cette fonction
  if (!alertElement) return;
  alertElement.hidden = !!appState.remoteDb || (!loadFailed && !saveFailureText);
  $('#saveAlertText').textContent = loadFailed ? LOAD_FAILURE_TEXT : saveFailureText;
  $('#saveAlertRetry').textContent = loadFailed ? 'Recharger la page' : 'Réessayer';
}

/** Prévient que le dernier enregistrement a échoué. */
export function showSaveFailure(error: unknown) {
  const isStorageFull = (error as DOMException | null)?.name === 'QuotaExceededError';
  saveFailureText = isStorageFull ? FULL_STORAGE_TEXT : REFUSED_SAVE_TEXT;
  renderSaveAlert();
}

/** L'enregistrement marche de nouveau. */
export function clearSaveFailure() {
  saveFailureText = '';
  renderSaveAlert();
}

/** Prévient que les cartes enregistrées n'ont pas pu être lues au démarrage. */
export function showLoadFailure() {
  loadFailed = true;
  renderSaveAlert();
}

/** Composant SaveAlertComponent : template + styles + initialisation des interactions. */
export const SaveAlertComponent: ComponentDef = {
  selector: 'app-save-alert',
  template: `
<div id="saveAlert" role="alert" hidden>
  <p id="saveAlertText"></p>
  <div class="btns"><button class="btn pri" id="saveAlertExport">Exporter toutes mes cartes</button><button class="btn" id="saveAlertRetry">Réessayer</button></div>
</div>
`,
  styles: `
#saveAlert{position:fixed;top:64px;left:50%;transform:translateX(-50%);width:min(560px,calc(100% - 24px));z-index:40;background:#3a1c1a;border:1px solid var(--red);border-radius:14px;padding:12px 14px;box-shadow:0 14px 40px rgba(0,0,0,.5)}
#saveAlert p{margin:0 0 10px}
`,
  init(): void {
    $('#saveAlertExport').onclick = exportAllMaps;
    $('#saveAlertRetry').onclick = () => (loadFailed ? location.reload() : saveLocal());
    renderSaveAlert();
  },
};
