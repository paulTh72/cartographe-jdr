/**
 * volumes
 * Les morceaux d'un monstre terrestre : chaque bête est un assemblage de volumes arrondis (torse, cuisse, tête…).
 * Un volume est soit une forme fermée, soit un tube autour d'une ligne centrale ; son bord peut être en mèches.
 */
import { fixedSequence } from '../../sea-monsters/styles/style-brush.js';
import type { BeastToneName } from '../land-monster-tones.js';
import {
  BeastPoint,
  interpolate,
  isClockwise,
  OUTLINE_STEPS,
  PointList,
  readPoints,
  smoothPoints,
} from './beast-points.js';

/** Réglages d'un volume, tous facultatifs. */
export interface VolumeSettings {
  /** Couleur du volume, si ce n'est pas celle du groupe. */
  tone?: BeastToneName;
  /** Hauteur ajoutée : un volume plus haut passe devant ses voisins. */
  height?: number;
  /** Profondeur (depuis le bord) où le volume devient plat ; par défaut, celle de son point le plus épais. */
  roundness?: number;
  /** Bombé : 1 pour un volume rond, moins pour une peau tendue. */
  bulge?: number;
  /** Assombrit tout le volume (membres du fond). */
  darkening?: number;
  /** Longueur du contour qui se prolonge à l'intérieur du corps, en s'éteignant. */
  creaseReach?: number;
  /** Le membre passe devant la couleur du ventre. */
  coversBelly?: boolean;
  /** Le poil et les écailles vont de la fin vers le début du tube. */
  growsBackward?: boolean;
  /** Direction du poil (angle), pour une forme fermée. */
  furAngle?: number;
  /** Longueur du poil par rapport à celle du groupe. */
  furLength?: number;
  /** Écailles le long d'un tube, entre deux côtés : -1 pour le dos, 1 pour le ventre. */
  scales?: { size: number; from: number; to: number };
}

/** Un morceau du corps, avec son contour fermé. */
export interface Volume extends VolumeSettings {
  outline: BeastPoint[];
  /** Contour avant les mèches : c'est lui qui donne le relief. */
  smoothOutline?: BeastPoint[];
}

/** Un volume allongé autour d'une ligne centrale. */
export interface Tube extends Volume {
  centerline: BeastPoint[];
  widths: number[];
  normals: BeastPoint[];
}

/** Points posés entre deux points de passage de la ligne centrale d'un tube. */
export const TUBE_STEPS = 12;
/** Largeur minimale d'un tube, pour que sa pointe ait encore un contour. */
const MINIMUM_TUBE_WIDTH = 0.05;
/** Nombre de facettes de l'arrondi au bout d'un tube. */
const CAP_FACETS = 8;

/** Le contour qui donne le relief d'un volume : celui d'avant les mèches s'il en a. */
export function reliefOutline(volume: Volume): BeastPoint[] {
  return volume.smoothOutline || volume.outline;
}

/** Volume de forme quelconque, fermé et lissé. */
export function closedShape(points: PointList, settings: VolumeSettings = {}): Volume {
  return { ...settings, outline: smoothPoints(readPoints(points), OUTLINE_STEPS, true) };
}

/** Volume allongé : une ligne centrale et une largeur à chacun de ses points. */
export function tube(points: PointList, widths: number[], settings: VolumeSettings = {}, hasRoundEnds = true): Tube {
  const centerline = smoothPoints(readPoints(points), TUBE_STEPS),
    widthCurve = smoothPoints(
      widths.map((width, i): BeastPoint => [i, width]),
      TUBE_STEPS,
    ),
    body: Tube = {
      ...settings,
      outline: [],
      centerline,
      widths: widthCurve.map(([, width]) => Math.max(MINIMUM_TUBE_WIDTH, width)),
      normals: centerline.map((_, i) => normalAt(centerline, i)),
    },
    endCap = hasRoundEnds ? roundCap(body, centerline.length - 1, 1) : [],
    startCap = hasRoundEnds ? roundCap(body, 0, -1) : [];
  body.outline = [...tubeSide(body, 1), ...endCap, ...tubeSide(body, -1).reverse(), ...startCap];
  return body;
}

/** Direction de longueur 1 qui part sur le côté de la courbe au point `index`. */
function normalAt(curve: BeastPoint[], index: number): BeastPoint {
  const before = curve[Math.max(0, index - 1)],
    after = curve[Math.min(curve.length - 1, index + 1)],
    length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
  return [-(after[1] - before[1]) / length, (after[0] - before[0]) / length];
}

