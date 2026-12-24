/**
 * bridge-masonry
 * La maçonnerie des ponts du monde : mur percé d'arches, avant-becs des piles, tablier pavé et parapets.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import { addDeckRoad } from './bridge-road.js';
import { BridgeLayer, type BridgePoint, type BridgeScene, type DeckProfile } from './bridge-scene.js';
import { BRIDGE_COLORS, inkEdge, outlineShape, paintFace, paintSolid, varyTone } from './bridge-surfaces.js';

/** Une arche : son milieu, sa demi-largeur et sa hauteur au-dessus de l'eau. */
export interface Arch {
  center: number;
  halfWidth: number;
  rise: number;
  /** En ogive : l'arche finit en pointe. */
  isPointed?: boolean;
}

/** Un pont de pierre : où il commence et finit, la hauteur de son tablier, ses arches et sa pierre. */
export interface Masonry {
  start: number;
  end: number;
  deck: DeckProfile;
  halfWidth: number;
  arches: Arch[];
  color: string;
  /** Pierre du tour des arches, si elle n'est pas celle du mur. */
  archColor?: string;
  parapetHeight?: number;
}

/** Finesse des courbes : points par arche et longueur d'un pas du tablier. */
const ARCH_STEPS = 14;
const DECK_STEP = 2;
/** Épaisseur d'un parapet, et hauteur ordinaire. */
const PARAPET_WIDTH = 0.95;
const PARAPET_HEIGHT = 1.7;
/** Épaisseur de l'anneau de pierres autour d'une arche. */
const ARCH_RING = 1.35;
/** Rayon des deux arcs d'une ogive, en part de la demi-largeur de l'arche : plus grand, elle est plus aiguë. */
const POINTED_ARC_RADIUS = 1.6;
/** Avancée d'un avant-bec dans l'eau, et sa demi-largeur. */
const CUTWATER_REACH = 2.8;
const CUTWATER_HALF_WIDTH = 1.7;

/** Des arches égales entre `start` et `end`, séparées par des piles de `pierWidth`. */
export function evenArches(start: number, end: number, count: number, pierWidth: number, rise: number): Arch[] {
  const spacing = (end - start) / count;
  return Array.from({ length: count }, (_, i) => ({
    center: start + spacing * (i + 0.5),
    halfWidth: (spacing - pierWidth) / 2,
    rise,
  }));
}

/** Ajoute tout le pont de pierre : ombre, tablier, parapets, mur et arches. */
export function addMasonry(scene: BridgeScene, masonry: Masonry) {
  addGroundShadow(scene, masonry.start, masonry.end, masonry.halfWidth);
  const middle = (masonry.start + masonry.end) / 2;
  scene.add(BridgeLayer.Deck, middle, 0, () => paintPavedDeck(scene, masonry));
  addDeckRoad(scene, masonry.start, masonry.end, masonry.deck, masonry.halfWidth);
  scene.add(BridgeLayer.FarSide, middle, -masonry.halfWidth, () => paintParapet(scene, masonry, -1));
  scene.add(BridgeLayer.NearSide, middle, masonry.halfWidth, () => {
    paintArchedWall(scene, masonry);
    paintParapet(scene, masonry, 1);
  });
}

/** Ombre du pont sur l'eau et sur les rives. */
export function addGroundShadow(scene: BridgeScene, start: number, end: number, halfWidth: number) {
  scene.add(BridgeLayer.Ground, 0, 0, () => {
    for (const [offset, strength] of [
      [1.2, 0.75],
      [3, 0.55],
    ]) {
      const footprint = scene
        .project([
          [start, -halfWidth, 0],
          [end, -halfWidth, 0],
          [end, halfWidth, 0],
          [start, halfWidth, 0],
        ])
        .map(([x, y]): Point => [x + offset, y + offset]);
      scene.pen.fill(footprint, scene.pen.shadeColor(strength));
    }
  });
}

/** Les endroits `u` où couper une longueur pour suivre la courbe du tablier. */
function stepsAlong(start: number, end: number): number[] {
  const count = Math.max(2, Math.round((end - start) / DECK_STEP));
  return Array.from({ length: count + 1 }, (_, i) => start + ((end - start) * i) / count);
}

function paintPavedDeck(scene: BridgeScene, { start, end, deck, halfWidth }: Masonry) {
  const steps = stepsAlong(start, end),
    edge = (v: number) => steps.map((u) => scene.at(u, v, deck(u))),
    place = (along: number, across: number) => {
      const u = start + (end - start) * along;
      return scene.at(u, halfWidth * (2 * across - 1), deck(u));
    };
  paintFace(
    scene,
    [...edge(-halfWidth), ...edge(halfWidth).reverse()],
    { place, length: end - start, height: halfWidth * 2 },
    { color: BRIDGE_COLORS.paving, texture: 'stone', outline: 0 },
  );
}

/** Parapet du fond (`side` = -1) : on voit sa face intérieure ; celui de devant (1) : seulement son dessus. */
function paintParapet(scene: BridgeScene, masonry: Masonry, side: 1 | -1) {
  const { start, end, deck, halfWidth, color, parapetHeight = PARAPET_HEIGHT } = masonry,
    steps = stepsAlong(start, end),
    line = (v: number, height: number) => steps.map((u) => scene.at(u, v, deck(u) + height)),
    outer = side * halfWidth,
    inner = side * (halfWidth - PARAPET_WIDTH);
  if (side < 0) {
    const face = [...line(inner, parapetHeight), ...line(inner, 0).reverse()];
    scene.pen.fill(face, scene.pen.color(color));
    scene.pen.fill(face, scene.pen.shadeColor(0.55));
  }
  const top = [...line(outer, parapetHeight), ...line(inner, parapetHeight).reverse()];
  scene.pen.fill(top, scene.pen.color(BRIDGE_COLORS.paleStone));
  outlineShape(scene, top, 0.75);
}

