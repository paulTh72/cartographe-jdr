/**
 * tents
 * Les trois tentes de toile fermées d'un plan de ville : la tente de voyage, le pavillon rond et le grand pavillon. La
 * tente de peaux et le bivouac sont dans camps.ts. La toile tient dans un rayon d'environ neuf unités ; seuls les
 * haubans dépassent un peu.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround } from '../hand-shapes.js';
import { addBedroll, addTroddenGround } from '../pieces/campsite.js';
import { type ClothPatch, curvedHem, drawClothPanel, drawOpenFlap, drawSeam } from '../pieces/tent-cloth.js';
import { addGuyRopes, addTentShadow, drawKnob, drawPennant, drawPole, type GuyRope } from '../pieces/tent-fittings.js';
import type { TradeHouseBuilder } from '../trade-house-builder.js';
import type { TradeHouseScene } from '../trade-house-scene.js';

const CENTER: Point = [0, 0];

/** Tente de voyage : demi-longueur du faîte et demi-largeur. */
const RIDGE_REACH = 6.4;
const RIDGE_SIDE = 6;
/** Pavillon rond : nombre de pans et rayon. */
const ROUND_PANELS = 12;
const ROUND_RADIUS = 8;
/** Pans du pavillon rond d'où part un hauban : tous sauf ceux de l'entrée. */
const ROUND_ROPED_PANELS = [2, 4, 6, 7, 9, 11];
/** Grand pavillon : demi-longueur du faîte, demi-largeur, et contour de son bout gauche. */
const GREAT_RIDGE = 3.6;
const GREAT_SIDE = 5.2;
const GREAT_END: Point[] = [
  [-GREAT_RIDGE, -GREAT_SIDE],
  [-7.2, -3.6],
  [-8.6, 0],
  [-7.2, 3.6],
  [-GREAT_RIDGE, GREAT_SIDE],
];
const GREAT_STRIPES = 5;
/** Creux d'un ourlet ; négatif, la toile est bombée. */
const HEM_SAG = 0.35;

/** Les pièces cousues, seulement dans les styles qui en ont. */
export const patchesOf = ({ look }: TradeHouseScene, patches: ClothPatch[]): ClothPatch[] =>
  look.goods.hasPatches ? patches : [];

/** Un hauban à chaque coin, un au milieu de chaque côté, et un à chaque bout du faîte. */
const travelTentRopes = (reach: number, side: number): GuyRope[] => [
  [
    [-reach, -side],
    [-reach - 1.4, -side - 2],
  ],
  [
    [reach, -side],
    [reach + 1.4, -side - 2],
  ],
  [
    [-reach, side],
    [-reach - 1.4, side + 2],
  ],
  [
    [reach, side],
    [reach + 1.4, side + 2],
  ],
  [
    [0, -side],
    [0, -side - 2],
  ],
  [
    [0, side],
    [0, side + 2],
  ],
  [
    [-reach - 1.4, 0],
    [-reach - 3.4, 0],
  ],
  [
    [reach, 0],
    [reach + 3.4, 0.2],
  ],
];

/** Une tente à faîte, son entrée ouverte à droite sur une couverture. */
export function buildTravelTent({ scene }: TradeHouseBuilder) {
  const [reach, side] = [RIDGE_REACH, RIDGE_SIDE];
  addTroddenGround(scene, 7.4, 0, 3, 4.2);
  addBedroll(scene, { x: 6.2, y: -1.4, angle: 0.08, width: 2, length: 5.6 }, scene.look.goods.tentTrim);
  addTentShadow(
    scene,
    [
      [-reach - 1.6, 0],
      [-reach, -side],
      [reach, -side],
      [reach, side],
      [-reach, side],
    ],
    2.6,
  );
  addGuyRopes(scene, travelTentRopes(reach, side));
  scene.addDetail(() => drawTravelTentCloth(scene));
}

