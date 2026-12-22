/**
 * towers
 * Les tours de pierre d'un château : couronne d'assises et de créneaux, puis une terrasse dallée ou un toit pointu.
 * Les flèches sont des tourelles entièrement couvertes par leur toit.
 */
import { TAU } from '../../../core/constants.js';
import { drawTower } from '../../city-houses/house-details.js';
import { boxPoints, type Point, roundPoints } from '../../city-houses/house-pen.js';
import type { CastleRoof } from '../castle-looks.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';
import { crownCircle, crownPolygon, type MerlonShape } from './battlements.js';
import { drawFlag } from './flag.js';

export interface TowerOptions {
  /** Nombre de pans ; 0 : ronde. */
  sides: number;
  /** Toit pointu ; sans lui, une terrasse. */
  roof?: CastleRoof;
  /** Rang du ton dans ceux du toit. */
  tone: number;
  height: number;
  /** Largeur de couronne qui reste autour du toit. */
  crownWidth: number;
  merlonShape: MerlonShape;
  merlonLength: number;
  hasFlag: boolean;
}

export interface SpireOptions {
  sides: number;
  roof: CastleRoof;
  tone: number;
  height: number;
  hasFlag: boolean;
}

const DEFAULT_TOWER: TowerOptions = {
  sides: 0,
  tone: 0,
  height: 6.5,
  crownWidth: 1.55,
  merlonShape: 'square',
  merlonLength: 1.8,
  hasFlag: false,
};
const DEFAULT_SPIRE: SpireOptions = { sides: 0, roof: 'noble', tone: 0, height: 6, hasFlag: false };

/** Côtés du polygone qui dessine une tour ronde, et le mur sous une flèche ronde. */
const ROUND_SIDES = 30;
const ROUND_SPIRE_SIDES = 26;
/** Ombre d'une tour sur les murs voisins. */
const TOWER_SHADOW = 2.6;
/** Largeur des assises de la couronne ; une tour carrée se mesure à ses coins, plus loin que ses côtés. */
const CROWN_STONES = 1.7;
const SQUARE_CROWN_STONES = 2.3;
/** Joints de la couronne par unité de rayon, et nombre minimal. */
const CROWN_JOINTS = 3.2;
const FEWEST_CROWN_JOINTS = 8;
/** Mur qui dépasse sous le toit d'une flèche. */
const SPIRE_WALL = 0.45;
/** Plus grand côté d'une trappe. */
const LARGEST_HATCH = 2.2;

/** Ajoute une tour crénelée. */
export function addTower(
  scene: CastleScene,
  x: number,
  y: number,
  radius: number,
  options: Partial<TowerOptions> = {},
) {
  const tower = { ...DEFAULT_TOWER, ...options },
    sideCount = tower.sides || ROUND_SIDES,
    startAngle = tower.sides ? TAU / tower.sides / 2 : 0,
    outline = roundPoints(x, y, radius, sideCount, startAngle),
    crownStones = tower.sides === 4 ? SQUARE_CROWN_STONES : CROWN_STONES,
    platform = roundPoints(x, y, radius - crownStones, sideCount, startAngle);
  scene.standing(outline, tower.height, () => {
    const { pen } = scene;
    pen.castShadow(outline, TOWER_SHADOW);
    drawCrownStones(scene, [x, y], radius, outline);
    if (!tower.roof) drawTerrace(scene, [x, y], radius, platform);
    scene.thinOutline(platform, 0.6);
    pen.outline(outline);
    const merlon = { shape: tower.merlonShape, length: tower.merlonLength, depth: 1.5, gap: 1.15 };
    if (tower.sides) crownPolygon(scene, outline, merlon);
    else crownCircle(scene, [x, y], radius, merlon);
    if (tower.roof) drawPointedRoof(scene, [x, y], radius - tower.crownWidth, { ...tower, roof: tower.roof });
    if (tower.hasFlag) drawFlag(scene, x, y);
  });
}

/** Ajoute une flèche : une tourelle entièrement couverte par son toit pointu. */
export function addSpire(
  scene: CastleScene,
  x: number,
  y: number,
  radius: number,
  options: Partial<SpireOptions> = {},
) {
  const spire = { ...DEFAULT_SPIRE, ...options },
    wallSides = spire.sides || ROUND_SPIRE_SIDES,
    wall = roundPoints(x, y, radius + SPIRE_WALL, wallSides, spire.sides ? TAU / spire.sides / 2 : 0);
  scene.standing(wall, spire.height, () => {
    scene.pen.fill(wall, shiftHex(scene.look.wall, 0.1));
    scene.thinOutline(wall, 0.6);
    drawPointedRoof(scene, [x, y], radius, spire);
    if (spire.hasFlag) drawFlag(scene, x, y);
  });
}

function drawPointedRoof(
  scene: CastleScene,
  [x, y]: Point,
  radius: number,
  { roof, sides, tone }: Pick<SpireOptions, 'roof' | 'sides' | 'tone'>,
) {
  drawTower(scene.pens[roof], { kind: 'tower', x, y, radius, sides, tone });
}

/** Assises rayonnantes de la couronne, plus sombres à l'opposé de la lumière. */
function drawCrownStones(scene: CastleScene, [x, y]: Point, radius: number, outline: Point[]) {
  const { pen, look } = scene;
  pen.fill(outline, shiftHex(look.wall, -0.2));
  outline.forEach((from, i) => {
    const to = outline[(i + 1) % outline.length],
      shadow = pen.shadowOf((from[0] + to[0]) / 2 - x, (from[1] + to[1]) / 2 - y),
      tone = shadow > 0.5 ? pen.shade((shadow - 0.5) * 0.35) : `rgba(255,250,235,${(0.5 - shadow) * 0.4})`;
    pen.fill([from, to, [x, y]], tone);
  });
  pen.inside(outline, () => {
    const count = Math.max(FEWEST_CROWN_JOINTS, Math.round(radius * CROWN_JOINTS));
    for (let joint = 0; joint < count; joint++) {
      const angle = ((joint + pen.random(-0.2, 0.2)) / count) * TAU,
        at = (distance: number): Point => [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance];
      pen.detail(at(radius - CROWN_STONES), at(radius), 1, 0.55);
    }
  });
}

/** Terrasse dallée, à l'ombre du parapet, avec sa trappe. */
function drawTerrace(scene: CastleScene, [x, y]: Point, radius: number, platform: Point[]) {
  scene.layStones(platform, shiftHex(scene.look.wall, 0.02), { rowHeight: 1.5, stoneLength: 2.1, jointAlpha: 0.5 });
  scene.shadeInsideRim(platform, 1.25, scene.pen.shade(0.3));
  drawHatch(scene, x + radius * 0.12, y + radius * 0.1, Math.min(LARGEST_HATCH, radius * 0.4));
}

/** Trappe de bois par où l'on monte sur une terrasse. */
export function drawHatch(scene: CastleScene, x: number, y: number, side: number) {
  const { pen, houseLook } = scene,
    hatch = boxPoints(x, y, side, side);
  pen.castShadow(hatch, 0.4);
  pen.fill(hatch, shiftHex(houseLook.wood, 0.02));
  for (const share of [-0.2, 0.2])
    pen.detail([x + share * side, y - side / 2], [x + share * side, y + side / 2], 1, 0.8);
  scene.thinOutline(hatch, 0.5);
}
