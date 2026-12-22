/**
 * bridge-timber
 * Le bois des ponts de ville : pieux battus dans l'eau, tablier de planches, rambardes, et consoles sous les maisons.
 */
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointBetween, strokeBar } from '../../trade-houses/hand-shapes.js';
import { drawRope } from '../../trade-houses/pieces/goods-wrapping.js';
import { IRON } from '../../trade-houses/trade-house-looks.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';

/** Largeur d'une planche, de la plus étroite à la plus large, et ce qui dépasse au bout de certaines. */
const PLANK_WIDTH: Point = [1.15, 1.75];
const PLANK_OVERHANG = 0.45;
const DECK_RISE = 1.8;
/** Une planche sur douze est plus neuve : elle a été changée. */
const NEW_PLANK_SHARE = 0.08;
/** Rambarde : écart entre deux poteaux, rayon d'un poteau, épaisseur de la main courante. */
const RAIL_POST_STEP = 5;
const RAIL_POST_RADIUS = 0.72;
const HANDRAIL_WIDTH = 0.62;
const RAIL_RISE = 1.1;
/** Corde qui remplace une rambarde : morceaux de sa courbe, et épaisseur. */
const ROPE_STEPS = 6;
const ROPE_WIDTH = 0.42;
/** Pieux dans l'eau : rayon, et distance au bord du tablier. */
const PILE_RADIUS = 1.05;
const PILE_DISTANCE = 1.9;

/** Un tablier de bois : centre, longueur et largeur. */
export interface TimberDeck {
  x: number;
  length: number;
  width: number;
}

/** Une planche posée en travers du pont. */
interface Plank {
  left: number;
  right: number;
  top: number;
  bottom: number;
  tone: number;
}

/** Ajoute le tablier : des planches en travers, de largeurs et de longueurs un peu différentes. */
export function addPlankDeck(scene: TradeHouseScene, deck: TimberDeck) {
  const { pen } = scene,
    planks = cutPlanks(pen, deck);
  scene.add({
    outlines: [boxPoints(deck.x, 0, deck.length, deck.width)],
    rise: DECK_RISE,
    draw: () => {
      for (const plank of planks) drawPlank(pen, plank);
      const floor = boxPoints(deck.x, 0, deck.length, deck.width);
      pen.shadeAcross(floor, deck.x, 0, deck.length, deck.width, 0.55);
    },
  });
}

/** Découpe les planches d'un bout à l'autre ; la dernière prend la place qui reste. */
function cutPlanks(pen: SacredPen, { x, length, width }: TimberDeck): Plank[] {
  const planks: Plank[] = [],
    end = x + length / 2;
  for (let left = x - length / 2; left < end - 0.01; ) {
    const cut = left + pen.random(...PLANK_WIDTH),
      right = end - cut < PLANK_WIDTH[0] ? end : cut;
    planks.push({
      left,
      right,
      top: -width / 2 - pen.random(0, PLANK_OVERHANG),
      bottom: width / 2 + pen.random(0, PLANK_OVERHANG),
      tone: pen.chance(NEW_PLANK_SHARE) ? 0.46 : pen.random(0.02, 0.27),
    });
    left = right;
  }
  return planks;
}

/** Une planche : son veinage, ses clous, puis son contour. */
function drawPlank(pen: SacredPen, { left, right, top, bottom, tone }: Plank) {
  const middle = (left + right) / 2,
    outline = boxPoints(middle, (top + bottom) / 2, right - left, bottom - top);
  pen.fill(outline, shiftTone(pen.look.wood, tone));
  for (let i = 0; i < 3; i++) {
    const grainX = pen.random(left + 0.25, right - 0.25),
      grainY = pen.random(top + 0.5, bottom - 3);
    pen.detail([grainX, grainY], [grainX + pen.random(-0.1, 0.1), grainY + pen.random(1.2, 2.8)], 0.6, 0.45, 0.06);
  }
  for (const nailY of [top + 1.9, bottom - 1.9]) pen.disc(middle, nailY, 0.15, pen.ink(0.8), 6);
  pen.outline(outline, pen.look.outlineWidth * 0.42);
}

