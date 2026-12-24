/**
 * breach-image
 * Dessine la brèche d'une muraille en ruine posée sur un plan de ville. Son image est gardée : chaque brèche compte des
 * centaines de traits.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem, MapPath } from '../../models/map.model.js';
import { wallStyleOf } from '../../models/wall-style.model.js';
import { outwardSideOf, townCenterOf } from '../city-walls/wall-geometry.js';
import { wallUnderItem } from '../wall-styles/styled-wall-items.js';
import { type WallImage, drawWallImage, imageResolutionFor, paintWallImage } from '../wall-styles/wall-image.js';
import { BREACH_DESIGNS } from './breach-designs.js';
import { BreachScene, type BreachSetting } from './breach-scene.js';

/** Demi-côté de l'image : le lierre et les pierres dépassent de la brèche. */
const IMAGE_HALF_SIZE = 56;
/** Graine du premier modèle, et écart entre deux modèles : celles de la planche validée. */
const FIRST_SEED = 31;
const SEED_STEP = 17;
/** Images gardées au plus : les brèches d'une carte, dans quelques finesses. */
const MOST_IMAGES = 24;

const breachImages = new Map<string, WallImage>();

/** Le modèle d'une brèche, d'après son nombre enregistré entre 0 et 1. */
const designIndexOf = (breach?: Pick<MapItem, 'v'>) =>
  Math.min(BREACH_DESIGNS.length - 1, Math.floor((breach?.v ?? 0) * BREACH_DESIGNS.length));

/**
 * De quel côté d'une brèche de direction `angle` est la campagne, d'après le mur percé : +1 à droite, -1 à gauche.
 * La brèche n'enregistre pas ce côté : il reste juste quand le plan de la ville est retourné.
 */
function outwardSideAt(breach: Pick<MapItem, 'x' | 'y'>, angle: number, wall: MapPath | null): number {
  if (!wall) return 1;
  const isNearStart = distanceTo(breach, wall.pts[0]) < distanceTo(breach, wall.pts.at(-1)),
    [from, to] = isNearStart ? wall.pts : wall.pts.slice(-2),
    follows = (to[0] - from[0]) * Math.cos(angle) + (to[1] - from[1]) * Math.sin(angle);
  return Math.sign(follows || 1) * outwardSideOf(wall.pts, townCenterOf(wall));
}

const distanceTo = ({ x, y }: Pick<MapItem, 'x' | 'y'>, point: number[]) => Math.hypot(point[0] - x, point[1] - y);

/** L'image d'une brèche, peinte une fois par modèle, sens du mur, style et finesse. */
function breachImage(designIndex: number, setting: BreachSetting, resolution: number): WallImage {
  const { angle, outwardSide, wallStyle } = setting,
    key = [designIndex, angle, outwardSide, wallStyle, activeMapStyle.current.id, resolution].join('|'),
    side = 2 * IMAGE_HALF_SIZE,
    frame = { left: -IMAGE_HALF_SIZE, top: -IMAGE_HALF_SIZE, width: side, height: side };
  let image = breachImages.get(key);
  if (!image) {
    if (breachImages.size >= MOST_IMAGES) breachImages.clear();
    image = paintWallImage(frame, resolution, FIRST_SEED + designIndex * SEED_STEP, (pen) =>
      BREACH_DESIGNS[designIndex](new BreachScene(pen, setting)),
    );
    breachImages.set(key, image);
  }
  return image;
}

/** Dessine une brèche, centrée sur l'origine d'un repère déjà tourné de son angle, dans le style de la muraille percée. */
export function drawBreach(c: CanvasRenderingContext2D, breach?: MapItem) {
  const angle = breach?.r ?? 0,
    wall = breach ? wallUnderItem(breach) : null,
    setting = {
      angle,
      outwardSide: outwardSideAt(breach, angle, wall),
      wallStyle: wall ? wallStyleOf(wall) : null,
    },
    image = breachImage(designIndexOf(breach), setting, imageResolutionFor(c));
  c.save();
  // l'image est peinte dans le sens du mur, avec la lumière de la carte : on défait la rotation du repère
  c.rotate(-angle);
  drawWallImage(c, image);
  c.restore();
}
