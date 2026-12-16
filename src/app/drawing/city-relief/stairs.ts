/**
 * stairs
 * Escaliers taillés dans la falaise (planche de #125), vus d'en haut : bordure sombre, dalles, marches
 * alternant un trait d'ombre et un trait de lumière, ombre portée sur un côté.
 * Sert aux escaliers posés d'eux-mêmes au bout des chemins comme à l'élément « Escalier » posé à la main.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapData } from '../../models/map.model.js';
import { findCliffStairs, type StairFlight } from '../../services/city-relief/cliff-stairs.js';

/** Couleurs d'un escalier, pour les cartes à l'encre et pour les autres. */
const STAIR_COLORS = {
  ink: { border: 'rgba(70,48,28,.9)', paving: '#d8c7a0', stepShadow: 'rgba(80,55,30,.55)' },
  paint: { border: 'rgba(60,55,45,.9)', paving: '#c3b9a8', stepShadow: 'rgba(70,64,52,.5)' },
};
const STEP_LIGHT = 'rgba(255,250,235,.45)';
const SIDE_SHADOW = 'rgba(30,25,15,.18)';
/** Bordure de chaque côté des dalles, et dépassement des dalles aux deux bouts. */
const BORDER_WIDTH = 1.6;
const PAVING_OVERHANG = 2;
/** Une marche tous les ce nombre d'unités : trait d'ombre puis trait de lumière. */
const STEP_SPACING = 1.8;
const STEP_SHADOW_LENGTH = 0.55;
const STEP_LIGHT_LENGTH = 0.35;
/** Largeur de l'ombre portée sur le côté. */
const SIDE_SHADOW_WIDTH = 3;
/** Longueur et demi-largeur de l'élément « Escalier » posé à la main. */
export const FREE_STAIR_LENGTH = 28;
export const FREE_STAIR_HALF_WIDTH = 3;

/** Dessine un escalier qui part de (x, y) et descend dans le sens donné. */
export function drawStairFlight(c: CanvasRenderingContext2D, flight: StairFlight) {
  const colors = activeMapStyle.current.icon === 'ink' ? STAIR_COLORS.ink : STAIR_COLORS.paint,
    { x, y, directionX, directionY, halfWidth, length } = flight,
    acrossX = -directionY,
    acrossY = directionX;
  const band = (from: number, to: number, width: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x + directionX * from - acrossX * width, y + directionY * from - acrossY * width);
    c.lineTo(x + directionX * to - acrossX * width, y + directionY * to - acrossY * width);
    c.lineTo(x + directionX * to + acrossX * width, y + directionY * to + acrossY * width);
    c.lineTo(x + directionX * from + acrossX * width, y + directionY * from + acrossY * width);
    c.closePath();
    c.fill();
  };
  band(-PAVING_OVERHANG, length + PAVING_OVERHANG, halfWidth + BORDER_WIDTH, colors.border);
  band(-PAVING_OVERHANG, length + PAVING_OVERHANG, halfWidth, colors.paving);
  for (let step = 0; step < length; step += STEP_SPACING) {
    band(step, step + STEP_SHADOW_LENGTH, halfWidth, colors.stepShadow);
    band(step + STEP_SHADOW_LENGTH, step + STEP_SHADOW_LENGTH + STEP_LIGHT_LENGTH, halfWidth, STEP_LIGHT);
  }
  c.fillStyle = SIDE_SHADOW;
  c.beginPath();
  c.moveTo(x + acrossX * halfWidth, y + acrossY * halfWidth);
  c.lineTo(x + directionX * length + acrossX * halfWidth, y + directionY * length + acrossY * halfWidth);
  c.lineTo(
    x + directionX * length + acrossX * (halfWidth + SIDE_SHADOW_WIDTH),
    y + directionY * length + acrossY * (halfWidth + SIDE_SHADOW_WIDTH),
  );
  c.closePath();
  c.fill();
}

/** Dessine l'élément « Escalier », centré, qui descend vers +x. */
export function drawFreeStair(c: CanvasRenderingContext2D) {
  drawStairFlight(c, {
    x: -FREE_STAIR_LENGTH / 2,
    y: 0,
    directionX: 1,
    directionY: 0,
    halfWidth: FREE_STAIR_HALF_WIDTH,
    length: FREE_STAIR_LENGTH,
  });
}

/** Les escaliers trouvés au dernier dessin, et l'empreinte des chemins et du relief d'alors. */
let cachedStairs: { fingerprint: string; stairs: StairFlight[] } = { fingerprint: '', stairs: [] };

/** Empreinte courte du relief et des chemins : elle change dès qu'un chemin bouge. */
function fingerprintOfPaths(map: MapData): string {
  let sum = 0,
    count = 0;
  for (const path of map.paths)
    for (const point of path.pts) {
      sum += point[0] * 1.3 + point[1] * 0.7 + (path.w || 1);
      count++;
    }
  return `${JSON.stringify(map.cityRelief)}|${map.paths.length}|${count}|${sum}`;
}

/** Dessine les escaliers qui descendent la falaise du plan, là où ses chemins la traversent. */
export function drawCliffStairs(c: CanvasRenderingContext2D, map: MapData) {
  if (map.kind !== 'city' || !map.cityRelief) return;
  const fingerprint = fingerprintOfPaths(map);
  if (cachedStairs.fingerprint !== fingerprint)
    cachedStairs = { fingerprint, stairs: findCliffStairs(map.cityRelief, map.paths) };
  for (const flight of cachedStairs.stairs) drawStairFlight(c, flight);
}
