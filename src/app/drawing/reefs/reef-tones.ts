/**
 * reef-tones
 * Les couleurs de l'eau autour des récifs, propres à chaque style de carte, et celles des coraux, que la plume traduit
 * dans la palette du style.
 */
import type { MapStyle } from '../../models/style.model.js';
import { shipStyleFor } from '../ships/ship-tones.js';

/** Les couleurs de l'eau d'un style. */
export interface ReefTones {
  /** Eau peu profonde autour d'un récif, et sa force. */
  shoal: string;
  shoalStrength: number;
  lagoon: string;
  deepLagoon: string;
  /** Flaque restée sur une dalle. */
  pool: string;
  /** Voile d'eau par-dessus ce qui est sous la surface : proche de la mer du style. */
  veil: string;
  /** Roche du fond, couverte de coraux (couleur naturelle). */
  bed: string;
}

/** Couleurs naturelles des coraux. */
export const CORAL_COLORS = {
  red: '#d9705c',
  orange: '#e59a55',
  yellow: '#e2bd5c',
  pink: '#d57a93',
  violet: '#a486b4',
  cream: '#e6d2ae',
};
export type CoralColor = keyof typeof CORAL_COLORS;

const WATERCOLOR_TONES: ReefTones = {
  shoal: '#a9dcd2',
  shoalStrength: 1,
  lagoon: '#7cc9c4',
  deepLagoon: '#4c9fa6',
  pool: '#6fb3b5',
  veil: '#86c6c6',
  bed: '#b3a684',
};

const PAINTED_TONES: ReefTones = {
  shoal: '#63d6c4',
  shoalStrength: 1,
  lagoon: '#2fb9b4',
  deepLagoon: '#127f92',
  pool: '#2a9fa6',
  veil: '#3fc0bd',
  bed: '#b3a684',
};

/** Voile d'eau des styles sans couleurs vives. */
const GREY_VEIL = '#f4f4f2';
const PIRATE_VEIL = '#dccb98';
const INK_VEIL = '#dcdccb';

/** Les couleurs de l'eau des récifs dans un style ; à l'encre et en gris, l'eau claire a la couleur de l'écume. */
export function reefTonesOf(style: MapStyle): ReefTones {
  const { mode, foam, water } = shipStyleFor(style);
  if (mode === 'wash') return WATERCOLOR_TONES;
  if (mode === 'paint') return PAINTED_TONES;
  return {
    shoal: foam,
    shoalStrength: 0.8,
    lagoon: foam,
    deepLagoon: water,
    pool: water,
    veil: mode === 'mono' ? GREY_VEIL : style.id === 'pirate' ? PIRATE_VEIL : INK_VEIL,
    bed: '#b5a892',
  };
}