function drawTravelTentCloth(scene: TradeHouseScene) {
  const { pen, look } = scene,
    { tentCloth } = look.goods,
    [reach, side] = [RIDGE_REACH, RIDGE_SIDE],
    back: Point = [-reach + 0.2, 0],
    ridge: Point[] = [back, [reach + 0.5, 0]],
    // l'ourlet est retenu au milieu par un hauban, et creusé de part et d'autre
    hemAt = (y: number): Point[] => {
      const middle: Point = [0, y + Math.sign(y) * 0.1];
      return [
        ...curvedHem([-reach, y], middle, CENTER, HEM_SAG),
        ...curvedHem(middle, [reach, y], CENTER, HEM_SAG).slice(1),
      ];
    };
  drawClothPanel(pen, {
    top: [back],
    hem: curvedHem([-reach, side], [-reach, -side], CENTER, -0.9, 8),
    color: shiftTone(tentCloth, -0.06),
    folds: 4,
  });
  drawClothPanel(pen, {
    top: ridge,
    hem: hemAt(-side),
    color: tentCloth,
    folds: 9,
    patches: patchesOf(scene, [[0.3, 0.5, 0.1]]),
  });
  drawClothPanel(pen, {
    top: ridge,
    hem: hemAt(side),
    color: tentCloth,
    folds: 9,
    patches: patchesOf(scene, [
      [0.7, 0.55, -0.15],
      [0.4, 0.68, 0.2],
    ]),
  });
  for (const sign of [-1, 1]) drawTravelTentTrim(scene, sign, back);
  drawTravelTentRidge(pen);
}

/** La perche du faîte, et les liens qui la tiennent à la toile. */
function drawTravelTentRidge(pen: SacredPen) {
  const reach = RIDGE_REACH;
  drawPole(pen, [-reach - 0.7, 0], [reach + 1.1, 0], 0.4);
  for (let x = -reach + 1; x < reach; x += 1.5) pen.stroke([x, -0.42], [x + 0.15, 0.42], 0.2, pen.ink(0.8), 0);
}

/** Sur un côté de la tente de voyage : les deux bandes de couleur, le pan d'entrée rabattu et la couture du fond. */
function drawTravelTentTrim({ pen, look }: TradeHouseScene, sign: number, back: Point) {
  const { tentCloth, tentTrim } = look.goods,
    [reach, side] = [RIDGE_REACH, RIDGE_SIDE],
    isShaded = pen.shadowOf(0, sign) > 0.5;
  for (const left of [-reach + 1.4, reach - 2.6]) {
    const right = left + 1.2,
      [ridgeY, hemY] = [sign * 0.2, sign * (side - 0.35)];
    pen.fill(
      [
        [left, ridgeY],
        [right, ridgeY],
        [right, hemY],
        [left, hemY],
      ],
      isShaded ? shiftTone(tentTrim, -0.16) : tentTrim,
    );
    pen.detail([right, ridgeY], [right, hemY], 1, 0.7);
    pen.detail([left, ridgeY], [left, hemY], 1, 0.7);
  }
  const flap: Point[] = [
    [reach + 0.5, 0],
    [reach, sign * side],
    [reach - 1.7, sign * side * 0.93],
    [reach - 1.2, sign * side * 0.5],
  ];
  pen.castShadow(flap, 0.7);
  pen.fill(flap, shiftTone(tentCloth, sign < 0 ? 0.25 : 0.02));
  pen.stroke([reach + 0.1, sign * 1.2], [reach - 1.1, sign * side * 0.85], 0.16, pen.ink(0.6), 0.05);
  pen.stroke([reach, sign * 2], [reach - 0.5, sign * side * 0.9], 0.45, pen.shade(0.16), 0.05);
  pen.outline(flap, pen.look.outlineWidth * 0.55);
  drawSeam(pen, back, [-reach, sign * side], 0.62);
}

/** Coin d'un pan du pavillon rond ; l'entrée est entre les coins 0 et 1, en bas. */
const roundCorner = (rank: number): Point =>
  pointAround(0, 0, ((rank + 0.5) / ROUND_PANELS) * TAU + Math.PI / 2 - TAU / ROUND_PANELS, ROUND_RADIUS);

