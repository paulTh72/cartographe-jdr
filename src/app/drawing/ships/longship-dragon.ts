/**
 * longship-dragon
 * La tête de dragon sculptée à la proue du drakkar.
 * Ordre du dessin : crête, mâchoire du bas, gueule et langue, cou, crâne, dents, œil, corne et oreille, écailles.
 */
import type { ShipPen } from './ship-pen.js';
import { pointsAround } from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';

const { lightWood, red } = SHIP_MATERIALS;
const NECK = '36,-14 40.4,-21 41,-28 39,-33.6 39.6,-39 43.6,-41.6 47.6,-39 47.4,-33 47.4,-26.6 43.4,-20 35,-9';
const HEAD =
  '40,-41 43,-45.4 47.4,-45.6 50.6,-43 56,-42.6 59.4,-41.8 60,-39 58,-37.2 52,-36.6 47.6,-34.6 44,-33 40.4,-36';
const TOOTH_COLOR = '#fbf4dc';
/** Départ de chaque pointe de la crête, de haut en bas de la nuque. */
const CREST_X = [38.2, 38.8, 40.2, 40.8, 40.6, 39.6, 38];
/** Milieu de chaque ride de la gorge, de haut en bas. */
const THROAT_X = [44, 44.2, 44.4, 43.8, 42.4];
const UPPER_TEETH_X = [50.4, 52.6, 54.8, 57];
const LOWER_TEETH_X = [51.6, 54];

/** Dessine la tête et le cou du dragon ; la coque couvre ensuite le pied du cou. */
export function drawDragonHead(pen: ShipPen) {
  CREST_X.forEach((x, i) =>
    pen.shape(pointsAround([x, -39.5 + 3.5 * i], '0.8,-1.6 -3.4,-2.4 -1.4,0 1,1.8'), red, { steps: 2, outline: 0.8 }),
  );
  pen.shape('45,-36 50,-35 54,-31.8 56.2,-31.6 55.4,-29.8 50,-30.4 45,-32.4', lightWood);
  pen.shape('46,-37.6 57,-36.2 55,-32.6 49,-34 46,-35', '#7a2a22', { steps: 2, outline: 0.6 });
  pen.shape('48,-35 53,-34.6 58.6,-35.4 56.4,-33.8 60,-33 54,-33 48.6,-34', red, { steps: 2, outline: 0.7 });
  pen.shape(NECK, lightWood);
  pen.shape(HEAD, lightWood);
  drawTeeth(pen);
  drawFace(pen);
  drawHornAndEar(pen);
  THROAT_X.forEach((x, i) =>
    pen.inkLine(pointsAround([x, -31.4 + 2.5 * i], '-2.6,-0.8 -0.4,0.8 1.8,-0.6'), 0.42, 0.75, 4),
  );
}

function drawTeeth(pen: ShipPen) {
  for (const x of UPPER_TEETH_X)
    pen.shape(pointsAround([x, 0], '0,-37.2 1.3,-37.4 0.7,-34.8'), TOOTH_COLOR, { steps: 1, outline: 0.7 });
  for (const x of LOWER_TEETH_X) {
    const jawY = (x - 51) * 0.4;
    pen.shape(pointsAround([x, 0], `0,${-33.6 + jawY} 1.1,${-33.4 + jawY} 0.5,-35.2`), TOOTH_COLOR, {
      steps: 1,
      outline: 0.7,
    });
  }
}

/** Œil sous son arcade, naseau et plis du museau. */
function drawFace(pen: ShipPen) {
  pen.shape('45.8,-42 48.2,-43 49.6,-41.2 47.4,-40.4', '#f3d468', { steps: 3 });
  pen.dot([48, -41.7], 0.6);
  pen.inkLine('44.6,-42.4 47.6,-44.2 50.6,-41.8', 0.9, 1, 4);
  pen.inkLine('57,-41 58.2,-41.2 58.4,-40', 0.6, 1, 4);
  pen.inkLine('51.6,-39.4 54.6,-38.8 58,-38.8', 0.4, 0.7, 4);
  for (const x of [51.6, 53.4]) pen.inkLine(pointsAround([x, 0], '0,-42.4 0.7,-41.4'), 0.4, 0.7);
}

function drawHornAndEar(pen: ShipPen) {
  pen.shape('43.6,-44.4 40,-47.6 35.4,-48.8 31.6,-47.4 36,-46 39,-43.4 41.4,-41', '#e9d9b0');
  for (const ring of ['42,-45 41,-43', '39.8,-46.8 38.8,-44.4', '37.2,-47.9 36.6,-46.2']) pen.inkLine(ring, 0.4, 0.7);
  pen.shape('42.6,-38 38,-40.4 36.4,-39 39.6,-36 42.6,-35.6', lightWood, { steps: 4 });
}
