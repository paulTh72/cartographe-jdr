/**
 * world-bridge-image
 * Les ponts de la carte du monde : quinze modèles, les mêmes dans tous les styles de carte, sauf ceux qu'un style
 * dessine à sa façon (style-bridge-designs). Chaque pont est dessiné une fois pour son angle et sa longueur, puis gardé
 * en mémoire comme les bâtiments des villes (building-images).
 */
import { activeMapStyle } from '../../core/render-style.js';
import { type BridgeKind, worldBridgeKindOf, worldBridgeLengthOf } from '../../models/bridge.model.js';
import type { MapItem } from '../../models/map.model.js';
import { type BridgeRoad, roadOnBridge } from '../../services/bridge-road.service.js';
import { drawBuildingImage } from '../city-houses/building-images.js';
import { ROAD_MARKS } from '../road-marks.js';
import { hasRibbonRoads } from '../world-roads/earth-ribbon.js';
import { RIBBON_SIZES } from '../world-roads/ribbon-shape.js';
import { roadTones } from '../world-roads/road-tones.js';
import { ShipPen } from '../ships/ship-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import type { DeckRoad } from './bridge-road.js';
import { BridgeScene } from './bridge-scene.js';
import { buildPebbleFord, buildSlabFord, buildStakedFord, buildSteppingStones } from './ford-designs.js';
import { buildDrawbridge, buildFortified, buildGreatArches, buildHumpback, buildRuin } from './stone-bridge-designs.js';
import { STYLE_BRIDGE_DESIGNS } from './style-bridge-designs.js';
import { buildBones, buildCovered, buildLogs, buildPontoons, buildRope, buildTrestle } from './wood-bridge-designs.js';

/** Un modèle : son dessin, et la graine de ses détails (celle des planches validées). */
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
  'stepping-stones': { build: buildSteppingStones, seed: 87 },
  'slab-ford': { build: buildSlabFord, seed: 94 },
  'pebble-ford': { build: buildPebbleFord, seed: 101 },
  'staked-ford': { build: buildStakedFord, seed: 108 },
};

/** Unités de carte pour une unité de dessin. */
const DRAWING_SCALE = 0.5;

/** Place gardée autour du pont dans son image, en unités de dessin : crâne au bout, tours et bannières au-dessus. */
const SIDE_MARGIN = 18;
const HEIGHT_MARGIN = 38;

/** Précision de l'angle et de la longueur : deux ponts presque pareils partagent la même image. */
const ANGLE_STEP = 0.01;

/** Sur un tablier brun, les pointillés bruns d'un sentier se perdraient : un fond clair les détache. */
const FOOTPATH_VERGE = { color: 'rgba(250,243,225,.6)', width: 2.1 };

/** Précision du début des pointillés, en unités de dessin. */
const DASH_STEP = 0.5;

/** Les traits de la route qui passe sur le pont, en unités de dessin ; null s'il n'y en a pas. */
function deckRoadOf(bridge: Partial<MapItem>): DeckRoad | null {
  const road = roadOnBridge(bridge);
  if (!road) return null;
  if (hasRibbonRoads()) return deckRibbonOf(road);
  const { verge = FOOTPATH_VERGE, color, width, dash, gap } = ROAD_MARKS[road.type],
    scale = road.scale / DRAWING_SCALE;
  return {
    verge: { color: verge.color, width: verge.width * scale },
    color,
    width: width * scale,
    dash: dash * scale,
    gap: gap * scale,
    dashStart: Math.round(road.dashStart / DRAWING_SCALE / DASH_STEP) * DASH_STEP,
  };
}

/** Le ruban de terre d'une route ou d'un sentier, à la même largeur que sur le sol. */
function deckRibbonOf({ type, scale: thickness }: BridgeRoad): DeckRoad {
  const { inkHalfWidth, earthHalfWidth } = RIBBON_SIZES[type],
    { ink, earth } = roadTones(),
    fullScale = (2 * thickness) / DRAWING_SCALE;
  return {
    isRibbon: true,
    verge: { color: ink, width: inkHalfWidth * fullScale },
    color: earth,
    width: earthHalfWidth * fullScale,
    dash: 0,
    gap: 0,
    dashStart: 0,
  };
}

/** Dessine un pont du monde au centre du repère, déjà tourné dans l'axe de la route. */
export function drawWorldBridge(context: CanvasRenderingContext2D, bridge: Partial<MapItem>) {
  const kind = worldBridgeKindOf(bridge),
    angle = Math.round((bridge.r || 0) / ANGLE_STEP) * ANGLE_STEP,
    halfLength = Math.round(worldBridgeLengthOf(bridge) / 2 / DRAWING_SCALE),
    road = deckRoadOf(bridge),
    { build, seed } = DESIGNS[kind],
    imageBox = {
      halfWidth: Math.ceil(Math.abs(Math.cos(angle)) * halfLength + SIDE_MARGIN),
      halfHeight: Math.ceil(Math.abs(Math.sin(angle)) * halfLength + HEIGHT_MARGIN),
    };
  context.save();
  // en mode miroir, ce sont les deux bouts du pont qu'on échange : il reste dans l'axe de la route
  // l'image est droite à l'écran : le pont y est déjà tourné, vu en 3/4 comme les autres lieux
  if (bridge.mirrored) context.scale(-1, 1);
  context.rotate(-(bridge.r || 0));
  context.scale(DRAWING_SCALE, DRAWING_SCALE);
  const roadKey = road ? [road.color, road.width, road.dashStart].join(':') : 'sans-route',
    imageKey = ['pont-monde', kind, angle.toFixed(2), halfLength, roadKey, !!bridge.mirrored].join('/');
  drawBuildingImage(context, imageKey, imageBox, (imageContext) => {
    const scene = new BridgeScene(
      new ShipPen(imageContext, shipStyleFor(activeMapStyle.current), seed),
      angle,
      halfLength,
      road,
      !!bridge.mirrored,
    );
    const buildInStyle = STYLE_BRIDGE_DESIGNS[activeMapStyle.current.id]?.[kind] ?? build;
    buildInStyle(scene);
    scene.draw();
  });
  context.restore();
}
