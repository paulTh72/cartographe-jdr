/**
 * drinks
 * Ce qu'on boit et où l'on s'assoit : tables rondes et leurs tabourets, tablées et leurs bancs, cuves de brassage et tonneaux
 * couchés, du petit fût au tonneau géant.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround, roughRound, strokeBar, strokeLine } from '../hand-shapes.js';
import { IRON } from '../trade-house-looks.js';
import { type TradeHouseScene, turnedBox } from '../trade-house-scene.js';

const STOOLS = 4;
const STOOL_RADIUS = 0.68;
/** Profondeur d'une tablée et de ses bancs, et écart du banc au milieu de la table. */
const LONG_TABLE_DEPTH = 1.9;
const BENCH_DEPTH = 0.85;
const BENCH_OFFSET = 1.85;
/** Une chope tous les tant d'unités sur une tablée. */
const MUG_SPACING = 1.5;
/** Cuve : douves de son bord, et part de son rayon que remplit la bière. */
const VAT_STAVES = 28;
const VAT_BEER_SHARE = 0.78;
/** Tonneau couché : points d'un flanc, largeur des bouts en part du ventre, largeur d'une douve. */
const KEG_SIDE_POINTS = 12;
const KEG_END_SHARE = 0.8;
const KEG_STAVE = 1.1;

/** Une chope vue du dessus. */
function drawMug({ pen, look }: TradeHouseScene, x: number, y: number) {
  pen.disc(x, y, 0.42, pen.ink(0.9), 8);
  pen.disc(x, y, 0.28, shiftTone(look.beer, 0.45), 7);
}

/** Ajoute une table ronde, ses tabourets et ses chopes ; `turn` tourne les tabourets. */
export function addRoundTable(scene: TradeHouseScene, x: number, y: number, radius: number, turn: number) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    top = roundPoints(x, y, radius, 18);
  const draw = () => {
    for (let i = 0; i < STOOLS; i++) drawStool(pen, pointAround(x, y, turn + (i / STOOLS) * TAU, radius + 0.95));
    pen.castShadow(top, 0.7);
    pen.fill(top, shiftTone(wood, 0.34));
    pen.inside(top, () => {
      for (let plank = -radius; plank < radius; plank += 0.8) {
        if (pen.chance(0.5))
          pen.fill(boxPoints(x + plank + 0.4, y, 0.8, 2 * radius), shiftTone(wood, pen.random(0.15, 0.45)));
        pen.detail([x + plank, y - radius], [x + plank, y + radius], 1, 0.6);
      }
    });
    pen.outline(top, outlineWidth * 0.6);
    drawMug(scene, x - 0.6, y - 0.5);
    drawMug(scene, x + 0.65, y + 0.2);
    drawMug(scene, x - 0.2, y + 0.8);
  };
  scene.add({ outlines: [top], rise: 0.7, draw });
}

function drawStool(pen: SacredPen, [x, y]: Point) {
  const seat = roundPoints(x, y, STOOL_RADIUS, 10);
  pen.castShadow(seat, 0.5);
  pen.fill(seat, shiftTone(pen.look.wood, 0.12));
  pen.outline(seat, pen.look.outlineWidth * 0.42);
  pen.stroke([x - 0.45, y], [x + 0.45, y], 0.14, pen.ink(0.6));
}

/** Ajoute une longue table entre deux bancs. */
export function addLongTable(scene: TradeHouseScene, x: number, y: number, width: number, angle: number) {
  const { pen } = scene,
    { wood, stone, outlineWidth } = pen.look,
    table = boxPoints(0, 0, width, LONG_TABLE_DEPTH);
  const draw = () =>
    pen.placed(x, y, angle, () => {
      for (const side of [-1, 1]) drawBench(pen, side * BENCH_OFFSET, width * 0.92);
      pen.castShadow(table, 0.7);
      pen.fill(table, shiftTone(wood, 0.32));
      for (const joint of [-0.3, 0.35]) pen.detail([-width / 2, joint], [width / 2, joint], 1, 0.7);
      pen.outline(table, outlineWidth * 0.6);
      for (let mugX = 0.9 - width / 2; mugX < width / 2 - 0.3; mugX += MUG_SPACING)
        drawMug(scene, mugX, pen.chance(0.5) ? -0.5 : 0.5);
      pen.disc(width * 0.12, 0, 0.5, shiftTone(stone, 0.35), 10);
      pen.disc(width * 0.12, 0, 0.28, shiftTone(wood, -0.1), 8);
    });
  scene.add({ outlines: [turnedBox(x, y, width, LONG_TABLE_DEPTH, angle)], rise: 0.7, draw });
}

