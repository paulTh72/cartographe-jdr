/**
 * bridge-scene
 * La scène d'un pont de la carte du monde, vu en 3/4 comme les lieux habités, quel que soit l'angle de la route.
 *
 * Un pont se décrit dans son propre repère : `u` le long de la route (0 au milieu), `v` en travers (positif du côté
 * tourné vers nous) et `z` en hauteur. La scène range les pièces du fond vers l'avant, puis les dessine.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import type { ShipPen } from '../ships/ship-pen.js';
import type { DeckRoad } from './bridge-road.js';

/** Un point du pont : le long de la route, en travers, en hauteur. */
export type BridgePoint = [number, number, number];

/** Hauteur du tablier selon l'endroit `u` du pont. */
export type DeckProfile = (u: number) => number;

/** Plans de la scène, du premier dessiné au dernier. */
export enum BridgeLayer {
  Ground,
  Under,
  Deck,
  Road,
  FarSide,
  NearSide,
  Above,
}

/** Direction de la lumière (en haut à gauche de l'écran) : x et y au sol, puis hauteur. */
const LIGHT = [-0.52, -0.33, 0.79];
/** Une face de cet éclairement ou plus n'a aucune ombre ; en dessous, l'ombre monte à ce rythme. */
const FULLY_LIT = 0.62;
const SHADE_SLOPE = 0.85;

interface BridgePart {
  layer: BridgeLayer;
  depth: number;
  draw: () => void;
}

export class BridgeScene {
  private readonly parts: BridgePart[] = [];
  private readonly cosine: number;
  private readonly sine: number;
  /** Côté du pont tourné vers le bas de l'écran. */
  private readonly nearSide: number;

  constructor(
    readonly pen: ShipPen,
    angle: number,
    readonly halfLength: number,
    /** Route à peindre sur le tablier. */
    readonly road: DeckRoad | null = null,
    /** Mode miroir : les deux bouts du pont sont échangés. */
    readonly isReversed = false,
  ) {
    const direction = isReversed ? angle + Math.PI : angle;
    this.cosine = Math.cos(direction);
    this.sine = Math.sin(direction);
    this.nearSide = this.cosine >= 0 ? 1 : -1;
  }

  /** Vrai si le bout `u` positif du pont est vers la droite de l'écran. */
  get pointsRight(): boolean {
    return this.cosine >= 0;
  }

  /** Position au sol, à l'écran, d'un point du pont. */
  private groundOf([u, v]: BridgePoint): Point {
    const across = v * this.nearSide;
    return [u * this.cosine - across * this.sine, u * this.sine + across * this.cosine];
  }

  /** Un point du pont, à l'écran. */
  at(u: number, v: number, z: number): Point {
    const [x, y] = this.groundOf([u, v, z]);
    return [x, y - z];
  }

  /** Plusieurs points du pont, à l'écran. */
  project(points: BridgePoint[]): Point[] {
    return points.map(([u, v, z]) => this.at(u, v, z));
  }

  /** Ajoute une pièce, posée au sol en (u, v) : dans un même plan, la plus basse à l'écran passe devant. */
  add(layer: BridgeLayer, u: number, v: number, draw: () => void) {
    this.parts.push({ layer, depth: this.groundOf([u, v, 0])[1], draw });
  }

  /** Dessine toutes les pièces, du fond vers l'avant. */
  draw() {
    this.parts.sort((first, second) => first.layer - second.layer || first.depth - second.depth);
    for (const part of this.parts) part.draw();
  }

  /** Force de l'ombre (0 à 1) d'une face d'un volume bombé autour de `center`, ou null si on ne la voit pas. */
  shadeOfFace(face: BridgePoint[], center: BridgePoint): number | null {
    const [origin, first, second] = [face[0], face[1], face[face.length - 1]].map((point) => this.inSpace(point)),
      along = first.map((value, i) => value - origin[i]),
      other = second.map((value, i) => value - origin[i]),
      normal = [
        along[1] * other[2] - along[2] * other[1],
        along[2] * other[0] - along[0] * other[2],
        along[0] * other[1] - along[1] * other[0],
      ],
      middle = this.inSpace(center),
      outward = dot(normal, origin) - dot(normal, middle) >= 0 ? 1 : -1,
      length = Math.hypot(...normal) || 1;
    if ((normal[1] + normal[2]) * outward <= length * 0.01) return null;
    return Math.max(0, Math.min(1, (FULLY_LIT - (dot(normal, LIGHT) * outward) / length) * SHADE_SLOPE));
  }

  /** Force de l'ombre du long côté tourné vers nous. */
  get nearSideShade(): number {
    return (
      this.shadeOfFace(
        [
          [0, 1, 0],
          [1, 1, 0],
          [1, 1, 1],
          [0, 1, 1],
        ],
        [0, 0, 0],
      ) ?? 0
    );
  }

  private inSpace(point: BridgePoint): number[] {
    return [...this.groundOf(point), point[2]];
  }
}

const dot = (first: number[], second: number[]) => first.reduce((sum, value, i) => sum + value * second[i], 0);
