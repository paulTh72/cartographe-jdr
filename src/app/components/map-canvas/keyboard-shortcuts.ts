/**
 * keyboard-shortcuts
 * Raccourcis clavier de la carte : copier / coller une zone, annuler / rétablir, supprimer,
 * Échap, chiffres pour changer d'outil, barre d'espace pour déplacer la carte.
 */
import { hideFiche } from '../fiche/fiche.component.js';
import { setPresent } from '../header/header.component.js';
import { renderOptionsPanel } from '../panel/panel.component.js';
import { deleteSelection } from '../panel/panel-actions/selection-actions.js';
import { allowedTools, setTool } from '../toolbar/toolbar.component.js';
import { appState } from '../../core/state.js';
import { $ } from '../../core/utils/dom.util.js';
import { toolOptions } from '../../models/editor.model.js';
import { copyZone } from '../../services/clipboard.service.js';
import { redo, undo } from '../../services/history.service.js';
import { requestViewRedraw } from '../../services/scene.service.js';
import { runWithLoadingBadge } from '../../shared/loading-badge.service.js';
import { toast } from '../../shared/toast.service.js';
import { runWireShortcut } from './gestures/realm-wire-gesture.js';
import { keyboardHand } from './gestures/pointers.js';

/** Branche les raccourcis clavier sur la fenêtre. */
export function listenToKeyboardShortcuts() {
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') keyboardHand.spaceHeld = false;
  });
  window.addEventListener('keydown', onKeyDown);
}

/** Vrai si l'utilisateur écrit dans un champ texte : les raccourcis ne doivent pas lui voler ses lettres. */
function isTypingInField(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  return !!(
    element &&
    element.closest &&
    (element.closest('textarea') ||
      (element.tagName === 'INPUT' && !['range', 'checkbox', 'button'].includes((element as HTMLInputElement).type)))
  );
}

/** Une touche est enfoncée : on applique le raccourci correspondant. */
function onKeyDown(e: KeyboardEvent) {
  if (e.code === 'Space' && !(e.target as HTMLElement)?.closest?.('input,textarea,select,button')) {
    keyboardHand.spaceHeld = true;
    e.preventDefault();
  }
  if (isTypingInField(e.target)) return;
  const key = (e.key || '').toLowerCase();
  if (runWireShortcut(key, e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && runControlShortcut(e, key)) return;
  if ((key === 'delete' || key === 'backspace') && appState.selectedItem && !toolOptions.isPlaying) {
    e.preventDefault();
    deleteSelection();
    return;
  }
  if (key === 'escape') return closeOrUnselect();
  const toolIndex = '123456'.indexOf(key),
    tools = allowedTools();
  if (toolIndex >= 0 && toolIndex < tools.length && !e.ctrlKey && !e.metaKey) setTool(tools[toolIndex]);
}

/** Ctrl (ou Cmd) + C, V, Z, Y. Renvoie true si la touche était un raccourci. */
function runControlShortcut(e: KeyboardEvent, key: string): boolean {
  if (key === 'c' && appState.selectedItem && appState.selectedItem.kind === 'multi') {
    e.preventDefault();
    copyZone();
    return true;
  }
  if (key === 'v' && appState.mapClipboard && !toolOptions.isPlaying) {
    e.preventDefault();
    if (appState.activeTool !== 'main') setTool('main');
    toolOptions.pasteMode = true;
    renderOptionsPanel();
    toast("Touchez la carte à l'endroit où coller");
    return true;
  }
  if (key === 'z' || key === 'y') {
    e.preventDefault();
    if (!e.altKey) e.stopPropagation();
    runWithLoadingBadge(key === 'y' || e.shiftKey ? redo : undo);
    return true;
  }
  return false;
}

/** Échap : ferme la fiche ouverte, sinon quitte la présentation, sinon désélectionne. */
function closeOrUnselect() {
  if (!$('#fiche').hidden) {
    hideFiche();
    return;
  }
  if (appState.presentationMode) setPresent(false);
  else {
    appState.selectedItem = null;
    renderOptionsPanel();
    requestViewRedraw();
  }
}
