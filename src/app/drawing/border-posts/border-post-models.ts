/**
 * border-post-models
 * Les cinq modèles de poste-frontière de la carte du monde, chacun dessiné avec les choix du style courant.
 * Le milieu de la route est en (0, 0), au pied du dessin.
 */
import { drawGroundShadow, drawPath } from '../settlements/buildings/ground.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { PointList } from '../ships/ship-surfaces.js';
import type { BorderPostLook } from './border-post-looks.js';
import { drawBarrier, drawBorderStone, drawChain, drawPostFoot, drawSentryBox } from './pieces/barrier.js';
import { drawBarrel, drawBrazier, drawCart, drawHalberds, drawTollChest } from './pieces/camp-pieces.js';
import { drawHangingBanner, drawPostOrnament } from './pieces/post-ornaments.js';

/** Un modèle : son nom et son dessin. */
export interface BorderPostModel {
  name: string;
  draw: (pen: SettlementPen, look: BorderPostLook) => void;
}

/** Route qui passe d'arrière en avant, et route qui sort d'une porte. */
const CROSSING_ROAD = '7,-17 4,-9 1,1 -3,14';
const GATE_ROAD = '0,1 1,7 -3,17';
const ROAD_WIDTH = 16;
/** La route arrière s'efface sur cette hauteur. */
const ROAD_FADE: { from: [number, number]; to: [number, number] } = { from: [0, -17], to: [0, -7] };

/** Route sous une barrière, effacée à ses deux bouts. */
function drawCrossingRoad(pen: SettlementPen, points: PointList = CROSSING_ROAD) {
  pen.drawFaded(() => drawPath(pen, points, ROAD_WIDTH), {
    ...ROAD_FADE,
    stops: [
      [0, 0],
      [1, 1],
    ],
  });
}

/** La barrière baissée, entre le corps de garde et la guérite. */
function drawBarrierPost(pen: SettlementPen, look: BorderPostLook) {
  drawGroundShadow(pen, 1, 1, 42, 10);
  drawCrossingRoad(pen);
  look.drawPlant(pen, 36, -7);
  pen.drawAt(-23, -4, 1, look.drawGuardhouse);
  drawSentryBox(pen, 19, 0, look.stripes, look.roof);
  drawHalberds(pen, -39, 4);
  drawBarrier(pen, { x: -14, y: 8, reach: 31 }, look.stripes);
}

/** La porte à cheval sur la route. */
function drawGatePost(pen: SettlementPen, look: BorderPostLook) {
  drawGroundShadow(pen, 1, 2, 46, 9);
  if (look.isGateOpen) drawCrossingRoad(pen, '3,-17 2,-9 1,1 -3,17');
  else drawPath(pen, GATE_ROAD, ROAD_WIDTH);
  look.drawGate(pen);
  drawBarrel(pen, 22, 6, 3, 7.4);
  drawBarrel(pen, 28, 7.6, 3, 7.4);
  drawBrazier(pen, -24, 7);
}

/** La tour de guet et sa barrière levée. */
function drawWatchtowerPost(pen: SettlementPen, look: BorderPostLook) {
  drawGroundShadow(pen, 0, 1, 36, 9);
  drawCrossingRoad(pen, '20,-17 17,-9 14,1 10,14');
  look.drawPlant(pen, -36, -2);
  pen.drawAt(-13, 0, 1, look.drawWatchtower);
  drawBorderStone(pen, 30, 2);
  drawTollChest(pen, -29, 8);
  drawBarrier(pen, { x: 3, y: 8, reach: 20, lift: 22 }, look.stripes);
}

/** Deux grands poteaux à bannière, une chaîne tendue entre eux et la guérite du garde. */
function drawBannerPost(pen: SettlementPen, look: BorderPostLook) {
  const banner = look.banner;
  drawGroundShadow(pen, 0, 2, 36, 8);
  drawCrossingRoad(pen);
  drawSentryBox(pen, -44, 1, look.stripes, look.roof);
  look.drawPlant(pen, 37, -4);
  for (const side of [-1, 1] as const) {
    const x = side * 14;
    pen.post([x, 5], [x, -36], 4.4, 2.9, SETTLEMENT_COLORS.wood, 0.85);
    drawPostFoot(pen, x, 5);
    drawPostOrnament(pen, look.ornament, x, -36, side);
    pen.post([x - side * 1.5, -31], [x + side * 13, -31], 2.4, 1.3, SETTLEMENT_COLORS.wood);
    drawHangingBanner(pen, [x + side * 7.4, -30.6], [9, 19], banner, look.hasSkullBanner);
  }
  drawChain(pen, [-14, -8], [14, -8], 6);
  drawBorderStone(pen, -22, 8);
  drawBorderStone(pen, 23, 8);
}

/** Le camp de douane : tente, charrette arrêtée pour la fouille, brasero et barrière. */
function drawCustomsCamp(pen: SettlementPen, look: BorderPostLook) {
  drawGroundShadow(pen, 0, 2, 44, 10);
  drawCrossingRoad(pen, '9,-17 7,-9 5,1 1,14');
  look.drawPlant(pen, -39, -5);
  pen.drawAt(-20, -3, 1, look.drawTent);
  drawCart(pen, 28, -4, look.banner);
  drawTollChest(pen, -32, 9);
  drawBrazier(pen, 36, 11);
  drawBarrier(pen, { x: -10, y: 9, reach: 31 }, look.stripes);
}

/** Dans l'ordre du bouton « Aspect ». */
export const BORDER_POST_MODELS: BorderPostModel[] = [
  { name: 'La barrière', draw: drawBarrierPost },
  { name: 'La porte', draw: drawGatePost },
  { name: 'La tour de guet', draw: drawWatchtowerPost },
  { name: 'Les bannières', draw: drawBannerPost },
  { name: 'Le camp de douane', draw: drawCustomsCamp },
];
