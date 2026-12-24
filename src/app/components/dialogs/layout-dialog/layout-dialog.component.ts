/**
 * layout-dialog.component
 * Onglet « Cadre et papier » de la fenêtre Apparence : cadre, papier, état de la feuille et ses taches,
 * monstres marins, cartouche de titre et échelle.
 */
import { ComponentDef } from '../../../core/component.js';
import { $, escapeHtml } from '../../../core/utils/dom.util.js';
import { currentMapLayout } from '../../../models/layout.model.js';
import { setLayoutOption } from '../../../services/layout.service.js';
import { setPaperWearLevel } from '../../../services/paper-marks.service.js';
import { MAP_FRAME_CHOICES } from '../../../drawing/map-frames/map-frame.js';
import { LAND_MONSTER_STYLE_CHOICES } from '../../../drawing/land-monsters/land-monster-styles.js';
import { MONSTER_STYLE_CHOICES, MONSTER_STYLE_OF_MAP } from '../../../drawing/sea-monsters/monster-styles.js';
import {
  BOTTOM_LEFT,
  BOTTOM_RIGHT,
  FEW_STAINS,
  HEAVILY_AGED,
  HEAVILY_STAINED,
  NO_CORNER,
  NOT_AGED,
  NO_STAINS,
  SHEET_DAMAGED,
  SHEET_FOLDED,
  SHEET_IN_TATTERS,
  SHEET_INTACT,
  SHEET_WORN,
  SLIGHTLY_AGED,
  sheetLevelOf,
  STAINED,
  stainLevelOf,
  TOP_LEFT,
  TOP_RIGHT,
  wornPaperSettingsFor,
} from '../../../drawing/worn-paper/worn-paper-recipes.js';

/** Boutons de l'état de la feuille, du plus neuf au plus usé. */
const SHEET_CHOICES: [string, string][] = [
  [SHEET_INTACT, 'Neuve'],
  [SHEET_FOLDED, 'Pliée'],
  [SHEET_WORN, 'Usée'],
  [SHEET_DAMAGED, 'Abîmée'],
  [SHEET_IN_TATTERS, 'En lambeaux'],
];

/** Boutons des taches du papier. */
const STAIN_CHOICES: [string, string][] = [
  [NO_STAINS, 'Aucune'],
  [FEW_STAINS, 'Quelques taches'],
  [STAINED, 'Tachée'],
  [HEAVILY_STAINED, 'Très tachée'],
];

/** Boutons du papier jauni. */
const AGING_CHOICES: [string, string][] = [
  [NOT_AGED, 'Aucun'],
  [SLIGHTLY_AGED, 'Un peu jauni'],
  [HEAVILY_AGED, 'Très jauni'],
];

/** Boutons du coin corné et du coin arraché. */
const CORNER_CHOICES: [string, string][] = [
  [NO_CORNER, 'Aucun'],
  [TOP_LEFT, 'Haut gauche'],
  [TOP_RIGHT, 'Haut droite'],
  [BOTTOM_LEFT, 'Bas gauche'],
  [BOTTOM_RIGHT, 'Bas droite'],
];

/** Une rangée de boutons du réglage `settingName`, celui de la valeur `current` allumé. */
function segmentButtons(settingName: string, choices: [string, string][], current: string, segmentClass = 'seg') {
  const buttons = choices.map(
    ([choice, label]) =>
      `<button data-l="${settingName}" data-v="${choice}" class="${choice === current ? 'on' : ''}">${label}</button>`,
  );
  return `<div class="${segmentClass}">${buttons.join('')}</div>`;
}

/** Les réglages du papier qui a vécu : état de la feuille, taches, jaunissement, coin corné, coin arraché. */
function wornPaperRows(layout: ReturnType<typeof currentMapLayout>) {
  const paperSettings = wornPaperSettingsFor(layout),
    S = segmentButtons;
  return `<p class="lab">État de la feuille (plis, bords rongés, déchirures)</p>${S('paperCondition', SHEET_CHOICES, sheetLevelOf(layout), 'seg wrap')}
 <p class="lab">Taches et accidents (chacun se déplace ensuite comme un élément)</p>${S('paperStains', STAIN_CHOICES, stainLevelOf(layout), 'seg wrap')}
 <p class="lab">Papier jauni (couleurs passées)</p>${S('paperAging', AGING_CHOICES, layout.paperAging ?? NOT_AGED, 'seg wrap')}
 <p class="lab">Coin corné (feuille usée ou plus)</p>${S('dogEarCorner', CORNER_CHOICES, paperSettings.dogEarCorner, 'seg wrap')}
 <p class="lab">Coin arraché (feuille abîmée ou plus)</p>${S('tornCorner', CORNER_CHOICES, paperSettings.tornCorner, 'seg wrap')}`;
}

