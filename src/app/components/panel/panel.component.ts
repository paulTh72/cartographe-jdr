/**
 * panel.component
 * Panneau de droite (en bas sur téléphone) : les réglages de l'outil actif.
 */
import { toggleFavorite } from '../../services/catalogue/catalogue-shelf.service.js';
import { chosenEntryHeading } from './catalogue-shelf.js';
import { measureAction } from './measure-panel.js';
import { ComponentDef } from '../../core/component.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { COMPACT_SCREEN } from '../../core/utils/screen.util.js';
import { requestMapRedraw } from '../../services/scene.service.js';
import { TOOL_OPTIONS } from './tool-options/tool-options.js';
import { toolOptions } from '../../models/editor.model.js';
import { playToolOptions } from './tool-options/play-options.js';
import { selectionToolOptions } from './tool-options/selection-options.js';
import { onPanelButton } from './panel-actions/panel-buttons.js';
import { onPanelInput } from './panel-actions/panel-inputs.js';
import { slowButtonMessage } from './panel-actions/slow-buttons.js';
import { rememberFoldableBlock } from './panel-ui.js';
import { initPhoneSheet, markEssentialBlocks, SHEET_HANDLE_TEMPLATE, SHEET_STYLES } from './phone-sheet.js';
import { hideSidePanel, initSidePanelToggle, SIDE_PANEL_TOGGLE_STYLES } from './side-panel-toggle.js';
import { runBehindLoadingScreen } from '../../shared/loading-screen.service.js';

/** Remplit le panneau d’options : la sélection s'il y en a une, sinon les réglages de l’outil actif. */
export function renderOptionsPanel() {
  if (!appState.currentMap) return;
  const world = appState.currentMap.kind === 'world';
  const choosesItem = !!appState.selectedItem || appState.activeTool === 'main',
    selectionOptions = toolOptions.isPlaying ? playToolOptions : selectionToolOptions,
    fill = choosesItem ? selectionOptions : TOOL_OPTIONS[appState.activeTool];
  // pendant la partie, les notes du lieu touché ne se lisent que dans le panneau
  if (toolOptions.isPlaying && appState.selectedItem) hideSidePanel(false);
  const { title, html } = fill ? fill(world) : { title: '', html: '' };
  $('#pTitle').textContent = title;
  renderHeading();
  // sur téléphone, l'étagère défile de côté : elle reste où elle était quand on y choisit une vignette
  const shelfScroll = $('#opts .shelf')?.scrollLeft || 0;
  $('#opts').innerHTML = html;
  markEssentialBlocks();
  if (shelfScroll && $('#opts .shelf')) $('#opts .shelf').scrollLeft = shelfScroll;
}

/** Montre, autour du titre, la vignette, la famille et l'étoile de ce qui est choisi dans le catalogue. */
function renderHeading() {
  const { imageHtml, familyTitle, starHtml } = chosenEntryHeading();
  $('#pImage').innerHTML = imageHtml;
  $('#pFamily').textContent = familyTitle;
  $('#pStar').innerHTML = starHtml;
}

/** Applique un bouton du panneau, puis redessine le panneau et la carte s'il le faut. */
function pressPanelButton(buttonName: string, buttonValue: string) {
  if (!onPanelButton(buttonName, buttonValue)) return;
  renderOptionsPanel();
  requestMapRedraw();
}

