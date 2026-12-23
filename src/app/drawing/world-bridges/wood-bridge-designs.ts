/**
 * wood-bridge-designs
 * Les modèles en bois, en corde et en os des ponts du monde : troncs, chevalets, couvert, suspendu, bateaux, ossements.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import { addCutwater, addGroundShadow } from './bridge-masonry.js';
import { addDeckRoad } from './bridge-road.js';
import { BridgeLayer, type BridgePoint, type BridgeScene, type DeckProfile } from './bridge-scene.js';
import { paintBlock, paintGableRoof, paintHouse, paintPointedRoof } from './bridge-solids.js';
import { BRIDGE_COLORS, outlineShape } from './bridge-surfaces.js';
import { addPlanks, addRailing, addTrestles, evenPositions, paintBeam } from './bridge-timber.js';

const HALF_WIDTH = 4.2;
/** Hauteur où l'on marche sur les troncs. */
const LOG_TOP = 3.2;

/** Troncs : trois arbres couchés d'une rive à l'autre, liés par des cordes. */
export function buildLogs(scene: BridgeScene) {
  const { halfLength, pen } = scene;
  addGroundShadow(scene, -halfLength, halfLength, 3.6);
  const logs: [number, number, number][] = [
    [-2.6, -0.5, 3],
    [0.1, 0.6, 3.3],
    [2.8, -0.2, 3.1],
  ];
  for (const [v, shift, width] of logs)
    scene.add(BridgeLayer.Deck, 0, v, () => {
      paintBeam(scene, [-halfLength + shift, v, 2.6], [halfLength + shift, v, 2.6], width);
      paintBark(scene, v, shift, width);
      const end = scene.at((scene.pointsRight ? 1 : -1) * halfLength + shift, v, 2.6);
      pen.dot(end, width * 0.56);
      pen.dot(end, width * 0.45, pen.color(BRIDGE_COLORS.lightWood));
      pen.dot(end, width * 0.14, pen.ink(0.6));
    });
  addDeckRoad(scene, -halfLength, halfLength, () => LOG_TOP, 4);
  for (const share of [-0.62, 0.58])
    scene.add(BridgeLayer.Above, 0, 0, () => {
      for (const offset of [0, 0.9])
        pen.rope(
          scene.at(share * halfLength + offset, -4.2, 3.4),
          scene.at(share * halfLength + offset, 4.3, 2.2),
          -0.8,
          0.95,
          1,
        );
    });
}

/** Fentes de l'écorce, courtes et irrégulières, et un moignon de branche. */
function paintBark(scene: BridgeScene, v: number, shift: number, width: number) {
  const { halfLength, pen } = scene;
  for (let u = -halfLength + 2; u < halfLength - 3; u += 1.6 + pen.nextFixed() * 2) {
    const offset = (pen.nextFixed() - 0.5) * width * 0.7,
      length = 1.5 + pen.nextFixed() * 2.5;
    pen.inkLine([scene.at(u + shift, v + offset, 2.6), scene.at(u + shift + length, v + offset, 2.6)], 0.3, 0.6);
  }
  const knot = (pen.nextFixed() - 0.5) * halfLength;
  paintBeam(scene, [knot, v, 3], [knot + 1.2, v - 0.4, 5.4], 1);
}

/** Chevalets : pieux croisés et rambardes. */
export function buildTrestle(scene: BridgeScene) {
  const { halfLength } = scene,
    deck: DeckProfile = (u) => 1.4 + 5.6 * Math.min(1, (halfLength - Math.abs(u)) / 5),
    posts = evenPositions(-halfLength + 5, halfLength - 5, 7.5);
  addGroundShadow(scene, -halfLength, halfLength, HALF_WIDTH);
  addPlanks(scene, { start: -halfLength, end: halfLength, deck, halfWidth: HALF_WIDTH });
  addTrestles(scene, posts, deck, HALF_WIDTH);
  const railingPosts = [-halfLength + 0.6, ...posts, halfLength - 0.6];
  for (const side of [-1, 1]) addRailing(scene, railingPosts, deck, side * HALF_WIDTH, 3.6);
}