/** Échelle graphique : la case à cocher, la longueur d'un carreau et son unité. */
function scaleRows(layout: ReturnType<typeof currentMapLayout>) {
  const S = segmentButtons;
  return ` <label class="chk"><input type="checkbox" data-l="scale" ${layout.scale ? 'checked' : ''}>Échelle graphique</label>
 <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="lab" style="margin:0">1 carreau de grille =</span><input class="txt" data-l="per" type="number" min="0.1" step="0.1" value="${escapeHtml(layout.per)}" style="width:90px"><div style="flex:1;min-width:180px">${S(
   'unit',
   [
     ['km', 'km'],
     ['lieues', 'lieues'],
     ['miles', 'miles'],
     ['m', 'mètres'],
   ],
   layout.unit,
 )}</div></div>`;
}

/** Style de dessin des monstres marins et des monstres terrestres de la carte. */
function monsterRows(layout: ReturnType<typeof currentMapLayout>) {
  const S = segmentButtons,
    seaMonsterChoices: [string, string][] = [[MONSTER_STYLE_OF_MAP, 'Selon la carte'], ...MONSTER_STYLE_CHOICES];
  return `<p class="lab">Monstres marins (chacun peut en changer avec le bouton « Aspect »)</p>${S('monsterStyle', seaMonsterChoices, layout.monsterStyle, 'seg wrap')}
 <p class="lab">Monstres terrestres (chacun peut en changer avec le bouton « Aspect »)</p>${S('landMonsterStyle', LAND_MONSTER_STYLE_CHOICES, layout.landMonsterStyle, 'seg wrap')}`;
}

/** Remplit l'onglet « Cadre et papier » selon la carte ouverte. */
export function fillLayoutPane() {
  const L = currentMapLayout(),
    S = segmentButtons;
  $('#layBody').innerHTML = `<div class="stack"><p class="lab">Cadre</p>${S(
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
 ${wornPaperRows(L)}
 ${monsterRows(L)}
 <label class="chk"><input type="checkbox" data-l="cart" ${L.cart ? 'checked' : ''}>Cartouche de titre</label>
 <input class="txt" data-l="title" placeholder="Titre (sinon le nom de la carte)" value="${escapeHtml(L.title)}" maxlength="60"><input class="txt" data-l="sub" placeholder="Sous-titre, par exemple : Troisième Âge" value="${escapeHtml(L.sub)}" maxlength="80">
 ${scaleRows(L)}</div>`;
}

/** Composant LayoutDialogComponent : onglet « Cadre et papier » de la fenêtre Apparence. */
export const LayoutDialogComponent: ComponentDef = {
  selector: 'app-layout-dialog',
  template: `
<section class="appane" data-pane="layout" hidden>
  <div id="layBody"></div>
  <p class="note">Tout apparaît aussi sur l'image exportée.</p>
</section>
`,
  styles: null,
  init(): void {
    $('#layBody').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-l]');
      if (!b) return;
      // les niveaux d'usure posent aussi leurs marques sur la carte
      if (b.dataset.l === 'paperStains' || b.dataset.l === 'paperCondition')
        setPaperWearLevel(b.dataset.l, b.dataset.v);
      else setLayoutOption(b.dataset.l, b.dataset.v);
      // les cadres sont sur deux rangées de boutons : on rallume dans toutes celles du même réglage
      $('#layBody')
        .querySelectorAll(`button[data-l="${b.dataset.l}"]`)
        .forEach((x) => x.classList.toggle('on', x === b));
    });
    $('#layBody').addEventListener('change', (e) => {
      const t = e.target,
        k2 = t.dataset.l;
      if (!k2) return;
      if (t.type === 'checkbox') setLayoutOption(k2, t.checked);
      else if (k2 === 'per') setLayoutOption(k2, Math.max(0.01, +t.value || 10));
      else setLayoutOption(k2, t.value.slice(0, 80));
    });
  },
};
