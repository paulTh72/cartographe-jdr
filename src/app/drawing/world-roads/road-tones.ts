/**
 * road-tones
 * Couleurs du ruban de terre des routes et des sentiers du monde, dans chaque style de carte.
 */
import { activeMapStyle } from '../../core/render-style.js';

export interface RoadTones {
  ink: string;
  earth: string;
  shade: string;
  light: string;
}

const WATERCOLOR_TONES: RoadTones = { ink: '#5d4630', earth: '#d3b387', shade: '#a98557', light: '#e8d2ab' };

/** Couleurs par identifiant de style ; un style inconnu prend celles de l'aquarelle. */
const TONES_BY_STYLE: Record<string, RoadTones> = {
  aquarelle: WATERCOLOR_TONES,
  brigandine: { ink: '#2a2a2a', earth: '#d0d0cc', shade: '#9b9b97', light: '#ececea' },
  dnd_encre: { ink: '#2a1f16', earth: '#dccda4', shade: '#a8946a', light: '#f0e5c4' },
  dnd_atlas: { ink: '#4a3019', earth: '#d1a86a', shade: '#a47a42', light: '#ecd098' },
  pirate: { ink: '#4a2f18', earth: '#cfae74', shade: '#9c7844', light: '#e8d09d' },
};

/** Couleurs du ruban dans le style courant. */
export const roadTones = (): RoadTones => TONES_BY_STYLE[activeMapStyle.current.id] ?? WATERCOLOR_TONES;
