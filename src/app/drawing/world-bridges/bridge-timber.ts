/**
 * bridge-timber
 * Le bois des ponts du monde : planches posées une par une, pieux croisés, rambardes et cordes.
 */
import { addDeckRoad } from './bridge-road.js';
import { BridgeLayer, type BridgeScene, type DeckProfile } from './bridge-scene.js';
import { BRIDGE_COLORS, outlineShape, varyTone } from './bridge-surfaces.js';

/** Un tablier de planches : où il commence et finit, sa hauteur, sa demi-largeur, et le bois. */
export interface PlankDeck {
  start: number;
  end: number;
  deck: DeckProfile;
  halfWidth: number;
  color?: string;
  /** Largeur d'une planche, et vide entre deux. */
  plankWidth?: number;
  gap?: number;
}

const PLANK_WIDTH = 1.75;
const PLANK_GAP = 0.12;
/** Épaisseur visible d'une planche, et débord irrégulier de ses bouts. */
const PLANK_THICKNESS = 0.75;
const RAGGED_ENDS = 0.7;

/** Ajoute les planches du tablier. */
export function addPlanks(scene: BridgeScene, plankDeck: PlankDeck) {
  const {
      start,
      end,
      deck,
      halfWidth,
      color = BRIDGE_COLORS.wood,
      plankWidth = PLANK_WIDTH,
      gap = PLANK_GAP,
    } = plankDeck,
    count = Math.round((end - start) / plankWidth),
    width = (end - start) / count;
  for (let i = 0; i < count; i++) {
    const left = start + i * width,
      right = left + width - gap;
    scene.add(BridgeLayer.Deck, (left + right) / 2, 0, () => paintPlank(scene, left, right, deck, halfWidth, color));
  }
  addDeckRoad(scene, start, end, deck, halfWidth);
}

function paintPlank(
  scene: BridgeScene,
  left: number,
  right: number,
  deck: DeckProfile,
  halfWidth: number,
  color: string,
) {
  const { pen } = scene,
    far = -halfWidth - pen.nextFixed() * RAGGED_ENDS,
    near = halfWidth + pen.nextFixed() * RAGGED_ENDS,
    [leftHeight, rightHeight] = [deck(left), deck(right)];
  const edge = scene.project([
    [left, near, leftHeight],
    [right, near, rightHeight],
    [right, near, rightHeight - PLANK_THICKNESS],
    [left, near, leftHeight - PLANK_THICKNESS],
  ]);
  pen.fill(edge, pen.color(BRIDGE_COLORS.darkWood));
  outlineShape(scene, edge, 0.45);
  const top = scene.project([
    [left, far, leftHeight],
    [right, far, rightHeight],
    [right, near, rightHeight],
    [left, near, leftHeight],
  ]);
  pen.fill(top, pen.color(color));
  varyTone(scene, top);
  outlineShape(scene, top, 0.5);
}

/** Une pièce de bois droite entre deux points du pont. */
export function paintBeam(
  scene: BridgeScene,
  from: [number, number, number],
  to: [number, number, number],
  width: number,
  color = BRIDGE_COLORS.wood,
) {
  scene.pen.pole(scene.at(...from), scene.at(...to), width, width * 0.92, color);
}

/** Pieux plantés dans l'eau et croix entre eux, des deux côtés du pont. */
export function addTrestles(scene: BridgeScene, positions: number[], deck: DeckProfile, halfWidth: number) {
  for (const side of [-1, 1]) {
    const layer = side < 0 ? BridgeLayer.Under : BridgeLayer.NearSide,
      v = side * halfWidth;
    positions.forEach((u, i) => {
      const next = positions[i + 1];
      if (next !== undefined)
        scene.add(layer, (u + next) / 2, v - 0.5, () => {
          paintBeam(scene, [u, v, deck(u) - 1.2], [next, v, 0.8], 0.75, BRIDGE_COLORS.darkWood);
          paintBeam(scene, [next, v, deck(next) - 1.2], [u, v, 0.8], 0.75, BRIDGE_COLORS.darkWood);
        });
      scene.add(layer, u, v, () => paintBeam(scene, [u, v + 0.3 * side, -0.6], [u, v, deck(u) + 0.3], 1.35));
    });
  }
}

/** Rambarde de bois : poteaux, main courante et lisse, d'un côté ou de l'autre. */
export function addRailing(scene: BridgeScene, positions: number[], deck: DeckProfile, v: number, height: number) {
  const layer = v < 0 ? BridgeLayer.FarSide : BridgeLayer.Above;
  positions.forEach((u, i) => {
    const next = positions[i + 1];
    scene.add(layer, u, v, () => {
      if (next !== undefined)
        for (const share of [0.55, 1])
          paintBeam(
            scene,
            [u, v, deck(u) + height * share],
            [next, v, deck(next) + height * share],
            0.7,
            BRIDGE_COLORS.lightWood,
          );
      paintBeam(scene, [u, v, deck(u) - 0.8], [u, v, deck(u) + height + 0.7], 1.05);
    });
  });
}

/** Des positions régulières de `start` à `end`, écartées d'environ `spacing`. */
export function evenPositions(start: number, end: number, spacing: number): number[] {
  const count = Math.max(1, Math.round((end - start) / spacing));
  return Array.from({ length: count + 1 }, (_, i) => start + ((end - start) * i) / count);
}
