/**
 * stone-wall
 * Le mur et la porte d'une muraille de pierre : parapet côté ville, chemin de ronde dallé, rang de grosses pierres
 * et créneaux côté campagne.
 */
import { shadeColor } from '../plazas/plaza-colors.js';
import { polygonShape, rectangleAt, regularPolygon } from '../plazas/plaza-geometry.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import { layCourses } from '../quays/quay-paving.js';
import type { QuayStrip } from '../quays/quay-strip.js';
import { quayMaterial } from '../quays/quay-tones.js';
import { drawMerlon } from './merlons.js';
import type { StoneLook } from './stone-look.js';
import { drawStoneTower } from './stone-tower.js';
import {
  GATE_DEPTH,
  GATE_LENGTH,
  PASSAGE_DEPTH,
  PASSAGE_WIDTH,
  SHADOW_LENGTH,
  type WallDesign,
  type WallStretch,
  edgePassage,
  fillWallGround,
  straightStrip,
  wallAngleAt,
} from './wall-design.js';

/** Largeur du parapet côté ville, et du rang de pierres qui porte les créneaux. */
const PARAPET_WIDTH = 1.7;
const BATTLEMENT_WIDTH = 3.6;
/** Le rang des créneaux est plus sombre que le parapet. */
const BATTLEMENT_SHADE = -0.14;
/** Vieille muraille : ces créneaux manquent, tous les OLD_CYCLE, et laissent des pierres au pied du mur. */
const OLD_MISSING = [2, 7, 8, 13];
const OLD_CYCLE = 15;
const FALLEN_STONES = 3;
/** Porte : largeur de ses deux parapets, place et taille de ses créneaux. */
const GATE_PARAPET_WIDTH = 2.6;
const GATE_MERLON_PLACE = [5.9, 7];
const GATE_MERLON_SIZE = { length: 3, depth: 2.7 };
/** Herse : épaisseur de sa poutre et écart de ses clous. */
const PORTCULLIS_DEPTH = 1.5;
const PORTCULLIS_NAIL_SPACING = 1.2;

/** Le style complet d'une muraille de pierre, à partir de son aspect. */
export function stoneWallDesign(look: StoneLook): WallDesign {
  return {
    drawWall: (stretch) => drawStoneWall(stretch, look),
    drawTower: (pen, radius) => drawStoneTower(pen, look, radius),
    drawGatehouse: (pen) => drawStoneGatehouse(pen, look),
  };
}

/** Le dessus du mur, du bord côté ville au bord côté campagne. */
function drawStoneWall({ strip, pieceScale }: WallStretch, look: StoneLook) {
  const { width } = strip,
    parapet = PARAPET_WIDTH * pieceScale,
    battlement = width - BATTLEMENT_WIDTH * pieceScale,
    battlementColors = look.parapetColors.map((color) => shadeColor(color, BATTLEMENT_SHADE));
  fillWallGround(strip, look.ground);
  layCourses(strip, 0, parapet, look.parapetColors, { rowHeight: parapet, pieceLength: 5, gap: 0.06, outline: 0.3 });
  look.pave(strip, parapet + 0.1, battlement);
  layCourses(strip, battlement, width, battlementColors, {
    rowHeight: width - battlement,
    pieceLength: 5.5,
    gap: 0.08,
    outline: 0.3,
  });
  strip.longLine(parapet, 0.42);
  strip.longLine(battlement, 0.5);
  strip.longLine(0, 0.6);
  strip.longLine(width, 0.95);
  layMerlons(strip, look, pieceScale);
  look.overgrow?.(strip);
}

/** Les créneaux le long du bord côté campagne, à écart régulier d'un bout à l'autre. */
function layMerlons(strip: QuayStrip, look: StoneLook, size: number) {
  const { pen, length, width } = strip,
    count = Math.max(1, Math.round(length / ((look.merlon.length + look.merlon.gap) * size)));
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) / count) * length;
    if (look.isOld && OLD_MISSING.includes(i % OLD_CYCLE)) {
      dropStones(strip, look, along);
      continue;
    }
    const [x, y] = strip.pointAt(along, width - (BATTLEMENT_WIDTH / 2 - 0.1) * size);
    drawMerlon(pen, look.merlon, x, y, wallAngleAt(strip, along), size);
  }
}

/** Pierres tombées d'un créneau, au pied du mur. */
function dropStones(strip: QuayStrip, look: StoneLook, along: number) {
  const { pen } = strip;
  for (let i = 0; i < FALLEN_STONES; i++) {
    const [x, y] = strip.pointAt(along + pen.jitter(4), strip.width - 1.5 + pen.random() * 5),
      stone = regularPolygon(x, y, 0.6 + pen.random() * 0.6, 6, pen.random() * 3);
    strip.piece(stone, strip.pickTone(look.merlon.colors), { outline: 0.32 });
  }
}

/** Corps de garde de la porte, dallé comme le mur et traversé par le passage. */
function drawStoneGatehouse(pen: PlazaPen, look: StoneLook) {
  const cover = straightStrip(pen, GATE_LENGTH, GATE_DEPTH),
    outline = rectangleAt(0, 0, GATE_LENGTH, GATE_DEPTH),
    farParapet = GATE_DEPTH - GATE_PARAPET_WIDTH;
  pen.castShadow(polygonShape(outline), SHADOW_LENGTH);
  cover.fillGround(look.ground);
  look.pave(cover, GATE_PARAPET_WIDTH, farParapet);
  for (const start of [0, farParapet])
    layCourses(cover, start, start + GATE_PARAPET_WIDTH, look.parapetColors, {
      rowHeight: GATE_PARAPET_WIDTH,
      pieceLength: 5,
      gap: 0.07,
      outline: 0.3,
    });
  drawPavedPassage(pen);
  pen.outline(outline, 0.8);
  const [distanceX, distanceY] = GATE_MERLON_PLACE;
  for (const y of [-distanceY, distanceY])
    for (const x of [-distanceX, distanceX])
      drawMerlon(pen, { ...look.merlon, ...GATE_MERLON_SIZE }, x, y, y < 0 ? Math.PI : 0);
  look.overgrow?.(cover);
}

/** Passage pavé, barré au milieu par la herse. */
function drawPavedPassage(pen: PlazaPen) {
  const road = straightStrip(pen, PASSAGE_WIDTH, PASSAGE_DEPTH);
  road.fillGround('#8f8472');
  layCourses(road, 0, PASSAGE_DEPTH, ['#b9ae99', '#aca18c', '#c3b8a3'], {
    rowHeight: 1.7,
    pieceLength: 2.2,
    gap: 0.08,
    outline: 0.2,
  });
  edgePassage(pen);
  const beam = rectangleAt(0, 0, PASSAGE_WIDTH + 1, PORTCULLIS_DEPTH);
  pen.block(beam, quayMaterial(road.tone('#6b4d33')), 0.4, 0.5);
  for (let nail = -2.5; nail <= 2.5; nail++) pen.fillDisc(nail * PORTCULLIS_NAIL_SPACING, 0, 0.34, pen.tones.ink);
}
