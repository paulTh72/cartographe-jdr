/**
 * layout-dialog.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../../core/component.js';
import { $, escapeHtml } from '../../../core/utils/dom.util.js';
import { currentMapLayout } from '../../../models/layout.model.js';
import { setLayoutOption } from '../../../services/layout.service.js';
import { setLegendShown } from '../../../services/legend.service.js';
import { MAP_FRAME_CHOICES } from '../../../drawing/map-frames/map-frame.js';
import { MONSTER_STYLE_CHOICES } from '../../../drawing/sea-monsters/monster-styles.js';

export function openLayoutDialog() {
  const L = currentMapLayout();
  const S = (id, items, cur, segClass = 'seg') =>
    `<div class="${segClass}">${items.map(([v, l]) => `<button data-l="${id}" data-v="${v}" class="${v === cur ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  $('#layBody').innerHTML = `<div class="stack"><p class="lab">Style de la carte</p>${S(
    'style',
    [
      ['aquarelle', 'Aquarelle'],
      ['gravure', 'Gravure'],
      ['enluminure', 'Enluminure'],
    ],
    L.style,
  )}<p class="lab">Cadre</p>${S(
    'border',
    [
      ['none', 'Aucun'],
      ['simple', 'Simple'],
      ['deco', 'Décoré'],
      ['damier', 'Damier'],
      ['rouge', 'Rouge et or'],
    ],
    L.border,
  )}
 <p class="lab">Cadres dessinés</p>${S('border', MAP_FRAME_CHOICES, L.border, 'seg wrap')}
 <p class="lab">Papier</p>${S(
   'paper',
   [
     ['clair', 'Clair'],
     ['vieux', 'Vieux papier'],
     ['nuit', 'Nuit'],
   ],
   L.paper,
 )}
 <p class="lab">Usure du papier (taches, plis, bord rongé)</p>${S(
   'paperWear',
   [
     ['aucune', 'Aucune'],
     ['legere', 'Légère'],
     ['forte', 'Forte'],
   ],
   L.paperWear,
 )}
 <p class="lab">Monstres marins (chacun peut en changer quand on le sélectionne)</p>${S(
   'monsterStyle',
   MONSTER_STYLE_CHOICES,
   L.monsterStyle,
   'seg wrap',
 )}
 <label class="chk"><input type="checkbox" data-l="cart" ${L.cart ? 'checked' : ''}>Cartouche de titre</label>
 <input class="txt" data-l="title" placeholder="Titre (sinon le nom de la carte)" value="${escapeHtml(L.title)}" maxlength="60"><input class="txt" data-l="sub" placeholder="Sous-titre, par exemple : Troisième Âge" value="${escapeHtml(L.sub)}" maxlength="80">
 <label class="chk"><input type="checkbox" data-l="scale" ${L.scale ? 'checked' : ''}>Échelle graphique</label>
 <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="lab" style="margin:0">1 carreau de grille =</span><input class="txt" data-l="per" type="number" min="0.1" step="0.1" value="${escapeHtml(L.per)}" style="width:90px"><div style="flex:1;min-width:180px">${S(
   'unit',
   [
     ['km', 'km'],
     ['lieues', 'lieues'],
     ['miles', 'miles'],
     ['m', 'mètres'],
   ],
   L.unit,
 )}</div></div>
 <label class="chk"><input type="checkbox" data-l="legend" ${L.legend ? 'checked' : ''}>Légende en bas à droite (terrains, tracés et lieux)</label></div>`;
  $('#dLay').hidden = false;
}

/** Composant LayoutDialogComponent : template + styles + initialisation des interactions. */
export const LayoutDialogComponent: ComponentDef = {
  selector: 'app-layout-dialog',
  template: `
<div class="ov" id="dLay" hidden>
  <div class="dlg" role="dialog" aria-label="Mise en page" style="width:min(460px,100%)">
    <div class="dh"><h2>Mise en page</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div id="layBody"></div>
    <p class="note">Tout apparaît aussi sur l'image exportée.</p>
  </div>
</div>
`,
  styles: null,
  init(): void {
    $('#layBody').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-l]');
      if (!b) return;
      setLayoutOption(b.dataset.l, b.dataset.v);
      // les cadres sont sur deux rangées de boutons : on rallume dans toutes celles du même réglage
      $('#layBody')
        .querySelectorAll(`button[data-l="${b.dataset.l}"]`)
        .forEach((x) => x.classList.toggle('on', x === b));
    });
    $('#layBody').addEventListener('change', (e) => {
      const t = e.target,
        k2 = t.dataset.l;
      if (!k2) return;
      if (k2 === 'legend') setLegendShown(t.checked);
      else if (t.type === 'checkbox') setLayoutOption(k2, t.checked);
      else if (k2 === 'per') setLayoutOption(k2, Math.max(0.01, +t.value || 10));
      else setLayoutOption(k2, t.value.slice(0, 80));
    });
  },
};
