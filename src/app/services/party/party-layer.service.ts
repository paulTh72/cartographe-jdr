/**
 * party-layer.service
 * Dessine le groupe sur la carte ouverte : son chemin, les signes de ses étapes, puis le pion au bout.
 * Il est sous le brouillard : le pion ne dévoile jamais un endroit que le MJ cache encore.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { drawPartyToken, partyTokenGrowth } from '../../drawing/party/party-token-image.js';
import { drawPartyTrail, partyTrailGrowth } from '../../drawing/party/party-trail.js';
import { toolOptions } from '../../models/editor.model.js';

/** Le chemin à dessiner : celui de la carte, prolongé par le glissé en cours. */
function shownCourse(): number[][] {
  const { currentMap, pointerGesture } = appState,
    draggedLine = pointerGesture?.type === 'party' ? pointerGesture.pts!.slice(1) : [];
  return [...currentMap.party!.course, ...draggedLine];
}

/** Le groupe est-il sur la carte, et son calque montré ? */
const isPartyShown = (): boolean => !!appState.currentMap.party && !toolOptions.hiddenLayers.groupe;

/** Dessine le chemin et ses étapes, sous les noms des lieux. Une image exportée garde les marques à leur taille normale. */
export function drawPartyCourse(c: CanvasRenderingContext2D, isExport: boolean) {
  if (!isPartyShown()) return;
  const course = shownCourse();
  drawPartyTrail(c, {
    course,
    // là où est le pion, il cache le signe d'étape
    halts: course.slice(0, -1).filter(([, , isHalt]) => isHalt),
    trail: appState.currentMap.party!.trail,
    styleId: activeMapStyle.current.id,
    growth: isExport ? 1 : partyTrailGrowth(appState.viewport.s),
  });
}

/** Dessine le pion au bout du chemin, par-dessus les noms. */
export function drawPartyPawn(c: CanvasRenderingContext2D, isExport: boolean) {
  if (!isPartyShown()) return;
  const course = shownCourse(),
    [x, y] = course[course.length - 1];
  drawPartyToken(c, appState.currentMap.party!.token, x, y, isExport ? 1 : partyTokenGrowth(appState.viewport.s));
}
