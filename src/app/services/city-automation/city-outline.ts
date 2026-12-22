/**
 * city-outline
 * Le contour d'une ville déjà commencée : l'enceinte qu'elle a, sinon une limite autour de ses rues et de ses places.
 */
import { appState } from '../../core/state.js';
import type { MapData } from '../../models/map.model.js';
import { chooseMainAxes, shapeOutline } from '../generators/city/city-streets.js';
import { type CityDraft, copyMapIntoDraft, followTracedWall, startCityDraft } from './city-draft.js';

/** Une nouvelle enceinte passe au moins à cette distance des rues secondaires déjà tracées. */
const WALL_DISTANCE_FROM_STREETS = 26;
/** Au-delà de cette part du rayon de la ville, une rue sort de la ville : l'enceinte ne l'entoure pas. */
const MAX_SURROUNDED_SHARE = 1.4;

/** Le contour de la ville : celui de l'enceinte déjà tracée, ou un nouveau qui entoure les rues existantes. */
export function shapeCity(draft: CityDraft, wantsNewWall: boolean) {
  const { c } = draft,
    keepsWall = draft.tracedWallRadius && (!wantsNewWall || draft.handmadeWalls.length > 0);
  shapeOutline(c);
  if (keepsWall) followTracedWall(draft);
  else surroundStreetsAndSquares(c);
  c.insideWalls = (x, y, margin = 0) =>
    Math.hypot(x - c.centerX, y - c.centerY) < c.wallRadius(c.angleFromCenter(x, y)) - margin;
}

/** Le milieu de chaque case de place. */
export const squarePoints = ({ squareCells, W }: CityDraft['c']) =>
  [...squareCells].map((cell) => [
    ((cell % W) + 0.5) * appState.cellSize,
    (Math.floor(cell / W) + 0.5) * appState.cellSize,
  ]);

/** Écarte le contour là où une rue secondaire ou une place déjà tracée irait plus loin que lui. */
function surroundStreetsAndSquares(c: CityDraft['c']) {
  const outline = c.wallRadius,
    points = [...c.streets.slice(c.axes.length).flatMap((street) => street.pts), ...squarePoints(c)],
    reaches = points
      .map(([x, y]) => ({ angle: c.angleFromCenter(x, y), distance: Math.hypot(x - c.centerX, y - c.centerY) }))
      .filter(({ angle, distance }) => distance < c.radius * MAX_SURROUNDED_SHARE);
  c.wallRadius = (angle) =>
    reaches.reduce(
      (radius, reach) =>
        c.angleDiff(angle, reach.angle) < WALL_DISTANCE_FROM_STREETS / reach.distance
          ? Math.max(radius, reach.distance + WALL_DISTANCE_FROM_STREETS)
          : radius,
      outline(angle),
    );
}

/** Lit le contour, les rues et les places de la ville dans un brouillon, sans rien changer à la carte. */
export function readCity(cityMap: MapData): CityDraft {
  const draft = startCityDraft(cityMap);
  copyMapIntoDraft(draft, cityMap);
  if (!draft.c.axes.length) chooseMainAxes(draft.c);
  shapeCity(draft, false);
  return draft;
}