/** Le contour d'une arche, d'un pied à l'autre, grossi de `margin`. */
function archCurve(arch: Arch, v: number, margin = 0): BridgePoint[] {
  const { center, halfWidth, rise, isPointed } = arch;
  if (isPointed) return pointedCurve(center, halfWidth + margin, rise + margin, v);
  return Array.from({ length: ARCH_STEPS + 1 }, (_, i) => {
    const angle = Math.PI * (1 - i / ARCH_STEPS);
    return [center + Math.cos(angle) * (halfWidth + margin), v, Math.sin(angle) * (rise + margin)];
  });
}

/** Une ogive : deux arcs de cercle qui se rejoignent en pointe, avec autant de points qu'une arche ronde. */
function pointedCurve(center: number, halfWidth: number, rise: number, v: number): BridgePoint[] {
  const radius = halfWidth * POINTED_ARC_RADIUS,
    arcOffset = radius - halfWidth,
    topAngle = Math.acos(arcOffset / radius),
    stretch = rise / Math.sin(topAngle);
  return Array.from({ length: ARCH_STEPS + 1 }, (_, i) => {
    const fromMiddle = i - ARCH_STEPS / 2,
      angle = topAngle * (1 - Math.abs(fromMiddle) / (ARCH_STEPS / 2)),
      reach = Math.cos(angle) * radius - arcOffset;
    return [center + Math.sign(fromMiddle) * reach, v, Math.sin(angle) * stretch];
  });
}

/** Le long mur tourné vers nous, ses pierres, puis ses arches et leur anneau. */
function paintArchedWall(scene: BridgeScene, masonry: Masonry) {
  const { start, end, deck, halfWidth, arches, color, archColor = color, parapetHeight = PARAPET_HEIGHT } = masonry,
    topOf = (u: number) => deck(u) + parapetHeight,
    top = stepsAlong(start, end).map((u): BridgePoint => [u, halfWidth, topOf(u)]),
    highest = Math.max(...top.map((point) => point[2]));
  const bottom: BridgePoint[] = [
    [start, halfWidth, 0],
    ...arches.flatMap((arch) => archCurve(arch, halfWidth)),
    [end, halfWidth, 0],
  ];
  for (const arch of arches) paintArchShadow(scene, arch, halfWidth);
  const place = (along: number, across: number) =>
    scene.at(start + (end - start) * along, halfWidth, highest * (1 - across));
  paintFace(
    scene,
    scene.project([...top, ...bottom.reverse()]),
    { place, length: end - start, height: highest },
    { color, texture: 'stone', shade: scene.nearSideShade, outline: 0.9 },
  );
  for (const arch of arches) paintArchRing(scene, arch, halfWidth, archColor);
}

/** Le dessous d'une arche : l'eau à l'ombre, plus noire en haut. */
function paintArchShadow(scene: BridgeScene, arch: Arch, v: number) {
  const { pen } = scene,
    opening = scene.project(archCurve(arch, v)),
    [, top] = scene.at(arch.center, v, arch.rise),
    [, foot] = scene.at(arch.center, v, 0),
    darkness = pen.context.createLinearGradient(0, top, 0, foot + 0.01);
  darkness.addColorStop(0, pen.ink(0.92));
  darkness.addColorStop(0.55, pen.ink(0.7));
  darkness.addColorStop(1, pen.ink(0.32));
  pen.fill(opening, darkness);
}

/** Les pierres taillées en coin autour d'une arche. */
function paintArchRing(scene: BridgeScene, arch: Arch, v: number, color: string) {
  const { pen } = scene,
    inner = scene.project(archCurve(arch, v)),
    outer = scene.project(archCurve(arch, v, ARCH_RING));
  pen.fill([...outer, ...[...inner].reverse()], pen.color(color));
  for (let i = 0; i < ARCH_STEPS; i++) {
    varyTone(scene, [inner[i], outer[i], outer[i + 1], inner[i + 1]]);
    if (i) pen.inkLine([inner[i], outer[i]], 0.28, 0.75);
    inkEdge(scene, inner[i], inner[i + 1], 0.8);
    inkEdge(scene, outer[i], outer[i + 1], 0.45);
  }
}

/** Avant-bec : l'éperon qui fend le courant au pied d'une pile, côté visible. */
export function addCutwater(scene: BridgeScene, u: number, halfWidth: number, top: number, color: string) {
  scene.add(BridgeLayer.Above, u, halfWidth, () => {
    const left = u - CUTWATER_HALF_WIDTH,
      right = u + CUTWATER_HALF_WIDTH,
      tip = halfWidth + CUTWATER_REACH,
      summit: BridgePoint = [u, halfWidth, top + 1.8];
    paintSolid(scene, [
      {
        corners: [
          [left, halfWidth, top],
          [u, tip, top],
          [u, tip, 0],
          [left, halfWidth, 0],
        ],
        color,
        texture: 'stone',
      },
      {
        corners: [
          [u, tip, top],
          [right, halfWidth, top],
          [right, halfWidth, 0],
          [u, tip, 0],
        ],
        color,
        texture: 'stone',
      },
      { corners: [summit, [u, tip, top], [left, halfWidth, top]], color: BRIDGE_COLORS.paleStone },
      { corners: [summit, [right, halfWidth, top], [u, tip, top]], color: BRIDGE_COLORS.paleStone },
    ]);
  });
}