function drawBench(pen: SacredPen, y: number, width: number) {
  const bench = boxPoints(0, y, width, BENCH_DEPTH);
  pen.castShadow(bench, 0.5);
  pen.fill(bench, shiftTone(pen.look.wood, 0.1));
  pen.stroke([-width * 0.43, y], [width * 0.43, y], 0.14, pen.ink(0.6));
  pen.outline(bench, pen.look.outlineWidth * 0.42);
}

/** Ajoute une grande cuve de cuivre pleine de bière, avec sa rame. */
export function addBrewingVat(scene: TradeHouseScene, x: number, y: number, radius: number) {
  const { pen, look } = scene,
    { wood, outlineWidth } = pen.look,
    rim = roundPoints(x, y, radius, VAT_STAVES),
    paddleFrom: Point = [x - radius * 0.95, y - radius * 0.25],
    paddleTo: Point = [x + radius * 0.55, y + radius * 0.35];
  const draw = () => {
    pen.fill(rim, look.copper);
    for (let i = 0; i < VAT_STAVES; i++) {
      const angle = (i / VAT_STAVES) * TAU;
      pen.detail(pointAround(x, y, angle, radius * 0.8), pointAround(x, y, angle, radius), 1, 0.55);
      if (i % 4 === 0) pen.disc(...pointAround(x, y, angle + 0.1, radius * 0.9), 0.17, pen.ink(0.8), 6);
    }
    pen.shadeAcross(rim, x, y, 2 * radius, 2 * radius);
    pen.outline(rim, outlineWidth * 0.9);
    drawBeer(scene, x, y, radius);
    strokeBar(pen, paddleFrom, paddleTo, 0.42, shiftTone(wood, 0.35), 0.38);
  };
  scene.add({ outlines: [rim], rise: 2.4, draw });
}

/** La bière d'une cuve : des remous, un îlot de mousse, et l'ombre du bord. */
function drawBeer({ pen, look }: TradeHouseScene, x: number, y: number, radius: number) {
  const surface = roundPoints(x, y, radius * VAT_BEER_SHARE, 24),
    rimShadow = pen.context.createLinearGradient(x + pen.light[0] * radius, y + pen.light[1] * radius, x, y);
  rimShadow.addColorStop(0, pen.shade(pen.look.shadeAlpha * 1.6));
  rimShadow.addColorStop(1, pen.shade(0));
  pen.inside(surface, () => {
    pen.fill(surface, look.beer);
    for (let i = 0; i < 9; i++) {
      const start = pen.random(0, TAU),
        distance = radius * pen.random(0.3, 0.75),
        swirl = [0, 0.3, 0.6, 0.9].map((turn) => pointAround(x, y, start + turn, distance));
      strokeLine(pen, swirl, 0.32, shiftTone(look.beer, i % 3 ? 0.55 : -0.18));
    }
    const foam = roughRound(pen, x + radius * 0.2, y + radius * 0.25, radius * 0.36, radius * 0.26, 12, 0.18);
    pen.fill(foam, shiftTone(look.beer, 0.75));
    pen.context.fillStyle = rimShadow;
    pen.context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  });
  pen.outline(surface, pen.look.outlineWidth * 0.5);
}

