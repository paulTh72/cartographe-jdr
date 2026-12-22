/**
 * house-drawing
 * Dessine une maison vue du dessus, dans l'ordre : le sol autour, l'ombre portée d'un seul tenant, puis les morceaux
 * du modèle dans l'ordre où il les donne.
 */
import { cssColor } from '../ships/ship-tones.js';
import { drawChimney, drawLadder, drawPatch, drawTower } from './house-details.js';
import type { HousePart, RoundPart, SmallPart, YardPart } from './house-parts.js';
import { boxPoints, type HousePen, type Point, roundPoints } from './house-pen.js';
import { drawLeanTo, drawRoof } from './roof-drawing.js';
import {
  drawAwning,
  drawBarrel,
  drawBush,
  drawCrate,
  drawDeck,
  drawGarden,
  drawPaving,
  drawSteps,
} from './yard-details.js';

/** Longueur de l'ombre au sol d'une maison et d'un appentis, et nombre de copies décalées qui la dessinent. */
const HOUSE_SHADOW = 3;
const LEAN_TO_SHADOW = 1.4;
const SHADOW_COPIES = 20;
/** À plat sur le sol : dessinés avant l'ombre, qui les couvre. */
const GROUND_PARTS = ['paving', 'garden', 'deck'];
const TOWER_SHADOW_POINTS = 24;

const YARD_DRAWINGS: Record<YardPart['kind'], (pen: HousePen, part: YardPart) => void> = {
  paving: drawPaving,
  garden: drawGarden,
  deck: drawDeck,
  awning: drawAwning,
};
const ROUND_DRAWINGS: Record<RoundPart['kind'], (pen: HousePen, part: RoundPart) => void> = {
  bush: drawBush,
  barrel: drawBarrel,
};
const SMALL_DRAWINGS: Record<SmallPart['kind'], (pen: HousePen, part: SmallPart) => void> = {
  crate: drawCrate,
  patch: drawPatch,
  ladder: drawLadder,
  steps: drawSteps,
};

/** Dessine tous les morceaux d'une maison. */
export function drawHouseParts(pen: HousePen, parts: HousePart[]) {
  const isOnGround = (part: HousePart) => GROUND_PARTS.includes(part.kind);
  for (const part of parts.filter(isOnGround)) drawPart(pen, part);
  drawGroundShadow(pen, parts);
  for (const part of parts.filter((candidate) => !isOnGround(candidate))) drawPart(pen, part);
}

/** Dessine un morceau. */
function drawPart(pen: HousePen, part: HousePart) {
  switch (part.kind) {
    case 'roof':
      return drawRoof(pen, part);
    case 'leanTo':
      return drawLeanTo(pen, part);
    case 'chimney':
      return drawChimney(pen, part);
    case 'tower':
      return drawTower(pen, part);
    case 'bush':
    case 'barrel':
      return ROUND_DRAWINGS[part.kind](pen, part);
    case 'crate':
    case 'patch':
    case 'ladder':
    case 'steps':
      return SMALL_DRAWINGS[part.kind](pen, part);
    default:
      return YARD_DRAWINGS[part.kind](pen, part);
  }
}

/** L'ombre au sol : les emprises des toits, étirées à l'opposé de la lumière et remplies d'un coup, sans superposition. */
function drawGroundShadow({ context, look, light }: HousePen, parts: HousePart[]) {
  context.beginPath();
  for (const part of parts) {
    const footprint = shadowFootprint(part),
      length = part.kind === 'leanTo' ? LEAN_TO_SHADOW : HOUSE_SHADOW;
    if (!footprint) continue;
    for (let copy = 1; copy <= SHADOW_COPIES; copy++) {
      const reach = (length * copy) / SHADOW_COPIES;
      footprint.forEach(([x, y], i) => context[i ? 'lineTo' : 'moveTo'](x - light[0] * reach, y - light[1] * reach));
      context.closePath();
    }
  }
  context.fillStyle = cssColor(look.groundShadow, look.groundShadowAlpha);
  context.fill('nonzero');
}

/** Ce qui fait de l'ombre au sol : les toits (sauf les lucarnes), les appentis et les tours. */
function shadowFootprint(part: HousePart): Point[] | null {
  if (part.kind === 'tower') return roundPoints(part.x, part.y, part.radius, TOWER_SHADOW_POINTS);
  if (part.kind === 'leanTo') return boxPoints(part.x, part.y, part.width, part.height);
  if (part.kind !== 'roof' || part.isDormer) return null;
  const cos = Math.cos(part.angle),
    sin = Math.sin(part.angle);
  return boxPoints(0, 0, part.width, part.height).map(
    ([x, y]): Point => [part.x + x * cos - y * sin, part.y + x * sin + y * cos],
  );
}