/** Ajoute une rambarde : la main courante, puis ses poteaux à tête ronde. */
export function addHandrail(scene: TradeHouseScene, y: number, from: number, to: number) {
  const { pen } = scene,
    count = Math.max(1, Math.round((to - from) / RAIL_POST_STEP)),
    color = shiftTone(pen.look.wood, 0.3);
  scene.add({
    outlines: [boxPoints((from + to) / 2, y, to - from, HANDRAIL_WIDTH)],
    rise: RAIL_RISE,
    draw: () => {
      strokeBar(pen, [from, y], [to, y], HANDRAIL_WIDTH, color, 0.5);
      pen.detail([from + 1, y - 0.1], [to - 1, y - 0.05], 0.6, 0.45, 0.003);
      for (let i = 0; i <= count; i++) drawPostHead(pen, from + ((to - from) * i) / count, y, RAIL_POST_RADIUS);
    },
  });
}

/** Ajoute une corde détendue, qui remplace un morceau de rambarde ; `sag` : ce dont elle pend, vers la rue ou l'eau. */
export function addSlackRope(scene: TradeHouseScene, from: Point, to: Point, sag: number) {
  const { pen } = scene,
    line = Array.from({ length: ROPE_STEPS + 1 }, (_, i): Point => {
      const share = i / ROPE_STEPS,
        [x, y] = pointBetween(from, to, share);
      return [x, y + 4 * share * (1 - share) * sag];
    });
  scene.addDetail(() => {
    for (let i = 1; i < line.length; i++) drawRope(pen, line[i - 1], line[i], ROPE_WIDTH);
    for (const [x, y] of [from, to]) drawPostHead(pen, x, y, RAIL_POST_RADIUS);
  });
}

/** Ajoute une file de pieux de chaque côté du pont, reliés au tablier par un étai. */
export function addPiles(scene: TradeHouseScene, xs: number[], halfWidth: number) {
  const { pen } = scene,
    reach = halfWidth + PILE_DISTANCE;
  for (const x of xs)
    for (const side of [-1, 1])
      scene.add({
        outlines: [roundPoints(x, side * reach, PILE_RADIUS, 14), boxPoints(x, side * (reach - 1), 1, 2)],
        rise: PILE_RADIUS,
        draw: () => {
          strokeBar(pen, [x, side * (halfWidth - 1)], [x, side * reach], 1, shiftTone(pen.look.wood, 0.08), 0.5);
          for (const lean of [-1, 1])
            strokeBar(pen, [x + lean * 2.2, side * halfWidth], [x, side * reach], 0.5, pen.look.wood, 0.4);
          drawPostHead(pen, x, side * reach, PILE_RADIUS);
        },
      });
}

/** La tête d'un poteau : bois de bout, cernes et fente. */
export function drawPostHead(pen: SacredPen, x: number, y: number, radius: number) {
  const { wood } = pen.look;
  pen.disc(x, y, radius, pen.ink());
  pen.disc(x, y, radius * 0.72, shiftTone(wood, 0.22), 14);
  pen.disc(x - radius * 0.14, y - radius * 0.14, radius * 0.45, shiftTone(wood, 0.42), 10);
  pen.stroke([x - radius * 0.1, y], [x + radius * 0.5, y + radius * 0.3], 0.16, pen.ink(0.65), 0.1);
}

/** Ajoute les poutres en console qui portent les maisons au-dessus de l'eau, du bord du pont jusqu'à `outerY`. */
export function addBrackets(scene: TradeHouseScene, xs: number[], innerY: number, outerY: number) {
  const { pen } = scene;
  for (const x of xs)
    scene.add({
      outlines: [boxPoints(x, (innerY + outerY) / 2, 0.9, Math.abs(outerY - innerY))],
      rise: 1,
      draw: () => {
        strokeBar(pen, [x, innerY], [x, outerY], 0.8, shiftTone(pen.look.wood, 0.12), 0.5);
        pen.stroke([x - 0.4, outerY], [x + 0.4, outerY], 0.3, shiftTone(IRON, -0.2), 0);
      },
    });
}
