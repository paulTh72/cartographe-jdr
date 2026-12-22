/**
 * bridge-stonework
 * La pierre des ponts de ville : piles à éperons, chaussée de pavés, parapets et culées évasées. Le pont va de gauche
 * à droite, l'eau passe de haut en bas.
 */
import { boxPoints, type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointBetween } from '../../trade-houses/hand-shapes.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';

/** Une pile dépasse du tablier : épaule droite, puis éperon qui fend l'eau. */
const PIER_SHOULDER = 1.1;
const PIER_NOSE = 3.6;
const PIER_RISE = 1.2;
/** Rangs de pierres d'une pile, de part et d'autre de son arête. */
const PIER_COURSES = 3;
/** Un pavé de la chaussée : largeur le long du pont, longueur en travers. */
const COBBLE_WIDTH = 1.3;
const COBBLE_LENGTH: Point = [1.3, 2.1];
/** Largeur de la bande usée par les roues, au milieu de la chaussée. */
const WORN_WIDTH = 0.9;
/** Parapet : épaisseur, longueur d'une pierre, et ombre. */
const PARAPET_WIDTH = 1.35;
const COPING_LENGTH: Point = [1.9, 3];
const PARAPET_RISE = 0.9;
const STONE_BRIDGE_RISE = 2.2;
/** Aux deux bouts, le pont s'élargit de tant sur cette longueur. */
const FLARE_WIDTH = 1.7;
const FLARE_LENGTH = 5;
/** Dé de pierre qui porte une lanterne : son côté, et son ombre. */
const LANTERN_POST_SIDE = 2.7;
const LANTERN_POST_RISE = 1.6;
/** Points de la courbe d'un bout évasé. */
const FLARE_STEPS = 6;

/** Forme d'un pont de pierre : sa demi-longueur et la demi-largeur de son tablier. */
export interface StoneDeck {
  halfLength: number;
  halfWidth: number;
}

/** Le bord du tablier d'un côté (-1 : haut, 1 : bas), de gauche à droite, rentré de `inset`. */
function deckEdge({ halfLength, halfWidth }: StoneDeck, side: number, inset: number): Point[] {
  const leftEnd = Array.from({ length: FLARE_STEPS + 1 }, (_, i): Point => {
    const share = i / FLARE_STEPS;
    return [share * FLARE_LENGTH - halfLength, side * (halfWidth - inset + FLARE_WIDTH * (1 - share) ** 2)];
  });
  return [...leftEnd, ...leftEnd.map(([x, y]): Point => [-x, y]).reverse()];
}

/** Ajoute une pile et ses deux éperons, un de chaque côté du tablier. */
export function addBridgePier(scene: TradeHouseScene, x: number, halfWidth: number, thickness: number) {
  for (const side of [-1, 1]) {
    const inner = side * (halfWidth - 0.5),
      shoulder = side * (halfWidth + PIER_SHOULDER),
      nose: Point = [x, side * (halfWidth + PIER_NOSE)],
      left = x - thickness / 2,
      right = x + thickness / 2,
      outline: Point[] = [[left, inner], [left, shoulder], nose, [right, shoulder], [right, inner]];
    scene.add({ outlines: [outline], rise: PIER_RISE, draw: () => drawPier(scene.pen, outline) });
  }
}

/** Une pile vue du dessus : ses deux pans, l'arête entre eux, et les joints de ses pierres. */
function drawPier(pen: SacredPen, outline: Point[]) {
  const [leftInner, leftShoulder, nose, rightShoulder, rightInner] = outline,
    ridgeStart = pointBetween(leftInner, rightInner, 0.5),
    { stone, shadeAlpha, outlineWidth } = pen.look;
  pen.fill(outline, shiftTone(stone, 0.02));
  for (const [inner, shoulder, facing] of [
    [leftInner, leftShoulder, -1],
    [rightInner, rightShoulder, 1],
  ] as const) {
    const face = [ridgeStart, nose, shoulder, inner];
    pen.fill(face, pen.shade(shadeAlpha * pen.shadowOf(facing, Math.sign(nose[1])) * 0.9));
    for (let i = 1; i <= PIER_COURSES; i++) {
      const along = i / (PIER_COURSES + 1);
      pen.detail(pointBetween(ridgeStart, nose, along), pointBetween(inner, shoulder, along + 0.12), 1, 0.65, 0.03);
    }
  }
  pen.detail(ridgeStart, nose, 1.4, 0.85);
  pen.outline(outline, outlineWidth * 0.75);
}

/** Ajoute le tablier de pierre : la chaussée de pavés, puis un parapet de chaque côté. */
export function addStoneDeck(scene: TradeHouseScene, deck: StoneDeck) {
  const { pen } = scene,
    outline = [...deckEdge(deck, -1, 0), ...deckEdge(deck, 1, 0).reverse()];
  scene.add({
    outlines: [outline],
    rise: STONE_BRIDGE_RISE,
    draw: () => {
      pen.inside(outline, () => drawCobbles(pen, 0, deck.halfLength * 2, (deck.halfWidth + FLARE_WIDTH) * 2));
      pen.outline(outline, pen.look.outlineWidth * 0.5);
    },
  });
  for (const side of [-1, 1]) addParapet(scene, deck, side);
}

