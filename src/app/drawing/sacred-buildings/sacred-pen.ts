/**
 * sacred-pen
 * La plume des maisons, avec ce qu'il faut de plus pour une église ou un temple : les couleurs de l'or, de l'eau et du
 * feu dans chaque style, un toit d'une autre matière pour chaque morceau, et de longs murs droits.
 */
import type { HouseLook } from '../city-houses/house-looks.js';
import { HousePen, type Point, shiftTone } from '../city-houses/house-pen.js';
import type { Covering } from './sacred-parts.js';

/** Couleurs des ornements dans un style de carte. */
export interface SacredAccents {
  gold: string;
  water: string;
  /** Flamme, de son bord à son cœur. */
  flames: string[];
}

const flamesOf = (color: string): string[] => [color, shiftTone(color, 0.3), shiftTone(color, 0.72)];

/** Couleurs des ornements, par identifiant de style. */
export const SACRED_ACCENTS: Record<string, SacredAccents> = {
  aquarelle: { gold: '#dcae52', water: '#7fa9b8', flames: flamesOf('#e08a3c') },
  brigandine: { gold: '#f2f2ee', water: '#8e9496', flames: ['#b7b4b3', '#e3e2de', '#fcf7e9'] },
  dnd_encre: { gold: '#f1e2b4', water: '#b4bca9', flames: flamesOf('#e9b769') },
  dnd_atlas: { gold: '#f2bd45', water: '#4f9fae', flames: flamesOf('#f28a2e') },
  pirate: { gold: '#dfbd74', water: '#b5b48c', flames: flamesOf('#d98b45') },
};

/** Un long mur est presque droit : la courbe des petits traits l'aurait fait paraître gondolé. */
const WALL_BOW = 0.0025;
const WALL_END = 0.85;
/** Vers où regarde chaque côté d'un rectangle, dans l'ordre de `boxPoints`. */
const BOX_FACINGS: Point[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

export class SacredPen extends HousePen {
  constructor(
    context: CanvasRenderingContext2D,
    look: HouseLook,
    readonly accents: SacredAccents,
    nextRandom: () => number,
    light: Point,
    covering: Covering = { texture: 'stoneSlabs', color: look.stone },
  ) {
    super(context, look, { texture: covering.texture, tones: [covering.color] }, nextRandom, light);
  }

  /** La même plume, dans le même repère, pour un toit d'une autre matière. */
  covering(covering: Covering): SacredPen {
    return new SacredPen(this.context, this.look, this.accents, this.nextRandom, this.light, covering);
  }

  /** Contour d'un mur rectangulaire (voir `boxPoints`) ; `width` est en part du contour du style. */
  wallOutline(corners: Point[], width = 1) {
    corners.forEach((from, i) => {
      const thickness = this.edgeWidth(BOX_FACINGS[i], width * this.look.outlineWidth);
      this.stroke(from, corners[(i + 1) % corners.length], thickness, this.ink(), WALL_BOW, WALL_END);
    });
  }

  /** Lumière d'un côté, ombre douce de l'autre, sur toute une surface. */
  shadeAcross(outline: Point[], x: number, y: number, width: number, height: number, strength = 1) {
    const [lightX, lightY] = this.light,
      reachX = (lightX * width) / 2,
      reachY = (lightY * height) / 2,
      gradient = this.context.createLinearGradient(x + reachX, y + reachY, x - reachX, y - reachY);
    gradient.addColorStop(0, `rgba(255,248,226,${this.look.lightAlpha * 0.8 * strength})`);
    gradient.addColorStop(0.5, this.shade(0));
    gradient.addColorStop(1, this.shade(this.look.shadeAlpha * 0.85 * strength));
    this.inside(outline, () => {
      this.context.fillStyle = gradient;
      this.context.fillRect(x - width / 2, y - height / 2, width, height);
    });
  }
}
