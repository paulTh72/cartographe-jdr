/**
 * street-recorder
 * Une plume qui note les gestes au lieu de les peindre. Une rue compte des milliers de pierres et peut traverser toute
 * la carte : on la compose une seule fois, puis on ne repeint que les gestes des morceaux visibles.
 */
import type { CountrysideTones } from '../countryside/countryside-tones.js';
import type { PlazaShape } from '../plazas/plaza-geometry.js';
import { PlazaPen } from '../plazas/plaza-pen.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Un rectangle du plan. */
export interface StreetBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Un geste noté : la place qu'il couvre, et comment le peindre. */
export interface StreetGesture extends StreetBounds {
  paint: (pen: PlazaPen) => void;
}

/** Un trait courbe peut sortir un peu de ses points. */
const CURVE_MARGIN = 0.6;

export class StreetRecorder extends PlazaPen {
  readonly gestures: StreetGesture[] = [];

  constructor(tones: CountrysideTones, random: () => number) {
    // aucun canevas : tous les gestes des rues sont notés ci-dessous
    super(null, tones, random);
  }

  fillShape(shape: PlazaShape, color: string) {
    this.noteShape(shape, 0, (pen) => pen.fillShape(shape, color));
  }

  shade(shape: PlazaShape, color: string, strength: number) {
    this.noteShape(shape, 0, (pen) => pen.shade(shape, color, strength));
  }

  castShadow(shape: PlazaShape, length: number) {
    this.noteShape(shape, length, (pen) => pen.castShadow(shape, length));
  }

  fillDisc(x: number, y: number, radius: number, color: string, radiusY = radius) {
    const reach = Math.max(radius, radiusY);
    this.noteAround([[x, y]], reach, (pen) => pen.fillDisc(x, y, radius, color, radiusY));
  }

  line(from: Point, to: Point, width: number, color = this.tones.ink, bow?: number) {
    this.noteAround([from, to], width + CURVE_MARGIN, (pen) => pen.line(from, to, width, color, bow));
  }

  curve(points: Point[], width: number, color = this.tones.ink, end?: number) {
    this.noteAround(points, width + CURVE_MARGIN, (pen) => pen.curve(points, width, color, end));
  }

  private noteShape({ x, y, radius }: PlazaShape, shadowLength: number, paint: StreetGesture['paint']) {
    this.noteAround([[x, y]], radius + shadowLength, paint);
  }

  private noteAround(points: Point[], margin: number, paint: StreetGesture['paint']) {
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of points) {
      left = Math.min(left, x - margin);
      top = Math.min(top, y - margin);
      right = Math.max(right, x + margin);
      bottom = Math.max(bottom, y + margin);
    }
    this.gestures.push({ left, top, right, bottom, paint });
  }
}
