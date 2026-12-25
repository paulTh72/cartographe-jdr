/**
 * hand-mode
 * Le mode Main : un doigt déplace la carte, quel que soit l'outil. Quand on essaie quand même de se servir de l'outil,
 * un rappel dit pourquoi rien ne se passe.
 */
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import type { PointerGesture } from '../../../models/pointer-gesture.model.js';
import { toast } from '../../../shared/toast.service.js';

/** Outils qu'on passe en glissant le doigt : avec la Main, la carte bouge à la place. */
const DRAGGED_TOOLS = ['paint', 'erase', 'shape', 'deco', 'realm', 'trace', 'annot', 'fog'];

/** Le dernier outil pour lequel un glissé a déjà affiché le rappel, depuis que la Main est allumée. */
let toolRemindedOnDrag: string | null = null;

/** Bouton Main : allume ou éteint le mode. */
export function toggleHandMode() {
  appState.handMode = !appState.handMode;
  toolRemindedOnDrag = null;
  $('#fHand').classList.toggle('on', appState.handMode);
  toast(appState.handMode ? 'Main : un doigt déplace la carte' : 'Outil repris');
}

/** Fin d'un geste fait avec la Main allumée : rappelle qu'elle l'est, si on voulait sans doute se servir de l'outil. */
export function remindHandMode(gesture: PointerGesture) {
  if (!appState.handMode || !gesture.free) return;
  if (gesture.moved) {
    // glisser sert aussi à déplacer la carte exprès : une fois par outil suffit
    if (!DRAGGED_TOOLS.includes(appState.activeTool) || toolRemindedOnDrag === appState.activeTool) return;
    toolRemindedOnDrag = appState.activeTool;
  }
  toast('Mode Main allumé : éteignez-le pour utiliser l’outil');
}
