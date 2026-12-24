/**
 * styled-wall-drawing
 * Dessine une muraille dans le style choisi (#171). L'ombre passe d'abord, pour ne pas assombrir un mur voisin ;
 * puis le mur, tronçon par tronçon : seuls les tronçons visibles sont peints, et leur image est gardée.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapPath } from '../../models/map.model.js';
import type { WallStyle } from '../../models/wall-style.model.js';
import { townCenterOf } from '../city-walls/wall-geometry.js';
import { gatesOnMap, wallPointsThroughGates } from '../city-walls/wall-through-gates.js';
import { countrysideTonesForCurrentStyle } from '../countryside/countryside-tones.js';
import { polygonShape } from '../plazas/plaza-geometry.js';
import { PlazaPen } from '../plazas/plaza-pen.js';
import { type StripCourse, QuayStrip } from '../quays/quay-strip.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { wallSections } from './wall-course.js';
import { SHADOW_LENGTH, WALL_WIDTH } from './wall-design.js';
import { WALL_DESIGNS } from './wall-designs.js';
import {
  type ImageFrame,
  type WallImage,
  drawWallImage,
  imageResolutionFor,
  isFrameVisible,
  paintWallImage,
} from './wall-image.js';

/** Largeur d'une palissade : les maisons des bourgs en sont plus proches que d'un rempart. */
const PALISADE_WIDTH = 9;
/** Place gardée autour du mur dans son image : piques, pierres tombées. */
const IMAGE_MARGIN = 8;
/** Écart entre les points qui mesurent la place d'un tronçon. */
const FRAME_STEP = 10;
/** Un créneau d'un mur très fin ou très épais ne rétrécit ni ne grossit au-delà. */
const PIECE_SCALE_RANGE = [0.4, 1.5];
/** Pas de pique à moins de cette distance du centre d'une porte. */
const GATEWAY_RADIUS = 8;

/** Un tronçon du mur, sa place et son image. */
interface WallSection {
  course: StripCourse;
  frame: ImageFrame;
  image?: WallImage;
}

/** Les tronçons d'un tracé, et ce qu'ils montrent : si cela change, ils sont refaits. */
interface DrawnWall {
  signature: string;
  sections: WallSection[];
}

const drawnWalls = new WeakMap<MapPath, DrawnWall>();

/** Largeur dessinée d'une muraille. */
const widthOf = (wall: MapPath) => (wall.t === 'palissade' ? PALISADE_WIDTH : WALL_WIDTH) * (wall.w || 1);

/** Dessine une muraille dans ce style. `pass` 0 : son ombre ; 1 : le mur ; sans `pass` : les deux. */
export function drawStyledWall(c: CanvasRenderingContext2D, wall: MapPath, style: WallStyle, pass?: number) {
  const resolution = imageResolutionFor(c),
    { sections } = sectionsOf(wall, style, resolution);
  if (pass !== 1) for (const section of sections) castWallShadow(c, section, widthOf(wall));
  if (pass === 0) return;
  sections.forEach((section, index) => {
    if (!isFrameVisible(c, section.frame)) return;
    section.image ??= paintSection(section, wall, style, resolution, index + 1);
    drawWallImage(c, section.image);
  });
}

/** Les tronçons du mur, refaits si le mur, son style, ses portes ou le zoom ont changé. */
function sectionsOf(wall: MapPath, style: WallStyle, resolution: number): DrawnWall {
  const gates = gatesOnMap()
      .map((gate) => `${gate.x},${gate.y}`)
      .join(' '),
    points = wallPointsThroughGates(wall),
    townCenter = townCenterOf(wall),
    signature = [
      style,
      activeMapStyle.current.id,
      resolution,
      wall.t,
      wall.w || 1,
      points.join(' '),
      townCenter,
      gates,
    ].join('|'),
    known = drawnWalls.get(wall);
  if (known?.signature === signature) return known;
  const margin = widthOf(wall) / 2 + IMAGE_MARGIN,
    drawn = {
      signature,
      sections: wallSections(points, townCenter).map((course) => ({ course, frame: frameOf(course, margin) })),
    };
  drawnWalls.set(wall, drawn);
  return drawn;
}

/** Place d'un tronçon sur la carte, avec sa marge. */
function frameOf(course: StripCourse, margin: number): ImageFrame {
  const steps = Math.ceil(course.length / FRAME_STEP),
    points = Array.from({ length: steps + 1 }, (_, i) => course.pointAt((i / steps) * course.length, 0)),
    horizontal = points.map((point) => point[0]),
    vertical = points.map((point) => point[1]),
    left = Math.min(...horizontal) - margin,
    top = Math.min(...vertical) - margin;
  return { left, top, width: Math.max(...horizontal) + margin - left, height: Math.max(...vertical) + margin - top };
}

/** Ombre portée d'un tronçon. */
function castWallShadow(c: CanvasRenderingContext2D, { course, frame }: WallSection, width: number) {
  if (!isFrameVisible(c, frame)) return;
  const pen = new PlazaPen(c, countrysideTonesForCurrentStyle(), fixedSequence(1)),
    strip = new QuayStrip(pen, course, width, false, '');
  pen.castShadow(polygonShape(strip.outlineOf([0, 0, strip.length, width])), SHADOW_LENGTH);
}

function paintSection(
  { course, frame }: WallSection,
  wall: MapPath,
  style: WallStyle,
  resolution: number,
  seed: number,
) {
  const width = widthOf(wall),
    [smallest, largest] = PIECE_SCALE_RANGE,
    pieceScale = Math.max(smallest, Math.min(largest, width / WALL_WIDTH)),
    gates = gatesOnMap(),
    isGateway = (x: number, y: number) => gates.some((gate) => Math.hypot(gate.x - x, gate.y - y) < GATEWAY_RADIUS);
  return paintWallImage(frame, resolution, seed, (pen) => {
    const strip = new QuayStrip(pen, course, width, false, '');
    WALL_DESIGNS[style].drawWall({ strip, pieceScale, isGateway });
  });
}
