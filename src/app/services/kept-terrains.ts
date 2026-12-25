/**
 * kept-terrains
 * Garde l'image du terrain des dernières cartes ouvertes : revenir d'une ville à son monde repose l'image au lieu de
 * tout repeindre, ce qui prend une seconde ou plus.
 *
 * Étapes : noter l'état de la carte chaque fois que son terrain est peint en entier ; quand une autre carte s'ouvre,
 * copier l'image ; au retour, la reposer, puis repeindre seulement là où la carte a changé depuis l'état noté.
 */
import { appState } from '../core/state.js';
import { createMemoryCanvas } from '../core/utils/canvas.util.js';
import { toolOptions } from '../models/editor.model.js';
import { readHistoryStep } from '../models/history-step.js';
import { LAYERS_PAINTED_IN_TERRAIN } from '../models/layers.model.js';
import { serializeForHistory } from '../models/map-writing.js';
import { changedTerrain } from './terrain-changes.js';
import type { CellBox } from './world-decor.js';

/** Images gardées au plus. Plus : retours rapides sur plus de cartes, mais environ 25 Mo de mémoire chacune. */
const MOST_KEPT_TERRAINS = 2;

/** La carte telle qu'elle était quand son terrain a été peint en entier. */
interface PaintedMap {
  mapId: string;
  /** La carte, écrite comme une étape de l'historique. */
  step: string;
  /** Ce qui change le terrain sans être dans la carte : calques peints dedans et masqués, et taille de l'image. */
  setting: string;
}

interface KeptTerrain extends PaintedMap {
  image: HTMLCanvasElement;
}

/** La carte peinte sur chaque image de terrain : celle de l'écran, et celle, plus fine, d'un export. */
const paintedMaps = new WeakMap<HTMLCanvasElement, PaintedMap>();
/** Les images gardées, de la plus ancienne à la plus récente. */
let keptTerrains: KeptTerrain[] = [];

const currentSetting = () =>
  JSON.stringify([
    LAYERS_PAINTED_IN_TERRAIN.map((layer) => !!toolOptions.hiddenLayers[layer]),
    appState.terrainCanvas.width,
    appState.terrainCanvas.height,
  ]);

/** À appeler quand le terrain de la carte ouverte vient d'être peint en entier. */
export function rememberPaintedMap() {
  const { currentMap, terrainCanvas } = appState;
  paintedMaps.set(terrainCanvas, {
    mapId: currentMap.id,
    step: serializeForHistory(currentMap),
    setting: currentSetting(),
  });
}

/** À appeler quand l'image du terrain a été vidée par le navigateur : on ne la gardera pas tant qu'elle n'est pas repeinte. */
export const forgetPaintedMap = () => paintedMaps.delete(appState.terrainCanvas);

/** Garde l'image du terrain de la carte ouverte : à appeler juste avant d'ouvrir celle d'identifiant `nextMapId`. */
export function keepOpenTerrain(nextMapId: string) {
  const { currentMap, terrainCanvas } = appState,
    painted = paintedMaps.get(terrainCanvas);
  if (!currentMap) return;
  const others = keptTerrains.filter(({ mapId }) => mapId !== currentMap.id);
  // rouvrir la même carte sert à la redessiner : son terrain sera repeint en entier
  if (nextMapId === currentMap.id) keptTerrains = others;
  if (nextMapId === currentMap.id || painted?.mapId !== currentMap.id) return;
  // la plus ancienne image laisse sa place et ressert, mais jamais celle qu'on va reposer
  const oldest = others.findIndex(({ mapId }) => mapId !== nextMapId),
    recycled = others.length >= MOST_KEPT_TERRAINS ? others.splice(oldest, 1)[0].image : createMemoryCanvas();
  // changer la taille vide l'image, même si elle reste la même
  recycled.width = terrainCanvas.width;
  recycled.height = terrainCanvas.height;
  recycled.getContext('2d').drawImage(terrainCanvas, 0, 0);
  keptTerrains = [...others, { ...painted, image: recycled }];
}

/**
 * Repose l'image gardée de la carte ouverte sur le terrain, déjà mis à sa taille. Renvoie les cases où la carte a
 * changé depuis (null si rien n'a changé), ou `undefined` sans image à reposer.
 */
export function restoreKeptTerrain(): CellBox | null | undefined {
  const { currentMap, terrainCanvas, terrainCtx } = appState,
    kept = keptTerrains.find(({ mapId }) => mapId === currentMap.id);
  if (!kept || kept.setting !== currentSetting()) return undefined;
  const { image, ...painted } = kept;
  terrainCtx.drawImage(image, 0, 0);
  // l'image date toujours de l'état noté : ce qui change maintenant sera compté depuis lui
  paintedMaps.set(terrainCanvas, painted);
  return changedTerrain(readHistoryStep(kept.step), readHistoryStep(serializeForHistory(currentMap)));
}
