/**
 * road-marks
 * Les pointillés d'une route et d'un sentier de la carte du monde, les mêmes sur la terre et sur le tablier des ponts.
 * Seules les cartes d'avant le ruban de terre (`world-roads/`) les gardent.
 */

/** Tracés qui portent ces traits. */
export type RoadType = 'route' | 'chemin';

/** Traits d'un tracé d'épaisseur 1 : pointillés, et bas-côté clair dessous s'il y en a un. */
export interface RoadMarks {
  verge?: { color: string; width: number };
  color: string;
  width: number;
  dash: number;
  gap: number;
}

export const ROAD_MARKS: Record<RoadType, RoadMarks> = {
  route: { verge: { color: 'rgba(250,243,225,.7)', width: 3 }, color: '#7a5835', width: 1.5, dash: 6, gap: 3.5 },
  chemin: { color: '#8a6b47', width: 1.1, dash: 1.6, gap: 2.6 },
};

/** Le trait est un peu plus épais dans la couleur d'accent d'un style (rouge des cartes de pirate). */
export const ACCENT_WIDENING = 1.1;
