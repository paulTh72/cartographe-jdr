/**
 * fog-layer.service
 * Pose le brouillard sur la carte : opaque pour les joueurs (mode présentation), en transparence pour le MJ.
 */
import { appState } from '../../core/state.js';
import { activeMapStyle } from '../../core/render-style.js';
import { FOG_TILE_WIDTH } from '../../drawing/fog/fog-tile.js';
import { fogTexture } from '../../drawing/fog/fog-texture.js';
import { toolOptions } from '../../models/editor.model.js';
import { fogMaskOf } from './fog-mask.js';

/** Opacité du brouillard pour le MJ, qui doit encore lire la carte dessous. */
const GAME_MASTER_OPACITY = 0.45;
/** Le motif se répète au plus ce nombre de fois sur la largeur : il grandit avec la carte. */
const MOST_REPEATS = 1.6;

/** L'image où le brouillard est composé avant d'être posé ; elle resert d'un dessin à l'autre. */
const layer = document.createElement('canvas');

/** Compose le brouillard dans `layer`, à la même place et à la même échelle que sur `target`. */
function composeFog(target: CanvasRenderingContext2D, width: number, height: number) {
  const { currentMap } = appState,
    styleId = activeMapStyle.current.id,
    texture = fogTexture(currentMap.fog!.look, styleId),
    mask = fogMaskOf(currentMap, currentMap.fog!, styleId),
    context = layer.getContext('2d')!,
    pattern = context.createPattern(texture, 'repeat')!,
    motifScale = Math.max(1, width / (FOG_TILE_WIDTH * MOST_REPEATS)) * (FOG_TILE_WIDTH / texture.width);
  // donner sa taille à l'image l'efface aussi
  layer.width = target.canvas.width;
  layer.height = target.canvas.height;
  context.setTransform(target.getTransform());
  pattern.setTransform(new DOMMatrix().scale(motifScale));
  context.fillStyle = pattern;
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = 'source-atop';
  context.drawImage(mask.rim, 0, 0, width, height);
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(mask.cover, 0, 0, width, height);
  return mask;
}

/**
 * Dessine le brouillard de la carte ouverte, s'il y en a un. Il n'apparaît ni à l'export ni à l'impression, sauf sur une
 * carte de joueurs : il n'y a rien de vrai dessous.
 */
export function drawFog(c: CanvasRenderingContext2D, isExport: boolean) {
  const { currentMap, presentationMode } = appState;
  if (!currentMap.fog) return;
  const isOpaque = presentationMode || !!currentMap.forPlayers;
  if (!currentMap.forPlayers && (isExport || (toolOptions.hiddenLayers.brouillard && !presentationMode))) return;
  const width = currentMap.w * appState.cellSize,
    height = currentMap.h * appState.cellSize,
    mask = composeFog(c, width, height);
  c.save();
  c.globalAlpha = isOpaque ? 1 : GAME_MASTER_OPACITY;
  c.drawImage(mask.cast, 0, 0, width, height);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(layer, 0, 0);
  c.restore();
}
