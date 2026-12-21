/**
 * settlement-fields.service
 * Les champs semés sur une carte déjà dessinée (« Peupler la carte », fiche d'un lieu), avec la même recette que les
 * mondes générés (generators/world/world-farmland). Autour des lieux automatiques, le terrain recouvert est gardé
 * avec la carte, pour le remettre quand on relance ou qu'on efface les lieux automatiques.
 */
import { appState } from '../core/state.js';
import type { MapItem } from '../models/map.model.js';
import { FIELDS, sowFarmland } from './generators/world/world-farmland.js';

/** Case où rien n'a été semé, dans `terrainUnderFields` (valeur enregistrée dans les cartes : ne pas changer). */
const NOTHING_SOWN = '0';
/** Taille de la case « de référence » sur laquelle les distances des champs sont réglées, en pixels. */
const REFERENCE_CELL_SIZE = 16;
/** Nombre de graines possibles pour le bruit qui découpe les champs. */
const SEED_COUNT = 1e5;

/**
 * Sème des champs, des moulins et des fermes autour de ces lieux de la carte ouverte. Avec `autoMark`,
 * les moulins et les fermes reçoivent cette marque et le terrain d'avant est gardé, pour retirer le tout avec les lieux ;
 * sans elle, les champs restent, comme peints à la main. Renvoie true si au moins une case est cultivée.
 */
export function sowFieldsAround(settlements: MapItem[], autoMark?: string): boolean {
  const worldMap = appState.currentMap,
    { cells, objs: items } = worldMap,
    terrainBefore = [...cells],
    itemCountBefore = items.length;
  sowFarmland(
    {
      worldMap,
      width: worldMap.w,
      height: worldMap.h,
      cellSize: appState.cellSize,
      scale: REFERENCE_CELL_SIZE / appState.cellSize,
      seed: Math.floor(Math.random() * SEED_COUNT),
      random: Math.random,
      cells,
    },
    settlements,
  );
  if (autoMark) {
    for (const item of items.slice(itemCountBefore)) item.auto = autoMark;
    const alreadyKept = worldMap.terrainUnderFields;
    worldMap.terrainUnderFields = terrainBefore.map((terrain, index) =>
      terrain === cells[index] ? (alreadyKept?.[index] ?? NOTHING_SOWN) : terrain,
    );
  }
  return terrainBefore.some((terrain, index) => terrain !== cells[index]);
}

/** Remet le terrain d'avant sous les champs semés, sauf là où l'on a repeint depuis. Renvoie true si une case a changé. */
export function clearSownFields(): boolean {
  const { cells, terrainUnderFields } = appState.currentMap;
  if (!terrainUnderFields) return false;
  let hasChanged = false;
  terrainUnderFields.forEach((terrain, index) => {
    if (terrain === NOTHING_SOWN || cells[index] !== FIELDS) return;
    cells[index] = terrain;
    hasChanged = true;
  });
  delete appState.currentMap.terrainUnderFields;
  return hasChanged;
}
