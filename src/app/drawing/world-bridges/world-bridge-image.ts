/**
 * world-bridge-image
 * Les ponts de la carte du monde : onze modèles, les mêmes dans tous les styles de carte. Chaque pont est dessiné une
 * fois pour son angle et sa longueur, puis gardé en mémoire comme les bâtiments des villes (building-images).
 */
import { activeMapStyle } from '../../core/render-style.js';
import { type BridgeKind, worldBridgeKindOf, worldBridgeLengthOf } from '../../models/bridge.model.js';
import type { MapItem } from '../../models/map.model.js';
import { drawBuildingImage } from '../city-houses/building-images.js';
import { ShipPen } from '../ships/ship-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { BridgeScene } from './bridge-scene.js';
import { buildDrawbridge, buildFortified, buildGreatArches, buildHumpback, buildRuin } from './stone-bridge-designs.js';
import { buildBones, buildCovered, buildLogs, buildPontoons, buildRope, buildTrestle } from './wood-bridge-designs.js';

/** Un modèle : son dessin, et la graine de ses détails (celle des planches validées par Paul). */
interface BridgeDesign {
  build: (scene: BridgeScene) => void;
  seed: number;
}

const DESIGNS: Record<BridgeKind, BridgeDesign> = {
  humpback: { build: buildHumpback, seed: 3 },
  'great-arches': { build: buildGreatArches, seed: 10 },
  towers: { build: buildFortified, seed: 17 },
  drawbridge: { build: buildDrawbridge, seed: 31 },
  ruin: { build: buildRuin, seed: 38 },
  logs: { build: buildLogs, seed: 45 },
  trestle: { build: buildTrestle, seed: 52 },
  roofed: { build: buildCovered, seed: 59 },
  hanging: { build: buildRope, seed: 66 },
  boats: { build: buildPontoons, seed: 73 },
  bones: { build: buildBones, seed: 80 },
};

/** Unités de carte pour une unité de dessin. */
const DRAWING_SCALE = 0.5;

/** Place gardée autour du pont dans son image, en unités de dessin : crâne au bout, tours et bannières au-dessus. */
const SIDE_MARGIN = 18;
const HEIGHT_MARGIN = 38;

/** Précision de l'angle et de la longueur : deux ponts presque pareils partagent la même image. */
const ANGLE_STEP = 0.01;

/** Dessine un pont du monde au centre du repère, déjà tourné dans l'axe de la route. */
export function drawWorldBridge(context: CanvasRenderingContext2D, bridge: Partial<MapItem>) {
  const kind = worldBridgeKindOf(bridge),
    angle = Math.round((bridge.r || 0) / ANGLE_STEP) * ANGLE_STEP,
    halfLength = Math.round(worldBridgeLengthOf(bridge) / 2 / DRAWING_SCALE),
    { build, seed } = DESIGNS[kind],
    imageBox = {
      halfWidth: Math.ceil(Math.abs(Math.cos(angle)) * halfLength + SIDE_MARGIN),
      halfHeight: Math.ceil(Math.abs(Math.sin(angle)) * halfLength + HEIGHT_MARGIN),
    };
  context.save();
  // l'image est droite à l'écran : le pont y est déjà tourné, vu en 3/4 comme les autres lieux
  context.rotate(-(bridge.r || 0));
  context.scale(DRAWING_SCALE, DRAWING_SCALE);
  drawBuildingImage(context, `pont-monde/${kind}/${angle.toFixed(2)}/${halfLength}`, imageBox, (imageContext) => {
    const scene = new BridgeScene(
      new ShipPen(imageContext, shipStyleFor(activeMapStyle.current), seed),
      angle,
      halfLength,
    );
    build(scene);
    scene.draw();
  });
  context.restore();
}
