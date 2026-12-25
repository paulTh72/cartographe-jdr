/**
 * versions-dialog.component
 * Liste des versions de la carte : enregistrer l'état actuel, passer d'une version à l'autre.
 */
import { ComponentDef } from '../../../core/component.js';
import { $, escapeHtml } from '../../../core/utils/dom.util.js';
import {
  MAX_VERSIONS,
  applyVersion,
  currentVersionId,
  deleteVersion,
  renameVersion,
  saveVersion,
  versionsOf,
} from '../../../services/versions.service.js';
import { runBehindLoadingScreen } from '../../../shared/loading-screen.service.js';

const when = (t: number) =>
  t ? new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' · ' + new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';

function list() {
  const V = versionsOf(),
    cur = currentVersionId();
  $('#verList').innerHTML = V.length
    ? V.map(
        (v) => `<div class="ver${v.id === cur ? ' on' : ''}" data-id="${escapeHtml(v.id)}">
        <div class="vt"><input class="txt" data-ren value="${escapeHtml(v.name)}" maxlength="60" aria-label="Nom de la version"><small>${when(v.at)}${v.id === cur ? ' · affichée' : ''}</small></div>
        <div class="btns"><button class="btn${v.id === cur ? '' : ' pri'}" data-go${v.id === cur ? ' disabled' : ''}>Afficher</button><button class="btn dng" data-del title="Supprimer"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>
      </div>`,
      ).join('')
    : '<p class="help">Aucune version pour l’instant.</p>';
  $('#verCount').textContent = `${V.length} / ${MAX_VERSIONS}`;
}

export function openVersions() {
  $('#verName').value = '';
  list();
  $('#dVer').hidden = false;
}

/** Composant VersionsDialogComponent. */
export const VersionsDialogComponent: ComponentDef = {
  selector: 'app-versions-dialog',
  template: `
<div class="ov" id="dVer" hidden>
  <div class="dlg" role="dialog" aria-label="Versions de la carte" style="width:min(460px,100%)">
    <div class="dh"><h2>Versions de la carte</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <p class="help">Gardez plusieurs états d’une même carte (avant / après une guerre, une ville qui s’agrandit…) et passez de l’un à l’autre. Rien n’est perdu : si l’état actuel n’est enregistré nulle part, il est gardé automatiquement avant de changer.</p>
    <div class="vnew"><input class="txt" id="verName" maxlength="60" placeholder="Ex. Avant la guerre des Cendres"><button class="btn pri" id="verSave">Enregistrer l’état actuel</button></div>
    <p class="lab" style="margin-top:12px">Versions <span id="verCount"></span></p>
    <div id="verList" class="vlist"></div>
  </div>
</div>
`,
  styles: `
.vnew{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.vnew .txt{flex:1 1 180px}
.vlist{display:flex;flex-direction:column;gap:8px;max-height:52vh;overflow:auto}
.ver{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:var(--chip);border:1px solid var(--line);border-radius:12px;padding:8px}
.ver.on{border-color:var(--acc)}
.ver .vt{flex:1 1 180px;display:flex;flex-direction:column;gap:2px;min-width:0}
.ver .vt .txt{padding:6px 8px;min-height:36px}.ver small{color:var(--mut);font-size:12px}
.ver .btns{flex:none;margin:0}
`,
  init(): void {
    $('#verSave').onclick = () => {
      if (saveVersion($('#verName').value)) {
        $('#verName').value = '';
        list();
      }
    };
    $('#verList').addEventListener('click', (e: any) => {
      const row = e.target.closest('.ver');
      if (!row) return;
      if (e.target.closest('[data-go]')) {
        runBehindLoadingScreen('Changement de version…', () => {
          applyVersion(row.dataset.id);
          list();
        });
      } else if (e.target.closest('[data-del]')) {
        deleteVersion(row.dataset.id);
        list();
      }
    });
    $('#verList').addEventListener('change', (e: any) => {
      const row = e.target.closest('.ver');
      if (row && e.target.matches('[data-ren]')) renameVersion(row.dataset.id, e.target.value);
    });
  },
};
