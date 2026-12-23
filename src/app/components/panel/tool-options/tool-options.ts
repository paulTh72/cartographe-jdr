/**
 * tool-options
 * Le contenu du panneau d’options pour chaque outil.
 * Chaque outil a sa fonction, qui renvoie le titre et le HTML du panneau.
 */
import { selectionToolOptions } from './selection-options.js';
import { shapeToolOptions, paintToolOptions, eraseToolOptions } from './terrain-options.js';
import { realmToolOptions, traceToolOptions, annotationToolOptions, measureToolOptions } from './drawing-options.js';
import { fogToolOptions } from './fog-options.js';
import { partyToolOptions } from './party-options.js';
import { placeToolOptions, decorationToolOptions, textToolOptions } from './placing-options.js';

/** Ce que le panneau affiche pour un outil : son titre et son contenu HTML. */
export interface ToolOptionsPanel {
  title: string;
  html: string;
}

/** Pour chaque outil (appState.activeTool), la fonction qui remplit le panneau. */
export const TOOL_OPTIONS: Record<string, (world: boolean) => ToolOptionsPanel> = {
  main: selectionToolOptions,
  shape: shapeToolOptions,
  paint: paintToolOptions,
  realm: realmToolOptions,
  measure: measureToolOptions,
  annot: annotationToolOptions,
  fog: fogToolOptions,
  party: partyToolOptions,
  deco: decorationToolOptions,
  trace: traceToolOptions,
  place: placeToolOptions,
  text: textToolOptions,
  erase: eraseToolOptions,
};
