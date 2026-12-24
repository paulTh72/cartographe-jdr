/**
 * beaten-earth
 * Les places en terre : terre damée par les pas, terre sèche qui se fend, et terre du marché creusée par les charrettes.
 * Chaque détail tire sa place d'un carré du plan : on peut redessiner un morceau de place sans raccord.
 */
import { TAU } from '../../core/constants.js';
import { cityTerrainColor } from '../../core/render-style.js';
import { CITY_TERRAINS } from '../../models/terrain.model.js';
import { blendColors, fadeColor, shadeColor } from '../plazas/plaza-colors.js';
import { polarPoint } from '../plazas/plaza-geometry.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { type PavingArea, type PavingPen, randomForStone } from './paving-pen.js';

/** Côté des carrés où l'on tire les taches, les petits détails et les traces de roues, en unités de plan. */
const PATCH_BLOCK = 26;
const DETAIL_BLOCK = 16;
const TRACK_BLOCK = 78;
/** Graines des tirages : une par sorte de détail. */
const PATCH_SEED = 71;
const DETAIL_SEED = 72;
const CRACK_SEED = 73;
const TRACK_SEED = 74;
/** Opacité d'une tache de terre plus sombre ou plus claire : plus forte, la place paraît tachée. */
const PATCH_OPACITY = 0.6;
/** Écart entre les deux roues d'une charrette. */
const WHEEL_GAP = 6.5;

type Random = () => number;

/** Appelle `draw` pour chaque carré de côté `size` qui peut toucher la partie à dessiner, avec son propre tirage. */
function forEachBlock(
  area: PavingArea,
  size: number,
  seed: number,
  draw: (x: number, y: number, random: Random) => void,
) {
  for (let row = Math.floor(area.top / size) - 2; row * size < area.bottom + size; row++)
    for (let column = Math.floor(area.left / size) - 2; column * size < area.right + size; column++)
      draw(column * size, row * size, randomForStone(column, row, seed));
}

const earthColor = () => cityTerrainColor('d', CITY_TERRAINS.d.c);

/** Une tache ovale, dont le bord se perd dans la terre. */
function drawSoftPatch(pen: PavingPen, x: number, y: number, radius: number, color: string, turn: number) {
  const { context } = pen,
    fade = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  fade.addColorStop(0, fadeColor(color, PATCH_OPACITY));
  fade.addColorStop(0.5, fadeColor(color, PATCH_OPACITY * 0.7));
  fade.addColorStop(1, fadeColor(color, 0));
  context.save();
  context.translate(x, y);
  context.rotate(turn);
  context.scale(1, 0.6);
  context.fillStyle = fade;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  context.restore();
}

/** Le fond : une terre inégale, faite de taches larges qui se fondent. */
function drawUnevenGround(pen: PavingPen, area: PavingArea) {
  const earth = earthColor();
  pen.fillBed(area, earth);
  forEachBlock(area, PATCH_BLOCK, PATCH_SEED, (left, top, random) => {
    for (let i = 0; i < 3; i++) {
      const x = left + random() * PATCH_BLOCK,
        y = top + random() * PATCH_BLOCK,
        radius = 8 + random() * 12,
        color = shadeColor(earth, random() < 0.55 ? -0.18 : 0.2);
      drawSoftPatch(pen, x, y, radius, color, random() * TAU);
    }
  });
}

/** Un caillou : son ombre, sa pierre et sa lumière. */
function drawPebble(pen: PavingPen, x: number, y: number, radius: number, random: Random) {
  const turn = random() * TAU,
    stone = shadeColor(blendColors(earthColor(), pen.ground, 0.6), random() * 0.24 - 0.08);
  pen.fillEllipse(x + radius * 0.35, y + radius * 0.4, radius, radius * 0.75, turn, fadeColor(pen.tones.ink, 0.35));
  pen.fillEllipse(x, y, radius, radius * 0.75, turn, stone);
  pen.fillEllipse(x - radius * 0.3, y - radius * 0.3, radius * 0.4, radius * 0.25, turn, shadeColor(stone, 0.35));
}

