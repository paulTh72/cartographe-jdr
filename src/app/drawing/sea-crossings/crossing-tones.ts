/**
 * crossing-tones
 * Couleurs des traversées en bateau dans chaque style de carte.
 */
import { activeMapStyle } from '../../core/render-style.js';

/** Les encres d'une traversée, et le bois de ses pontons. */
export interface CrossingTones {
  ink: string;
  /** Creux du trait, un peu plus foncé. */
  shade: string;
  /** Rehaut du trait, un peu plus clair. */
  light: string;
  /** Voile pâle sous le tracé, qui le détache de la mer. */
  veil: string;
  wood: string;
  darkWood: string;
}

const WATERCOLOR_TONES: CrossingTones = {
  ink: '#2f4d59',
  shade: '#223b46',
  light: '#5f8490',
  veil: 'rgba(240,246,238,.55)',
  wood: '#a98a62',
  darkWood: '#5a4630',
};

/** Couleurs par identifiant de style ; un style inconnu prend celles de l'aquarelle. */
const TONES_BY_STYLE: Record<string, CrossingTones> = {
  aquarelle: WATERCOLOR_TONES,
  brigandine: {
    ink: '#3a3a3a',
    shade: '#1c1c1c',
    light: '#7d7d7d',
    veil: 'rgba(255,255,255,.6)',
    wood: '#a9a9a6',
    darkWood: '#2a2a2a',
  },
  dnd_encre: {
    ink: '#2a1f16',
    shade: '#17100a',
    light: '#6d6250',
    veil: 'rgba(248,243,224,.5)',
    wood: '#c9b88f',
    darkWood: '#241a12',
  },
  dnd_atlas: {
    ink: '#1b5663',
    shade: '#103d48',
    light: '#4f97a0',
    veil: 'rgba(240,255,250,.5)',
    wood: '#b07f4c',
    darkWood: '#4d3018',
  },
  pirate: {
    ink: '#a8322a',
    shade: '#7c211b',
    light: '#c65f4e',
    veil: 'rgba(246,234,196,.45)',
    wood: '#b08d57',
    darkWood: '#4a2f18',
  },
};

/** Couleurs des traversées dans le style courant. */
export const crossingTones = (): CrossingTones => TONES_BY_STYLE[activeMapStyle.current.id] ?? WATERCOLOR_TONES;
