/**
 * street-design
 * Ce que chaque modèle de rue ou de ruelle doit fournir pour être dessiné. La bande d'une rue est celle des quais
 * (`QuayStrip`) : `along` suit la rue, `across` va d'un bord (0) à l'autre (`width`).
 */
import type { QuayStrip } from '../quays/quay-strip.js';

export interface StreetDesign {
  /**
   * Les bas-côtés et les bordures. Toutes les rues passent par là avant qu'on pose les chaussées : au carrefour, la
   * chaussée d'une rue recouvre la bordure de l'autre, et le passage reste ouvert.
   */
  drawUnderside: (strip: QuayStrip) => void;
  /** La chaussée. */
  drawSurface: (strip: QuayStrip) => void;
}
