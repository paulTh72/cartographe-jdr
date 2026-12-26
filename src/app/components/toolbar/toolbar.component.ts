/**
 * toolbar.component
 * Barre des outils, à gauche (en bas sur téléphone). L'étape choisie en haut dit quels outils sont montrés, sur
 * une carte du monde comme sur un plan de ville ; l'outil Tracer prend le nom de ce qu'il trace à cette étape.
 * Les outils du MJ sont rangés à part, et la Gomme est toujours la dernière.
 */
import { ComponentDef } from '../../core/component.js';
import { renderOptionsPanel } from '../panel/panel.component.js';
import { traceToolTitle } from '../panel/tool-options/drawing-options.js';
import { appState } from '../../core/state.js';
import { $, escapeHtml } from '../../core/utils/dom.util.js';
import { WORLD_ORNAMENT_TYPES } from '../../models/catalogue.model.js';
import { CITY_STEPS, type CityStep } from '../../models/city-step.model.js';
import type { MapItem } from '../../models/map.model.js';
import { DECORATION_STEP, RIVERS_STEP, toolOptions } from '../../models/editor.model.js';
import { chooseCityStep, currentCityStep } from '../../services/city-step.service.js';
import { requestMapRedraw } from '../../services/scene.service.js';
import { runWithLoadingBadge } from '../../shared/loading-badge.service.js';

/** Outils de chaque étape d'une carte du monde. */
const STEPS = {
    forme: ['main', 'shape'],
    terrain: ['main', 'paint'],
    [RIVERS_STEP]: ['main', 'trace', 'erase'],
    details: ['main', 'place', 'trace', 'realm', 'text', 'measure', 'annot', 'fog', 'party', 'erase'],
    [DECORATION_STEP]: ['main', 'place', 'deco', 'erase'],
  },
  PRIMARY = {
    forme: 'shape',
    terrain: 'paint',
    [RIVERS_STEP]: 'trace',
    details: 'place',
    [DECORATION_STEP]: 'place',
  };

/** Lieu que l'outil Placer propose d'abord à l'étape Lieux et routes. */
const FIRST_PLACE = 'ville';

/** Outils montrés à l'étape en cours de la carte ouverte. */
export function allowedTools() {
  return appState.currentMap && appState.currentMap.kind === 'world'
    ? STEPS[toolOptions.worldBuildStep]
    : currentCityStep().tools;
}

const mobileQ = window.matchMedia('(max-width:760px)');

function toolOverflow() {
  const al = allowedTools();
  return mobileQ.matches && al.length > 5 ? al.slice(4) : [];
}

/** Outils rangés sous « Pour le MJ » dans la barre. */
const GAME_MASTER_TOOLS = ['measure', 'annot', 'fog', 'party'];

/** Donne à l'outil Tracer le nom et l'icône des tracés qu'il fait à cette étape. */
function labelTraceTool() {
  const world = appState.currentMap.kind === 'world',
    rivers = world ? toolOptions.worldBuildStep === RIVERS_STEP : toolOptions.cityBuildStep === 'ground',
    roads = world ? !rivers : toolOptions.cityBuildStep === 'streets',
    button = $('.tb[data-tool="trace"]');
  button.querySelector('.tbl').textContent = traceToolTitle(world);
  button.querySelector('[data-icon="river"]').toggleAttribute('hidden', !rivers);
  button.querySelector('[data-icon="road"]').toggleAttribute('hidden', !roads);
  button.querySelector('[data-icon="trace"]').toggleAttribute('hidden', rivers || roads);
}

function layoutTools() {
  if (!appState.currentMap) return;
  const al = allowedTools(),
    ov = toolOverflow();
  document
    .querySelectorAll('.tb[data-tool]')
    .forEach(
      (b) => ((b as any).hidden = !al.includes((b as any).dataset.tool) || ov.includes((b as any).dataset.tool)),
    );
  $('#tbGameMaster').hidden = !GAME_MASTER_TOOLS.some((tool) => al.includes(tool) && !ov.includes(tool));
  labelTraceTool();
  const more = $('#tbMore');
  more.hidden = !ov.length;
  const act = ov.includes(appState.activeTool);
  more.classList.toggle('on', act);
  const ab = act && document.querySelector(`.tb[data-tool="${appState.activeTool}"]`);
  $('#tbMoreL').textContent = act && ab ? ab.querySelector('.tbl').textContent : 'Plus';
  $('#toolPop').hidden = true;
}

/** Allume le bouton de l'étape en cours, parmi les étapes de cette sorte de carte. */
function highlightStep(stepsSelector: string, visible: boolean, currentStep: string) {
  $(stepsSelector).hidden = !visible;
  document
    .querySelectorAll<HTMLElement>(stepsSelector + ' [data-step]')
    .forEach((button) => button.classList.toggle('on', button.dataset.step === currentStep));
}