/** Une touffe d'herbe qui a tenu : trois à cinq brins, plus sombres à droite. */
function drawTuft(pen: PavingPen, x: number, y: number, random: Random) {
  const { meadow, ink } = pen.tones,
    count = 3 + Math.floor(random() * 3);
  for (let blade = 0; blade < count; blade++) {
    const lean = (blade - (count - 1) / 2) * 0.9;
    pen.curve(
      [
        [x + lean * 0.4, y],
        [x + lean * 0.7, y - 1.2],
        [x + lean * 1.4, y - 2.1 - random() * 1.1],
      ],
      0.55,
      blade * 2 > count ? blendColors(meadow[2], ink, 0.35) : meadow[2],
    );
  }
}

/** Petits détails semés : grains, cailloux, touffes ; `pebbles` et `tufts` en donnent le nombre moyen par carré. */
function strewDetails(pen: PavingPen, area: PavingArea, pebbles: number, tufts: number) {
  const dark = fadeColor(pen.tones.ink, 0.32),
    light = fadeColor(shadeColor(earthColor(), 0.4), 0.8);
  forEachBlock(area, DETAIL_BLOCK, DETAIL_SEED, (left, top, random) => {
    const place = (): Point => [left + random() * DETAIL_BLOCK, top + random() * DETAIL_BLOCK];
    for (let i = 0; i < 7; i++) {
      const [x, y] = place(),
        size = 0.18 + random() * 0.2;
      pen.fillEllipse(x, y, size, size, 0, random() < 0.6 ? dark : light);
    }
    for (let left_ = pebbles + random(); left_ >= 1; left_--)
      drawPebble(pen, ...place(), 0.5 + random() * 0.65, random);
    for (let left_ = tufts + random(); left_ >= 1; left_--) drawTuft(pen, ...place(), random);
  });
}

/** Traces de pas et de raclures : de petits arcs effilés, par deux. */
function drawScuffs(pen: PavingPen, area: PavingArea) {
  const shaded = fadeColor(shadeColor(earthColor(), -0.38), 0.6),
    lit = fadeColor(shadeColor(earthColor(), 0.4), 0.6);
  forEachBlock(area, DETAIL_BLOCK, DETAIL_SEED + 10, (left, top, random) => {
    for (let i = 0; i < 2; i++) {
      const x = left + random() * DETAIL_BLOCK,
        y = top + random() * DETAIL_BLOCK,
        length = 1.6 + random() * 2.6,
        bend = 0.4 + random() * 0.5,
        turn = (random() - 0.5) * 2.2,
        middle = polarPoint(turn - Math.PI / 2, bend, x, y),
        arc = (shift: number): Point[] =>
          [polarPoint(turn + Math.PI, length, x, y), middle, polarPoint(turn, length, x, y)].map(
            ([pointX, pointY]): Point => [pointX, pointY + shift],
          );
      pen.curve(arc(0), 0.5, shaded, 0.1);
      pen.curve(arc(0.55), 0.35, lit, 0.1);
    }
  });
}

/** Une fente qui part de (x, y) et se ramifie. */
function drawCrack(pen: PavingPen, x: number, y: number, angle: number, length: number, random: Random) {
  const points: Point[] = [[x, y]];
  let heading = angle;
  for (let i = 0; i < 4; i++) {
    heading += (random() - 0.5) * 1.1;
    points.push(polarPoint(heading, length / 4, points[i][0], points[i][1]));
  }
  const lit = points.map(([pointX, pointY]): Point => [pointX + 0.4, pointY + 0.45]);
  pen.curve(lit, length * 0.035, fadeColor(shadeColor(earthColor(), 0.4), 0.7), 0.15);
  pen.curve(points, length * 0.04, fadeColor(pen.tones.ink, 0.62), 0.15);
  if (length < 6) return;
  drawCrack(pen, ...points[1], heading + 1.1, length * 0.5, random);
  drawCrack(pen, ...points[3], heading - 1.2, length * 0.45, random);
}

