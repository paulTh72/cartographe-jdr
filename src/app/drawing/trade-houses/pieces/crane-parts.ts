/**
 * crane-parts
 * Les pièces d'une grue de quai, vues du dessus, flèche vers la droite : roue où marchent les hommes, flèche en bois et sa
 * poulie, charge suspendue, plateau tournant, contrepoids de pierres et cabestan.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround, roughRound, strokeBar } from '../hand-shapes.js';
import { IRON } from '../trade-house-looks.js';
import { type TradeHouseScene, turnedBox } from '../trade-house-scene.js';
import { BALE_SIZE, drawBale, drawBigCrate, strokeRope } from './cargo.js';

/** Marches visibles sur la moitié haute d'une roue. */
const WHEEL_TREADS = 13;
/** Hauteurs d'où tombe l'ombre de la charge et de la flèche. */
const LOAD_SHADOW = { shadowStart: 1.8, rise: 2.8 };
const JIB_SHADOW = { shadowStart: 2, rise: 3.2 };
const TURNTABLE_PLANK = 1.15;
const TURNTABLE_NAILS = 16;
const CAPSTAN_BARS = 6;
/** La charge est grossie : à la taille réelle, elle doit se voir de chaque côté de la flèche. */
const LOAD_SCALE = 1.45;
/** Mailles du filet de la charge. */
const NET_MESH = 1.1;

/** Ce qui pend au bout de la flèche. */
export type CraneLoad = 'crate' | 'bale' | 'barrel' | 'net';

/** Forme d'une flèche : où s'appuient ses deux poutres, leur écart, et le bout où pend la poulie. */
export interface JibShape {
  startX: number;
  spread: number;
  tipX: number;
  /** Traverses entre les deux poutres. */
  braces?: number;
  /** D'où part la corde de levage. */
  ropeX?: number;
}

/** Ajoute une roue à cage : un tambour de marches posé sur la tranche, son axe en travers de la flèche. */
export function addTreadwheel(scene: TradeHouseScene, x: number, y: number, diameter: number, width: number) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    radius = diameter / 2,
    drum = boxPoints(x, y, diameter, width);
  const draw = () => {
    strokeBar(pen, [x, y - width / 2 - 1], [x, y + width / 2 + 1], 0.8, shiftTone(IRON, 0.15));
    pen.fill(drum, shiftTone(wood, -0.55));
    for (let i = 0; i < WHEEL_TREADS; i++) {
      // vues du dessus, les marches se resserrent vers les bords du tambour
      const angle = ((i + 0.5) / WHEEL_TREADS) * Math.PI,
        treadX = x - Math.cos(angle) * radius,
        height = Math.sin(angle),
        tread = boxPoints(treadX, y, 0.18 + 0.5 * height, width);
      pen.fill(tread, shiftTone(wood, -0.2 + 0.55 * height + pen.random(-0.05, 0.05)));
      pen.outline(tread, 0.15);
    }
    pen.shadeAcross(drum, x, y, diameter, width, 0.9);
    drawDrumRounding(pen, drum, x, radius);
    for (const side of [-1, 1])
      strokeBar(
        pen,
        [x - radius - 0.2, y + (side * width) / 2],
        [x + radius + 0.2, y + (side * width) / 2],
        0.55,
        shiftTone(wood, 0.32),
        outlineWidth * 0.9,
      );
  };
  scene.add({ outlines: [drum], rise: 2.6, draw });
}

/** Le tambour est rond : il s'assombrit vers ses deux bords et s'éclaire sur le dessus. */
function drawDrumRounding(pen: SacredPen, drum: Point[], x: number, radius: number) {
  const rounding = pen.context.createLinearGradient(x - radius, 0, x + radius, 0);
  rounding.addColorStop(0, pen.shade(0.42));
  rounding.addColorStop(0.3, pen.shade(0));
  rounding.addColorStop(0.45, 'rgba(255,248,226,.16)');
  rounding.addColorStop(0.65, pen.shade(0));
  rounding.addColorStop(1, pen.shade(0.5));
  pen.inside(drum, () => {
    pen.context.fillStyle = rounding;
    pen.context.fillRect(x - radius, drum[0][1], radius * 2, drum[2][1] - drum[0][1]);
  });
}

/** Ajoute la charge, soulevée par quatre élingues ; à poser avant la flèche, qui passe au-dessus. */
export function addCraneLoad(scene: TradeHouseScene, x: number, y: number, load: CraneLoad) {
  const { pen, look } = scene,
    size = load === 'bale' ? BALE_SIZE : { length: 3.8, depth: 3.8 },
    drawLoad: Record<CraneLoad, () => void> = {
      crate: () => drawBigCrate(pen, size.length),
      bale: () => drawBale(scene, look.sailTrim),
      barrel: () => drawSlungBarrel(pen),
      net: () => drawLoadedNet(scene),
    };
  const draw = () =>
    pen.placed(x, y, load === 'net' ? 0 : Math.PI / 2 + 0.16, () => {
      pen.context.scale(LOAD_SCALE, LOAD_SCALE);
      drawLoad[load]();
      if (load === 'crate')
        for (const corner of boxPoints(0, 0, size.length, size.depth)) strokeRope(scene, corner, [0, 0], 0.2);
    });
  scene.add({
    outlines: [turnedBox(x, y, size.depth * LOAD_SCALE, size.length * LOAD_SCALE, 0.16)],
    ...LOAD_SHADOW,
    draw,
  });
}