/** Ajoute un bout de chaussée pavée, sans parapet : l'accès d'un pont de bois ou d'un pont-levis. */
export function addStoneLanding(scene: TradeHouseScene, x: number, length: number, width: number) {
  const { pen } = scene,
    outline = boxPoints(x, 0, length, width);
  scene.add({
    outlines: [outline],
    rise: STONE_BRIDGE_RISE,
    draw: () => {
      pen.inside(outline, () => drawCobbles(pen, x, length, width));
      pen.wallOutline(outline, 0.8);
    },
  });
}

/** Pavés en rangs qui traversent la chaussée, usés au passage des roues, et dos du pont plus clair en son milieu. */
export function drawCobbles(pen: SacredPen, centerX: number, length: number, width: number) {
  const { stone } = pen.look,
    left = centerX - length / 2;
  pen.fill(boxPoints(centerX, 0, length, width), shiftTone(stone, -0.18));
  for (let x = left; x < left + length; x += COBBLE_WIDTH)
    for (let top = -width / 2 - pen.random(0, 1.4); top < width / 2; ) {
      const cobbleLength = pen.random(...COBBLE_LENGTH),
        cobble = boxPoints(x + COBBLE_WIDTH / 2, top + cobbleLength / 2, COBBLE_WIDTH - 0.16, cobbleLength - 0.16);
      top += cobbleLength;
      pen.fill(cobble, shiftTone(stone, pen.random(-0.12, 0.14)));
      pen.detail(cobble[1], cobble[2], 0.9, 0.5, 0.05);
      pen.detail(cobble[3], cobble[2], 0.8, 0.45, 0.05);
    }
  for (const side of [-1, 1]) pen.fill(boxPoints(centerX, side * 1.9, length, WORN_WIDTH), 'rgba(255,248,225,.2)');
}

/** Ajoute un parapet : pierres de couronnement posées une par une, qui suivent l'évasement des bouts. */
function addParapet(scene: TradeHouseScene, deck: StoneDeck, side: number) {
  const { pen } = scene,
    outer = deckEdge(deck, side, 0),
    inner = deckEdge(deck, side, PARAPET_WIDTH),
    outline = [...outer, ...inner.slice().reverse()];
  scene.add({
    outlines: [outline],
    rise: PARAPET_RISE,
    draw: () => {
      pen.fill(outline, shiftTone(pen.look.stone, 0.24));
      pen.inside(outline, () => drawCopingStones(pen, deck, side));
      pen.outline(outline, pen.look.outlineWidth * 0.68);
    },
  });
}

/** Chaque pierre du couronnement a sa teinte, son joint, et parfois un éclat. */
function drawCopingStones(pen: SacredPen, { halfLength, halfWidth }: StoneDeck, side: number) {
  const reach = PARAPET_WIDTH + FLARE_WIDTH,
    middle = side * (halfWidth - PARAPET_WIDTH + reach / 2);
  for (let x = -halfLength; x < halfLength; ) {
    const length = pen.random(...COPING_LENGTH);
    pen.fill(boxPoints(x + length / 2, middle, length, reach), shiftTone(pen.look.stone, pen.random(0.1, 0.42)));
    pen.detail([x, middle - reach / 2], [x + 0.08, middle + reach / 2], 1.25, 0.8, 0.02);
    if (pen.chance(0.35)) {
      const chipY = side * (halfWidth - PARAPET_WIDTH * 0.45);
      pen.detail([x + 0.5, chipY], [x + 1.2, chipY + 0.15], 0.7, 0.5, 0.2);
    }
    x += length;
  }
}

/** Ajoute un dé de pierre sur le parapet, qui porte une lanterne. */
export function addLanternPost(scene: TradeHouseScene, x: number, y: number) {
  const { pen } = scene,
    { stone, outlineWidth } = pen.look,
    { gold } = pen.accents,
    base = boxPoints(x, y, LANTERN_POST_SIDE, LANTERN_POST_SIDE),
    cap = boxPoints(x, y, LANTERN_POST_SIDE * 0.62, LANTERN_POST_SIDE * 0.62);
  scene.add({
    outlines: [base],
    rise: LANTERN_POST_RISE,
    draw: () => {
      pen.fill(base, shiftTone(stone, 0.12));
      base.forEach((corner, i) => pen.detail(corner, cap[i], 1, 0.7));
      pen.shadeAcross(base, x, y, LANTERN_POST_SIDE, LANTERN_POST_SIDE);
      pen.outline(base, outlineWidth * 0.7);
      pen.fill(cap, gold);
      pen.disc(x - 0.12, y - 0.12, LANTERN_POST_SIDE * 0.16, shiftTone(gold, 0.65), 8);
      pen.outline(cap, outlineWidth * 0.5);
    },
  });
}