/** Montre l'étape en cours de la carte ouverte et ses outils ; quitte l'outil actif s'il n'est pas de cette étape. */
export function applyStep() {
  if (!appState.currentMap) return;
  const world = appState.currentMap.kind === 'world';
  if (!world) chooseCityStep(toolOptions.cityBuildStep);
  layoutTools();
  highlightStep('#steps', world, toolOptions.worldBuildStep);
  highlightStep('#citySteps', !world, toolOptions.cityBuildStep);
  if (!allowedTools().includes(appState.activeTool))
    setTool(world ? PRIMARY[toolOptions.worldBuildStep] : currentCityStep().mainTool);
}

/** Garde l'élément à placer s'il est de cette étape d'un monde, sinon prend le premier qu'elle propose. */
function keepPlacedTypeOfStep(step: string) {
  const isOrnamentStep = step === DECORATION_STEP;
  if (WORLD_ORNAMENT_TYPES.includes(toolOptions.worldAssetType) === isOrnamentStep) return;
  toolOptions.worldAssetType = isOrnamentStep ? WORLD_ORNAMENT_TYPES[0] : FIRST_PLACE;
}

/** Passe à une étape de la carte ouverte (monde ou plan de ville) et prend son outil principal. */
export function setEditStep(step: string) {
  if (appState.currentMap.kind === 'city') {
    toolOptions.cityBuildStep = step as CityStep;
    applyStep();
    setTool(CITY_STEPS[step as CityStep].mainTool);
    return;
  }
  toolOptions.worldBuildStep = step;
  toolOptions.worldPathType = step === RIVERS_STEP ? 'riviere' : 'route';
  keepPlacedTypeOfStep(step);
  applyStep();
  setTool(PRIMARY[step]);
}

export function setTool(t) {
  appState.activeTool = t;
  appState.selectedItem = null;
  document.querySelectorAll('.tb[data-tool]').forEach((b) => b.classList.toggle('on', (b as any).dataset.tool === t));
  layoutTools();
  appState.canvas.classList.toggle('cross', t !== 'main');
  $('#panel').classList.remove('min');
  renderOptionsPanel();
  requestMapRedraw();
}

/**
 * Revient à l'outil Choisir avec cet élément sélectionné : on peut le faire glisser tout de suite, et un nouveau
 * clic n'en pose pas un deuxième. Un panneau replié (sur téléphone) le reste, pour ne pas cacher la carte.
 */
export function selectPlacedItem(item: MapItem) {
  const panel = $('#panel'),
    wasFolded = panel.classList.contains('min');
  setTool('main');
  panel.classList.toggle('min', wasFolded);
  appState.selectedItem = { kind: 'obj', item };
  renderOptionsPanel();
  requestMapRedraw();
}