/** Un tonneau couché dans ses cordes. */
function drawSlungBarrel(pen: SacredPen) {
  const { wood, outlineWidth } = pen.look,
    side = (sign: number): Point[] =>
      [-2.3, -1.2, 0, 1.2, 2.3].map((x, i) => [x, sign * [1.2, 1.55, 1.68, 1.55, 1.2][i]]),
    barrel = [...side(-1), ...side(1).reverse()];
  pen.fill(barrel, shiftTone(wood, 0.18));
  pen.inside(barrel, () => {
    for (let stave = -1.1; stave < 1.5; stave += 0.55)
      pen.detail([-2.3, stave * 0.8], [2.3, stave * 0.8], 1, 0.7, 0.02);
    for (const hoopX of [-1.5, 1.5]) strokeBar(pen, [hoopX, -1.7], [hoopX, 1.7], 0.32, IRON, 0.22);
  });
  pen.shadeAcross(barrel, 0, 0, 4.6, 3.4);
  pen.outline(barrel, outlineWidth * 0.6);
}

/** Un filet plein de sacs. */
function drawLoadedNet(scene: TradeHouseScene) {
  const { pen, look } = scene,
    net = roughRound(pen, 0, 0, 2.3, 2.3, 16, 0.06);
  pen.fill(net, shiftTone(look.sailCloth, -0.28));
  pen.inside(net, () => {
    for (const [x, y] of [
      [-0.9, -0.8],
      [0.9, -0.6],
      [-0.6, 1],
      [1, 0.95],
    ]) {
      const sack = roughRound(pen, x, y, 1.15, 0.9, 10, 0.08);
      pen.fill(sack, shiftTone(look.sailCloth, pen.random(-0.08, 0.1)));
      pen.outline(sack, 0.24);
    }
    for (let line = -3.3; line < 3.4; line += NET_MESH) {
      pen.stroke([line - 2.4, -2.4], [line + 2.4, 2.4], 0.17, pen.ink(0.75), 0.04, 0.8);
      pen.stroke([line + 2.4, -2.4], [line - 2.4, 2.4], 0.17, pen.ink(0.75), 0.04, 0.8);
    }
  });
  pen.shadeAcross(net, 0, 0, 4.6, 4.6);
  pen.outline(net, pen.look.outlineWidth * 0.6);
}

/** Ajoute la flèche : deux poutres qui se rejoignent, leurs traverses, la corde et la poulie du bout. */
export function addJib(scene: TradeHouseScene, { startX, spread, tipX, braces = 3, ropeX = startX }: JibShape) {
  const { pen } = scene,
    { wood } = pen.look,
    foot = (side: number): Point => [startX, side * spread],
    tip = (side: number): Point => [tipX, side * 0.35],
    alongBeam = (side: number, share: number): Point => [
      startX + (tipX - startX) * share,
      side * (spread + (0.35 - spread) * share),
    ];
  const draw = () => {
    for (let i = 1; i <= braces; i++) {
      const share = (i - 0.4) / (braces + 0.6);
      strokeBar(pen, alongBeam(-1, share), alongBeam(1, share), 0.42, shiftTone(wood, 0.1), 0.34);
    }
    for (const side of [-1, 1]) {
      strokeBar(pen, foot(side), tip(side), 0.85, shiftTone(wood, side < 0 ? 0.36 : 0.22), 0.5);
      pen.detail(alongBeam(side, 0.12), alongBeam(side, 0.6), 0.8, 0.5, 0.004);
      pen.disc(...foot(side), 0.62, pen.ink(), 9);
      pen.disc(...foot(side), 0.36, shiftTone(IRON, 0.3), 8);
    }
    strokeRope(scene, [ropeX, 0], [tipX - 0.9, 0], 0.24);
    drawPulley(pen, tipX - 0.7);
  };
  scene.add({
    outlines: [-1, 1].map((side) => beamOutline(foot(side), tip(side))),
    ...JIB_SHADOW,
    draw,
  });
}

/** Le contour au sol d'une poutre. */
const beamOutline = ([fromX, fromY]: Point, [toX, toY]: Point): Point[] =>
  turnedBox(
    (fromX + toX) / 2,
    (fromY + toY) / 2,
    Math.hypot(toX - fromX, toY - fromY),
    0.9,
    Math.atan2(toY - fromY, toX - fromX),
  );