/** Couvert : un long toit de tuiles sur des murs de planches, avec son lanternon. */
export function buildCovered(scene: BridgeScene) {
  const { halfLength } = scene,
    deck: DeckProfile = () => 5,
    roofed = halfLength - 4,
    wallTop = 11.5;
  addGroundShadow(scene, -halfLength, halfLength, HALF_WIDTH + 1);
  addPlanks(scene, {
    start: -halfLength,
    end: halfLength,
    deck: (u) => 1.2 + 3.8 * Math.min(1, (halfLength - Math.abs(u)) / 4),
    halfWidth: HALF_WIDTH,
  });
  addTrestles(scene, evenPositions(-roofed + 1, roofed - 1, 8), deck, HALF_WIDTH);
  for (const share of [-0.42, 0.42]) addCutwater(scene, share * halfLength, HALF_WIDTH - 0.3, 3.8, BRIDGE_COLORS.stone);
  scene.add(BridgeLayer.Above, 0, HALF_WIDTH + 3, () => {
    const hall = { u: 0, v: 0, halfLength: roofed, halfWidth: HALF_WIDTH + 0.2, bottom: 5, top: wallTop };
    paintHouse(scene, hall, BRIDGE_COLORS.wood, BRIDGE_COLORS.redTiles, 5.5);
    paintDoorway(scene, roofed, wallTop);
    const lantern = { u: 0, v: 0, halfLength: 2, halfWidth: 2, bottom: wallTop + 4, top: wallTop + 7.4 };
    paintBlock(scene, lantern, BRIDGE_COLORS.lightWood, 'planks');
    paintPointedRoof(scene, lantern, wallTop + 12, BRIDGE_COLORS.blueSlates);
  });
}

/** L'entrée sombre du pont couvert, au bout tourné vers nous. */
function paintDoorway(scene: BridgeScene, roofed: number, wallTop: number) {
  const { pen } = scene;
  for (const end of [-1, 1]) {
    const u = end * (roofed + 0.05),
      doorway: BridgePoint[] = [
        [u, -2.6, 5.2],
        [u, -2.6, wallTop - 1.6],
        [u, 0, wallTop - 0.4],
        [u, 2.6, wallTop - 1.6],
        [u, 2.6, 5.2],
      ];
    // seul le bout tourné vers le bas de l'écran se voit
    if (scene.at(u, 0, 0)[1] > 2) pen.fill(scene.project(doorway), pen.color(BRIDGE_COLORS.opening));
  }
  paintGableRoof(
    scene,
    { u: 0, v: 0, halfLength: roofed, halfWidth: HALF_WIDTH + 0.2, bottom: 5, top: wallTop },
    BRIDGE_COLORS.redTiles,
    5.5,
  );
}

/** Suspendu : planches qui ploient entre quatre grands mâts, tenues par des cordes. */
export function buildRope(scene: BridgeScene) {
  const { halfLength, pen } = scene,
    mast = halfLength - 3.5,
    deck: DeckProfile = (u) => 3.2 + 4.8 * Math.min(1, (u / mast) ** 2),
    cable: DeckProfile = (u) => 7.4 + 9.5 * Math.min(1, (u / mast) ** 2);
  addGroundShadow(scene, -mast, mast, 2.2);
  addPlanks(scene, { start: -mast, end: mast, deck, halfWidth: 3, gap: 0.55, color: BRIDGE_COLORS.lightWood });
  for (const side of [-1, 1]) {
    const v = side * 3.4,
      layer = side < 0 ? BridgeLayer.FarSide : BridgeLayer.Above;
    scene.add(layer, 0, v, () => {
      const positions = evenPositions(-mast, mast, 2.6);
      pen.taperedLine(
        positions.map((u) => scene.at(u, v, cable(u))),
        0.85,
        pen.ink(),
        0.8,
        3,
      );
      for (const u of positions) pen.inkLine([scene.at(u, v, cable(u)), scene.at(u, v, deck(u))], 0.42, 0.9);
      for (const end of [-1, 1])
        pen.rope(scene.at(end * mast, v, 17), scene.at(end * (halfLength + 2.5), v * 1.25, 0), 0.6, 0.7, 1);
    });
    for (const end of [-1, 1])
      scene.add(layer, end * mast, v + 0.2, () => {
        paintBeam(scene, [end * mast, v, 0], [end * mast, v, 18.5], 1.9);
        pen.rope(scene.at(end * mast - 1, v, 16.6), scene.at(end * mast + 1, v, 16.6), 0.3, 0.9, 1);
      });
  }
}

/** Bateaux : des barques amarrées bord à bord portent les planches. */
export function buildPontoons(scene: BridgeScene) {
  const { halfLength } = scene;
  addPlanks(scene, {
    start: -halfLength,
    end: halfLength,
    deck: () => 3.4,
    halfWidth: 3.2,
    color: BRIDGE_COLORS.lightWood,
  });
  for (const u of evenPositions(-halfLength + 7.5, halfLength - 7.5, 9.6))
    scene.add(BridgeLayer.Under, u, 0, () => paintBarge(scene, u));
  for (const side of [-1, 1])
    addRailing(scene, evenPositions(-halfLength + 0.8, halfLength - 0.8, 9.6), () => 3.4, side * 3.2, 2.6);
}