/** Demi-cercle qui ferme le bout d'un tube ; `direction` vaut 1 à la fin, -1 au début. */
function roundCap(body: Tube, index: number, direction: 1 | -1): BeastPoint[] {
  const radius = body.widths[index] / 2,
    [x, y] = body.centerline[index],
    startAngle = Math.atan2(body.normals[index][1], body.normals[index][0]) + (direction < 0 ? Math.PI : 0),
    cap: BeastPoint[] = [];
  for (let facet = 1; facet < CAP_FACETS; facet++) {
    const angle = startAngle - (Math.PI * facet) / CAP_FACETS;
    cap.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
  }
  return cap;
}

/** Point `index` du tube décalé sur le côté : `side` va de -1 (un bord) à 1 (l'autre), 0 au milieu. */
export function tubePoint(body: Tube, index: number, side: number): BeastPoint {
  const [x, y] = body.centerline[index],
    [normalX, normalY] = body.normals[index],
    offset = (body.widths[index] / 2) * side;
  return [x + normalX * offset, y + normalY * offset];
}

/** Toute la ligne centrale du tube décalée sur le côté. */
export function tubeSide(body: Tube, side: number): BeastPoint[] {
  return body.centerline.map((_, index) => tubePoint(body, index, side));
}

/** Morceau d'un tube, entre deux points de sa ligne centrale (pour ne peindre le ventre que là). */
export function tubeSection(body: Tube, start: number, end?: number): Tube {
  return {
    ...body,
    centerline: body.centerline.slice(start, end),
    widths: body.widths.slice(start, end),
    normals: body.normals.slice(start, end),
  };
}

/** Réglages d'un bord en mèches. */
export interface ShagSettings {
  /** Longueur des mèches. */
  length: number;
  /** Écart moyen entre deux mèches. */
  spacing: number;
  /** Part de la longueur à chaque endroit (0 : bord lisse). */
  amountAt?: (x: number, y: number) => number;
  seed?: number;
  /** Sens où les mèches se couchent, si le volume n'a pas de direction de poil : 1 ou -1. */
  lean?: 1 | -1;
}

/** Les mèches plus courtes que cela ne se verraient pas. */
const SHORTEST_TUFT = 0.15;

/** Le même volume avec un bord en mèches couchées. */
export function withShaggyEdge<Shape extends Volume>(volume: Shape, shag: ShagSettings): Shape {
  const nextRandom = fixedSequence(shag.seed ?? 3),
    source = volume.outline,
    outward = isClockwise(source) ? 1 : -1,
    outline: BeastPoint[] = [];
  let travelled = 0,
    untilTuft = shag.spacing;
  source.forEach((start, i) => {
    const end = source[(i + 1) % source.length],
      length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    outline.push(start);
    let done = 0;
    while (travelled + (length - done) >= untilTuft) {
      done += untilTuft - travelled;
      travelled = 0;
      untilTuft = shag.spacing * (0.6 + nextRandom() * 0.8);
      const direction: BeastPoint = [(end[0] - start[0]) / length, (end[1] - start[1]) / length],
        root: BeastPoint = [interpolate(start[0], end[0], done / length), interpolate(start[1], end[1], done / length)];
      outline.push(...edgeTuft(volume, shag, root, direction, outward, 0.5 + nextRandom() * 0.8));
    }
    travelled += length - done;
  });
  return { ...volume, outline, smoothOutline: source };
}

/** Une mèche du bord : sa pointe, puis le retour sur le contour (rien si elle est trop courte). */
function edgeTuft(
  volume: Volume,
  shag: ShagSettings,
  [x, y]: BeastPoint,
  [dx, dy]: BeastPoint,
  outward: number,
  randomLength: number,
): BeastPoint[] {
  const length = shag.length * (shag.amountAt ? shag.amountAt(x, y) : 1) * randomLength;
  if (length <= SHORTEST_TUFT) return [];
  const angle = volume.furAngle,
    alongFur = angle === undefined ? 0 : Math.sign(Math.cos(angle) * dx + Math.sin(angle) * dy) || 1,
    lean = alongFur || shag.lean || 1;
  return [
    [
      x + dy * outward * length * 0.55 + dx * lean * length * 0.9,
      y - dx * outward * length * 0.55 + dy * lean * length * 0.9,
    ],
    [x + dx * 0.6, y + dy * 0.6],
  ];
}
