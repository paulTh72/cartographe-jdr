/**
 * stone-bridge-designs
 * Les modèles en pierre des ponts du monde : dos d'âne, grandes arches, fortifié, habité, pont-levis et en ruine.
 */
import { addCutwater, addGroundShadow, addMasonry, evenArches } from './bridge-masonry.js';
import { BridgeLayer, type BridgeScene, type DeckProfile } from './bridge-scene.js';
import { addTower, type Block, paintBlock, paintFlag, paintHouse } from './bridge-solids.js';
import { BRIDGE_COLORS } from './bridge-surfaces.js';
import { addPlanks, paintBeam } from './bridge-timber.js';

const HALF_WIDTH = 4.4;
/** Longueur d'une arche, et part de rive à chaque bout, sans arche. */
const ARCH_LENGTH = 9.5;
const BANK = 5;

/** Un tablier plat à la hauteur `height`, qui descend en pente douce vers chaque rive. */
const levelDeck =
  (halfLength: number, height: number, rampLength = 7): DeckProfile =>
  (u) => {
    const fromEnd = Math.min(1, Math.max(0, (halfLength - Math.abs(u)) / rampLength));
    return 1 + (height - 1) * Math.sin((fromEnd * Math.PI) / 2);
  };

/** Une série d'arches de pierre avec un avant-bec à chaque pile. */
function addArcade(scene: BridgeScene, height: number, color = BRIDGE_COLORS.stone): DeckProfile {
  const { halfLength } = scene,
    deck = levelDeck(halfLength, height),
    span = halfLength - BANK,
    count = Math.max(2, Math.round((span * 2) / ARCH_LENGTH));
  addMasonry(scene, {
    start: -halfLength,
    end: halfLength,
    deck,
    halfWidth: HALF_WIDTH,
    arches: evenArches(-span, span, count, 2.4, height - 1.9),
    color,
  });
  for (let i = 1; i < count; i++) addCutwater(scene, -span + (span * 2 * i) / count, HALF_WIDTH, height * 0.45, color);
  return deck;
}

/** 1. Dos d'âne : une seule arche très haute. */
export function buildHumpback(scene: BridgeScene) {
  const { halfLength } = scene,
    deck: DeckProfile = (u) => 1 + 10.5 * Math.cos((Math.PI * u) / (2 * halfLength)) ** 1.6;
  addMasonry(scene, {
    start: -halfLength,
    end: halfLength,
    deck,
    halfWidth: HALF_WIDTH - 0.4,
    arches: [{ center: 0, halfWidth: halfLength * 0.56, rise: 9 }],
    color: BRIDGE_COLORS.stone,
  });
}

/** 2. Grandes arches : piles à éperons, et une borne à chaque coin. */
export function buildGreatArches(scene: BridgeScene) {
  const deck = addArcade(scene, 9.5, BRIDGE_COLORS.paleStone);
  for (const end of [-1, 1])
    for (const side of [-1, 1]) {
      const u = end * (scene.halfLength - 0.8),
        v = side * HALF_WIDTH,
        post: Block = { u, v, halfLength: 1.2, halfWidth: 1.2, bottom: 0, top: deck(u) + 4.6 };
      scene.add(side < 0 ? BridgeLayer.FarSide : BridgeLayer.Above, u, v, () => {
        paintBlock(scene, post, BRIDGE_COLORS.stone);
        const [x, y] = scene.at(u, v, post.top + 1);
        scene.pen.dot([x, y], 1.5);
        scene.pen.dot([x - 0.1, y - 0.1], 1.1, scene.pen.color(BRIDGE_COLORS.paleStone));
      });
    }
}

/** 3. Fortifié : une tour crénelée et une tour au toit pointu, avec sa bannière. */
export function buildFortified(scene: BridgeScene) {
  const deck = addArcade(scene, 7.5),
    towerU = scene.halfLength * 0.52;
  const towerAt = (u: number, height: number): Block => ({
    u,
    v: 0,
    halfLength: 4.1,
    halfWidth: HALF_WIDTH + 1,
    bottom: 0,
    top: deck(u) + height,
  });
  addTower(scene, towerAt(-towerU, 10), 'pointed');
  const crenellated = towerAt(towerU, 11);
  addTower(scene, crenellated, 'battlements');
  scene.add(BridgeLayer.Above, towerU, 0.1, () => paintFlag(scene, towerU, 0, crenellated.top));
}

/** 4. Habité : des maisons serrées des deux côtés de la chaussée. */
export function buildInhabited(scene: BridgeScene) {
  const deck = addArcade(scene, 7.5),
    { redTiles, blueSlates, thatch, plaster, lightWood } = BRIDGE_COLORS,
    reach = scene.halfLength / 22;
  const houses: [number, number, number, number, string, string][] = [
    [-10.5, -1, 3.6, 7.5, plaster, redTiles],
    [-3, -1, 3.3, 10, lightWood, blueSlates],
    [4.4, -1, 3.5, 7, plaster, thatch],
    [11.4, -1, 3, 9, plaster, redTiles],
    [-8, 1, 3.4, 4.6, plaster, blueSlates],
    [7.6, 1, 3.8, 5, lightWood, redTiles],
  ];
  for (const [position, side, halfLength, height, wall, roof] of houses) {
    const u = position * reach,
      v = side * (HALF_WIDTH + 0.2),
      floor = deck(u);
    scene.add(BridgeLayer.Above, u, v, () =>
      paintHouse(scene, { u, v, halfLength, halfWidth: 2.5, bottom: floor, top: floor + height }, wall, roof, 3.6),
    );
  }
}