/** Une barque en travers du pont, qui dépasse des deux côtés. */
function paintBarge(scene: BridgeScene, u: number) {
  const { pen } = scene,
    halfSpan = 9.4,
    beam = 2.9;
  const rim = (z: number, scale: number): Point[] =>
    Array.from({ length: 24 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 24,
        across = Math.sin(angle);
      return scene.at(
        u + Math.cos(angle) * beam * scale * (1 - 0.35 * across ** 4),
        across * halfSpan * scale,
        z + 1.3 * across ** 4 * (z / 2.4),
      );
    });
  pen.fill(
    rim(0, 1.06).map(([x, y]): Point => [x + 1.3, y + 1.2]),
    pen.shadeColor(1.1),
  );
  for (let z = 0; z <= 2.4; z += 0.4) pen.fill(rim(z, 0.86 + z * 0.058), pen.color(BRIDGE_COLORS.darkWood));
  outlineShape(scene, rim(0, 0.88), 0.9);
  const gunwale = rim(2.4, 1);
  pen.fill(gunwale, pen.color(BRIDGE_COLORS.wood));
  outlineShape(scene, gunwale, 1);
  const inside = rim(2.4, 0.78);
  pen.fill(inside, pen.color(BRIDGE_COLORS.darkWood));
  pen.fill(inside, pen.shadeColor(1.3));
  for (const v of [-6, 6]) paintBeam(scene, [u - 2, v, 2.5], [u + 2, v, 2.5], 1.1, BRIDGE_COLORS.lightWood);
}

/** Ossements : l'échine et les côtes d'un dragon, son crâne sur la rive. */
export function buildBones(scene: BridgeScene) {
  const { halfLength } = scene,
    deck: DeckProfile = (u) => 1.6 + 5 * Math.cos((Math.PI * u) / (2 * halfLength));
  addGroundShadow(scene, -halfLength, halfLength, 3);
  addPlanks(scene, {
    start: -halfLength,
    end: halfLength,
    deck,
    halfWidth: 2.7,
    color: BRIDGE_COLORS.bone,
    plankWidth: 2.5,
    gap: 0.4,
  });
  for (const u of evenPositions(-halfLength + 5, halfLength - 7, 5))
    for (const side of [-1, 1])
      scene.add(side < 0 ? BridgeLayer.FarSide : BridgeLayer.Above, u, side * 5, () =>
        paintRib(scene, u, side, deck(u)),
      );
  scene.add(BridgeLayer.Above, halfLength + 3, 3, () => paintDragonSkull(scene, halfLength + 1));
}

/** Une côte, qui part de l'échine, s'écarte puis se referme au-dessus de la route. */
function paintRib(scene: BridgeScene, u: number, side: number, base: number) {
  const { pen } = scene,
    size = 1 - 0.32 * Math.abs(u / scene.halfLength),
    curve = (
      [
        [2, -1.6],
        [5, 0.8],
        [6.4, 5.5],
        [5, 10.4],
        [1.8, 13],
      ] as Point[]
    ).map(([v, z], i) => scene.at(u + i * 0.35, side * v * size, base + z * size));
  pen.taperedLine(curve, 2.3 + pen.style.outlineWidth * 0.5, pen.style.ink, 0.42);
  pen.taperedLine(curve, 1.75, pen.color(BRIDGE_COLORS.bone), 0.3);
  pen.taperedLine(
    curve.map(([x, y]): Point => [x + 0.35, y + 0.2]),
    0.6,
    pen.shadeColor(1),
    0.2,
  );
}

/** Les pièces du crâne, tourné vers la droite, depuis le bout du pont : corne, mâchoire, tête, orbite. */
const SKULL = {
  horn: '-2,-8 -6,-11.5 -10,-12.6 -6.5,-9.5 -3,-5.5',
  jaw: '-3,-1.5 2,0.6 8,1.2 10.4,0 5,-1.6 0,-3.4',
  head: '-4,-5 -1.5,-8.8 2.5,-8.2 6,-5.8 10.6,-5.2 11.6,-3 8,-2 3,-2.2 -1,-2',
  socket: '0.4,-6.4 2.6,-6.2 2.2,-4.4 0.4,-4.6',
};
/** Place des dents le long de la mâchoire. */
const TEETH = [4.4, 6.2, 8, 9.8];

/** Crâne de dragon de profil, posé sur la rive et tourné vers l'extérieur du pont. */
function paintDragonSkull(scene: BridgeScene, u: number) {
  const { pen } = scene,
    [x, y] = scene.at(u, 0, 0),
    direction = scene.pointsRight ? 1 : -1,
    place = (dx: number, dy: number): Point => [x + dx * direction, y + dy],
    { bone, opening } = BRIDGE_COLORS;
  pen.shape(SKULL.horn, bone, { outline: 0.9, place });
  pen.shape(SKULL.jaw, bone, { outline: 0.9, place });
  pen.shape(SKULL.head, bone, { place });
  pen.shape(SKULL.socket, opening, { outline: 0, place });
  pen.dot(place(9.4, -4.2), 0.6);
  for (const tooth of TEETH)
    pen.shape(`${tooth - 0.6},-2.3 ${tooth + 0.6},-2.3 ${tooth + 0.1},-0.2`, bone, { outline: 0.6, steps: 1, place });
}
