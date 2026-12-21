/**
 * land-lighthouses
 * Les trois phares terrestres, dessinés une fois pour toutes :
 *  - le phare du gardien : tour blanche et maison du gardien sur une butte d'herbe, derrière un muret ;
 *  - la tour à feu antique : trois étages de pierre en retrait et un grand feu ouvert au sommet ;
 *  - le phare à colombages : socle de pierre, étage de bois en encorbellement et lanterne sous un toit pointu.
 */
import {
  drawGroundShadow,
  drawHatches,
  fillFace,
  insidePolygon,
  type Point,
} from '../countryside/countryside-brush.js';
import { drawBuilding } from '../countryside/farm-buildings.js';
import { createVariantRandom, type VariantRandom } from '../grass/grass-brush.js';
import {
  fillPolygonFlat,
  HATCH_WIDTH,
  OUTLINE_WIDTH,
  paintShadedFace,
  type LighthouseTones,
  inkBeam,
  inkBeams,
  inkOutline,
} from './lighthouse-brush.js';
import { drawDryWall, drawGrassyMound } from './lighthouse-ground.js';
import {
  drawDomeRoof,
  drawFireBowl,
  drawGallery,
  drawGlassRoom,
  drawLight,
  drawPointedRoof,
  drawRailing,
} from './lighthouse-lantern.js';
import { drawRoundTower, drawTowerDoor, drawTowerWindow } from './lighthouse-tower.js';

/** Graine figée de chaque phare : ses pierres et ses herbes sont toujours les mêmes. */
const KEEPER_SEED = 9301;
const ANCIENT_SEED = 9402;
const TIMBER_SEED = 9503;
/** Hauteur d'un rang de pierres de la tour antique. */
const STONE_ROW_HEIGHT = 1.15;

/** Le phare du gardien. */
function drawKeeperLighthouse(c: CanvasRenderingContext2D, tones: LighthouseTones) {
  const random = createVariantRandom(KEEPER_SEED);
  drawLight(c, tones, -2.5, -10, 9.5);
  drawGroundShadow(c, tones, 0, 9.4, 11);
  drawGrassyMound(c, tones, random, 0, 9.2, 12, 3.6);
  drawRoundTower(c, tones, random, {
    x: -2.5,
    baseY: 7,
    topY: -7.6,
    baseHalfWidth: 3.3,
    topHalfWidth: 2.1,
    flare: 1.2,
    material: tones.wall,
    bands: [[0.74, 0.9]],
    courses: 0,
  });
  drawTowerWindow(c, tones, -2.8, -0.6);
  drawTowerDoor(c, tones, -4, 7.5, 0.7, 2.2);
  drawBuilding(c, tones, random, {
    x: -0.6,
    y: 7.8,
    length: 6.4,
    wallHeight: 3,
    roofHeight: 2.8,
    depth: 3,
    walls: tones.wall,
    roof: tones.tile,
    roofKind: 'tile',
    door: 'cottage',
    windows: 1,
    chimney: true,
  });
  drawGallery(c, tones, -2.5, -8, 3.2, tones.stone);
  drawGlassRoom(c, tones, -2.5, -8, 1.75, 3.4);
  drawRailing(c, tones, -2.5, -8, 3.1);
  drawDomeRoof(c, tones, -2.5, -11.4, 2.1, 2.1, tones.band);
  drawDryWall(c, tones, random, [-9.6, 9.4], [-3.6, 10.6]);
  drawDryWall(c, tones, random, [0.6, 10.6], [8.6, 9.6]);
}

/** Un étage de la tour antique : posé en (x, y), deux faces visibles, corniche au sommet. */
interface StoreyShape {
  y: number;
  height: number;
  halfWidth: number;
  /** Rétrécissement vers le haut, en largeur. */
  taper: number;
}

