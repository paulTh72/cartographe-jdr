/**
 * assets
 * Accès aux définitions d’icônes et taille minimale à l’écran.
 */
import { appState } from '../core/state.js';
import { CITY_ASSETS } from './city-assets.js';
import { WORLD_ASSETS } from './world-assets.js';
import { keepsTrueLength } from '../models/bridge.model.js';

export const assetDefinition = (t, k?) =>
  (k || (appState.currentMap && appState.currentMap.kind)) === 'city'
    ? CITY_ASSETS[t] || WORLD_ASSETS[t]
    : WORLD_ASSETS[t] || CITY_ASSETS[t];

/** Rayon minimal à l'écran d'une icône à 100 %, en pixels : une part fixe, plus une part de son propre rayon. */
const MIN_SCREEN_RADIUS = 6;
const MIN_SCREEN_RADIUS_SHARE = 0.45;
/** Zoom, par rapport à la carte entière, à partir duquel ce rayon minimal s'applique en entier. */
const FULL_MINIMUM_ZOOM = 2;
/** Vitesse à laquelle le rayon minimal diminue quand on dézoome, et la plus petite part qu'il en reste. */
const MINIMUM_SHRINK_POWER = 0.6;
const SMALLEST_MINIMUM_SHARE = 0.28;

/**
 * Échelle à laquelle dessiner une icône : la taille choisie. Sur la carte du monde dézoomée, les petites icônes sont
 * agrandies pour rester lisibles, mais toujours en proportion de cette taille : le curseur « Taille » agit partout.
 */
export const iconScale = (item, definition, isExport) => {
  const ownScale = item.s || 1;
  // un pont étiré ou mis à la taille de l'eau garde sa vraie longueur, pour toujours toucher les deux rives
  if (keepsTrueLength(item)) return ownScale;
  // une vague ou un monstre est déjà grand : lisible de loin, il garde la même taille que dans l'image exportée
  if (definition.keepsChosenSize) return ownScale;
  if (isExport || !appState.currentMap || appState.currentMap.kind !== 'world') return ownScale;
  // taille plancher à l'écran, qui diminue quand on dézoome : à 2× la vue
  // d'ensemble on garde la taille lisible, puis l'icône rétrécit doucement.
  const zoom = appState.viewport.s / fitScale(),
    minimumShare = Math.max(
      SMALLEST_MINIMUM_SHARE,
      Math.min(1, Math.pow(zoom / FULL_MINIMUM_ZOOM, MINIMUM_SHRINK_POWER)),
    ),
    minimumRadius = (MIN_SCREEN_RADIUS + definition.r * MIN_SCREEN_RADIUS_SHARE) * minimumShare;
  return ownScale * Math.max(1, minimumRadius / (definition.r * appState.viewport.s));
};

/** Échelle de la vue « carte entière » (sans marge d'interface). */
function fitScale() {
  const w = (appState.canvas && appState.canvas.clientWidth) || 600,
    h = (appState.canvas && appState.canvas.clientHeight) || 400;
  return (
    Math.min(w / (appState.currentMap.w * appState.cellSize), h / (appState.currentMap.h * appState.cellSize)) || 1
  );
}