/** Une paire d'ornières en longue courbe : creux sombre, bourrelet éclairé, et quelques marques de sabots au milieu. */
function drawCartTrack(pen: PavingPen, x: number, y: number, random: Random) {
  const angle = (random() - 0.5) * 1.3 + (random() < 0.3 ? Math.PI / 2 : 0),
    length = 80 + random() * 45,
    bend = (random() - 0.5) * 30,
    along = (share: number, across: number): Point => {
      const forward = (share - 0.5) * length,
        side = across + bend * Math.sin(Math.PI * share);
      return [
        x + Math.cos(angle) * forward - Math.sin(angle) * side,
        y + Math.sin(angle) * forward + Math.cos(angle) * side,
      ];
    },
    curveAt = (across: number) => [0, 0.2, 0.4, 0.6, 0.8, 1].map((share) => along(share, across));
  for (const wheel of [-WHEEL_GAP / 2, WHEEL_GAP / 2]) {
    pen.curve(curveAt(wheel), 1.7, fadeColor(shadeColor(earthColor(), -0.3), 0.5), 0.05);
    pen.curve(curveAt(wheel - 0.35), 0.45, fadeColor(pen.tones.ink, 0.4), 0.05);
    pen.curve(curveAt(wheel + 0.95), 0.45, fadeColor(shadeColor(earthColor(), 0.42), 0.8), 0.05);
  }
  for (let share = 0.15; share < 0.9; share += 0.055) {
    const [hoofX, hoofY] = along(share, (random() - 0.5) * 2.6);
    pen.curve(
      [
        polarPoint(angle + 2.2, 0.8, hoofX, hoofY),
        polarPoint(angle, 0.75, hoofX, hoofY),
        polarPoint(angle - 2.2, 0.8, hoofX, hoofY),
      ],
      0.45,
      fadeColor(pen.tones.ink, 0.42),
      0.5,
    );
  }
}

/** Brins de paille tombés des charrettes. */
function strewStraw(pen: PavingPen, area: PavingArea) {
  const straw = blendColors(shadeColor(earthColor(), 0.45), '#e8c65a', pen.isColored ? 0.5 : 0);
  forEachBlock(area, DETAIL_BLOCK * 2, DETAIL_SEED + 20, (left, top, random) => {
    if (random() < 0.45) return;
    const x = left + random() * DETAIL_BLOCK * 2,
      y = top + random() * DETAIL_BLOCK * 2;
    for (let i = 0; i < 6; i++) {
      const start: Point = [x + (random() - 0.5) * 6, y + (random() - 0.5) * 4],
        end = polarPoint(random() * TAU, 1.6 + random() * 1.4, ...start);
      pen.line([start[0] + 0.25, start[1] + 0.3], [end[0] + 0.25, end[1] + 0.3], 0.3, fadeColor(pen.tones.ink, 0.35));
      pen.line(start, end, 0.36, straw);
    }
  });
}

/** Terre damée par les pas : raclures, cailloux, quelques touffes. */
export function drawTroddenEarth(pen: PavingPen, area: PavingArea) {
  drawUnevenGround(pen, area);
  drawScuffs(pen, area);
  strewDetails(pen, area, 0.7, 0.12);
}

/** Terre sèche : elle se fend, et l'herbe pousse par endroits. */
export function drawCrackedEarth(pen: PavingPen, area: PavingArea) {
  drawUnevenGround(pen, area);
  forEachBlock(area, PATCH_BLOCK, CRACK_SEED, (left, top, random) => {
    const x = left + random() * PATCH_BLOCK,
      y = top + random() * PATCH_BLOCK;
    if (random() < 0.85) drawCrack(pen, x, y, random() * TAU, 9 + random() * 9, random);
  });
  strewDetails(pen, area, 0.35, 0.4);
}

/** Terre du marché : ornières de charrettes, sabots et paille. */
export function drawMarketEarth(pen: PavingPen, area: PavingArea) {
  drawUnevenGround(pen, area);
  forEachBlock(area, TRACK_BLOCK, TRACK_SEED, (left, top, random) => {
    drawCartTrack(pen, left + random() * TRACK_BLOCK, top + random() * TRACK_BLOCK, random);
  });
  strewStraw(pen, area);
  strewDetails(pen, area, 0.4, 0.1);
}