/** La tour à feu antique. */
function drawAncientLighthouse(c: CanvasRenderingContext2D, tones: LighthouseTones) {
  const random = createVariantRandom(ANCIENT_SEED);
  drawLight(c, tones, 0, -11.5, 10.5);
  drawGroundShadow(c, tones, 0.8, 9.2, 8.4);
  drawStorey(c, tones, random, { y: 9.8, height: 1.8, halfWidth: 7.4, taper: 0.2 });
  drawStorey(c, tones, random, { y: 8, height: 8, halfWidth: 5.6, taper: 0.7 });
  drawStorey(c, tones, random, { y: 0, height: 5, halfWidth: 3.9, taper: 0.4 });
  drawStorey(c, tones, random, { y: -5, height: 3, halfWidth: 2.6, taper: 0.2 });
  drawTowerDoor(c, tones, -1.4, 8, 1.1, 3.6);
  for (const x of [-3.4, -1.4, 0.6]) drawTowerWindow(c, tones, x, 2.8);
  for (const x of [-2.2, -0.4]) drawTowerWindow(c, tones, x, -1.6);
  drawFireBowl(c, tones, 0, -8.1, 1.15);
}

/** Étage carré vu d'angle : grande face éclairée, face droite à l'ombre, pierres et corniche. */
function drawStorey(c: CanvasRenderingContext2D, tones: LighthouseTones, random: VariantRandom, storey: StoreyShape) {
  const { y, height, halfWidth, taper } = storey,
    top = y - height,
    corner = halfWidth * 0.35,
    front: Point[] = [
      [-halfWidth, y - 0.5],
      [corner, y],
      [corner - taper * 0.3, top],
      [-halfWidth + taper, top - 0.4],
    ],
    side: Point[] = [
      [corner, y],
      [halfWidth, y - 0.7],
      [halfWidth - taper, top - 0.5],
      [corner - taper * 0.3, top],
    ];
  const courses = storeyCourses(random, storey, corner),
    shadeHatches: number[][] = [];
  for (let x = corner + 0.35; x < halfWidth; x += 0.5) shadeHatches.push([x, y, x - taper * 0.5, top - 0.4]);
  paintShadedFace(c, tones, side, [tones.stone[0], tones.stone[2], tones.stone[2]], side, shadeHatches);
  fillFace(c, tones, front, tones.stone[1]);
  insidePolygon(c, front, () => {
    fillPolygonFlat(
      c,
      [
        [-halfWidth, y],
        [-halfWidth * 0.55, y],
        [-halfWidth * 0.5, top - 1],
        [-halfWidth, top - 1],
      ],
      tones.stone[0],
    );
    drawHatches(c, courses, HATCH_WIDTH, tones.hatch);
  });
  inkOutline(c, tones, side, OUTLINE_WIDTH);
  inkOutline(c, tones, front, OUTLINE_WIDTH);
  drawCornice(c, tones, front[3], front[2], side[2]);
}

/** Les assises de la face éclairée, jusqu'à l'arête `corner` : un joint couché par rang et des joints debout décalés. */
function storeyCourses(random: VariantRandom, storey: StoreyShape, corner: number): number[][] {
  const { y, height, halfWidth } = storey,
    courses: number[][] = [];
  for (let rowY = y - STONE_ROW_HEIGHT, row = 0; rowY > y - height; rowY -= STONE_ROW_HEIGHT, row++) {
    courses.push([-halfWidth, rowY - 0.45, corner, rowY]);
    for (let x = -halfWidth + 0.8 + (row % 2) * 0.9 + random() * 0.4; x < corner; x += 1.8)
      courses.push([x, rowY - 0.2, x, rowY + 0.85]);
  }
  return courses;
}