/** Composant ToolbarComponent : template + styles + initialisation des interactions. */
export const ToolbarComponent: ComponentDef = {
  selector: 'app-toolbar',
  template: `
<nav id="tools">
  <button class="tb on" data-tool="main" title="Choisir un élément pour le déplacer ou le modifier"><svg class="i" viewBox="0 0 24 24"><path d="M6 3l13 7-6 1.8L10.5 18z"/></svg><span class="tbl">Choisir</span></button>
  <button class="tb" data-tool="shape"><svg class="i" viewBox="0 0 24 24"><path d="M5 8c2-4 7-5 10-3s6 1 5 5-1 5-4 7-8 3-10 0-3-5-1-9z"/><path d="M9 11c1-1 3-1 4 0" stroke-dasharray="2 2"/></svg><span class="tbl">Forme</span></button>
  <button class="tb" data-tool="paint"><svg class="i" viewBox="0 0 24 24"><path d="M18.5 3.5l2 2-8.5 8.5-2-2zM9.5 12.5c-3 0-4.2 2-4.2 4s-.8 2.8-2.3 3.5c3.2 1.2 8.5.3 8.5-5.5"/></svg><span class="tbl">Peindre</span></button>
  <button class="tb" data-tool="deco"><svg class="i" viewBox="0 0 24 24"><path d="M7 17a3 3 0 106 0 3 3 0 00-6 0zM14 9a2.5 2.5 0 105 0 2.5 2.5 0 00-5 0zM4 8l2-3 2 3zM16 19l1.5-2.5L19 19z"/></svg><span class="tbl">Décors</span></button>
  <button class="tb" data-tool="place"><svg class="i" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4zM10 20v-5h4v5"/></svg><span class="tbl">Placer</span></button>
  <button class="tb" data-tool="trace"><svg class="i" data-icon="trace" viewBox="0 0 24 24"><path d="M4 19c4-8 8 2 12-6 1.5-3 3-5 4-6"/><circle cx="4" cy="19" r="1.6"/><circle cx="20" cy="7" r="1.6"/></svg><svg class="i" data-icon="river" viewBox="0 0 24 24" hidden><path d="M7 3c3 3-2 6 1 9s-2 6 1 9M14 3c3 3-2 6 1 9s-2 6 1 9"/></svg><svg class="i" data-icon="road" viewBox="0 0 24 24" hidden><path d="M7 21L10 3M17 21L14 3M12 6v2M12 11v2M12 16v2"/></svg><span class="tbl">Tracer</span></button>
  <button class="tb" data-tool="realm"><svg class="i" viewBox="0 0 24 24"><path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/></svg><span class="tbl">Royaumes</span></button>
  <button class="tb" data-tool="text"><svg class="i" viewBox="0 0 24 24"><path d="M5 7V4h14v3M12 4v16M9 20h6"/></svg><span class="tbl">Texte</span></button>
  <div class="tgrp" id="tbGameMaster" hidden>Pour le MJ</div>
  <button class="tb" data-tool="measure"><svg class="i" viewBox="0 0 24 24"><path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/></svg><span class="tbl">Règle</span></button>
  <button class="tb" data-tool="annot"><svg class="i" viewBox="0 0 24 24"><path d="M4 20l4-1 10.5-10.5-3-3L5 16zM14 7l3 3M13 20h7"/></svg><span class="tbl">Notes MJ</span></button>
  <button class="tb" data-tool="fog" title="Cacher la carte aux joueurs et la révéler au fil de la partie"><svg class="i" viewBox="0 0 24 24"><path d="M7 15a4 4 0 01.5-8 5 5 0 019.3 1.3A3.4 3.4 0 0117 15zM4 18.5h10M17 18.5h3M8 21.5h9"/></svg><span class="tbl">Brouillard</span></button>
  <button class="tb" data-tool="party" title="Suivre le voyage des joueurs : leur pion, leur chemin et les jours de route"><svg class="i" viewBox="0 0 24 24"><circle cx="15" cy="5.5" r="2.5"/><path d="M12.5 17c1-2.5 1.2-4.5 1-7h3c-.2 2.5 0 4.5 1 7zM11.5 20h7M3 20c1.5-1 .5-2.5 2-3.5M6.500 14c1.5-.5 1.5-2 2.5-3"/></svg><span class="tbl">Groupe</span></button>
  <button class="tb" id="tbMore" hidden><svg class="i" viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/></svg><span id="tbMoreL">Plus</span></button>
  <button class="tb" data-tool="erase"><svg class="i" viewBox="0 0 24 24"><path d="M8 20h12M4.5 15.5l9-9 6 6-7.5 7.5H8.5z"/></svg><span class="tbl">Gomme</span></button>
</nav>
`,
  styles: `
#tools{grid-area:tools;display:flex;flex-direction:column;gap:4px;padding:8px 6px;background:var(--bar);border-right:1px solid var(--line)}
.tb{display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 2px;border-radius:12px;background:none;border:0;color:var(--mut);font-size:13px}
.tb:hover{background:var(--chip);color:var(--ink)}
.tb.on{background:var(--chip2);color:var(--acc)}
.tgrp{margin:10px 0 0;padding-top:8px;border-top:1px solid var(--line);font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--mut);text-align:center;line-height:1.2}
#tools [data-tool=erase]{margin-top:8px;position:relative}
#tools [data-tool=erase]::before{content:'';position:absolute;left:8px;right:8px;top:-6px;border-top:1px solid var(--line)}
@media(max-width:760px){#tools .tgrp{display:none}#tools [data-tool=erase]{margin-top:0}#tools [data-tool=erase]::before{display:none}#tools{flex-direction:row;border-right:0;border-top:1px solid var(--line);padding:4px 4px calc(4px + env(safe-area-inset-bottom))}.tb{flex:1;padding:6px 0;font-size:13px}}
/* téléphone couché : tous les outils ne tiennent pas en hauteur, la barre défile */
@media(min-width:761px) and (max-height:700px){#tools{overflow-y:auto;scrollbar-width:none}.tb{flex:none;padding:5px 2px}}
`,
  init(): void {
    mobileQ.addEventListener ? mobileQ.addEventListener('change', layoutTools) : mobileQ.addListener(layoutTools);
    $('#tbMore').onclick = () => {
      const pop = $('#toolPop');
      if (!pop.hidden) {
        pop.hidden = true;
        return;
      }
      pop.innerHTML = toolOverflow()
        .map((t) => {
          const b = document.querySelector(`.tb[data-tool="${t}"]`);
          return `<button data-t="${t}" class="${t === appState.activeTool ? 'on' : ''}">${b.querySelector('svg:not([hidden])').outerHTML}${escapeHtml(b.querySelector('.tbl').textContent)}</button>`;
        })
        .join('');
      pop.hidden = false;
    };
    // toucher ailleurs referme le menu « Plus »
    document.addEventListener('pointerdown', (e) => {
      if (!(e.target as Element).closest('#toolPop, #tbMore')) $('#toolPop').hidden = true;
    });
    $('#toolPop').addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]');
      if (b) runWithLoadingBadge(() => setTool(b.dataset.t));
    });
    document
      .querySelectorAll<HTMLElement>('.steps [data-step]')
      .forEach((button) => (button.onclick = () => runWithLoadingBadge(() => setEditStep(button.dataset.step))));
    document
      .querySelectorAll('.tb[data-tool]')
      .forEach((b) => ((b as any).onclick = () => runWithLoadingBadge(() => setTool((b as any).dataset.tool))));
  },
};
