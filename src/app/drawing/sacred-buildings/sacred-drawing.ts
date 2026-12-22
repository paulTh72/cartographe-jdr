/**
 * sacred-drawing
 * Dessine une église ou un temple vu du dessus, dans l'ordre : l'ombre au sol de tout le bâtiment, puis chaque morceau
 * du modèle, dans l'ordre où il les donne, précédé de son ombre sur les morceaux déjà dessinés.
 */
import { drawPatch } from '../city-houses/house-details.js';
import { drawRoof } from '../city-houses/roof-drawing.js';
import { drawAwning, drawBarrel, drawBush, drawCrate, drawDeck } from '../city-houses/yard-details.js';
import { drawHullRoof } from './hull-roof.js';
import { drawBlock, drawButtresses, drawColumns, drawFlyingButtress, drawPlatform, drawStairs } from './masonry.js';
import {
  drawBell,
  drawBrazier,
  drawCross,
  drawDragonHead,
  drawPool,
  drawStandingStone,
  drawStatue,
  drawTotem,
} from './ornaments.js';
import { drawApse, drawSpire } from './pointed-roofs.js';
import { drawDome, drawRoundPlatform } from './round-masonry.js';
import { outlinesOf } from './sacred-outlines.js';
import type { SacredPart } from './sacred-parts.js';
import type { SacredPen } from './sacred-pen.js';
import { addOutline, drawGroundShadow, drawShadowOnParts } from './sacred-shadows.js';

/** Une façon de dessiner chaque sorte de morceau. */
type PartDrawings = {
  [Kind in SacredPart['kind']]?: (pen: SacredPen, part: Extract<SacredPart, { kind: Kind }>) => void;
};

/** Bois des planches de réparation, seulement en pirate. */
const PATCH_WOOD = { texture: 'planks', color: '#c0935c' } as const;

const PART_DRAWINGS: PartDrawings = {
  roof: (pen, part) => drawRoof(pen.covering(part.covering), part),
  apse: drawApse,
  spire: drawSpire,
  dome: drawDome,
  block: drawBlock,
  platform: drawPlatform,
  roundPlatform: drawRoundPlatform,
  stairs: drawStairs,
  buttresses: drawButtresses,
  flyingButtress: drawFlyingButtress,
  columns: drawColumns,
  hullRoof: drawHullRoof,
  pool: drawPool,
  standingStone: drawStandingStone,
  cross: (pen, { x, y, size }) => drawCross(pen, x, y, size),
  brazier: drawBrazier,
  bell: drawBell,
  statue: drawStatue,
  dragonHead: drawDragonHead,
  totem: drawTotem,
  deck: drawDeck,
  awning: drawAwning,
  barrel: drawBarrel,
  bush: drawBush,
  crate: drawCrate,
  patch: (pen, part) => drawPatch(pen.covering(PATCH_WOOD), part),
};

/** Dessine tous les morceaux d'un modèle. */
export function drawSacredParts(pen: SacredPen, parts: SacredPart[]) {
  const covered = new Path2D();
  drawGroundShadow(pen, parts);
  for (const part of parts) {
    drawShadowOnParts(pen, part, covered);
    drawPart(pen, part);
    for (const outline of outlinesOf(part)) addOutline(covered, outline);
  }
}

/** Dessine un morceau ; sa sorte choisit le dessin, qui reçoit donc bien le morceau qu'il attend. */
function drawPart<Part extends SacredPart>(pen: SacredPen, part: Part) {
  const draw = PART_DRAWINGS[part.kind] as (pen: SacredPen, part: Part) => void;
  draw(pen, part);
}
