/**
 * earth-ribbon
 * Les routes et les sentiers du monde en ruban de terre : contour foncé, terre, touches d'ombre et de lumière.
 * Deux passes, pour que les carrefours restent ouverts : tous les contours, puis toutes les terres.
 */
import { appState } from '../../core/state.js';
import type { MapPath } from '../../models/map.model.js';
import { isRoadLook } from '../../models/road-look.model.js';
import { ROAD_MARKS } from '../road-marks.js';
import { cachedRibbonShape } from './ribbon-shape.js';
import { roadTones } from './road-tones.js';

/** Transparence des touches d'ombre et de lumière. */
const TOUCH_OPACITY = 0.7;

/** Les routes de la carte ouverte sont-elles en ruban de terre ? Sinon, elles gardent leurs pointillés d'avant. */
export const hasRibbonRoads = () => isRoadLook(appState.currentMap?.roadLook);

/** Ce tracé du monde se dessine-t-il en ruban de terre ? */
export const isRibbonRoad = (path: MapPath) => path.t in ROAD_MARKS && hasRibbonRoads();

/** Dessine une route ou un sentier ; `pass` 0 pour son contour, 1 pour ses dessus, rien pour les deux. */
export function drawEarthRibbon(c: CanvasRenderingContext2D, path: MapPath, pass?: number) {
  // les passes suivantes sont celles de l'eau profonde des rivières
  if (pass !== undefined && pass > 1) return;
  const tones = roadTones(),
    { ink, earth, shade, light } = cachedRibbonShape(path),
    fill = (shape: Path2D, color: string) => {
      c.fillStyle = color;
      c.fill(shape);
    };
  if (pass !== 1) fill(ink, tones.ink);
  if (pass === 0) return;
  fill(earth, tones.earth);
  c.save();
  c.globalAlpha *= TOUCH_OPACITY;
  fill(shade, tones.shade);
  fill(light, tones.light);
  c.restore();
}
