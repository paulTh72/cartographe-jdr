/**
 * header.component
 * Composant d’interface.
 */
import { openStyles } from '../dialogs/style-dialog/style-dialog.component.js';
import { ComponentDef } from '../../core/component.js';
import { focusOnItem } from '../fiche/fiche.component.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { toolOptions } from '../../models/editor.model.js';
import { currentMapLayout } from '../../models/layout.model.js';
import { openLegendDialog } from '../dialogs/legend-dialog/legend-dialog.component.js';
import { openNamesDialog } from '../dialogs/names-dialog/names-dialog.component.js';
import { redo, undo } from '../../services/history.service.js';
import { openMap } from '../../services/maps.service.js';
import { requestMapRedraw } from '../../services/scene.service.js';
import { clampZoom, fitView, resize } from '../../services/view.service.js';

/** Met le bouton de la légende enfoncé ou non, selon la carte ouverte (ouverture, annuler, mise en page…). */
export function syncLegendButton() {
  const pressed = String(!!(appState.currentMap && currentMapLayout().legend));
  const button = $('#legendBtn');
  if (button && button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
}

/** Montre le bouton des noms affichés sur une carte du monde seulement : un plan de ville n'a pas ces familles de noms. */
export function syncNamesButton() {
  const hidden = !appState.currentMap || appState.currentMap.kind !== 'world';
  const button = $('#namesBtn');
  if (button && button.hidden !== hidden) button.hidden = hidden;
}

export function setPresent(on) {
  appState.presentationMode = on;
  document.body.classList.toggle('present', on);
  $('#exitPres').hidden = !on;
  appState.selectedItem = null;
  setTimeout(() => {
    resize();
    appState.currentMap && fitView();
  }, 30);
}

/** Composant HeaderComponent : template + styles + initialisation des interactions. */
export const HeaderComponent: ComponentDef = {
  selector: 'app-header',
  template: `
<header id="top">
  <div class="brand">Cartographe</div>
  <button class="ib" id="backBtn" hidden title="Retour à la carte du monde"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
  <button class="mapbtn" id="mapBtn" title="Mes cartes"><span class="kind" id="mapKind">Monde</span><span class="mname" id="mapName">…</span><svg class="i" viewBox="0 0 24 24" style="width:16px"><path d="M6 9l6 6 6-6"/></svg></button>
  <div class="sp"></div>
  <button class="ib" id="placesBtn" title="Trouver un lieu"><svg class="i" viewBox="0 0 24 24"><path d="M12 21s-6-5.5-6-11a6 6 0 0112 0c0 1.2-.3 2.4-.8 3.5"/><circle cx="12" cy="10" r="2.2"/><circle cx="17.5" cy="17.5" r="2.6"/><path d="M19.4 19.4L21.5 21.5"/></svg></button>
  <button class="ib" id="undo" title="Annuler (Ctrl+Z)" disabled><svg class="i" viewBox="0 0 24 24"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3"/></svg></button>
  <button class="ib" id="redo" title="Rétablir (Ctrl+Y)" disabled><svg class="i" viewBox="0 0 24 24"><path d="M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3"/></svg></button>
  <button class="ib" id="gridBtn" title="Afficher la grille" aria-pressed="false"><svg class="i" viewBox="0 0 24 24"><path d="M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/></svg></button>
  <button class="ib" id="legendBtn" title="Légende de la carte" aria-pressed="false"><svg class="i" viewBox="0 0 24 24"><path d="M3 4h18v16H3z"/><path d="M6 8.5h3M6 12h3M6 15.5h3M11.5 8.5h6M11.5 12h6M11.5 15.5h6"/></svg></button>
  <button class="ib" id="namesBtn" title="Noms affichés sur la carte"><svg class="i" viewBox="0 0 24 24"><path d="M3 18L8 5l5 13M5 13.5h6"/><path d="M15 11.5a3 3 0 015.5 1.2V18M20.5 14.5h-3a2 2 0 000 4c1.6 0 3-1 3-2.5"/></svg></button>
  <button class="ib" id="styleBtn" title="Style de la carte"><svg class="i" viewBox="0 0 24 24"><path d="M12 3a9 9 0 100 18c1.1 0 1.7-.9 1.7-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H16a5 5 0 005-5c0-3.9-4-7-9-7z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/></svg></button>
  <button class="ib" id="presBtn" title="Présenter la carte"><svg class="i" viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button>
  <button class="ib" id="moreBtn" title="Sauvegarder, charger, exporter"><svg class="i" viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/></svg></button>
</header>
`,
  styles: `
#top{grid-area:top;display:flex;align-items:center;gap:6px;padding:0 10px;background:var(--bar);border-bottom:1px solid var(--line)}
.brand{font:700 19px Cinzel,serif;letter-spacing:.06em;margin-right:8px;white-space:nowrap;color:#d9e8e1}
.mapbtn{display:flex;align-items:center;gap:8px;background:var(--chip);border:1px solid var(--line);border-radius:10px;min-height:40px;padding:0 10px 0 6px;max-width:min(420px,48vw)}
.kind{flex:none;font-size:13px;font-weight:700;background:var(--acc);color:#0c1d20;border-radius:6px;padding:2px 7px}
.mname{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:500}
.sp{flex:1}
.ib{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:transparent;border:0;color:var(--ink)}
.ib:hover{background:var(--chip)}.ib:disabled{opacity:.35;cursor:default;background:none}
.ib[aria-pressed=true]{background:var(--chip2);color:var(--acc)}
@media(max-width:760px){.brand,#top .sp,#gridBtn{display:none}#top{gap:2px;padding:0 6px}.mapbtn{flex:1 1 auto;max-width:none;padding-right:6px}.ib{width:40px;height:42px}}
`,
  init(): void {
    $('#undo').onclick = undo;
    $('#redo').onclick = redo;
    $('#gridBtn').onclick = (e) => {
      toolOptions.showGrid = !toolOptions.showGrid;
      e.currentTarget.setAttribute('aria-pressed', toolOptions.showGrid);
      requestMapRedraw();
    };
    $('#legendBtn').onclick = () => openLegendDialog();
    $('#namesBtn').onclick = () => openNamesDialog();
    $('#presBtn').onclick = () => setPresent(true);
    $('#styleBtn').onclick = () => openStyles();
    $('#backBtn').onclick = () => {
      const cur = appState.currentMap,
        p = appState.savedMaps.find((x) => x.id === cur.parent);
      if (!p) return;
      openMap(p);
      const o = p.objs.find((x) => x.link === cur.id);
      if (o) {
        focusOnItem(o);
        return;
      }
      const z = (p.zones || []).find((x) => x.link === cur.id);
      if (z) {
        const [a, b, c2, d2] = z.rect,
          w = appState.canvas.clientWidth,
          h = appState.canvas.clientHeight;
        appState.viewport.s = clampZoom(Math.min((w - 60) / (c2 - a), (h - 120) / (d2 - b)));
        appState.viewport.x = w / 2 - ((a + c2) / 2) * appState.viewport.s;
        appState.viewport.y = h / 2 + 20 - ((b + d2) / 2) * appState.viewport.s;
        requestMapRedraw();
      }
    };
  },
};
