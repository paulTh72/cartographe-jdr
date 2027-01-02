/**
 * ford-designs
 * Les gués des cartes du monde : on y passe la rivière à pied, sur des pierres ou sur un haut-fond.
 */
import { addDeckRoad, type DeckRoad, paintDeckRoad } from './bridge-road.js';
import { BridgeLayer, type BridgeScene } from './bridge-scene.js';
import { BRIDGE_COLORS } from './bridge-surfaces.js';
import { evenPositions } from './bridge-timber.js';
import {
  addPebbles,
  addRipples,
  addRopedStakes,
  addShoal,
  addStone,
  type FordStone,
  nextCorners,
} from './ford-pieces.js';

const STONE_COLORS = [BRIDGE_COLORS.stone, BRIDGE_COLORS.oldStone, BRIDGE_COLORS.paleStone];
/** Écart entre deux pierres où l'on pose le pied. */
const STEP_SPACING = 7.4;
/** Longueur d'une dalle de la chaussée. */
const SLAB_LENGTH = 5.4;
/** Une dalle a quatre coins, et quatre points au milieu de ses côtés. */
const SLAB_CORNERS = 8;
/** Demi-longueur du trait peint sur une pierre, en part de celle de la pierre. */
const DASH_SHARE_OF_STONE = 0.34;
/** Ce trait est plus fin que sur la route, pour laisser voir la pierre. */
const DASH_THINNING_ON_STONE = 0.65;
/** La route du sol entre de cette longueur dans le gué : sans tablier pour la cacher, on la verrait en double. */
const GROUND_ROAD_OVERLAP = 2;
/** Demi-largeur de la route peinte sur les pierres. */
const ROAD_HALF_WIDTH = 4;

/** Pierres de gué : de grosses pierres plates et brutes, posées à un pas l'une de l'autre. */
export function buildSteppingStones(scene: BridgeScene) {
  const { halfLength, pen } = scene,
    stones = evenPositions(-halfLength + 3.5, halfLength - 3.5, STEP_SPACING).map((u, i): FordStone => {
      const size = 0.85 + pen.nextFixed() * 0.3;
      return {
        u,
        v: (i % 2 ? 0.8 : -0.8) + (pen.nextFixed() - 0.5) * 0.6,
        halfLength: 3.3 * size,
        halfWidth: 3.9 * size,
        height: 0.9 + pen.nextFixed() * 0.4,
        corners: nextCorners(scene),
        squareness: 0,
        color: STONE_COLORS[i % STONE_COLORS.length],
      };
    });
  addPebbles(scene, 16, 7.5, 1.3);
  for (const stone of stones) addStone(scene, stone);
  addDashOnEachStone(scene, stones);
}

/** Chaussée de dalles : de larges dalles taillées, à fleur d'eau, l'une contre l'autre. */
export function buildSlabFord(scene: BridgeScene) {
  const { halfLength, pen, road } = scene,
    positions = evenPositions(-halfLength + 2.6, halfLength - 2.6, SLAB_LENGTH),
    spacing = positions[1] - positions[0],
    slabs = positions.map(
      (u, i): FordStone => ({
        u,
        v: (pen.nextFixed() - 0.5) * 1.1,
        halfLength: spacing * 0.5,
        halfWidth: 4.8 + pen.nextFixed() * 0.8,
        height: 0.8 + pen.nextFixed() * 0.5,
        corners: nextCorners(scene, SLAB_CORNERS).map((corner) => 1 - (1 - corner) * 0.45),
        squareness: 1,
        color: STONE_COLORS[(i * 2) % STONE_COLORS.length],
      }),
    );
  addShoal(scene, 6.6);
  addPebbles(scene, 18, 8.4, 1.2);
  for (const slab of slabs) addStone(scene, slab);
  if (road && !road.isRibbon)
    scene.add(BridgeLayer.Road, 0, 0, () =>
      paintDeckRoad(scene, withoutVerge(road), -halfLength, halfLength, () => 1, ROAD_HALF_WIDTH),
    );
}

/** Gué de galets : un haut-fond de sable et de cailloux, que la route traverse dans l'eau claire. */
export function buildPebbleFord(scene: BridgeScene) {
  addShoal(scene, 8);
  addRipples(scene, 9, 6.5);
  addPebbles(scene, 50, 9.5, 1.5);
  addSunkenRoad(scene);
}

/** Gué balisé : un haut-fond entre deux rangs de piquets reliés par une corde. */
export function buildStakedFord(scene: BridgeScene) {
  const { halfLength } = scene,
    stakes = evenPositions(-halfLength + 3, halfLength - 3, 9);
  addShoal(scene, 6.8);
  addRipples(scene, 8, 4.6);
  addPebbles(scene, 24, 7.5, 1.2);
  addSunkenRoad(scene);
  for (const side of [-1, 1]) addRopedStakes(scene, stakes, side * 5.6, 6.5);
}

/** Un trait de la route au milieu de chaque pierre : les pointillés ordinaires seraient coupés par leurs bords. */
function addDashOnEachStone(scene: BridgeScene, stones: FordStone[]) {
  const { road } = scene;
  // un ruban s'arrête au bord de l'eau : on passe le gué de pierre en pierre
  if (!road || road.isRibbon) return;
  scene.add(BridgeLayer.Road, 0, 0, () => {
    for (const { u, halfLength, height } of stones) {
      const halfDash = halfLength * DASH_SHARE_OF_STONE,
        dash = {
          ...withoutVerge(road),
          width: road.width * DASH_THINNING_ON_STONE,
          dash: halfDash * 2,
          dashStart: scene.isReversed ? -u - halfDash : u - halfDash,
        };
      paintDeckRoad(scene, dash, u - halfDash, u + halfDash, () => height, ROAD_HALF_WIDTH);
    }
  });
}

/** Sans bas-côté : une bande claire en travers des pierres cacherait leur dessin. */
const withoutVerge = (road: DeckRoad): DeckRoad => ({ ...road, verge: { ...road.verge, width: 0 } });

/** La route traverse le haut-fond au ras de l'eau. */
function addSunkenRoad(scene: BridgeScene) {
  const { halfLength } = scene;
  addDeckRoad(scene, -halfLength + GROUND_ROAD_OVERLAP, halfLength - GROUND_ROAD_OVERLAP, () => 0, ROAD_HALF_WIDTH);
}
