/**
 * rampart
 * L'épais rempart d'un fort à canons : talus, terre-plein dallé autour de la cour, larges créneaux, canons et boulets.
 */
import { boxPoints, type HousePen, type Point } from '../../city-houses/house-pen.js';
import { distanceBetween, insetPolygon, pointBetween, signedArea } from '../castle-geometry.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';
import { crownPolygon, type MerlonLook } from './battlements.js';

const RAMPART_HEIGHT = 4;
/** Largeur du talus, vu du dessus. */
const SCARP_WIDTH = 2;
/** Ombre du rempart dans la cour. */
const COURT_SHADOW = 2.5;
/** Canon : métal, et place des roues de l'affût. */
const GUN_METAL = '#645b52';
const GREY_GUN_METAL = '#5a5a58';
const WHEELS = [
  [-1.4, -1.15],
  [0.2, -1.15],
  [-1.4, 1.15],
  [0.2, 1.15],
];
/** Boulets en pyramide, vus d'un peu devant. */
const CANNONBALLS = [
  [-0.72, 0.42],
  [0.72, 0.42],
  [0, 0.42],
  [-0.36, -0.3],
  [0.36, -0.3],
  [0, -0.9],
];

/** Ajoute un rempart entre son bord extérieur et la cour, dont le sol est déjà dessiné. */
export function addRampart(scene: CastleScene, outer: Point[], court: Point[], merlon: MerlonLook) {
  scene.standing(outer, RAMPART_HEIGHT, () => {
    const { pen } = scene,
      { context } = pen,
      top = insetPolygon(outer, SCARP_WIDTH);
    context.save();
    context.beginPath();
    for (const ring of [outer, court]) {
      ring.forEach(([x, y], i) => context[i ? 'lineTo' : 'moveTo'](x, y));
      context.closePath();
    }
    // la cour reste vide : on ne remplit que l'anneau
    context.clip('evenodd');
    scene.layStones(outer, shiftHex(scene.look.wall, -0.03), { rowHeight: 2.1, stoneLength: 3.1, jointAlpha: 0.45 });
    context.restore();
    drawScarp(scene, outer, top);
    scene.shadeInsideRim(top, 1.2, pen.shade(0.24));
    scene.thinOutline(top, 0.6);
    pen.outline(outer);
    scene.thinOutline(court, 0.85);
    crownPolygon(scene, outer, merlon);
    scene.shadeInsideRim(court, COURT_SHADOW, scene.groundShadowColor);
  });
}

/** Le talus : une bande par côté, plus sombre à l'opposé de la lumière, avec ses joints. */
function drawScarp(scene: CastleScene, outer: Point[], top: Point[]) {
  const { pen, look } = scene,
    side = Math.sign(signedArea(outer));
  outer.forEach((from, i) => {
    const next = (i + 1) % outer.length,
      to = outer[next],
      shadow = pen.shadowOf((to[1] - from[1]) * side, (from[0] - to[0]) * side),
      jointCount = distanceBetween(from, to) / 2;
    pen.fill([from, to, top[next], top[i]], shiftHex(look.wall, 0.06 - 0.34 * shadow));
    for (let joint = 1; joint < jointCount; joint++) {
      const share = (joint + pen.random(-0.2, 0.2)) / jointCount;
      pen.detail(pointBetween(from, to, share), pointBetween(top[i], top[next], share), 1, 0.55);
    }
  });
}

/** Ajoute un canon centré en (x, y), pointé vers `angle`. */
export function addCannon(scene: CastleScene, x: number, y: number, angle: number) {
  const { pen, houseLook } = scene,
    metal = houseLook.isGrey ? GREY_GUN_METAL : GUN_METAL;
  scene.detail(() =>
    pen.placed(x, y, angle, () => {
      drawCarriage(pen, houseLook.wood);
      const barrel: Point[] = [
        [-1.7, -0.55],
        [2.7, -0.38],
        [2.7, 0.38],
        [-1.7, 0.55],
      ];
      pen.fill(barrel, metal);
      pen.stroke([-1.4, -0.2], [2.5, -0.12], 0.24, shiftHex(metal, 0.45), 0);
      pen.outline(barrel, 0.36);
      pen.disc(-1.95, 0, 0.36, pen.ink(), 9);
      for (const ring of [-0.6, 1.1]) pen.detail([ring, -0.5], [ring, 0.5], 1.4);
      pen.stroke([2.6, -0.5], [2.6, 0.5], 0.42, pen.ink(), 0, 0.9);
    }),
  );
}

/** L'affût de bois et ses quatre roues. */
function drawCarriage(pen: HousePen, wood: string) {
  const carriage: Point[] = [
    [-2, -1],
    [0.7, -0.75],
    [0.7, 0.75],
    [-2, 1],
  ];
  pen.castShadow(boxPoints(0, 0, 4, 1.5), 0.8);
  pen.fill(carriage, shiftHex(wood, 0.08));
  pen.outline(carriage, 0.36);
  for (const [wheelX, wheelY] of WHEELS) {
    const wheel = boxPoints(wheelX, wheelY, 1, 0.55);
    pen.fill(wheel, shiftHex(wood, -0.25));
    pen.outline(wheel, 0.22);
  }
}

/** Ajoute un tas de boulets. */
export function addCannonballs(scene: CastleScene, x: number, y: number) {
  const { pen } = scene;
  scene.detail(() => {
    for (const [ballX, ballY] of CANNONBALLS) {
      pen.disc(x + ballX, y + ballY, 0.48, pen.ink(), 10);
      pen.disc(x + ballX + pen.light[0] * 0.2, y + ballY + pen.light[1] * 0.2, 0.15, 'rgba(255,250,235,.6)', 6);
    }
  });
}
