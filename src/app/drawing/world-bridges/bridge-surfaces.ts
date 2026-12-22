/**
 * bridge-surfaces
 * Les matières des ponts du monde : pierres posées une par une, planches, tuiles, puis l'ombre et le contour des faces.
 */
import { type Point } from '../sea-waves/wave-brush.js';
import type { BridgeLayer, BridgePoint, BridgeScene } from './bridge-scene.js';

/** Ce dont une face est faite. */
export type Texture = 'stone' | 'planks' | 'tiles' | 'plain';

/** Couleurs naturelles des matières ; chaque style de carte les traduit dans sa palette. */
export const BRIDGE_COLORS = {
  stone: '#cfc3ab',
  paleStone: '#e2d8c2',
  oldStone: '#b9b09a',
  paving: '#c2b496',
  wood: '#a87a4c',
  darkWood: '#7a5335',
  lightWood: '#c79c66',
  redTiles: '#b8523c',
  blueSlates: '#5f7b95',
  thatch: '#d3b26c',
  plaster: '#ead9b8',
  opening: '#2b211d',
  bone: '#efe6cf',
  leaves: '#6f8f4c',
  flag: '#b3402f',
};

/** Épaisseur du contour d'une pièce, et des joints à l'intérieur. */
export const OUTLINE = 0.62;
const JOINT = 0.26;
/** Taille d'une pierre, largeur d'une planche, taille d'une tuile, en unités de dessin. */
const STONE_LENGTH = 3.1;
const STONE_HEIGHT = 1.75;
const PLANK_WIDTH = 1.5;
const TILE_LENGTH = 1.7;
const TILE_HEIGHT = 1.5;
/** Écart de ton d'une pierre ou d'une planche à l'autre. */
const TONE_VARIATION = 0.42;
/** Force générale de l'ombre des faces : une ombre douce, sans écart violent. */
const SHADE_STRENGTH = 0.95;
/** Au-dessus de cette force d'ombre, les styles à l'encre ajoutent quelques hachures. */
const HATCHED_SHADE = 0.42;
const HATCH_SPACING = 1.5;

/** Une surface à couvrir : où tombe un point (de 0 à 1 dans chaque sens), et ses vraies dimensions. */
export interface TexturedSurface {
  place: (along: number, across: number) => Point;
  length: number;
  height: number;
}

/** Réglages d'une face : couleur, matière, force de l'ombre et du contour. */
export interface FaceLook {
  color: string;
  texture?: Texture;
  shade?: number;
  outline?: number;
}

/** Remplit une face, y pose sa matière et son ombre, puis la cerne. */
export function paintFace(scene: BridgeScene, outline: Point[], surface: TexturedSurface, look: FaceLook) {
  const { pen } = scene,
    { texture = 'plain', shade = 0, outline: outlineWidth = 1 } = look;
  pen.fill(outline, pen.color(look.color));
  pen.context.save();
  pen.trace([outline]);
  pen.context.clip();
  if (texture === 'stone') layStones(scene, surface);
  if (texture === 'planks') layPlanks(scene, surface);
  if (texture === 'tiles') layTiles(scene, surface);
  pen.fill(outline, pen.shadeColor(shade * SHADE_STRENGTH));
  if (shade > HATCHED_SHADE) hatchSurface(scene, surface);
  pen.context.restore();
  if (outlineWidth) outlineShape(scene, outline, outlineWidth);
}

/** Contour effilé côté par côté, plus appuyé en bas et à droite. */
export function outlineShape(scene: BridgeScene, outline: Point[], width = 1) {
  const middleX = outline.reduce((sum, [x]) => sum + x, 0) / outline.length,
    middleY = outline.reduce((sum, [, y]) => sum + y, 0) / outline.length;
  outline.forEach((from, i) => {
    const to = outline[(i + 1) % outline.length],
      shaded = (from[0] + to[0]) / 2 - middleX + ((from[1] + to[1]) / 2 - middleY) > 0;
    inkEdge(scene, from, to, width * (shaded ? 1.15 : 0.85));
  });
}

/** Un bord droit à l'encre. */
export function inkEdge(scene: BridgeScene, from: Point, to: Point, width = 1) {
  if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 0.05) return;
  const { pen } = scene;
  pen.taperedLine([from, to], OUTLINE * pen.style.outlineWidth * width, pen.style.ink, 0.75, 1);
}

/** Change un peu le ton d'une pierre ou d'une planche, vers le sombre ou vers le clair. */
export function varyTone(scene: BridgeScene, shape: Point[]) {
  const { pen } = scene,
    variation = (pen.nextFixed() - 0.45) * TONE_VARIATION * 2;
  pen.fill(shape, variation > 0 ? pen.shadeColor(variation) : `rgba(255,250,236,${-variation * 0.7})`);
}

