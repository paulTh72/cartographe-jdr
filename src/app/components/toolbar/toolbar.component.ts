/**
 * toolbar.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../core/component.js';
import { renderOptionsPanel } from '../panel/panel.component.js';
import { appState } from '../../core/state.js';
import { $, escapeHtml } from '../../core/utils/dom.util.js';
import { toolOptions } from '../../models/editor.model.js';
import { requestMapRedraw } from '../../services/scene.service.js';

const STEPS = {
    forme: ['main', 'shape'],
    terrain: ['main', 'paint', 'deco', 'trace', 'erase'],
    details: ['main', 'place', 'realm', 'trace', 'measure', 'annot', 'text', 'erase'],
  },
  PRIMARY = { forme: 'shape', terrain: 'paint', details: 'place' };

export function allowedTools() {
  return appState.currentMap && appState.currentMap.kind === 'world'
    ? STEPS[toolOptions.worldBuildStep]
    : ['main', 'place', 'paint', 'trace', 'deco', 'text', 'erase', 'annot', 'measure'];
}

const mobileQ = window.matchMedia('(max-width:760px)');

function toolOverflow() {
  const al = allowedTools();
  return mobileQ.matches && al.length > 5 ? al.slice(4) : [];
}

function layoutTools() {
  if (!appState.currentMap) return;
  const al = allowedTools(),
    ov = toolOverflow();
  document
    .querySelectorAll('.tb[data-tool]')
    .forEach((b) => ((b as any).hidden = !al.includes((b as any).dataset.tool) || ov.includes((b as any).dataset.tool)));
  const more = $('#tbMore');
  more.hidden = !ov.length;
  const act = ov.includes(appState.activeTool);
  more.classList.toggle('on', act);
  const ab = act && document.querySelector(`.tb[data-tool="${appState.activeTool}"]`);
  $('#tbMoreL').textContent = act && ab ? ab.textContent.trim() : 'Plus';
  $('#toolPop').hidden = true;
}

export function applyStep() {
  if (!appState.currentMap) return;
  const al = allowedTools(),
    wd = appState.currentMap.kind === 'world';
  layoutTools();
  $('#steps').hidden = !wd;
  document
    .querySelectorAll('#steps [data-step]')
    .forEach((b) => b.classList.toggle('on', (b as any).dataset.step === toolOptions.worldBuildStep));
  if (!al.includes(appState.activeTool)) setTool(wd ? PRIMARY[toolOptions.worldBuildStep] : 'main');
}

export function setEditStep(s) {
  toolOptions.worldBuildStep = s;
  toolOptions.worldPathType = s === 'terrain' ? 'riviere' : 'route';
  applyStep();
  setTool(PRIMARY[s]);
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

/** Composant ToolbarComponent : template + styles + initialisation des interactions. */
export const ToolbarComponent: ComponentDef = {
  selector: 'app-toolbar',
  template: `
<nav id="tools">
  <button class="tb on" data-tool="main"><svg class="i" viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M12 3L9 6m3-3l3 3M12 21l-3-3m3 3l3-3M3 12l3-3m-3 3l3 3M21 12l-3-3m3 3l-3 3"/></svg>Déplacer</button>
  <button class="tb" data-tool="shape"><svg class="i" viewBox="0 0 24 24"><path d="M5 8c2-4 7-5 10-3s6 1 5 5-1 5-4 7-8 3-10 0-3-5-1-9z"/><path d="M9 11c1-1 3-1 4 0" stroke-dasharray="2 2"/></svg>Forme</button>
  <button class="tb" data-tool="paint"><svg class="i" viewBox="0 0 24 24"><path d="M18.5 3.5l2 2-8.5 8.5-2-2zM9.5 12.5c-3 0-4.2 2-4.2 4s-.8 2.8-2.3 3.5c3.2 1.2 8.5.3 8.5-5.5"/></svg>Peindre</button>
  <button class="tb" data-tool="deco"><svg class="i" viewBox="0 0 24 24"><path d="M7 17a3 3 0 106 0 3 3 0 00-6 0zM14 9a2.5 2.5 0 105 0 2.5 2.5 0 00-5 0zM4 8l2-3 2 3zM16 19l1.5-2.5L19 19z"/></svg>Détails</button>
  <button class="tb" data-tool="realm"><svg class="i" viewBox="0 0 24 24"><path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/></svg>Royaumes</button>
  <button class="tb" data-tool="measure"><svg class="i" viewBox="0 0 24 24"><path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/></svg>Règle</button>
  <button class="tb" data-tool="annot"><svg class="i" viewBox="0 0 24 24"><path d="M4 20l4-1 10.5-10.5-3-3L5 16zM14 7l3 3M13 20h7"/></svg>Notes MJ</button>
  <button class="tb" data-tool="trace"><svg class="i" viewBox="0 0 24 24"><path d="M4 19c4-8 8 2 12-6 1.5-3 3-5 4-6"/><circle cx="4" cy="19" r="1.6"/><circle cx="20" cy="7" r="1.6"/></svg>Tracer</button>
  <button class="tb" data-tool="place"><svg class="i" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4zM10 20v-5h4v5"/></svg>Placer</button>
  <button class="tb" data-tool="text"><svg class="i" viewBox="0 0 24 24"><path d="M5 7V4h14v3M12 4v16M9 20h6"/></svg>Texte</button>
  <button class="tb" id="tbMore" hidden><svg class="i" viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/></svg><span id="tbMoreL">Plus</span></button>
  <button class="tb" data-tool="erase"><svg class="i" viewBox="0 0 24 24"><path d="M8 20h12M4.5 15.5l9-9 6 6-7.5 7.5H8.5z"/></svg>Gomme</button>
</nav>
`,
  styles: `
#tools{grid-area:tools;display:flex;flex-direction:column;gap:4px;padding:8px 6px;background:var(--bar);border-right:1px solid var(--line)}
.tb{display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 2px;border-radius:12px;background:none;border:0;color:var(--mut);font-size:13px}
.tb:hover{background:var(--chip);color:var(--ink)}
.tb.on{background:var(--chip2);color:var(--acc)}
@media(max-width:760px){#tools{flex-direction:row;border-right:0;border-top:1px solid var(--line);padding:4px 4px calc(4px + env(safe-area-inset-bottom))}.tb{flex:1;padding:6px 0;font-size:13px}}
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
          return `<button data-t="${t}" class="${t === appState.activeTool ? 'on' : ''}">${b.querySelector('svg').outerHTML}${escapeHtml(b.textContent.trim())}</button>`;
        })
        .join('');
      pop.hidden = false;
    };
    $('#toolPop').addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]');
      if (b) setTool(b.dataset.t);
    });
    document.querySelectorAll('#steps [data-step]').forEach((b) => ((b as any).onclick = () => setEditStep((b as any).dataset.step)));
    document.querySelectorAll('.tb[data-tool]').forEach((b) => ((b as any).onclick = () => setTool((b as any).dataset.tool)));
  },
};
