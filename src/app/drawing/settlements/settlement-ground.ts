/**
 * settlement-ground
 * Le sol sous un lieu habité : ombre portée douce, deux lavis de prairie aux bords irréguliers
 * (sauf à l'encre, où le parchemin reste nu) et trois touffes d'herbe.
 */
import { TAU } from '../../core/constants.js';
import { activeMapStyle } from '../../core/render-style.js';
import { tuft } from '../primitives.js';
import { iconRandom } from '../watercolor.js';

/** Nombre de bosses du bord des lavis. */
const WASH_EDGE_POINTS = 11;
/** Les bosses du bord vont de 82 % à 114 % du rayon. */
const WASH_EDGE_MIN = 0.82;
const WASH_EDGE_SPREAD = 0.32;
/** Touffes d'herbe semées sur le sol. */
const GRASS_TUFTS = 3;

/** Un sol elliptique : centre et demi-axes. */
interface GroundEllipse {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
}

/** Trace un lavis au bord irrégulier, décalé du centre du sol. */
function traceIrregularWash(
  c: CanvasRenderingContext2D,
  ground: GroundEllipse,
  edge: number[],
  radiusX: number,
  radiusY: number,
  dx: number,
  dy: number,
) {
  c.beginPath();
  for (let i = 0; i <= WASH_EDGE_POINTS; i++) {
    const point = i % WASH_EDGE_POINTS,
      angle = (point / WASH_EDGE_POINTS) * TAU,
      x = ground.x + dx + Math.cos(angle) * radiusX * edge[point],
      y = ground.y + dy + Math.sin(angle) * radiusY * edge[point];
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  c.closePath();
}

/** Deux lavis de prairie : vert frais, puis une touche sèche décalée vers la droite. */
function paintMeadowWashes(c: CanvasRenderingContext2D, ground: GroundEllipse, edge: number[]) {
  const { radiusX, radiusY } = ground;
  c.globalAlpha = 0.28;
  c.fillStyle = '#93b477';
  traceIrregularWash(c, ground, edge, radiusX * 0.94, radiusY * 0.86, -radiusX * 0.03, -radiusY * 0.06);
  c.fill();
  c.globalAlpha = 0.18;
  c.fillStyle = '#d2c684';
  traceIrregularWash(c, ground, edge, radiusX * 0.62, radiusY * 0.58, radiusX * 0.24, radiusY * 0.12);
  c.fill();
  c.globalAlpha = 1;
}

/** Dessine le sol d'un lieu habité. */
export function drawSettlementGround(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
) {
  const ground = { x, y, radiusX, radiusY },
    ink = activeMapStyle.current.icon === 'ink';
  c.globalAlpha = ink ? 0.12 : 0.16;
  c.fillStyle = '#4d3c28';
  c.beginPath();
  c.ellipse(x, y + radiusY * 0.12, radiusX, radiusY * 0.92, 0, 0, TAU);
  c.fill();
  // le bord est tiré même à l'encre, pour que la suite du hasard reste la même dans tous les styles
  const edge: number[] = [];
  for (let i = 0; i < WASH_EDGE_POINTS; i++) edge.push(WASH_EDGE_MIN + iconRandom() * WASH_EDGE_SPREAD);
  if (!ink) paintMeadowWashes(c, ground, edge);
  const grass = ink ? 'rgba(36,26,18,.55)' : 'rgba(74,104,52,.78)';
  for (let i = 0; i < GRASS_TUFTS; i++) {
    const tuftX = x + (iconRandom() - 0.5) * radiusX * 1.55,
      tuftY = y + (iconRandom() - 0.35) * radiusY * 0.9;
    tuft(c, tuftX, tuftY, grass);
  }
}
