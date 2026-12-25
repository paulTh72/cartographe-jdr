/**
 * display-menu
 * Menu « Affichage » de la barre du haut : ce qui se montre ou se cache sur la carte, sans la modifier.
 * La grille, les familles de noms (fenêtre « Noms sur la carte ») et les calques y sont réunis.
 */
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { toolOptions } from '../../models/editor.model.js';
import { LAYERS } from '../../models/layers.model.js';
import { requestMapRedraw } from '../../services/scene.service.js';
import { renderRegion } from '../../services/terrain-render.service.js';
import { runWithLoadingBadge } from '../../shared/loading-badge.service.js';
import { toast } from '../../shared/toast.service.js';
import { openNamesDialog } from '../dialogs/names-dialog/names-dialog.component.js';

/** Calques peints dans l'image du terrain : les montrer ou les cacher oblige à la repeindre. */
const LAYERS_PAINTED_IN_TERRAIN = ['details', 'quartiers', 'royaumes'];

/** Écart entre le bouton « Affichage » et le haut du menu, en pixels. */
const MENU_GAP_BELOW_BUTTON = 6;

/** Marge gardée entre le menu et le bord droit de l'écran, en pixels. */
const MENU_SCREEN_MARGIN = 8;

/** Le menu, placé dans la barre du haut. */
export const DISPLAY_MENU_TEMPLATE = `
<div class="dropmenu" id="displayMenu" role="menu" aria-label="Affichage" hidden>
  <label class="chk"><input type="checkbox" id="gridToggle">Grille</label>
  <button class="menuitem" id="namesBtn"><svg class="i" viewBox="0 0 24 24"><path d="M3 18L8 5l5 13M5 13.5h6"/><path d="M15 11.5a3 3 0 015.5 1.2V18M20.5 14.5h-3a2 2 0 000 4c1.6 0 3-1 3-2.5"/></svg>Noms affichés…</button>
  <p class="lab">Calques</p>
  <div id="layersBox" class="stack"></div>
</div>`;

/** Styles du menu. */
export const DISPLAY_MENU_STYLES = `
.dropmenu{position:fixed;z-index:25;width:270px;max-height:calc(100dvh - 70px);overflow:auto;background:#132b2f;border:1px solid var(--line);border-radius:14px;padding:8px 12px;box-shadow:0 14px 40px rgba(0,0,0,.5)}
.dropmenu .chk{min-height:38px}
.dropmenu .lab{margin:8px 0 2px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--mut)}
.menuitem{display:flex;align-items:center;gap:10px;width:100%;min-height:40px;padding:0 6px;margin:0 -6px;border:0;border-radius:9px;background:none;text-align:left}
.menuitem:hover{background:var(--chip)}
`;

/** Remplit le menu selon la carte ouverte. */
function renderDisplayMenu() {
  ($('#gridToggle') as HTMLInputElement).checked = !!toolOptions.showGrid;
  $('#layersBox').innerHTML = LAYERS.map(
    ([layer, title]) =>
      `<label class="chk"><input type="checkbox" data-layer="${layer}" ${toolOptions.hiddenLayers[layer] ? '' : 'checked'}>${title}</label>`,
  ).join('');
}

/** Place le menu sous son bouton, sans dépasser du bord droit de l'écran. */
function placeDisplayMenu(menu: HTMLElement, button: HTMLElement) {
  const box = button.getBoundingClientRect();
  menu.style.top = `${box.bottom + MENU_GAP_BELOW_BUTTON}px`;
  menu.style.left = `${Math.max(MENU_SCREEN_MARGIN, Math.min(box.left, window.innerWidth - menu.offsetWidth - MENU_SCREEN_MARGIN))}px`;
}

/** Ferme le menu. */
function closeDisplayMenu() {
  $('#displayMenu').hidden = true;
  $('#displayBtn').setAttribute('aria-expanded', 'false');
}

/** Ouvre le menu, ou le ferme s'il est ouvert. */
function toggleDisplayMenu() {
  const menu = $('#displayMenu'),
    button = $('#displayBtn');
  if (!menu.hidden) return closeDisplayMenu();
  renderDisplayMenu();
  menu.hidden = false;
  button.setAttribute('aria-expanded', 'true');
  placeDisplayMenu(menu, button);
}

/** Montre ou cache un calque coché dans le menu. */
function onLayerChanged(input: HTMLInputElement) {
  const layer = input.dataset.layer;
  if (!layer) return;
  toolOptions.hiddenLayers[layer] = !input.checked;
  appState.selectedItem = null;
  if (LAYERS_PAINTED_IN_TERRAIN.includes(layer))
    runWithLoadingBadge(() => {
      renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
      requestMapRedraw();
    });
  else requestMapRedraw();
  toast(input.checked ? 'Calque affiché' : 'Calque masqué (il revient au rechargement)');
}

/** Branche le bouton « Affichage » et le contenu de son menu. */
export function initDisplayMenu() {
  $('#displayBtn').onclick = (event: MouseEvent) => {
    event.stopPropagation();
    toggleDisplayMenu();
  };
  $('#gridToggle').addEventListener('change', (event: Event) => {
    toolOptions.showGrid = (event.target as HTMLInputElement).checked;
    requestMapRedraw();
  });
  $('#namesBtn').onclick = () => {
    closeDisplayMenu();
    openNamesDialog();
  };
  $('#layersBox').addEventListener('change', (event: Event) => onLayerChanged(event.target as HTMLInputElement));
  // un clic ailleurs ferme le menu, comme un menu ordinaire ; un clic dedans le laisse ouvert pour cocher plusieurs cases
  document.addEventListener('click', (event: MouseEvent) => {
    const menu = $('#displayMenu');
    if (!menu.hidden && !menu.contains(event.target as Node)) closeDisplayMenu();
  });
  document.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Escape') closeDisplayMenu();
  });
}