/** 5. Pont-levis : deux culées de pierre, leurs portiques, et les deux volets levés. */
export function buildDrawbridge(scene: BridgeScene) {
  const { halfLength } = scene,
    gateU = halfLength * 0.5,
    leafHeight = 6.5;
  for (const end of [-1, 1]) {
    const [start, stop] = end < 0 ? [-halfLength, -gateU] : [gateU, halfLength];
    addMasonry(scene, {
      start,
      end: stop,
      deck: levelDeck(halfLength, 6),
      halfWidth: HALF_WIDTH,
      arches: [],
      color: BRIDGE_COLORS.stone,
    });
    const tip = end * 1.6,
      [left, right] = end < 0 ? [-gateU, tip] : [tip, gateU],
      leaf: DeckProfile = (u) => 6 + leafHeight * (1 - (Math.abs(u) - 1.6) / (gateU - 1.6));
    addPlanks(scene, { start: left, end: right, deck: leaf, halfWidth: HALF_WIDTH - 0.9 });
    addLiftingGate(scene, end * (gateU + 1.4), tip, 6 + leafHeight);
  }
}

/** Le portique d'un pont-levis : deux tourelles, une poutre, et les chaînes qui tiennent le volet. */
function addLiftingGate(scene: BridgeScene, u: number, tip: number, tipHeight: number) {
  const top = 17;
  for (const side of [-1, 1]) {
    const v = side * (HALF_WIDTH - 0.2),
      turret: Block = { u, v, halfLength: 1.6, halfWidth: 1.4, bottom: 0, top: top - 1 };
    scene.add(side < 0 ? BridgeLayer.FarSide : BridgeLayer.Above, u, v, () => {
      paintBlock(scene, turret, BRIDGE_COLORS.stone);
      scene.pen.rope(scene.at(u, v, top - 1.5), scene.at(tip, v * 0.8, tipHeight), 1, 0.75, 1);
    });
  }
  scene.add(BridgeLayer.Above, u, HALF_WIDTH + 0.1, () =>
    paintBeam(scene, [u, -HALF_WIDTH - 0.3, top - 0.6], [u, HALF_WIDTH + 0.3, top - 0.6], 1.2, BRIDGE_COLORS.darkWood),
  );
}

/** 6. En ruine : le milieu s'est effondré, quelques planches relient les deux morceaux. */
export function buildRuin(scene: BridgeScene) {
  const { halfLength } = scene,
    gap = halfLength * 0.24,
    height = 8,
    archHalfWidth = (halfLength - BANK - gap) * 0.36,
    color = BRIDGE_COLORS.oldStone;
  addGroundShadow(scene, -gap, gap, 2);
  for (const end of [-1, 1]) {
    const edge = end * gap,
      crumbling: DeckProfile = (u) =>
        levelDeck(halfLength, height)(u) - Math.max(0, 3 - (Math.abs(u) - gap) * 1.1) * (0.6 + 0.4 * Math.sin(u * 9));
    addMasonry(scene, {
      start: end < 0 ? -halfLength : edge,
      end: end < 0 ? edge : halfLength,
      deck: crumbling,
      halfWidth: HALF_WIDTH,
      arches: [{ center: end * (gap + 3 + archHalfWidth), halfWidth: archHalfWidth, rise: 5.6 }],
      color,
      parapetHeight: end < 0 ? 1.5 : 0.8,
    });
    addIvy(scene, end * (halfLength - 6), height);
  }
  addPlanks(scene, {
    start: -gap - 2,
    end: gap + 2,
    deck: (u) => 7 - 0.02 * (gap * gap - u * u),
    halfWidth: 2,
    gap: 0.5,
  });
  addFallenBlocks(scene, gap);
}

/** Pierres tombées dans l'eau sous la brèche. */
function addFallenBlocks(scene: BridgeScene, gap: number) {
  for (const [share, v, size] of [
    [-0.5, 6.4, 1.3],
    [0.1, 8, 1],
    [0.62, 5.8, 1.6],
  ]) {
    const u = share * gap;
    scene.add(BridgeLayer.Above, u, v, () =>
      paintBlock(
        scene,
        { u, v, halfLength: size, halfWidth: size * 0.8, bottom: 0, top: size * 1.1 },
        BRIDGE_COLORS.oldStone,
        'plain',
        0.3,
      ),
    );
  }
}

/** Lierre qui retombe du parapet : des feuilles en pointe, serrées près du haut. */
function addIvy(scene: BridgeScene, u: number, height: number) {
  scene.add(BridgeLayer.Above, u, HALF_WIDTH + 0.1, () => {
    const { pen } = scene;
    for (let i = 0; i < 34; i++) {
      const fall = pen.nextFixed(),
        spread = (pen.nextFixed() - 0.5) * 6 * (1 - fall * 0.7),
        [x, y] = scene.at(u + spread, HALF_WIDTH, height - 0.5 - fall * 6.5),
        size = 0.9 + pen.nextFixed() * 0.6,
        lean = (pen.nextFixed() - 0.5) * size;
      pen.shape(
        [
          [x, y - size * 0.7],
          [x + size * 0.75, y - size * 0.2],
          [x + lean, y + size],
          [x - size * 0.75, y - size * 0.2],
        ],
        BRIDGE_COLORS.leaves,
        { outline: 0.38, steps: 2, shade: 0.7 },
      );
    }
  });
}
