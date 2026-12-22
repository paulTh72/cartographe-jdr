/**
 * ship-hull
 * Une coque de navire retournée, qui sert de grande salle : des bordages qui suivent la courbe, et la quille au milieu.
 */
import type { Point } from '../../city-houses/house-pen.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';

const HULL_HEIGHT = 4.4;
/** Points d'un bord de la coque, et nombre de bordages de chaque côté de la quille. */
const HULL_STEPS = 26;
const STRAKES = 7;
/** Demi-largeur de la poupe, en part de la largeur : elle est plate, la proue est pointue. */
const STERN_SHARE = 0.2;
/** Galbe de la coque vers la proue et vers la poupe : plus le premier est grand, plus le flanc reste droit longtemps. */
const BOW_CURVE = { flatness: 2.1, sharpness: 0.8 };
const STERN_CURVE = { flatness: 3.6, sharpness: 0.6 };

/** Une station le long de la coque : sa place sur la quille et sa demi-largeur. */
interface HullStation {
  x: number;
  halfWidth: number;
}

function hullStations(length: number, width: number): HullStation[] {
  return Array.from({ length: HULL_STEPS + 1 }, (_, i) => {
    const along = (2 * i) / HULL_STEPS - 1,
      { flatness, sharpness } = along > 0 ? BOW_CURVE : STERN_CURVE,
      halfWidth = (width / 2) * (1 - Math.abs(along) ** flatness) ** sharpness;
    return { x: (along * length) / 2, halfWidth: along < 0 ? Math.max(halfWidth, width * STERN_SHARE) : halfWidth };
  });
}

/** Ajoute la coque retournée, centrée en (x, y), la proue vers la droite de son propre repère. */
export function addShipHull(scene: CastleScene, x: number, y: number, length: number, width: number, angle: number) {
  const stations = hullStations(length, width),
    outline: Point[] = [
      ...stations.map(({ x: along, halfWidth }): Point => [along, -halfWidth]),
      ...stations.map(({ x: along, halfWidth }): Point => [along, halfWidth]).reverse(),
    ],
    cos = Math.cos(angle),
    sin = Math.sin(angle),
    footprint = outline.map(([u, v]): Point => [x + u * cos - v * sin, y + u * sin + v * cos]);
  scene.standing(footprint, HULL_HEIGHT, () => {
    const { pen, houseLook } = scene,
      wood = shiftHex(houseLook.wood, -0.04);
    pen.placed(x, y, angle, () => {
      pen.fill(outline, wood);
      pen.inside(outline, () => {
        for (const side of [-1, 1])
          for (let strake = 0; strake < STRAKES; strake++) drawStrake(scene, stations, side, strake, wood);
      });
      drawKeel(scene, length, wood);
      pen.outline(outline);
    });
  });
}

/** Un bordage : plus sombre vers le bas de la coque, avec ses joints et quelques veines. */
function drawStrake(scene: CastleScene, stations: HullStation[], side: number, strake: number, wood: string) {
  const { pen } = scene,
    [near, middle, far] = [0, 0.5, 1].map((offset) => (strake + offset) / STRAKES),
    at = ({ x, halfWidth }: HullStation, share: number): Point => [x, side * halfWidth * share],
    shade = pen.shadowOf(0, side) * (0.45 + 0.75 * far);
  pen.fill(
    [...stations.map((station) => at(station, near)), ...stations.map((station) => at(station, far)).reverse()],
    shiftHex(wood, 0.22 - 0.42 * shade + pen.random(-0.05, 0.05)),
  );
  stations.slice(1).forEach((station, i) => {
    const before = stations[i];
    pen.stroke(at(before, far), at(station, far), 0.3, pen.ink(0.75), 0.02, 0.8);
    if (pen.chance(0.16)) pen.detail(at(before, near), at(before, far), 1.2, 0.8);
    if (pen.chance(0.25)) pen.detail(at(before, middle), at(station, middle), 0.7, 0.5, 0.1);
  });
}

function drawKeel(scene: CastleScene, length: number, wood: string) {
  const stern = -length / 2 - 0.5,
    bow = length / 2 + 1.1,
    keel: Point[] = [
      [stern, -0.6],
      [bow, -0.35],
      [bow, 0.35],
      [stern, 0.6],
    ];
  scene.pen.castShadow(keel, 0.9);
  scene.pen.fill(keel, shiftHex(wood, 0.34));
  scene.thinOutline(keel, 0.6);
}