/** La poulie, sur sa joue de fer. */
function drawPulley(pen: SacredPen, x: number) {
  const cheek = boxPoints(x, 0, 1.9, 1.5);
  pen.fill(cheek, shiftTone(IRON, 0.12));
  pen.outline(cheek, pen.look.outlineWidth * 0.55);
  pen.disc(x, 0, 0.58, pen.ink(), 12);
  pen.disc(x - 0.05, -0.05, 0.36, shiftTone(IRON, 0.45), 10);
  pen.disc(x, 0, 0.16, pen.ink(), 7);
}

/** Ajoute un plateau tournant : un rond de planches cerclé et clouté. */
export function addTurntable(scene: TradeHouseScene, radius: number) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    rim = roundPoints(0, 0, radius, 28);
  const draw = () => {
    pen.fill(rim, shiftTone(wood, 0.22));
    pen.inside(rim, () => {
      for (let plankY = -radius; plankY < radius; plankY += TURNTABLE_PLANK) {
        pen.fill(
          boxPoints(0, plankY + TURNTABLE_PLANK / 2, 2 * radius, TURNTABLE_PLANK),
          shiftTone(wood, pen.random(0.06, 0.38)),
        );
        pen.detail([-radius, plankY], [radius, plankY], 1.1, 0.75, 0.004);
      }
    });
    pen.shadeAcross(rim, 0, 0, 2 * radius, 2 * radius, 0.7);
    pen.outline(roundPoints(0, 0, radius - 1.1, 28), 0.24);
    for (let i = 0; i < TURNTABLE_NAILS; i++)
      pen.disc(...pointAround(0, 0, (i / TURNTABLE_NAILS) * TAU, radius - 0.6), 0.2, pen.ink(0.9), 6);
    pen.outline(rim, outlineWidth * 0.8);
  };
  scene.add({ outlines: [rim], rise: 1.2, draw });
}

/** Ajoute le contrepoids : une caisse pleine de pierres, au bout de sa poutre, à gauche du pivot. */
export function addCounterweight(scene: TradeHouseScene, x: number, length: number, width: number) {
  const { pen } = scene,
    { wood, stone, outlineWidth } = pen.look,
    box = boxPoints(x, 0, length, width),
    inside = boxPoints(x, 0, length - 1.1, width - 1.1);
  const draw = () => {
    strokeBar(pen, [x, 0], [1.6, 0], 1.7, shiftTone(wood, 0.24), 0.55);
    pen.fill(box, shiftTone(wood, 0.2));
    pen.fill(inside, pen.ink(0.85));
    pen.inside(inside, () => {
      for (let rockX = x - length / 2 + 1; rockX < x + length / 2; rockX += 1.35)
        for (let rockY = -width / 2 + 1.1; rockY < width / 2 - 0.3; rockY += 1.3) {
          const rock = roughRound(
            pen,
            rockX + pen.random(-0.2, 0.2),
            rockY + pen.random(-0.2, 0.2),
            0.8,
            0.72,
            8,
            0.16,
          );
          pen.fill(rock, shiftTone(stone, pen.random(-0.12, 0.25)));
          pen.outline(rock, 0.22);
        }
    });
    pen.outline(inside, 0.24);
    box.forEach((corner, i) => pen.detail(corner, inside[i], 1, 0.8));
    pen.outline(box, outlineWidth * 0.75);
  };
  scene.add({ outlines: [box], rise: 2, draw });
}

/** Ajoute un cabestan : un treuil debout, que l'on tourne en poussant ses barres. */
export function addCapstan(scene: TradeHouseScene, x: number, y: number, radius: number) {
  const { pen, look } = scene,
    { wood, outlineWidth } = pen.look,
    head = roundPoints(x, y, radius, 14),
    barAngles = Array.from({ length: CAPSTAN_BARS }, (_, i) => 0.3 + (i / CAPSTAN_BARS) * TAU),
    barLength = radius * 2.4;
  const draw = () => {
    for (const angle of barAngles) {
      strokeBar(pen, [x, y], pointAround(x, y, angle, barLength), 0.46, shiftTone(wood, 0.35), 0.36);
      pen.disc(...pointAround(x, y, angle, barLength), 0.38, pen.ink(), 7);
    }
    pen.disc(x, y, radius * 1.18, pen.ink(), 16);
    pen.disc(x, y, radius * 1.08, look.straw, 16);
    pen.outline(roundPoints(x, y, radius * 1.02, 16), 0.16);
    pen.castShadow(head, 0.4);
    pen.fill(head, shiftTone(wood, 0.16));
    pen.shadeAcross(head, x, y, radius * 2, radius * 2);
    for (const angle of barAngles)
      pen.stroke(pointAround(x, y, angle, radius * 0.35), pointAround(x, y, angle, radius * 0.95), 0.18, pen.ink(0.7));
    pen.disc(x, y, radius * 0.32, pen.ink(), 9);
    pen.disc(x, y, radius * 0.2, shiftTone(IRON, 0.4), 8);
    pen.outline(head, outlineWidth * 0.5);
  };
  scene.add({
    outlines: barAngles.map((angle) => beamOutline([x, y], pointAround(x, y, angle, barLength))),
    rise: 1.2,
    draw,
  });
}