function layStones(scene: BridgeScene, { place, length, height }: TexturedSurface) {
  const courses = Math.max(1, Math.round(height / STONE_HEIGHT));
  for (let course = 0; course < courses; course++) {
    const top = course / courses,
      bottom = (course + 1) / courses;
    let start = -scene.pen.nextFixed() * STONE_LENGTH;
    while (start < length) {
      const end = start + STONE_LENGTH * (0.65 + scene.pen.nextFixed() * 0.7),
        [left, right] = [Math.max(0, start / length), Math.min(1, end / length)];
      varyTone(scene, [place(left, top), place(right, top), place(right, bottom), place(left, bottom)]);
      scene.pen.inkLine([place(right, top), place(right, bottom)], JOINT, 0.55);
      if (course) scene.pen.inkLine([place(left, top), place(right, top)], JOINT, 0.5);
      start = end;
    }
  }
}

function layPlanks(scene: BridgeScene, { place, length }: TexturedSurface) {
  const count = Math.max(2, Math.round(length / PLANK_WIDTH));
  for (let i = 0; i < count; i++) {
    const [left, right] = [i / count, (i + 1) / count];
    varyTone(scene, [place(left, 0), place(right, 0), place(right, 1), place(left, 1)]);
    scene.pen.inkLine([place(right, 0), place(right, 1)], JOINT * 1.1, 0.7);
  }
}

function layTiles(scene: BridgeScene, { place, length, height }: TexturedSurface) {
  const rows = Math.max(2, Math.round(height / TILE_HEIGHT)),
    columns = Math.max(2, Math.round(length / TILE_LENGTH));
  for (let row = 0; row < rows; row++)
    for (let column = 0; column <= columns; column++) {
      const [top, bottom] = [row / rows, (row + 1) / rows],
        left = Math.max(0, (column - (row % 2) / 2) / columns),
        right = Math.min(1, (column + 1 - (row % 2) / 2) / columns);
      if (left >= right) continue;
      varyTone(scene, [place(left, top), place(right, top), place(right, bottom), place(left, bottom)]);
      const middle = place((left + right) / 2, bottom + 0.12 / rows);
      scene.pen.inkLine([place(left, bottom - 0.2 / rows), middle, place(right, bottom - 0.2 / rows)], JOINT, 0.6, 3);
    }
}

/** Quelques hachures dans le bas d'une face à l'ombre, pour les styles à l'encre. */
function hatchSurface(scene: BridgeScene, { place, length }: TexturedSurface) {
  const { pen } = scene;
  for (let distance = HATCH_SPACING / 2; distance < length; distance += HATCH_SPACING * (0.7 + pen.nextFixed() * 0.6)) {
    if (pen.nextFixed() > pen.style.hatchDensity) continue;
    const along = distance / length,
      top = 0.35 + pen.nextFixed() * 0.3;
    pen.inkLine([place(along, top), place(along, 0.98)], JOINT * 1.1, pen.style.hatchAlpha);
  }
}

const distance = (from: BridgePoint, to: BridgePoint) => Math.hypot(...from.map((value, i) => value - to[i]));

/** La surface d'une face à quatre coins (ou trois : le dernier est alors doublé), du haut vers le bas. */
export function surfaceOfFace(scene: BridgeScene, face: BridgePoint[]): TexturedSurface {
  const [topLeft, topRight, bottomRight, bottomLeft] = face.length === 3 ? [face[0], face[0], face[1], face[2]] : face;
  const place = (along: number, across: number): Point => {
    const mixed = topLeft.map((value, i) => {
      const top = value + (topRight[i] - value) * along,
        bottom = bottomLeft[i] + (bottomRight[i] - bottomLeft[i]) * along;
      return top + (bottom - top) * across;
    });
    return scene.at(mixed[0], mixed[1], mixed[2]);
  };
  return { place, length: distance(bottomLeft, bottomRight), height: distance(topLeft, bottomLeft) };
}

/** Une face d'un volume : ses coins en partant du haut à gauche, et sa matière. */
export interface SolidFace extends FaceLook {
  corners: BridgePoint[];
}

/** Dessine les faces visibles d'un volume bombé, chacune avec l'ombre que lui donne la lumière. */
export function paintSolid(scene: BridgeScene, faces: SolidFace[]) {
  const corners = faces.flatMap((face) => face.corners),
    center = [0, 1, 2].map((i) => corners.reduce((sum, corner) => sum + corner[i], 0) / corners.length) as BridgePoint;
  for (const face of faces) {
    const shade = scene.shadeOfFace(face.corners, center);
    if (shade !== null)
      paintFace(scene, scene.project(face.corners), surfaceOfFace(scene, face.corners), { ...face, shade });
  }
}

/** Ajoute un volume à la scène. */
export function addSolid(scene: BridgeScene, layer: BridgeLayer, u: number, v: number, faces: SolidFace[]) {
  scene.add(layer, u, v, () => paintSolid(scene, faces));
}
