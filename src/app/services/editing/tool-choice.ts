/**
 * tool-choice
 * Ce qui est choisi dans l'outil en cours, selon que la carte est un monde ou un plan de ville.
 */
import { appState } from '../../core/state.js';
import { toolOptions } from '../../models/editor.model.js';

/** Type de tracé choisi pour l'outil Tracer. */
export const currentPathType = () =>
  appState.currentMap.kind === 'world' ? toolOptions.worldPathType : toolOptions.cityPathType;

/** Type de lieu ou de bâtiment choisi pour l'outil Placer. */
export const currentAssetType = () =>
  appState.currentMap.kind === 'world' ? toolOptions.worldAssetType : toolOptions.cityAssetType;

/** Les cases que peint l'outil Peindre : le sol, ou les quartiers d'un plan de ville. */
export function paintedLayer() {
  return appState.currentMap.kind === 'city' && toolOptions.cityPaintLayer === 'quartiers'
    ? appState.currentMap.dist
    : appState.currentMap.cells;
}

/** Le code (terrain ou quartier) choisi pour l'outil Peindre. */
export function chosenPaintCode() {
  return appState.currentMap.kind === 'world'
    ? toolOptions.worldTerrain
    : toolOptions.cityPaintLayer === 'quartiers'
      ? toolOptions.cityDistrict
      : toolOptions.cityTerrain;
}
