/**
 * panel-inputs
 * Réactions du panneau d’options aux curseurs, cases à cocher, champs texte et listes.
 * Chaque famille de réglages a son fichier et sa table : le nom du réglage, et ce qu'il change.
 */
import { requestMapRedraw } from '../../../services/scene.service.js';
import { measureInput } from '../measure-panel.js';
import { MAP_INPUTS } from './map-inputs.js';
import type { PanelInputTable } from './panel-input.js';
import { SELECTION_INPUTS } from './selection-inputs.js';
import { TOOL_INPUTS } from './tool-inputs.js';

const PANEL_INPUTS: PanelInputTable = { ...TOOL_INPUTS, ...MAP_INPUTS, ...SELECTION_INPUTS };

/** Unité écrite après la valeur de ces curseurs. */
const INPUT_UNITS: Record<string, string> = {
  rot: '°',
  'o-rot': '°',
  pw: '%',
  sc: '%',
  'o-sc': '%',
  'o-span': '%',
  'p-w': '%',
  dsc: '%',
};

/** Un curseur, une case à cocher, un champ texte ou une liste du panneau a changé : on applique la valeur. */
export function onPanelInput(event: Event) {
  const control = event.target as HTMLInputElement,
    inputName = control.dataset.act;
  if (!inputName) return;
  if (measureInput(inputName, control.value)) {
    requestMapRedraw();
    return;
  }
  // cherché avant d'appliquer : le réglage peut redessiner le panneau
  const output = control.parentElement.querySelector('output');
  PANEL_INPUTS[inputName]?.({
    text: control.value,
    number: Number(control.value),
    checked: control.checked,
    realmCode: control.dataset.c,
  });
  if (output) output.textContent = control.value + (INPUT_UNITS[inputName] ?? '');
  requestMapRedraw();
}
