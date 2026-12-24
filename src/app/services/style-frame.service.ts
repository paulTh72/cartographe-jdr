/**
 * style-frame.service
 * Cadre qui va avec chaque style : mis sur les cartes nouvelles, puis changé en même temps que le style,
 * sauf si un autre cadre a été choisi dans la mise en page. Une carte déjà enregistrée garde le sien.
 */
import { DEFAULT_LAYOUT } from '../models/layout.model.js';
import type { MapData } from '../models/map.model.js';

/** Cadre de chaque style (noms enregistrés dans les cartes : voir map-frames/map-frame et layout.drawing). */
const FRAME_OF_STYLE: Record<string, string> = {
  aquarelle: 'filetLave',
  brigandine: 'damier',
  dnd_encre: 'pierres',
  dnd_atlas: 'rouge',
  pirate: 'brule',
};

const frameOfStyle = (styleId: string): string => FRAME_OF_STYLE[styleId] ?? DEFAULT_LAYOUT.border;

/** Donne à une carte nouvelle le cadre du style `styleId`. */
export function frameNewMap(map: MapData, styleId: string) {
  map.lay = { ...(map.lay || {}), border: frameOfStyle(styleId) };
}

/** Remplace le cadre du style quitté par celui du nouveau ; un cadre choisi à la main reste en place. */
export function matchFrameToStyle(map: MapData, previousStyleId: string, styleId: string) {
  const frame = map.lay?.border ?? DEFAULT_LAYOUT.border,
    // le filet simple est celui des cartes faites avant que chaque style ait son cadre
    isChosenByHand = frame !== DEFAULT_LAYOUT.border && frame !== frameOfStyle(previousStyleId);
  if (!isChosenByHand) frameNewMap(map, styleId);
}
