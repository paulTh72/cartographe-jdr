/**
 * bridge-layout
 * Répartit les éléments d'un pont selon sa longueur : un pont plus long reçoit plus de piles, de maisons ou de
 * planches, au lieu d'un dessin étiré.
 */

/** En dessous de cette part de l'écart voulu, deux éléments se toucheraient : il n'en reste qu'un, au milieu. */
const SINGLE_SPOT_SHARE = 1 / 3;

/** Une travée : son milieu, ce dont ses places sont étirées, et son côté (-1 : retournée de haut en bas). */
export interface BridgeBay {
  center: number;
  stretch: number;
  side: number;
}

/** Places régulières de -reach à reach, espacées d'à peu près `spacing`. */
export function evenSpots(reach: number, spacing: number): number[] {
  if (reach < spacing * SINGLE_SPOT_SHARE) return [0];
  const gapCount = Math.max(1, Math.round((2 * reach) / spacing));
  return Array.from({ length: gapCount + 1 }, (_, i) => (2 * reach * i) / gapCount - reach);
}

/** Découpe `length`, centrée sur le milieu du pont, en travées d'à peu près `bayLength` ; une sur deux est retournée. */
export function bridgeBays(length: number, bayLength: number): BridgeBay[] {
  const count = Math.max(1, Math.round(length / bayLength)),
    actualLength = length / count;
  return Array.from({ length: count }, (_, i) => ({
    center: (i + 0.5) * actualLength - length / 2,
    stretch: actualLength / bayLength,
    side: i % 2 ? -1 : 1,
  }));
}

/** Place sur le pont d'un point `x` d'une travée. */
export const xInBay = ({ center, stretch }: BridgeBay, x: number): number => center + x * stretch;
