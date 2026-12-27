/**
 * phone-sheet
 * Sur téléphone et sur tablette debout, le panneau d'options est une feuille en bas de l'écran. Au repos, elle ne
 * montre que l'essentiel de l'outil, pour laisser la place à la carte ; on la tire vers le haut (ou on touche « Options ») pour tout voir, et
 * elle passe alors par-dessus la carte sans la déplacer. Sur ordinateur, le panneau est toujours entier.
 */
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { COMPACT_SCREEN } from '../../core/utils/screen.util.js';
import { toolOptions } from '../../models/editor.model.js';
import { hideSidePanel } from './side-panel-toggle.js';

/** Écran où le panneau devient une feuille. */
const sheetScreen = window.matchMedia(COMPACT_SCREEN);

/** Le doigt tire la feuille à partir de cette distance (pixels) ; en dessous, c'est un simple toucher. */
const SWIPE_DISTANCE = 24;

/** Languette de la feuille, à placer en haut du panneau. */
export const SHEET_HANDLE_TEMPLATE = `<button id="pCol" title="Montrer toutes les options" aria-expanded="false" aria-controls="opts"><i></i><span>Options</span><svg class="i" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button>`;

/** Styles de la feuille. */
export const SHEET_STYLES = `
#pCol,.quickacts,.sw.more{display:none}
@media ${COMPACT_SCREEN}{
  body{position:relative}
  .sw.more{display:flex}.open-catalogue{display:none}#opts>*{scroll-margin-top:42px}
  #panel.min .msbox{flex-direction:row;overflow-x:auto;margin:0 0 6px}#panel.min .msr{flex:none}#panel.min .msr~.help{display:none}#panel.min .help{margin:0}
  #panel{border-left:0;border-top:1px solid var(--line);border-radius:16px 16px 0 0;padding:0 12px 10px}
  #panel:not(.min){position:absolute;left:0;right:0;bottom:0;max-height:62dvh;z-index:5;box-shadow:0 -10px 30px rgba(0,0,0,.5)}
  #panel.min{overflow:hidden;touch-action:pan-x;padding-bottom:6px}
  #panel.min .ph:has(+ #opts .essential),#panel.min #opts>:not(.essential),#panel.min .selacts{display:none}
  #panel.min .quickacts{display:grid}
  #panel.min .blk,#panel.min .selhead,#panel.min .btns{margin-bottom:6px}#panel.min .essential .lab{display:none}
  #panel.min .ph{margin:0;padding-bottom:4px}
  #pCol{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:flex-end;gap:4px;width:calc(100% + 24px);min-height:34px;margin:0 -12px;padding:0 14px;border:0;background:var(--bar);color:var(--mut);font-size:13px;touch-action:none}
  #pCol i{position:absolute;left:calc(50% - 20px);top:9px;width:40px;height:4px;border-radius:4px;background:var(--mut);opacity:.6}
  #pCol svg{width:18px;height:18px}#panel:not(.min) #pCol svg{transform:rotate(180deg)}
}
.quickacts{grid-auto-flow:column;grid-auto-columns:1fr;gap:6px}
.sw.more{justify-content:center}
`;

/** Ce que la feuille au repos garde pour chaque outil : des boutons ou curseurs (leur `data-act`), ou une classe (`.msbox`). */
const ESSENTIAL_CONTROLS: Record<string, () => string[]> = {
  main: () => (toolOptions.isPlaying ? ['.help'] : toolOptions.multiSelect ? ['multi', 'paste'] : ['paste']),
  shape: () => ['smode', 'sadd'],
  paint: () => ['entry', 'dist'],
  place: () => ['entry'],
  deco: () => ['entry'],
  trace: () => (toolOptions.pathSmoothMode ? ['tmode', 'size'] : ['path']),
  realm: () => ['realm-mode', 'wire'],
  text: () => ['txt'],
  measure: () => ['.msbox', 'ms-undo'],
  annot: () => ['annt'],
  fog: () => (appState.currentMap.fog ? ['fog-mode', 'fog-gesture'] : ['fog-cover']),
  party: () => (appState.currentMap.party ? ['.msbox', 'party-back'] : ['.help']),
  erase: () => ['emode', 'size'],
};

/** Ce qu'elle garde quand quelque chose est sélectionné : son nom, ses actions courantes, ou la forme du tracé. */
const ESSENTIAL_SELECTION_CONTROLS = [
  'sel-close',
  'sel-settings',
  'sel-edit',
  'p-shape',
  'p-shape-n',
  'p-shape-done',
  'm-copy',
];

/** Marque les blocs du panneau que la feuille au repos montre. */
export function markEssentialBlocks() {
  const controls = appState.selectedItem
    ? ESSENTIAL_SELECTION_CONTROLS
    : (ESSENTIAL_CONTROLS[appState.activeTool]?.() ?? []);
  for (const block of $('#opts').children as HTMLCollectionOf<HTMLElement>) {
    const isEssential = controls.some((control) =>
      control.startsWith('.') ? block.matches(control) : block.querySelector(`[data-act="${control}"]`),
    );
    block.classList.toggle('essential', isEssential);
  }
}

/** Ramène la feuille à l'essentiel, ou la déplie (et remontre le panneau de droite, s'il était caché). */
export function foldPanel(folded: boolean) {
  if (!folded) hideSidePanel(false);
  const panel = $('#panel');
  if (panel.classList.contains('min') === folded) return;
  panel.classList.toggle('min', folded);
  panel.scrollTop = 0;
  const handle = $('#pCol');
  handle.title = folded ? 'Montrer toutes les options' : 'Réduire les options';
  handle.querySelector('span').textContent = folded ? 'Options' : 'Réduire';
  handle.setAttribute('aria-expanded', String(!folded));
}

/** Un glissement vers le haut déplie la feuille, vers le bas la réduit ; dépliée, seule la languette se tire. */
function listenToSwipes() {
  const panel = $('#panel');
  let startY: number | null = null;
  panel.addEventListener('pointerdown', (event: PointerEvent) => {
    const canPull = panel.classList.contains('min') || (event.target as Element).closest('#pCol');
    startY = sheetScreen.matches && canPull ? event.clientY : null;
  });
  // sur la fenêtre : une souris sort de la feuille dès qu'elle la tire vers le haut
  window.addEventListener('pointermove', (event: PointerEvent) => {
    if (startY === null || Math.abs(event.clientY - startY) < SWIPE_DISTANCE) return;
    foldPanel(event.clientY > startY);
    startY = null;
  });
  for (const endOfTouch of ['pointerup', 'pointercancel']) window.addEventListener(endOfTouch, () => (startY = null));
}

/** Branche la languette et les gestes ; toucher la carte réduit la feuille, pour voir ce qu'on y fait. */
export function initPhoneSheet() {
  $('#pCol').onclick = () => foldPanel(!$('#panel').classList.contains('min'));
  listenToSwipes();
  $('#stage').addEventListener('pointerdown', (event: PointerEvent) => {
    if (event.target === appState.canvas) foldPanel(true);
  });
}