/** Composant PanelComponent : template + styles + initialisation des interactions. */
export const PanelComponent: ComponentDef = {
  selector: 'app-panel',
  template: `
<aside id="panel" class="min">
  ${SHEET_HANDLE_TEMPLATE}
  <div class="ph"><span id="pImage"></span><div class="pheading"><h2 id="pTitle">Déplacer</h2><small id="pFamily"></small></div><span id="pStar"></span></div>
  <div id="opts"></div>
</aside>
`,
  styles: `
#panel{grid-area:panel;background:var(--bar);border-left:1px solid var(--line);overflow:auto;padding:14px 14px 24px}
.ph{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.ph h2{font:600 17px/1.2 Cinzel,serif;margin:0;letter-spacing:.03em}
.pheading{flex:1}
#pFamily{color:var(--mut);font-size:13px}
#pImage:empty,#pStar:empty,#pFamily:empty{display:none}
#pImage img{display:block;width:62px;border-radius:7px}
.star[aria-pressed=true]{color:#f0c766}.star[aria-pressed=true] svg{fill:currentColor}
.toolrow{display:flex;gap:8px;margin-bottom:10px}
.toolrow>*{flex:1 1 0;justify-content:center;padding:0 8px;line-height:1.1}
.toolrow>.seg{flex-grow:1.6;padding:3px}.toolrow .seg button{padding:0 4px}
.toolrow .btn.on{border-color:var(--acc);color:var(--acc)}
.open-catalogue{width:100%;justify-content:center;margin-bottom:12px}
.shelf .lab{grid-column:1/-1;margin:2px 0 -2px}
.blk{margin:0 0 14px}
.lab{font-size:13px;color:var(--mut);margin:0 0 6px;font-weight:500}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:8px}
.sw{display:flex;flex-direction:column;align-items:center;gap:4px;padding:5px 4px 6px;background:var(--chip);border:2px solid transparent;border-radius:11px;font-size:13px;line-height:1.15;text-align:center}
.sw img{width:100%;border-radius:7px;display:block}
.sw .dot{width:100%;height:40px;border-radius:7px;display:block}
.sw.on{border-color:var(--acc);background:var(--chip2)}
.seg{display:flex;background:var(--chip);border-radius:11px;padding:3px;gap:3px}
.seg button{flex:1;min-height:38px;border:0;border-radius:8px;background:none;color:var(--mut);font-weight:500}
.seg button.on{background:var(--acc);color:#0c1d20}
.rng{display:grid;grid-template-columns:5.6em 1fr 3.2em;align-items:center;gap:8px;min-height:42px;font-size:14px}
.rng output{text-align:right;color:var(--mut);font-variant-numeric:tabular-nums}
input[type=range]{width:100%;accent-color:var(--acc);height:28px}
.txt{width:100%;font:16px "Alegreya Sans",sans-serif;background:#0a1719;color:var(--ink);border:1px solid var(--line);border-radius:9px;padding:9px 11px;min-height:44px}
.chk{display:flex;align-items:center;gap:10px;min-height:42px;font-size:14px}
.chk input{width:20px;height:20px;accent-color:var(--acc)}
.cols{display:flex;gap:8px}
.cols button{width:40px;height:40px;border-radius:50%;border:2px solid var(--line)}
.cols.monster-colors{flex-wrap:wrap;margin-top:10px}
.cols button.on{outline:2px solid var(--acc);outline-offset:2px}
.btns{display:flex;flex-wrap:wrap;gap:8px}
.btn{min-height:44px;padding:0 14px;border-radius:10px;background:var(--chip);border:1px solid var(--line);font-weight:500;display:inline-flex;align-items:center;gap:8px}
.btn:hover{background:var(--chip2)}
.btn.pri{background:var(--acc);color:#0c1d20;border:0;font-weight:700}
.btn.dng{color:var(--red)}
.help{color:var(--mut);font-size:14px;margin:0 0 12px}
.help b{color:var(--ink);font-weight:500}
.autoblk{margin:6px 0 14px;border:1px dashed rgba(108,198,165,.45);border-radius:13px;background:rgba(108,198,165,.06)}
.autoblk summary{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 12px;font-weight:700;color:var(--acc);cursor:pointer;list-style:none}
.autoblk summary::-webkit-details-marker{display:none}
.autoblk summary::after{content:'';margin-left:auto;width:8px;height:8px;border-right:2px solid var(--mut);border-bottom:2px solid var(--mut);transform:rotate(45deg) translateY(-3px)}
.autoblk[open] summary::after{transform:rotate(-135deg) translateY(-2px)}
.autoblk.plain{border-style:solid;border-color:var(--line);background:none}.autoblk.plain summary{color:var(--ink)}
.autobody{padding:0 12px 4px}
.nextstep{margin-top:4px}
.selhead{display:flex;align-items:center;gap:8px;background:var(--chip);border-radius:12px 12px 0 0;padding:8px 6px 6px 12px}
.selhead div{flex:1;display:flex;flex-direction:column}
.selhead b{font:600 16px Cinzel,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.selhead small{color:var(--mut);font-size:13px}
.selacts{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;background:var(--chip);border-radius:0 0 12px 12px;padding:0 8px 8px;margin-bottom:14px}
.selact{display:flex;flex-direction:column;align-items:center;gap:3px;min-height:52px;padding:6px 2px;border:0;border-radius:9px;background:var(--chip2);color:var(--ink);font-size:12px;line-height:1.1;text-align:center}
.selact:hover{filter:brightness(1.15)}
.selact.pri{background:var(--acc);color:#0c1d20;font-weight:700}
.selact.on{outline:2px solid var(--acc);outline-offset:-2px}
.selact.dng{color:var(--red)}
@media ${COMPACT_SCREEN}{
  #pImage img{width:48px}.toolrow{margin-bottom:8px}
  .shelf .lab{display:none}
  .ph{margin-bottom:6px}.ph h2{font-size:15px}
  .grid{display:flex;overflow-x:auto;gap:8px;padding-bottom:4px;scroll-snap-type:x proximity}
  .grid>.sw{flex:0 0 76px;scroll-snap-align:start}
  .blk{margin-bottom:10px}
  .selhead{border-radius:12px;margin-bottom:6px}.selacts{border-radius:12px;padding-top:8px}
}
${SHEET_STYLES}
${SIDE_PANEL_TOGGLE_STYLES}
`,
  init(): void {
    appState.optionsPanelEl = $('#opts');
    appState.optionsPanelEl.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      const a = b.dataset.act,
        v = b.dataset.v;
      if (a.startsWith('ms-') && measureAction(a, v)) {
        renderOptionsPanel();
        requestMapRedraw();
        return;
      }
      const loadingMessage = slowButtonMessage(a);
      if (loadingMessage) runBehindLoadingScreen(loadingMessage, () => pressPanelButton(a, v));
      else pressPanelButton(a, v);
    });
    appState.optionsPanelEl.addEventListener('change', (e) => {
      if (e.target.tagName === 'SELECT') e.target.dispatchEvent(new Event('input', { bubbles: true }));
      // Couleur libre : appliquée une fois choisie, car redessiner un monstre à chaque nuance survolée serait trop lent.
      const freeColorAction = e.target.dataset.freeColor;
      if (freeColorAction && onPanelButton(freeColorAction, e.target.value)) {
        renderOptionsPanel();
        requestMapRedraw();
      }
    });
    appState.optionsPanelEl.addEventListener('input', onPanelInput);
    // « toggle » ne remonte pas : on l'écoute à la descente
    appState.optionsPanelEl.addEventListener(
      'toggle',
      (e) => rememberFoldableBlock(e.target as HTMLDetailsElement),
      true,
    );
    $('#pStar').addEventListener('click', (event: MouseEvent) => {
      const star = (event.target as HTMLElement).closest<HTMLElement>('[data-star]');
      if (!star) return;
      toggleFavorite(star.dataset.star);
      renderOptionsPanel();
    });
    initPhoneSheet();
    initSidePanelToggle();
  },
};
