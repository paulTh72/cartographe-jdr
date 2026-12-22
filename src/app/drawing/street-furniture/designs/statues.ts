/**
 * statues
 * Les quatre modèles de statue, tournés vers le bas. Emprise à respecter : environ 6 unités autour du centre.
 */
import { roundPoints } from '../../city-houses/house-pen.js';
import { addPlacedPiece, type FurnitureScene } from '../furniture-scene.js';
import { addStatueBase, boxBase, octagonalBase } from '../pieces/statue-base.js';
import { drawHorseman, HORSE_BODY } from '../statues/horseman.js';
import { drawKnight, KNIGHT_CAPE } from '../statues/knight.js';
import { drawLion, LION_BODY } from '../statues/lion.js';
import { drawWizard } from '../statues/wizard.js';

/** Longueur de l'ombre d'une statue : au-delà, elle déborderait du socle. */
const FIGURE_RISE = 1.3;

/** Le chevalier à pied, épée en avant. */
export function buildKnightStatue(scene: FurnitureScene) {
  addStatueBase(scene, boxBase(9.8, 9.8));
  addPlacedPiece(
    scene,
    {},
    { outlines: [KNIGHT_CAPE], rise: FIGURE_RISE, draw: () => drawKnight(scene.pen, scene.look.bronze) },
  );
}

/** Le cavalier sur son cheval. */
export function buildHorsemanStatue(scene: FurnitureScene) {
  addStatueBase(scene, boxBase(8, 12.6));
  addPlacedPiece(
    scene,
    { y: 0.3 },
    { outlines: [HORSE_BODY], rise: FIGURE_RISE, draw: () => drawHorseman(scene.pen, scene.look.bronze) },
  );
}

/** Le mage, son livre et son bâton. */
export function buildWizardStatue(scene: FurnitureScene) {
  addStatueBase(scene, octagonalBase(5.8));
  addPlacedPiece(
    scene,
    { y: -0.6 },
    {
      outlines: [roundPoints(0, 0, 2.8, 18)],
      rise: FIGURE_RISE,
      draw: () => drawWizard(scene.pen, scene.look.bronze, scene.look.canvas),
    },
  );
}

/** Le lion couché, une patte sur sa boule. */
export function buildLionStatue(scene: FurnitureScene) {
  addStatueBase(scene, boxBase(8.2, 12.6));
  addPlacedPiece(
    scene,
    { y: -0.5 },
    { outlines: [LION_BODY], rise: FIGURE_RISE, draw: () => drawLion(scene.pen, scene.look.bronze) },
  );
}
