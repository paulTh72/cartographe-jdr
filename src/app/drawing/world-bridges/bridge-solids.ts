/**
 * bridge-solids
 * Les volumes posés sur les ponts du monde : blocs, tours crénelées ou à toit pointu, maisons, bannières.
 */
import { BridgeLayer, type BridgePoint, type BridgeScene } from './bridge-scene.js';
import { BRIDGE_COLORS, paintSolid, type SolidFace, type Texture } from './bridge-surfaces.js';

/** Un bloc : son centre au sol, ses demi-dimensions, son pied et son sommet. */
export interface Block {
  u: number;
  v: number;
  halfLength: number;
  halfWidth: number;
  bottom: number;
  top: number;
}

/** Débord d'un toit au-delà des murs. */
const ROOF_OVERHANG = 0.7;
/** Taille d'un créneau. */
const MERLON = { halfSize: 0.62, height: 1.6 };

/** Les quatre coins d'un bloc à une hauteur donnée, élargi de `margin`. */
function cornersAt({ u, v, halfLength, halfWidth }: Block, z: number, margin = 0): BridgePoint[] {
  const length = halfLength + margin,
    width = halfWidth + margin;
  return [
    [u - length, v - width, z],
    [u + length, v - width, z],
    [u + length, v + width, z],
    [u - length, v + width, z],
  ];
}

/** Les murs d'un bloc, sans son dessus. */
function wallsOf(block: Block, color: string, texture: Texture, bottomMargin = 0): SolidFace[] {
  const top = cornersAt(block, block.top),
    bottom = cornersAt(block, block.bottom, bottomMargin);
  return top.map((corner, i) => {
    const next = (i + 1) % 4;
    return { corners: [corner, top[next], bottom[next], bottom[i]], color, texture };
  });
}

/** Bloc plein : murs et dessus. `bottomMargin` élargit son pied. */
export function paintBlock(
  scene: BridgeScene,
  block: Block,
  color: string,
  texture: Texture = 'stone',
  bottomMargin = 0,
) {
  paintSolid(scene, [
    ...wallsOf(block, color, texture, bottomMargin),
    { corners: cornersAt(block, block.top), color, texture: 'plain' },
  ]);
}

/** Toit en pavillon, à quatre pans qui se rejoignent en pointe. */
export function paintPointedRoof(scene: BridgeScene, block: Block, peak: number, color: string) {
  const eaves = cornersAt(block, block.top, ROOF_OVERHANG),
    summit: BridgePoint = [block.u, block.v, peak];
  paintSolid(
    scene,
    eaves.map((corner, i) => ({ corners: [summit, eaves[(i + 1) % 4], corner], color, texture: 'tiles' as const })),
  );
}

/** Créneaux au sommet d'une tour, ceux du fond d'abord. */
export function paintBattlements(scene: BridgeScene, block: Block, color: string) {
  const merlons: Block[] = [];
  for (const alongShare of [-1, 0, 1])
    for (const acrossShare of [-1, 0, 1]) {
      if (!alongShare && !acrossShare) continue;
      merlons.push({
        u: block.u + alongShare * (block.halfLength - MERLON.halfSize + 0.3),
        v: block.v + acrossShare * (block.halfWidth - MERLON.halfSize + 0.3),
        halfLength: MERLON.halfSize,
        halfWidth: MERLON.halfSize,
        bottom: block.top,
        top: block.top + MERLON.height,
      });
    }
  merlons.sort((first, second) => scene.at(first.u, first.v, 0)[1] - scene.at(second.u, second.v, 0)[1]);
  for (const merlon of merlons) paintBlock(scene, merlon, color, 'plain');
}

/** Une maison : murs, toit à deux pans dont le faîte suit la route, et fenêtres du côté tourné vers nous. */
export function paintHouse(scene: BridgeScene, block: Block, wallColor: string, roofColor: string, roofHeight: number) {
  paintSolid(scene, wallsOf(block, wallColor, 'plain'));
  const windowCount = Math.max(1, Math.round(block.halfLength / 1.7));
  for (let i = 0; i < windowCount; i++) {
    const u = block.u + block.halfLength * ((2 * i + 1) / windowCount - 1),
      z = block.bottom + (block.top - block.bottom) * 0.3;
    paintNearOpening(scene, u, block.v + block.halfWidth, z, 0.5, 1.5);
  }
  paintGableRoof(scene, block, roofColor, roofHeight);
}

/** Toit à deux pans, avec ses pignons ; le faîte suit la route. */
export function paintGableRoof(scene: BridgeScene, block: Block, color: string, height: number) {
  const [farLeft, farRight, nearRight, nearLeft] = cornersAt(block, block.top, ROOF_OVERHANG),
    ridgeLeft: BridgePoint = [farLeft[0], block.v, block.top + height],
    ridgeRight: BridgePoint = [farRight[0], block.v, block.top + height];
  paintSolid(scene, [
    { corners: [ridgeLeft, ridgeRight, farRight, farLeft], color, texture: 'tiles' },
    { corners: [ridgeRight, farRight, nearRight], color: BRIDGE_COLORS.darkWood },
    { corners: [ridgeLeft, farLeft, nearLeft], color: BRIDGE_COLORS.darkWood },
    { corners: [ridgeLeft, ridgeRight, nearRight, nearLeft], color, texture: 'tiles' },
  ]);
}

/** Fenêtre ou meurtrière sombre, sur une face tournée vers nous. */
export function paintNearOpening(
  scene: BridgeScene,
  u: number,
  v: number,
  z: number,
  halfWidth: number,
  height: number,
) {
  const { pen } = scene;
  pen.fill(
    scene.project([
      [u - halfWidth, v, z],
      [u - halfWidth, v, z + height],
      [u + halfWidth, v, z + height],
      [u + halfWidth, v, z],
    ]),
    pen.color(BRIDGE_COLORS.opening),
  );
}

/** Bannière plantée en (u, v, z), que le vent pousse vers la droite. */
export function paintFlag(scene: BridgeScene, u: number, v: number, z: number) {
  const { pen } = scene,
    [x, y] = scene.at(u, v, z);
  pen.pole([x, y], [x, y - 7], 0.55, 0.4);
  pen.shape(
    [
      [x + 0.3, y - 7],
      [x + 3, y - 7.6],
      [x + 6, y - 6.6],
      [x + 4.6, y - 5.3],
      [x + 5.8, y - 4],
      [x + 3, y - 4.6],
      [x + 0.3, y - 3.9],
    ],
    BRIDGE_COLORS.flag,
    { outline: 0.6, steps: 2 },
  );
}

/** Ajoute une tour carrée au travers du pont, crénelée ou couverte d'un toit pointu. */
export function addTower(scene: BridgeScene, block: Block, roof: 'battlements' | 'pointed') {
  scene.add(BridgeLayer.Above, block.u, block.v, () => {
    const { stone, blueSlates } = BRIDGE_COLORS;
    paintBlock(scene, block, stone, 'stone', 0.4);
    paintNearOpening(scene, block.u, block.v + block.halfWidth + 0.1, block.top - 4.4, 0.45, 2.2);
    if (roof === 'battlements') paintBattlements(scene, block, stone);
    else paintPointedRoof(scene, block, block.top + block.halfLength * 2.6, blueSlates);
  });
}
