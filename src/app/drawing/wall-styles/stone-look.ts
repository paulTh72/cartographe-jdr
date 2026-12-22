/**
 * stone-look
 * L'aspect d'une muraille de pierre : ses couleurs, son dallage, ses créneaux et la forme de ses tours.
 */
import type { QuayStrip } from '../quays/quay-strip.js';
import type { MerlonLook } from './merlons.js';

export interface StoneLook {
  /** Couleur des joints. */
  ground: string;
  /** Pierres du parapet. */
  parapetColors: string[];
  towerShape: 'round' | 'square' | 'octagon';
  merlon: MerlonLook;
  /** Vieille muraille : il manque des créneaux, et des pierres sont tombées au pied. */
  isOld?: boolean;
  /** Dallage du chemin de ronde, entre deux distances au bord côté ville. */
  pave(strip: QuayStrip, start: number, end: number): void;
  /** Ce qui pousse sur les pierres, dessiné en dernier. */
  overgrow?(strip: QuayStrip): void;
}
