/**
 * places-dialog.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../../core/component.js';
import { focusOnItem } from '../../fiche/fiche.component.js';
import { assetChipHtml } from '../../panel/chips.js';
import { renderOptionsPanel } from '../../panel/panel.component.js';
import { appState } from '../../../core/state.js';
import { $, escapeHtml } from '../../../core/utils/dom.util.js';
import { assetDefinition } from '../../../drawing/assets.js';
import { SHIP_KEYS } from '../../../drawing/ship-assets.js';
import { isPaperMark } from '../../../drawing/worn-paper/paper-marks/paper-mark-assets.js';
import { CITY_ASSET_CATEGORIES, WORLD_ASSET_CATEGORIES, KEYCITY, SETTLE } from '../../../models/asset.model.js';
import { pushUndo } from '../../../services/history.service.js';
import { openMapBehindLoadingScreen } from '../../../services/maps.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { toast } from '../../../shared/toast.service.js';

const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const DELB = (id) =>
  `<button class="ib" data-del="${escapeHtml(id)}" title="Supprimer"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>`;

function renderPlaces() {
  appState.placeGroups = [];
  const q = norm($('#pSearch').value.trim()),
    world = appState.currentMap.kind === 'world',
    cats = world ? WORLD_ASSET_CATEGORIES : CITY_ASSET_CATEGORIES;
  let h = '';
  const ok = (o) =>
    !q ||
    norm(o.label).includes(q) ||
    norm(o.text).includes(q) ||
    norm(o.note).includes(q) ||
    norm(o.playerNote).includes(q) ||
    (assetDefinition(o.t) && norm(assetDefinition(o.t).n).includes(q));
  for (const [lab, ks] of cats) {
    const L = appState.currentMap.objs
      .filter(
        (o) =>
          ks.includes(o.t) &&
          o.t !== 'rose' &&
          !isPaperMark(o.t) &&
          (o.label || o.note || o.playerNote || (world ? !SHIP_KEYS.includes(o.t) : KEYCITY.includes(o.t))) &&
          ok(o),
      )
      .sort(
        (a, b) =>
          (ks === SETTLE ? ks.indexOf(b.t) - ks.indexOf(a.t) : ks.indexOf(a.t) - ks.indexOf(b.t)) ||
          String(a.label).localeCompare(String(b.label), 'fr'),
      );
    if (!L.length) continue;
    appState.placeGroups.push(L.map((o) => o.id));
    h +=
      `<p class="pgrp"><span>${escapeHtml(lab)} · ${L.length}</span><button class="pclr" data-clr="${appState.placeGroups.length - 1}">Tout effacer</button></p>` +
      L.map((o) => {
        const d = assetDefinition(o.t),
          bits = [d.n];
        if (o.playerNote) bits.push('note pour les joueurs');
        if (o.note) bits.push('note secrète');
        if (o.link && appState.savedMaps.some((x) => x.id === o.link)) bits.push('plan de ville');
        return `<div class="plr"><button class="pl" data-id="${escapeHtml(o.id)}"><img src="${assetChipHtml(o.t)}" alt=""><span><b>${escapeHtml(o.label || d.n)}</b><small>${escapeHtml(bits.join(' · '))}</small></span></button>${DELB(o.id)}</div>`;
      }).join('');
  }
  const Z = (appState.currentMap.zones || []).filter(
    (z) => appState.savedMaps.some((m) => m.id === z.link) && (!q || norm(z.name).includes(q)),
  );
  if (Z.length)
    h =
      `<p class="pgrp"><span>Régions détaillées · ${Z.length}</span></p>` +
      Z.map(
        (z) =>
          `<div class="plr"><button class="pl" data-zone="${escapeHtml(z.link)}"><span class="tg">R</span><span><b>${escapeHtml(z.name)}</b><small>Carte de région · ouvrir</small></span></button></div>`,
      ).join('') +
      h;
  const T = appState.currentMap.objs.filter((o) => o.t === 'text' && ok(o));
  if (T.length) {
    appState.placeGroups.push(T.map((o) => o.id));
    h +=
      `<p class="pgrp"><span>Noms sur la carte · ${T.length}</span><button class="pclr" data-clr="${appState.placeGroups.length - 1}">Tout effacer</button></p>` +
      T.map(
        (o) =>
          `<div class="plr"><button class="pl" data-id="${escapeHtml(o.id)}"><span class="tg">T</span><span><b>${escapeHtml(o.text)}</b><small>Texte</small></span></button>${DELB(o.id)}</div>`,
      ).join('');
  }
  $('#pList').innerHTML =
    h ||
    `<p class="help" style="margin-top:14px">${q ? 'Aucun lieu ne correspond.' : world ? "Aucun lieu pour l'instant. À l'étape 4, l'outil « Placer » ajoute hameaux, villes, ruines, donjons…" : "Aucun lieu nommé pour l'instant."}</p>`;
}

/** Composant PlacesDialogComponent : template + styles + initialisation des interactions. */
export const PlacesDialogComponent: ComponentDef = {
  selector: 'app-places-dialog',
  template: `
<div class="ov" id="dPlaces" hidden>
  <div class="dlg" role="dialog" aria-label="Lieux de la carte">
    <div class="dh"><h2>Lieux</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <input class="txt" id="pSearch" type="search" placeholder="Chercher un nom, un type, une note…">
    <div id="pList"></div>
  </div>
</div>
`,
  styles: null,
  init(): void {
    $('#placesBtn').onclick = () => {
      $('#pSearch').value = '';
      renderPlaces();
      $('#dPlaces').hidden = false;
    };
    $('#pSearch').addEventListener('input', renderPlaces);
    $('#pList').addEventListener('click', (e) => {
      const zb = e.target.closest('[data-zone]');
      if (zb) {
        const rm = appState.savedMaps.find((m) => m.id === zb.dataset.zone);
        if (rm) {
          $('#dPlaces').hidden = true;
          openMapBehindLoadingScreen(rm);
        }
        return;
      }
      const x = e.target.closest('[data-del],[data-clr]');
      if (x) {
        const arm = () => {
          x.classList.add('warn');
          x.dataset.armed = '1';
          if (x.dataset.del) x.textContent = 'Supprimer ?';
          else x.textContent = 'Confirmer ?';
          setTimeout(() => {
            if (x.isConnected) renderPlaces();
          }, 3500);
        };
        if (!x.dataset.armed) {
          arm();
          return;
        }
        let ids = x.dataset.del ? [x.dataset.del] : appState.placeGroups[+x.dataset.clr] || [];
        pushUndo();
        appState.currentMap.objs = appState.currentMap.objs.filter((o) => !ids.includes(o.id));
        if (appState.selectedItem && appState.selectedItem.kind === 'obj' && ids.includes(appState.selectedItem.item.id)) appState.selectedItem = null;
        markMapModified();
        renderPlaces();
        renderOptionsPanel();
        requestMapRedraw();
        toast(
          ids.length > 1
            ? ids.length + ' éléments supprimés (Annuler pour revenir)'
            : 'Supprimé (Annuler pour revenir)',
        );
        return;
      }
      const b = e.target.closest('.pl');
      if (!b) return;
      const o = appState.currentMap.objs.find((x) => x.id === b.dataset.id);
      if (!o) return;
      $('#dPlaces').hidden = true;
      focusOnItem(o);
    });
  },
};
