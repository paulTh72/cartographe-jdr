/**
 * maps-dialog.component
 * Fenêtre « Mes cartes » : la liste des cartes, le bouton « Nouvelle carte » et l'import d'un fichier.
 */
import { ComponentDef } from '../../../core/component.js';
import { appState } from '../../../core/state.js';
import { $, escapeHtml } from '../../../core/utils/dom.util.js';
import { readMapFile } from '../../../services/map-import.service.js';
import { setPresent } from '../../header/header.component.js';
import { openMap } from '../../../services/maps.service.js';
import { isSampleCityOffered } from '../../../services/sample-maps.service.js';
import { saveLocal } from '../../../services/storage.service.js';
import { runBehindLoadingScreen } from '../../../shared/loading-screen.service.js';
import { toast } from '../../../shared/toast.service.js';
import { onMapListClick } from './map-list-actions.js';

/** Ligne de la ville d'exemple pas encore créée : on peut seulement l'ouvrir, ce qui la crée, ou l'enlever. */
const SAMPLE_CITY_ROW = `<div class="mi" data-sample-city><button class="mo" data-act="open"><b>Exemple : une ville</b><small>Plan de ville · générée quand vous l'ouvrez</small></button><button class="ib" data-act="del" title="Enlever de la liste"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>`;

/** Refait la liste de « Mes cartes », la plus récente en haut. */
export function renderMapList() {
  if (!appState.currentMap) return;
  const L = [...appState.savedMaps].sort((a, b) => b.updated - a.updated);
  const mapRows = L.map(
    (m) =>
      `<div class="mi${m === appState.currentMap ? ' cur' : ''}" data-id="${escapeHtml(m.id)}"><button class="mo" data-act="open"><b>${escapeHtml(m.name)}</b><small>${m.kind === 'world' ? 'Carte du monde' : 'Plan de ville'} · ${m.w}×${m.h}${m.sample ? ' · exemple généré' : ''} · ${new Date(m.updated).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</small></button><button class="ib" data-act="ren" title="Renommer"><svg class="i" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg></button><button class="ib" data-act="dup" title="Dupliquer"><svg class="i" viewBox="0 0 24 24"><path d="M8 8h12v12H8zM4 16V4h12"/></svg></button><button class="ib" data-act="del" title="Supprimer"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>`,
  ).join('');
  $('#mapList').innerHTML = mapRows + (isSampleCityOffered() ? SAMPLE_CITY_ROW : '');
}

/** Ajoute à la liste les cartes d'un fichier .json, et ouvre la première. */
async function importMapFile(file: File) {
  try {
    const maps = readMapFile(await file.text());
    appState.savedMaps.push(...maps);
    saveLocal();
    openMap(maps[0]);
    // les joueurs veulent regarder la carte, pas la modifier
    if (maps[0].forPlayers) setPresent(true);
    $('#dMaps').hidden = true;
    toast(maps.length > 1 ? `${maps.length} cartes chargées` : 'Carte chargée : ' + maps[0].name);
  } catch (_) {
    toast("Ce fichier n'est pas une carte valide");
  }
}

/** Composant MapsDialogComponent : template + styles + initialisation des interactions. */
export const MapsDialogComponent: ComponentDef = {
  selector: 'app-maps-dialog',
  template: `
<div class="ov" id="dMaps" hidden>
  <div class="dlg" role="dialog" aria-label="Mes cartes">
    <div class="dh"><h2>Mes cartes</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="mapbtns"><button class="btn pri" id="newMapBtn">Nouvelle carte</button><button class="btn" id="impBtn">Importer un fichier .json</button><input type="file" id="impFile" hidden></div>
    <div id="mapList"></div>
    <p class="note">Vos cartes sont enregistrées dans ce navigateur. Exportez-les toutes (menu Fichier) pour les garder en lieu sûr.</p>
  </div>
</div>
`,
  styles: `
.ov{position:fixed;inset:0;background:rgba(4,12,13,.62);display:grid;place-items:center;z-index:30;padding:14px}
.dlg{background:#132b2f;border:1px solid var(--line);border-radius:16px;width:min(580px,100%);max-height:90dvh;overflow:auto;padding:18px 18px 20px;box-shadow:0 24px 60px rgba(0,0,0,.5)}
.dh{display:flex;align-items:center;gap:8px;margin-bottom:12px}
.dh h2{font:600 21px Cinzel,serif;margin:0;flex:1}
.dlg h3{font:600 15px Cinzel,serif;margin:20px 0 10px;letter-spacing:.03em;color:#d9e8e1}
.mi{display:flex;align-items:center;gap:4px;border-radius:12px;padding:3px;background:var(--chip);margin-bottom:6px}
.mi.cur{outline:2px solid var(--acc)}
.mo{flex:1;text-align:left;background:none;border:0;padding:8px 10px;min-height:48px;display:flex;flex-direction:column;justify-content:center}
.mo b{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mo small{color:var(--mut);font-size:13px}
.mi .ib.warn{width:auto;padding:0 10px;color:var(--red);font-weight:700;font-size:14px}
.stack{display:grid;gap:10px}
.note{color:var(--mut);font-size:13px;margin:14px 0 0}
.menu{display:grid;gap:8px}
.menu .btn{justify-content:flex-start;min-height:50px}
.seg.wrap{flex-wrap:wrap}.seg.wrap button{flex:1 1 30%;font-size:14px}
.mapbtns{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.mapbtns .btn{flex:1 1 200px}
textarea.txt.note{min-height:110px;resize:vertical;line-height:1.4}
.pgrp{font:600 14px Cinzel,serif;color:var(--mut);margin:14px 0 6px}
.pl{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:var(--chip);border:0;border-radius:11px;padding:6px 10px 6px 6px;margin-bottom:6px;min-height:52px}
.pl:hover{background:var(--chip2)}.pl img,.pl .tg{width:48px;height:38px;border-radius:7px;flex:none}.pl .tg{display:grid;place-items:center;background:#e2d9bc;color:#2b231e;font:700 17px Cinzel,serif}
.pl span{display:flex;flex-direction:column;min-width:0}.pl b{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pl small{color:var(--mut);font-size:13px}
#imgOut{width:100%;border-radius:8px;display:block;margin-top:8px}
#jsonOut{width:100%;height:180px;font:13px ui-monospace,monospace;background:#0a1719;color:var(--ink);border:1px solid var(--line);border-radius:9px;padding:8px}
`,
  init(): void {
    $('#mapList').addEventListener('click', onMapListClick);
    $('#mapBtn').onclick = () => {
      renderMapList();
      $('#dMaps').hidden = false;
    };
    document.querySelectorAll('.ov').forEach((o) =>
      o.addEventListener('click', (e) => {
        if (e.target === o || (e.target as any).closest('[data-close]')) (o as any).hidden = true;
      }),
    );
    $('#impBtn').onclick = () => $('#impFile').click();
    $('#impFile').onchange = (e) => {
      const f = e.target.files[0];
      e.target.value = '';
      if (f) runBehindLoadingScreen('Chargement du fichier…', () => importMapFile(f));
    };
  },
};