/** Un pavillon rond à pans de deux couleurs, son fanion au sommet. */
export function buildRoundPavilion({ scene }: TradeHouseBuilder) {
  addTroddenGround(scene, 0, 8.2, 3.2, 1.6);
  addTentShadow(scene, roundPoints(0, 0, ROUND_RADIUS, 24), 3.4);
  addGuyRopes(
    scene,
    ROUND_ROPED_PANELS.map((rank) => {
      const [x, y] = roundCorner(rank);
      return [[x, y], pointAround(0, 0, Math.atan2(y, x), ROUND_RADIUS + 2.1)];
    }),
  );
  scene.addDetail(() => {
    const { pen, look } = scene,
      { tentCloth, tentTrim } = look.goods;
    for (let i = 0; i < ROUND_PANELS; i++) {
      drawClothPanel(pen, {
        top: [CENTER],
        hem: curvedHem(roundCorner(i), roundCorner(i + 1), CENTER, -HEM_SAG),
        color: i % 2 ? tentCloth : tentTrim,
        folds: 3,
        patches: i === 4 || i === 9 ? patchesOf(scene, [[0.5, 0.7, 0.3]]) : [],
      });
      drawSeam(pen, CENTER, roundCorner(i), 0.36);
    }
    drawRoundEntrance(scene);
    drawRoundCrown(scene);
  });
}

function drawRoundEntrance({ pen, look }: TradeHouseScene) {
  const [left, right] = [roundCorner(1), roundCorner(0)],
    door: Point[] = [
      [0, 3.4],
      [left[0] * 0.8, left[1]],
      [right[0] * 0.8, right[1]],
    ];
  pen.fill(door, pen.shade(0.95));
  pen.fill(door, pen.ink(0.55));
  for (const sign of [1, -1]) {
    const flap: Point[] = [
      [0, 3.2],
      [sign * 0.75, 5.6],
      [sign * 1.5, 7.9],
      [sign * 3, 8.2],
      [sign * 2, 5.4],
    ];
    drawOpenFlap(
      pen,
      flap,
      shiftTone(look.goods.tentCloth, 0.05),
      [
        [sign * 0.4, 4],
        [sign * 2.1, 7.9],
      ],
      0.5,
    );
  }
}

/** La collerette dentelée du sommet, son fanion et son pommeau. */
function drawRoundCrown({ pen, look }: TradeHouseScene) {
  const points = 24,
    collar = Array.from({ length: points }, (_, i) => pointAround(0, 0, (i / points) * TAU, i % 2 ? 2.75 : 2.2));
  pen.castShadow(collar, 0.6);
  pen.fill(collar, look.goods.secondTrim);
  pen.shadeAcross(collar, 0, 0, 5.4, 5.4, 1.4);
  for (let i = 1; i < points; i += 2) pen.detail(pointAround(0, 0, (i / points) * TAU, 0.7), collar[i], 0.9, 0.6);
  pen.outline(collar, 0.3);
  drawPennant(pen, 0, 0, -0.35, look.goods.tentTrim, 4.4);
  drawKnob(pen, 0, 0, 0.72);
}

/** Un long pavillon à deux mâts, et l'auvent de son entrée. */
export function buildGreatPavilion({ scene }: TradeHouseBuilder) {
  const rightEnd = GREAT_END.map(([x, y]): Point => [-x, y]);
  addTentShadow(scene, [...GREAT_END.slice().reverse(), ...rightEnd], 3);
  addGuyRopes(
    scene,
    [-1, 1].flatMap((sign): [Point, Point][] => {
      const [topRidge, topCorner, , bottomCorner, bottomRidge] = sign < 0 ? GREAT_END : rightEnd;
      return [
        [topRidge, [sign * 4.2, -GREAT_SIDE - 2]],
        [topCorner, [sign * 8.6, -5.2]],
        [bottomCorner, [sign * 8.6, 5.2]],
        [bottomRidge, [sign * 4.2, GREAT_SIDE + 2]],
      ];
    }),
  );
  scene.addDetail(() => {
    drawGreatPavilionCloth(scene, rightEnd);
    drawEntranceCanopy(scene);
    drawGreatRidge(scene);
  });
}

