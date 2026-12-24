/**
 * gothic-bridge-designs
 * Les ponts gothiques de Brigandine sur la carte du monde : arches en ogive entre des contreforts à flèche, et pont de
 * bois noir avec un porche d'ardoise à chaque bout.
 */
import { addMasonry, evenArches } from './bridge-masonry.js';
import { BridgeLayer, type BridgeScene, type DeckProfile } from './bridge-scene.js';
import { type Block, paintBlock, paintGableRoof, paintNearOpening, paintPointedRoof } from './bridge-solids.js';
import { BRIDGE_COLORS } from './bridge-surfaces.js';
import { addPlanks, addRailing, addTrestles, evenPositions, paintBeam } from './bridge-timber.js';
import { levelDeck } from './stone-bridge-designs.js';

const HALF_WIDTH = 4.4;
/** Pont de pierre : hauteur du tablier, longueur de sa pente, part de rive sans arche. */
const STONE_DECK_HEIGHT = 11.5;
const STONE_RAMP = 8;
const BANK = 4;
/** Longueur d'une arche, épaisseur d'une pile et hauteur de l'ogive. */
const ARCH_LENGTH = 12;
const FEWEST_ARCHES = 3;
const PIER_WIDTH = 3;
const ARCH_RISE = 8.6;
/** Le parapet est assez haut pour ses ajours, un tous les tant d'unités. */
const PARAPET_HEIGHT = 2.2;
const PIERCING_STEP = 1.9;
/** Contrefort : ce dont il dépasse du mur et du tablier, puis hauteur de sa flèche. */
const BUTTRESS_REACH = 0.7;
const BUTTRESS_HEIGHT = 3.6;
const SPIRE_HEIGHT = 6;
/** Pont de bois : hauteur du tablier, longueur de sa pente, écarts des pieux et des poteaux. */
const WOOD_DECK_HEIGHT = 6.5;
const WOOD_RAMP = 9;
const TRESTLE_SPACING = 6.4;
const RAILING_SPACING = 4.6;
const RAILING_HEIGHT = 3.2;
/** Porche : distance au bout du pont, demi-écart de ses poteaux, bas de son toit et hauteur du toit. */
const PORCH_INSET = 5.6;
const PORCH_POST_SPREAD = 2.7;
const PORCH_HEIGHT = 17;
const PORCH_ROOF_HEIGHT = 8.5;

/** Plan des pièces posées sur le côté : derrière la route, ou devant elle. */
const layerOfSide = (side: number) => (side < 0 ? BridgeLayer.FarSide : BridgeLayer.Above);

/** Arches en ogive, parapet ajouré, et un contrefort à flèche de chaque côté de chaque pile. */
export function buildGothicArches(scene: BridgeScene) {
  const { halfLength } = scene,
    deck = levelDeck(halfLength, STONE_DECK_HEIGHT, STONE_RAMP),
    reach = halfLength - BANK,
    count = Math.max(FEWEST_ARCHES, Math.round((reach * 2) / ARCH_LENGTH)),
    arches = evenArches(-reach, reach, count, PIER_WIDTH, ARCH_RISE);
  addMasonry(scene, {
    start: -halfLength,
    end: halfLength,
    deck,
    halfWidth: HALF_WIDTH,
    arches: arches.map((arch) => ({ ...arch, isPointed: true })),
    color: BRIDGE_COLORS.paleStone,
    archColor: BRIDGE_COLORS.stone,
    parapetHeight: PARAPET_HEIGHT,
  });
  scene.add(BridgeLayer.NearSide, 0, HALF_WIDTH, () => {
    for (let u = -reach; u < reach + 1; u += PIERCING_STEP)
      paintNearOpening(scene, u, HALF_WIDTH, deck(u) + 0.35, 0.38, 1.1);
  });
  for (let pier = 0; pier <= count; pier++)
    for (const side of [-1, 1]) addButtress(scene, -reach + (reach * 2 * pier) / count, side, deck);
}

/** Un contrefort de pierre, sa flèche et le bouton à sa pointe. */
function addButtress(scene: BridgeScene, u: number, side: number, deck: DeckProfile) {
  const v = side * (HALF_WIDTH + BUTTRESS_REACH),
    top = deck(u) + BUTTRESS_HEIGHT,
    peak = top + SPIRE_HEIGHT,
    buttress: Block = { u, v, halfLength: 1.15, halfWidth: 1, bottom: 0, top };
  scene.add(layerOfSide(side), u, v, () => {
    paintBlock(scene, buttress, BRIDGE_COLORS.stone, 'stone', 0.35);
    paintPointedRoof(scene, { ...buttress, halfLength: 0.8, halfWidth: 0.7 }, peak, BRIDGE_COLORS.paleStone);
    scene.pen.dot(scene.at(u, v, peak), 0.62);
  });
}

/** Pont de bois noir sur chevalets, avec un porche d'ardoise à chaque bout. */
export function buildGothicTrestle(scene: BridgeScene) {
  const { halfLength } = scene,
    deck = levelDeck(halfLength, WOOD_DECK_HEIGHT, WOOD_RAMP),
    posts = evenPositions(1 - halfLength, halfLength - 1, RAILING_SPACING);
  addPlanks(scene, {
    start: -halfLength,
    end: halfLength,
    deck,
    halfWidth: HALF_WIDTH,
    color: BRIDGE_COLORS.darkWood,
  });
  addTrestles(scene, evenPositions(3 - halfLength, halfLength - 3, TRESTLE_SPACING), deck, HALF_WIDTH - 0.2);
  for (const side of [-1, 1]) {
    addRailing(scene, posts, deck, side * HALF_WIDTH, RAILING_HEIGHT);
    addPorch(scene, side * (halfLength - PORCH_INSET));
  }
}

/** Un porche à cheval sur la route : quatre poteaux, deux écharpes, un toit très pentu et ses épis. */
function addPorch(scene: BridgeScene, u: number) {
  const postV = HALF_WIDTH + 0.35,
    { darkWood, blueSlates } = BRIDGE_COLORS,
    roof: Block = {
      u,
      v: 0,
      halfLength: 3.3,
      halfWidth: HALF_WIDTH + 0.7,
      bottom: PORCH_HEIGHT,
      top: PORCH_HEIGHT,
    };
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const postU = u + end * PORCH_POST_SPREAD,
        v = side * postV;
      scene.add(layerOfSide(side), postU, v, () =>
        paintBeam(scene, [postU, v, 0], [postU, v, PORCH_HEIGHT + 0.4], 1.35, darkWood),
      );
    }
  scene.add(BridgeLayer.Above, u, HALF_WIDTH + 0.8, () => {
    for (const end of [-1, 1])
      paintBeam(
        scene,
        [u + end * PORCH_POST_SPREAD, postV, PORCH_HEIGHT - 3.4],
        [u, postV, PORCH_HEIGHT],
        0.8,
        darkWood,
      );
    paintGableRoof(scene, roof, blueSlates, PORCH_ROOF_HEIGHT);
    for (const end of [-1, 1]) paintFinial(scene, u + end * (roof.halfLength + 0.7));
  });
}

/** Un épi de faîtage au bout du toit d'un porche. */
function paintFinial(scene: BridgeScene, u: number) {
  const [x, y] = scene.at(u, 0, PORCH_HEIGHT + PORCH_ROOF_HEIGHT);
  scene.pen.pole([x, y + 0.4], [x, y - 3], 0.7, 0.3);
  scene.pen.dot([x, y - 3.1], 0.5);
}