/** Corniche claire qui déborde en haut d'un étage, de la face éclairée à la face à l'ombre. */
function drawCornice(c: CanvasRenderingContext2D, tones: LighthouseTones, left: Point, middle: Point, right: Point) {
  const overhang = 0.5,
    thickness = 0.85;
  const litFace: Point[] = [
    [left[0] - overhang, left[1]],
    [middle[0], middle[1] + 0.1],
    [middle[0], middle[1] - thickness],
    [left[0] - overhang, left[1] - thickness],
  ];
  const shadedFace: Point[] = [
    litFace[1],
    [right[0] + overhang, right[1]],
    [right[0] + overhang, right[1] - thickness],
    litFace[2],
  ];
  fillFace(c, tones, litFace, tones.stone[0]);
  fillFace(c, tones, shadedFace, tones.stone[1]);
  inkOutline(c, tones, litFace, OUTLINE_WIDTH * 0.9);
  inkOutline(c, tones, shadedFace, OUTLINE_WIDTH * 0.9);
}

/** Le phare à colombages. */
function drawTimberLighthouse(c: CanvasRenderingContext2D, tones: LighthouseTones) {
  const random = createVariantRandom(TIMBER_SEED);
  drawLight(c, tones, 0, -9.8, 9.5);
  drawGroundShadow(c, tones, 0.2, 9.4, 8.6);
  drawGrassyMound(c, tones, random, 0, 9.4, 9.5, 2);
  drawRoundTower(c, tones, random, {
    x: 0,
    baseY: 8.4,
    topY: -1,
    baseHalfWidth: 4.1,
    topHalfWidth: 3.1,
    flare: 1.5,
    material: tones.stone,
    courses: 7,
  });
  drawTowerDoor(c, tones, -1.1, 9.1, 0.95, 3);
  drawTowerWindow(c, tones, 0.2, 3.4);
  drawTimberStorey(c, tones);
  drawGallery(c, tones, 0, -7.6, 3.4, tones.wood);
  drawGlassRoom(c, tones, 0, -7.6, 2, 3.4);
  drawRailing(c, tones, 0, -7.6, 3.3);
  drawPointedRoof(c, tones, 0, -11, 3.1, 4.4, tones.tile);
}

/** L'étage à colombages : torchis clair, flanc à l'ombre, poutres croisées, fenêtre et consoles dessous. */
function drawTimberStorey(c: CanvasRenderingContext2D, tones: LighthouseTones) {
  const front: Point[] = [
      [-4.2, -0.8],
      [1.6, -0.4],
      [1.6, -6.8],
      [-3.8, -6.8],
    ],
    side: Point[] = [
      [1.6, -0.4],
      [4.4, -1.1],
      [4, -6.8],
      [1.6, -6.8],
    ],
    hatches: number[][] = [];
  for (let x = 2; x < 4.6; x += 0.5) hatches.push([x, 0, x - 0.1, -7]);
  for (const x of [-3, -0.8, 1.4, 3.4]) inkBeam(c, [x, -0.6], [x * 0.85, 1.1], 0.6, tones.ink);
  paintShadedFace(c, tones, side, tones.wall, side, hatches);
  fillFace(c, tones, front, tones.wall[0]);
  const beams = [
    [-4.1, -0.8, 1.6, -0.4],
    [-4, -3.8, 1.6, -3.7],
    [-3.8, -6.7, 1.6, -6.7],
    [-2.2, -0.7, -2.1, -6.7],
    [-0.2, -0.6, -0.2, -6.7],
    [-4, -1, -2.2, -3.7],
    [-0.2, -0.7, 1.6, -3.6],
    [-2.1, -3.9, -3.7, -6.6],
    [1.6, -3.8, -0.2, -6.6],
    [1.7, -3.7, 4.2, -4.1],
    [2.9, -0.8, 2.8, -6.8],
  ];
  inkBeams(c, beams, 0.42, tones.beam);
  drawTowerWindow(c, tones, -1.15, -4.4);
  inkOutline(c, tones, side, OUTLINE_WIDTH);
  inkOutline(c, tones, front, OUTLINE_WIDTH);
}

/** Les trois phares terrestres, dans l'ordre de la planche. */
export const LAND_LIGHTHOUSE_VARIANTS = [drawKeeperLighthouse, drawAncientLighthouse, drawTimberLighthouse];
