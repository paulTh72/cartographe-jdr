/**
 * places-dialog.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../../core/component.js';
import { focusObj } from '../../fiche/fiche.component.js';
import { chipAsset } from '../../panel/chips.js';
import { panel } from '../../panel/panel.component.js';
import { st } from '../../../core/state.js';
import { $, esc } from '../../../core/utils/dom.util.js';
import { defOf } from '../../../drawing/assets.js';
import { CATC, CATW, KEYCITY, SETTLE } from '../../../models/asset.model.js';
import { pushUndo } from '../../../services/history.service.js';
import { openMap } from '../../../services/maps.service.js';
import { req } from '../../../services/scene.service.js';
import { touch } from '../../../services/storage.service.js';
import { toast } from '../../../shared/toast.service.js';

export const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

export const DELB = (id) =>
  `<button class="ib" data-del="${esc(id)}" title="Supprimer"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>`;

export function renderPlaces() {
  st.GRP = [];
  const q = norm($('#pSearch').value.trim()),
    world = st.M.kind === 'world',
    cats = world ? CATW : CATC;
  let h = '';
  const ok = (o) =>
    !q ||
    norm(o.label).includes(q) ||
    norm(o.text).includes(q) ||
    norm(o.note).includes(q) ||
    (defOf(o.t) && norm(defOf(o.t).n).includes(q));
  for (const [lab, ks] of cats) {
    const L = st.M.objs
      .filter(
        (o) =>
          ks.includes(o.t) &&
          o.t !== 'rose' &&
          (world ? o.label || o.note || o.t !== 'navire' : o.label || o.note || KEYCITY.includes(o.t)) &&
          ok(o),
      )
      .sort(
        (a, b) =>
          (ks === SETTLE ? ks.indexOf(b.t) - ks.indexOf(a.t) : ks.indexOf(a.t) - ks.indexOf(b.t)) ||
          String(a.label).localeCompare(String(b.label), 'fr'),
      );
    if (!L.length) continue;
    st.GRP.push(L.map((o) => o.id));
    h +=
      `<p class="pgrp"><span>${esc(lab)} · ${L.length}</span><button class="pclr" data-clr="${st.GRP.length - 1}">Tout effacer</button></p>` +
      L.map((o) => {
        const d = defOf(o.t),
          bits = [d.n];
        if (o.note) bits.push('notes');
        if (o.link && st.maps.some((x) => x.id === o.link)) bits.push('plan de ville');
        return `<div class="plr"><button class="pl" data-id="${esc(o.id)}"><img src="${chipAsset(o.t)}" alt=""><span><b>${esc(o.label || d.n)}</b><small>${esc(bits.join(' · '))}</small></span></button>${DELB(o.id)}</div>`;
      }).join('');
  }
  const Z = (st.M.zones || []).filter(
    (z) => st.maps.some((m) => m.id === z.link) && (!q || norm(z.name).includes(q)),
  );
  if (Z.length)
    h =
      `<p class="pgrp"><span>Régions détaillées · ${Z.length}</span></p>` +
      Z.map(
        (z) =>
          `<div class="plr"><button class="pl" data-zone="${esc(z.link)}"><span class="tg">R</span><span><b>${esc(z.name)}</b><small>Carte de région · ouvrir</small></span></button></div>`,
      ).join('') +
      h;
  const T = st.M.objs.filter((o) => o.t === 'text' && ok(o));
  if (T.length) {
    st.GRP.push(T.map((o) => o.id));
    h +=
      `<p class="pgrp"><span>Noms sur la carte · ${T.length}</span><button class="pclr" data-clr="${st.GRP.length - 1}">Tout effacer</button></p>` +
      T.map(
        (o) =>
          `<div class="plr"><button class="pl" data-id="${esc(o.id)}"><span class="tg">T</span><span><b>${esc(o.text)}</b><small>Texte</small></span></button>${DELB(o.id)}</div>`,
      ).join('');
  }
  $('#pList').innerHTML =
    h ||
    `<p class="help" style="margin-top:14px">${q ? 'Aucun lieu ne correspond.' : world ? "Aucun lieu pour l'instant. À l'étape 3, l'outil « Placer » ajoute hameaux, villes, ruines, donjons…" : "Aucun lieu nommé pour l'instant."}</p>`;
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
        const rm = st.maps.find((m) => m.id === zb.dataset.zone);
        if (rm) {
          $('#dPlaces').hidden = true;
          openMap(rm);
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
        let ids = x.dataset.del ? [x.dataset.del] : st.GRP[+x.dataset.clr] || [];
        pushUndo();
        st.M.objs = st.M.objs.filter((o) => !ids.includes(o.id));
        if (st.sel && st.sel.k === 'obj' && ids.includes(st.sel.o.id)) st.sel = null;
        touch();
        renderPlaces();
        panel();
        req();
        toast(
          ids.length > 1
            ? ids.length + ' éléments supprimés (Annuler pour revenir)'
            : 'Supprimé (Annuler pour revenir)',
        );
        return;
      }
      const b = e.target.closest('.pl');
      if (!b) return;
      const o = st.M.objs.find((x) => x.id === b.dataset.id);
      if (!o) return;
      $('#dPlaces').hidden = true;
      focusObj(o);
    });
  },
};