function drawGreatPavilionCloth(scene: TradeHouseScene, rightEnd: Point[]) {
  const { pen, look } = scene,
    { tentCloth, secondTrim } = look.goods,
    leftMast: Point = [-GREAT_RIDGE, 0],
    rightMast: Point = [GREAT_RIDGE, 0],
    stripeWidth = (2 * GREAT_RIDGE) / GREAT_STRIPES;
  for (const y of [-GREAT_SIDE, GREAT_SIDE])
    drawClothPanel(pen, {
      top: [leftMast, rightMast],
      hem: Array.from({ length: GREAT_STRIPES }, (_, i) => {
        const x = -GREAT_RIDGE + i * stripeWidth;
        return curvedHem([x, y], [x + stripeWidth, y], CENTER, -HEM_SAG, 4).slice(i ? 1 : 0);
      }).flat(),
      color: tentCloth,
      stripes: { count: GREAT_STRIPES, color: secondTrim },
      folds: 6,
      patches: y > 0 ? patchesOf(scene, [[0.3, 0.5, 0.1]]) : [],
    });
  for (const [mast, end] of [
    [leftMast, GREAT_END],
    [rightMast, rightEnd],
  ] as [Point, Point[]][])
    for (let i = 0; i < end.length - 1; i++) {
      drawClothPanel(pen, {
        top: [mast],
        hem: curvedHem(end[i], end[i + 1], mast, -HEM_SAG),
        color: i % 2 ? tentCloth : secondTrim,
        folds: 3,
      });
      if (i) drawSeam(pen, mast, end[i], 0.36);
    }
  for (const [x] of [leftMast, rightMast])
    for (const sign of [-1, 1]) drawSeam(pen, [x, 0], [x, sign * GREAT_SIDE], 0.36);
}

/** L'auvent de l'entrée, en bas, tenu par deux perches à pommeau. */
function drawEntranceCanopy({ pen, look }: TradeHouseScene) {
  const { tentCloth, tentTrim } = look.goods,
    top = GREAT_SIDE,
    canopy: Point[] = [
      [-1.9, top - 0.6],
      [1.9, top - 0.6],
      [2.2, top + 2.9],
      [1.1, top + 2.5],
      [0, top + 2.95],
      [-1.1, top + 2.5],
      [-2.2, top + 2.9],
    ];
  pen.castShadow(canopy, 1.2);
  pen.fill(canopy, shiftTone(tentTrim, 0.05));
  pen.inside(canopy, () => {
    pen.fill(boxPoints(0, top + 1, 1.1, 6), tentCloth);
    for (const x of [-1.3, 1.2]) pen.stroke([x, top - 0.5], [x * 1.1, top + 2.6], 0.4, pen.shade(0.18), 0.05);
    pen.shadeAcross(canopy, 0, top + 1, 4.4, 3.6, 1);
  });
  pen.outline(canopy, pen.look.outlineWidth * 0.6);
  for (const x of [-2.1, 2.1]) drawKnob(pen, x, top + 2.7, 0.42);
}

function drawGreatRidge({ pen, look }: TradeHouseScene) {
  const { tentTrim } = look.goods,
    masts = [-GREAT_RIDGE, GREAT_RIDGE];
  pen.stroke([-GREAT_RIDGE, 0], [GREAT_RIDGE, 0], 0.95, pen.ink(), 0, 0.9);
  pen.stroke([-GREAT_RIDGE, 0], [GREAT_RIDGE, 0], 0.5, tentTrim, 0, 0.9);
  for (const x of masts) drawPennant(pen, x, 0, -0.4, tentTrim, 3.6);
  for (const x of masts) drawKnob(pen, x, 0, 0.62);
}