/** Les cercles de fer d'un tonneau : leur place le long de lui, et leur largeur. */
interface KegHoops {
  places: number[];
  width: number;
}
const SMALL_HOOPS: KegHoops = { places: [0.2, 0.8], width: 0.4 };
const GIANT_HOOPS: KegHoops = { places: [0.07, 0.3, 0.7, 0.93], width: 0.75 };

/** Ajoute un petit fût couché, le bout vers le bas. */
export function addKeg(scene: TradeHouseScene, x: number, y: number, length: number, width: number) {
  addLyingBarrel(scene, x, y, length, width, SMALL_HOOPS, 0.8, 0.6);
}

/** Ajoute le tonneau géant, haut comme une maison. */
export function addGiantBarrel(scene: TradeHouseScene, x: number, y: number, length: number, width: number) {
  addLyingBarrel(scene, x, y, length, width, GIANT_HOOPS, 4, 0.95);
}

function addLyingBarrel(
  scene: TradeHouseScene,
  x: number,
  y: number,
  length: number,
  width: number,
  hoops: KegHoops,
  rise: number,
  outlineShare: number,
) {
  const { pen } = scene,
    side = (share: number) => kegSide(length, width, share),
    outline = [...side(-1), ...side(1).reverse()];
  const draw = () =>
    pen.placed(x, y, Math.PI / 2, () => {
      pen.inside(outline, () => {
        pen.fill(outline, pen.look.wood);
        drawKegStaves(pen, side, length, width);
        pen.shadeAcross(outline, 0, 0, length, width, 1.3);
      });
      for (const place of hoops.places) drawHoop(pen, (place - 0.5) * length, kegHalfWidth(width, place), hoops.width);
      pen.outline(outline, pen.look.outlineWidth * outlineShare);
    });
  scene.add({ outlines: [turnedBox(x, y, length, width * 0.9, Math.PI / 2)], rise, draw });
}

/** Demi-largeur d'un tonneau couché, plus étroit aux bouts ; `along` va de 0 à 1. */
const kegHalfWidth = (width: number, along: number): number =>
  (width / 2) * (KEG_END_SHARE + (1 - KEG_END_SHARE) * Math.sin(Math.PI * along));

/** Une ligne d'un bout à l'autre du tonneau ; `share` va d'un flanc (-1) à l'autre (1). */
const kegSide = (length: number, width: number, share: number): Point[] =>
  Array.from({ length: KEG_SIDE_POINTS + 1 }, (_, i) => {
    const along = i / KEG_SIDE_POINTS;
    return [(along - 0.5) * length, share * kegHalfWidth(width, along)];
  });

/** Les douves, chacune de son ton, avec leurs joints et leurs veines. */
function drawKegStaves(pen: SacredPen, side: (share: number) => Point[], length: number, width: number) {
  const count = Math.max(4, Math.round(width / KEG_STAVE));
  for (let i = 0; i < count; i++) {
    const from = -1 + (2 * i) / count,
      to = from + 2 / count,
      middle = ((from + to) * width) / 4;
    pen.fill([...side(from), ...side(to).reverse()], shiftTone(pen.look.wood, pen.random(-0.08, 0.16)));
    strokeLine(pen, side(from), pen.look.detailWidth * 1.2, pen.ink(0.8));
    for (let vein = 0; vein < length / 4; vein++) {
      const x = pen.random(-length / 2, length / 2 - 1);
      pen.detail([x, middle], [x + pen.random(0.6, 1.8), middle], 0.6, 0.5, 0.1);
    }
  }
}

function drawHoop(pen: SacredPen, x: number, halfWidth: number, width: number) {
  pen.fill(boxPoints(x, 0, width, 2 * halfWidth + 0.12), shiftTone(IRON, pen.look.isGrey ? -0.1 : 0.12));
  for (const side of [-1, 1])
    pen.detail([x + (side * width) / 2, -halfWidth], [x + (side * width) / 2, halfWidth], 1.15, 0.85, 0);
  pen.stroke([x, -halfWidth * 0.8], [x, -halfWidth * 0.2], 0.18, shiftTone(IRON, 0.55), 0);
}
